import { crate } from './crew-art.js'
import {
  challenge,
  choose,
  ids,
  name,
  at,
  index,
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
  colors,
  marks,
} from './crew-kit.js'
function groups(c, v, init) {
  v.groups = c.teams.map((team, i) => ({ team, ...init(i) }))
}
const mine = (v, id) => v.groups.find((g) => g.team.includes(id))
const teamName = (v, id) => marks[v.groups.findIndex((g) => g.team.includes(id))]
function lane(g, v, me, i, y, h) {
  const row = v.groups[i]
  box(g, 9, y + 3, 942, h - 6, row.team.includes(me) ? '#d5ffff61' : '#01253550', 19)
  box(g, 17, y + 9, 9, h - 18, colors[i], 4)
  label(g, marks[i], 54, y + h / 2, 36, colors[i])
}

export const E01 = challenge('E01', 'À vos rames !', 'Ramez ensemble pour aller droit.', {
  init(c, v) {
    groups(c, v, () => ({
      turn: 0,
      dist: 0,
      rock: 18,
      slow: 0,
      pulls: [-2, -2],
    }))
  },
  input(c, v, id, a) {
    const row = mine(v, id),
      side = row.team.indexOf(id)
    if (a.k !== 'row' || c.t - row.pulls[side] < 0.27) return
    const synced = c.t - row.pulls[1 - side] < 0.22
    row.pulls[side] = c.t
    row.turn = clamp(row.turn + (side ? 1 : -1) * 0.27, -1, 1)
    if (synced) row.turn *= 0.53
    row.dist +=
      (synced ? 1.5 : 0.85) * (1 - 0.62 * Math.abs(row.turn)) * (c.t < row.slow ? 0.38 : 1)
    flash(c, id, synced ? '✨' : '💦')
  },
  bot(c, v, id, go) {
    const row = mine(v, id)
    if ((row.team.indexOf(id) ? 1 : -1) * row.turn < 0.45) go('row')
    return 0.46 + c.random() * 0.37
  },
  tick(c, v) {
    for (const r of v.groups) {
      r.turn *= 0.99
      if (r.dist >= r.rock) {
        if (Math.abs(r.turn) > 0.31) r.slow = c.t + 1.6
        r.rock += 18
      }
      teamScore(c, r.team, Math.floor(r.dist))
    }
  },
  view(c, v, id) {
    if (!id) return {}
    const r = mine(v, id),
      side = r.team.indexOf(id)
    return {
      hint:
        teamName(v, id) +
        ' Rame ' +
        (side ? 'à droite' : 'à gauche') +
        ' avec ' +
        name(c, r.team[1 - side]),
    }
  },
  buttons(v, ps, me) {
    const r = mine(v, me)
    return {
      items: [[r.team[0] === me ? '◀ Ramer' : 'Ramer ▶', 'row', 0, true]],
    }
  },
  draw(g, v, ps, me, t) {
    scene(g, t)
    const h = 536 / v.groups.length
    const first = Math.max(...v.groups.map((r) => r.dist))
    v.groups.forEach((r, i) => {
      const y = 2 + h * i
      lane(g, v, me, i, y, h)
      const x = clamp(490 + (r.dist - first) * 8, 188, 590),
        cy = y + h * 0.5 + r.turn * h * 0.23
      for (let j = 0; j < 18; j++)
        oval(
          g,
          910 - ((j * 91 + r.dist * 20 + t * 17) % 816),
          y + 16 + ((j * 53) % (h - 32)),
          18,
          2,
          '#d7faffaa',
        )
      for (const side of [-1, 1]) {
        const rx = x + (r.rock - r.dist) * 20
        icon(g, '🪨', rx, y + h * (0.5 + side * 0.35), 43)
      }
      g.save()
      g.translate(x, cy)
      g.rotate(r.turn * 0.32)
      path(
        g,
        [
          [-66, -17],
          [-130, -34],
          [-115, -12],
          [-170, 0],
          [-100, 9],
          [-115, 36],
          [-40, 15],
        ],
        '#effbfc88',
      )
      oval(g, 0, 6, 104, 42, ink)
      if (!g.canvas?.drawModel?.(g, 'teamCanoe', 0, 0, 260)) {
        oval(g, 0, 0, 106, 42, colors[i])
        oval(g, 0, 0, 94, 34, '#804334')
      }
      r.team.forEach((id, j) => {
        const side = j ? 1 : -1,
          x = (j - 0.5) * 68
        const reach = clamp((v.t - r.pulls[j]) / 0.35)
        path(
          g,
          [
            [x, side * 9],
            [x + 22 - 52 * reach, side * 53],
          ],
          cream,
          7,
        )
        oval(g, x + 22 - 52 * reach, side * 53, 17, 7, gold)
        player(g, v, ps, id, x, 0, 54, me)
      })
      g.restore()
      label(g, Math.floor(r.dist) + ' m', 853, y + h * 0.5, 39, r.slow > v.t ? hot : cream)
    })
  },
})

const ingredients = ['🥕', '🍄', '🌽', '🍅', '🥑', '🧀'],
  wires = ['◆', '●', '▲', '★', '☂', '☀']
function prepare(c, r, bomb) {
  // Une nouvelle série de trois bombes démarre si la première finit avant le chrono.
  const count = bomb ? 4 + 2 * (r.round % 3) : 3 + Math.min(2, Math.floor(r.round / 3))
  c.state.codes[r.i] = Array.from({ length: count }, () => Math.floor(c.random() * 6))
  r.length = count
  r.step = 0
  if (!bomb) c.state.plates[r.i] = []
  r.lead = at(r.team, r.round)
  r.limit = Math.min(c.duration, c.t + (bomb ? c.duration / 3 : 9))
  c.state.radio[r.i] = false
}
function roles(r, bomb) {
  const helpers = r.team.filter((id) => id !== r.lead)
  return bomb ? [at(helpers, r.step), r.lead] : [r.lead, at(helpers, r.step)]
}
function table(bomb) {
  const symbols = bomb ? wires : ingredients
  return {
    init(c, v) {
      c.state.plates = []
      c.state.codes = []
      c.state.radio = []
      groups(c, v, (i) => ({ i, round: 0, points: 0, lock: 0, last: -2 }))
      for (const r of v.groups) prepare(c, r, bomb)
    },
    input(c, v, id, a) {
      const r = mine(v, id)
      if (r.done || c.t < r.lock || r.step >= r.length) return
      const [guide, actor] = roles(r, bomb)
      if (id === guide && a.k === 'tell') {
        c.state.radio[r.i] = true
        flash(c, id, '📣')
        return
      }
      if (id !== actor || a.k !== 'put' || !index(a.n, 6)) return
      r.last = c.t
      const good = a.n === c.state.codes[r.i][r.step]
      r.good = good
      r.lock = c.t + (good ? 0.45 : bomb ? 1.8 : 1)
      if (!good) {
        if (!bomb) r.points--
        flash(c, id, '💨')
        return
      }
      if (!bomb) c.state.plates[r.i].push(symbols[a.n])
      r.step++
      c.state.radio[r.i] = false
      flash(c, id, '✨')
      if (bomb) r.points++
      if (r.step === r.length) {
        r.points += bomb ? 3 : 1
        flash(c, id, bomb ? '🛡️' : '🍽️')
        if (!bomb) {
          r.round++
          prepare(c, r, false)
        } else r.limit = Math.min(r.limit, c.t + 0.7)
      }
    },
    bot(c, v, id, go) {
      const r = mine(v, id),
        [guide, actor] = roles(r, bomb)
      if (id === guide) go('tell')
      if (id === actor && c.state.radio[r.i]) go('put', c.state.codes[r.i][r.step])
      return 0.68 + c.random() * 0.55
    },
    tick(c, v) {
      for (const r of v.groups) {
        if (!r.done && c.t >= r.limit) {
          if (c.t >= c.duration) r.done = true
          else {
            r.round++
            prepare(c, r, bomb)
          }
        }
        teamScore(c, r.team, r.points)
      }
    },
    view(c, v, id) {
      if (!id) return {}
      const r = mine(v, id)
      if (r.step === r.length) return { hint: 'Bombe neutralisée !', wait: '🛡️ Bravo !' }
      const [guide, actor] = roles(r, bomb),
        code = c.state.codes[r.i]
      const prefix = teamName(v, id) + ' ',
        plate = c.state.plates[r.i]
      const manual = code.map((n, i) =>
        (!bomb && id === r.lead) ||
        (bomb &&
          at(
            r.team.filter((p) => p !== r.lead),
            i,
          ) === id)
          ? symbols[n]
          : '·',
      )
      if (id === guide) {
        const text =
          (bomb ? 'Fil ' : 'Recette ') +
          code
            .map((n, i) =>
              i === r.step
                ? '[' + symbols[n] + ']'
                : !bomb ||
                    at(
                      r.team.filter((p) => p !== r.lead),
                      i,
                    ) === id
                  ? symbols[n]
                  : '·',
            )
            .join('')
        return {
          manual,
          plate,
          hint: prefix + text,
          send: symbols[code[r.step]],
          target: name(c, actor),
          sent: c.state.radio[r.i],
        }
      }
      if (id === actor)
        return {
          hint:
            prefix +
            (bomb ? 'Coupe le fil' : 'Ajoute l’ingrédient') +
            ' • Écoute ' +
            name(c, guide),
          plate,
          pick: c.state.radio[r.i] ? code[r.step] : null,
        }
      const clue = bomb
        ? code
            .map((n, i) =>
              at(
                r.team.filter((p) => p !== r.lead),
                i,
              ) === id
                ? symbols[n]
                : '·',
            )
            .join(' ')
        : 'Ton tour approche'
      return { manual, plate, hint: prefix + clue, wait: 'Au tour de ' + name(c, actor) }
    },
    buttons(v) {
      if (v.wait) return { items: [[v.wait]] }
      if (v.send)
        return {
          items: [[(v.sent ? '✓ ' : '📣 ') + v.send + ' → ' + v.target, 'tell', 0, !v.sent]],
        }
      return {
        cols: 3,
        items: symbols.map((s, i) => [s, 'put', i, v.pick === i]),
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, bomb ? '#243457' : '#ee904c', bomb ? '#241730' : '#ac3d47')
      for (let i = 0; i < 2; i++) {
        const r = v.groups[i],
          x = 242 + i * 476,
          y = 207
        box(g, x - 224, 19, 448, 500, ink, 28)
        box(g, x - 215, 27, 430, 480, bomb ? '#243f56' : '#944632', 23)
        label(
          g,
          marks[i] +
            '  ' +
            (bomb ? 'Bombe ' + ((r.round % 3) + 1) + ' / 3' : 'Plat ' + (r.round + 1)) +
            '    ' +
            r.points +
            ' pts',
          x,
          65,
          33,
          colors[i],
        )
        if (bomb) {
          if (!g.canvas?.drawModel?.(g, 'teamBomb', x, y - 9, 264)) {
            oval(g, x, y, 93, 91, '#101422')
            path(
              g,
              [
                [x + 45, y - 61],
                [x + 101, y - 93],
                [x + 127, y - 70],
              ],
              '#bf8b66',
              9,
            )
          }
          icon(g, r.step === r.length ? '✅' : '💥', x + 125, y - 64, 45 + 12 * Math.sin(t * 7))
          label(g, Math.max(0, Math.ceil(r.limit - v.t)) + ' s', x, y, 45, hot)
        } else {
          oval(g, x, y + 34, 137, 61, '#b9d1c9')
          g.save()
          g.translate(x, y + 22)
          g.scale(1, 0.44)
          if (!g.canvas?.drawModel?.(g, 'teamDish', 0, 0, 341)) oval(g, 0, 0, 135, 136, cream)
          g.restore()
          for (let j = 0; j < r.step; j++) icon(g, '🥟', x - 70 + 35 * j, y + 18, 57)
          icon(g, '👨‍🍳', x, y - 50 + Math.sin(t * 4) * 6, 91)
        }
        const gap = 356 / r.length
        for (let j = 0; j < r.length; j++)
          box(g, x - 176 + j * gap, 311, gap - 6, 23, j < r.step ? mint : cream)
        const actor = roles(r, bomb)[1]
        r.team.forEach((id, j) => {
          const px = x + (j - (r.team.length - 1) / 2) * 100
          player(g, v, ps, id, px, 402, 65, me)
          if (actor === id && r.step < r.length) icon(g, bomb ? '✂️' : '🥄', px + 33, 372, 31)
          label(g, ps.find((p) => p.id === id).name, px, 471, 24, cream, true, 93)
        })
        if (!r.good && v.t - r.last < 0.9) label(g, 'Oups !', x, y, 51, hot)
      }
    },
  }
}
export const E02 = challenge(
  'E02',
  'Cuisine catastrophe',
  'Décris la commande et assemblez le bon plat.',
  table(false),
)
export const E03 = challenge(
  'E03',
  'Démineurs du dimanche',
  'Décris les symboles pour couper les bons fils.',
  table(true),
)

function column(g, v, ps, me, i) {
  const r = v.groups[i],
    w = 952 / v.groups.length,
    x = 4 + i * w + w * 0.5
  box(g, x - w * 0.5 + 4, 7, w - 8, 526, r.team.includes(me) ? '#bdf9ff40' : '#1028463b', 21)
  label(g, marks[i] + ' ' + r.points + ' pts', x, 41, 38, colors[i])
  r.team.forEach((id, j) => player(g, v, ps, id, x + (j - 0.5) * 87, 485, 62, me))
  return { x, w: w - 56, P: (n) => x + (w - 56) * (n - 0.5) }
}
function flight(c, r, turn) {
  r.turn = turn
  r.x = 0.5
  r.aim = 0.5
  r.power = 0.5
  r.target = 0.15 + c.random() * 0.7
  r.fruit = [
    clamp(r.target + (c.random() - 0.5) * 0.51, 0.1, 0.9),
    clamp(r.target + (c.random() - 0.5) * 0.41, 0.1, 0.9),
  ]
  r.caught = [false, false]
  r.release = false
  r.offset = 0
  r.scored = false
  r.f = 0
}
export const E04 = challenge(
  'E04',
  'Lance-moi !',
  'Vise la plateforme puis pilote ton partenaire en vol.',
  {
    init(c, v) {
      v.period = c.duration / 8
      groups(c, v, () => ({ points: 0 }))
      for (const r of v.groups) flight(c, r, 0)
    },
    input(c, v, id, a) {
      const r = mine(v, id)
      if (a.k !== 'drag' || !point(a)) return
      if (id === at(r.team, r.turn) && !r.release) {
        r.x = r.aim = a.x
        r.power = a.y
      }
      if (id !== at(r.team, r.turn) && r.release) r.offset = (a.x - 0.5) * 0.62
    },
    bot(c, v, id, go) {
      const r = mine(v, id)
      go(
        'drag',
        0,
        clamp((r.release ? 0.5 + (r.target - r.aim) / 0.62 : r.target) + (c.random() - 0.5) * 0.35),
        0.5,
      )
      return 0.44
    },
    tick(c, v) {
      for (const r of v.groups) {
        const phase = c.t / v.period - r.turn
        if (phase >= 0.36) {
          r.release = true
          r.f = clamp((phase - 0.36) / (0.53 - r.power * 0.1))
          r.x = clamp(r.aim + r.offset * r.f)
          r.fruit.forEach((n, j) => {
            if (
              !r.caught[j] &&
              Math.abs(r.f - (j ? 0.8 : 0.43)) < 0.055 &&
              Math.abs(r.x - n) < 0.145
            ) {
              r.caught[j] = true
              r.points++
              flash(c, at(r.team, r.turn + 1), '🍌')
            }
          })
        }
        if (phase >= 0.89 && !r.scored) {
          r.scored = true
          const d = Math.abs(r.target - r.x)
          r.points += d < 0.07 ? 4 : d < 0.19 ? 2 : 0
          flash(c, at(r.team, r.turn), d < 0.19 ? '⭐' : '💦')
        }
        if (phase >= 1 && r.turn < 7) flight(c, r, r.turn + 1)
        teamScore(c, r.team, r.points)
      }
    },
    view(c, v, id) {
      if (!id) return {}
      const r = mine(v, id),
        launch = at(r.team, r.turn) === id
      return {
        hint:
          teamName(v, id) +
          ' ' +
          (launch ? 'Vise et tire vers le bas pour tendre' : 'En vol, corrige vers la cible'),
        active: launch !== r.release,
        launch,
      }
    },
    buttons(v) {
      return {
        pad: 'drag',
        items: [
          [
            v.active ? (v.launch ? '↔ Viser   ↓ Tendre' : '↔ Piloter') : 'Au tour du partenaire',
            v.active ? 'drag' : null,
          ],
        ],
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#74ccf3', '#167965')
      for (let i = 0; i < 9; i++) icon(g, '🌴', i * 133, 449 + Math.sin(i + t) * 10, 149)
      v.groups.forEach((r, i) => {
        const { x, P, w } = column(g, v, ps, me, i)
        const target = P(r.target)
        box(g, target - w * 0.18, 133, w * 0.36, 21, '#66362b', 8)
        box(g, target - w * 0.19, 129, w * 0.38, 10, mint, 4)
        icon(g, '🎯', target, 102, 47)
        path(
          g,
          [
            [P(r.aim), 424],
            [P(r.aim), 360],
            [P(r.aim) - 23, 329],
            [P(r.aim), 360],
            [P(r.aim) + 23, 329],
          ],
          '#693529',
          14,
        )
        r.fruit.forEach((n, j) => {
          if (!r.caught[j])
            icon(g, '🍌', P(n), 339 - (j ? 0.8 : 0.43) * 235 + Math.sin(t * 5) * 4, 37)
        })
        player(g, v, ps, at(r.team, r.turn + 1), P(r.x), 339 - r.f * 235, 55, me)
        label(g, r.release ? 'En vol' : 'Visez !', x, 425, 27, gold)
      })
    },
  },
)

export const E05 = challenge(
  'E05',
  'Grue tropicale',
  'Alignez la grue et déposez les caisses sur le radeau.',
  {
    init(c, v) {
      groups(c, v, () => ({
        x: 0.5,
        y: 0,
        px: 0.5,
        base: 0.5,
        points: 0,
        lock: 0,
        turn: 0,
        goal: 0.5,
      }))
    },
    input(c, v, id, a) {
      const r = mine(v, id)
      if (c.t < r.lock) return
      if (at(r.team, r.turn) === id) {
        if (a.k === 'drag' && point(a)) r.x = a.x
      } else {
        if (a.k === 'drag' && point(a)) r.y = a.y
        if (a.k === 'drop' && r.y >= 0.7) {
          const d = Math.abs(r.px - r.goal)
          if (d <= 0.165) {
            r.points++
            r.goal = clamp(r.goal * 0.65 + r.px * 0.35, 0.27, 0.73)
            flash(c, id, '✨')
          } else {
            r.points = Math.max(0, r.points - (d < 0.28 ? 1 : 0))
            flash(c, id, '💦')
          }
          r.lock = c.t + 1.15
          r.x = 0.12 + 0.76 * c.random()
          r.y = 0
        }
      }
    },
    bot(c, v, id, go) {
      const r = mine(v, id)
      if (at(r.team, r.turn) === id) go('drag', 0, clamp(r.goal + (c.random() - 0.5) * 0.23), 0)
      else if (r.y < 0.7) go('drag', 0, 0, r.y + 0.41)
      else go('drop')
      return 0.53 + c.random() * 0.4
    },
    tick(c, v) {
      for (const r of v.groups) {
        r.turn = Number(c.t >= c.duration / 2)
        r.px = clamp(r.x + Math.sin(c.t * 3.1) * (0.18 - r.y * 0.08))
        teamScore(c, r.team, r.points)
      }
    },
    view(c, v, id) {
      if (!id) return {}
      const r = mine(v, id),
        horizontal = at(r.team, r.turn) === id
      return {
        horizontal,
        hint:
          teamName(v, id) +
          ' ' +
          (horizontal ? 'Glisse pour centrer la caisse' : 'Descends la caisse puis lâche-la'),
      }
    },
    buttons(v) {
      return {
        pad: 'drag',
        cols: 1,
        items: v.horizontal
          ? [['↔ Déplacer', 'drag']]
          : [
              ['↕ Descendre', 'drag'],
              ['Lâcher', 'drop', 0, true],
            ],
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#ffb357', '#0d8299')
      v.groups.forEach((r, i) => {
        const { P, w } = column(g, v, ps, me, i),
          h = Math.min(5, r.points) * 29
        box(g, P(0), 73, w, 17, gold, 2)
        for (let n = 0; n < 10; n++) box(g, P(n / 10), 73, 5, 17, ink, 0)
        const y = 390 + Math.sin(t * 3) * 6
        box(g, P(r.goal) - w * 0.25, y, w * 0.5, 27, '#754232', 6)
        for (let j = 0; j < Math.min(5, r.points); j++) crate(g, P(r.goal), y - 17 - j * 29, 33)
        if (v.t >= r.lock) {
          const cy = 138 + (y - h - 165) * r.y
          oval(g, P(r.px), y - h, 24, 8, Math.abs(r.px - r.goal) <= 0.165 ? mint : hot)
          path(
            g,
            [
              [P(r.x), 88],
              [P(r.px), cy],
            ],
            ink,
            6,
          )
          crate(g, P(r.px), cy, 42)
          if (r.y >= 0.7) label(g, '↓', P(r.px), cy + 42, 33, mint)
        }
      })
    },
  },
)
