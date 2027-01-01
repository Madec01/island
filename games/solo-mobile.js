// Portrait camera. Coordinates stay in the same simulation as the public scene.
import { avatar } from './common.js'
import {
  min,
  max,
  sin,
  cos,
  tau,
  clamp,
  mix,
  ink,
  cream,
  rect,
  oval,
  text,
  icon,
  line,
  sky,
  tag,
  volcano,
  helicopter,
  coconut,
  basket,
  glyphs,
  dyes,
  bamboo,
  prop,
} from './solo-draw.js'

export function directInput(code, el, send, v) {
  const canvas = (el.closest('main') || el.ownerDocument).querySelector('canvas[data-mobile="1"]')
  if (!canvas) return
  el._soloCanvas = canvas
  canvas._soloSend = send
  canvas._soloRound = v.r
  if (canvas._soloCode === code) return
  canvas._soloCode = code
  canvas.style.touchAction = 'none'
  let start = null,
    last = -1e3
  let geometry
  function position(e) {
    if (e.type === 'pointerdown') geometry = canvas.getBoundingClientRect()
    const r = geometry
    // The canvas is letterboxed in a taller or wider slot (CSS object-fit: contain).
    const scale = min(r.width / 660, r.height / 600)
    if (!scale) return start || { x: 0.5, y: 0.5 }
    return {
      x: clamp(0.5 + (e.clientX - r.left - r.width / 2) / (660 * scale)),
      y: clamp(0.5 + (e.clientY - r.top - r.height / 2) / (600 * scale)),
    }
  }
  function handle(e, type) {
    if (!start || start.id !== e.pointerId) return
    const a = position(e),
      emit = canvas._soloSend
    if (code === 'I04') {
      const x = clamp(0.5 + start.x - a.x),
        y = clamp(0.5 + ((start.y - a.y) * 600) / 660)
      if (type === 'up') {
        canvas.previewShot = null
        if (start.round === canvas._soloRound) emit({ x, y })
      } else canvas.previewShot = [2 * x - 1, 2 * y - 1]
    } else if (['I09', 'I10', 'I01', 'HELI'].includes(code)) {
      if (type === 'move' && e.timeStamp - last < 38) return
      last = e.timeStamp
      if (code === 'I09')
        emit({ x: clamp((a.x * 660 - 32) / 596), y: clamp((a.y * 600 - 110) / 455) })
      else if (code === 'I10')
        emit({ x: clamp((a.x * 660 - 30) / 600), y: clamp((a.y * 600 - 88) / 265) })
      else if (code === 'I01') emit({ x: clamp((a.x * 660 - 71) / 410) })
      else emit({ x: clamp((a.x * 660 - 56) / 548) })
    } else if (code === 'I08') {
      if (type === 'down') emit({ k: 0 })
      if (type === 'up') emit({ k: 1 })
    } else if (type === 'down') {
      if (code === 'I05') emit({ k: min(3, Math.floor(a.x * 4)) })
      else if (code === 'I02') emit({ k: a.x < 0.5 ? 0 : 1 })
      else emit({ k: 0 })
    }
  }
  canvas.onpointerdown = (e) => {
    if (start) return
    canvas.setPointerCapture(e.pointerId)
    start = { id: e.pointerId, ...position(e), round: canvas._soloRound }
    handle(e, 'down')
  }
  canvas.onpointermove = (e) => handle(e, 'move')
  canvas.onpointerup = (e) => {
    handle(e, 'up')
    if (start?.id === e.pointerId) start = null
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (start?.id !== e.pointerId) return
    if (code === 'I08') canvas._soloSend({ k: 1 })
    canvas.previewShot = null
    start = null
  }
}
export function renderMobile(code, canvas, v, ps, id, t) {
  if (canvas.width !== 660) canvas.width = 660
  if (canvas.height !== 600) canvas.height = 600
  const g = canvas.getContext('2d'),
    me = ps.find((p) => p.id === id)
  g.save()
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = ink
  g.fillRect(0, 0, 660, 600)
  cameras[code](g, v, ps, me, t, v.p[id])
  g.restore()
}
function ocean(g, t, ...args) {
  g.save()
  g.scale(0.7, 600 / 540)
  sky(g, t, ...args)
  g.restore()
}
function points(g, v, me) {
  rect(g, 486, 12, 162, 56, ink, 28)
  avatar(g, me, 515, 40, 42)
  text(g, v.scores[me.id] + ' pts', 589, 41, 29, cream, false, 102)
}
function rankings(g, v, ps, me, score) {
  const sorted = [...ps].sort((a, b) => v.scores[b.id] - v.scores[a.id])
  const dy = 69
  rect(g, 539, 10, 113, 580, '#0b2d40d6', 24)
  sorted.forEach((pl, i) => {
    const y = 54 + i * dy
    if (pl === me) rect(g, 544, y - 30, 103, 60, '#ffd768', 20)
    avatar(g, pl, 569, y, 40)
    text(g, score(pl), 620, y, 28, pl === me ? ink : 'white', false, 53)
  })
}
function I01(g, v, ps, me, t, p) {
  ocean(g, t, '#37bbda', '#fff3ac', '#18a2a8', 302)
  oval(g, 259, 575, 551, 125, '#ffdd97')
  for (let i = 0; i < 9; i++) {
    oval(g, i * 77, 6, 70, 50 + 7 * sin(t + i), i % 2 ? '#087345' : '#20954a')
    oval(g, i * 77, -6, 61, 43, '#3ca447')
  }
  const X = (x) => 71 + x * 410
  oval(g, X(p.x), 590, 69, 10, '#ae703466')
  avatar(g, me, X(p.x), 542, 91)
  basket(g, X(p.x), 480, 124)
  if (v.t - p.at < 0.44) text(g, p.last, X(p.x), 399, 50, '#ffdc62')
  for (const d of v.items) {
    const q = clamp((d.at - clamp(t, v.t, v.t + 0.13)) / d.life)
    coconut(g, X(d.x), mix(480, 31, q), 79, d.type, t)
  }
  rankings(g, v, ps, me, (pl) => v.scores[pl.id])
}
function I02(g, v, ps, me, t, p) {
  rect(g, 0, 0, 660, 600, '#22bcbf', 0)
  for (let i = 0; i < 16; i++) {
    const y = ((i * 44 + p.x * 20) % 712) - 56
    oval(g, 61 + 8 * sin(i), y, 37, 47, '#c2fff5')
    oval(g, 596 + 8 * cos(i), y, 37, 47, '#c2fff5')
  }
  rect(g, 86, 0, 488, 600, '#f0bd74', 0)
  rect(g, 106, 0, 448, 600, '#ffde99', 0)
  const travel = p.x * 24
  for (let i = 0; i < 8; i++) {
    const y = ((i * 94 + travel) % 752) - 70
    line(g, 115, y, 195, y, 5, '#cc8446')
    line(g, 465, y, 545, y, 5, '#cc8446')
    for (const j of [-1, 1]) oval(g, 330 + 19 * j, y + 15 * j, 10, 18, '#e4b169')
  }
  const rivals = ps.filter((pl) => pl !== me)
  rivals.forEach((pl, i) => {
    const dx = v.p[pl.id].x - p.x
    const x = [119, 189, 259, 401, 471, 541, 611][i]
    const y = clamp(332 - dx * 24, 145, 523)
    line(g, x, 596, x, y, 6, pl.color)
    avatar(g, pl, x, y, 50)
    text(g, dx > 0 ? '+' + dx : dx, x, y - 44, 27, 'white', true, 64)
  })
  const bounce = 9 * sin(20 * t) * clamp(1 - (v.t - p.last) * 3)
  icon(g, '🦀', 330, 366 + bounce, 112)
  avatar(g, me, 330, 289 + bounce, 82)
  tag(g, 155, 40, 'Sprint ' + (v.round + 1) + ' / 3', 261, 32)
  points(g, v, me)
}
function I03(g, v, ps, me, t, p) {
  ocean(g, t, '#52bde3', '#fff4c8', '#037da0', 242)
  const hit = v.r >= 0 && p.hit === v.r,
    miss = v.r >= 0 && p.miss === v.r
  const y = v.bite ? 395 : 222 + 11 * sin(t * 5) + 32 * max(0, sin(t * 7)) ** 6
  line(g, 100, 0, 330, y - 68, 5, ink)
  rect(g, 304, y - 92, 52, 190, '#fffdf1', 26)
  rect(g, 304, y - 92, 52, 88, '#ef5136', 26)
  rect(g, 0, 268, 660, 332, '#087fa8b5', 0)
  for (let i = 0; i < 4; i++) {
    const f = (t * 0.7 + i * 0.25) % 1
    g.strokeStyle = 'rgba(204,250,255,' + (1 - f) + ')'
    g.lineWidth = 5
    g.beginPath()
    g.ellipse(330, 275, 41 + 236 * f, 9 + 54 * f, 0, 0, tau)
    g.stroke()
  }
  icon(
    g,
    hit ? '🐟' : '🐠',
    hit ? 330 : 330 + 192 * sin(t * 2),
    hit ? 173 : 436 + 24 * cos(t * 3),
    hit ? 134 : 98,
  )
  tag(g, 192, 40, 'Lancer ' + (v.r + 1) + '/9  •  ' + v.kg + ' kg', 350, 30)
  points(g, v, me)
  if (hit) tag(g, 330, 524, '+' + v.kg + ' kg   •   ' + p.reaction + ' ms', 420, 36)
  else if (miss || v.done) tag(g, 330, 524, 'Décroché !', 291, 34)
  else if (v.bite) text(g, 'FERRE !', 330, 162, 72, '#ffdb60')
}
function I04(g, v, ps, me, t) {
  ocean(g, t, '#98d8e7', '#bee5fe', '#075b88', 10)
  const R = v.size * 241
  oval(g, 330, 340, R + 6, R + 6, '#408bbc')
  oval(g, 330, 331, R + 5, R + 5, '#e5fffd')
  oval(g, 330, 331, R - 5, R - 5, '#b5e9ff')
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * tau
    line(
      g,
      330 + R * cos(a),
      331 + R * sin(a),
      330 + R * 0.87 * cos(a + 0.1),
      331 + R * 0.87 * sin(a + 0.1),
      5,
      'white',
    )
  }
  tag(
    g,
    218,
    40,
    'Tir ' + (v.r + 1) + '/6  •  ' + (v.launched ? 'Glisse !' : v.left.toFixed(1) + ' s'),
    390,
    32,
  )
  points(g, v, me)
  for (const pl of ps) {
    const p = v.p[pl.id],
      x = 330 + p.x * 241,
      y = 331 + p.y * 241
    if (p.out) icon(g, '💦', x, y, 59)
    else {
      if (pl === me) oval(g, x, y, 41, 41, '#fbb632')
      prop(g, 'Ice', x, y, 94)
      avatar(g, pl, x, y, 62)
    }
  }
  const shot = g.canvas.previewShot || v.shot,
    p = v.p[me.id]
  if (!v.launched && shot && Math.hypot(...shot) > 0.05) {
    const a = Math.atan2(shot[1], shot[0]),
      l = 46 + min(1, Math.hypot(...shot)) * 133
    const x = 330 + p.x * 241,
      y = 331 + p.y * 241
    const X = clamp(x + l * cos(a), 16, 644),
      Y = clamp(y + l * sin(a), 78, 580)
    const dir = Math.atan2(Y - y, X - x)
    line(g, x + 28 * cos(dir), y + 28 * sin(dir), X, Y, 11, '#f44b29')
    for (const d of [-1, 1])
      line(g, X, Y, X - 26 * cos(dir + d * 0.6), Y - 26 * sin(dir + d * 0.6), 11, '#f44b29')
  }
}
function I05(g, v, ps, me, t, p) {
  ocean(g, t, '#282846', '#b37370', '#286652', 319)
  tag(
    g,
    224,
    40,
    v.show
      ? 'Observe  ' + (v.frame + 1) + ' / ' + v.n
      : p.i === v.n
        ? 'Série terminée !'
        : 'À toi  ' + (p.i || 0) + ' / ' + v.n,
    417,
    34,
  )
  points(g, v, me)
  for (let i = 0; i < 4; i++) {
    const x = (i + 0.5) * 165,
      lit = v.lit === i || (!v.show && p.key === i && v.t - p.last < 0.32)
    const y = 238 + 8 * sin(t + i) - (lit ? 37 : 0)
    rect(g, x - 67, y, 134, 495 - y, '#193c48', 16)
    if (!prop(g, 'Tiki', x, y + 61, 251, 365)) {
      rect(g, x - 74, y - 42, 148, 249, lit ? dyes[i] : '#50797f', 24)
      rect(g, x - 69, y - 75, 138, 51, '#86a29c', 12)
      for (const d of [-1, 1]) oval(g, x + 31 * d, y + 16, 12, 13, lit ? 'white' : ink)
    }
    if (lit) oval(g, x, y + 115, 61, 61, dyes[i])
    text(g, glyphs[i], x, y + 115, lit ? 94 : 83, lit ? 'white' : dyes[i])
    if (!v.show) line(g, x - 50, 483, x + 50, 483, 9, dyes[i])
  }
  text(
    g,
    v.show
      ? 'Mémorise les signes'
      : p.i === v.n
        ? p.right + ' / ' + v.n + ' signes justes'
        : 'Touche les statues',
    330,
    550,
    35,
  )
}
function I06(g, v, ps, me, t, p) {
  ocean(g, t, '#3fa5d8', '#ffefb8', '#13799e', 303)
  const now = clamp(t, v.t, v.t + 0.13),
    danger = v.waves[0] - now
  rect(g, 132, 333, 174, 249, '#ffe542ac', 21)
  for (const at of v.waves) {
    const x = 132 + (at - now) * 272
    if (x > 695) {
      text(g, '◀', 630, 308, 44, '#fef287')
      continue
    }
    for (let i = 0; i < 4; i++) {
      oval(g, x + i * 52, 448 + i * 24, 83, 119 - i * 13, '#6ee7e8')
      oval(g, x + i * 52, 460 + i * 24, 79, 110 - i * 13, '#008cac')
      oval(g, x + i * 52, 335 + i * 29, 42, 13, 'white')
    }
  }
  const y = 422 - 227 * sin(Math.PI * clamp((now - p.jump) / 0.74))
  if (now - p.splash < 0.52) icon(g, '💦', 130, y, 109)
  else {
    if (!prop(g, 'Board', 130, y + 48, 190)) oval(g, 130, y + 48, 77, 16, '#f5973c')
    avatar(g, me, 130, y, 91)
  }
  if (danger < 0.65) text(g, 'SAUTE !', 293, 129, 54, '#ffef8a')
  else if (v.waves.length)
    tag(g, 196, 43, v.waves[1] - v.waves[0] < 1.1 ? 'Double vague !' : 'Vague en vue', 337, 32)
  points(g, v, me)
}
function I07(g, v, ps, me, t, p) {
  ocean(g, t, '#36a5d6', '#ebfabc', '#358f62', 377)
  const offset = max(0, p.level - 8)
  for (let i = 0; i < 8; i++) icon(g, '🌿', 64 * i, 563 + offset * 33 + 10 * sin(t + i), 124)
  const width = 490,
    X = (f) => 26 + f * width
  function block(center, y, size, moving) {
    const w = size * width,
      x = X(center)
    if (prop(g, moving ? 'GoldBamboo' : 'Bamboo', x, y + 16.5, w * 1.231, 147)) return
    rect(g, x - w / 2, y, w, 33, moving ? '#b3591e' : '#245e3b', 4)
    rect(g, x - w / 2, y, w, 24, moving ? '#ffe17d' : '#a1d942', 5)
    for (const d of [-1, 1])
      line(g, x + d * w * 0.31, y + 3, x + d * w * 0.31, y + 25, 5, '#61422877')
  }
  const height = 524 - (p.level - offset) * 33
  p.stack.forEach(([cx, size], i) => block(cx, height + (p.stack.length - 1 - i) * 33, size, false))
  if (p.offcut && v.t - p.offcut.at < 0.6)
    block(p.offcut.x, height + 33 + 780 * (v.t - p.offcut.at) ** 2, p.offcut.size, true)
  for (const d of [-1, 1])
    line(g, X(p.x + (d * p.w) / 2), height - 72, X(p.x + (d * p.w) / 2), height, 4, '#ffffee')
  block(bamboo(p, clamp(t, v.t, v.t + 0.13)), height - 104, p.w, true)
  avatar(g, me, X(p.x), height - 151, 66)
  if (v.t - p.broken < 0.65) text(g, 'Crac !', 271, 267, 48)
  tag(
    g,
    269,
    45,
    'Étage ' + p.level + '   •   Appui ' + Math.round((p.w / 0.65) * 100) + ' %',
    483,
    31,
  )
  rankings(g, v, ps, me, (pl) => Math.floor(v.scores[pl.id]))
}
function I08(g, v, ps, me, t, p) {
  ocean(g, t, '#592749', v.boom ? '#ff6343' : '#ffc368', '#823b41', 376)
  for (let i = 0; i < 15; i++) {
    const f = (t * 0.38 + i / 15) % 1
    oval(
      g,
      330 + 143 * f * sin(i * 7),
      273 - 282 * f,
      18 + 34 * f * v.f,
      24 + 31 * f,
      v.boom ? '#ff9e41' : '#5c3b5799',
    )
  }
  volcano(g, 330 + v.f * 7 * sin(t * 37), 418, 0.82, t, v.boom ? 1 : v.f)
  tag(g, 161, 42, 'Essai ' + (v.r + 1) + ' / 5', 274, 32)
  points(g, v, me)
  for (let i = 0; i <= 36; i++) {
    const a = Math.PI + (i / 36) * Math.PI
    line(
      g,
      330 + 180 * cos(a),
      429 + 180 * sin(a),
      330 + 208 * cos(a),
      429 + 208 * sin(a),
      9,
      i < 15 ? '#5ae382' : i < 24 ? '#ffd561' : '#ff4c33',
    )
  }
  const a = Math.PI * (1 + v.f)
  line(g, 330, 429, 330 + 179 * cos(a), 429 + 179 * sin(a), 13, 'white')
  oval(g, 330, 429, 14, 14, ink)
  tag(
    g,
    330,
    153,
    p.bank != null
      ? '+' + p.bank + ' à l’abri'
      : v.boom
        ? 'BOUM !'
        : p.hold
          ? p.mise + ' à encaisser'
          : 'Maintiens !',
    403,
    38,
  )
  if (v.boom) {
    ps.forEach((pl, i) => {
      const x = ((i + 0.5) * 660) / ps.length
      avatar(g, pl, x, 507, 49)
      text(g, '+' + (v.p[pl.id].bank ?? 0), x, 566, 29)
    })
  } else text(g, 'Pression  ' + Math.floor(v.f * 100) + ' %', 330, 529, 37)
}
function I09(g, v, ps, me, t) {
  ocean(g, t, '#62c1d9', '#fff5ba', '#279ca9', 45)
  oval(g, 330, 338, 484, 325, '#e3b575')
  oval(g, 330, 333, 466, 307, '#ffe0a5')
  const X = 32 + 596 * v.beacon[0],
    Y = 110 + 455 * v.beacon[1]
  oval(g, X, Y, 50 + 5 * sin(t * 4), 57 + 5 * sin(t * 4), '#ffed52')
  if (!prop(g, 'Beacon', X, Y - 39, 132)) {
    line(g, X, Y, X, Y - 75, 34, 'white')
    line(g, X, Y - 21, X, Y - 39, 35, '#ff6351')
    rect(g, X - 27, Y - 87, 54, 31, '#a84825')
    oval(g, X, Y - 74, 14, 9, '#fffacd')
  }
  for (let i = 0; i < 57; i++) {
    const pl = ps[i % ps.length],
      u = sin(i * 27 + 0.39 * t),
      w = sin(i * 12 + 0.58 * t)
    const x = 330 + 288 * u,
      y = 327 + 220 * w
    if (
      Math.hypot(
        480 + 420 * u - (45 + 870 * v.beacon[0]),
        254 + 184 * w - (72 + 380 * v.beacon[1]),
      ) > 62
    )
      avatar(g, pl, x, y, 41)
  }
  for (const pl of ps) {
    const p = v.p[pl.id]
    avatar(g, pl, 32 + 596 * p.x, 110 + 455 * p.y + 4 * sin(t * 12), 41)
  }
  tag(g, 165, 40, 'Phare ' + (v.r + 1) + ' / 10', 286, 31)
  points(g, v, me)
  if (v.p[me.id].got === v.r) tag(g, 330, 518, 'Phare atteint !', 319, 32)
}
function I10(g, v, ps, me, t) {
  ocean(g, t, '#df9acc', '#ffdfa6', '#159ba4', 199)
  oval(g, 330, 404, 532, 135, '#ffde9c')
  icon(g, '🌴', 59, 214, 114)
  icon(g, '🌴', 594, 214, 114)
  const x = 30 + 600 * v.frame[0],
    y = 88 + 265 * v.frame[1],
    w = 600 * 0.43,
    h = 265 * 0.634
  rect(g, x - w / 2, y - h / 2, w, h, '#fff3')
  g.strokeStyle = 'white'
  g.lineWidth = 6
  g.strokeRect(x - w / 2, y - h / 2, w, h)
  prop(g, 'Camera', x + w / 2, y - h / 2, 74)
  for (const i of [-1, 1]) {
    line(g, x + (i * w) / 6, y - h / 2, x + (i * w) / 6, y + h / 2, 2, '#fff9')
    line(g, x - w / 2, y + (i * h) / 6, x + w / 2, y + (i * h) / 6, 2, '#fff9')
  }
  for (const pl of ps) {
    const p = v.p[pl.id],
      px = 30 + p.x * 600,
      py = 88 + p.y * 265
    if (pl === me) oval(g, px, py, 31, 31, '#ffca26')
    avatar(g, pl, px, py, 46)
    if (v.t - p.pose < 1.6) icon(g, '✌️', px + 19, py - 17, 29)
  }
  tag(
    g,
    201,
    34,
    'Photo ' + (v.r + 1) + '/3   •   ' + (v.snap ? 'Clic !' : v.left.toFixed(1) + ' s'),
    367,
    31,
  )
  points(g, v, me)
  if (v.flash) rect(g, 0, 0, 660, 400, '#fff9')
  rect(g, 0, 399, 660, 201, '#163147', 0)
  for (let i = 0; i < 3; i++) {
    const x = 16 + i * 215,
      photo = v.gallery?.[i]
    rect(g, x, 411, 198, 176, photo ? '#fff6da' : '#28465a', 13)
    if (!photo) {
      text(g, i + 1, x + 99, 502, 40, '#6c8b95', false)
      continue
    }
    g.save()
    g.beginPath()
    g.rect(x + 7, 420, 184, 120)
    g.clip()
    rect(g, x + 7, 420, 184, 120, '#6fd8da', 0)
    oval(g, x + 92, 551, 146, 57, '#ffd79a')
    ps.forEach((pl) => {
      const [u, w, , posed] = photo.players[pl.id],
        cx = x + 99 + (184 * (u / 1000 - photo.frame[0])) / 0.43,
        cy = 480 + (120 * (w / 1000 - photo.frame[1])) / 0.634
      avatar(g, pl, cx, cy, 31)
      if (posed) icon(g, '✌️', cx + 9, cy - 13, 17)
    })
    g.restore()
    text(
      g,
      'Photo ' + (i + 1) + ' • ' + photo.players[me.id][2] + '/3',
      x + 99,
      565,
      25,
      ink,
      false,
      173,
    )
  }
}
function HELI(g, v, ps, me, t, p) {
  ocean(g, t, '#9d487b', '#ffb063', '#0b6584', 389)
  const sink = clamp(v.t / v.duration)
  g.save()
  g.beginPath()
  g.rect(0, 0, 660, 432)
  g.clip()
  volcano(g, 537, 430 + 171 * sink ** 3, 0.72, t, 0.64 + 0.36 * sink)
  g.restore()
  const others = ps.filter((pl) => pl !== me),
    last = ps.reduce((a, b) => (v.p[a.id].safe <= v.p[b.id].safe ? a : b))
  const rise = (pl) => clamp((v.t - v.duration + 2 - (pl === last ? 0.6 : 0)) / 1.32)
  function rescued(pl, x, y) {
    if (pl === last && v.duration - v.t < 2) {
      icon(g, '🌿', x - 15, y - 21, 31)
      icon(g, '🦀', x + 15, y - 22, 36)
    }
  }
  others.forEach((pl, i) => {
    const q = v.p[pl.id],
      x = 330 + ((i + 0.5) / others.length - 0.5) * 575 + 48 * (q.x - 0.5)
    const y = mix(204 + 26 * (i % 2) + 34 * clamp(1 - v.t + q.slip), 141, rise(pl))
    line(g, 330, 108, x, y, 4, '#70465a')
    avatar(g, pl, x, y, 48)
    rescued(pl, x, y)
  })
  g.save()
  g.translate(-150, 0)
  helicopter(g, t)
  g.restore()
  const X = (x) => 56 + x * 548,
    z = X(p.x),
    y = mix(416 + 66 * clamp(1 - v.t + p.slip), 187, rise(me))
  line(g, 330, 100, z, y, 11, '#6c4427')
  line(g, 330, 100, z, y, 5, '#ffda85')
  avatar(g, me, z, y, 91)
  rescued(me, z, y)
  for (const d of v.items) {
    const q = clamp((d.at - clamp(t, v.t, v.t + 0.13)) / d.life)
    const yy = mix(y, 114, q)
    oval(g, X(d.x), yy, 42, 42, '#b8453c')
    icon(g, ['🪵', '🪨', '🔥'][d.type], X(d.x), yy, 70)
  }
  if (v.t - p.at < 0.46) text(g, 'Aïe !', z, y - 65, 42)
  rect(g, 19, 531, 622, 57, ink, 25)
  rect(g, 37, 547, 375, 23, '#45728c')
  rect(g, 37, 547, 375 * min(1, p.safe / 24), 23, '#6affaa')
  for (let i = 1; i < 6; i++) line(g, 37 + i * 62.5, 547, 37 + i * 62.5, 570, 4, ink)
  text(g, '+' + v.scores[me.id] + ' / 6 pièces', 524, 560, 29, cream, false)
}
const cameras = { I01, I02, I03, I04, I05, I06, I07, I08, I09, I10, HELI }
