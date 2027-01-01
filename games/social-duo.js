import { mix, phase, index, teams, finish, ids, actor } from './social-tools.js'
const symbols = ['⚓', '🌴', '🐚', '⭐', '🌋', '☀️', '🍍', '⛵', '🌊', '🥥', '🐟', '🦀']
function round(c, s, p) {
  p.round = (p.round || 0) + 1
  const map = p.code === 'S07'
  p.symbols = map ? mix(c, symbols).slice(0, 4) : null
  delete p.comparison
  s.solutions = p.duos.map(() =>
    map
      ? mix(c, [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4)
      : [8, 4, 4, 4].map((limit) => Math.floor(c.random() * limit)),
  )
  s.drawings = p.duos.map(() => [-1, -1, -1, -1])
  phase(
    c,
    map ? 'map' : 'memory',
    map ? 21 : 4,
    map ? 'Décris les quatre cases' : 'Témoin • Mémorise le portrait',
  )
}
export const duo = {
  init(c, s, p) {
    const order = mix(c, ids(c)),
      lead = actor(c)
    order.splice(order.indexOf(lead), 1)
    order.unshift(lead)
    p.duos = []
    while (order.length) p.duos.push(order.splice(0, 2))
    round(c, s, p)
  },
  input(c, s, p, id, a) {
    if (!index(a.slot, 4) || a.k !== 'place' || !['map', 'portrait'].includes(p.stage)) return
    const i = p.duos.findIndex((pair) => pair[2 - p.round] === id)
    if (i < 0) return
    const drawing = s.drawings[i]
    if (p.stage === 'map') {
      if (!index(a.n, 9)) return
      const old = drawing.indexOf(a.n)
      if (old >= 0) drawing[old] = drawing[a.slot]
    } else if (!index(a.n, a.slot ? 4 : 8)) return
    drawing[a.slot] = a.n
  },
  tick(c, s, p, due) {
    if (!due) return
    if (p.stage === 'memory') return phase(c, 'portrait', 17, 'Décris le portrait de mémoire')
    if (p.stage === 'compare') return round(c, s, p)
    p.comparison = p.duos.map((pair, i) => {
      const ref = s.solutions[i],
        copy = s.drawings[i],
        score = ref.filter((n, k) => n === copy[k]).length
      for (const id of pair) c.scores[id] += score
      return { ref, copy, score }
    })
    if (p.round === 1) return phase(c, 'compare', 5, 'Modèle et copie • Inversez les rôles')
    if (c.players.length === 2) {
      const score = c.scores[ids(c)[0]],
        ok = score >= 6
      finish(
        c,
        score + ' / 8 • ' + (ok ? 'Objectif atteint !' : 'Objectif manqué'),
        ok ? ids(c) : [],
        () => (ok ? 4 : 0),
      )
    } else teams(c, 'Les meilleures paires')
  },
  view(c, s, p, id) {
    const i = p.duos.findIndex((pair) => pair.includes(id)),
      partner = p.duos[i].find((x) => x !== id)
    const witness = p.duos[i][p.round - 1] === id
    if (p.stage === 'compare') return {}
    return {
      partner,
      witness,
      design: witness ? (p.stage === 'portrait' ? null : s.solutions[i]) : s.drawings[i],
      hint: witness
        ? p.stage === 'memory'
          ? 'Mémorise les quatre détails.'
          : 'Décris sans montrer ton écran.'
        : p.stage === 'map'
          ? 'Glisse les symboles ou touche un symbole puis sa case.'
          : 'Écoute puis choisis chaque détail.',
    }
  },
}
