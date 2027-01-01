import { actorFrame, buddy } from './art/activities.js'
import { landscape, closeup } from './art/world.js'
import { pinTag, touchLayout, updatePins, sea } from './art/touch.js'
import anchors from './art/anchors.json'
const { sin, cos, abs, PI } = Math,
  TAU = 2 * PI
const clip = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => clip(t) ** 2 * (3 - 2 * clip(t)),
  mix = (a, b, t) => a + (b - a) * t
const base = import.meta.env.BASE_URL + 'art/'
function load(name) {
  const im = new Image()
  im.src = base + name
  return im
}
const cast = Array.from({ length: 8 }, (_, i) => load(i + '.png')),
  bake = load('lagon.webp'),
  poses = load('poses.webp')
const gpuCanvas = document.createElement('canvas')
let gpu,
  attempted = false
async function startGPU() {
  attempted = true
  if (new URLSearchParams(location.search).get('lite') === '1' || navigator.connection?.saveData)
    return
  const gl = gpuCanvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return
  try {
    gpu = await (await import('./art/relief.js')).makeRelief(gpuCanvas, gl)
  } catch {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
function relief(c, t, canvas, stage, mobile = false) {
  if (!attempted) startGPU()
  if (gpu) {
    try {
      const frame = gpu.draw(t, mobile, stage)
      if (frame) {
        c.drawImage(frame, 0, 0, mobile ? 512 : 1280, mobile ? 512 : 720)
        canvas.dataset.board = '3d'
        return true
      }
    } catch {}
    gpu.dispose()
    gpu = null
  }
  canvas.dataset.board = 'lite'
  if (!mobile && bake.naturalWidth) c.drawImage(bake, 0, 0, 1280, 720)
  return false
}
function oval(c, x, y, w, h, color, angle = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, TAU)
  c.fill()
}
function rect(c, x, y, w, h, r, color) {
  c.fillStyle = color
  c.beginPath()
  if (c.roundRect) c.roundRect(x, y, w, h, r)
  else c.rect(x, y, w, h)
  c.fill()
}
function line(c, pts, color, width) {
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
const fonts = '"Lilita One","Arial Rounded MT Bold",sans-serif',
  ink = '#152748'
function label(c, txt, x, y, size, color, max, stroke = 0) {
  c.fillStyle = color
  c.font = size + 'px ' + fonts
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = ink
    c.strokeText(txt, x, y, max)
  }
  c.fillText(txt, x, y, max)
}
function ocean(c, t, stage) {
  const g = c.createRadialGradient(640, 350, 55, 640, 350, 763)
  g.addColorStop(0, '#7ffff2')
  g.addColorStop(0.58, '#13d0d5')
  g.addColorStop(1, stage === 0 ? '#006db7' : stage === 1 ? '#174b85' : '#5351a1')
  c.fillStyle = g
  c.fillRect(0, 0, 1280, 720)
  c.save()
  const coast = anchors.coast
  for (let k = 4; k >= 0; k--) {
    c.beginPath()
    for (let i = 0; i < coast.length; i++) {
      const [x, y] = coast[i],
        f = k * 0.022 + 0.013 * sin(t * 2 + i * 0.4)
      c.lineTo(x + (x - 640) * f, y + (y - 350) * f + sin(t * 3 + i * 1.1) * 2)
    }
    c.closePath()
    c.fillStyle = ['#066d9e91', '#a5fff0b0', '#42eddb8a', '#4ff7d766', '#4ffee62c'][k]
    c.fill()
    if (k === 1 || k === 3) {
      c.strokeStyle = k === 1 ? '#e4ffff' : '#e4ffff57'
      c.lineWidth = k === 1 ? 6 : 2
      c.stroke()
    }
  }
  c.restore()
  for (let i = 0; i < 156; i++) {
    const x = ((i * 383 + t * 6) % 1330) - 20,
      y = ((i * 1417) % 720) + 4 * sin(i + t * 2)
    if (x > 150 && x < 1100 && y > 150 && y < 510) continue
    if (i % 11 === 0) {
      const fx = ((i * 67 + t * 34) % 1360) - 40,
        fy = y + 6 * sin(t + i)
      oval(c, fx, fy, 10, 4, '#02719866')
      line(c, [fx - 14, fy - 3, fx - 10, fy, fx - 14, fy + 3], '#02719866', 3)
    }
    oval(c, x, y, 10 + 6 * cos(t * 2 + i), 1.6, '#ddffff66')
  }
  oval(c, 1049, 576, 136, 35, '#00698c7a', 0.12)
}
function nature(c, t, stage) {
  for (let i = 0; i < 9; i++) {
    const f = (t * 0.34 + i / 9) % 1
    c.globalAlpha = 0.5 * (1 - f)
    oval(
      c,
      514 + 83 * f * f + sin(i * 4 + f * 3) * 7,
      79 - f * 150,
      10 + 24 * f,
      11 + 21 * f,
      stage === 2 ? '#59354a' : '#ffeece',
    )
  }
  c.globalAlpha = 1
  if (stage === 2)
    for (let i = 0; i < 22; i++) {
      const f = (t * 0.68 + i / 22) % 1
      oval(
        c,
        510 + sin(i * 22) * 132 * f,
        86 - 210 * f + 242 * f * f,
        4,
        6,
        i % 2 ? '#ff3e00' : '#ffce17',
      )
    }
  for (let i = 0; i < 12; i++) {
    const f = (i / 12 + t * 0.9) % 1
    line(c, [658 + 5 * i, 210 + 68 * f, 657 + 5 * i, 220 + 68 * f], '#e8ffff99', 3)
    oval(c, 657 + 5 * i + cos(i) * 8, 295 + 6 * sin(i + t * 6), 5, 4, '#ffffffaa')
  }
  for (let i = 0; i < 4; i++) {
    const x = ((t * 31 + i * 318) % 1360) - 40,
      y = 57 + i * 13 + 15 * cos(t + i),
      a = 7 * sin(t * 5 + i)
    line(c, [x - 11, y - a, x, y, x + 12, y - a - 2], '#fff4d8', 3)
  }
  for (let i = 0; i < 2; i++) {
    let x = 403 + i * 174 + sin(t * 0.72 + i) * 31,
      y = 560 + 3 * cos(t * 10)
    oval(c, x, y, 12, 8, '#de331c')
    for (let d of [-1, 1]) {
      line(c, [x + 9 * d, y, x + 15 * d, y - 7], '#f74412', 4)
      oval(c, x + 16 * d, y - 7, 5, 5, '#ff401d')
      oval(c, x + 5 * d, y - 4, 2, 3, ink)
    }
  }
}
const offsets = {
  jungle: [-34, -52],
  volcan: [0, 59],
  temple: [-5, -45],
  grotte: [39, -18],
  camp: [-4, -105],
  epave: [12, 47],
  plage: [-16, -71],
  sable: [23, -67],
  pirate: [-5, -116],
}
function position(id, finale = false) {
  if (finale) return [{ plage: 294, camp: 640, epave: 986 }[id], 326]
  const p = anchors.points[id] || [640, 360],
    o = offsets[id] || [0, 0]
  return [p[0] + o[0], p[1] + o[1]]
}
function sign(c, p, finale, version) {
  const [x, y] = position(p.id, finale)
  const w = p.name.length > 8 ? 234 : 204
  const danger = p.crack,
    col = danger ? '#a12436' : ink,
    border = danger ? '#ff9450' : '#fff3c7'
  c.save()
  c.translate(x, y)
  rect(c, -w / 2 - 3, -26, w + 6, 63, 21, '#12254348')
  rect(c, -w / 2 - 3, -30, w + 6, 60, 21, border)
  rect(c, -w / 2, -27, w, 54, 18, col)
  if (danger) {
    line(c, [-w / 2 + 27, -18, -w / 2 + 16, 0, -w / 2 + 26, 0, -w / 2 + 17, 18], '#ffda56', 5)
  }
  label(c, finale ? 'Coffre' : p.name, danger ? -19 : -33, 2, 29, 'white', w - (danger ? 123 : 98))
  if (p.danger || p.tag) {
    rect(c, -w * 0.43, 25, w * 0.86, 32, 10, p.danger ? '#a12436' : '#0f5163')
    label(c, pinTag(p), 0, 42, 23, '#fff7ca', w * 0.81)
  }
  if (p.gold === null || p.masked) label(c, p.range || '4–30', w / 2 - 36, 2, 22, '#ffdc45', 60)
  else if (p.gold) {
    const u = w / 2 - 24
    oval(c, u, 0, 14, 17, '#e17d0a')
    oval(c, u - 1, -1, 13, 16, '#ffd53d')
    oval(c, u - 1, -1, 7, 10, '#f5960b')
    line(c, [u - 3, -7, u - 4, 1], '#ffef63', 3)
    label(c, String(p.gold), u - 34, 2, 32, '#ffdc45', 35)
  } else
    label(
      c,
      p.id === 'camp' ? (version === 2 ? 'Dépôt' : 'Bouée') : 'Objet',
      w / 2 - 37,
      2,
      21,
      '#ffdc45',
      60,
    )
  c.restore()
}
function boat(c, x, y, scale, pirate = false) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  oval(c, 0, 9, 65, 16, '#00578288')
  line(c, [-53, -8, -36, 10, 37, 10, 53, -8], '#8b361b', 17)
  line(c, [-55, -9, 55, -9], '#ffb22f', 8)
  if (pirate) {
    line(c, [-13, -11, -13, -100], '#602a20', 6)
    rect(c, -10, -95, 66, 42, 6, ink)
    label(c, '☠', 22, -72, 31, 'white', 44)
  }
  c.restore()
}
function crack(c, x, y, t) {
  const a = clip((t - 2.21) * 3)
  if (!a) return
  c.save()
  c.translate(x, y)
  c.scale(a, a)
  for (let i = 0; i < 5; i++) {
    const pts = [0, 0, 25, -10, 31, 2, 56, -7, 61, -15, 80, -13]
    line(c, pts, '#ffb22f', 8)
    line(c, pts, '#5c1734', 4)
    c.rotate(TAU / 5)
  }
  c.restore()
}
function spray(c, x, y, t) {
  if (t <= 0 || t >= 1) return
  for (let i = 0; i < 18; i++) {
    const f = t * 100
    oval(
      c,
      x + f * cos(i * 7),
      y + f * (2 * t - 1.6 - abs(sin(i)) * 1.5),
      12 * (1 - t),
      19 * (1 - t),
      i % 2 ? '#ceffff' : '#55e4f9',
      cos(i * 7),
    )
  }
}
function visitor(c, p, x, y, size, rot, lift, wet, pose, flip) {
  oval(c, x, y, size * 0.46, size * 0.112, '#13224060')
  oval(c, x, y - 3, size * 0.44, size * 0.093, p.color)
  c.save()
  c.translate(x, y - size * 0.5 - lift)
  c.rotate(rot)
  const im = cast[p.animal]
  if (flip) c.scale(-1, 1)
  const mode = [
    'idle',
    'talk',
    'run',
    'talk',
    'fall',
    'fall',
    'swim',
    'swim',
    'win',
    'lose',
    'idle',
  ][pose]
  const in3D = c.canvas.drawPawn?.(c, p, size, mode)
  if (!in3D && poses.naturalWidth && pose) {
    c.drawImage(
      poses,
      144 * p.animal,
      144 * pose,
      144,
      144,
      -size * 0.54,
      -size * 0.54,
      size * 1.08,
      size * 1.08,
    )
  } else if (!in3D && im?.naturalWidth) c.drawImage(im, -size * 0.5, -size * 0.5, size, size)
  if (wet) {
    oval(c, -size * 0.29, 0.22 * size, size * 0.052, size * 0.077, '#50ddec')
    oval(c, 0.23 * size, -0.16 * size, size * 0.04, size * 0.078, '#56e7ff')
    oval(c, 0.08 * size, 0.37 * size, size * 0.12, size * 0.065, '#148555')
  }
  if (flip) c.scale(-1, 1)
  if (p.reaction) label(c, p.reaction, 0, -size * 0.72, 48, 'white', 65)
  c.restore()
}
function bag(c, x, y, k) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  oval(c, 0, 0, 18, 16, '#d58417')
  oval(c, -3, -3, 15, 13, '#ffbf35')
  oval(c, 0, -19, 10, 6, '#ffd957')
  line(c, [-8, -14, 8, -14], '#863421', 5)
  label(c, '★', 0, 2, 18, '#ffe85e', 18)
  c.restore()
}
const seen = new Map()
function party(c, s, t, clock, reduce) {
  const { phase, players } = s,
    lobby = phase === 'lobby',
    podium = phase === 'podium',
    reveal = phase === 'reveal',
    loot = phase === 'loot' || phase === 'explore'
  const n = players.length,
    gap = Math.min(lobby || podium ? 155 : 118, 948 / n)
  const jumps = reveal ? t : loot ? 6 + t : 0
  for (let i = 0; i < n; i++) {
    const p = players[i],
      outcome = s.results?.[p.id],
      key = s.code + ':' + p.id
    let x = 640 + (i - (n - 1) / 2) * gap,
      y = lobby || podium ? 570 : 632
    let size = lobby || podium ? gap * 0.89 : 81,
      rot = 0.042 * sin(clock * 2.7 + i),
      lift = 3 + sin(clock * 3 + i) * 3
    let pose = p.reaction ? 4 : 0,
      flip = false,
      wet = false,
      caption = p.name
    if (lobby) {
      if (!seen.has(key)) seen.set(key, clock)
      const f = reduce ? 4 : clock - seen.get(key)
      if (f < 2.8) {
        const glide = ease(f / 1.3),
          hop = clip((f - 1.3) / 0.78)
        const by = mix(812, 669, glide) + cos(clock * 5) * 4 + 156 * ease((f - 1.62) / 1.1)
        const bx = x + sin(f * 3) * 31 * (1 - glide)
        boat(c, bx, by, gap / 117)
        x = bx
        y = mix(by - 11, y, hop)
        lift = 132 * sin(hop * PI)
        rot = sin(f * 12) * 0.18
        pose = hop > 0.92 ? 10 : 4
        if (hop > 0.95) label(c, '👋', x + size * 0.43, y - size * 0.7, 40, '#fff', 52)
      }
    }
    if (podium) {
      pose = p.rank === 1 ? 8 : p.rank === n ? 9 : 10
      lift += abs(sin(clock * 4 + i)) * (p.rank === 1 ? 52 : 11)
      if (p.rank === 1) label(c, '★', x, y - size - lift - 23, 64, '#ffcc2f', 78, 8)
      caption = p.name + ' · ' + p.gold
    }
    if (outcome && (reveal || loot)) {
      const same = players.filter((q) => s.results[q.id].place === outcome.place),
        j = same.indexOf(p),
        [cx, cy] = position(outcome.place, s.final)
      const cols = Math.min(4, same.length),
        h = Math.floor(j / cols),
        num = Math.min(cols, same.length - h * cols)
      const stride = same.length > 2 ? 62 : 83
      const destX = cx + ((j % cols) - (num - 1) / 2) * stride,
        destY = cy + (same.length > 2 ? 100 : 121) + h * 81
      const move = ease(jumps / 2)
      x = mix(x, destX, move) + (s.world ? (622 - (x + destX) / 2) * Math.sin(move * PI) * 0.66 : 0)
      y = mix(y, destY, move)
      size = mix(size, stride, move)
      if (jumps < 2) {
        pose = 2
        flip = sin(jumps * 14) < 0
        lift = abs(sin(jumps * 14)) * 20
        rot = sin(jumps * 14) * 0.23
      } else if (jumps < 3) {
        pose = same.length > 1 ? (jumps < 2.46 ? 1 : 3) : 10
        flip = j % 2 === 1
        rot = (j % 2 ? -1 : 1) * 0.18
        lift = outcome.fall ? abs(sin(jumps * 17)) * 5 : 6
      }
      if (outcome.fall) {
        if (j === 0 && jumps < 4.2) crack(c, cx, cy + 100, jumps)
        if (jumps > 2.65 && jumps < 3.36) {
          pose = 4
          label(c, '!', x + size * 0.38, y - size * 0.82, 27, '#ffd641', 22, 4)
        }
        if (jumps >= 3.29) {
          pose = 5
          const f = clip((jumps - 3.29) / 1.11),
            landX = i % 2 === 0 ? 78 : 1202,
            landY = 245 + Math.floor(i / 2) * 113
          x = mix(x, landX, f)
          y = mix(y, landY, f)
          lift = sin(PI * f) * Math.min(149, destY * 0.64)
          rot = f * TAU * (i % 2 === 0 ? -1 : 1)
          if (f === 1) {
            wet = true
            pose = loot ? 7 : 6
            flip = sin(clock * 6) < 0
            lift = 4 * sin(5 * clock + i)
            rot = 0.1 * sin(clock * 4 + i)
            for (let k = 0; k < 2; k++)
              oval(
                c,
                x,
                y + 5 + k * 5,
                45 + k * 11 + 4 * sin(clock * 3),
                9 + k * 3,
                k ? '#7beeff66' : '#eaffff99',
              )
          }
        }
      } else if (jumps > 3) {
        pose = 8
        lift = abs(sin(5 * clock + i)) * 15
      }
      caption = ''
    }
    visitor(c, p, x, y, size, rot, lift, wet, pose, flip)
    if (p.buddy) buddy(c, p, x, y, size, clock)
    if (wet) spray(c, x, y, jumps - 4.37)
    if (outcome && (phase === 'loot' || (reveal && t > 4.5))) {
      const gain = outcome.gain
      if (gain > 0) bag(c, x + size * 0.33, y - 16, 0.64 + Math.min(4, Math.floor(gain / 5)) * 0.14)
      label(
        c,
        gain
          ? '+' + gain
          : wet
            ? 'Plouf !'
            : s.places.find((a) => a.id === outcome.place)?.gold
              ? '+0'
              : '+ objet',
        x,
        y + 12,
        23,
        '#ffe97b',
        size,
        5,
      )
    }
    if (caption) {
      rect(c, x - gap * 0.47, y + 7, gap * 0.94, 33, 13, ink)
      label(c, caption, x, y + 25, 24, '#fff6db', gap * 0.87)
    }
  }
  if (seen.size > 48) seen.clear()
}
function docks(c, s, t, clock, bottom = 720) {
  const g = c.createLinearGradient(0, 210, 0, 510)
  g.addColorStop(0, '#0480bd00')
  g.addColorStop(0.54, '#036fa9ca')
  g.addColorStop(1, '#085885eb')
  c.fillStyle = g
  c.fillRect(0, 210, 1280, bottom - 210)
  for (let i = 0; i < 80; i++) {
    const x = (i * 539 + clock * 11) % 1290,
      y = 370 + ((i * 113) % Math.max(323, bottom - 370)) + sin(clock * 2 + i) * 3
    oval(c, x, y, 10 + 6 * cos(clock + i), 2, '#93e4fe69')
  }
  for (const p of s.places) {
    const [x, y] = position(p.id, true)
    c.save()
    c.translate(x, y + 3 * sin(clock * 2 + x))
    oval(c, 0, 146, 153, 51, '#05244477')
    for (let i = 0; i < 9; i++) {
      const w = 112 + i * 4
      rect(c, -w, 40 + 15 * i, 2 * w, 27, 6, '#662823')
      rect(c, -w, 40 + 15 * i, 2 * w, 14, 5, i % 2 ? '#cb7436' : '#ed9444')
      for (const d of [-1, 1]) oval(c, (w - 11) * d, 46 + 15 * i, 3, 2, ink)
    }
    for (const d of [-1, 1]) {
      rect(c, d * 141 - 10, 134, 20, 62, 7, '#7f3728')
      oval(c, d * 141, 135, 10, 5, '#f8aa68')
      line(c, [d * 141 - 9, 148, d * 141 + 9, 148], '#ffe1a1', 5)
    }
    if (!['reveal', 'loot'].includes(s.phase) || (s.phase === 'reveal' && t < 1.6)) {
      const edge = p.crack ? '#ff7755' : '#ffd945'
      oval(c, 0, 123, 78, 18, '#633020a1')
      rect(c, -61, 47, 122, 82, 16, '#57212a')
      rect(c, -59, 46, 118, 74, 14, edge)
      rect(c, -53, 51, 106, 65, 10, p.crack ? '#e33929' : '#b34617')
      for (const d of [-1, 1]) rect(c, d * 38 - 5, 47, 10, 71, 5, edge)
      rect(c, -60, 73, 120, 12, 4, edge)
      rect(c, -12, 71, 24, 27, 6, '#ffe779')
      oval(c, 0, 84, 5, 7, ink)
      if (p.crack)
        line(c, [-95, 118, -65, 127, -56, 122, -52, 135, -16, 144, -2, 137, 45, 158], '#57212a', 7)
    }
    c.restore()
  }
}
function events(c, s, t, clock, stage) {
  if (s.final) return docks(c, s, t, clock)
  if (s.places?.some((p) => p.id === 'sable')) {
    oval(c, 137, 574, 104, 40, '#aff7ea')
    oval(c, 137, 570, 96, 39, '#ffda88')
  }
  if (s.places?.some((p) => p.id === 'pirate')) boat(c, 1135, 239 + sin(clock * 3) * 4, 1.1, true)
  if (s.sunken === 'epave') {
    for (let i = 0; i < 8; i++) {
      const y = 476 + i * 14
      oval(c, 1017 + 8 * sin(clock * 1.25 + i), y, 120 - i * 7, 15, '#0686a7a1')
      oval(c, 979 + 33 * cos(clock * 1.7 + i), y, 34, 2, '#b1fdff99')
    }
    label(c, 'Épave engloutie', 1012, 512, 23, '#defcff', 180, 5)
  }
  if (stage === 2) {
    const level = clip((s.round / s.rounds - 0.667) * 3)
    for (let i = 0; i < 12; i++) {
      const j = i * 8,
        [x, y] = anchors.coast[j]
      oval(c, x, y + 12 * sin(clock + i), 47 * level, 12 * level, '#a4fffa92')
    }
  }
  if (s.phase === 'announce' && s.event === 'Crabes chapardeurs' && s.places.length >= 2) {
    const [a, b] = s.places.slice(0, 2).map((p) => position(p.id))
    for (let i = 0; i < 2; i++) {
      const f = i ? 1 - ease(t / 3) : ease(t / 3),
        x = mix(a[0], b[0], f),
        y = mix(a[1], b[1], f) + 88 + sin(f * PI) * 64 * (i ? -1 : 1)
      label(c, '🦀', x, y, 44, 'red', 67)
      bag(c, x, y - 30, 1)
    }
  }
  if (s.phase === 'announce' && s.event === 'Pluie d’or')
    for (let i = 0; i < 40; i++) {
      oval(c, (i * 133) % 1280, (t * 141 + i * 45) % 720, 7 + 5 * cos(clock * 5 + i), 12, '#ffc01b')
    }
}
// Only public mascot identities are borrowed for this tutorial. No room actions.
function tutorial(c, s, t, clock, reduce) {
  const scene = Math.floor(t / 3.5),
    crew = s.players.slice(0, 2)
  const volcano = { id: 'volcan', name: 'Volcan', gold: 18, crack: true }
  const grotto = { id: 'grotte', name: 'Grotte', gold: 12 }
  const places = [volcano, grotto]
  if (scene === 0) {
    for (const p of places) sign(c, p, false)
    party(c, s, t, clock, reduce)
    for (let i = 0; i < crew.length; i++) {
      const x = 640 + (i - 0.5) * 122
      oval(c, x, 434 + 5 * sin(clock * 3 + i), 48, 48, ink)
      label(c, '?', x, 437 + 5 * sin(clock * 3 + i), 62, '#ffdf55', 60)
    }
  } else if (scene < 3) {
    const fall = scene === 2,
      place = fall ? 'volcan' : 'grotte'
    sign(c, fall ? volcano : grotto, false)
    const results = Object.fromEntries(crew.map((p) => [p.id, { place, fall, gain: fall ? 0 : 6 }]))
    party(
      c,
      { ...s, players: crew, phase: 'reveal', results, places },
      reduce ? 5.8 : (t % 3.5) * 2,
      clock,
      reduce,
    )
    rect(c, 403, 534, 474, 82, 28, ink)
    label(
      c,
      fall ? 'Sol fissuré • 0 pièce' : '12 ÷ 2 = 6 pièces chacun',
      640,
      578,
      39,
      '#ffdb3d',
      437,
    )
  } else {
    party(
      c,
      {
        ...s,
        phase: 'podium',
        players: s.players.map((p, i) => ({
          ...p,

          rank: i + 1,
          gold: 32 - i * 2,
        })),
      },
      t,
      clock,
      reduce,
    )
    for (let i = 0; i < 12; i++) bag(c, 232 + i * 75, 245 + 34 * sin(clock * 4 + i), 1.2)
  }
  rect(c, 534, 18, 212, 51, 21, ink)
  label(c, 'Exemple', 640, 45, 33, 'white', 176)
}
// Mobile uses a second camera and CSS-sized signs. The clock, roles, order,
// rewards and timing of the falls are shared with the panoramic scene.
function handheld(canvas, s, t, clock, stage, reduce) {
  const layout = touchLayout(canvas, s)
  const { w, h, bh, pins } = layout
  const c = canvas.getContext('2d')
  c.save()
  c.scale(canvas.width / w, canvas.height / h)
  sea(c, s, layout, clock, stage, { oval, line, relief })
  updatePins(canvas, s, layout)
  const { phase, players } = s,
    n = players.length
  const reveal = ['reveal', 'loot', 'explore'].includes(phase),
    jumps = phase === 'loot' || phase === 'explore' ? 6 + t : t
  const lobby = phase === 'lobby' || phase === 'podium' || phase === 'evolve'
  const screen = ['choice', 'announce', 'lock'].includes(phase)
  if (s.final && (screen || reveal)) {
    const dockZoom = w / 1080
    c.save()
    const dockTop = h * 0.429 + (screen ? bh / 2 : 0)
    c.translate(w / 2, dockTop)
    c.scale(dockZoom, dockZoom)
    c.translate(-640, -326)
    docks(c, s, t, clock, 326 + (h - dockTop) / dockZoom)
    c.restore()
  } else if (screen || reveal) {
    if (pins.some((v) => v.p.id === 'sable')) {
      oval(c, w * 0.15, h * 0.65, w * 0.142, 15, '#bafff0')
      oval(c, w * 0.15, h * 0.65, w * 0.128, 13, '#ffd886')
    }
    if (pins.some((v) => v.p.id === 'pirate'))
      boat(c, w * 0.5, h * 0.625 + sin(clock * 2) * 2, 0.44, true)
    if (phase === 'announce' && s.event === 'Crabes chapardeurs') {
      for (let k = 0; k < 2; k++) {
        const f = ease(t / 3),
          x = mix(pins[k].x, pins[1 - k].x, f),
          y = mix(pins[k].y, pins[1 - k].y, f) + 32 + sin(PI * f) * (k ? -34 : 34)
        label(c, '🦀', x, y, 23, '#fff', 34)
      }
    }
    if (phase === 'announce' && s.event === 'Pluie d’or')
      for (let i = 0; i < 28; i++)
        oval(c, (i * 118) % w, (t * 89 + i * 45) % h, 4 + 3 * cos(clock * 6 + i), 7, '#ffe165')
  }
  landscape(c, s, t, clock, layout)
  if (phase === 'intro') {
    c.save()
    const zoom = Math.min(w / 1100, h / 680)
    c.translate(w / 2, h / 2)
    c.scale(zoom, zoom)
    c.translate(-640, -350)
    tutorial(c, s, t, clock, reduce)
    c.restore()
    c.restore()
    return
  }
  const landings = new Map()
  if (reveal) {
    for (const { p, x, y } of pins) {
      const group = players.filter((q) => s.results[q.id]?.place === p.id)
      if (!group.length) continue
      const cols = Math.min(
        group.length,
        group.length > 6 || (group.length === 4 && n === 4) ? 4 : 3,
      )
      const step = Math.min(group.length > 4 ? 39 : group.length > 2 ? 35 : 49, w / 7.25, h / 7)
      const centerX = Math.max(cols * step * 0.5 + 4, Math.min(w - cols * step * 0.5 - 4, x))
      const crowdHeight = (Math.ceil(group.length / cols) - 1) * (step + 10)
      const clearance = players.some((q) => s.results[q.id]?.fall) ? Math.min(95, h * 0.24) : 39
      const centerY = Math.min(h - step - clearance - crowdHeight, Math.max(32, y))
      const fall = s.results[group[0].id].fall
      const text = s.final ? p.name : p.name === 'Campement' ? 'Camp' : p.name
      const span = Math.min(w * 0.285, Math.max(58, text.length * 8.5))
      rect(c, centerX - span / 2, centerY - 14, span, 25, 9, p.crack ? '#a12436' : ink)
      label(c, text, centerX, centerY, 15, '#fffbe8', span - 8)
      if (fall && jumps < 4.3) {
        c.save()
        c.translate(centerX, centerY + step + 14)
        c.scale(0.57, 0.57)
        crack(c, 0, 0, jumps)
        c.restore()
      }
      group.forEach((q, j) => {
        const row = Math.floor(j / cols),
          count = Math.min(cols, group.length - row * cols)
        landings.set(q.id, {
          x: centerX + ((j % cols) - (count - 1) / 2) * step,
          y: centerY + step + 16 + row * (step + 10),
          step,
          j,
          count: group.length,
        })
      })
    }
  }
  const columns = lobby && n > 4 && h > 195 ? 4 : n,
    rows = Math.ceil(n / columns)
  const gap = Math.min(w / (columns + 0.15), lobby ? 100 : 56)
  const startSize = lobby ? Math.min(gap * 0.81, h * 0.33) : Math.min(gap * 0.94, h * 0.146, 55)
  const splashes = []
  players.forEach((p, i) => {
    const row = Math.floor(i / columns),
      width = Math.min(columns, n - row * columns)
    let x = w / 2 + ((i % columns) - (width - 1) * 0.5) * gap
    let y = lobby ? h - 27 - (rows - 1 - row) * (startSize + 22) : h - 9
    let size = startSize,
      pose = p.reaction ? 4 : 0,
      flip = false,
      wet = false,
      rot = 0.05 * sin(clock * 3 + i),
      lift = 1.3 + sin(clock * 3 + i)
    let caption = lobby ? p.name : ''
    if (phase === 'lobby') {
      const key = s.code + ':' + p.id
      if (!seen.has(key)) seen.set(key, clock)
      const f = reduce ? 4 : clock - seen.get(key)
      if (f < 2.8) {
        const glide = ease(f / 1.25),
          hop = clip((f - 1.25) / 0.75)
        const by =
          mix(h + size, y + 17, glide) +
          cos(clock * 5) * 2 +
          Math.max(72, h - y) * ease((f - 1.55) / 1.1)
        boat(c, x, by, gap / 143)
        y = mix(by - 5, y, hop)
        lift = size * 0.88 * sin(PI * hop)
        rot = sin(f * 12) * 0.19
        pose = hop > 0.85 ? 10 : 4
        if (hop < 0.9) caption = ''
        else label(c, '👋', x + size * 0.36, y - size * 0.62, 20, 'white', 22)
      }
    } else if (phase === 'podium') {
      pose = p.rank === 1 ? 8 : p.rank === n ? 9 : 10
      lift += abs(sin(clock * 4 + i)) * (p.rank === 1 ? 10 : 3)
      if (p.rank === 1) label(c, '★', x, y - size - lift - 6, 22, '#ffcf26', 30, 3)
      caption = p.name + ' · ' + p.gold
    }
    const arrival = landings.get(p.id)
    const result = s.results?.[p.id]
    if (arrival) {
      const move = ease(jumps / 2)
      x =
        mix(x, arrival.x, move) +
        (s.world ? (w * 0.48 - (x + arrival.x) / 2) * Math.sin(move * PI) * 0.6 : 0)
      y = mix(y, arrival.y, move)
      size = mix(size, arrival.step, move)
      if (jumps < 2) {
        lift = abs(sin(jumps * 14)) * 9
        pose = 2
        flip = sin(jumps * 14) < 0
        rot = sin(jumps * 14) * 0.22
      } else if (jumps < 3) {
        pose = arrival.count > 1 ? (jumps < 2.46 ? 1 : 3) : 10
        flip = arrival.j % 2 === 1
        rot = flip ? -0.19 : 0.19
      }
      if (result.fall) {
        if (jumps > 2.65 && jumps < 3.36) {
          pose = 4
          label(c, '!', x + size * 0.39, y - size * 0.77, 22, '#ffde26', 14, 4)
        }
        if (jumps >= 3.29) {
          pose = 5
          const f = clip((jumps - 3.29) / 1.11)
          const fallen = players.filter((q) => s.results[q.id].fall)
          const slot = fallen.indexOf(p),
            stride = Math.min(w / (fallen.length + 0.2), 83)
          x = mix(x, w / 2 + (slot - (fallen.length - 1) * 0.5) * stride, f)
          y = mix(y, h - 26, f)
          size = mix(size, Math.min(stride, 51), f)
          lift = sin(PI * f) * Math.min(104, arrival.y * 0.66)
          rot = TAU * f * (i % 2 ? 1 : -1)
          if (f === 1) {
            wet = true
            pose = phase === 'loot' ? 7 : 6
            flip = sin(clock * 6) < 0
            lift = 2 * sin(clock * 5 + i)
            rot = 0.1 * sin(clock * 4 + i)
            oval(c, x, y + 1, size * 0.52, 7, '#cafff7')
            splashes.push([x, y])
          }
        }
      } else if (jumps > 3) {
        pose = 8
        lift = abs(sin(5 * clock + i)) * 7
      }
    }
    c.save()
    c.translate(x, y)
    c.scale(size / 100, size / 100)
    visitor(c, p, 0, 0, 100, rot, (lift * 100) / size, wet, pose, flip)
    if (p.buddy) buddy(c, p, 0, 0, 100, clock)
    if (phase !== 'explore' && arrival && jumps > 4.5 && result.gain > 0)
      bag(c, 34, -16, 0.66 + Math.min(4, Math.floor(result.gain / 5)) * 0.15)
    c.restore()
    if (phase !== 'explore' && arrival && jumps > 4.5) {
      const gain = result.gain
        ? '+' + result.gain
        : wet
          ? 'Plouf !'
          : s.places.find((a) => a.id === result.place)?.gold
            ? '+0'
            : '+ objet'
      label(c, gain, x, y + 8, 14, '#ffeb6b', size + 1, 3)
    }
    if (caption) {
      rect(c, x - gap * 0.46, y + 3, gap * 0.92, 18, 7, ink)
      label(c, caption, x, y + 13, 13, 'white', gap * 0.84)
    }
  })
  for (const [x, y] of splashes) {
    c.save()
    c.translate(x, y)
    c.scale(0.55, 0.55)
    spray(c, 0, 0, jumps - 4.37)
    c.restore()
  }
  if (phase === 'explore') closeup(c, s, reduce ? 10 : t, clock, layout, visitor)
  if (seen.size > 48) seen.clear()
  c.restore()
}

const media = matchMedia('(prefers-reduced-motion: reduce)')
export function drawBoard(canvas, s, t) {
  const c = canvas.getContext('2d')
  const reduce =
    media.matches ||
    localStorage.motion === 'off' ||
    s.reduced ||
    document.body.classList.contains('reduced')
  const clock = reduce ? 0 : performance.now() / 1000
  const stage = s.round ? Math.min(2, Math.floor(((s.round - 1) * 3) / s.rounds)) : 0
  const reveal = s.phase === 'reveal'
  if (reveal && reduce) t = 5.8
  if (s.version === 2 || s.world) actorFrame(canvas, s, clock)
  else canvas.drawPawn = undefined
  if (canvas.dataset.mobile === '1') return handheld(canvas, s, t, clock, stage, reduce)
  c.save()
  c.scale(canvas.width / 1280, canvas.height / 720)
  if (reveal && !reduce) {
    const z = 1 + 0.046 * ease((t - 1.1) / 1.4) * (1 - ease((t - 3.3) / 1.2))
    const fall = s.world && Object.values(s.results || {}).find((r) => r.fall)
    const [fx, fy] = fall ? position(fall.place, s.final) : [640, 360]
    const focusX = mix(640, fx, 0.52),
      focusY = mix(360, fy, 0.52)
    c.translate(focusX, focusY)
    c.scale(z, z)
    c.translate(-focusX, -focusY)
  }
  ocean(c, clock, stage)
  relief(c, clock, canvas, stage)
  nature(c, clock, stage)
  if (stage) {
    const g = c.createLinearGradient(0, 0, 0, 680)
    g.addColorStop(0, stage === 1 ? '#15235e4b' : '#ff603878')
    g.addColorStop(0.85, stage === 1 ? '#174b7f13' : '#ff4a181d')
    c.fillStyle = g
    c.fillRect(0, 0, 1280, 720)
  }
  landscape(c, s, t, clock, null)
  if (['announce', 'choice', 'lock', 'reveal', 'loot', 'explore'].includes(s.phase)) {
    events(c, s, t, clock, stage)
    for (const p of s.places) {
      if (
        ((reveal && t > 1.8) || s.phase === 'loot' || s.phase === 'explore') &&
        !s.players.some((q) => s.results?.[q.id]?.place === p.id)
      )
        continue
      sign(c, p, s.final, s.version)
    }
  }
  if (s.phase === 'intro') tutorial(c, s, t, clock, reduce)
  else party(c, s, t, clock, reduce)
  c.restore()
}

// A living title screen, sharing both GPU contexts with the upcoming lobby.
export function animateTitle(hero) {
  if (
    media.matches ||
    localStorage.motion === 'off' ||
    navigator.connection?.saveData ||
    new URLSearchParams(location.search).get('lite') === '1'
  )
    return
  const island = hero.querySelector('.isle'),
    crew = hero.querySelector('.crew')
  const surface = document.createElement('canvas'),
    cast = document.createElement('canvas')
  surface.width = 1280
  surface.height = 720
  cast.width = 880
  cast.height = 253
  const c = surface.getContext('2d'),
    g = cast.getContext('2d')
  const players = [1, 3, 0].map((animal) => ({ id: animal, animal }))
  const scene = { players, version: 2, phase: 'lobby' }
  let next = 0,
    frames = 0
  function frame(now) {
    if (!hero.isConnected) return
    if (!document.hidden && now > next) {
      next = now + 80
      const t = now / 1000
      c.clearRect(0, 0, 1280, 720)
      const active = relief(c, t, surface, 0)
      if (active && !surface.isConnected) {
        island.append(surface)
        island.style.background = 'none'
      }
      actorFrame(cast, scene, t)
      g.clearRect(0, 0, 880, 253)
      let drawn = 0
      for (const [i, p] of players.entries()) {
        g.save()
        g.translate([246, 634, 440][i], i === 2 ? 128 : 151)
        g.rotate([-0.14, 0.14, 0][i])
        if (cast.drawPawn?.(g, p, i === 2 ? 268 : 214, i === 2 ? 'talk' : i === 1 ? 'win' : 'idle'))
          drawn++
        g.restore()
      }
      if (drawn === 3 && !cast.isConnected) crew.append(cast)
      if (drawn !== 3 && cast.isConnected) cast.remove()
      if (!active && !drawn && ++frames > 110) return
    }
    requestAnimationFrame(frame)
  }
  setTimeout(() => requestAnimationFrame(frame), 950)
}
