import {
  challenge,
  choose,
  ids,
  name,
  index,
  scene,
  box,
  path,
  label,
  icon,
  oval,
  player,
  ink,
  cream,
  gold,
  hot,
  mint,
} from './crew-kit.js'
function match(all) {
  const list = []
  for (let i = 0; i < all.length; i += 2) list.push(all.slice(i, i + 2))
  return list
}
function deal(c, v, round) {
  const all = c.state.order
  v.pairs = match(round ? [...all.slice(1), all[0]] : all)
  v.round = round
  c.state.promises = {}
  c.state.actions = {}
  v.ready = 0
  v.reveal = null
}
function pay(c, v) {
  const moves = c.state.actions
  v.reveal = {}
  for (const [a, b] of v.pairs) {
    const x = moves[a] ?? 0,
      y = moves[b] ?? 0
    v.reveal[a] = [x, y ? 0 : x ? 4 : 2]
    v.reveal[b] = [y, x ? 0 : y ? 4 : 2]
    for (const id of [a, b]) c.scores[id] += v.reveal[id][1]
  }
}

export const F01 = challenge(
  'F01',
  'Le partage du butin',
  'Promets de partager, puis décide en secret.',
  {
    init(c, v) {
      c.state.order =
        c.teams?.length && c.teams.every((p) => p.length === 2) ? c.teams.flat() : ids(c)
      deal(c, v, 0)
    },
    input(c, v, id, a) {
      if (a.k === 'promise' && c.version === 2 && !v.reveal && index(a.n, 2)) {
        c.state.promises[id] = a.n
        return
      }
      if (a.k !== 'pick' || !index(a.n, 2) || v.reveal || c.t / c.duration >= 0.42 + v.round * 0.5)
        return
      c.state.actions[id] = a.n
      v.ready = Object.keys(c.state.actions).length
    },
    bot(c, v, id, go) {
      if (c.t / c.duration - v.round * 0.5 > 0.19 && c.state.actions[id] == null)
        go('pick', Number(c.random() > 0.64))
      return 0.6
    },
    tick(c, v) {
      const f = c.t / c.duration
      if (!v.reveal && f >= 0.42 + 0.5 * v.round) pay(c, v)
      if (v.round === 0 && f >= 0.5) deal(c, v, 1)
    },
    view(c, v, id) {
      if (!id) return {}
      const mate = v.pairs.find((p) => p.includes(id))?.find((i) => i !== id)
      const n = c.state.actions[id]
      return {
        pick: n,
        ...(c.version === 2
          ? { signals: true, promise: c.state.promises[id], matePromise: c.state.promises[mate] }
          : {}),
        winnings: c.scores[id],
        hint: v.reveal
          ? 'Tu gagnes ' + v.reveal[id][1] + ' pièces'
          : (c.version === 2
              ? c.state.promises[mate] === 0
                ? '🤝 Promesse de '
                : c.state.promises[mate] === 1
                  ? '👀 Méfiance de '
                  : 'Fais signe à '
              : 'Négocie avec ') +
            name(c, mate) +
            ' • ' +
            Math.ceil((0.42 + v.round * 0.5) * c.duration - c.t) +
            ' s',
      }
    },
    buttons(v) {
      return {
        cols: v.signals && !v.reveal ? 2 : undefined,
        items: v.reveal
          ? [[v.reveal && 'Décisions révélées']]
          : [
              ['🤝 Partager', 'pick', 0, v.pick === 0],
              ['🏴‍☠️ Voler', 'pick', 1, v.pick === 1],
              ...(v.signals
                ? [
                    ['🤝 Je promets', 'promise', 0, v.promise === 0],
                    ['👀 Je me méfie', 'promise', 1, v.promise === 1],
                  ]
                : []),
            ],
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#482663', '#172141')
      for (let i = 0; i < 30; i++)
        icon(g, '🪙', (i * 89) % 960, ((i * 113 + t * 30) % 630) - 45, 24)
      box(g, 78, 8, 804, 59, '#281c48', 28)
      box(g, 20, 470, 920, 58, '#151c38', 25)
      label(
        g,
        'Pacte ' +
          (v.round + 1) +
          ' / 2   •   ' +
          (v.reveal
            ? 'Les masques tombent !'
            : v.ready +
              ' choix sur ' +
              ps.length +
              '   •   ' +
              Math.max(0, Math.ceil((0.42 + v.round * 0.5) * v.duration - v.t)) +
              ' s'),
        480,
        38,
        38,
        gold,
      )
      const h = 383 / v.pairs.length
      v.pairs.forEach((pair, i) => {
        const y = 76 + h * (i + 0.5)
        box(g, 52, y - h * 0.45, 856, 0.9 * h, pair.includes(me) ? '#80542e' : ink, 26)
        icon(g, v.reveal ? '💰' : '🤝', 480, y + Math.sin(t * 3 + i) * 4, 69)
        pair.forEach((id, j) => {
          const p = ps.find((pl) => pl.id === id)
          player(g, v, ps, id, 105 + 750 * j, y, 65, me)
          label(g, p.name, 246 + 468 * j, y, 31, cream, true, 170)
          if (v.reveal) {
            const [theft, n] = v.reveal[id]
            icon(g, theft ? '🏴‍☠️' : '🤝', 384 + 192 * j, y - 16, 42)
            label(g, '+' + n, 384 + 192 * j, y + 24, 29, gold)
          } else icon(g, '🔒', 384 + 192 * j, y, 36)
        })
      })
      label(g, 'Deux partages +2 chacun   •   Vol seul +4   •   Deux vols 0', 480, 499, 30, cream)
    },
  },
)

const locations = ['Volcan', 'Temple', 'Plage', 'Jungle', 'Épave', 'Grotte', 'Campement']
function ballot(c, v, kind, candidates) {
  v.stage = kind
  v.candidates = candidates
  v.count = 0
  c.state.actions = {}
}
function count(c, v) {
  const scores = v.candidates.map(
    (id) => Object.values(c.state.actions).filter((x) => x === id).length,
  )
  const top = v.candidates.filter((id, i) => scores[i] === Math.max(...scores))
  if (top.length > 1 && v.stage === 'vote') {
    ballot(c, v, 'duel', top)
    return
  }
  c.state.caught = top.length === 1 && top[0] === c.state.pirate
  v.stage = 'guess'
}
function verdict(c, v) {
  const s = c.state
  v.stage = 'end'
  v.pirate = s.pirate
  v.place = s.place
  v.guess = s.caught ? s.guess : null
  v.win = !s.caught || s.guess === s.place
  for (const id of ids(c)) c.scores[id] = (id === s.pirate) === v.win ? 5 : 2
}
export const F02 = challenge(
  'F02',
  'Le pirate infiltré',
  'Donne un indice sans révéler le lieu, puis vote.',
  {
    init(c, v) {
      const pool = locations.slice()
      c.state.options = Array.from(
        { length: 4 },
        () => pool.splice(Math.floor(c.random() * pool.length), 1)[0],
      )
      c.state.pirate = choose(c, ids(c))
      c.state.place = choose(c, c.state.options)
      v.stage = 'talk'
      v.reading = true
      v.speaker = ids(c)[0]
    },
    input(c, v, id, a) {
      if (
        ['vote', 'duel'].includes(v.stage) &&
        a.k === 'vote' &&
        id !== a.n &&
        v.candidates.includes(a.n)
      ) {
        c.state.actions[id] = a.n
        v.count = Object.keys(c.state.actions).length
      }
      if (
        v.stage === 'guess' &&
        id === c.state.pirate &&
        a.k === 'guess' &&
        c.state.options.includes(a.n)
      )
        c.state.guess = a.n
    },
    bot(c, v, id, go) {
      if (['vote', 'duel'].includes(v.stage) && !c.state.actions[id])
        go(
          'vote',
          choose(
            c,
            v.candidates.filter((i) => i !== id),
          ),
        )
      if (v.stage === 'guess' && !c.state.guess) go('guess', choose(c, c.state.options))
    },
    tick(c, v) {
      const f = c.t / c.duration
      if (v.stage === 'talk') {
        v.reading = f < 0.05
        if (f >= 0.46) ballot(c, v, 'vote', ids(c))
        else
          v.speaker =
            ids(c)[
              Math.min(
                c.players.length - 1,
                Math.floor((Math.max(0, f - 0.05) / 0.41) * c.players.length),
              )
            ]
      }
      if ((v.stage === 'vote' && f >= 0.66) || (v.stage === 'duel' && f >= 0.8)) count(c, v)
      if (v.stage === 'guess' && f >= 0.94) verdict(c, v)
    },
    view(c, v, id) {
      if (v.stage === 'end')
        return { hint: 'Pirate • ' + name(c, v.pirate) + '   /   Lieu • ' + v.place }
      if (!id) return {}
      const s = c.state
      const hint = v.reading
        ? 'Lis ta carte en secret'
        : v.speaker === id
          ? 'À toi • donne un indice sans dire le lieu'
          : 'Écoute ' + name(c, v.speaker)
      const card = id === s.pirate ? '🏴‍☠️ Pirate • Improvise !' : '🧭 Marin • ' + s.place
      if (v.stage === 'guess')
        return id === s.pirate
          ? {
              options: s.options,
              pick: s.guess,
              hint: 'Choisis le lieu pour te sauver',
            }
          : { hint: 'Le pirate choisit un lieu en secret' }
      if (v.stage === 'vote' || v.stage === 'duel') {
        const action = v.stage === 'duel' ? 'Revote' : 'Vote'
        const question = 'Qui est le pirate ?'
        return {
          pick: s.actions[id],
          hint: action + ' en secret • ' + question,
        }
      }
      return { hint, card }
    },
    buttons(v, ps, me) {
      if (v.stage === 'talk')
        return {
          items: [['🔒 Maintiens pour voir ta carte', 'peek']],
        }
      if (v.stage === 'guess')
        return {
          cols: 2,
          items: v.options?.map((x) => [x, 'guess', x, x === v.pick]) || [
            ['🤫 Dernière chance', null, null, false, 2],
          ],
        }
      if (v.stage === 'end')
        return { items: [[v.hint + ' • +' + ((v.pirate === me) === v.win ? 5 : 2) + ' pièces']] }
      return {
        cols: 3,
        items: v.candidates
          .filter((id) => id !== me)
          .map((id) => [ps.find((p) => p.id === id).name, 'vote', id, id === v.pick]),
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#36275c', '#110d27')
      oval(g, 480, 290, 378, 193, '#9b6047')
      oval(g, 480, 280, 365, 180, '#583b39')
      for (let i = 0; i < 8; i++)
        icon(
          g,
          '🕯️',
          30 + 900 * (i % 2),
          109 + 118 * Math.floor(i / 2) + 3 * Math.sin(t * 4 + i),
          50,
        )
      const speaker = ps.find((p) => p.id === v.speaker).name
      const title = {
        talk: v.reading ? 'Découvrez vos cartes' : speaker + ' donne un indice',
        vote: 'Votez en secret',
        duel: 'Égalité ! Revotez',
        guess: 'Le pirate tente sa chance',
        end: v.win ? 'Le pirate s’échappe !' : 'Pirate démasqué !',
      }
      label(g, title[v.stage], 480, 42, 42, gold)
      ps.forEach((p, i) => {
        const a = (i / ps.length) * 2 * Math.PI,
          x = 480 + 333 * Math.cos(a),
          y = 264 + 158 * Math.sin(a)
        if (v.stage === 'talk' && p.id === v.speaker)
          oval(g, x, y, 55 + Math.sin(t * 5) * 5, 55, gold)
        player(g, v, ps, p.id, x, y, 78, me)
        label(g, p.name, x, y + 55, 29, cream, true, 157)
      })
      icon(g, '🏴‍☠️', 480, 241 + Math.sin(t * 4) * 6, 100)
      label(
        g,
        v.stage === 'end'
          ? ps.find((p) => p.id === v.pirate).name + ' • ' + v.place
          : v.stage === 'talk'
            ? 'Un mot chacun'
            : v.stage === 'guess'
              ? '…'
              : v.count + ' / ' + ps.length,
        480,
        323,
        31,
        mint,
        true,
        335,
      )
      const deadline = { talk: 0.46, vote: 0.66, duel: 0.8, guess: 0.94 }[v.stage]
      label(
        g,
        v.stage === 'end'
          ? v.guess
            ? 'Réponse du pirate • ' + v.guess
            : 'Le vote est clos'
          : Math.max(0, Math.ceil(deadline * v.duration - v.t)) + ' s',
        480,
        508,
        32,
      )
    },
  },
)
