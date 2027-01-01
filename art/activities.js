import props from './props.json'
import { buddies } from '../games/catalog.js'

const { sin, cos, min, max, abs } = Math
const path = import.meta.env.BASE_URL + 'art/'
let salon,
  sheet,
  actors,
  attempt = false
const reduced = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.motion === 'off'
async function start() {
  attempt = true
  sheet = new Image()
  sheet.src = path + 'props.webp'
  if (new URLSearchParams(location.search).get('lite') === '1' || navigator.connection?.saveData)
    return
  const surface = document.createElement('canvas')
  const gl = surface.getContext('webgl2', {
    alpha: true,
    antialias: true,
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return
  try {
    actors = await (await import('./actors.js')).studio(surface, gl)
  } catch {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
function pawn(c, p, size, mode) {
  return actors?.paint(
    c,
    'p' + p.animal,
    0,
    0,
    size,
    mode || c.canvas.poseModes?.get(p.id) || 'idle',
  )
}
export function paintModel(c, key, x, y, size) {
  if (actors?.paint(c, key, x, y, size)) return true
  if (key.startsWith('salonS')) {
    if (!salon) {
      salon = new Image()
      salon.src = path + 'salon.webp'
    }
    if (!salon.naturalWidth) return false
    const index = Number(key.slice(-2)) - 1
    c.drawImage(
      salon,
      128 * (index % 4),
      128 * Math.floor(index / 4),
      128,
      128,
      x - size / 2,
      y - size / 2,
      size,
      size,
    )
    return true
  }
  const i = props.indexOf(key)
  if (!sheet?.naturalWidth || i < 0) return false
  c.drawImage(
    sheet,
    128 * (i % 8),
    128 * Math.floor(i / 8),
    128,
    128,
    x - size * 0.5,
    y - size * 0.5,
    size,
    size,
  )
  return true
}
export function actorFrame(canvas, s, time) {
  if (s.version === 1) {
    canvas.drawPawn = undefined
    canvas.drawModel = undefined
    return
  }
  if (!attempt) start()
  if (actors) {
    try {
      if (!actors.update(time)) {
        actors.dispose()
        actors = null
      }
    } catch {
      actors.dispose()
      actors = null
    }
  }
  if (actors) {
    canvas.poseModes = new Map(
      s.players.map((p) => [
        p.id,
        s.phase === 'result'
          ? p.award?.gain
            ? 'win'
            : 'lose'
          : p.id === s.view?.speaker
            ? 'talk'
            : s.game === 'HELI'
              ? 'swim'
              : s.phase === 'play' && /^[BIEC]/.test(s.game)
                ? 'run'
                : 'idle',
      ]),
    )
  }
  canvas.drawPawn = actors ? pawn : undefined
  canvas.drawModel = actors?.paint
  const key = actors ? '3d' : 'lite'
  if (canvas.dataset.actors !== key) canvas.dataset.actors = key
}
export function buddy(c, p, x, y, size, t) {
  const i = buddies.indexOf(p.buddy)
  if (i < 0) return
  const a = sin(t * 3 + i)
  paintModel(c, 'A0' + (i + 1), x + size * 0.39, y - size * (0.22 + 0.1 * a), size * 0.67)
}
function oval(c, x, y, w, h, color) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fill()
}
function campfire(c, s, t, rect) {
  const { x, y, w, h, speaker, exposed } = rect
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.translate(x, y)
  const active = s.view?.stage === 'verdict' ? exposed : null
  const n = s.players.length
  const glow = c.createRadialGradient(w / 2, h * 0.51, 1, w / 2, h * 0.51, h * 0.54)
  glow.addColorStop(0, '#ff9e4cb8')
  glow.addColorStop(1, '#ffaf2600')
  c.fillStyle = glow
  c.fillRect(0, 0, w, h)
  const code = s.game
  for (let i = 0; i < n; i++) {
    const p = s.players[i],
      a = (2 * Math.PI * i) / n
    const escape = p.id === active ? (sin(a) >= 0 ? 1 : -1) * w * 0.65 * (rect.escape || 0) : 0
    const u = w / 2 + w * 0.34 * sin(a) + escape,
      v = h * 0.49 + h * 0.34 * cos(a)
    const talk = p.id === speaker,
      jump = talk ? 16 * abs(sin(t * 5)) : 3 * sin(t * 3 + i)
    if (active === p.id) {
      for (let j = 0; j < 5; j++)
        oval(
          c,
          u - Math.sign(escape) * (16 + j * 17),
          v + 39 + 4 * sin(j + t * 8),
          18 - j * 3,
          2,
          '#b5ecff',
        )
      paintModel(c, 'canoe', u, v + 21, 111)
    } else if (code === 'S01') {
      const f = ['vote', 'revote'].includes(s.view?.stage) ? (t * 0.62) % 1 : 0
      paintModel(
        c,
        'shell',
        u + (w * 0.5 - u) * f + 25 * (1 - f),
        v + (h * 0.5 - v) * f + (17 - jump) * (1 - f),
        51 - f * 15,
      )
    }
    if (talk)
      for (let j = -1; j <= 1; j++)
        oval(c, u + 27 + j * 9, max(7, v - 37 - jump) - 3 * sin(t * 7 + j), 3.6, 3.6, '#ffec84')
  }
  for (let i = 0; i < 10; i++) {
    const f = (t * 0.6 + i / 10) % 1
    oval(
      c,
      w * 0.5 + sin(i * 3 + t) * 19,
      h * 0.6 - h * 0.39 * f,
      3 * (1 - f),
      4 * (1 - f),
      '#ffd734',
    )
  }
  const action = code === 'S03' && s.view?.stage === 'verdict' ? 'chest' : 'salon' + code
  paintModel(c, action, w / 2, h * 0.49, h * 0.46 + sin(t * 6) * 4)
  c.restore()
}
export function draw3D(canvas, s, t) {
  if (s.version === 1) return
  const time = reduced() ? 0 : t
  actorFrame(canvas, s, time)
  const c = canvas.getContext('2d'),
    v = s.view
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  if (s.game?.startsWith('S')) {
    if (canvas.camp) campfire(c, s, time, canvas.camp)
    else paintModel(c, 'salon' + s.game, 48, 44, 69)
  }
  // Illuminate the telegraphed zones without covering the play surface or HUD.
  if (s.game === 'B02' && v?.zones) {
    if (canvas.width === 660) {
      for (const d of [-1, 1]) {
        const x = 330 + d * 176
        paintModel(c, 'tentacle', x, 109 + sin(time * 4 + d) * 6, 92)
      }
    } else {
      for (const d of [-1, 1]) {
        paintModel(c, 'tentacle', 480 + d * 252, 90 + sin(time * 4 + d) * 8, 158)
      }
    }
  }
  c.restore()
}
