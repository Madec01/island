import {
  ids,
  mix,
  topic,
  actor,
  phase,
  index,
  mapPlayers,
  coop,
  finish,
  individual,
} from './social-tools.js'
import { messages } from './data/choices.js'
function checkLine(c, s, p) {
  const ok = ids(c).every((i) => s.votes[i] === s.ordered.indexOf(i))
  if (ok || p.attempt === 2) {
    p.order = s.ordered
    p.numbers = s.values
    return coop(c, ok)
  }
  p.attempt = 2
  s.votes = {}
  phase(c, 'line', 18, 'Réessayez • Du plus petit au plus grand')
}
export const line = {
  init(c, s, p) {
    s.ordered = mix(c, ids(c))
    const step = 100 / c.players.length
    s.values = mapPlayers(
      c,
      (i) => 1 + Math.floor((s.ordered.indexOf(i) + 0.12 + 0.76 * c.random()) * step),
    )
    p.attempt = 1
    s.votes = {}
    p.positions = ids(c).map((_, i) => i + 1)
    phase(c, 'line', 22, 'Décrivez sans nombre • Choisissez un rang')
  },
  input(c, s, p, id, a) {
    if (a.k === 'rank' && index(a.n, p.positions.length)) s.votes[id] = a.n
  },
  tick(c, s, p, due) {
    if (due) checkLine(c, s, p)
  },
  view(c, s, p, id) {
    return {
      word: String(s.values[id]),
      rank: s.votes[id],
      hint: 'Valeur secrète. Mime ou image, sans chiffre !',
    }
  },
}
export const orchestra = {
  init(c, s, p) {
    p.detective = actor(c, 'detective')
    s.leader = actor(c, 'leader', [p.detective])
    p.attempts = c.players.length < 6 ? 1 : 2
    p.missed = []
    phase(c, 'eyes', 4, 'Détective • Ferme les yeux', p.detective)
  },
  input(c, s, p, id, a) {
    if (
      p.stage !== 'observe' ||
      id !== p.detective ||
      a.k !== 'suspect' ||
      a.n === id ||
      !ids(c).includes(a.n) ||
      p.missed.includes(a.n)
    )
      return
    if (a.n === s.leader) return revealLeader(c, s, p, true)
    p.missed.push(a.n)
    if (p.missed.length >= p.attempts) revealLeader(c, s, p, false)
  },
  tick(c, s, p, due) {
    if (!due) return
    if (p.stage === 'eyes') return phase(c, 'gesture', 6, 'Groupe • Découvrez le chef en privé')
    if (p.stage === 'gesture')
      return phase(c, 'observe', 26, 'Ouvre les yeux • Qui mène le geste ?', p.detective)
    revealLeader(c, s, p, false)
  },
  view(c, s, p, id) {
    if (p.stage === 'eyes') return {}
    if (id === p.detective)
      return {
        hint:
          p.stage === 'gesture'
            ? 'Garde les yeux fermés.'
            : p.attempts - p.missed.length + ' essai(s) • Touche un portrait.',
      }
    return {
      word:
        id === s.leader
          ? 'Tu diriges • Change 2 à 3 fois'
          : 'Imite ' + c.players.find((i) => i.id === s.leader).name,
      hint: 'Gardez un geste répétitif, assis. À vous d’arbitrer.',
    }
  },
}
function revealLeader(c, s, p, found) {
  p.leader = s.leader
  const win = ids(c).filter((i) => (i === p.detective) === found)
  c.scores = mapPlayers(c, (i) => +win.includes(i))
  finish(c, found ? 'Chef démasqué !' : 'Le groupe gagne !', win, (i) =>
    win.includes(i) ? (found ? 6 : 5) : 2,
  )
}
function whisper(c, s, p) {
  if (s.turn === p.order.length - 1) {
    s.options = s.message.map((word, i) =>
      mix(c, [
        word,
        ...mix(
          c,
          messages.map((m) => m[i]).filter((w) => w !== word),
        ).slice(0, 2),
      ]),
    )
    return phase(c, 'compose', 14, 'Dis le résultat puis recompose', p.order[s.turn])
  }
  p.neighbor = p.order[s.turn + 1]
  phase(c, 'whisper', 5, 'Chuchote une seule fois', p.order[s.turn])
}
export const message = {
  init(c, s, p) {
    s.message = topic(c, messages)
    s.turn = 0
    s.parts = []
    p.order = ids(c)
    whisper(c, s, p)
  },
  input(c, s, p, id, a) {
    if (
      id === p.speaker &&
      p.stage === 'compose' &&
      a.k === 'part' &&
      index(a.n, 3) &&
      s.parts.length < 3
    )
      s.parts.push(s.options[s.parts.length][a.n])
  },
  tick(c, s, p, due) {
    if (p.stage === 'compose') {
      if (!due && s.parts.length < 3) return
      p.message = s.message
      p.parts = s.parts
      const score = s.message.filter((w, i) => w === s.parts[i]).length
      return coop(
        c,
        score >= 2,
        score + ' / 3 • ' + (score >= 2 ? 'Bien transmis !' : 'Message naufragé'),
      )
    }
    if (due) {
      s.turn++
      whisper(c, s, p)
    }
  },
  view(c, s, p, id) {
    if (id !== p.speaker) return { hint: 'Levez les yeux et écoutez votre voisin.' }
    return p.stage === 'compose'
      ? { options: s.options[s.parts.length], part: s.parts.length }
      : s.turn === 0
        ? { word: s.message.join(' ') }
        : {}
  },
}
const goods = [
  '🪵 Bois',
  '🥥 Coco',
  '🐟 Poisson',
  '🍍 Ananas',
  '🪨 Pierre',
  '🍌 Banane',
  '🌿 Feuille',
  '🐚 Coquillage',
]
function refresh(c, s, p) {
  p.ready = ids(c).filter((i) => s.order[i].every((x) => s.bag[i].includes(x)))
}
export const barter = {
  init(c, s, p) {
    const route = mix(c, ids(c)),
      picked = mix(c, goods)
    const own = (i) => picked[route.indexOf(i)],
      next = (i) => picked[(route.indexOf(i) + 1) % route.length]
    s.bag = mapPlayers(c, (i) => [own(i), own(i)])
    s.order = mapPlayers(c, (i) => [own(i), next(i)])
    s.offers = {}
    p.ready = []
    s.serial = 0
    phase(c, 'barter', 50, 'Négociez à voix haute • Une commande chacun')
  },
  input(c, s, p, id, a) {
    if (a.k === 'offer' && ids(c).includes(a.n) && a.n !== id && index(a.slot, 2)) {
      s.offers[id] = { to: a.n, slot: a.slot, serial: ++s.serial }
    } else if (a.k === 'cancel') delete s.offers[id]
    else if (a.k === 'accept' && ids(c).includes(a.n) && index(a.slot, 2)) {
      const from = a.n,
        o = s.offers[from]
      if (!o || o.to !== id || o.serial !== a.serial) return
      const x = s.bag[from][o.slot],
        y = s.bag[id][a.slot]
      if (x === y) return
      s.bag[id][a.slot] = x
      s.bag[from][o.slot] = y
      delete s.offers[id]
      delete s.offers[from]
      refresh(c, s, p)
    }
  },
  tick(c, s, p, due) {
    const all = p.ready.length === c.players.length
    if (!all && !due) return
    c.scores = mapPlayers(c, (i) => +p.ready.includes(i))
    individual(c, all ? 'Toutes livrées ! Prime +1' : p.ready.length + ' commandes livrées', +all)
  },
  view(c, s, p, id) {
    return {
      bag: s.bag[id],
      orderItems: s.order[id],
      offer: s.offers[id],
      incoming: ids(c)
        .filter((i) => s.offers[i]?.to === id)
        .map((from) => ({
          from,
          item: s.bag[from][s.offers[from].slot],
          serial: s.offers[from].serial,
        })),
      hint: 'Choisis ce que tu donnes puis un partenaire. Biens de ce jeu uniquement.',
    }
  },
}
function failCount(c, s, p) {
  p.hearts--
  p.collision = c.t
  p.count = s.safe
  s.participants = s.saved.slice()
  s.wait = c.t + 1.3
  s.pending = null
  if (!p.hearts) coop(c, false, 'Trois collisions !')
}
function settle(c, s, p) {
  const i = s.pending.id
  s.pending = null
  p.count++
  if (!s.participants.includes(i)) s.participants.push(i)
  if (p.count === p.goal) {
    if (s.participants.length === c.players.length)
      return coop(c, true, 'Toutes les voix réunies !')
    p.missing = true
    p.count = s.safe
    s.participants = s.saved.slice()
    s.wait = c.t + 1
  } else if (p.count === c.players.length) {
    s.safe = p.count
    s.saved = s.participants.slice()
  }
}
export const count = {
  init(c, s, p) {
    s.participants = []
    s.saved = []
    s.safe = 0
    s.wait = 0
    s.contacts = {}
    p.hearts = 3
    p.count = 0
    p.goal = 2 * c.players.length
    phase(c, 'counting', 50, 'Comptez sans ordre • Une voix à la fois')
  },
  input(c, s, p, id, a) {
    if (a.k !== 'tap' || c.t < s.wait) return
    const at = c.t - Math.min(0.15, Math.max(0, Number(c.latency) || 0))
    if (at - (s.contacts[id] ?? -1) < 0.48) return
    s.contacts[id] = at
    p.missing = false
    if (s.pending) {
      if (Math.abs(at - s.pending.at) <= 0.350001) {
        if (id !== s.pending.id) failCount(c, s, p)
        return
      }
      settle(c, s, p)
    }
    if (p.stage === 'counting' && c.t >= s.wait) s.pending = { id, at }
  },
  tick(c, s, p, due) {
    if (s.pending && (c.t - s.pending.at > 0.500001 || due)) settle(c, s, p)
    if (due && p.stage !== 'verdict') coop(c, false, 'Temps écoulé')
  },
  view(c, s, p, id) {
    return {
      spoken: s.participants.includes(id),
      hint: 'Appuie en parlant. Tout le monde doit participer.',
    }
  },
}
