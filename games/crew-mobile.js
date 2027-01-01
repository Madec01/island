// Le rendu et les zones de frappe partagent le même repère 330 × 300.
// Les seules sources de données sont la projection serveur et le temps de rendu.
import { avatar } from './common.js'
import {
  at,
  box,
  oval,
  path,
  icon,
  clamp,
  colors,
  marks,
  ink,
  cream,
  gold,
  hot,
  mint,
  smooth,
} from './crew-kit.js'
import { fin, flyingSaucer, ring, crystal, temple, clearing, craft, crate } from './crew-art.js'

const name = (ps, id) => ps.find((p) => p.id === id)?.name || ''
const mine = (v, me) => v.groups.find((r) => r.team.includes(me))
const wires = ['◆', '●', '▲', '★', '☂', '☀'],
  foods = ['🥕', '🍄', '🌽', '🍅', '🥑', '🧀']
const history = new WeakMap()
function txt(g, value, x, y, size = 17, color = cream, max = 304, outline = false) {
  g.font = '700 ' + size + 'px "Fredoka",system-ui,sans-serif'
  if (outline) {
    g.lineWidth = 3.5
    g.strokeStyle = ink
    g.strokeText(value, x, y, max)
  }
  g.fillStyle = color
  g.fillText(value, x, y, max)
}
function scale(g, x, y, n, fn) {
  g.save()
  g.translate(x, y)
  g.scale(n, n)
  fn()
  g.restore()
}
function backdrop(g, t, top, bottom) {
  const grad = g.createLinearGradient(0, 0, 0, 300)
  grad.addColorStop(0, top)
  grad.addColorStop(1, bottom)
  g.fillStyle = grad
  g.fillRect(0, 0, 330, 300)
  for (let i = 0; i < 40; i++)
    oval(
      g,
      ((i * 47 + t * 8) % 360) - 15,
      ((i * 31) % 298) + Math.sin(t + i) * 3,
      2 + (i % 7),
      1.1,
      '#ffffff28',
    )
}
function ribbon(g, value, y = 23, color = cream) {
  box(g, 9, y - 17, 312, 34, '#092742ee', 15)
  txt(g, value, 165, y, 17, color, 294)
}
function bar(g, caption, f, color = mint) {
  box(g, 10, 8, 310, 36, ink, 16)
  box(g, 14, 12, Math.max(1, 302 * clamp(f)), 28, color, 13)
  txt(g, caption, 165, 26, 17, cream, 284, true)
}
function chip(g, ps, id, x, y, size, me) {
  const p = ps.find((p) => p.id === id)
  if (!p) return
  oval(g, x, y + size * 0.42, size * 0.48, size * 0.16, '#1024365d')
  if (id === me) {
    oval(g, x, y, size * 0.61, size * 0.61, gold)
    path(
      g,
      [
        [x - 6, y - size * 0.89],
        [x + 6, y - size * 0.89],
        [x, y - size * 0.64],
      ],
      gold,
    )
  }
  avatar(g, p, x, y, size)
}
function lineup(g, ps, v, y, me) {
  const step = 310 / ps.length
  ps.forEach((p, i) => {
    const x = 10 + step * (i + 0.5)
    chip(g, ps, p.id, x, y, Math.min(33, step * 0.73), me)
    const signal = v.signs[p.id]
    if (signal) icon(g, signal[0], x + 7, y - 23, 20)
  })
}
function ranks(g, v, me, meters = false) {
  const step = 318 / v.groups.length
  const value = (r) => (meters ? Math.floor(r.dist) : r.points)
  const lead = Math.max(1, ...v.groups.map(value))
  v.groups.forEach((r, i) => {
    const x = 8 + i * step,
      w = step - 4,
      own = r.team.includes(me)
    box(g, x, 8, w, 35, own ? colors[i] : ink, 11)
    txt(
      g,
      marks[i] + ' ' + value(r) + (meters ? ' m' : ' pts'),
      x + w / 2,
      22,
      15,
      own ? ink : colors[i],
      w - 7,
    )
    box(g, x + 7, 34, w - 14, 4, '#ffffff48', 2)
    box(g, x + 7, 34, (w - 14) * clamp(value(r) / lead), 4, own ? ink : colors[i], 2)
  })
}
function river(g, v, ps, me, t) {
  backdrop(g, t, '#16899e', '#51dbca')
  const r = mine(v, me),
    x = 165 + r.turn * 76
  for (const side of [-1, 1]) {
    const bank = side === 1 ? 330 : 0
    for (let j = 0; j < 11; j++) {
      const y = ((j * 36 + r.dist * 8) % 396) - 40
      oval(g, bank, y, 35 + 8 * Math.sin(j), 38, '#b3fff2')
      oval(g, bank, y, 31 + 8 * Math.sin(j), 36, '#efbb65')
      oval(g, bank, y, 22 + 8 * Math.sin(j), 32, '#237645')
      if (j % 3 === 0) icon(g, '🌿', bank - side * 14, y, 30)
    }
  }
  for (let i = 0; i < 33; i++)
    oval(g, 46 + ((i * 93) % 240), (i * 37 + t * 27 + r.dist * 8) % 300, 1.5, 8, '#efffff8a')
  const remain = r.rock - r.dist,
    ry = 205 - remain * 8
  for (const side of [-1, 1]) {
    const rx = 165 + side * 76
    oval(g, rx, ry + 12, 34, 9, '#dcfffc')
    icon(g, '🪨', rx, ry, 48)
  }
  g.save()
  g.translate(x, 203)
  g.rotate(r.turn * 0.33)
  path(
    g,
    [
      [-21, 22],
      [-32, 75],
      [0, 55],
      [30, 75],
      [20, 20],
    ],
    '#edffffaa',
  )
  oval(g, 0, 6, 30, 64, ink)
  g.rotate(-Math.PI / 2)
  const canoe = g.canvas?.drawModel?.(g, 'teamCanoe', 0, 0, 160)
  g.rotate(Math.PI / 2)
  if (!canoe) {
    oval(g, 0, 0, 29, 64, '#ffc766')
    oval(g, 0, 0, 23, 55, '#884029')
  }
  r.team.forEach((id, i) => {
    const side = i ? 1 : -1,
      y = (i - 0.5) * 44,
      f = clamp((t - r.pulls[i]) / 0.34)
    const ey = y + 38 * f - 19
    path(
      g,
      [
        [0, y],
        [side * 45, ey],
      ],
      ink,
      6,
    )
    path(
      g,
      [
        [0, y],
        [side * 45, ey],
      ],
      cream,
      3,
    )
    oval(g, side * 45, ey, 7, 13, gold)
    if (f < 1)
      for (let j = 0; j < 4; j++) oval(g, side * (48 + j * 3), ey + f * 19 + j * 3, 2, 3, cream)
    chip(g, ps, id, 0, y, 31, me)
  })
  g.restore()
  ranks(g, v, me, true)
  ribbon(
    g,
    r.slow > v.t
      ? 'Rocher ! Vitesse réduite'
      : Math.abs(r.turn) > 0.31
        ? 'Redressez la pirogue !'
        : 'Passage dans ' + Math.ceil(remain) + ' m',
    279,
    r.slow > v.t || Math.abs(r.turn) > 0.31 ? '#ff9c91' : cream,
  )
}
function station(g, v, ps, me, t, bomb) {
  const r = mine(v, me),
    active = !v.send && !v.wait
  backdrop(g, t, bomb ? '#34546b' : '#e08850', bomb ? '#292036' : '#b24642')
  ranks(g, v, me)
  const title = v.send
    ? bomb
      ? 'Guide'
      : 'Chef'
    : v.wait
      ? bomb
        ? 'Guide'
        : 'Brigade'
      : bomb
        ? 'Démineur'
        : 'Cuisinier'
  const remain = Math.max(0, Math.ceil(r.limit - v.t))
  ribbon(
    g,
    title +
      '   •   ' +
      r.step +
      ' / ' +
      r.length +
      (bomb ? ' fils' : ' ingrédients') +
      '   •   ' +
      remain +
      ' s',
    67,
    remain <= 3 ? gold : cream,
  )
  if (bomb) {
    box(g, 15, 90, 300, 170, ink, 22)
    box(g, 21, 96, 288, 157, '#51627b', 18)
    for (const x of [32, 298]) for (const y of [107, 240]) oval(g, x, y, 4, 4, '#97acbf')
    if (!active) {
      if (!g.canvas?.drawModel?.(g, 'teamBomb', 165, 151, 140)) {
        oval(g, 165, 154, 47, 47, '#0e1a2c')
        path(
          g,
          [
            [175, 121],
            [194, 102],
            [220, 118],
          ],
          gold,
          5,
        )
      }
      icon(g, r.step === r.length ? '✅' : '💥', 219, 118, 27 + 5 * Math.sin(t * 6))
      txt(g, remain + ' s', 165, 157, 23, '#ff9390')
    }
  } else {
    oval(g, 165, active ? 121 : 156, 123, active ? 32 : 55, '#873934')
    g.save()
    g.translate(165, active ? 116 : 151)
    g.scale(1, active ? 0.25 : 0.44)
    const plate = g.canvas?.drawModel?.(g, 'teamDish', 0, 0, 309)
    g.restore()
    if (!plate) {
      oval(g, 165, active ? 116 : 151, 123, active ? 32 : 55, '#fff4de')
      oval(g, 165, active ? 116 : 151, 102, active ? 24 : 43, '#ffe7b8')
    }
    if (!v.plate.length) txt(g, 'Plat ' + (r.round + 1), 165, active ? 116 : 151, 17, '#824932')
    v.plate.forEach((s, i) =>
      icon(g, s, 165 + (i - (v.plate.length - 1) / 2) * 37, active ? 116 : 151, 32),
    )
  }
  if (active) {
    const options = bomb ? wires : foods
    for (let i = 0; i < 6; i++) {
      const y = (bomb ? 135 : 176) + (bomb ? 70 : 53) * Math.floor(i / 3),
        x = 77 + 88 * (i % 3)
      if (bomb)
        path(
          g,
          [
            [x - 13, y - 30],
            [x - 10, y + 27],
            [x + 14, y + 30],
          ],
          colors[i % 4],
          7,
        )
      box(g, x - 37, y - 24, 74, 48, v.pick === i ? gold : ink, 11)
      icon(g, options[i], x, y, 29)
    }
  } else if (v.manual) {
    const step = Math.min(43, 282 / r.length)
    v.manual.forEach((s, i) => {
      const x = 165 + (i - (r.length - 1) / 2) * step
      box(g, x - step / 2 + 1, 207, step - 2, 38, r.step === i ? gold : ink, 7)
      icon(g, i < r.step ? '✓' : s, x, 226, 22)
    })
  }
  const helpers = r.team.filter((id) => id !== r.lead)
  const partner = bomb ? r.lead : at(helpers, r.step)
  ribbon(
    g,
    r.lock > v.t && !r.good
      ? 'Erreur • patiente un instant'
      : r.step === r.length
        ? 'Bombe désamorcée !'
        : active
          ? 'Écoute ' + name(ps, bomb ? at(helpers, r.step) : r.lead)
          : v.send
            ? 'Guide ' + name(ps, partner)
            : v.wait,
    279,
    gold,
  )
}
const axis = (n) => 30 + 270 * n
function flight(g, v, ps, me, t) {
  backdrop(g, t, '#45aade', '#94edd3')
  const r = mine(v, me),
    x = axis(r.x),
    y = 224 - r.f * 147
  for (let i = 0; i < 5; i++) icon(g, '🌴', 24 + 73 * i, 250 + Math.sin(t + i) * 7, 72)
  box(g, axis(r.target) - 49, 92, 98, 16, '#6a3d25', 5)
  box(g, axis(r.target) - 49, 88, 98, 6, mint, 3)
  icon(g, '🎯', axis(r.target), 72, 31)
  const source = axis(r.aim)
  g.save()
  g.setLineDash([3, 8])
  path(
    g,
    [
      [source, 219],
      [axis(clamp(r.aim + r.offset)), 88],
    ],
    cream,
    3,
  )
  g.restore()
  path(
    g,
    [
      [source, 265],
      [source, 235],
      [source - 24, 205],
      [source, 235],
      [source + 24, 205],
    ],
    '#733b24',
    10,
  )
  path(
    g,
    [
      [source - 24, 205],
      [source, r.release ? 205 : 209 + r.power * 28],
      [source + 24, 205],
    ],
    '#f55b41',
    4,
  )
  r.fruit.forEach((n, i) => {
    if (!r.caught[i]) icon(g, '🍌', axis(n), 224 - (i ? 0.8 : 0.43) * 147, 29)
  })
  chip(g, ps, at(r.team, r.turn + 1), x, r.release ? y : 209 + r.power * 28, 32, me)
  ranks(g, v, me)
  ribbon(
    g,
    'Lancer ' +
      (r.turn + 1) +
      ' / 8   •   ' +
      (r.release ? 'Pilotage' : 'Tension ' + Math.round(r.power * 100) + ' %'),
    279,
  )
}
function crane(g, v, ps, me, t) {
  const r = mine(v, me),
    x = axis(r.px),
    target = axis(r.goal),
    platform = 236 + Math.sin(t * 3) * 3
  const height = Math.min(5, r.points) * 19,
    top = platform - height,
    y = 89 + (top - 107) * r.y
  backdrop(g, t, '#ffbb64', '#26939a')
  for (let i = 0; i < 9; i++) icon(g, '🌊', 38 * i, 255 + Math.sin(i + t * 3) * 5, 43)
  box(g, 12, 54, 306, 12, ink, 2)
  for (let j = 0; j < 13; j++) box(g, 17 + j * 23, 54, 14, 12, gold, 1)
  box(g, target - 51, platform, 102, 18, '#693516', 6)
  box(g, target - 45, platform - 2, 90, 6, mint, 2)
  for (let i = 0; i < Math.min(5, r.points); i++) crate(g, target, platform - i * 19 - 10, 21)
  if (v.t >= r.lock) {
    const hit = Math.abs(r.px - r.goal) <= 0.165
    path(
      g,
      [
        [axis(r.x), 62],
        [x, y],
      ],
      ink,
      4,
    )
    g.save()
    g.setLineDash([4, 6])
    path(
      g,
      [
        [x, y],
        [x, top],
      ],
      cream,
      2,
    )
    g.restore()
    oval(g, x, top, 19, 6, hit ? mint : hot)
    crate(g, x, y, 33)
  }
  ranks(g, v, me)
  ribbon(
    g,
    v.t < r.lock
      ? 'Caisse suivante…'
      : v.horizontal
        ? '↔ Centre la caisse'
        : r.y >= 0.7
          ? 'Lâche la caisse !'
          : '↓ Descends la caisse',
    279,
    gold,
  )
}

const fieldX = (p) => 24 + 282 * p.x,
  fieldY = (p) => 61 + 183 * p.y
const bushes = [
  [0.2, 0.2],
  [0.8, 0.2],
  [0.2, 0.8],
  [0.8, 0.8],
]
function field(code, g, v, ps, me, t) {
  const shark = code === 'B01',
    lava = code === 'B03',
    ufo = code === 'B04',
    b = v.pos[v.boss],
    boss = me === v.boss,
    e = v.effect
  backdrop(
    g,
    t,
    shark ? '#2582bc' : lava ? '#9e2541' : '#392c6b',
    shark ? '#087b8d' : lava ? '#f77f37' : '#133058',
  )
  box(g, 5, 41, 320, 221, shark ? '#25bfc2' : lava ? '#502f3d' : '#216f57', 22)
  for (let i = 0; i < 39; i++)
    oval(
      g,
      21 + ((i * 97) % 284),
      53 + ((i * 157) % 195) + 2 * Math.sin(i + t * 3),
      2 + (i % 9),
      1.8,
      '#ffffff24',
    )
  const bx = fieldX(b),
    by = fieldY(b)
  let alert = boss
    ? v.lock > v.t
      ? 'Recharge • ' + (v.lock - v.t).toFixed(1) + ' s'
      : 'Prêt !'
    : ''
  if (shark) {
    for (const [id, q] of Object.entries(v.buoys))
      if (boss || me === id)
        ring(g, fieldX(q), fieldY(q), ps.find((p) => p.id === id).color, me === id ? 0.68 : 0.46, t)
    if (e) {
      const end = fieldX(e.end),
        dir = end > bx ? 1 : -1
      path(
        g,
        [
          [bx, by],
          [end, by],
        ],
        e.at > v.t ? '#fe3b48b0' : '#ffeeca95',
        48,
      )
      for (let j = 1; j < 4; j++) {
        const x = bx + ((end - bx) * j) / 4
        path(
          g,
          [
            [x - dir * 5, by - 7],
            [x + dir * 2, by],
            [x - dir * 5, by + 7],
          ],
          cream,
          3,
        )
      }
      alert =
        (dir > 0 ? 'Charge vers la droite ▶' : '◀ Charge vers la gauche') +
        (e.at > v.t ? ' • ' + (e.at - v.t).toFixed(1) + ' s' : '')
    } else if (!boss) alert = 'Rejoins ta bouée'
  }
  if (lava) {
    scale(g, fieldX({ x: 0.1 }), fieldY({ y: 0.5 }), 0.4, () => temple(g, 0, 0))
    for (const y of [0.16, 0.5, 0.84])
      scale(g, fieldX({ x: 0.86 }), fieldY({ y }), 0.5, () => crystal(g, 0, 0, t))
    if (e) {
      const warn = v.t < e.at
      for (const q of e.cells) {
        const x = fieldX(q),
          y = fieldY(q)
        oval(g, x, y, 34, 34, warn ? '#ffca3e77' : '#fa4430')
        oval(g, x, y, 30, 30, warn ? '#f7345480' : '#ff9923')
        icon(g, warn ? '⚠️' : '🔥', x, y, 24)
      }
      alert = warn ? 'Lave dans ' + (e.at - v.t).toFixed(1) + ' s' : 'Coulée active !'
    } else if (!boss) alert = v.pos[me].home ? 'Retourne au temple' : 'Récupère un diamant'
  }
  if (ufo) {
    for (const [x, y] of bushes)
      scale(g, fieldX({ x }), fieldY({ y }), 0.47, () => clearing(g, 0, 0, t))
    const radius = (0.14 + 0.004 * ps.length) * 282
    if (v.beam || boss) {
      oval(
        g,
        bx,
        by,
        radius,
        radius,
        v.beam ? (v.beam > v.t ? '#ffca6f99' : '#90ff9b82') : '#b6fdea46',
      )
      if (v.beam) alert = v.beam > v.t ? 'Rayon imminent !' : 'Aspiration en cours'
    }
    if (boss) alert = (alert || 'Pilotage') + ' • ' + Math.round(v.energy * 100) + ' %'
    else if (v.pos[me].cage) alert = 'En cage • ' + Math.ceil(v.pos[me].cage - v.t) + ' s'
    else if (v.pos[me].hide)
      alert = 'Caché • ' + Math.max(0, 1.3 - v.pos[me].hide).toFixed(1) + ' s'
    else if (!alert) alert = 'Touche une cage proche pour aider'
  }
  const crew = ps.filter((p) => p.id !== v.boss && v.pos[p.id])
  crew.sort((a, b) => Number(a.id === me) - Number(b.id === me))
  for (const pl of crew) {
    const q = v.pos[pl.id],
      x = fieldX(q),
      y = fieldY(q)
    if (q.inv > v.t) oval(g, x, y, 16, 16, '#c1fff499')
    chip(g, ps, pl.id, x, y, pl.id === me ? 26 : 21, me)
    if (q.home) icon(g, '💎', x + 9, y - 11, 17)
    if (q.cage) {
      for (let k = -2; k <= 2; k++) box(g, x + k * 7 - 1, y - 16, 2, 32, ink, 1)
      icon(g, '🔒', x, y - 14, 16)
    } else if (q.hide) icon(g, '🌿', x + 11, y + 8, 15)
    if (v.signs[pl.id]) icon(g, v.signs[pl.id][0], x + 8, y - 15, 16)
  }
  if (shark)
    scale(g, bx, by, 0.45, () => fin(g, 0, 0, e ? (e.end.x ? 1 : -1) : b.x > 0.5 ? -1 : 1, t))
  if (ufo) scale(g, bx, by - 13, 0.47, () => flyingSaucer(g, 0, 0, t))
  bar(
    g,
    (shark ? 'Traversées' : lava ? 'Reliques' : 'Captures') + '  ' + v.total + ' / ' + v.goal,
    v.total / v.goal,
    ufo ? hot : mint,
  )
  ribbon(g, alert, 280, e || v.beam ? gold : cream)
}
function kraken(g, v, ps, me, t) {
  backdrop(g, t, '#382b6c', '#10869a')
  const remain = Math.max(0, v.impact - v.t)
  if (!g.canvas?.drawModel?.(g, 'teamKraken', 165, 65 + 3 * Math.sin(t * 3), 146)) {
    oval(g, 165, 75, 70, 46, '#af59ec')
    for (const side of [-1, 1]) {
      const x = 165 + side * 22
      oval(g, x, 59, 15, 13, gold)
      oval(g, x, 59, 5, 9, ink)
      path(
        g,
        [
          [x - side * 13, 56],
          [x + side * 12, 48],
        ],
        ink,
        4,
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 59 + (i % 3) * 106,
      y = 119 + 92 * Math.floor(i / 3)
    const danger = v.zones.includes(i),
      hit = v.slam.includes(i) && v.t - v.last < 0.5,
      here = v.pos[me] === i
    box(g, x - 50, y - 43, 100, 86, here ? gold : ink, 12)
    box(g, x - 46, y - 39, 92, 78, danger || hit ? '#c72945' : '#925334', 9)
    for (let j = 0; j < 3; j++)
      box(g, x - 45, y - 37 + j * 25, 90, 23, danger || hit ? '#e34b50' : '#b86c3c', 5)
    const list = ps.filter((p) => v.pos[p.id] === i)
    list.forEach((p, j) =>
      chip(
        g,
        ps,
        p.id,
        x + ((j % 3) - (Math.min(3, list.length) - 1) / 2) * 24,
        y + Math.floor(j / 3) * 22 + (list.length > 3 ? -7 : 8),
        list.length > 6 ? 16 : 22,
        me,
      ),
    )
    txt(g, i + 1, x - 32, y - 25, 17, cream, 20, true)
    if (danger) icon(g, '⚠️', x + 26, y - 24, 22 + 3 * Math.sin(t * 11))
    if (hit) icon(g, '💥', x, y, 52)
  }
  bar(g, 'Kraken • ' + v.hits + ' / ' + v.goal + ' touches', v.hits / v.goal, hot)
  const danger = v.zones.includes(v.pos[me])
  ribbon(
    g,
    (danger
      ? 'Fuis !'
      : me === v.boss
        ? v.zones.length === 2
          ? 'Recharge'
          : 'Vise ' + (2 - v.zones.length) + ' case(s)'
        : 'Zone ' + (v.pos[me] + 1)) +
      ' • Choc dans ' +
      remain.toFixed(1) +
      ' s',
    279,
    danger ? '#ff9785' : gold,
  )
}
function hull(g, v, ps, me, t) {
  backdrop(g, t, '#985d37', '#623432')
  for (let i = 0; i < 11; i++) box(g, i * 30, 0, 27, 300, '#e58e464a', 3)
  for (let i = 0; i < 33; i++)
    box(g, i * 10, 280 - v.water * 2 + 6 * Math.sin(i * 0.68 + t * 3), 10, 300, '#00c8ff9a', 0)
  for (let i = 0; i < 6; i++) {
    const x = 59 + 106 * (i % 3),
      y = 94 + 86 * Math.floor(i / 3),
      leak = v.leaks.includes(i)
    if (!g.canvas?.drawModel?.(g, leak ? 'teamLeak' : 'teamSeal', x, y, 101)) {
      oval(g, x, y, 39, 38, '#522936')
      oval(g, x, y - 2, 35, 34, '#e2a454')
      oval(g, x, y, 29, 28, leak ? '#088ac0' : '#74412c')
    }
    if (leak)
      for (let j = 0; j < 10; j++) {
        const f = (t * 1.5 + j / 10) % 1
        oval(g, x + Math.sin(j) * f * 27, y - 34 * f + 86 * f * f, 5 + 2 * f, 7, '#69ebfe')
      }
    txt(g, i + 1, x, y, 24, leak ? gold : cream, 42, true)
    if (!leak && v.last?.n === i && v.t - v.last.t < 1)
      chip(g, ps, v.last.id, x + 20, y + 17, 27, me)
  }
  lineup(g, ps, v, 265, me)
  bar(
    g,
    'Eau à bord • ' + Math.floor(v.water) + ' %',
    v.water / 100,
    v.water > 70 ? hot : '#0c91ce',
  )
}
function bridge(g, v, ps, me, t) {
  backdrop(g, t, '#66ba6a', '#057973')
  for (let i = 0; i < 7; i++) icon(g, '🌴', i * 65, 86 + 8 * Math.cos(i), 67)
  for (let i = 0; i < 8; i++) icon(g, '🌊', i * 48, 257 + 6 * Math.sin(i + t), 72)
  g.save()
  g.translate(165, 203)
  g.rotate(clamp(v.balance * 0.1, -0.24, 0.24))
  for (const side of [-1, 1])
    path(
      g,
      [
        [side * 149, 11],
        [side * 169, -180],
      ],
      '#673d2c',
      6,
    )
  box(g, -156, 4, 312, 22, ink, 6)
  for (let i = 0; i < 15; i++)
    if (!g.canvas?.drawModel?.(g, 'teamPlank', -146 + i * 21, 11, 31))
      box(g, -155 + i * 21, -1, 18, 21, '#d28a42', 3)
  for (let j = -1; j <= 1; j++) {
    const list = ps.filter((p) => v.pos[p.id] === j)
    box(g, j * 100 - 46, 0, 92, 5, v.pos[me] === j ? gold : mint, 2)
    list.forEach((p, i) =>
      chip(
        g,
        ps,
        p.id,
        j * 100 + 28 * ((i % 3) - (Math.min(list.length, 3) - 1) / 2),
        -16 - 30 * Math.floor(i / 3),
        24,
        me,
      ),
    )
  }
  g.restore()
  const arrow = (n) => (n < 0 ? '◀ ' : n > 0 ? '▶ ' : '• ') + Math.abs(n)
  bar(g, 'Traversée • ' + Math.floor(v.progress * 100) + ' %', v.progress)
  ribbon(
    g,
    'Vent ' + arrow(v.wind) + '   •   Dans ' + Math.ceil(v.at - v.t) + ' s   ' + arrow(v.next),
    68,
    gold,
  )
  ribbon(
    g,
    v.balance ? 'Inclinaison ' + arrow(v.balance) : 'Équilibre !',
    279,
    v.balance ? cream : mint,
  )
}
function rocket(g, v, ps, me, t) {
  backdrop(g, t, '#111b48', '#764dac')
  const f = clamp(v.progress / v.goal)
  for (let i = 0; i < 45; i++) oval(g, (i * 67) % 330, (i * 43 + t * 26) % 300, 1.2, 1.2, cream)
  oval(g, 165, 337, 310, 218, '#366ab8')
  scale(g, 165, 120 - 22 * f, 0.55, () => craft(g, 0, 0, t))
  bar(g, f >= 1 ? 'Décollage réussi !' : 'Poussée  ' + v.progress + ' / ' + v.goal, f)
  box(g, 14, 184, 302, 49, ink, 18)
  txt(g, 'Annonce à ' + v.target, 144, 208, 17, cream, 226)
  icon(g, v.symbol, 280, 208, 30)
  lineup(g, ps, v, 270, me)
}
function deal(g, v, ps, me, t) {
  backdrop(g, t, '#473070', '#181b45')
  const partner = v.pairs.find((pair) => pair.includes(me)).find((id) => id !== me)
  const end = (0.42 + v.round * 0.5) * v.duration
  const flip = v.reveal ? clamp((t - end) / 0.54) : 0
  ribbon(
    g,
    'Pacte ' +
      (v.round + 1) +
      ' / 2  •  ' +
      (v.reveal ? 'Révélation' : Math.max(0, Math.ceil(end - v.t)) + ' s de discussion'),
    24,
    gold,
  )
  ;[me, partner].forEach((id, i) => {
    const x = 88 + i * 154
    chip(g, ps, id, x, 79, 44, me)
    txt(g, name(ps, id), x, 118, 17, cream, 137, true)
    g.save()
    g.translate(x, 173)
    g.scale(Math.max(0.04, Math.abs(Math.cos(flip * Math.PI))), 1)
    const shown = flip > 0.5
    box(g, -65, -39, 130, 82, shown ? gold : '#655392', 14)
    box(g, -61, -35, 122, 74, ink, 11)
    if (shown) {
      const [steal, gain] = v.reveal[id]
      txt(g, steal ? 'Vol' : 'Partage', 0, -14, 16)
      txt(g, '+' + gain + ' pièces', 0, 14, 19, gold)
    } else icon(g, '🔒', 0, 0, 31)
    g.restore()
  })
  txt(g, 'Partage mutuel +2   •   Vol isolé +4', 165, 235, 15)
  txt(g, 'Deux vols = 0', 165, 254, 15)
  txt(g, 'Ton butin • ' + v.winnings + ' pièces', 165, 280, 19, gold)
}
function pirate(g, v, ps, me, t) {
  backdrop(g, t, '#492754', '#140f28')
  if (v.stage === 'end') {
    const pirate = name(ps, v.pirate)
    ribbon(g, v.win ? 'Le pirate s’échappe !' : 'Le pirate est démasqué !', 27, gold)
    chip(g, ps, v.pirate, 165, 105, 76, me)
    txt(g, 'Pirate • ' + pirate, 165, 165, 22)
    txt(g, 'Lieu • ' + v.place, 165, 197, 21, mint)
    if (v.guess) txt(g, 'Réponse • ' + v.guess, 165, 232, 17)
    ribbon(g, 'Ton gain • +' + ((me === v.pirate) === v.win ? 5 : 2) + ' pièces', 273, gold)
    return
  }
  const talk = v.stage === 'talk',
    guess = v.stage === 'guess'
  const title = talk
    ? v.reading
      ? 'Découvre ta carte'
      : me === v.speaker
        ? 'À toi de parler !'
        : name(ps, v.speaker) + ' parle'
    : guess
      ? 'Le pirate devine le lieu'
      : v.stage === 'duel'
        ? 'Égalité • revotez'
        : 'Vote secret'
  ribbon(g, title, 25, gold)
  oval(g, 165, 155, 144, 91, '#915335')
  oval(g, 165, 151, 138, 82, '#50343d')
  ps.forEach((p, i) => {
    const a = (i / ps.length) * 2 * Math.PI
    const x = 165 + 125 * Math.cos(a),
      y = 147 + 78 * Math.sin(a)
    if (talk && p.id === v.speaker) oval(g, x, y, 24 + 2 * Math.sin(t * 6), 24, gold)
    chip(g, ps, p.id, x, y, 30, me)
    txt(g, p.name, x, y + 23, 12, cream, 70, true)
  })
  icon(g, talk ? '🎙️' : '🏴‍☠️', 165, 132, 42)
  txt(
    g,
    talk ? 'Un mot chacun' : guess ? 'Dernière chance' : v.count + ' / ' + ps.length + ' votes',
    165,
    169,
    15,
    gold,
    133,
    true,
  )
  const end = { talk: 0.46, vote: 0.66, duel: 0.8, guess: 0.94 }[v.stage]
  const remaining = talk
    ? v.reading
      ? 0.05
      : 0.05 + ((ps.findIndex((p) => p.id === v.speaker) + 1) / ps.length) * (end - 0.05)
    : end
  ribbon(
    g,
    (talk ? (v.reading ? 'Premier indice' : 'Prochain indice') : 'Temps restant') +
      ' • ' +
      Math.max(0, Math.ceil(remaining * v.duration - v.t)) +
      ' s',
    278,
  )
}
const views = {
  E01: river,
  E02: (...args) => station(...args, false),
  E03: (...args) => station(...args, true),
  E04: flight,
  E05: crane,
  B01: (...args) => field('B01', ...args),
  B02: kraken,
  B03: (...args) => field('B03', ...args),
  B04: (...args) => field('B04', ...args),
  C01: hull,
  C02: bridge,
  C03: rocket,
  F01: deal,
  F02: pirate,
}

function render(code, canvas, v, ps, me, t) {
  if (canvas.width !== 660 || canvas.height !== 600) {
    canvas.width = 660
    canvas.height = 600
  }
  const g = canvas.getContext('2d')
  g.save()
  g.setTransform(2, 0, 0, 2, 0, 0)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const data = code[0] === 'B' && code !== 'B02' ? smooth(history, canvas, v, t) : v
  views[code](g, data, ps, me, t)
  g.restore()
}
function hit(code, v, id, x, y) {
  if (code === 'E01') return { k: 'row' }
  if (code === 'E02' || code === 'E03') {
    if (v.wait || v.send) return null
    const bomb = code === 'E03'
    for (let i = 0; i < 6; i++) {
      const cy = (bomb ? 135 : 176) + (bomb ? 70 : 53) * Math.floor(i / 3)
      if (Math.abs(y - cy) <= (bomb ? 33 : 26) && Math.abs(x - (77 + 88 * (i % 3))) <= 43)
        return { k: 'put', n: i }
    }
  }
  if ((code === 'E04' && v.active) || code === 'E05')
    return { k: 'drag', x: clamp((x - 30) / 270), y: clamp((y - 76) / 160) }
  if (code === 'B02' || code === 'C01') {
    const k = code === 'B02' ? 'zone' : 'patch',
      top = code === 'B02' ? 73 : 52,
      h = code === 'B02' ? 92 : 86
    if (y >= top && y < top + 2 * h)
      return { k, n: Math.floor((y - top) / h) * 3 + clamp(Math.floor((x - 6) / 106), 0, 2) }
    return null
  }
  if (code[0] === 'B')
    return {
      k: 'drag',
      x: clamp((x - 24) / 282),
      y: clamp((y - 61) / 183),
      beam: code === 'B04' && id === v.boss,
    }
  if (code === 'C02') return { k: 'step', n: clamp(Math.floor(x / 110), 0, 2) }
  return null
}
function bind(canvas, code, v, me, send) {
  if (!canvas || code[0] === 'F' || code === 'C03') return
  canvas.crew = { v, me, send }
  if (canvas.boundCode === code) return
  canvas.boundCode = code
  canvas.style.touchAction = 'none'
  let tracking = null,
    last = 0
  let geometry
  function command(e) {
    if (e.type === 'pointerdown') geometry = canvas.getBoundingClientRect()
    const r = geometry
    const unit = Math.min(r.width / 330, r.height / 300)
    const x = (e.clientX - r.left - r.width / 2) / unit + 165,
      y = (e.clientY - r.top - r.height / 2) / unit + 150
    return hit(code, canvas.crew.v, canvas.crew.me, x, y)
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return
    const action = command(e)
    if (!action) return
    e.preventDefault()
    if (action.k === 'drag') {
      tracking = action
      canvas.setPointerCapture(e.pointerId)
    }
    last = performance.now()
    canvas.crew.send(action)
  }
  canvas.onpointermove = (e) => {
    if (!tracking || !e.isPrimary || performance.now() - last < 48) return
    last = performance.now()
    const action = command(e)
    if (action) canvas.crew.send(action)
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (!tracking || !e.isPrimary) return
        if (tracking.beam) canvas.crew.send({ k: 'up' })
        else if (e.type === 'pointerup') {
          const action = command(e)
          if (action) canvas.crew.send(action)
        }
        tracking = null
      }
}
export function portrait(game) {
  const code = game.code
  return {
    ...game,
    render(canvas, v, ps, me, t) {
      if (me && canvas.dataset?.mobile === '1')
        return render(code, canvas, v, ps, me, Number.isFinite(t) ? t : v.t)
      if (canvas.width === 660 && canvas.height === 600) {
        canvas.width = 960
        canvas.height = 540
      }
      game.render(canvas, v, ps, me, t)
    },
    controls(el, v, ps, me, send) {
      game.controls(el, v, ps, me, send)
      const root = el.closest('main') || el.ownerDocument
      bind(root.querySelector('canvas[data-mobile="1"]'), code, v, me, send)
    },
  }
}
