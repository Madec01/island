import './map.css'
import portraitURL from './portrait.webp?url'
import anchors from './anchors.json'

// Heights and control rectangles use CSS pixels. Mobile never scales TV labels.
const camera = new Image()
const controls = new WeakMap()
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const slots = {
  jungle: [0.175, 0],
  volcan: [0.465, 0],
  temple: [0.765, 0],
  camp: [0.15, 1],
  pirate: [0.5, 1],
  grotte: [0.85, 1],
  sable: [0.17, 2],
  plage: [0.5, 2],
  epave: [0.83, 2],
}
export function pinTag(p) {
  const tag = p.tag?.replace(/^⚠\s*/, '') || ''
  const trace = p.offers?.some((o) => o.label.startsWith('Explorer'))
  return (p.danger ? '⚠ ' : '') + (trace ? 'Explorer' : tag || 'Sac')
}
export function touchLayout(canvas, s) {
  if (!camera.src) camera.src = portraitURL
  const w = canvas.clientWidth || 330,
    h = canvas.clientHeight || 340
  const ratio = Math.min(2.5, Math.max(2, devicePixelRatio || 1), 1100 / Math.max(w, h))
  const width = Math.round(w * ratio),
    height = Math.round(h * ratio)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  if (!canvas.dataset.board) canvas.dataset.board = 'lite'
  const side = Math.min(w * 1.04, h * 1.45),
    y = 0.46 * h
  const bw = clamp(w * 0.26, 52, 109),
    bh = clamp(h * 0.154, 48, 64)
  const top = clamp(y - side * 0.34, bh / 2 + 6, h * 0.25)
  const bottom = clamp(
    y + side * 0.315,
    top + 2 * (bh + 5),
    h - bh / 2 - Math.min(72, Math.max(49, h * 0.2)),
  )
  const pins = (s.places || []).map((p) => {
    const [f, row] = slots[p.id]
    const x = s.final ? { plage: 0.18, camp: 0.5, epave: 0.82 }[p.id] * w : f * w
    const py = s.final ? h * 0.429 : [top, (top + bottom) * 0.5, bottom][row]
    return { p, x, y: py }
  })
  return { w, h, side, y, bw, bh, pins }
}
export function updatePins(canvas, s, { w, h, bw, bh, pins }) {
  let stored = controls.get(canvas)
  if (!['announce', 'choice', 'lock'].includes(s.phase)) {
    if (stored) {
      stored.layer.remove()
      controls.delete(canvas)
    }
    return
  }
  const interactive = Boolean(s.phase === 'choice' && s.me && !s.me.ready)
  const selected = (s.me && (canvas.dataset.selected || s.me.choice?.place)) || ''
  const key = JSON.stringify([w, h, s.final, interactive, s.places])
  if (stored?.key !== key) {
    stored?.layer.remove()
    const layer = document.createElement('div')
    layer.className = 'island-pins'
    const buttons = []
    for (const { p, x, y } of pins) {
      const b = document.createElement(interactive ? 'button' : 'div')
      b.className = 'island-pin' + (p.crack ? ' is-cracked' : '')
      const size = clamp(bw * 0.18, 12, 19)
      b.style.left = x + 'px'
      b.style.top = y + 'px'
      b.style.width = bw + 'px'
      b.style.height = bh + 'px'
      b.style.fontSize = size + 'px'
      const short = { camp: 'Camp', sable: 'Sable' }
      b.textContent = s.final ? 'Coffre' : short[p.id] || p.name
      const prize = document.createElement('span')
      if (p.gold && !p.masked) prize.className = 'island-gold'
      prize.textContent =
        p.masked || p.gold === null
          ? p.range || '4–30'
          : p.gold || (p.id === 'camp' ? (s.version === 2 ? 'Dépôt' : 'Bouée') : 'Objet')
      if (p.tag || p.danger) {
        const flag = document.createElement('small')
        flag.textContent = pinTag(p)
        b.classList.add('pin-tagged')
        b.append(flag)
      }
      b.append(prize)
      b.setAttribute(
        'aria-label',
        [
          s.final ? 'Coffre' : p.name,
          p.gold && !p.masked ? p.gold + ' pièces' : prize.textContent,
          p.tag || '',
          p.danger ? 'Sac exposé' : '',
          p.crack ? 'sol fissuré' : 'sol sûr',
        ].join(', '),
      )
      if (interactive) {
        b.type = 'button'
        b.dataset.place = p.id
        b.dataset.a = 'place' + p.id
        b.onclick = (e) => {
          e.stopPropagation()
          if (b.isConnected) canvas.onPlace?.(p.id)
        }
        if (s.final) {
          // Extend the same hit area down onto the physical chest.
          const zone = document.createElement('i')
          zone.style.cssText =
            'position:absolute;left:0;top:100%;width:100%;height:' + Math.max(36, h * 0.17) + 'px'
          b.append(zone)
        }
      }
      buttons.push(b)
      layer.append(b)
    }
    canvas.after(layer)
    stored = { layer, key, buttons }
    controls.set(canvas, stored)
  }
  if (stored.selected !== selected) {
    stored.buttons.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(pins[i].p.id === selected)),
    )
    stored.selected = selected
  }
}

export function sea(c, s, layout, clock, stage, { oval, line, relief }) {
  const { w, h, y, side } = layout,
    x = w / 2,
    scale = side / 512
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, ['#117eb9', '#205b93', '#ea7770'][stage])
  g.addColorStop(0.36, '#21d7d1')
  g.addColorStop(0.6, '#13c9d0')
  g.addColorStop(1, ['#0078ab', '#115687', '#3e4891'][stage])
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 90; i++) {
    const u = ((i * 47 + clock * 3) % (w + 20)) - 10,
      v = ((i * 23.1) % h) + 2 * Math.sin(clock + i)
    oval(c, u, v, 4 + Math.sin(clock * 2 + i) * 2, 0.85, '#d7fffa55')
  }
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.translate(-256, -256)
  for (let k = 2; k >= 0; k--) {
    c.beginPath()
    anchors.coast.forEach(([a, b], i) => {
      const fx = 1.01 + k * 0.038 + 0.008 * Math.sin(i + clock * 3)
      c.lineTo(256 + (a - 640) * 0.441 * fx, 262 + (b - 385) * 0.633 * fx)
    })
    c.closePath()
    c.fillStyle = ['#007c9a', '#befff1', '#6ff7df80'][k]
    c.fill()
  }
  const live = s.version === 2 && relief?.(c, clock, c.canvas, stage, true)
  if (!live && camera.naturalWidth) c.drawImage(camera, 0, 0, 512, 512)
  for (let i = 0; i < 8; i++) {
    const f = (clock * 0.51 + i / 8) % 1
    c.globalAlpha = 0.54 * (1 - f)
    oval(
      c,
      198 + 30 * f * f + Math.sin(i * 4 + f * 3) * 4,
      134 - f * 90,
      6 + 9 * f,
      7 + 10 * f,
      stage === 2 ? '#674153' : '#fff5ce',
    )
  }
  c.globalAlpha = 1
  if (stage === 2) {
    c.fillStyle = '#ff6c301f'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 15; i++) {
      const f = (clock * 0.8 + i / 15) % 1
      oval(
        c,
        198 + Math.sin(i * 22) * 48 * f,
        136 - 170 * f + 182 * f * f,
        2,
        3,
        i % 2 ? '#ff3e00' : '#ffce17',
      )
    }
  }
  for (let i = 0; i < 7; i++) {
    const f = (i / 7 + clock * 0.9) % 1
    line(c, [264 + 3 * i, 186 + 30 * f, 264 + 3 * i, 192 + 30 * f], '#e8ffffbb', 2)
  }
  for (let i = 0; i < 3; i++) {
    const u = ((clock * 16 + i * 162) % 550) - 18,
      v = 56 + i * 14 + 6 * Math.cos(clock + i),
      a = 4 * Math.sin(clock * 4 + i)
    line(c, [u - 6, v - a, u, v, u + 6, v - a - 1], '#fff4d8', 2)
  }
  for (let i = 0; i < 2; i++) {
    const u = 165 + 65 * i + 12 * Math.sin(clock + i),
      v = 372 + 2 * Math.cos(clock * 9)
    oval(c, u, v, 7, 5, '#e12a1e')
    for (const d of [-1, 1]) oval(c, u + 8 * d, v - 4, 3, 3, '#ef3c0e')
  }
  if (s.sunken === 'epave') {
    for (let i = 0; i < 7; i++)
      oval(c, 432, 352 + 8 * i, 56 + Math.sin(clock + i) * 6, 8, '#04799cbb')
  }
  c.restore()
}
