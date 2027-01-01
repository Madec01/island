import { rect, oval, text, line } from '../games/solo-draw.js'
import { avatar } from '../games/common.js'

const names = ['racer', 'mine', 'star', 'mango', 'reef', 'berry', 'islet', 'hook']
let sheet, stage
function load() {
  const base = import.meta.env.BASE_URL + 'art/arcade.'
  sheet = new Image()
  sheet.src = base + 'webp'
  if (new URLSearchParams(location.search).get('lite') === '1' || navigator.connection?.saveData)
    return
  import('./arcade-gl.js')
    .then((m) => m.makeStage(base + 'glb'))
    .then((fn) => (stage = fn))
    .catch(() => {})
}
function paint(g, items) {
  if (stage) {
    try {
      if (stage(g, items)) return 'webgl'
    } catch {}
    stage = null
  }
  for (const [key, x, y, s, , , roll] of items) {
    const i = names.indexOf(key)
    g.save()
    g.translate(x, y)
    g.rotate(-roll)
    if (sheet.naturalWidth) g.drawImage(sheet, 192 * i, 0, 192, 192, -2 * s, -2 * s, 4 * s, 4 * s)
    else text(g, ['🚤', '💣', '⭐', '📦', '📦', '📦', '🌴', '🏗'][i], 0, 0, s * 1.6)
    g.restore()
  }
  return 'lite'
}
function lagoon(g, v, p, t, model) {
  for (let i = 0; i < 32; i++) {
    const x = (i * 163) % 600,
      y = (i * 77 + t * 135) % 510
    line(g, x, y, x + 14, y - 3, 4, '#c7ffff66')
  }
  for (const x of [215, 385]) {
    for (let i = 0; i < 8; i++) {
      const y = (i * 66 + t * 170) % 528
      line(g, x, y, x, y + 26, 5, '#ffffff90')
    }
  }
  for (const d of [-1, 1]) {
    const y = 95 + ((t * 42 + (d + 1) * 114) % 336)
    model('islet', 300 + d * 270, y, 40, 0.77, d * 0.25)
  }
  const X = (i) => 130 + 170 * i
  for (const gate of v.gates) {
    const y = 404 - (gate.at - v.t) * 168
    if (y < 34) continue
    for (const [key, x] of [
      ['mine', X(gate.mine)],
      ['star', X(gate.star)],
    ]) {
      oval(g, x, y + 16, 37, 12, '#00416550')
      model(
        key,
        x,
        y,
        40,
        key === 'mine' ? 0.64 : 0.2,
        key === 'star' ? Math.sin(t * 5) * 0.8 : 0,
        Math.sin(t * 4) * 0.11,
      )
    }
  }
  const x = X(p.x)
  for (let i = 1; i <= 9; i++) {
    const a = (i + t * 16) % 9
    for (const d of [-1, 1])
      oval(g, x + d * (19 + a * 4), 421 + a * 8, 13 - a, 8 - a * 0.5, '#ebffffad')
  }
  oval(g, X(p.lane), 405, 57, 38, '#ffec6780')
  model('racer', x, 400, 54, 0.96, (p.x - p.lane) * 0.38, (p.x - p.lane) * 0.18)
}
function port(g, v, p, t, model) {
  for (const x of [67, 529]) {
    oval(g, x, 185, 69, 21, '#fff8e6ab')
    oval(g, x - 20, 167, 32, 28, '#fff8e6ab')
    model('islet', x, 321, 42, 0.53, x * 0.01)
  }

  for (let i = 0; i < 24; i++)
    oval(g, (i * 109) % 600, 370 + ((i * 29) % 139), 14 + 4 * Math.sin(i + t * 2), 3, '#9bfff8aa')
  const X = (x) => 300 + 172 * x,
    top = X(p.stack.at(-1)),
    x = X(p.x)
  const bottom = 317 + (p.stack.length - 1) * 61
  if (p.height < 4) rect(g, 212, bottom + 29, 176, 23, '#744230', 6)
  p.stack.forEach((offset, i) => {
    const y = bottom - i * 61
    if (y <= 500)
      model(names[3 + ((p.height + i + 1 - p.stack.length) % 3)], X(offset), y, 62, 0.13, 0.11)
  })
  rect(g, top - 69, 163, 138, 101, '#007e7638', 12)
  line(g, top - 66, 261, top + 66, 261, 9, '#07766d')
  line(g, top - 19, 261, top + 19, 261, 10, '#36e78b')
  const drop = p.drop ? Math.min(1, (v.t - p.drop.at) / 0.36) : 0
  if (v.t >= p.start) {
    line(g, x, 0, x, 62, 7, '#28405a')
    model('hook', x, 66, 54, 0.24, 0)
    model(names[3 + ((p.height + 1) % 3)], x, 119 + drop * drop * 137, 62, 0.13, 0.11)
  }
  if (v.t - p.hit < 0.42 && !p.gain)
    model(
      names[3 + ((p.height + 1) % 3)],
      X(p.miss),
      252 + (v.t - p.hit) * 430,
      61,
      0.19,
      0,
      (v.t - p.hit) * 4,
    )
}
export function drawArcade(canvas, v, players, id) {
  if (!sheet) load()
  // Multiple animation frames can share one network snapshot.
  const frame = [v.t, !!stage, sheet.naturalWidth, id, !!v.gates].join(':')
  if (canvas.arcadeFrame === frame) return
  canvas.arcadeFrame = frame
  const mobile = canvas.dataset.mobile === '1' && id
  const w = mobile ? 660 : 960,
    h = mobile ? 600 : 540
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const g = canvas.getContext('2d'),
    items = []
  const list = mobile ? players.filter((p) => p.id === id) : players
  const cols = Math.min(4, Math.ceil(list.length / (list.length > 4 ? 2 : 1))),
    rows = Math.ceil(list.length / cols)
  const cw = w / cols,
    ch = h / rows,
    scale = Math.min(cw / 600, (ch - 48) / 510)
  const t = localStorage.motion === 'off' ? 0 : v.t
  g.fillStyle = '#0c6285'
  g.fillRect(0, 0, w, h)
  for (let row = 0; row < rows; row++) {
    const bg = g.createLinearGradient(0, row * ch, 0, (row + 1) * ch)
    bg.addColorStop(0, v.gates ? '#09629b' : '#2085bd')
    bg.addColorStop(0.6, v.gates ? '#02bec2' : '#ffe6aa')
    if (!v.gates) bg.addColorStop(0.64, '#0eb5c0')
    bg.addColorStop(1, '#117eaa')
    g.fillStyle = bg
    g.fillRect(0, row * ch, w, ch)
  }
  list.forEach((person, i) => {
    const left = cw * (i % cols),
      top = ch * Math.floor(i / cols)
    const x = left + (cw - 600 * scale) / 2,
      y = top + 43 + (ch - 43 - 510 * scale) / 2
    const model = (key, a, b, s, tilt, yaw = 0, roll = 0) =>
      items.push([key, x + a * scale, y + b * scale, s * scale, tilt, yaw, roll])
    g.save()
    g.translate(x, y)
    g.scale(scale, scale)
    g.beginPath()
    g.rect(0, 0, 600, 510)
    g.clip()
    const p = v.p[person.id]
    ;(v.gates ? lagoon : port)(g, v, p, t, model)
    g.restore()
    if (left) line(g, left, top, left, top + ch, 3, '#fff8')
  })
  canvas.dataset.arcade = paint(g, items)
  list.forEach((person, i) => {
    const left = cw * (i % cols),
      top = ch * Math.floor(i / cols),
      p = v.p[person.id]
    rect(g, left + 4, top + 3, cw - 8, 43, '#092f4bea', 15)
    avatar(g, person, left + 29, top + 24, 33)
    text(g, person.name, left + cw * 0.44, top + 25, mobile ? 29 : 22, 'white', false, cw * 0.43)
    text(
      g,
      v.scores[person.id] + ' pts',
      left + cw - 57,
      top + 25,
      mobile ? 30 : 23,
      '#ffe05c',
      false,
      91,
    )
    if (v.t - p.hit < 0.52 && (p.gain || !v.gates))
      text(
        g,
        p.gain > 0 ? '+' + p.gain : p.gain || 'Raté',
        left + cw / 2,
        top + ch * 0.43,
        mobile ? 56 : 33,
        p.gain > 0 ? '#fff073' : '#ff967f',
      )
  })
}
