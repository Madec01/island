import { questions, alibis } from './data/deduction.js'
import {
  ids,
  name,
  choose,
  mix,
  rotate,
  topic,
  actor,
  phase,
  finish,
  index,
  mapPlayers,
} from './social-tools.js'
import { pairs } from './data/pairs.js'
function verdict(c, s, p, accused) {
  const caught = accused === s.odd,
    empty = !Object.keys(s.votes).length,
    solo = p.code === 'S01'
  Object.assign(p, {
    odd: s.odd,
    major: s.major,
    minor: s.minor,
    votes: s.votes,
    caught,
    bonus: s.bonus || 0,
  })
  if (s.first) p.first = s.first
  const win = empty ? [] : ids(c).filter((i) => (i === s.odd) !== caught)
  c.scores = mapPlayers(c, (i) => +win.includes(i))
  finish(
    c,
    empty ? 'Aucun bulletin • +2 chacun' : caught ? 'Intrus démasqué !' : 'L’intrus s’échappe !',
    win,
    (i) => (win.includes(i) ? (solo && !caught ? 6 : 5) : 2 + (i === s.odd ? p.bonus : 0)),
  )
}
function tally(c, s, p) {
  const votes = Object.values(s.votes),
    score = mapPlayers(c, (i) => votes.filter((v) => v === i).length)
  const tied = ids(c).filter((i) => score[i] === Math.max(...Object.values(score)))
  if (votes.length && tied.length > 1 && p.stage === 'vote') {
    p.candidates = tied
    s.first = s.votes
    s.votes = {}
    return phase(c, 'revote', 3, 'Égalité • Départagez les finalistes')
  }

  if (p.code === 'S01' && tied.length === 1 && tied[0] === s.odd) {
    s.choices = mix(c, [s.major, ...s.decoys])
    return phase(c, 'bluff', 4, 'Dernier bluff • Gardez le silence')
  }
  verdict(c, s, p, tied.length === 1 ? tied[0] : null)
}
function speak(c, s, p) {
  const id = p.order[s.turn]
  if (!id)
    return phase(c, 'debate', c.players.length === 3 ? 12 : 10, 'Qui a hésité ? Défendez-vous !')
  phase(
    c,
    'clue',
    Math.min(4, 24 / c.players.length),
    p.code === 'S01' ? 'Un indice court, inédit' : 'Justifie ta réponse',
    id,
  )
}
const deductionGame = {
  init(c, s, p) {
    const ref = c.ref && !c.demo && p.code === 'S01' && !s.memory.referenceUsed
    if (ref) {
      s.memory.referenceUsed = true
      s.memory.S01topic = [0]
    }
    const pair =
      p.code === 'S02'
        ? ['', '', ...topic(c, questions)]
        : c.demo
          ? ['', '', 'vélo', 'skate', 'rollers', 'trottinette']
          : ref
            ? pairs[0]
            : topic(c, pairs, 'topic', (a) => c.players.length > 3 || a[1] === '1')
    const [, , a, b, ...rest] = pair
    const reverse = !ref && c.random() < 0.5
    s.major = reverse ? b : a
    s.minor = reverse ? a : b
    s.decoys = rest
    s.odd = ref ? c.players.find((x) => x.name === 'Thomas')?.id || ids(c)[2] : actor(c)
    p.order = ref ? ids(c) : rotate(ids(c), actor(c, 'first'))
    if (ref) {
      s.memory.S01actor = [s.odd]
      s.memory.S01first = [p.order[0]]
    }
    s.turn = 0
    s.read = {}
    s.votes = {}
    if (p.code === 'S02') {
      s.numbers = {}
      return phase(c, 'number', 10, 'Réponds par un nombre')
    }
    phase(c, 'read', 5, 'Lis ton mot à l’abri des regards')
  },
  input(c, s, p, id, a) {
    switch (p.stage) {
      case 'number':
        if (a.k === 'number' && index(a.n, 1000)) s.numbers[id] ??= a.n
        break
      case 'read':
        if (a.k === 'read') s.read[id] = true
        break
      case 'clue':
        if (id === p.speaker && a.k === 'next') {
          s.turn++
          speak(c, s, p)
        }
        break
      case 'vote':
      case 'revote':
        if (a.k === 'vote' && id !== a.n && p.candidates.includes(a.n)) s.votes[id] ??= a.n
        break
      case 'bluff':
        if (id === s.odd && a.k === 'guess' && index(a.n, 3) && s.bonus == null)
          s.bonus = s.choices[a.n] === s.major ? 2 : 0
        break
    }
  },
  tick(c, s, p, due) {
    if (!due) return
    switch (p.stage) {
      case 'number':
        p.question = s.major
        p.numbers = s.numbers
        return speak(c, s, p)
      case 'read':
        return speak(c, s, p)
      case 'clue':
        s.turn++
        return speak(c, s, p)
      case 'debate':
        p.candidates = ids(c)
        return phase(c, 'vote', 5, 'Vote secret • Qui bluffe ?')
      case 'vote':
      case 'revote':
        return tally(c, s, p)
      case 'bluff':
        return verdict(c, s, p, s.odd)
    }
  },
  view(c, s, p, id) {
    const word = id === s.odd ? s.minor : s.major
    if (p.stage === 'number')
      return { word, locked: s.numbers[id] != null, hint: 'Lis en privé, puis saisis de 0 à 999.' }
    if (p.code === 'S02' && ['clue', 'debate'].includes(p.stage))
      return { hint: 'Justifiez vos nombres. À vous d’arbitrer.' }
    const own = { word }
    if (p.stage === 'read')
      return { ...own, read: !!s.read[id], hint: 'Maintiens pour lire, relâche pour cacher.' }
    if (p.stage === 'clue')
      return { ...own, hint: 'Ni mot, ni racine, ni initiale, ni répétition. À vous d’arbitrer.' }
    if (p.stage === 'debate') return { ...own, hint: 'Levez les yeux • Accusez ou défendez-vous.' }
    if (p.stage === 'bluff')
      return id === s.odd
        ? {
            choices: s.choices,
            locked: s.bonus != null,
            hint: 'Retrouve le mot du groupe pour +2.',
          }
        : {}
    return { locked: !!s.votes[id], hint: 'Touche un autre portrait pour voter.' }
  },
}
const fields = ['Lieu', 'Heure', 'Objet']
function interrogate(c, s, p) {
  const speaker = s.inspectors[s.turn]
  if (!speaker) {
    p.choices = fields
    p.answer = null
    return phase(c, 'detail', 6, 'Enquêteurs • Quel détail change ?')
  }
  p.answer = p.partners[s.turn % 2]
  phase(c, 'ask', 30 / s.inspectors.length, 'Pose une question puis écoute', speaker)
}
const alibi = {
  init(c, s, p) {
    const raw = topic(c, alibis)
    const a = actor(c),
      b = actor(c, 'actor', [a])
    p.partners = mix(c, [a, b])
    s.inspectors = mix(
      c,
      ids(c).filter((i) => !p.partners.includes(i)),
    )
    s.turn = 0
    s.votes = {}
    s.field = choose(c, [0, 1, 2])
    const base = fields.map((_, i) => raw[2 * i])
    const other = [...base]
    other[s.field] = raw[2 * s.field + 1]
    s.stories = { [a]: base, [b]: other }
    phase(c, 'cover', 8, 'Complices • Mémorisez votre alibi')
  },
  input(c, s, p, id, a) {
    if (p.stage === 'detail' && a.k === 'pick' && index(a.n, 3) && s.inspectors.includes(id))
      s.votes[id] ??= a.n
  },
  tick(c, s, p, due) {
    if (!due) return
    if (p.stage === 'ask') s.turn++
    if (p.stage !== 'detail') return interrogate(c, s, p)
    const found =
      Object.values(s.votes).filter((i) => i === s.field).length > s.inspectors.length / 2
    const win = found ? s.inspectors : p.partners
    p.stories = s.stories
    p.votesDetail = s.votes
    p.changed = s.field
    c.scores = mapPlayers(c, (i) => +win.includes(i))
    finish(c, found ? 'Alibi percé !' : 'Les complices gagnent !', win, (id) =>
      win.includes(id) ? 5 : 2,
    )
  },
  view(c, s, p, id) {
    if (p.partners.includes(id))
      return {
        word: s.stories[id].join(' • '),
        hint:
          p.answer === id
            ? 'Réponds sans montrer ton écran.'
            : 'Accordez vos versions à voix haute.',
      }
    return {
      canPick: p.stage === 'detail',
      locked: s.votes[id] != null,
      hint: 'Interrogez les complices sur le lieu, l’heure ou l’objet.',
    }
  },
}
export const deduction = { S01: deductionGame, S02: deductionGame, S03: alibi }
