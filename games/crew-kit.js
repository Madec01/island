import { avatar } from './common.js'

export const ids = (c) => c.players.map((p) => p.id),
  name = (c, id) => c.players.find((p) => p.id === id)?.name || '',
  at = (list, i) => list[i % list.length],
  choose = (c, list) => list[Math.floor(c.random() * list.length)],
  clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x)),
  index = (n, count) => Number.isInteger(n) && n >= 0 && n < count,
  point = (a) => [a.x, a.y].every((x) => Number.isFinite(x) && x >= 0 && x <= 1),
  mapPlayers = (c, fn) => Object.fromEntries(ids(c).map((id, i) => [id, fn(id, i)]))
export function teamScore(c, team, value) {
  for (const id of team) c.scores[id] = value
}
export function commonScore(c, win) {
  teamScore(c, ids(c), Number(win))
}
export function flash(c, id, icon) {
  c.state.pub.signs[id] = [icon, c.t]
}

// Conserver seulement les deux dernières positions reçues. Le score, les signaux
// de danger et les téléportations utilisent toujours le dernier état serveur.
export function smooth(history, canvas, view, t) {
  let pair = history.get(canvas)
  if (!pair || pair.now.t !== view.t) {
    pair = { before: pair?.now, now: view }
    history.set(canvas, pair)
  }
  const prev = pair.before
  if (!prev || prev.t >= view.t || view.t - prev.t > 0.18) return view
  const factor = clamp((t - view.t) / (view.t - prev.t))
  if (factor >= 1) return view
  const pos = {}
  for (const [id, p] of Object.entries(view.pos)) {
    const q = prev.pos[id]
    pos[id] =
      q && Math.hypot(p.x - q.x, p.y - q.y) < 0.22
        ? { ...p, x: q.x + (p.x - q.x) * factor, y: q.y + (p.y - q.y) * factor }
        : p
  }
  return { ...view, pos }
}

export function challenge(code, title, rule, logic) {
  const history = new WeakMap()
  return {
    title,
    rule,
    code,
    min: code[0] === 'E' || code === 'F02' ? 4 : code[0] === 'B' ? 3 : 2,
    max: 8,
    even: ['E01', 'E04', 'E05', 'F01'].includes(code),
    init(c) {
      c.state.pub = { signs: {} }
      c.state.next = {}
      c.state.cool = {}
      logic.init(c, c.state.pub)
    },
    input(c, id, a) {
      if (!a || typeof a !== 'object' || !ids(c).includes(id) || c.t >= c.duration || c.state.done)
        return
      if (c.t < (c.state.cool[id] || 0) && a.k !== 'up') return
      c.state.cool[id] = c.t + 0.035
      logic.input(c, c.state.pub, id, a)
    },
    tick(c) {
      if (c.state.done) return
      for (const id of c.bots || []) {
        if ((c.state.next[id] || 0) > c.t) continue
        const lag = logic.bot(c, c.state.pub, id, (k, n, x, y) =>
          logic.input(c, c.state.pub, id, { k, n, x, y }),
        )
        c.state.next[id] = c.t + (lag || 0.5)
      }
      logic.tick(c, c.state.pub)
      for (const [id, sign] of Object.entries(c.state.pub.signs))
        if (c.t - sign[1] > 1) delete c.state.pub.signs[id]
      if (c.t >= c.duration - 1e-6) c.state.done = true
    },
    view(c, id) {
      return {
        ...c.state.pub,
        t: c.t,
        duration: c.duration,
        hint: rule,
        ...logic.view(c, c.state.pub, id),
      }
    },
    render(canvas, v, players, id, t) {
      const g = canvas.getContext('2d')
      g.save()
      g.setTransform(canvas.width / 960, 0, 0, canvas.height / 540, 0, 0)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.lineCap = 'round'
      g.lineJoin = 'round'
      const time = Number.isFinite(t) ? t : v.t
      logic.draw(g, logic.map ? smooth(history, canvas, v, time) : v, players, id, time)
      g.restore()
    },
    controls(el, v, players, id, send) {
      const spec = logic.buttons(v, players, id)
      if (!spec) return
      const { items, cols = items.length, pad, hold, swipe } = spec
      const signature = JSON.stringify([code, items, cols, pad, hold, swipe])
      el._crewSend = send
      if (el.firstChild?.swiping) return
      if (el.firstChild?.signature === signature) {
        if (logic.map) logic.map(el.firstChild.pad, v, players, id)
        return
      }
      const grid = document.createElement('div')
      grid.signature = signature
      grid.style.cssText =
        'display:grid;width:100%;height:100%;min-height:156px;grid-template-columns:repeat(' +
        Math.max(1, cols) +
        ',minmax(0,1fr));grid-auto-rows:minmax(48px,1fr);gap:5px;touch-action:none'
      el.firstChild?.mask?.()
      el.replaceChildren(grid)
      for (const [text, k, n, on, span] of items) {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = text
        b.disabled = !k
        b.style.cssText =
          'position:relative;margin:0;padding:3px;white-space:normal;overflow-wrap:anywhere;line-height:1.04;font-size:' +
          (text.length > 13 ? 16 : 21) +
          'px;font-weight:850;font-family:inherit;min-width:0;min-height:48px;height:auto;touch-action:none;user-select:none;grid-column:span ' +
          (span || 1) +
          ';border-radius:16px;border:2px solid #fff7;box-shadow:inset 0 -4px 0 #04284644;background:' +
          (on ? '#ffd352;color:#17233c' : k ? '#136579;color:white' : '#173249;color:#c3edf8')
        grid.append(b)
        if (k === 'bucket') {
          b.style.gridColumn = '4'
          b.style.gridRow = '1 / 3'
        }
        if (k === 'zone' && on) {
          b.style.background = '#ba233f'
          b.style.color = 'white'
        }
        if (k === 'peek') {
          // Aucun aller-retour réseau pour retourner la carte. Elle ne figure dans
          // le DOM que tant que le doigt reste appuyé.
          const hide = () => {
            b.textContent = text
            b.style.background = '#136579'
            b.style.color = 'white'
            window.removeEventListener('blur', hide)
            document.removeEventListener('visibilitychange', hide)
          }
          b.oncontextmenu = (e) => e.preventDefault()
          b.onpointerdown = (e) => {
            if (!e.isPrimary) return
            e.preventDefault()
            b.setPointerCapture(e.pointerId)
            b.textContent = v.card
            b.style.background = '#ffd352'
            b.style.color = '#17233c'
            window.addEventListener('blur', hide)
            document.addEventListener('visibilitychange', hide)
          }
          b.onpointerup = b.onpointercancel = b.onlostpointercapture = hide
          grid.mask = hide
          continue
        }
        let surface = b
        if (k === pad && logic.map) {
          const inset = document.createElement('canvas')
          inset.width = 480
          inset.height = 280
          inset.style.cssText =
            'position:absolute;inset:5px 8px 30px;width:calc(100% - 16px);height:calc(100% - 35px);object-fit:fill;pointer-events:none;border-radius:12px'
          const caption = document.createElement('span')
          caption.textContent = text
          caption.style.cssText =
            'position:absolute;inset:auto 0 7px;font-size:17px;pointer-events:none'
          surface = inset
          b.replaceChildren(inset, caption)
          grid.pad = inset.getContext('2d')
          logic.map(grid.pad, v, players, id)
        }
        let geometry,
          active = false,
          sy = 0,
          last = -1e3
        function emit(e, kind) {
          if (kind === 'down') geometry = surface.getBoundingClientRect()
          const box = geometry
          const x = clamp((e.clientX - box.left) / box.width),
            y = clamp((e.clientY - box.top) / box.height)
          const now = performance.now()
          if (kind === 'move' && now - last < 48) return
          last = now
          if (k === swipe) {
            if (kind === 'down') {
              sy = e.clientY
              grid.swiping = true
            }
            if (kind === 'up') grid.swiping = false
            if (sy - e.clientY < 32) return
            grid.swiping = false
            active = false
          }
          const beam = k === pad && spec.longPress
          el._crewSend({
            k: (beam || k === hold) && kind === 'up' ? 'up' : k,
            n,
            x,
            y,
            beam,
          })
          if (k === pad) {
            surface.style.backgroundImage =
              'radial-gradient(circle at ' +
              x * 100 +
              '% ' +
              y * 100 +
              '%,#ffb42c 0 15px,#ffffff40 16px 21px,transparent 22px)'
          }
        }
        b.onpointerdown = (e) => {
          if (!e.isPrimary || !k) return
          if (localStorage.buzz === 'yes') navigator.vibrate?.(12)
          e.preventDefault()
          b.setPointerCapture(e.pointerId)
          active = true
          b.style.filter = 'brightness(1.34)'
          emit(e, 'down')
        }
        b.onpointermove = (e) => {
          if (active && e.isPrimary && (k === pad || k === swipe)) emit(e, 'move')
        }
        b.onpointerup =
          b.onpointercancel =
          b.onlostpointercapture =
            (e) => {
              if (!e.isPrimary) return
              if (active && (k === pad || k === hold || k === swipe)) emit(e, 'up')
              active = false
              b.style.filter = ''
            }
      }
    },
    cleanup(c) {
      c.state = {}
    },
  }
}

export const ink = '#102846',
  gold = '#ffd455',
  cream = '#fff4d8',
  mint = '#55efbf',
  hot = '#fa5264',
  colors = ['#48e2ca', '#ff914f', '#ffce46', '#d89bff'],
  marks = ['◆', '●', '▲', '■']
export function box(g, x, y, w, h, fill, r = 14) {
  g.fillStyle = fill
  g.beginPath()
  if (g.roundRect) g.roundRect(x, y, w, h, r)
  else g.rect(x, y, w, h)
  g.fill()
}
export function oval(g, x, y, rx, ry, fill) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
}
export function path(g, points, color, w = 0) {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  if (w) {
    g.strokeStyle = color
    g.lineWidth = w
    g.stroke()
  } else {
    g.fillStyle = color
    g.fill()
  }
}
export function label(g, text, x, y, size = 32, fill = 'white', border = true, max = 940) {
  g.font = '900 ' + size + 'px "Fredoka",system-ui,sans-serif'
  if (border) {
    g.strokeStyle = ink
    g.lineWidth = 5
    g.strokeText(text, x, y, max)
  }
  g.fillStyle = fill
  g.fillText(text, x, y, max)
}
// Les signaux restent lisibles sur les appareils sans WebGL. Les modèles ne
// sont demandés qu’au moment de dessiner un symbole déjà présent dans la vue.
const toys = {
  '🪨': 'teamRock',
  '🥕': 'teamCarrot',
  '🍄': 'teamMushroom',
  '🌽': 'teamCorn',
  '🍅': 'teamTomato',
  '🥑': 'teamAvocado',
  '🧀': 'teamCheese',
  '🍌': 'teamBanana',
  '🎯': 'teamTarget',
  '🔒': 'teamLock',
  '🏴‍☠️': 'teamFlag',
  '🎙️': 'teamMic',
  '💰': 'teamLoot',
  '💎': 'teamGem',
}
export function icon(g, text, x, y, size = 48) {
  const model = toys[text]
  if (model && g.canvas?.drawModel?.(g, model, x, y, size * 1.34)) return
  g.fillStyle = cream
  g.font = size + 'px "Apple Color Emoji","Noto Color Emoji",sans-serif'
  g.fillText(text, x, y)
}
export function player(g, v, players, id, x, y, size, me) {
  const pl = players.find((p) => p.id === id)
  if (!pl) return
  oval(g, x, y + size * 0.39, size * 0.51, size * 0.17, '#08244766')
  if (me === id) {
    oval(g, x, y, size * 0.58, size * 0.58, gold)
    path(
      g,
      [
        [x - 10, y - size * 0.9],
        [x + 10, y - size * 0.9],
        [x, y - size * 0.65],
      ],
      gold,
    )
  }
  avatar(g, pl, x, y, size)
  const s = v.signs[id]
  if (s && v.t - s[1] < 0.9)
    icon(g, s[0], x + size * 0.37, y - size * (0.45 + (v.t - s[1]) * 0.35), size * 0.55)
}
export function scene(g, t, sky = '#45b7e7', sea = '#087884') {
  const grad = g.createLinearGradient(0, 0, 0, 540)
  grad.addColorStop(0, sky)
  grad.addColorStop(1, sea)
  g.fillStyle = grad
  g.fillRect(0, 0, 960, 540)
  for (let i = 0; i < 96; i++) {
    const x = ((i * 163 + t * (8 + (i % 4)) * 2) % 1040) - 40,
      y = (i * 53) % 540
    oval(g, x, y + Math.sin(i + t * 2) * 4, 6 + (i % 20), 1 + (i % 3), '#ffffff25')
  }
}
export function meter(g, text, val, goal, x = 180, y = 15, w = 600, color = mint) {
  box(g, x, y, w, 54, ink, 23)
  box(g, x + 5, y + 5, (w - 10) * clamp(val / goal), 44, color, 18)
  label(g, text, x + w / 2, y + 26, 31, cream, true, w - 18)
}
