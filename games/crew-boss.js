import { fin, flyingSaucer, ring, crystal, temple, clearing } from './crew-art.js'
import {
  challenge,
  choose,
  ids,
  name,
  index,
  mapPlayers,
  point,
  teamScore,
  flash,
  scene,
  box,
  path,
  label,
  icon,
  oval,
  player,
  meter,
  ink,
  cream,
  gold,
  hot,
  mint,
  clamp,
} from './crew-kit.js'
const crew = (c) => ids(c).filter((id) => id !== c.boss)
function win(c, v, bossWins) {
  teamScore(c, crew(c), Number(!bossWins))
  c.scores[c.boss] = Number(bossWins)
}
function tentacle(g, x, y, wave, side) {
  const pts = Array.from({ length: 28 }, (_, i) => {
    const f = i / 27
    return [x + side * (Math.sin(f * 4 + wave) * 24 + 60 * f), y + f * 330]
  })
  for (let i = 26; i >= 0; i--) {
    path(g, pts.slice(i, i + 2), '#411c60', 19 + i * 2)
    path(g, pts.slice(i, i + 2), '#ac5bd3', 12 + i * 2)
    if (i % 3 === 0) oval(g, pts[i][0] + side * (3 + i * 0.7), pts[i][1], 5 + i * 0.2, 6, '#ffb0ac')
  }
}
function strike(c, v) {
  for (const id of crew(c)) {
    if (v.zones.includes(v.pos[id])) {
      v.hits++
      flash(c, id, '💥')
    }
  }
  v.slam = v.zones
  v.last = c.t
  v.zones = []
  v.impact = c.t + 3.45 - 0.05 * crew(c).length
}
export const B02 = challenge(
  'B02',
  'Kraken Attack',
  'Le Kraken frappe deux zones. Esquivez ses tentacules !',
  {
    init(c, v) {
      v.boss = c.boss
      v.zones = []
      v.pos = {}
      v.hits = 0
      v.slam = []
      v.last = -3
      v.impact = 3.3
      crew(c).forEach((id, i) => (v.pos[id] = i % 6))
      v.goal = Math.ceil(crew(c).length * c.duration * (crew(c).length === 2 ? 0.046 : 0.039))
    },
    input(c, v, id, a) {
      if (a.k !== 'zone' || !index(a.n, 6)) return
      if (id === c.boss) {
        if (v.impact - c.t < 0.95 || v.zones.includes(a.n) || v.zones.length === 2) return
        v.zones.push(a.n)
      } else if (c.t - v.last > 0.45) v.pos[id] = a.n
    },
    bot(c, v, id, go) {
      const safe = [0, 1, 2, 3, 4, 5].filter((n) => !v.zones.includes(n))
      if (id === c.boss) {
        const occupied = Object.values(v.pos).filter((n) => safe.includes(n))
        go('zone', choose(c, occupied.length ? occupied : safe))
        return 0.75
      }
      if (v.zones.includes(v.pos[id]) && c.random() < 0.5) go('zone', choose(c, safe))
      return 0.66 + c.random() * 0.55
    },
    tick(c, v) {
      if (c.t >= v.impact) strike(c, v)
      win(c, v, v.hits >= v.goal)
    },
    view(c, v, id) {
      if (!id) return {}
      return {
        hint:
          id === c.boss
            ? (v.zones.length === 2 ? 'Recharge…' : 'Vise deux cases !') +
              ' • ' +
              v.hits +
              '/' +
              v.goal
            : 'Fuis les cases rouges • Tu es en ' + (v.pos[id] + 1),
      }
    },
    buttons(v, ps, me) {
      return {
        cols: 3,
        items: Array.from({ length: 6 }, (_, i) => [
          (v.pos[me] === i ? '⚓ ' : '') + (v.zones.includes(i) ? '💥 ' : '') + (i + 1),
          'zone',
          i,
          v.zones.includes(i),
        ]),
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#103b60', '#058e99')
      const y = 122 + 8 * Math.sin(t * 3)
      tentacle(g, 104, 161, t, -1)
      tentacle(g, 856, 159, t + 2, 1)
      if (!g.canvas?.drawModel?.(g, 'teamKraken', 480, y - 8, 330)) {
        oval(g, 480, y, 144, 107, '#572a80')
        oval(g, 480, y, 130, 100, '#9b4ecd')
        for (const side of [-1, 1]) {
          const x = 480 + side * 56
          oval(g, x, y - 10, 32, 28, gold)
          oval(g, x, y - 11, 13, 22, ink)
          path(
            g,
            [
              [x - side * 32, y - 17],
              [x + side * 35, y - 45],
            ],
            '#471753',
            14,
          )
        }
      }
      box(g, 118, 149, 724, 377, '#3f2430', 29)
      for (let i = 0; i < 6; i++) {
        const x = 244 + (i % 3) * 236,
          cy = 247 + 183 * Math.floor(i / 3),
          danger = v.zones.includes(i),
          slam = v.slam.includes(i) && v.t - v.last < 0.5
        box(g, x - 112, cy - 85, 224, 170, danger || slam ? hot : '#c98548', 19)
        for (let j = 0; j < 4; j++)
          box(g, x - 107, cy - 79 + 40 * j, 214, 36, danger || slam ? '#d33547' : '#96512e', 7)
        if (danger) oval(g, x, cy, 57 + 9 * Math.sin(t * 12), 54, '#ffbc4277')
        label(g, i + 1, x - 83, cy - 51, 36, danger ? gold : cream)
        const list = ps.filter((p) => v.pos[p.id] === i)
        list.forEach((p, j) =>
          player(
            g,
            v,
            ps,
            p.id,
            x + ((j % 3) - (Math.min(list.length, 3) - 1) / 2) * 54,
            cy + Math.floor(j / 3) * 48 - (list.length > 3 ? 15 : 0),
            list.length > 3 ? 46 : 57,
            me,
          ),
        )
        if (slam) {
          tentacle(g, x, cy, t, 1)
          icon(g, '💥', x, cy, 100)
        }
      }
      player(g, v, ps, v.boss, 73, 71, 81, me)
      meter(
        g,
        'Kraken • ' + v.hits + ' / ' + v.goal + ' touches',
        v.hits,
        v.goal,
        180,
        13,
        600,
        hot,
      )
      label(g, Math.max(0, v.impact - v.t).toFixed(1) + ' s', 873, 43, 35, gold)
    },
  },
)

const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.65)
const unit = (x, y) => ({ x, y })
const bushes = [unit(0.2, 0.2), unit(0.8, 0.8), unit(0.2, 0.8), unit(0.8, 0.2)]
const relics = [unit(0.86, 0.16), unit(0.86, 0.5), unit(0.86, 0.84)]
const shelter = unit(0.1, 0.5)
function move(p, q, speed) {
  const n = Math.min(1, speed / (distance(p, q) || 0.001))
  p.x = clamp(p.x + (q.x - p.x) * n)
  p.y = clamp(p.y + (q.y - p.y) * n)
}
function spawn(c, v, id) {
  const i = crew(c).indexOf(id),
    x = 0.08,
    y = (i + 1) / c.players.length
  v.pos[id] = { x, y, inv: c.t + 1.25, home: false, cage: 0 }
  c.state.goal[id] = { x, y }
}
function charge(v, t) {
  const p = v.pos[v.boss]
  const end = unit(p.x > 0.5 ? 0 : 1, p.y)
  v.effect = { at: t + 0.8, end }
  v.lock = t + 2.35
}
function lava(v, t, a) {
  const p = v.pos[v.boss]
  if (v.effect && t < v.effect.at - 0.2 && v.effect.cells.length < 7) {
    const from = v.effect.cells[0]
    if (distance(from, a) < 0.33 && distance(v.effect.cells.at(-1), a) > 0.043)
      v.effect.cells.push(unit(a.x, a.y))
  }
  if (t < v.lock) return
  p.x = a.x
  p.y = a.y
  v.effect = { at: t + 0.94, cells: [unit(a.x, a.y)] }
  v.lock = t + 3.45
}
function release(c, v, id, target) {
  const p = v.pos[target]
  if (!p?.cage) return
  if (distance(v.pos[id], p) > 0.17) return
  p.inv = c.t + 1.7
  p.cage = 0
  flash(c, id, '🔑')
}
function field(type) {
  const shark = type === 1,
    volcano = type === 3,
    ufo = type === 4
  return {
    init(c, v) {
      v.boss = c.boss
      v.pos = {}
      v.lock = 0
      v.total = 0
      v.energy = 1
      v.beam = false
      c.state.goal = {}
      for (const id of crew(c)) spawn(c, v, id)
      v.pos[v.boss] = unit(0.5, 0.5)
      c.state.goal[v.boss] = unit(0.5, 0.5)
      // Captures observées sur 200 graines avec dissimulation active, à 45 s.
      const captures = { 3: 15, 4: 23, 5: 28, 6: 32, 7: 36, 8: 41 }
      const rate = shark
        ? c.players.length === 3
          ? 0.19
          : 0.215
        : c.players.length === 3
          ? 0.066
          : 0.081
      v.goal = Math.max(
        1,
        ufo
          ? Math.round((captures[c.players.length] * c.duration) / 45)
          : Math.floor(c.duration * crew(c).length * rate),
      )
      v.buoys = Object.fromEntries(
        crew(c).map((id, i) => [id, unit(0.92, (i + 1) / c.players.length)]),
      )
    },
    input(c, v, id, a) {
      const p = v.pos[id],
        boss = id === c.boss
      if (a.k === 'drag' && point(a)) {
        if (volcano && boss) {
          lava(v, c.t, a)
          return
        }
        c.state.goal[id] = unit(a.x, a.y)
        if (ufo && !boss) {
          for (const mate of crew(c))
            if (distance(a, v.pos[mate]) < 0.13 && mate !== id) release(c, v, id, mate)
        }
      }
      if (!boss) return
      if (shark && a.k === 'charge' && c.t >= v.lock) charge(v, c.t)
      if (ufo) {
        if (
          (a.k === 'beam' || (a.k === 'drag' && a.beam === true && point(a))) &&
          c.t >= v.lock &&
          !v.beam &&
          v.energy > 0.15
        )
          v.beam = c.t + 0.4
        if (a.k === 'up' && v.beam) {
          if (c.t >= v.beam) v.lock = c.t + 0.44
          v.beam = false
        }
      }
    },
    bot(c, v, id, go) {
      const p = v.pos[id],
        b = v.pos[c.boss],
        e = v.effect
      if (id === c.boss) {
        const list = crew(c).filter((i) => !v.pos[i].cage && !v.pos[i].hide)
        if (!list.length) return 0.3
        const nearest = list.sort((a, bid) => distance(v.pos[a], b) - distance(v.pos[bid], b))[0]
        const target = v.pos[volcano ? choose(c, list) : nearest]
        go('drag', 0, volcano ? clamp(target.x + (c.random() - 0.5) * 0.24) : target.x, target.y)
        if (shark && Math.abs(target.y - b.y) < 0.2) go('charge')
        if (ufo) go(distance(target, b) < 0.26 ? 'beam' : 'up')
        return 0.43
      }
      let dest = volcano ? (p.home ? shelter : relics[Math.round(p.y * 2)]) : v.buoys[id]
      if (ufo) {
        const mate = crew(c).find(
          (other) => other !== id && v.pos[other].cage && distance(p, v.pos[other]) < 0.43,
        )
        dest = mate ? v.pos[mate] : unit(p.x > b.x ? 0.95 : 0.05, p.y > b.y ? 0.94 : 0.06)
        if (c.random() < 0.25) dest = choose(c, bushes)
      }
      if (volcano && e && e.cells.some((q) => distance(q, p) < 0.21) && c.random() < 0.52)
        dest = unit(p.x, p.y > 0.5 ? 0 : 1)
      if (shark && Math.abs(p.y - b.y) < 0.13 && distance(p, b) < 0.36 && c.random() < 0.72)
        dest = unit(p.x, p.y > 0.5 ? 0 : 1)
      go('drag', 0, dest.x, dest.y)
      return 0.45 + c.random() * 0.42
    },
    tick(c, v) {
      const b = v.pos[c.boss],
        t = c.t,
        e = v.effect
      if (shark && e) {
        if (t >= e.at) {
          move(b, e.end, c.dt * 1.6)
          if (distance(b, e.end) < 0.01) v.effect = null
        }
      } else if (!volcano)
        move(b, c.state.goal[c.boss], c.dt * (shark ? 0.255 : v.beam ? 0.29 : 0.48))
      if (volcano && e && t > e.at + 1.1) v.effect = null
      if (ufo) {
        v.energy = clamp(v.energy + c.dt * (v.beam ? -0.39 : 0.26))
        if (!v.energy) {
          v.beam = false
          v.lock = t + 1.35
        }
      }
      for (const id of crew(c)) {
        const p = v.pos[id]
        if (p.cage) {
          if (t >= p.cage) {
            p.cage = 0
            p.inv = t + 1.65
          } else continue
        }
        move(p, c.state.goal[id], c.dt * (shark ? 0.25 : volcano ? 0.26 : 0.3))
        const hidden = ufo && bushes.some((q) => distance(q, p) < 0.08) && t > (p.exposed || 0)
        if (hidden) {
          p.hide = (p.hide || 0) + c.dt
          if (p.hide > 1.3) {
            p.hide = 0
            p.exposed = t + 3.1
          }
        } else p.hide = 0
        const hit = shark
          ? distance(p, b) < 0.092
          : volcano
            ? e && t >= e.at && e.cells.some((q) => distance(q, p) < 0.122)
            : v.beam && t >= v.beam && !hidden && distance(p, b) < 0.14 + 0.004 * c.players.length
        if (hit && t > p.inv) {
          flash(c, id, '💥')
          if (ufo) {
            p.cage = t + 3.7
            v.total++
          } else spawn(c, v, id)
          continue
        }
        if (shark && distance(p, v.buoys[id]) < 0.078) {
          v.total++
          flash(c, id, '⭐')
          v.buoys[id] = unit(1 - v.buoys[id].x, 0.1 + 0.8 * c.random())
        }
        if (volcano) {
          if (!p.home && relics.some((q) => distance(p, q) < 0.094)) {
            p.home = true
            flash(c, id, '💎')
          }
          if (p.home && distance(p, shelter) < 0.105) {
            p.home = false
            flash(c, id, '⭐')
            v.total++
          }
        }
      }
      win(c, v, ufo ? v.total >= v.goal : v.total < v.goal)
    },
    view(c, v, id) {
      const visible =
        ufo && (!id || id === c.boss)
          ? { pos: Object.fromEntries(Object.entries(v.pos).filter(([, p]) => !p.hide)) }
          : {}
      if (!id) return visible
      const boss = id === c.boss,
        p = v.pos[id]
      const order = boss
        ? shark
          ? 'Place-toi puis charge en ligne droite'
          : volcano
            ? 'Trace une courte coulée'
            : 'Pilote et maintiens pour aspirer'
        : shark
          ? 'Rejoins ta bouée et évite le requin'
          : volcano
            ? p.home
              ? 'Rapporte la relique au temple'
              : 'Va chercher un diamant'
            : p.cage
              ? 'En cage • Appelle tes amis'
              : 'Fuis, cache-toi ou touche une cage proche'
      return { ...visible, hint: order + ' • ' + v.total + '/' + v.goal }
    },
    buttons(v, ps, me) {
      const boss = me === v.boss
      const items = [
        [
          boss && volcano ? '🔥 Dessiner' : boss && ufo ? 'Glisse et maintiens' : '↔ Piloter ↕',
          'drag',
          0,
          false,
          2,
        ],
      ]
      if (boss && shark) items.push(['🦈 Charger', 'charge'])
      return {
        cols: boss && shark ? 3 : 2,
        pad: 'drag',
        longPress: boss && ufo,
        items,
      }
    },
    // Repères tactiles aux coordonnées exactes du terrain de jeu.
    map(g, v, ps, me) {
      g.clearRect(0, 0, 480, 280)
      const mark = (q, r, fill) => oval(g, q.x * 480, q.y * 280, r, r, fill)
      if (shark && v.effect) {
        const b = v.pos[v.boss],
          end = v.effect.end
        path(
          g,
          [
            [b.x * 480, b.y * 280],
            [end.x * 480, end.y * 280],
          ],
          '#ff405eaa',
          56,
        )
        label(g, end.x ? '▶' : '◀', 240 * (b.x + end.x), b.y * 280, 33)
      }
      if (ufo && v.beam)
        mark(
          v.pos[v.boss],
          (0.14 + 0.004 * ps.length) * 480,
          v.t < v.beam ? '#ffd34477' : '#91ffce99',
        )
      if (shark && v.buoys[me]) {
        const dest = v.buoys[me]
        mark(dest, 19, cream)
        mark(dest, 13, hot)
        mark(dest, 7, ink)
      }
      if (volcano) {
        mark(shelter, 24, gold)
        relics.forEach((q) => mark(q, 14, '#5fe9ff'))
        v.effect?.cells.forEach((q) => mark(q, 42, '#ff61695e'))
      }
      if (ufo) bushes.forEach((q) => mark(q, 27, '#65ca6f99'))
      for (const p of ps) {
        const q = v.pos[p.id]
        if (!q) continue
        if (p.id === v.boss && volcano) continue
        if (p.id === me) mark(q, 19, gold)
        if (p.id === v.boss) {
          mark(q, 16, hot)
        } else mark(q, 12, cream)
        mark(q, 8, q.cage ? ink : p.color)
      }
    },
    draw(g, v, ps, me, t) {
      const b = v.pos[v.boss],
        e = v.effect
      const X = (p) => 90 + p.x * 780,
        Y = (p) => 105 + p.y * 376
      scene(
        g,
        t,
        shark ? '#1a8ecd' : volcano ? '#812039' : '#453b8b',
        shark ? '#07587c' : volcano ? '#ef773b' : '#16305d',
      )
      box(g, 37, 67, 886, 459, volcano ? '#492937' : ufo ? '#1c775f' : '#26b9bf', 41)
      for (let j = 0; j < 57; j++) {
        const x = 75 + ((j * 331) % 805),
          y = 88 + ((j * 77) % 420)
        oval(
          g,
          x,
          y + Math.sin(j + t * 2) * 4,
          8 + (j % 13),
          3 + (j % 3),
          volcano ? '#ff8b4329' : '#ffffff21',
        )
      }
      if (shark) {
        for (const [id, p] of Object.entries(v.buoys))
          if (!me || me === v.boss || id === me) {
            ring(g, X(p), Y(p), ps.find((q) => q.id === id).color, me === id ? 1.32 : 0.93, t)
          }
        if (e)
          path(
            g,
            [
              [X(b), Y(b)],
              [X(e.end), Y(e.end)],
            ],
            v.t < e.at ? '#ff404688' : '#fff7',
            53,
          )
      }
      if (volcano) {
        temple(g, X(shelter), Y(shelter))
        for (const q of relics) crystal(g, X(q), Y(q), t)
        if (e)
          for (const p of e.cells) {
            oval(g, X(p), Y(p), 95, 71, v.t >= e.at ? '#ed4228' : '#ffb43e55')
            oval(g, X(p), Y(p), 78, 58, v.t >= e.at ? '#ff9023' : '#ec383b77')
            icon(g, v.t >= e.at ? '🔥' : '⚠️', X(p), Y(p), 49)
          }
      }
      if (ufo) {
        bushes.forEach((q) => clearing(g, X(q), Y(q), t))
        if (v.beam) {
          const radius = 0.14 + 0.004 * ps.length
          oval(g, X(b), Y(b), 780 * radius, 578 * radius, v.beam > v.t ? '#ffdf6566' : '#c6ff8d8c')
          path(
            g,
            [
              [X(b), Y(b) - 54],
              [X(b) - 80, Y(b) + 25],
              [X(b) + 80, Y(b) + 25],
            ],
            '#edff8f88',
          )
        }
      }
      for (const p of ps)
        if (p.id !== v.boss) {
          const q = v.pos[p.id]
          if (!q) continue
          if (q.inv > v.t) oval(g, X(q), Y(q), 35, 35, '#bdf9ff9c')
          player(g, v, ps, p.id, X(q), Y(q), 51, me)
          if (q.home) icon(g, '💎', X(q) + 24, Y(q) - 19, 31)
          if (q.hide) icon(g, '🌿', X(q), Y(q) - 32, 31)
          if (q.cage) {
            for (let i = -2; i <= 2; i++) box(g, X(q) + i * 13 - 3, Y(q) - 32, 6, 64, ink, 2)
            icon(g, '🔒', X(q), Y(q) - 38, 35)
          }
        }
      if (shark)
        fin(g, X(b), Y(b) + Math.sin(t * 3) * 4, e ? (e.end.x ? 1 : -1) : b.x > 0.5 ? -1 : 1, t)
      if (ufo) flyingSaucer(g, X(b), Y(b) - 43 + Math.sin(t * 3) * 5, t)
      player(g, v, ps, v.boss, 55, 36, 55, me)
      meter(
        g,
        (shark ? 'Traversées' : volcano ? 'Reliques' : 'Captures') +
          '   ' +
          v.total +
          ' / ' +
          v.goal,
        v.total,
        v.goal,
        170,
        7,
        606,
        ufo ? hot : mint,
      )
      label(
        g,
        ufo
          ? Math.round(v.energy * 100) + ' %'
          : v.lock > v.t
            ? (v.lock - v.t).toFixed(1) + ' s'
            : 'Prêt !',
        865,
        35,
        32,
        gold,
      )
    },
  }
}
export const B01 = challenge(
  'B01',
  'Aileron en vue',
  'Le requin charge en ligne droite. Rejoignez vos bouées !',
  field(1),
)
export const B03 = challenge(
  'B03',
  'Dieu du volcan',
  'Rapportez les reliques au temple en évitant les coulées de lave.',
  field(3),
)
export const B04 = challenge(
  'B04',
  'Enlèvement tropical',
  'La soucoupe aspire les animaux. Libérez vos amis !',
  field(4),
)
