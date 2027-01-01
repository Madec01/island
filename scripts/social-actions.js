// Entrées de recette uniquement. Les rôles et les bonnes réponses des autres
// participants ne sont jamais consultés par ce client synthétique.
import { games } from '../games/social.js'
export function socialAction(c, id) {
  const code = c.state?.pub?.code
  if (!games[code] || c.countdown || c.cancelled || c.done) return
  const v = games[code].view(c, id),
    ids = c.players.map((p) => p.id),
    i = ids.indexOf(id)
  if (v.locked || i < 0) return
  const stage = v.stage
  if (v.canPick) return { k: 'pick', n: i % v.choices.length }
  switch (stage) {
    case 'read':
      if (!v.read) return { k: 'read' }
      break
    case 'number':
      return { k: 'number', n: (i + 1) * 5 }
    case 'vote':
    case 'revote':
      return { k: 'vote', n: v.candidates.find((x) => x !== id) }
    case 'bluff':
      if (v.choices) return { k: 'guess', n: i % 3 }
      break
    case 'map':
    case 'portrait': {
      if (!v.witness) {
        const slot = v.design.indexOf(-1)
        if (slot >= 0) return { k: 'place', slot, n: slot }
      }
      break
    }
    case 'taboo':
      if (v.speaker === id && Math.floor(c.t) % 3 === 2) return { k: 'ok' }
      break
    case 'line':
      if (v.rank == null) return { k: 'rank', n: i }
      break
    case 'observe':
      if (id === v.detective)
        return { k: 'suspect', n: ids.find((x) => x !== id && !v.missed.includes(x)) }
      break
    case 'barter': {
      const o = v.incoming.find((x) => x.item !== v.bag[0])
      if (o) return { k: 'accept', n: o.from, serial: o.serial, slot: 0 }
      if (!v.offer) return { k: 'offer', n: ids[(i + 1) % ids.length], slot: 0 }
      break
    }
    case 'compose':
      if (v.options) return { k: 'part', n: v.part }
      break
    case 'counting':
      if (v.count % ids.length === i) return { k: 'tap' }
      break
    case 'dilemma':
      if (id === v.performer) return { k: 'pick', n: i % 2 }
  }
}
