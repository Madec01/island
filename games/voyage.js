import { base, mix, places, resolve, rng } from '../rules.js'
import { weather, tools, buddies, merchants, secrets, quests, buildings } from './catalog.js'
import { change, deposit, give } from './wallet.js'
import { finishScenes, eligibleEncounter, encounters } from './adventure.js'
const key = (prefix, i) => prefix + String(i).padStart(2, '0')
const pick = (r, arr) => arr[Math.floor(r.islandRandom() * arr.length)]
const entry = (r, id) => r.places.find((x) => x.id === id)
const bag = (p) => p.gold - p.bank
const expose = (p) => Math.min(10, Math.floor(bag(p) / 4))
const goal = [3, 5, 3, 3, 3, 4, 3, 4]
const sites = ['plage', 'jungle', 'grotte', 'volcan', 'epave', 'temple', 'camp']
const clues = [
  'Plage, cascade, épave ou débris',
  'Visitez les côtes',
  'Jungle, plage, épave',
  'Grotte, volcan, temple',
  'Trouvez trois caches dans la jungle',
  'Visitez quatre lieux différents',
  'Plage, temple, camp',
  'Visitez quatre lieux différents',
]
export const signs = [
  'Banc sûr · 9',
  'Pots doublés',
  'Pots échangés',
  'Outil offert',
  'Fissure supplémentaire',
  'Coffre pirate · 22',
  'Sentier fermé · +6 au retour',
  'Vague sur la côte',
  'Vent sur la jungle',
  'Pots masqués · 4 à 30',
  'Filet dans la jungle',
  'Empreintes sur la plage',
  'Îlot ouvert · 2 tours',
  'Boutique déplacée',
  'Orage sur les hauteurs',
]
export function initIsland(r, opt = {}) {
  r.landed = null
  r.paid = null
  r.rewarded = null
  for (const p of r.players) {
    Object.assign(p, {
      flags: {},
      bank: 0,
      buddy: null,
      buddyUntil: 0,
      receipt: [],
      cap: 0,
      tip: '',
      history: [],
      skips: 0,
      questSteps: [],
      fakeAnswer: null,
    })
    p.stats = Array(20).fill(0)
  }

  const f = r.islandRandom
  const special = r.ref ? 'L06' : pick(r, ['L06', 'L01'])
  r.paths = [
    secrets.find((x) => x.id === special),
    ...mix(
      secrets.filter((x) => x.id !== special && (r.options?.boat !== false || x.id !== 'L03')),
      f,
    ).slice(0, 4),
  ]
  const q =
    opt.quest != null
      ? Math.max(0, Math.min(7, Math.floor(+opt.quest || 0)))
      : r.ref
        ? 0
        : Math.floor(f() * 8)
  if (q === 3 && !r.paths.some((x) => x.id === 'L06'))
    r.paths[4] = secrets.find((x) => x.id === 'L06')
  r.world = {
    fog: [],
    scenes: [],
    buildings: [],
    quest: { id: q, name: quests[q], hint: clues[q], progress: 0, goal: goal[q] },
    merchant: null,
  }
  r.visited = []
  r.follow = {}
  r.qPaid = {}
  r.lastTool = null
  r.forced =
    typeof opt.scene === 'string' &&
    /^(?:R(?:0[1-9]|[12]\d|3[0-5])|L(?:0[1-9]|10)|M0[1-5]|D0[1-5]|P0[1-6]|C0[1-8]|A0[1-9]|K0[1-6]|WORK)$/.test(
      opt.scene,
    )
      ? opt.scene
      : null
  const ev = mix(
    weather.map((_, i) => key('G', i + 1)),
    f,
  )
  const traders = ['M01', ...mix(['M02', 'M03', 'M04'], f), 'M05']
  if (f() < 0.18) traders[2] = 'M05'
  r.cal.forEach((c, i) => {
    c.event = ''
    c.global = i >= 2 && i % 2 === 0 ? ev.pop() : null
    const n = i + 1
    if (n === 2 || n === 5 || n === 8 || n === 11 || n === 14)
      c.shop = {
        id: traders[Math.floor((n - 2) / 3)],
        place: n === 2 ? 'plage' : pick(r, ['plage', 'jungle', 'temple']),
      }
    if (i === 0) return
    const size = [0, 0, 3, 4, 5, 6, 6, 7, 7][r.players.length]
    const essential =
      n === 2
        ? ['grotte', 'plage', 'camp', 'jungle', 'volcan']
        : [
            n % 2 ? 'plage' : 'camp',
            n % 2 ? 'volcan' : 'grotte',
            n % 2 ? sites[(n + 2) % 7] : 'plage',
          ]
    c.active = [...new Set([...essential, ...mix(Object.keys(base), f)])]
      .filter((k) => !(c.sunken && k === 'epave'))
      .slice(0, size)
  })
  // A required landmark that is absent in small rooms gets one guaranteed slot.
  const needed = [
    ['plage', 'grotte', 'epave'],
    ['plage'],
    ['jungle', 'plage', 'epave'],
    ['grotte', 'volcan', 'temple'],
    ['jungle', 'jungle', 'jungle'],
    [],
    ['plage', 'temple', 'camp'],
    [],
  ][q]
  needed.forEach((site, i) => {
    const c = r.cal[2 + i]
    if (c && !c.active.includes(site)) c.active[c.active.length - 1] = site
  })
  if (opt.global && weather[+opt.global.slice(1) - 1]) r.cal[0].global = opt.global
}
function offer(x, id, label, replace = false) {
  if (x && !x.offers.some((a) => a.id === id)) x.offers.push({ id, label, replace })
}
const interact = ['P01', 'D01', 'D02', 'D03', 'D04', 'D05', 'P03', 'P04', 'P05', 'P06']
const interactions = [
  'Pacte',
  'Duel',
  'Duel',
  'Duel',
  'Duel',
  'Duel',
  'Enchère',
  'Alliance',
  'Offre',
  'Troc',
]
export function board(r) {
  const n = r.round,
    c = r.cal[n - 1],
    w = r.world,
    f = r.follow
  const next = r.cal.slice(n)
  const g = (w.event = c.global)
  r.event = g ? weather[+g.slice(1) - 1] : ''
  w.note = g ? signs[+g.slice(1) - 1] : ''
  w.omen = [r.program[n], r.program[n + 1]].find((t) => t?.game[0] === 'B')?.game || null
  if (w.aftermath?.turn !== n) w.aftermath = null
  w.nextDanger = weather[+next.find((t) => t.global)?.global.slice(1) - 1] || ''
  w.nextMerchant = next.find((t) => t.shop) ? n + 1 + next.findIndex((t) => t.shop) : 0
  w.volcanoVisits = next.filter((t) => t.active.includes('volcan')).length
  w.mineGuaranteed = r.paths.some((t) => t.id === 'L09') && n < r.rounds - 2
  r.world.scenes = []
  r.scenes = []
  r.remainders = 0
  r.places = places(r)
  r.event = g ? weather[+g.slice(1) - 1] : ''
  function extra(id, name, gold, crack = false) {
    if (!entry(r, id)) r.places.push({ id, name, gold, crack })
  }
  if (n > 1 || g) {
    if (g === 'G01' || f.sand === n) extra('sable', 'Sable', 9)
    if (g === 'G06' || f.cove === n) extra('pirate', 'Pirate', 22, true)
    if (f.cascade === n) {
      const z = secrets.find((x) => x.id === 'L06')
      if (!w.fog.some((a) => a.id === z.id)) w.fog.push({ ...z, from: n, open: true })
    }
    if (f.debris === n) {
      const ep = entry(r, 'epave')
      if (ep && r.places.length > 3) {
        r.places = r.places.filter((x) => x !== ep)
        r.sunken = 'epave'
      }
      if (!entry(r, 'plage')) extra('plage', 'Plage', r.pots.plage)
    }
    if (f.closed === n) {
      if (!entry(r, f.site)) extra(f.site, f.site === 'volcan' ? 'Volcan' : 'Plage', 2)
      const target = entry(r, f.site)
      if (target) {
        target.gold = Math.min(2, target.gold)
        target.restricted = true
      }
    }
    if (g === 'G07') {
      const block = r.places.find((x) => x.id === 'jungle' || x.id === 'temple')
      if (block && r.places.length > 3 && !neededSite(w.quest.id, block.id) && w.quest.id !== 4) {
        r.places = r.places.filter((x) => x !== block)
        f.ore = { site: block.id, at: n + 1 }
        w.note += ' · ' + block.name
      }
    }
  }
  // Stations reopened by a quest or a temporary bonus.
  if (f.ore?.at === n && !entry(r, f.ore.site))
    extra(f.ore.site, f.ore.site === 'jungle' ? 'Jungle' : 'Temple', r.pots[f.ore.site])
  if (f.islet === n) extra('sable', 'Sable', 9)
  const paid = r.places.filter((x) => x.gold)
  if (paid.length < 2) {
    extra('sable', 'Sable', 9)
    if (!paid.includes(entry(r, 'sable'))) paid.push(entry(r, 'sable'))
  }
  if (g === 'G02') for (const x of paid) x.gold = Math.min(30, x.gold * 2)
  if ((g === 'G03' || f.swap === n) && paid.length >= 2)
    [paid[0].gold, paid[1].gold] = [paid[1].gold, paid[0].gold]
  if (g === 'G05' && paid.length > 1) {
    const fissure = paid.find((x) => !x.crack)
    if (fissure && paid.filter((x) => !x.crack).length > 1) fissure.crack = true
  }
  if (g === 'G13') f.islet = n + 1
  if (g === 'G12') f.rare = n + 1
  if (g === 'G15' && entry(r, 'temple')) entry(r, 'temple').gold += 3
  if (g === 'G09' || g === 'G14') c.shop = { id: g === 'G14' ? 'M05' : 'M02', place: 'temple' }
  if (f.cosmic === n) c.shop = { id: 'M05', place: 'epave' }
  if (f.market === n) c.shop = { id: 'M01', place: 'jungle' }
  if (f.mast === n) {
    const x = entry(r, 'epave') || entry(r, 'plage') || paid[0]
    x.gold = 12
    x.crack = false
  }
  w.merchant = c.shop
    ? { ...c.shop, soon: false }
    : next[0]?.shop
      ? { ...next[0].shop, soon: true }
      : null
  w.camp = entry(r, 'camp')
    ? 'Camp ouvert'
    : next.length
      ? 'Camp au prochain tour'
      : 'Dépôts terminés'
  for (const x of r.places) {
    x.offers = []
    const crack = f.cracks?.find((z) => z.site === x.id && z.at <= n)
    if (crack) {
      x.crack = true
      f.cracks = f.cracks.filter((z) => z !== crack)
    }
    if (f.ore?.at === n && x.id === f.ore.site) x.gold += 6
    if (x.gold && r.world.buildings.some((b) => b.id === 'C06' && b.place === x.id)) x.gold += 3
    x.danger =
      (g === 'G08' && ['epave', 'plage'].includes(x.id)) ||
      (g === 'G15' && ['volcan', 'temple'].includes(x.id)) ||
      (g === 'G12' && x.id === 'plage') ||
      (f.islet === n && x.id === 'sable')
    if (w.buildings.some((b) => b.id === 'C05' && b.place === x.id) && x.danger) {
      x.danger = false
      w.buildings = w.buildings.filter((b) => !(b.id === 'C05' && b.place === x.id))
    }
    if (x.id === 'camp') x.crack = false
    if (g === 'G09' && x.id === 'jungle' && !neededSite(w.quest.id, x.id) && w.quest.id !== 4)
      x.wind = true
    if (n > 1 && x.gold && !x.crack && r.islandRandom() < 0.3) x.social = pick(r, interact)
  }
  if (!paid.some((x) => !x.crack && !x.danger)) {
    const x = paid.at(-1)
    x.crack = false
    x.danger = false
  }
  if (n > 1 || g) {
    if (n % 2 === 0 && n <= 10) {
      const path = r.paths[n / 2 - 1]
      if (!w.fog.some((z) => z.id === path.id)) w.fog.push({ ...path, open: false, from: n })
    }
    for (const z of w.fog) {
      if (z.unlock <= n || z.from + 2 <= n || (n === 3 && z.from === 2)) z.open = true
      if (z.id === 'L04' && n > z.from + 1 && !(f.islet >= n)) continue
      let x =
        entry(r, z.place) || paid.find((x) => !x.crack && x.offers.length === 0) || paid.at(-1)
      z.place = x.id
      if (!z.open) x.crack = false
      const steps = ['L01', 'L06', 'L09'].includes(z.id)
      const label =
        (z.open ? z.name : 'Explorer · ' + z.clue) +
        (steps ? (z.id === 'L06' ? ' · 8→35' : ' · 4→35') + ' · risque 0 gagné' : ' · '+({L02:'Caisse ou troc',L03:'Mise facultative',L04:'+12',L05:'Caisse ou gadget',L07:'Marché',L08:'Gadget offert',L10:'+4 ou objet'}[z.id]||'bonus'))
      offer(x, z.id, label, steps)
    }
    if (c.shop) {
      let x = entry(r, c.shop.place) || paid.at(-1)
      w.merchant.place = x.id
      offer(x, c.shop.id, 'Marché · ' + merchants[+c.shop.id.slice(1) - 1])
    }
    if (n === 2 && r.players.length >= 4) {
      const x = entry(r, 'jungle') || paid.at(-1)
      x.crack = false
      x.social = 'D01'
    }
    if (n < r.rounds - 1) {
      offer(paid.at(-1), 'WORK', 'Atelier · construire')
      const i = Math.floor(r.islandRandom() * 8)
      offer(
        entry(r, ['jungle', 'epave', 'plage', 'camp', 'temple', 'epave', 'grotte', 'jungle'][i]) ||
          paid[0],
        key('A', i + 1),
        'Adopter · ' + buddies[i],
      )
    }
    if (g === 'G11') offer(entry(r, 'jungle') || paid[0], 'R06', 'Poursuivre le singe')
    if (f.rare === n) offer(entry(r, 'plage') || paid[0], 'L08', 'Sur la trace du dinosaure')
    if (f.islet >= n) offer(entry(r, 'sable') || paid[0], 'L04', 'Îlot · +12')
    if (f.mine === n) offer(paid[0], 'L09', 'Mine refroidie · 4→35', true)
    if (f.pearls === n) offer(paid[0], 'L01', 'Perles · 4→35', true)
    if (entry(r, 'volcan') && r.islandRandom() < 0.4)
      offer(entry(r, 'volcan'), 'R16', 'Diamant · 8 ou 25 · risque 40 %', true)
    for (const b of w.buildings) {
      let x = entry(r, b.place)
      if (b.id === 'C01' || b.id === 'C04')
        offer(x, b.id, b.id === 'C01' ? 'Traverser le pont · +3' : 'Port · excursion +4')
      if (b.id === 'C08') offer(x, 'DEPOSIT', 'Dépôt · frais de 1 pour visiteurs')
      if (b.id === 'C07' && x) x.trap = true
    }
  }
  if (r.forced && n === 1) {
    const x = paid.at(-1)
    x.crack = false
    if (r.forced === 'R12') x.gold = 4
    if (r.forced === 'R32') for (const p of r.players) p.flags.curse = 3
    if (/^[DP]/.test(r.forced)) x.social = r.forced
    else offer(x, r.forced, 'Essai · ' + r.forced, ['L01', 'L06', 'L09', 'R16'].includes(r.forced))
  }
  for (const x of r.places) {
    x.tag = [
      x.wind ? 'Vent' : '',
      x.danger ? '⚠' : x.trap ? '🪤' : '',
      x.social ? interactions[interact.indexOf(x.social)] || 'Défi' : '',
      x.offers.length ? (x.offers.some((o) => o.id[0] === 'M') ? 'Marché' : '✦') : '',
    ]
      .filter(Boolean)
      .join(' ')
  }
  for (const p of r.players) {
    p.receipt = []
    p.initial = p.gold
    p.loss = 0
    if (r.forced && n === 1) {
      change(r, p, 20, 'Dotation du laboratoire')
      if (r.forced === 'P06' || r.forced === 'R35')
        p.item = r.players.indexOf(p) % 2 ? 'Bouée' : 'Ancre'
    }
    p.cap = expose(p)
    p.helped = false
    if (p.buddyUntil < n) p.buddy = null
    if (g === 'G04' && !p.item) give(r, p, pick(r, tools.slice(0, 20)).name)
    if (p.flags.rescue === n) change(r, p, 5, 'Radio')
    if (p.flags.egg === n) {
      p.buddy = 'Bébé dragon'
      p.buddyUntil = n + 2
      delete p.flags.egg
    }
    p.activeBuddy = p.buddy
    p.cache = pick(r, paid).id
    p.net = (entry(r, 'jungle') || entry(r, 'plage') || paid[0]).id
    p.tip = privateTip(r, p)
    p.flags.torch = f.lights === n
    if (p.buddy === 'Grenouille' && f.ore?.at === n + 1) {
      const x = paid[0]
      offer(x, 'FROG', 'Grenouille · raccourci +3')
    }
    if (p.flags.reveal && w.fog.some((x) => !x.open)) delete p.flags.reveal
  }
  if (f.lights === n) w.lights = true
  else delete w.lights
  return r.places
}
const requirements = [
  ['plage', 'grotte', 'epave'],
  null,
  ['jungle', 'plage', 'epave'],
  ['grotte', 'volcan', 'temple'],
  null,
  null,
  ['plage', 'temple', 'camp'],
  null,
]
function neededSite(id, place) {
  return requirements[id]?.includes(place)
}
function privateTip(r, p) {
  const { world: w } = r,
    parts = []
  const trace = w.fog.find((z) => !z.open)
  if (p.buddy === 'Perroquet' || w.buildings.some((b) => b.id === 'C03' && b.owner === p.id))
    parts.push(w.nextDanger ? 'Bientôt · ' + w.nextDanger : 'Horizon dégagé')
  if (trace && (p.flags.reveal || p.buddy === 'Aigle' || r.follow.lights === r.round))
    parts.push(trace.name + ' · ' + entry(r, trace.place)?.name)
  if (p.item === 'Carte au trésor') parts.push('Cache +7 · ' + entry(r, p.cache)?.name)
  if (p.item === 'Filet') parts.push('Filet +4 · ' + entry(r, p.net)?.name)
  if (p.flags.contract) parts.push('15 en attente · volcan ×' + p.flags.contract)
  if (p.flags.egg) parts.push('Éclosion · manche ' + p.flags.egg)
  if (p.flags.curse) parts.push('Malédiction · prochaine part −3 max.')
  if (p.flags.blessing) parts.push('Bénédiction +9')
  if (p.flags.fossil) parts.push('Fossile · mine +7')
  if (p.flags.ancient) parts.push('Pièce · marchand +6')
  if (p.buddy) parts.push(p.buddy + ' · ' + (p.buddyUntil - r.round + 1) + ' tour(s)')
  return parts.join(' · ')
}
function npc(r, id) {
  return r.players.find((p) => p.id === id)
}
function cue(p, message) {
  p.receipt.push({ label: message, delta: 0 })
}
function secure(r, p, amount) {
  const k = Math.min(amount, bag(p))
  if (k > 0) deposit(r, p, k)
  return k
}
function protect(r, p, theft=true) {
  const v = r.results[p.id]
  return (
    v.auto ||
    p.away ||
    v.place !== p.choice?.place ||
    v.fog ||
    v.scene === 'L10' ||
    (theft && v.item === 'Bouclier')
  )
}
function drain(r, p, k, label, to = null) {
  if (protect(r, p, !!to)) return 0
  const loss = Math.min(k, bag(p), Math.max(0, p.cap - p.loss))
  if (loss <= 0) return 0
  if (to && p.activeBuddy === 'Caméléon' && !p.helped) {
    p.helped = true
    cue(p, 'Vol déjoué par le caméléon')
    return 0
  }
  change(r, p, -loss, label)
  p.loss += loss
  if (to) change(r, to, loss, label + ' · ' + p.name)
  return loss
}
function restore(r, p) {
  const v = r.results[p.id]
  if (v.refund || !v.item) return
  v.refund = true
  p.stats[6] = Math.max(0, p.stats[6] - 1)
  give(r, p, v.item)
  r.log.push(p.name + ' · ' + v.item + ' rendu')
}
function beforeTravel(r, p) {
  const a = p.choice
  const x = entry(r, a?.place)
  if (!a || !x) return
  const pressed = a.use && p.item
  if (['Téléporteur', 'Grappin'].includes(pressed) && a.scene) {
    const z = r.world.fog.find((z) => z.id === a.scene && (z.open || pressed === 'Grappin'))
    if (z && entry(r, z.place)?.offers.some((o) => o.id === a.scene)) {
      a.place = z.place
      a.transit = true
    }
  }
  if (
    r.world.event === 'G09' &&
    x.wind &&
    pressed !== 'Parapluie' &&
    p.buddy !== 'Grenouille' &&
    !a.scene
  ) {
    const safe = r.places.find((y) => y.gold && !y.danger && !y.crack && y.id !== x.id)
    if (safe) {
      a.place = safe.id
      a.assisted = true
      cue(p, 'Vent · retour à ' + safe.name)
    }
  }
}
function useTool(r, p) {
  const v = r.results[p.id],
    a = p.choice || {},
    w = r.world,
    f = r.follow
  if (!v.item) return
  const target = npc(r, v.who)
  switch (v.item) {
    case 'Dynamite': {
      const next = r.cal.slice(r.round).find((c) => c.active.includes(v.place))
      if (!next || v.place === 'camp' || v.place === 'volcan' || v.place === 'pirate')
        return restore(r, p)
      ;(f.cracks ??= []).push({ site: v.place, at: r.round + 1 })
      break
    }
    case 'Clé':
      if (v.place !== 'epave' || v.fall) return restore(r, p)
      change(r, p, 7, 'Coffre à clé')
      break
    case 'Longue-vue': {
      const z = w.fog.find((x) => !x.open && x.place === v.place)
      if (!z) return restore(r, p)
      cue(p, z.name + ' · ' + z.clue)
      break
    }
    case 'Torche':
      if (w.event !== 'G10') return restore(r, p)
      break
    case 'Filet':
      if (v.place !== p.net || v.fall) return restore(r, p)
      change(r, p, 4, 'Filet')
      break
    case 'Carte au trésor':
      if (v.place !== p.cache || v.fall) return restore(r, p)
      change(r, p, 7, 'Carte au trésor')
      break
    case 'Fausse carte':
      if (!target || r.round >= r.rounds || target.flags.fake) return restore(r, p)
      target.flags.fake = r.round + 1
      target.fakeAnswer = { path: pick(r, ['A', 'B']), source: p.id }
      break
    case 'Parapluie':
      if (w.event !== 'G09') return restore(r, p)
      break
    case 'Perroquet mécanique':
      if (!r.lastTool || r.round >= r.rounds) return restore(r, p)
      give(r, p, r.lastTool)
      break
    case 'Tornade':
      if (r.round >= r.rounds || f.swap === r.round + 1) return restore(r, p)
      f.swap = r.round + 1
      break
    case 'Grappin':
    case 'Téléporteur':
      if (!a.transit || v.place !== a.place) return restore(r, p)
      break
    case 'Clone': {
      const other = r.places.find((x) => x.id !== v.place && x.gold)
      if (!other) return restore(r, p)
      change(r, p, 3, 'Clone · ' + other.name)
      break
    }
    case 'Inversion de gravité': {
      const rescued = r.players.filter((q) => r.results[q.id].fall && !r.results[q.id].rescued)
      if (!rescued.length) return restore(r, p)
      for (const q of rescued) {
        r.results[q.id].rescued = true
        change(r, q, 2, 'Inversion de gravité')
      }
      break
    }
    case 'Aspirateur': {
      const k = Math.min(5, r.remainders)
      if (!k) return restore(r, p)
      r.remainders -= k
      change(r, p, k, 'Restes de partage')
      break
    }
  }
}
function rewards(r, p) {
  const v = r.results[p.id],
    flags = p.flags
  if (flags.fake === r.round) {
    const target = p.choice?.path === p.fakeAnswer?.path ? p : npc(r, p.fakeAnswer?.source)
    if (target) change(r, target, 2, 'Fausse carte')
    delete flags.fake
    delete p.fakeAnswer
  }
  if (v.fall) return
  if (v.place === 'volcan' && flags.contract > 0 && --flags.contract === 0)
    change(r, p, 15, 'Contrat rempli')
  if (v.scene === 'L09' && flags.fossil) {
    change(r, p, 7, 'Deux fossiles')
    delete flags.fossil
  }
  if (v.scene?.startsWith('M') && flags.ancient) {
    change(r, p, 6, 'Pièce ancienne')
    delete flags.ancient
  }
  if (v.gain > 0) {
    if (flags.doubleSmall && v.gain <= 5) {
      change(r, p, v.gain, 'Trèfle')
      delete flags.doubleSmall
    }
    if (flags.blessing) {
      change(r, p, 9, 'Bénédiction')
      delete flags.blessing
    }
    if (flags.curse) {
      change(r, p, -Math.min(flags.curse, v.gain), 'Malédiction')
      delete flags.curse
    }
  }
  if (p.buddy === 'Singe' && v.count > 1 && v.gain > 0) {
    change(r, p, 1, 'Singe')
    p.helped = true
  }
  if (p.buddy === 'Chien' && p.visits[v.place] === 1) {
    change(r, p, 2, 'Chien')
    p.helped = true
  }
  if (v.place === 'camp') {
    const amount = secure(r, p, bag(p))
    p.stats[16] += amount
  }
}
function buildingVisit(r, p, b) {
  const v = r.results[p.id],
    owner = npc(r, b.owner)
  if (!owner || v.fall || b.place !== v.place) return
  const self = b.owner === p.id
  b.paid ??= 0
  function income(value, limit) {
    const n = Math.min(value, limit - b.paid)
    if (n > 0) {
      b.paid += n
      change(r, owner, n, buildings[+b.id.slice(1) - 1])
    }
  }
  if (b.id === 'C06' && v.gain > 0) income(1, 6)
  if (v.scene === 'C01' && b.id === 'C01') {
    change(r, p, 3, 'Pont')
    b.seen ??= []
    if (!self && !b.seen.includes(p.id)) {
      b.seen.push(p.id)
      income(2, 8)
    }
  }
  if (v.scene === 'C04' && b.id === 'C04') {
    change(r, p, 4, 'Excursion')
    income(2, 8)
  }
  if (v.scene === 'DEPOSIT' && b.id === 'C08') {
    if (!self && b.paid < 6) {
      if (!bag(p)) return
      change(r, p, -1, 'Frais bancaires')
      income(1, 6)
    }
    secure(r, p, bag(p))
  }
}
function groups(r) {
  const ids = new Set()
  const request = (id, group, place, pot) => {
    for (const p of group) ids.add(p.id)
    r.requests.push({ id, place, players: group.map((p) => p.id), pot })
  }
  for (const x of r.places) {
    const here = r.players.filter((p) => r.results[p.id].place === x.id && !r.results[p.id].fall)
    const rest = []
    for (const p of here) {
      const v = r.results[p.id]
      if (v.scene) {
        if (v.scene === 'FROG') {
          if (p.buddy === 'Grenouille') change(r, p, 3, 'Raccourci')
          continue
        }
        if (
          v.scene === 'DEPOSIT' ||
          (['C01', 'C04'].includes(v.scene) &&
            r.world.buildings.some((b) => b.id === v.scene && b.place === x.id))
        )
          continue
        request(v.scene, [p], x.id)
      } else rest.push(p)
    }
    if (x.social && rest.length >= 2) {
      let social = x.social
      if (rest.length > 2 && !['P03', 'P04'].includes(social)) social = 'P04'
      if (social === 'P06' && rest.some((p) => !p.item)) social = 'P04'
      request(
        social,
        rest,
        x.id,
        rest.length === here.length ? x.gold : Math.floor(x.gold / here.length) * rest.length,
      )
    }
    if (r.round <= 1) continue
    for (const p of rest) {
      if (ids.has(p.id) || rest.length > 1 || r.results[p.id].item === 'Clé') continue
      const available = encounters.filter(
        (e) => e.place === x.id && e.id !== 'R16' && eligibleEncounter(r, p, e.id),
      )
      if (!available.length) continue
      if ((p.skips || 0) >= 3 || r.islandRandom() < 0.35) {
        const unseen = available.filter((e) => !p.history.includes(e.id))
        const e = pick(r, unseen.length ? unseen : available)
        p.history.push(e.id)
        p.skips = 0
        request(e.id, [p], x.id)
      } else p.skips++
    }
  }
}
export function land(r) {
  if (r.landed === r.round) return
  r.landed = r.round
  r.requests = []
  const order = mix(r.players, rng(r.seed))
  for (const p of order) beforeTravel(r, p)

  resolve(r)
  for (const p of order) {
    const v = r.results[p.id],
      x = entry(r, v.place)
    const delta = v.gain
    const label = v.fall
      ? 'Plouf · ' + x.name
      : v.count > 1 && x.gold
        ? x.name + ' · ' + x.gold + ' ÷ ' + v.count
        : x.name
    p.receipt.push({ label, delta })
    const explicit =
      !v.fall && v.place === p.choice?.place && x.offers?.find((a) => a.id === p.choice.scene)
    v.scene = explicit?.id || null
    if (v.scene === 'R21' && v.item === 'Clé') v.scene = null
    const site = r.world.fog.find((z) => z.id === v.scene)
    v.fog = !!site && !site.open
    if (v.fog) site.unlock = r.round + 1
    if (v.scene === 'L10') v.exit = p.choice.exit
    if (
      explicit?.replace ||
      v.scene === 'L10' ||
      v.fog ||
      v.auto ||
      p.away ||
      v.place !== p.choice?.place
    )
      p.cap = 0
  }
  for (const p of order) useTool(r, p)
  for (const p of order) rewards(r, p)
  for (const p of order) for (const b of r.world.buildings) buildingVisit(r, p, b)
  groups(r)
}

// Start with a snapshot of completed steps. Simultaneous contributors all
// qualify for the same step, without increasing global progress twice.
function contribute(r) {
  const quest = r.world.quest,
    n = r.round
  if (!quest || quest.done || n === 1) return
  const contributions = []
  const taken = new Set(r.visited)
  for (const p of r.players) {
    const v = r.results[p.id],
      id = quest.id
    if (v.fall) continue
    let site = v.place
    if (id === 0 && v.scene === 'L06') site = 'grotte'
    if (
      [0, 2].includes(id) &&
      site === 'plage' &&
      r.visited.includes('plage') &&
      (r.follow.debris || !r.cal.slice(n).some((c) => c.active.includes('epave')))
    )
      site = 'epave'
    if (id === 1 && !['plage', 'epave', 'sable', 'grotte'].includes(site)) continue
    if (id === 4 && site !== 'jungle' && v.scene !== 'L02') continue
    if (requirements[id] && !neededSite(id, site)) continue
    const step = id === 1 ? 'tortues' + n + site : id === 4 ? 'banane' + n : site
    if (r.visited.includes(step) || p.questSteps.includes(step)) continue
    p.questSteps.push(step)
    p.stats[19]++
    contributions.push(p)
    if (taken.has(step)) continue
    taken.add(step)
    quest.progress = Math.min(quest.goal, quest.progress + (id === 1 && site === 'plage' ? 2 : 1))
  }
  r.visited = [...taken]
  quest.steps = [...r.visited]
  quest.done = quest.progress >= quest.goal
  for (const p of contributions) {
    const bonus = Math.min(8 - (r.qPaid[p.id] || 0), quest.done ? 6 : 2)
    if (bonus > 0) change(r, p, bonus, 'Quête · ' + quest.name)
    r.qPaid[p.id] = (r.qPaid[p.id] || 0) + bonus
  }
  if (!quest.done) return
  const field = ['cove', 'sand', 'islet', 'cascade', 'market', 'lights', 'cove', 'lights'][quest.id]
  r.follow[field] = n + 1
  quest.reward = [
    'Crique au trésor',
    'Banc sûr',
    'Passe de sable',
    'Cascade ouverte',
    'Marché du village',
    'Caches éclairées',
    'Prisonnier libéré',
    'Créature éveillée',
  ][quest.id]
}
function discovery(r) {
  for (const site of r.world.fog.filter((z) => !z.open && z.unlock === r.round + 1)) {
    const group = r.players.filter((p) => r.results[p.id].scene === site.id)
    for (const p of group) {
      p.stats[15]++
      change(r, p, group.length === 1 ? 3 : 2, 'Découverte · ' + site.name)
    }
  }
}
function risks(r) {
  const w = r.world,
    g = w.event
  const order = mix(r.players, rng(r.seed))
  for (const p of order) {
    const v = r.results[p.id],
      x = entry(r, v.place)
    if (x.danger && v.item !== 'Assurance' && !v.fall) {
      if (
        ((p.activeBuddy === 'Tortue' && ['G08', 'G13'].includes(g)) ||
          (p.activeBuddy === 'Bébé dragon' && x.id === 'volcan')) &&
        !p.helped
      ) {
        p.helped = true
        cue(p, p.buddy + ' · sac protégé')
      } else if (!p.flags.insured) drain(r, p, p.cap, 'Catastrophe')
    }
    const trap = w.buildings.find(
      (b) => b.id === 'C07' && b.place === v.place && b.owner !== p.id && b.round < r.round,
    )
    if (trap && x.trap && !protect(r, p) && !v.fall) {
      if (p.activeBuddy === 'Crabe' && !p.helped) {
        p.helped = true
        cue(p, 'Piège neutralisé')
      } else drain(r, p, 3, 'Piège', npc(r, trap.owner))
      w.buildings = w.buildings.filter((b) => b !== trap)
    }
  }
  for (const p of order) {
    const v = r.results[p.id]
    if (v.item !== 'Boomerang') continue
    const target = npc(r, v.who)
    if (!target || !drain(r, target, 3, 'Boomerang', p)) restore(r, p)
  }
  for (const p of order) {
    const v = r.results[p.id]
    if (
      v.item &&
      v.item !== 'Perroquet mécanique' &&
      !v.refund &&
      tools.slice(0, 20).some((o) => o.name === v.item)
    )
      r.lastTool = v.item
  }
}
export function settle(r) {
  if (r.paid === r.round) return
  r.paid = r.round
  finishScenes(r)
  for (const p of r.players) {
    const scene = r.scenes?.find((x) => x.players.includes(p.id))
    if (
      scene?.message &&
      !p.receipt.some(
        (x) => x.label === scene.message || (x.delta && scene.message.startsWith(x.label + ' · ')),
      ) &&
      !['Aucune dépense', 'Tu conserves tes gains'].includes(scene.message)
    )
      cue(p, scene.message)
    if (scene?.stairs && !scene.message?.startsWith('La salle'))
      p.stats[7] = Math.max(p.stats[7], Number.parseInt(scene.message) || 0)
    p.stats[17] = p.flags.shops?.length || 0
    p.stats[18] = Number(!!p.flags.deep)
  }
  risks(r)
  discovery(r)
  contribute(r)
  for (const p of r.players) {
    const v = r.results[p.id]
    const net = p.gold - p.initial
    v.text = (v.fall ? 'Plouf ! ' : entry(r, v.place).name + ' · ') + (net >= 0 ? '+' : '') + net
  }
}
function bossOutcome(r) {
  const f = r.follow,
    n = r.round + 1
  let code = r.game
  if (r.players.length === 2 && code?.startsWith('C'))
    code = ['B01', 'B02', 'B03', 'B04'][r.round % 4]
  if (!/^B0[1-4]$/.test(code)) return
  const win = r.boss ? !r.ctx.scores[r.boss] : !!r.ctx.scores[r.players[0].id]
  const effect = {
    B01: win ? 'Banc de perles accessible' : 'Plage partiellement fermée',
    B02: win ? 'Épave libérée · coffre de 12' : 'Mât perdu · fragment sur la plage',
    B03: win ? 'Mine refroidie et accessible' : 'Coulée de lave · détour',
    B04: win ? 'Marché cosmique' : 'Marchand déplacé',
  }[code]
  r.world.aftermath = { code, win, turn: n, effect }
  if (code === 'B01') {
    if (win) f.pearls = n
    else {
      f.closed = n
      f.site = 'plage'
    }
  } else if (code === 'B02') {
    if (win) f.mast = n
    else f.debris = n
  } else if (code === 'B03') {
    if (win) f.mine = n
    else {
      f.closed = n
      f.site = 'volcan'
    }
  } else if (win) f.cosmic = n
  else f.market = n
}
export function afterChallenge(r) {
  if (r.rewarded === r.round) return
  r.rewarded = r.round
  bossOutcome(r)
  for (const p of r.players) {
    const cabin = r.world.buildings.find(
      (b) => b.owner === p.id && b.id === 'C02' && b.round < r.round,
    )
    if (cabin && (cabin.paid || 0) < 6) {
      cabin.paid = (cabin.paid || 0) + 1
      change(r, p, 1, 'Cabane')
    }
    if (r.round === r.rounds) {
      if (p.flags.rescue > r.round) change(r, p, 5, 'Dernier appel radio')
      if (p.flags.egg > r.round) change(r, p, 3, 'Œuf sans éclosion')
      if (p.item) {
        p.item = null
        change(r, p, 2, 'Poche finale')
      }
      p.flags = {}
    }
    if (r.round % 3 === 0) secure(r, p, Math.floor(bag(p) / 2))
  }
}
