import { change } from './wallet.js'
import { duels } from './adventure-data.js'
import { close, form, party, privateState, random } from './adventure-core.js'
export function startDuel(r, s) {
  const duel = duels.find((d) => d.id === s.id)
  s.title = duel.title
  s.icon = duel.icon
  if (s.players.length !== 2) close(s, 'Partage simple')
}
function ready(r, s, p) {
  if (r.time - r.start >= 4000 || party(r, s).some((x) => x.away)) return close(s, 'Partage simple')
  privateState(s, p).ready = true
  if (s.players.every((id) => s.inputs[id].ready)) {
    s.go = r.time + 850
    s.stop = s.go + 7000
    if (s.id === 'D02') s.green = s.go + 1250 + random(r, 2500)
    if (s.id === 'D05') s.shells = Array.from({ length: 4 }, () => random(r, 4))
  }
}
function play(s, d, k, r) {
  if (r.time < s.go || r.time >= s.stop || d.lock) return
  if (s.id === 'D03') {
    if (d.last === k || r.time - d.at < 140) return
    d.at = r.time
    d.last = k
    d.score++
  } else if (s.id === 'D02') {
    d.lock = true
    d.early = r.time < s.green
    d.score = d.early ? -1 : Math.max(1, 7000 - (r.time - s.green))
  } else if (s.id === 'D05') {
    if (r.time < s.go + 3000 || r.time - d.at < 90) return
    d.at = r.time
    if (s.shells[d.n++] === k) d.score++
    d.lock = d.n === 4
  } else {
    d.choice = k
    d.lock = true
  }
}
export function duelForm(r, s, p) {
  const d = privateState(s, p),
    deck = duels.find((x) => x.id === s.id)
  if (!s.go)
    return d.ready
      ? form('Prêt ! En attente de ton adversaire…')
      : form(deck.rule, { banner: 'Prime de 4 · égalité +2 chacun' })
          .add('join', 'Accepter', () => ready(r, s, p), { good: true })
          .add('pass', 'Partage simple', () => close(s, 'Partage simple'), { quiet: true })
  const elapsed = r.time - s.go
  if (elapsed < 0) return form('Attention…', { banner: deck.rule })
  if (d.lock)
    return form(d.early ? 'Faux départ !' : 'Choix enregistré', { banner: 'En attente du verdict' })
  let label = deck.rule
  if (s.id === 'D05') {
    if (elapsed < 3000)
      return form('Mémorise les quatre signes', {
        banner:
          deck.keys[s.shells[Math.floor(elapsed / 750)]] +
          '  ' +
          (1 + Math.floor(elapsed / 750)) +
          ' / 4',
      })
    label = 'À toi · ' + d.n + ' / 4'
  }
  if (s.id === 'D03') label = 'Alterner les mains · ' + d.score + ' tractions'
  if (s.id === 'D02') label = r.time < s.green ? '🔴 Attends le vert…' : '🟢 Touche !'
  const ui = form(label)
  deck.keys.forEach((label, i) =>
    ui.add(String(i), label, () => play(s, d, i, r), { good: s.id === 'D02' && r.time >= s.green }),
  )
  return ui
}
export function duelTick(r, s, force = false) {
  const [a, b] = party(r, s)
  if (!s.go || r.time < s.go) {
    if (force || a.away || b.away || r.time - r.start >= 4000) return close(s, 'Partage simple')
    return
  }
  if (!force && r.time < s.stop) return
  const u = privateState(s, a),
    v = privateState(s, b)
  if (['D01', 'D04'].includes(s.id)) {
    if (u.lock && v.lock) {
      const t = (u.choice - v.choice + 3) % 3
      u.score = Number(t === 1)
      v.score = Number(t === 2)
    } else {
      u.score = Number(u.lock)
      v.score = Number(v.lock)
    }
  }
  const win = u.score === v.score ? null : u.score > v.score ? a : b
  for (const q of [a, b]) if (!win || q === win) change(r, q, win ? 4 : 2, s.title)
  close(s, win ? win.name + ' gagne +4' : 'Égalité · +2 chacun')
}
