import {
  ids,
  mix,
  topic,
  actor,
  phase,
  index,
  mapPlayers,
  coop,
  individual,
  teams,
} from './social-tools.js'
import { objects, mimes, sounds, taboo } from './data/perform.js'
import { themes, dilemmas } from './data/choices.js'

const sets = { S04: objects, S05: mimes, S08: themes, S12: sounds, S16: dilemmas }
const times = {
  S04: [12, 7, 3, 2],
  S05: [6, 5, 3, 4],
  S08: [8, 3, 3, 3],
  S12: [6, 5, 3, 4],
  S16: [5, 8, 3, 3],
}
function round(c, s, p) {
  const [length, , , total] = times[p.code]
  p.round = (p.round || 0) + 1
  p.total = total
  s.votes = {}
  s.answer = null
  delete p.correct
  delete p.groups
  const bank = sets[p.code],
    item = topic(c, bank)
  if (p.code === 'S08' || p.code === 'S16') {
    p.question = item[0]
    p.choices = item.slice(1)
    if (p.code === 'S08') return phase(c, 'agree', length, 'Choisissez en secret')
    p.performer = actor(c)
    return phase(c, 'dilemma', length, 'Un choix secret', p.performer)
  }
  p.performer = actor(c)
  s.choices = mix(c, item)
  s.answer = Math.floor(c.random() * 4)
  p.gesture = p.code === 'S12' && (c.options.silent || c.options.sound === false)
  delete p.choices
  phase(
    c,
    'perform',
    length,
    p.code === 'S04'
      ? 'Une vente • Posez vos questions'
      : p.code === 'S05' || p.gesture
        ? 'Mime en silence'
        : 'Imite le bruit',
    p.performer,
  )
}
function mark(c, s, p, id, n) {
  c.scores[id] += n
  s.chances[id]++
}
function close(c, s, p) {
  const others = ids(c).filter((i) => i !== p.performer),
    answers = Object.values(s.votes)
  if (p.code === 'S08') {
    p.groups = p.choices.map((_, n) => ids(c).filter((i) => s.votes[i] === n))
    for (const id of ids(c))
      mark(c, s, p, id, s.votes[id] == null ? 0 : p.groups[s.votes[id]].length - 1)
  } else if (s.answer != null) {
    p.correct = s.answer
    const success = answers.filter((n) => n === s.answer).length
    for (const i of others) mark(c, s, p, i, +(s.votes[i] === s.answer))
    mark(
      c,
      s,
      p,
      p.performer,
      p.code === 'S16' ? +(new Set(answers).size > 1) : +(success * 2 >= others.length),
    )
  }
  p.scores = { ...c.scores }
  const title = p.groups ? 'Les accords' : s.answer == null ? 'Pas de choix' : p.choices[s.answer]
  if (p.round !== p.total) return phase(c, 'reveal', times[p.code][2], title)
  if (c.players.length === 2) {
    const goal = p.code === 'S08' ? 2 : 3
    const points = c.scores[others[0]]
    p.objective = points + ' / ' + goal
    return coop(c, points >= goal, title + ' • ' + (points >= goal ? 'Réussi !' : 'Raté'))
  }
  individual(c, title)
}
export const performanceGame = {
  init(c, s, p) {
    s.chances = mapPlayers(c, () => 0)
    round(c, s, p)
  },
  input(c, s, p, id, a) {
    if (a.k !== 'pick' || !index(a.n, p.choices?.length)) return
    if (p.stage === 'dilemma' && id === p.performer) s.answer ??= a.n
    if (p.stage === 'agree' || (p.stage === 'pick' && id !== p.performer)) s.votes[id] ??= a.n
  },
  tick(c, s, p, due) {
    if (!due) return
    if (p.stage === 'reveal') return round(c, s, p)
    if (p.stage === 'perform' || p.stage === 'dilemma') {
      if (p.stage === 'perform') p.choices = s.choices
      if (p.stage === 'dilemma' && s.answer == null) return close(c, s, p)
      return phase(
        c,
        'pick',
        times[p.code][1],
        p.code === 'S16' ? 'Discutez et prédisez !' : 'À vous de trouver',
      )
    }
    if (p.stage === 'agree')
      return phase(
        c,
        'say',
        3,
        c.options.silent ? 'Montrez vos choix ensemble !' : 'Tous ensemble • Dites votre choix !',
      )
    close(c, s, p)
  },
  view(c, s, p, id) {
    const own = p.performer === id
    if (p.stage === 'perform')
      return own
        ? {
            word: s.choices[s.answer],
            hint:
              p.code === 'S04'
                ? 'Vends sans nommer. À vous d’arbitrer.'
                : 'Lis puis pose ton téléphone. À vous d’arbitrer.',
          }
        : {
            hint:
              p.code === 'S04'
                ? 'Posez des questions au vendeur.'
                : 'Regardez, vous répondrez ensuite.',
          }
    if (p.stage === 'dilemma')
      return own
        ? { canPick: true, locked: s.answer != null, hint: 'Choisis puis embrouille les autres.' }
        : { hint: 'Levez les yeux. Attendez son choix.' }
    if (p.stage === 'pick' && own)
      return {
        hint:
          p.code === 'S16'
            ? 'Brouille les pistes, fais-les hésiter.'
            : 'Laissez les autres répondre.',
      }
    if (['pick', 'agree'].includes(p.stage))
      return {
        locked: s.votes[id] != null,
        canPick: true,
        hint: p.stage === 'agree' ? 'Ne dis rien avant le signal.' : 'Choisis une réponse.',
      }
    if (p.stage === 'say') return { chosen: p.choices[s.votes[id]] }
    return {}
  },
}
function card(c, s, p) {
  const group = p.camps[p.camp]
  const n = s.cards++,
    rot = n % group.length
  p.speaker = group[rot]
  p.guesser = group[(rot + 1) % group.length]
  p.referee = p.camps[1 - p.camp]?.[n % p.camps[1 - p.camp].length] ?? null
  s.card = topic(c, taboo)
  s.released = c.t + 0.35
  p.serial = (p.serial || 0) + 1
}
function run(c, s, p, camp) {
  p.camp = camp
  s.cards = 0
  phase(c, 'taboo', p.camps.length === 1 ? 40 : 20, 'Fais deviner sans les interdits')
  card(c, s, p)
}
export const tabooGame = {
  init(c, s, p) {
    const order = mix(c, ids(c)),
      lead = actor(c)
    order.splice(order.indexOf(lead), 1)
    order.unshift(lead)
    const split = Math.ceil(order.length / 2)
    p.camps = order.length < 4 ? [order] : [order.slice(0, split), order.slice(split)]
    p.scores = { ...c.scores }
    run(c, s, p, 0)
  },
  input(c, s, p, id, a) {
    if (c.t < s.released) return
    const speaker = id === p.speaker
    if (a.k === 'ok' && speaker) {
      for (const i of p.camps[p.camp]) p.scores[i] = ++c.scores[i]
      if (p.camps.length === 1 && c.scores[id] >= 3) return coop(c, true, 'Trois mots trouvés !')
    } else if (!(a.k === 'skip' && (speaker || id === p.referee))) return
    card(c, s, p)
  },
  tick(c, s, p, due) {
    if (!due) return
    if (p.camps.length === 1) return coop(c, false, 'Trois mots à trouver')
    if (!p.camp) return run(c, s, p, 1)
    teams(c, 'Résultat des deux camps')
  },
  view(c, s, p, id) {
    if (id === p.speaker || id === p.referee)
      return {
        card: id === p.referee ? s.card.slice(1) : s.card,
        hint:
          id === p.referee
            ? 'Arbitre • Signale un mot interdit.'
            : 'Fais deviner puis valide ou passe.',
      }
    return {
      hint:
        id === p.guesser
          ? 'À toi de proposer à voix haute !'
          : 'Levez les yeux. Une seule personne propose.',
    }
  },
}
