import { tools, buddies, secrets } from './catalog.js'
import { change } from './wallet.js'
import { adopt, award, bag, close, earn, form, mark, random, replacePet } from './adventure-core.js'
import { encounters } from './adventure-data.js'

const spots = {
  grotte: 'la grotte',
  volcan: 'le volcan',
  plage: 'la plage',
  jungle: 'la jungle',
  temple: 'le temple',
  epave: 'l’épave',
  camp: 'le camp',
}
export function clue(r) {
  const f = r.world.fog?.find((x) => !x.open)
  if (!f) return ''
  return (
    (secrets.find((x) => x.id === f.id)?.name || f.clue) + ' près de ' + (spots[f.place] || f.place)
  )
}
export function eligibleEncounter(r, p, id) {
  const left = r.rounds - r.round
  const future = left > 0
  if (!encounters.some((x) => x.id === id)) return false
  if (['R01', 'R09', 'R24', 'R26', 'R27', 'R31', 'R34'].includes(id) && !future) return false
  switch (id) {
    case 'R02':
    case 'R20':
      return future && !!r.world.nextDanger
    case 'R05':
      return future && !p.flags.fossil && !!r.world.mineGuaranteed
    case 'R09':
      return !p.flags.doubleSmall
    case 'R10':
    case 'R11':
    case 'R14':
    case 'R23':
    case 'R28':
      return future && !!clue(r)
    case 'R12':
      return (r.results[p.id]?.gain ?? 0) <= 4
    case 'R13':
      return !!r.world.nextMerchant && future && !p.flags.ancient
    case 'R16':
      return !r.results[p.id]?.gain
    case 'R17':
      return left >= 3 && !p.flags.egg
    case 'R26':
      return !p.flags.blessing && bag(p) >= 5
    case 'R27':
      return !p.flags.curse
    case 'R30':
      return r.world.quest?.progress < r.world.quest?.goal
    case 'R33':
      return !!r.world.nextMerchant && future
    case 'R35':
      return future && !!p.item && p.item !== tools[2].name
    default:
      return true
  }
}
export function startEncounter(r, s, p) {
  const meta = encounters.find((x) => x.id === s.id)
  s.title = meta.title
  s.icon = meta.icon
  if (s.id === 'R16') s.credit = r.results[p.id]?.gain || 0
  if (s.id === 'R21' && r.results[p.id]?.item === 'Clé') earn(r, s, p, 7, 'Clé engagée')
  if (s.id === 'R07') {
    const others = r.players.filter((x) => x.id !== p.id)
    s.friend = others[random(r, others.length)]
  }
}
const mini = {
  R03: { name: 'Pinces', buttons: ['🦀', '🦞', '🦐'], amount: 6 },
  R04: { name: 'Dénoue le filet', buttons: ['🪢', '⚓', '🐚'], amount: 0 },
  R08: { name: 'Attrape la clé au vert', timing: true, amount: 0 },
  R15: { name: 'Écho des cristaux', buttons: ['🔹', '🔶', '💎'], amount: 5 },
  R18: { name: 'Saute au vert', timing: true, amount: 5 },
  R21: { name: 'Tourne au vert', timing: true, amount: 5 },
  R25: { name: 'Pompe au vert', timing: true, taps: 3, amount: 6 },
  R29: { name: 'Torches', buttons: ['🔥', '🕯️', '🪔'], amount: 5 },
}
function skill(r, s, p) {
  const spec = mini[s.id]
  const elapsed = r.time - s.begin
  function success() {
    if (s.id === 'R08') return award(r, s, p, 'Clé')
    if (s.id === 'R04') return close(s, 'Filet défait · rien de perdu')
    earn(r, s, p, spec.amount, 'Réussi !')
  }
  if (spec.timing) {
    const pos = elapsed % 1550
    const green = pos >= 600 && pos < 1250
    const beat = Math.floor(elapsed / 1550)
    return form(spec.name + (spec.taps ? ' · ' + s.count + ' / 3' : ''), { meter: pos / 1550 }).add(
      'tap',
      green ? '🟢 Maintenant !' : 'Attends…',
      () => {
        if (!green) return close(s, 'Manqué · sac intact')
        if (s.beat === beat) return
        s.beat = beat
        if (++s.count >= (spec.taps || 1)) success()
      },
      { good: green },
    )
  }
  if (elapsed < 2250)
    return form('Retiens les trois signes', {
      banner:
        spec.buttons[s.pattern[Math.floor(elapsed / 750)]] +
        '   ' +
        (1 + Math.floor(elapsed / 750)) +
        ' / 3',
    })
  const ui = form('Rejoue la série · ' + s.count + ' / 3')
  spec.buttons.forEach((label, i) =>
    ui.add('symbol' + i, label, () => {
      if (i !== s.pattern[s.count]) return close(s, 'Manqué · aucune perte')
      if (++s.count === 3) success()
    }),
  )
  return ui
}
export function encounter(r, s, p) {
  if (s.begin != null) return skill(r, s, p)
  const ui = form('Bonus de visite · ton sac est protégé.')
  const add = (key, label, fn, opts) => ui.add(key, label, fn, opts)
  const gain = (n, label = 'Garder') =>
    add('keep', label + ' +' + n, () => earn(r, s, p, n), { good: true })
  const offer = (label, key, value, result) =>
    add('offer', label, () => mark(s, p, key, value, result))
  const tool = (i, label) =>
    add('tool', label || tools[i].name, () => award(r, s, p, tools[i].name))
  const buddy = (i) => add('friend', replacePet(p, buddies[i]), () => adopt(r, s, p, i))
  const start = () => {
    s.begin = r.time
    s.count = 0
    s.pattern = Array.from({ length: 3 }, () => random(r, 3))
  }
  const miniGame = (label) => add('play', label, start)
  const hint = (label, detail) => add('hint', label, () => close(s, detail))
  const secret = (label) =>
    offer(label, 'reveal', true, clue(r) || 'Cherche les bulles sur la côte.')
  const lost = () => close(s, 'Aucun gain · sac intact')
  const randomGold = (chance, n) => (random(r, 100) < chance ? earn(r, s, p, n) : lost())
  switch (s.id) {
    case 'R01':
      buddy(2)
      gain(2, 'Fouiller')
      break
    case 'R02':
      hint('Lire le danger', r.world.nextDanger)
      gain(2, 'Vendre')
      break
    case 'R03':
      gain(2)
      miniGame('Pinces dans l’ordre · +6')
      break
    case 'R04':
      gain(2)
      add('open', 'Ouvrir · 75 % objet, 25 % filet', () =>
        random(r, 4) < 3 ? award(r, s, p, tools[random(r, 20)].name) : start(),
      )
      break
    case 'R05':
      offer('Mine · +7 au second fossile', 'fossil', 7, 'Fouille la mine avant la fin.')
      gain(3, 'Vendre')
      break
    case 'R06': {
      const risk = Math.min(2, r.results[p.id].gain, bag(p))
      ui.text = 'Seule ta récolte est exposée.'
      ui.pass(s, 'Sauver la récolte')
      add(
        'chase',
        '+6 ou 25 % de perdre ' + risk,
        () => earn(r, s, p, random(r, 4) === 0 ? -risk : 6, 'Poursuite'),
        { risk: true },
      )
      break
    }
    case 'R07':
      add('eat', 'Manger · 50 % +4', () => randomGold(50, 4))
      add('share', 'Offrir à ' + s.friend.name + ' · +2 chacun', () => {
        change(r, s.friend, 2, 'Banane de ' + p.name)
        earn(r, s, p, 2, 'Banane partagée')
      })
      ui.pass(s, 'Ignorer')
      break
    case 'R08':
      ui.pass(s, 'Contourner')
      miniGame('Attraper la clé')
      break
    case 'R09':
      offer(
        'Doubler la prochaine part ≤5',
        'doubleSmall',
        true,
        'Prochaine petite récolte doublée.',
      )
      gain(2)
      break
    case 'R10':
      secret('Éclairer la piste')
      add('spores', '50 % +6 ou fumée', () =>
        random(r, 2) ? earn(r, s, p, 6) : close(s, '💨 Un gros nuage et… rien !'),
      )
      break
    case 'R11':
      gain(2, 'Clair')
      add('dark', 'Sombre · 50 % +6', () => randomGold(50, 6))
      secret('Fissure · indice')
      break
    case 'R12': {
      const share = r.results[p.id].gain
      ui.pass(s, 'Garder ' + share)
      if (share <= 4)
        add('enter', 'Descendre · entrée 4', () => {
          s.credit = share
          s.stairs = true
          s.level = 0
        })
      break
    }
    case 'R13':
      offer('Marchand · +6', 'ancient', 6, 'Pièce à échanger au marché.')
      gain(2)
      break
    case 'R14':
      secret('Sauter · révélation')
      gain(2, 'Corde')
      break
    case 'R15':
      miniGame('Trois notes · +5')
      gain(2, 'Éclat')
      break
    case 'R16':
      ui.text = 'Risque limité à cette offre.'
      add('bank', 'Encaisser 8', () => crater(r, s, p, 8), { good: true })
      add('try', 'Tenter 25 · 40 % d’échec', () => crater(r, s, p, random(r, 100) < 40 ? 0 : 25), {
        risk: true,
      })
      break
    case 'R17':
      offer(
        'Bébé dragon · dans 2 tours' + (p.buddy ? ' à la place de ' + p.buddy : ''),
        'egg',
        r.round + 2,
        'Éclosion à la manche ' + (r.round + 2),
      )
      gain(3)
      break
    case 'R18':
      ui.pass(s)
      miniGame('Sauter · +5')
      break
    case 'R19':
      gain(3, 'Vendre')
      tool(1, 'Forger un bouclier')
      break
    case 'R20':
      hint('Observer le danger', r.world.nextDanger)
      gain(2)
      break
    case 'R21':
      miniGame('Forcer · +5')
      gain(2, 'Fouiller')
      break
    case 'R22':
      ui.pass(s)
      add('purse', 'Bourse · 60 % +6', () =>
        random(r, 100) < 60 ? earn(r, s, p, 6) : close(s, '🔔 Réveil du pirate · +0'),
      )
      break
    case 'R23':
      secret('Réparer · ouvrir une piste')
      gain(2, 'Cuivre')
      break
    case 'R24':
      buddy(5)
      tool(13)
      break
    case 'R25':
      miniGame('Pomper 3 fois · +6')
      gain(2)
      break
    case 'R26': {
      const ok = bag(p) >= 5
      if (!s.confirm)
        add(
          'offer',
          'Donner 5 · bénédiction +9',
          () => {
            s.confirm = true
          },
          { disabled: !ok },
        )
      else
        add(
          'confirm',
          'Confirmer −5 du sac',
          () => {
            if (change(r, p, -5, 'Offrande'))
              mark(s, p, 'blessing', 9, '+9 à la prochaine collecte réussie.')
          },
          { disabled: !ok },
        )
      ui.text = 'Prochaine collecte réussie · +9.'
      ui.pass(s, 'Garder mon sac')
      break
    }
    case 'R27':
      ui.text = 'Malédiction · jusqu’à −3 sur la prochaine récolte.'
      add(
        'take',
        '+5 · 40 % de malédiction',
        () => {
          const bad = random(r, 100) < 40
          if (bad) p.flags.curse = 3
          earn(r, s, p, 5, bad ? 'Maudit' : 'Statue')
        },
        { risk: true },
      )
      ui.pass(s, 'S’incliner')
      break
    case 'R28':
      gain(4, 'Or')
      tool(1)
      secret('Dévoiler un secret')
      break
    case 'R29':
      miniGame('Allumer dans l’ordre · +5')
      tool(11)
      break
    case 'R30':
      hint(
        'Lire la fresque',
        r.world.quest?.hint ||
          r.world.quest?.name + ' · reste ' + (r.world.quest?.goal - r.world.quest?.progress),
      )
      gain(2, 'Préserver')
      break
    case 'R31':
      buddy(3)
      gain(3, 'Gardien')
      break
    case 'R32':
      add('rest', 'Lever la malédiction', () => mark(s, p, 'curse', 0, 'Repos bien mérité !'), {
        disabled: !p.flags.curse,
      })
      tool(0, 'Réparer la bouée')
      break
    case 'R33':
      hint('Date du marché', 'Marchand à la manche ' + r.world.nextMerchant)
      gain(2)
      break
    case 'R34':
      offer('Radio · +5 au prochain tour', 'rescue', r.round + 1, '+5 à la prochaine manche.')
      gain(2)
      break
    case 'R35':
      add(
        'swap',
        'Remplacer ' + (p.item || 'la poche') + ' par la Pelle',
        () => {
          p.item = 'Pelle'
          close(s, 'Pelle équipée')
        },
        { disabled: !p.item },
      )
      gain(1)
      break
  }
  return ui
}
export function crater(r, s, p, amount) {
  change(r, p, amount - s.credit, 'Diamant du cratère')
  close(s, 'Cratère · ' + amount + ' pièces')
}
