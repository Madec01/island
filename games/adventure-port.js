import { buildings } from './catalog.js'
import { change } from './wallet.js'
import { bag, close, earn, form, member, random } from './adventure-core.js'

export const plans = [
  [5, '🌉', 'Raccourci public. +2 par nouvel adversaire, max. 8.'],
  [3, '🛖', '+1 par manche suivante, six fois maximum.'],
  [4, '🔭', 'Révèle un danger ou une valeur cachée.'],
  [5, '⚓', 'Ouvre une excursion. +2 par départ, max. 8.'],
  [3, '🛡️', 'Protège ce lieu d’une catastrophe, une fois.'],
  [5, '⛏️', 'Pot augmenté de 3. +1 par exploitation, max. 6.'],
  [2, '🪤', 'Transfère jusqu’à 3 d’un sac adverse exposé.'],
  [4, '🏦', 'Dépôt gratuit pour toi, +1 par visiteur, max. 6.'],
].map(([price, icon, rule], i) => ({ id: 'C0' + (i + 1), title: buildings[i], price, icon, rule }))

function available(r, s, p, b) {
  const left = r.rounds - r.round
  if (left <= 0 || r.world.buildings.some((x) => x.id === b.id && x.place === s.place)) return false
  if (b.id === 'C07' && s.place === 'camp') return false
  if (b.id === 'C08' && s.place === 'camp') return false
  return true
}
export function openWorkshop(r, s, p) {
  s.title = 'Atelier'
  s.icon = '🛠️'
  const options = plans.filter((b) => (s.id === 'WORK' || s.id === b.id) && available(r, s, p, b))
  const offset = options.length ? random(r, options.length) : 0
  s.plans = options.slice(offset).concat(options.slice(0, offset)).slice(0, 2)
  s.priority = random(r, 2 ** 30)
  if (s.plans.length === 0) close(s, 'Atelier fermé')
}
export function workshop(r, s, p) {
  if (s.claim) return form('Emplacement demandé. Paiement seulement après attribution.')
  const old = plans.find((b) => r.world.buildings.some((x) => x.owner === p.id && x.id === b.id))
  const left = r.rounds - r.round
  if (s.preview) {
    const b = s.preview
    const ui = form(b.rule, {
      banner:
        b.title +
        ' · ' +
        left +
        ' tour' +
        (left === 1 ? '' : 's') +
        ' restant' +
        (left === 1 ? '' : 's'),
    })
    ui.add(
      'confirm',
      (old ? 'Remplacer ' + old.title : 'Construire') + ' · −' + b.price,
      () => {
        s.claim = b
      },
      { good: true, disabled: bag(p) < b.price },
    )
    ui.add(
      'back',
      'Retour',
      () => {
        s.preview = null
      },
      { quiet: true },
    )
    return ui.pass(s)
  }
  const ui = form('Sac · ' + bag(p) + ' pièces  |  ' + left + ' manches restantes')
  for (const b of s.plans)
    ui.add(
      b.id,
      b.icon + ' ' + b.title + ' · ' + b.price,
      () => {
        s.preview = b
      },
      { disabled: bag(p) < b.price },
    )
  return ui.pass(s)
}
// A single settlement barrier across workshop scenes; reservations are ordered
// by priorities drawn before input, never by arrival time of a network message.
export function settleWorkshops(r, force = false) {
  const pending = r.scenes.filter((s) => !s.done && s.plans)
  if (!pending.length || (!force && pending.some((s) => !s.claim))) return
  pending.sort((a, b) => a.priority - b.priority || a.players[0].localeCompare(b.players[0]))
  for (const s of pending) {
    const b = s.claim,
      p = member(r, s.players[0])
    if (!b) {
      close(s, 'Aucune construction')
      continue
    }
    if (!available(r, s, p, b) || !change(r, p, -b.price, 'Construction · ' + b.title)) {
      close(s, 'Emplacement indisponible · rien à payer')
      continue
    }
    r.world.buildings = r.world.buildings.filter((x) => x.owner !== p.id)
    r.world.buildings.push({ id: b.id, owner: p.id, place: s.place, round: r.round })
    close(s, b.title + ' en place · −' + b.price)
  }
}
export const casino = [
  ['Roue de fortune', '🎡', '4 secteurs gagnants sur 8', []],
  ['Bonneteau', '🥥', 'Suis la perle sous son gobelet.', ['Gauche', 'Milieu', 'Droite']],
  ['Dés du pirate', '🎲', 'Choisis la moitié du dé.', ['1 – 3', '4 – 6']],
  ['Quitte ou double', '🪙', 'Garde 2 ou tente 4 à 50 %. Aucune mise.', []],
  ['Trois coffres', '🧰', 'Un coffre gagnant sur trois.', ['Bronze', 'Argent', 'Or']],
  ['Course de crabes', '🦀', 'Un seul gagnant sur trois.', ['🔴 Rouge', '🟢 Vert', '🔵 Bleu']],
].map(([title, icon, rule, keys], i) => ({
  id: 'K0' + (i + 1),
  title,
  icon,
  rule,
  keys,
  multiplier: i >= 4 ? 2 : 1,
}))
export function openCasino(r, s) {
  const k = s.id === 'L03' ? random(r, 6) : +s.id.slice(1) - 1
  s.game = casino[k]
  s.title = s.game.title
  s.icon = s.game.icon
  s.ends = r.time + 9900
}
function deal(r, s, p) {
  const { id, multiplier } = s.game
  let result, caption
  if (id === 'K01') {
    result = random(r, 8)
    caption = 'Secteur ' + (result + 1)
  } else if (id === 'K02') {
    result = s.pearl
    caption = 'Perle · ' + s.game.keys[result]
  } else if (id === 'K03') {
    const die = 1 + random(r, 6)
    result = Number(die >= 4)
    caption = 'Dé · ' + die
  } else {
    result = random(r, 3)
    caption = s.game.keys[result] + (id === 'K05' ? ' ouvert' : ' en tête')
  }
  const win = id === 'K01' ? result % 2 === 0 : result === s.guess
  const delta = win ? s.stake * multiplier : -s.stake
  if (!change(r, p, delta, s.title)) return close(s, 'Mise annulée')
  s.result = { id, result, win, caption: caption + ' · ' + (delta > 0 ? '+' : '') + delta }
  s.animEnd = r.time + 1150
}
function startShuffle(r, s) {
  s.shuffle = r.time
  s.path = [0, 1, 2]
  s.pearl = random(r, 3)
  s.origin = s.pearl
  s.swaps = []
  for (let i = 0; i < 4; i++) {
    const a = random(r, 3),
      b = (a + 1 + random(r, 2)) % 3
    s.swaps.push([a, b])
    if (s.pearl === a) s.pearl = b
    else if (s.pearl === b) s.pearl = a
  }
}
export function casinoForm(r, s, p) {
  const { id, rule, keys, multiplier } = s.game
  if (s.result) return form(s.result.caption, { show: s.result })
  if (id === 'K04')
    return form(rule)
      .add('bank', 'Garder +2', () => earn(r, s, p, 2), { good: true })
      .add('try', 'Tenter +4 · 50 %', () => earn(r, s, p, random(r, 2) === 0 ? 4 : 0), {
        risk: true,
      })
  if (!s.stake) {
    const ui = form(rule, { banner: 'Mise facultative · sac ' + bag(p), columns: 3 })
    for (let i = 1; i <= 3; i++)
      ui.add(
        'bet' + i,
        'Miser ' + i,
        () => {
          s.stake = i
          if (id === 'K02') startShuffle(r, s)
        },
        { disabled: i > bag(p) },
      )
    return ui.pass(s, 'Sortir sans miser')
  }
  const ui = form('Perte maximale −' + s.stake + ' · gain net +' + s.stake * multiplier)
  if (id === 'K02' && r.time - s.shuffle < 3400) {
    const t = r.time - s.shuffle
    const state = [0, 1, 2]
    for (let i = 0; i < 4; i++) {
      const [a, b] = s.swaps[i],
        f = Math.max(0, Math.min(1, (t - 800 - i * 610) / 610))
      const x = state.indexOf(a),
        y = state.indexOf(b)
      if (f > 0) {
        state[x] = a + (b - a) * f
        state[y] = b + (a - b) * f
      }
      if (f < 1) break
    }
    ui.cups = { state, visible: t < 735 ? s.origin : null }
    return ui.pass(s, 'Sortir sans miser')
  }
  if (keys.length && s.guess == null) {
    keys.forEach((label, i) =>
      ui.add(String(i), label, () => {
        s.guess = i
      }),
    )
    ui.columns = keys.length
  } else {
    ui.banner = keys[s.guess] || rule
    ui.add('confirm', 'Confirmer ma mise de ' + s.stake, () => deal(r, s, p), {
      good: true,
      disabled: s.stake > bag(p),
    })
  }
  return ui.pass(s, 'Sortir sans miser')
}
export function endCasino(r, s, force = false) {
  if (s.result) {
    if (force || r.time >= s.animEnd) close(s, s.result.caption)
  } else if (force || r.time >= s.ends) {
    if (s.game.id === 'K04') earn(r, s, member(r, s.players[0]), 2)
    else close(s, 'Sortie sans mise')
  }
}
