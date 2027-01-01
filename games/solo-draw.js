const min = Math.min,
  max = Math.max,
  abs = Math.abs,
  sin = Math.sin,
  cos = Math.cos,
  tau = Math.PI * 2
const clamp = (x, l = 0, h = 1) => max(l, min(h, x)),
  mix = (a, b, t) => a + (b - a) * t

const ink = '#103044',
  cream = '#fff4ce'
function rect(g, x, y, w, h, fill, r = 10) {
  g.fillStyle = fill
  g.beginPath()
  g.roundRect(x, y, w, h, Math.min(w / 2, h / 2, r))
  g.fill()
}
function oval(g, x, y, w, h, fill) {
  g.fillStyle = fill
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, tau)
  g.fill()
}
function text(g, s, x, y, n = 24, fill = 'white', border = true, lim = 900) {
  g.font = '900 ' + n + 'px "Nunito", system-ui,sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineWidth = n * 0.21
  g.strokeStyle = ink
  if (border) g.strokeText(s, x, y, lim)
  g.fillStyle = fill
  g.fillText(s, x, y, lim)
}
const props = {
  '🦀': 'Crab',
  '🐟': 'Fish',
  '🐠': 'Tropical',
  '🪵': 'Log',
  '🪨': 'Rock',
  '🔥': 'Fire',
}
function icon(g, s, x, y, n = 36) {
  if (props[s] && g.canvas?.drawModel?.(g, 'sport' + props[s], x, y, n * 1.45)) return
  text(g, s, x, y, n, cream, false)
}
function line(g, x, y, X, Y, w, color) {
  g.lineCap = 'round'
  g.lineWidth = w
  g.strokeStyle = color
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(X, Y)
  g.stroke()
}
function sky(g, t, a = '#42bfd2', b = '#fff3be', water = '#158ea5', sea = 240) {
  const bg = g.createLinearGradient(0, 0, 0, sea)
  bg.addColorStop(0, a)
  bg.addColorStop(1, b)
  g.fillStyle = bg
  g.fillRect(0, 0, 960, sea)
  oval(g, 750, 95, 52, 52, '#fff6b8')
  for (let i = 0; i < 5; i++) {
    let x = ((i * 241 + t * 6) % 1180) - 100,
      y = 55 + (i % 3) * 41
    for (let j = 0; j < 3; j++) oval(g, x + j * 30, y, 27, 14 + (j % 2) * 14, '#ffffff90')
  }
  for (let i = 0; i < 5; i++) {
    let x = (i * 283) % 990,
      y = sea - 13
    oval(g, x, sea, 112, 25 + i * 3, '#298481')
    icon(g, '🌴', x - 24, y - 31, 68)
  }
  g.fillStyle = water
  g.fillRect(0, sea, 960, 540 - sea)
  for (let i = 0; i < 38; i++)
    oval(
      g,
      (i * 133 + sin(t + i) * 12) % 960,
      sea + ((i * 69) % (540 - sea)),
      19 + (i % 13),
      2,
      '#ffffff33',
    )
}
function tag(g, x, y, title, w = 320, n = 27) {
  rect(g, x - w / 2, y - 24, w, 48, '#09253adb', 24)
  text(g, title, x, y, n, cream, false, w - 19)
}

function poly(g, fill, ...points) {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.fillStyle = fill
  g.fill()
}
function volcano(g, x, y, scale, t, pressure) {
  g.save()
  g.translate(x, y)
  g.scale(scale, scale)
  const flare = sin(t * 3) * 3
  const lava = g.createLinearGradient(0, -212, 0, 0)
  lava.addColorStop(0, '#ffb825')
  lava.addColorStop(0.2, '#ff5325')
  lava.addColorStop(1, '#ed3952')
  oval(g, 0, 3, 259, 35, '#ffd476')
  oval(g, 0, -6, 234, 30, '#41975a')
  if (!prop(g, 'Volcano', 0, -94, 600, 522)) {
    poly(g, '#32283f', [-222, 0], [-132, -68], [-64, -202], [64, -202], [128, -77], [230, 0])
    poly(g, '#5d4352', [-222, 0], [-132, -68], [-64, -202], [-31, -181], [-46, -124], [-77, -55])
    poly(g, '#492d48', [-108, 0], [-57, -75], [1, -171], [21, -112], [0, 0])
    poly(g, '#432338', [173, 0], [56, -192], [128, -77], [230, 0])
    poly(
      g,
      lava,
      [-74, -180],
      [-64, -202],
      [64, -202],
      [75, -173],
      [55, -175],
      [111, -74],
      [97, -80],
      [179, -12],
      [80, -75],
      [30, -170],
      [12, -151],
      [4, -169],
      [-39, -129],
      [-42, -105],
      [-116, -49],
      [-63, -107],
      [-68, -129],
      [-36, -181],
    )
    oval(g, 0, -202, 64, 15, '#fe6c27')
    oval(g, 0, -203, 57, 9 + flare, '#ffcf51')
  }
  for (let i = 0; i < 20; i++) {
    const u = (i * 0.333 + t * (0.4 + (i % 7) * 0.07)) % 1
    const h = u * (1 - u) * 760 * (pressure + 0.12)
    oval(
      g,
      (i % 2 ? 1 : -1) * u * ((i % 5) * 35 + 116) * pressure,
      -210 - h,
      5 + pressure * 3,
      11,
      i % 3 ? '#ff8b21' : '#ffce67',
    )
  }
  g.restore()
}
function helicopter(g, t) {
  g.save()
  g.translate(480 + sin(t * 0.72) * 21, 59 + sin(t * 4) * 4)
  g.rotate(sin(t * 3) * 0.035)
  if (g.canvas?.drawModel?.(g, 'heli', 41, 1, 280)) {
    const a = t * 29
    oval(g, 0, -47, 149, 6, '#fff5')
    line(g, -150 * sin(a), -47, 150 * sin(a), -47, 6, ink)
    line(g, 142 - 22 * sin(a), -15 - 22 * cos(a), 142 + 22 * sin(a), -15 + 22 * cos(a), 5, ink)
    oval(g, 142, -15, 6, 6, '#ffe077')
    g.restore()
    return
  }
  line(g, -41, 29, -41, 42, 6, ink)
  line(g, 31, 29, 31, 42, 6, ink)
  line(g, -58, 42, 47, 42, 6, ink)
  line(g, -58, 42, -69, 36, 6, ink)
  poly(g, '#d94f38', [28, 0], [148, -15], [158, -35], [170, -36], [171, 3], [32, 23])
  line(g, 0, -22, 0, -42, 7, ink)
  rect(g, -36, -32, 69, 20, '#d94f38', 12)
  oval(g, -12, 9, 65, 33, '#ce4533')
  oval(g, -15, 3, 65, 33, '#ffae22')
  poly(g, '#fff6ca', [-74, 11], [49, 8], [41, 17], [-65, 23])
  rect(g, -11, -18, 42, 49, '#072839', 9)
  oval(g, -40, -3, 27, 17, ink)
  oval(g, -40, -5, 24, 14, '#1c6a85')
  line(g, -49, -8, -39, -12, 4, '#82e9fc')
  rect(g, 0, -14, 23, 26, '#2c6470', 6)
  line(g, 11, -6, 11, 5, 4, '#fff')
  line(g, 5, 0, 17, 0, 4, '#fff')
  oval(g, -72, 10, 8, 6, '#fff8b6')
  const blade = sin(t * 29)
  oval(g, 0, -44, 153, 6, '#fff5')
  line(g, -151 * blade, -44, 151 * blade, -44, 6, ink)
  line(
    g,
    157 - 24 * blade,
    -10 - 24 * cos(t * 29),
    157 + 24 * blade,
    -10 + 24 * cos(t * 29),
    6,
    ink,
  )
  oval(g, 157, -10, 6, 6, '#ffd55b')
  g.restore()
}

function coconut(g, x, y, size, type, t) {
  g.save()
  g.translate(x, y)
  g.scale(size / 54, size / 54)
  if (type === 1 && g.canvas?.drawModel?.(g, 'coco', 0, -2, 77)) {
    g.restore()
    return
  }
  if (type < 0) {
    line(g, 3, -16, 10, -32, 4, '#48283b')
    rect(g, -2, -23, 14, 9, ink, 3)
    oval(g, 0, 1, 22, 22, '#1c2435')
    oval(g, -6, -5, 9, 8, '#46546a')
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau + t * 6
      line(g, 10, -32, 10 + 10 * cos(a), -32 + 10 * sin(a), 4, '#ffb813')
    }
    text(g, '!', 0, 3, 33, '#ff7666', false)
  } else if (type === 3) {
    oval(g, 0, 0, 24, 24, '#ad5917')
    oval(g, 0, -2, 22, 22, '#ffe774')
    oval(g, 0, -2, 17, 17, '#f8ac23')
    text(g, '3', 0, -2, 27, '#fff8b6', false)
  } else {
    oval(g, 0, 0, 23, 23, '#522829')
    oval(g, -2, -3, 19, 18, '#93502f')
    oval(g, -4, -7, 16, 13, '#fff7dd')
    oval(g, -4, -6, 11, 8, '#ecc291')
    oval(g, -4, -4, 9, 6, '#fae3c1')
  }
  g.restore()
}
// Stretch a model along the two axes of its original gameplay rectangle.
export function prop(g, key, x, y, w, h = w) {
  if (!g.canvas?.drawModel || !(w > 0 && h > 0)) return false
  g.save()
  g.translate(x, y)
  g.scale(1, h / w)
  const ok = g.canvas.drawModel(g, 'sport' + key, 0, 0, w)
  g.restore()
  return ok
}
function basket(g, x, y, n) {
  if (prop(g, 'Basket', x, y, n * 1.29, n * 1.42)) return
  g.save()
  g.translate(x, y)
  g.scale(n / 64, n / 64)
  poly(g, '#7d4227', [-33, -12], [33, -12], [24, 18], [-24, 18])
  for (let i = -2; i <= 2; i++) line(g, i * 11, -11, i * 8, 15, 4, '#ffbf5b')
  line(g, -25, 6, 25, 6, 4, '#de8f43')
  rect(g, -35, -16, 70, 10, '#ffc554', 5)
  g.restore()
}

const glyphs = ['◆', '●', '▲', '✚'],
  dyes = ['#f77955', '#24b694', '#ffcc44', '#a587ec']

function bamboo(p, t) {
  return 0.5 + (0.5 - p.w / 2) * sin((t - p.last) * (2.9 + min(p.level, 22) * 0.13) - Math.PI / 2)
}

export {
  min,
  max,
  abs,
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
  poly,
}
