import { drawArcade } from '../art/arcade.js'

export const slalom = {
  buttons: ['Gauche', 'Centre', 'Droite'],
  player: () => ({ lane: 1, x: 1, hit: -2, gain: 0 }),
  init(c, s) {
    s.gates = []
    for (let at = 2.3; at < c.duration; at += 1.38 - (0.55 * at) / c.duration) {
      const star = Math.floor(c.random() * 3)
      s.gates.push({ at, star, mine: (star + 1 + Math.floor(c.random() * 2)) % 3 })
    }
  },
  input(c, id, a, p) {
    if (Number.isInteger(a.k) && a.k >= 0 && a.k <= 2) p.lane = a.k
  },
  bot(c, id, p, s) {
    const g = s.gates[0]
    if (g && g.at - c.t < 0.65 && p.target !== g.at) {
      p.target = g.at
      return { k: c.random() < 0.66 ? g.star : g.mine }
    }
  },
  tick(c, s) {
    const g = s.gates[0]
    for (const [id, p] of Object.entries(s.p)) {
      p.x += Math.max(-0.25, Math.min(0.25, p.lane - p.x))
      if (g && c.t >= g.at) {
        const lane = Math.round(p.x)
        p.gain = lane === g.star ? 2 : lane === g.mine ? -1 : 0
        p.hit = g.at
        c.scores[id] = Math.max(0, c.scores[id] + p.gain)
      }
    }
    if (g && c.t >= g.at) s.gates.shift()
  },
  view(c, id, s) {
    return { p: s.p, gates: s.gates.slice(0, 3) }
  },
  render: drawArcade,
}
const swing = (p, t) => Math.sin((t - p.start) * Math.min(3.55, 2.1 + p.height * 0.1) - 1.57)
export const cargo = {
  buttons: ['Lâcher la caisse'],
  player: () => ({ stack: [0], height: 0, start: 0, drop: null, gain: 0, hit: -2 }),
  input(c, id, a, p) {
    if (a.k !== 0 || p.drop || c.t < p.start + 0.23 || c.t + 0.38 > c.duration) return
    const x = swing(p, c.t - Math.min(0.12, c.latency || 0))
    p.drop = { x, at: c.t }
  },
  bot(c, id, p) {
    if (
      !p.drop &&
      c.t - p.start > 0.35 &&
      ((Math.abs(swing(p, c.t) - p.stack.at(-1)) < 0.32 && c.random() < 0.3) || c.t - p.start > 1.8)
    )
      return { k: 0 }
  },
  tick(c, s) {
    for (const [id, p] of Object.entries(s.p)) {
      if (!p.drop || c.t - p.drop.at < 0.36) continue
      const { x } = p.drop,
        gap = Math.abs(x - p.stack.at(-1))
      p.miss = x
      p.gain = gap <= 0.12 ? 3 : gap <= 0.4 ? 1 : 0
      if (p.gain) {
        p.height++
        p.stack = [...p.stack.slice(-3), x]
        c.scores[id] += p.gain
      }
      p.hit = c.t
      p.start = c.t + 0.12
      p.drop = null
    }
  },
  view(c, id, s) {
    return {
      p: Object.fromEntries(
        Object.entries(s.p).map(([id, p]) => [
          id,
          { ...p, x: p.drop?.x ?? swing(p, Math.max(c.t, p.start)) },
        ]),
      ),
    }
  },
  render: drawArcade,
}
