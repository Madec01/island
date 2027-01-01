import { renderMobile, directInput } from './solo-mobile.js'
import {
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
  prop,
} from './solo-draw.js'
import { avatar } from './common.js'

import { slalom, cargo } from './arcade.js'
export const games = {}
const latency = (c, id) => (c.bots.includes(id) ? 0 : clamp(c.latency || 0, 0, 0.15))
const unit = (x) => Number.isFinite(x) && x >= 0 && x <= 1
const rand = (c, n) => Math.floor(c.random() * n)
const slice = (c, n) => min(n - 1, Math.floor((c.t * n) / c.duration))
const phase = (c, n) => (c.t * n) / c.duration - slice(c, n)
const map = (c, fn) => Object.fromEntries(c.players.map((p, i) => [p.id, fn(p.id, i)]))
const each = (c, fn) => c.players.forEach(({ id }, i) => fn(c.state.p[id], id, i))
const add = (c, id, x = 1) => (c.scores[id] = max(0, c.scores[id] + x))
function labels(g, v, ps, id) {
  const n = ps.length,
    w = 948 / n
  ps.forEach((p, i) => {
    const x = 6 + w * i
    rect(g, x, 482, w - 4, 52, p.id === id ? '#ffd767' : '#0a2b42f2', 14)
    avatar(g, p, x + 24, 508, 36)
    const color = p.id === id ? ink : 'white',
      cx = x + 44 + (w - 52) / 2
    text(g, p.name, cx, 497, 17, color, false, w - 53)
    text(g, v.scores[p.id], cx, 519, 22, color, false, w - 53)
  })
}
function controls(el, buttons, pad, id, send, readout) {
  el._soloSend = send
  const emit = (a) => el._soloSend(a)
  let key = JSON.stringify([buttons, pad, id])
  if (el.firstChild?.soloKey !== key) {
    el.replaceChildren()
    const box = document.createElement('div')
    box.style.cssText =
      'display:flex;gap:8px;align-items:stretch;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none'
    box.soloKey = key
    el.append(box)
    function button(label) {
      const b = document.createElement('button')
      b.style.cssText =
        'position:relative;touch-action:none;overflow:hidden;padding:3px;flex:1;min-width:48px;min-height:48px;height:100%;margin:0;white-space:normal;box-shadow:inset 0 -4px 0 #04284644;border:2px solid #fff7;font-size:clamp(16px,5vw,25px);border-radius:20px;line-height:1.15;background:#ffda69;color:#142e42;font-weight:900'
      b.type = 'button'
      b.textContent = label
      box.append(b)
      return b
    }
    if (pad) {
      const b = button(pad)
      b.style.flex = buttons.length ? '2' : '1'
      b.style.background = 'linear-gradient(135deg,#056a79,#083d59)'
      b.style.color = 'white'
      const dot = document.createElement('span')
      dot.style.cssText =
        'position:absolute;width:37px;height:37px;border:4px solid white;border-radius:50%;background:#fd5;transform:translate(-50%,-50%);pointer-events:none;opacity:0'
      b.append(dot)
      let geometry,
        finger = null,
        start,
        last = -1e9
      function coord(e) {
        let r = geometry
        return {
          x: clamp((e.clientX - r.left) / r.width),
          y: clamp((e.clientY - r.top) / r.height),
        }
      }
      function gesture(e, kind) {
        if (finger !== e.pointerId) return
        const a = coord(e)
        dot.style.cssText +=
          ';left:' + a.x * 100 + '%;top:' + a.y * 100 + '%;opacity:' + (kind === 'up' ? 0.3 : 1)
        if (id === 'I04') {
          if (kind === 'up')
            emit({
              x: clamp(0.5 + (start.x - a.x)),
              y: clamp(0.5 + (start.y - a.y) * 0.65),
            })
          else {
            const dx = a.x - start.x,
              dy = a.y - start.y
            el._soloCanvas && (el._soloCanvas.previewShot = [-2 * dx, -1.3 * dy])
            const arrow = ['←', '↖', '↑', '↗', '→', '↘', '↓', '↙'][
              (Math.round((Math.atan2(dy * 0.65, dx) * 4) / Math.PI) + 8) % 8
            ]
            b.firstChild.nodeValue =
              kind === 'down'
                ? 'Tire puis relâche'
                : arrow + '  ' + Math.round(min(1, Math.hypot(dx * 2, dy * 1.3)) * 100) + ' %'
          }
        } else if (kind !== 'move' || e.timeStamp - last >= 38) {
          last = e.timeStamp
          emit(a)
        }
      }
      b.onpointerdown = (e) => {
        if (finger !== null) return
        geometry = b.getBoundingClientRect()
        finger = e.pointerId
        b.setPointerCapture(finger)
        start = coord(e)
        gesture(e, 'down')
      }
      b.onpointermove = (e) => gesture(e, 'move')
      b.onpointercancel = () => {
        finger = null
        if (el._soloCanvas) el._soloCanvas.previewShot = null
      }
      b.onpointerup = (e) => {
        if (finger === e.pointerId) {
          gesture(e, 'up')
          finger = null
          if (el._soloCanvas) el._soloCanvas.previewShot = null
          b.firstChild.nodeValue = pad
        }
      }
    }
    buttons.forEach((s, k) => {
      const b = button(s)
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId)
        b.style.background = '#6efbcf'
        emit({ k })
      }
      b.onlostpointercapture = () => {
        b.style.background = '#ffda69'
      }
      if (id === 'I08') b.onpointercancel = b.onpointerup = () => emit({ k: 1 })
    })
  }
  if (readout) el.firstChild.lastChild.textContent = readout
}
function register(id, title, rule, impl) {
  const code = id
  games[id] = {
    title,
    rule,
    code: id,
    min: 2,
    max: 8,
    init(c) {
      c.state.p = map(c, impl.player || (() => ({})))
      impl.init?.(c, c.state)
    },
    input(c, p, a) {
      if (
        !c.state.ended &&
        a &&
        typeof a === 'object' &&
        Object.hasOwn(c.state.p, p) &&
        c.t < c.duration
      )
        impl.input(c, p, a, c.state.p[p], c.state)
    },
    tick(c) {
      const s = c.state
      if (s.ended) return
      impl.pre?.(c, s)
      for (const p of c.bots) {
        const a = impl.bot(c, p, s.p[p], s)
        if (a) impl.input(c, p, a, s.p[p], s)
      }
      impl.tick?.(c, s)
      if (c.t >= c.duration - 1e-6) s.ended = true
    },
    view(c, p) {
      return {
        hint: rule,
        t: c.t,
        duration: c.duration,
        scores: c.scores,
        ...impl.view(c, p, c.state),
      }
    },
    render(canvas, v, players, id, t) {
      if (impl.render) return impl.render(canvas, v, players, id)
      if (canvas.dataset?.mobile === '1' && id) {
        renderMobile(code, canvas, v, players, id, Number.isFinite(t) ? t : v.t)
        return
      }
      if (canvas.width === 660 && canvas.height === 600) {
        canvas.width = 960
        canvas.height = 540
      }
      const g = canvas.getContext('2d')
      g.save()
      g.setTransform(canvas.width / 960, 0, 0, canvas.height / 540, 0, 0)
      impl.draw(g, v, players, id, Number.isFinite(t) ? t : v.t)
      labels(g, v, players, id)
      g.restore()
    },
    controls(el, v, players, p, send) {
      if (!impl.render) directInput(id, el, send, v)
      controls(el, impl.buttons || [], impl.pad, id, send, impl.readout?.(v, p))
      if (id === 'I05') {
        Array.from(el.firstChild.children).forEach((button, i) => {
          button.style.color = ink
          button.style.background = v.lit === i ? '#fffbe1' : dyes[i]
          button.style.fontSize = '32px'
          button.style.boxShadow =
            v.lit === i ? 'inset 0 0 0 6px ' + dyes[i] : 'inset 0 -5px 0 #04284644'
        })
      }
      if (id === 'I06')
        el.firstChild.firstChild.textContent =
          v.waves[0] - v.t < 0.65 ? '↑  MAINTENANT !' : '↑  Sauter'
    },
  }
}
function lanes(ps, id, draw) {
  const list = id ? ps.filter((p) => p.id === id) : ps
  const w = 940 / list.length
  list.forEach((p, i) => draw(p, 10 + w * i, w))
}
function moveX(c, id, a, p) {
  if (unit(a.x)) p.aim = a.x
}
function drift(c, s) {
  each(c, (p) => {
    p.x += clamp(p.aim - p.x, -2.5 * c.dt, 2.5 * c.dt)
  })
}
function fall(c, s, heli) {
  drift(c, s)
  if (s.next <= c.t && c.t + s.speed <= c.duration - (heli ? 2 : 0)) {
    const type = heli ? rand(c, 3) : [1, 1, 1, 1, 3, -2, -2][rand(c, 7)]
    s.items.push({
      x: 0.11 + c.random() * 0.78,
      at: c.t + s.speed,
      type,
      life: s.speed,
    })
    s.speed = 1.95 - (0.9 * c.t) / c.duration
    s.next = c.t + (heli ? min(1.29, (c.duration - 4.7) / 24) : 1.06 - (0.51 * c.t) / c.duration)
  }
  while (s.items[0]?.at <= c.t) {
    const drop = s.items.shift()
    each(c, (p, id) => {
      const hit = abs(p.x - drop.x) < (heli ? 0.185 : 0.155)
      if (heli) {
        if (hit) p.slip = c.t
        else {
          p.safe++
          c.scores[id] = min(6, Math.floor(p.safe / 4))
        }
      } else if (hit) add(c, id, drop.type)
      if (hit) {
        p.at = c.t
        p.last = heli ? 'Aïe !' : drop.type > 0 ? '+' + drop.type : '−2'
      }
    })
  }
}
function falling(heli) {
  return {
    pad: heli ? '←   Esquive   →' : '←   Déplace ton panier   →',
    player: () => ({ x: 0.5, aim: 0.5, safe: 0, slip: -9, at: -9 }),
    init(c, s) {
      s.items = []
      s.speed = 2
      s.next = 0.05
    },
    input: moveX,
    tick(c, s) {
      fall(c, s, heli)
    },
    bot(c, id, p, s) {
      const d = s.items[0]
      if (d && d.at - c.t < 0.75 && c.random() < 0.13)
        return {
          x: heli || d.type < 0 ? (d.x > 0.5 ? 0.14 : 0.86) : clamp(d.x + c.random() * 0.4 - 0.2),
        }
    },
    view(c, id, s) {
      return { items: s.items, p: s.p }
    },
    draw(g, v, ps, id, t) {
      if (heli) {
        sky(g, t, '#a94e76', '#ffaa64', '#135b79', 385)
        const sink = clamp(v.t / v.duration)
        g.save()
        g.beginPath()
        g.rect(0, 0, 960, 386)
        g.clip()
        volcano(g, 780, 385 + 208 * sink ** 3, 0.9, t, 0.6 + 0.4 * sink)
        g.restore()

        for (let i = 0; i < 14; i++) oval(g, 453 + 36 * i, 386 + 5 * sin(t + i), 27, 5, '#c7ffff99')
        helicopter(g, t)
        line(g, 60, 117, 900, 117, 7, ink)
        line(g, 480 + sin(t * 0.72) * 21, 94 + sin(t * 4) * 4, 480, 117, 8, ink)
      } else {
        sky(g, t, '#28b9da', '#ffecab', '#19a4ab', 275)
        oval(g, 480, 514, 850, 132, '#ffdc90')
        for (let i = -1; i < 12; i++) {
          oval(g, 40 + i * 95, 0, 81, 56 + sin(t + i) * 8, i % 2 ? '#158454' : '#0b6551')
          if (i % 2) oval(g, 40 + i * 95, 26, 30, 31, '#449c4f')
        }
      }
      lanes(ps, id, (pl, x, w) => {
        const p = v.p[pl.id],
          X = (f) => x + w * (0.1 + 0.8 * f),
          z = X(p.x),
          size = min(w * 0.38, 69)
        const last =
          heli && pl.id === ps.reduce((a, b) => (v.p[a.id].safe <= v.p[b.id].safe ? a : b)).id
        const rise = clamp((2 - (v.duration - v.t) - (last ? 0.6 : 0)) / 1.32)
        const y = heli ? mix(346 + 60 * clamp(1 - (v.t - p.slip)), 158, rise) : 387
        rect(g, x + 3, heli ? 117 : 56, w - 6, heli ? 355 : 416, '#06284333', 20)
        if (heli) {
          line(g, x + w / 2, 117, z, y, 6, '#724126')
          line(g, x + w / 2, 117, z, y, 3, '#edc56a')
          rect(g, x + 10, 447, w - 20, 14, ink, 7)
          rect(g, x + 10, 447, (w - 20) * min(1, p.safe / 24), 14, '#69ffad', 7)
        }
        avatar(g, pl, z, heli ? y : y + 43, size)
        if (!heli) basket(g, z, y, min(w * 0.33, 76))
        if (p.at > v.t - 0.46) text(g, p.last, z, y - 54, 31)
        for (const d of v.items) {
          const q = clamp((d.at - clamp(t, v.t, v.t + 0.13)) / d.life)
          const yy = mix(y, heli ? 128 : 60, q)
          if (heli) icon(g, ['🪵', '🪨', '🔥'][d.type], X(d.x), yy, min(53, w * 0.26))
          else coconut(g, X(d.x), yy, min(58, w * 0.33), d.type, t)
        }
        if (last && v.duration - v.t < 2) {
          icon(g, '🌿', z - 15, y - 20, 31)
          icon(g, '🦀', z + 16, y - 21, 32)
        }
      })
    },
  }
}
register(
  'I01',
  'Coco Panique',
  'Glisse le panier sous les noix de coco. Évite les bombes !',
  falling(false),
)
register(
  'HELI',
  'Le dernier hélicoptère',
  'Glisse sur la corde et évite les débris. 4 esquives = 1 pièce, jusqu’à 6 !',
  falling(true),
)
register(
  'I02',
  'Crabe Express',
  'Alterne gauche et droite pour courir. Trois sprints, une seule distance !',
  {
    buttons: ['← Gauche', 'Droite →'],
    player: () => ({ last: -2, side: null, x: 0 }),
    pre(c, s) {
      if (s.round !== slice(c, 3)) {
        s.round = slice(c, 3)
        each(c, (p) => {
          p.x = 0
          p.side = null
        })
      }
    },
    input(c, id, { k }, p) {
      if ((k === 0 || k === 1) && p.side !== k && c.t - p.last >= 0.149) {
        p.side = k
        p.last = c.t
        p.x++
        add(c, id)
      }
    },
    bot(c, id, p) {
      if (c.random() < 0.3) return { k: p.side ? 0 : 1 }
    },
    view(c, id, s) {
      return { p: s.p, round: s.round ?? 0 }
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#38b4e1', '#d6ffff', '#22c6cc', 90)
      rect(g, 0, 131, 960, 410, '#edc981', 0)
      for (let i = 0; i < 34; i++) oval(g, i * 31, 134 + 5 * sin(i + t), 35, 8, '#fff6dd')
      const h = 322 / ps.length
      ps.forEach((pl, i) => {
        const p = v.p[pl.id],
          y = 150 + h * (i + 0.5),
          x = 54 + (p.x / (v.duration / 3)) * 123
        rect(g, 20, y - h / 2, 920, h - 3, i % 2 ? '#ffffff34' : '#cd873338', h / 2)
        line(g, 50, y, x, y, 6, pl.color)
        avatar(g, pl, x, y + 3 * sin(13 * t) * clamp(1 - (v.t - p.last) * 2), min(h * 0.88, 62))
        icon(g, '🦀', x + 40, y + sin(t * 12 + i) * 2, min(33, h * 0.78))
      })
      tag(g, 480, 45, 'Sprint ' + (v.round + 1) + ' / 3')
      icon(g, '🏁', 919, 100, 54)
    },
  },
)
register(
  'I03',
  'Ça mord !',
  'Touche quand le bouchon plonge complètement. Trop tôt, le poisson file !',
  {
    buttons: ['🎣  Ferrer'],
    player: () => ({ hit: -1, miss: -1 }),
    pre(c, s) {
      if (slice(c, 9) !== s.r) {
        s.r = slice(c, 9)
        s.at = c.t + (c.duration / 9) * (0.44 + c.random() * 0.32)
        s.kg = rand(c, 5) + 1
      }
    },
    input(c, id, a, p, s) {
      if (a.k !== 0 || s.r == null || p.hit === s.r || p.miss === s.r) return
      if (c.t >= s.at && c.t < s.at + 0.89 + latency(c, id)) {
        add(c, id, s.kg)
        p.hit = s.r
        p.reaction = Math.round(max(0, c.t - s.at - latency(c, id)) * 1000)
      } else p.miss = s.r
    },
    bot(c, id, p, s) {
      if ((c.t > s.at + 0.35 && c.random() < 0.18) || c.random() < 0.003) return { k: 0 }
    },
    view(c, id, s) {
      return {
        p: s.p,
        r: s.r ?? -1,
        kg: s.kg ?? 1,
        bite: c.t >= s.at && c.t < s.at + 0.89,
        done: c.t >= s.at + 0.89,
      }
    },
    readout(v, id) {
      return v.r >= 0 && v.p[id].hit === v.r
        ? '+' + v.kg + ' kg !'
        : v.r >= 0 && v.p[id].miss === v.r
          ? 'Décroché…'
          : v.bite
            ? 'MAINTENANT !'
            : '🎣  Ferrer'
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#8bc6f3', '#ffedef', '#078098', 248)
      const y = v.bite ? 354 : 222 + sin(t * 9) * 7 + 25 * max(0, sin(t * 6)) ** 6
      line(g, 321, 0, 480, y - 39, 4, ink)
      rect(g, 467, y - 60, 26, 120, '#fff7dd')
      rect(g, 467, y - 60, 26, 53, '#f14335')
      oval(g, 480, 250, 86, 13, '#c7ffff80')
      rect(g, 0, 250, 960, 290, '#08759b77', 0)
      icon(
        g,
        v.bite ? '🐟' : '🐠',
        v.bite ? 480 : 480 + sin(t * 2) * 224,
        v.bite ? 411 : 363 + sin(t * 3) * 20,
        79,
      )
      if (v.bite) text(g, 'FERRE !', 480, 153, 66, '#ffde68')
      tag(g, 480, 44, 'Lancer ' + (v.r + 1) + ' / 9   •   ' + v.kg + ' kg', 370)
      ps.forEach((pl, i) => {
        const p = v.p[pl.id],
          x = ((i + 0.5) * 960) / ps.length
        if (v.r >= 0 && (p.hit === v.r || p.miss === v.r))
          text(g, p.hit === v.r ? '+' + v.kg + ' kg' : 'Raté', x, 452, 23)
      })
    },
  },
)
const icePositions = (c, s) => {
  each(c, (p, id, i) => {
    const a = (tau * i) / c.players.length + s.r * 0.5
    Object.assign(p, {
      x: cos(a) * 0.63,
      y: sin(a) * 0.63,
      vx: 0,
      vy: 0,
      out: false,
      shot: null,
      by: null,
    })
  })
}
register(
  'I04',
  'Pingouins givrés',
  'Tire en arrière et relâche. Éjecte tes rivaux (+2) et reste sur la glace (+1) !',
  {
    pad: 'Tire comme un lance-pierre',
    init(c, s) {
      s.r = 0
      s.size = 1
      s.launched = false
      icePositions(c, s)
    },
    input(c, id, a, p, s) {
      if (!s.launched && unit(a.x) && unit(a.y)) p.shot = [2 * a.x - 1, 2 * a.y - 1]
    },
    bot(c, id, p, s) {
      if (!p.shot && c.random() < 0.04) {
        const other = c.players.filter((p) => p.id !== id)
        const target = s.p[other[rand(c, other.length)].id]
        return {
          x: clamp(0.5 + (target.x - p.x) * 0.39 + (c.random() - 0.5) * 0.4),
          y: clamp(0.5 + (target.y - p.y) * 0.39 + (c.random() - 0.5) * 0.4),
        }
      }
    },
    tick(c, s) {
      if (s.r !== slice(c, 6)) {
        s.r = slice(c, 6)
        s.size = 1 - s.r * 0.048
        s.launched = false
        s.shotDone = false
        icePositions(c, s)
      }
      const f = phase(c, 6)
      if (f < 0.61 || s.shotDone) return
      if (!s.launched) {
        each(c, (p) => {
          const [x, y] = p.shot || [0, 0],
            v = 2.4 / max(1, Math.hypot(x, y))
          p.vx = x * v
          p.vy = y * v
        })
        s.launched = true
      }
      // Substeps keep two head-on shots from crossing through one another.
      for (let k = 0; k < 4; k++) {
        each(c, (p, id, i) => {
          if (p.out) return
          p.x += (p.vx * c.dt) / 4
          p.y += (p.vy * c.dt) / 4
          p.vx *= 0.982
          p.vy *= 0.982
          for (let j = 0; j < i; j++) {
            const target = c.players[j].id,
              q = s.p[target]
            if (q.out) continue
            const dx = q.x - p.x,
              dy = q.y - p.y,
              r = Math.hypot(dx, dy)
            if (r >= 0.27 || !r) continue
            const nx = dx / r,
              ny = dy / r,
              d = (0.27 - r) / 2
            p.x -= nx * d
            p.y -= ny * d
            q.x += nx * d
            q.y += ny * d
            const impulse = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny
            if (impulse > 0) {
              p.vx -= nx * impulse
              q.vx += nx * impulse
              p.vy -= ny * impulse
              q.vy += ny * impulse
              p.by = target
              q.by = id
            }
          }
          if (Math.hypot(p.x, p.y) > s.size) {
            p.out = true
            if (p.by !== null) add(c, p.by, 2)
          }
        })
      }
      if (f >= 0.94) {
        each(c, (p, id) => {
          if (!p.out) add(c, id)
        })
        s.shotDone = true
      }
    },
    view(c, id, s) {
      return {
        r: s.r,
        size: s.size,
        launched: s.launched,
        left: max(0, ((0.61 - phase(c, 6)) * c.duration) / 6),
        p: map(c, (p) => {
          const { x, y, out } = s.p[p]
          return { x, y, out }
        }),
        shot: id ? s.p[id].shot : null,
      }
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#74a7eb', '#d8eafc', '#156599', 14)
      const scale = 210,
        r = v.size * scale
      oval(g, 480, 252, r + 4, r + 4, '#529bca')
      oval(g, 480, 240, r + 4, r + 4, '#ebffff')
      oval(g, 480, 240, r - 4, r - 4, '#aae5fc')
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * tau
        line(
          g,
          480 + r * cos(a),
          240 + r * sin(a),
          480 + r * 0.84 * cos(a + 0.08),
          240 + r * 0.84 * sin(a + 0.08),
          4,
          '#fff9',
        )
      }
      tag(g, 116, 43, 'Tir ' + (v.r + 1) + ' / 6', 190)
      tag(g, 830, 43, v.launched ? 'Glissade !' : v.left.toFixed(1) + ' s', 193)
      ps.forEach((pl) => {
        const p = v.p[pl.id],
          x = 480 + p.x * scale,
          y = 240 + p.y * scale
        if (p.out) icon(g, '💦', x, y, 54)
        else {
          if (pl.id === id && !v.launched && v.shot) {
            const X = x + v.shot[0] * 130,
              Y = y + v.shot[1] * 130
            line(g, x, y, X, Y, 9, '#fe6a39')
            oval(g, X, Y, 11, 11, '#fe6a39')
          }
          if (pl.id === id) oval(g, x, y, 35, 35, '#ffc635')
          prop(g, 'Ice', x, y, 81)
          avatar(g, pl, x, y, 52)
        }
      })
    },
  },
)
register(
  'I05',
  'Mémoire ancestrale',
  'Observe les statues puis rejoue la séquence. Série parfaite = 2 points bonus !',
  {
    buttons: glyphs,
    pre(c, s) {
      if (slice(c, 3) !== s.r) {
        s.r = slice(c, 3)
        s.seq = Array.from({ length: 4 + 2 * s.r }, () => rand(c, 4))
        each(c, (p) => Object.assign(p, { i: 0, right: 0, last: -9 }))
      }
      s.frame = (phase(c, 3) * c.duration) / 3 / 0.87
    },
    input(c, id, a, p, s) {
      if (
        !Number.isInteger(a.k) ||
        a.k < 0 ||
        a.k > 3 ||
        !s.seq ||
        s.frame < s.seq.length ||
        p.i >= s.seq.length ||
        c.t - p.last < 0.11
      )
        return
      p.last = c.t
      p.key = a.k
      if (s.seq[p.i++] === a.k) {
        add(c, id)
        p.right++
      }
      if (p.right === s.seq.length) add(c, id, 2)
    },
    bot(c, id, p, s) {
      if (c.t - p.last > 0.42 && c.random() < 0.21)
        return { k: c.random() < 0.68 ? s.seq[p.i] : rand(c, 4) }
    },
    view(c, id, s) {
      const show = s.seq && s.frame < s.seq.length
      return {
        r: s.r ?? 0,
        n: s.seq?.length ?? 4,
        p: s.p,
        show: !!show,
        frame: Math.floor(s.frame || 0),
        lit: show && s.frame % 1 < 0.79 ? s.seq[Math.floor(s.frame)] : -1,
      }
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#193247', '#9e748c', '#26454a', 283)
      for (let i = 0; i < 4; i++) {
        const x = 150 + i * 220,
          y = 201 + 6 * sin(t + i) - (i === v.lit ? 24 : 0)
        rect(g, x - 85, y, 170, 391 - y, '#0d2f3c')
        if (!prop(g, 'Tiki', x, y + 61, 311, 300)) {
          rect(g, x - 93, y - 23, 186, 198, i === v.lit ? dyes[i] : '#5b8385', 23)
          rect(g, x - 82, y - 43, 164, 45, '#82a099', 12)
          for (let j of [-1, 1])
            oval(g, x + 34 * j, y + 23, 11, 8, v.lit === i ? '#fff' : '#173345')
        }
        if (i === v.lit) oval(g, x, y + 98, 63, 63, dyes[i])
        text(g, glyphs[i], x, y + 98, v.lit === i ? 94 : 69, v.lit === i ? 'white' : dyes[i])
      }
      tag(
        g,
        480,
        50,
        v.show ? 'Observe   ' + (v.frame + 1) + ' / ' + v.n : 'À toi   •   ' + v.n + ' signes',
        420,
        34,
      )
      ps.forEach((pl, i) => {
        const p = v.p[pl.id]
        text(
          g,
          (p.i || 0) + ' / ' + v.n,
          ((i + 0.5) * 960) / ps.length,
          444,
          28,
          p.right === v.n ? '#6efbcf' : 'white',
        )
      })
    },
  },
)
register(
  'I06',
  'Tsunami',
  'Saute quand la vague arrive dans la zone jaune. Attention aux doubles !',
  {
    buttons: ['↑  Sauter'],
    player: () => ({ jump: -4, splash: -4 }),
    init(c, s) {
      s.waves = []
      s.next = 2.8
      s.n = 0
    },
    input(c, id, a, p) {
      if (a.k === 0 && c.t - p.jump > 0.73) p.jump = c.t
    },
    pre(c, s) {
      if (c.t >= s.next - 2.7 && s.next < c.duration) {
        s.waves.push(s.next)
        s.n++
        s.next += c.t > c.duration * 0.46 && s.n % 3 === 0 ? 0.97 : 2.32 - (c.t / c.duration) * 0.98
      }
    },
    bot(c, id, p, s) {
      if (s.waves[0] - c.t < 0.51 && c.random() < 0.14) return { k: 0 }
    },
    tick(c, s) {
      while (s.waves[0] <= c.t) {
        s.waves.shift()
        each(c, (p, id) => {
          if (c.t - p.jump <= 0.64) add(c, id)
          else p.splash = c.t
        })
      }
    },
    view(c, id, s) {
      return { p: s.p, waves: s.waves }
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#349fdb', '#fef1d4', '#1185a5', 269)
      const X = 169,
        rate = 315
      rect(g, X, 283, rate * 0.64, 188, '#ffc63588', 17)
      for (const a of v.waves) {
        const x = X + (a - clamp(t, v.t, v.t + 0.13)) * rate
        for (let j = 0; j < 4; j++) {
          oval(g, x + j * 46, 383 + j * 21, 88, 100 - j * 13, '#6ddddf')
          oval(g, x + j * 46, 395 + j * 21, 85, 96 - j * 13, '#068ca9')
          oval(g, x + j * 46, 291 + j * 30, 39, 13, '#e1ffff')
        }
      }
      const now = v.waves[0] - v.t
      if (now < 0.67) text(g, 'SAUTE !', 480, 97, 62, '#ffef7f')
      ps.forEach((pl, i) => {
        const p = v.p[pl.id],
          x = X + ((i % 4) - 1.5) * 44,
          y = 369 + 52 * Math.floor(i / 4) - 192 * sin(Math.PI * clamp((v.t - p.jump) / 0.74))
        if (v.t - p.splash < 0.56) icon(g, '💦', x, y, 64)
        else {
          if (!prop(g, 'Board', x, y + 21, 86)) oval(g, x, y + 21, 35, 7, pl.color)
          avatar(g, pl, x, y, 45)
        }
      })
    },
  },
)
function resetTower(p, t) {
  Object.assign(p, { x: 0.5, w: 0.65, level: 0, last: t, stack: [[0.5, 0.65]] })
}
register(
  'I07',
  'Tour de bambou',
  'Touche pour poser la section. La partie qui dépasse tombe. Garde ta meilleure tour !',
  {
    buttons: ['↓  Poser'],
    player: () => {
      const p = { broken: -1, best: 0 }
      resetTower(p, 0)
      return p
    },
    input(c, id, a, p) {
      if (a.k !== 0 || c.t - p.last < 0.18) return
      const x = bamboo(p, max(p.last, c.t - latency(c, id))),
        w = p.w - abs(x - p.x)
      if (w < 0.018) {
        p.broken = c.t
        resetTower(p, c.t)
        return
      }
      p.offcut = { size: p.w - w, x: x + (Math.sign(x - p.x) * w) / 2, at: c.t }
      p.w = w
      p.x = (p.x + x) / 2
      p.level++
      p.last = c.t
      p.stack.push([p.x, p.w])
      if (p.stack.length > 13) p.stack.shift()
      // One score unit per floor, the decimal part records surviving width.
      const score = p.level + Math.floor(p.w * 100) / 100
      c.scores[id] = max(c.scores[id], score)
    },
    bot(c, id, p) {
      if (c.t - p.last > 0.29 && c.random() < 0.27 && abs(bamboo(p, c.t) - p.x) < 0.11)
        return { k: 0 }
    },
    view(c, id, s) {
      return { p: s.p }
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#63cbe1', '#e1efb3', '#368b68', 376)
      for (let i = 0; i < 14; i++) icon(g, '🌿', i * 74, 425 + 18 * sin(i), 86)
      lanes(ps, id, (pl, x, w) => {
        const p = v.p[pl.id],
          width = min(w, 504),
          X = (f) => x + w / 2 + width * (f - 0.5)
        const block = (cx, y, size, moving) => {
          const W = width * size
          if (prop(g, moving ? 'GoldBamboo' : 'Bamboo', X(cx), y + 12, W * 1.231, 107)) return
          rect(g, X(cx) - W / 2, y, W, 24, moving ? '#f59631' : '#1d5532', 4)
          rect(g, X(cx) - W / 2, y, W, 18, moving ? '#ffe075' : '#91c844', 4)
          for (let l of [-1, 1])
            line(g, X(cx) + W * 0.34 * l, y + 1, X(cx) + W * 0.34 * l, y + 19, 3, '#49362c77')
        }
        p.stack.forEach(([cx, size], i) => block(cx, 437 - i * 24, size, false))
        const q = 437 - p.stack.length * 24
        const cut = p.offcut
        if (cut?.size > 0.01 && v.t - cut.at < 0.5)
          block(cut.x, q + 24 + 650 * (v.t - cut.at) ** 2, cut.size, true)
        block(bamboo(p, clamp(t, v.t, v.t + 0.13)), q - 45, p.w, true)
        avatar(g, pl, X(p.x), q - 77, 43)
        if (v.t - p.broken < 0.65) text(g, 'Crac !', x + w / 2, 195, 30)
      })
    },
  },
)
register(
  'I08',
  'Sous pression',
  'Maintiens puis relâche avant l’éruption. Cinq essais, les gains restent acquis !',
  {
    buttons: ['Maintiens'],
    player: () => ({}),
    pre(c, s) {
      if (s.r !== slice(c, 5)) {
        s.r = slice(c, 5)
        s.limit = 0.44 + c.random() * 0.5
        each(c, (p) => {
          p.from = null
          p.bank = null
        })
      }
      s.f = phase(c, 5)
      s.boom = s.f >= s.limit
    },
    input(c, id, { k }, p, s) {
      if (s.boom || p.bank != null || s.f == null) return
      if (k === 0 && p.from === null) p.from = s.f
      else if (k === 1 && p.from !== null) {
        p.bank = Math.floor(25 * (s.f - p.from))
        add(c, id, p.bank)
      }
    },
    bot(c, id, p, s) {
      if (p.from === null && s.f > 0.03 && c.random() < 0.23) return { k: 0 }
      if (s.f > 0.32 && c.random() < 0.024) return { k: 1 }
    },
    view(c, id, s) {
      return {
        r: s.r ?? 0,
        f: s.f ?? 0,
        boom: s.boom,
        p: map(c, (p) => {
          const a = s.p[p]
          return {
            bank: a.bank,
            hold: a.from != null,
            mise: a.from == null || s.boom ? 0 : Math.floor(25 * (s.f - a.from)),
          }
        }),
      }
    },
    readout(v, id) {
      const p = v.p[id]
      return p.bank != null
        ? '+' + p.bank + ' à l’abri'
        : v.boom
          ? 'Boum !'
          : p.hold
            ? 'Relâche • ' + p.mise
            : 'Maintiens'
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#553453', v.boom ? '#fe5726' : '#ffb561', '#752c2e', 384)
      for (let i = 0; i < 18; i++) {
        const u = (i / 18 + t * 0.49) % 1
        oval(
          g,
          480 + 180 * u * sin(i * 7),
          229 - u * 250,
          11 + 55 * u * v.f,
          24 + 26 * u,
          v.boom ? '#ff8b38' : '#4a2d49a0',
        )
      }
      volcano(g, 480 + sin(t * 38) * v.f * 5, 380, 1, t, v.boom ? 1.1 : v.f)
      tag(g, 480, 42, 'Essai ' + (v.r + 1) + ' / 5', 250)
      rect(g, 136, 331, 688, 36, ink)
      rect(g, 142, 337, 676 * v.f, 24, v.f < 0.45 ? '#ffd35d' : '#ff5b34')
      if (v.boom) text(g, 'BOUM !', 480, 219, 83, '#ffd672')
      lanes(ps, id, (pl, x, w) => {
        const p = v.p[pl.id]
        text(
          g,
          p.bank != null ? '+' + p.bank : v.boom ? '💥' : p.hold ? p.mise : '…',
          x + w / 2,
          424,
          44,
          p.bank != null ? '#73ffaf' : cream,
        )
      })
    },
  },
)
function walk(c, id, a, p) {
  if (unit(a.x) && unit(a.y)) {
    p.tx = a.x
    p.ty = a.y
  }
}
function move(c, p, speed) {
  const dx = p.tx - p.x,
    dy = p.ty - p.y,
    d = Math.hypot(dx, dy * 0.455)
  if (d) {
    const f = min(1, (c.dt * speed) / d)
    p.x += dx * f
    p.y += dy * f
  }
}
function startWalk(id, i) {
  return {
    x: 0.1 + (0.8 * (i % 4)) / 3,
    y: i > 3 ? 0.75 : 0.25,
    tx: 0.5,
    ty: 0.5,
    pose: -9,
  }
}
const fieldX = (x) => 45 + 870 * x,
  fieldY = (y) => 72 + 380 * y
register(
  'I09',
  'Où est mon animal ?',
  'Glisse dans la foule jusqu’au phare. À chaque arrivée, retrouve ton animal !',
  {
    pad: 'Glisse vers le phare',
    player: startWalk,
    init(c, s) {
      s.beacon = [0.85, 0.78]
      s.r = 0
      each(c, (p) => {
        p.x = p.tx = 0.13
        p.y = p.ty = 0.17
      })
    },
    input: walk,
    pre(c, s) {
      const r = slice(c, 10)
      if (r !== s.r) {
        s.r = r
        s.beacon = [r % 2 ? 0.13 : 0.87, 0.1 + c.random() * 0.8]
      }
    },
    bot(c, id, p, s) {
      if (c.random() < 0.04)
        return {
          x: clamp(s.beacon[0] + c.random() * 0.2 - 0.1),
          y: clamp(s.beacon[1] + c.random() * 0.3 - 0.15),
        }
    },
    tick(c, s) {
      each(c, (p, id) => {
        move(c, p, 0.3)
        if (p.got !== s.r && Math.hypot(p.x - s.beacon[0], 0.45 * (p.y - s.beacon[1])) < 0.075) {
          p.got = s.r
          add(c, id)
        }
      })
    },
    view(c, id, s) {
      return { p: s.p, beacon: s.beacon, r: s.r }
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#327997', '#deede4', '#159db2', 67)
      oval(g, 480, 263, 634, 263, '#edc683')
      oval(g, 480, 261, 608, 238, '#ffdea2')
      const X = fieldX(v.beacon[0]),
        Y = fieldY(v.beacon[1])
      oval(g, X, Y, 64 + 4 * sin(5 * t), 60 + 4 * sin(5 * t), '#ffe966')
      if (!prop(g, 'Beacon', X, Y - 33, 117)) {
        line(g, X, Y, X, Y - 72, 29, 'white')
        line(g, X, Y - 18, X, Y - 34, 30, '#ff6452')
        rect(g, X - 23, Y - 80, 46, 21, '#943b29')
        oval(g, X, Y - 74, 10, 9, '#feffac')
      }
      for (let i = 0; i < 57; i++) {
        const pl = ps[i % ps.length]
        const x = 480 + 420 * sin(i * 27 + 0.39 * t),
          y = 254 + 184 * sin(i * 12 + 0.58 * t)
        if (Math.hypot(x - X, y - Y) > 62) avatar(g, pl, x, y, 40)
      }
      for (const pl of ps) {
        const p = v.p[pl.id],
          x = fieldX(p.x),
          y = fieldY(p.y)
        avatar(g, pl, x, y + 4 * sin(t * 12), 45)
        if (p.got === v.r) icon(g, '⭐', x, y - 32, 32)
      }
      tag(g, 480, 34, 'Phare ' + (v.r + 1) + ' / 10', 251)
    },
  },
)
function frame(t) {
  return [0.5 + 0.24 * sin(t * 0.71), 0.5 + 0.15 * cos(t * 1.03)]
}
function geometry(c, s, p) {
  const [x, y] = frame(c.t),
    inside = abs(p.x - x) < 0.215 && abs(p.y - y) < 0.317
  const clear = !Object.values(s.p).some(
    (o) => o !== p && Math.hypot(o.x - p.x, 0.44 * (o.y - p.y)) < 0.079,
  )
  return inside ? 1 + (clear ? 1 : 0) + (c.t - p.pose < 1.6 ? 1 : 0) : 0
}
register(
  'I10',
  'Photo de famille',
  'Glisse dans le cadre (+1), reste visible (+1) et pose au flash (+1). Meilleur cliché retenu !',
  {
    buttons: ['Pose !'],
    pad: 'Glisse ici',
    player: startWalk,
    init(c, s) {
      s.r = -1
      s.snap = null
      s.gallery = []
    },
    bot(c, id, p, s) {
      if (phase(c, 3) > 0.81 && c.random() < 0.16) return { k: 0 }
      if (c.random() < 0.13) {
        const [x, y] = frame(c.t + 0.32)
        return {
          x: x + (0.36 * cos(Number(c.players.findIndex((a) => a.id === id)) * 2.4)) / 2,
          y: y + 0.27 * sin(c.players.findIndex((a) => a.id === id) * 2.4),
        }
      }
    },
    input(c, id, a, p) {
      if (a.k === 0 && c.t - p.pose >= 1.9) p.pose = c.t
      else walk(c, id, a, p)
    },
    tick(c, s) {
      each(c, (p) => move(c, p, 0.58))
      if (phase(c, 3) >= 0.87 && s.r !== slice(c, 3)) {
        s.r = slice(c, 3)
        s.snap = {
          at: c.t,
          frame: frame(c.t),
          p: map(c, (id) => {
            const p = s.p[id],
              score = geometry(c, s, p)
            c.scores[id] = max(c.scores[id], score)
            return { ...p, score }
          }),
        }
        s.gallery.push({
          frame: s.snap.frame,
          players: map(c, (id) => {
            const { x, y, score, pose } = s.snap.p[id]
            return [Math.round(x * 1000), Math.round(y * 1000), score, c.t - pose < 1.6]
          }),
        })
      }
    },
    view(c, id, s) {
      const snap = s.snap && c.t - s.snap.at <= 1.2 ? s.snap : null
      return {
        p: snap?.p || s.p,
        gallery: id ? s.gallery : undefined,
        frame: snap?.frame || frame(c.t),
        snap: !!snap,
        flash: snap && c.t - snap.at < 0.12,
        r: slice(c, 3),
        left: max(0, ((0.87 - phase(c, 3)) * c.duration) / 3),
      }
    },
    readout(v, id) {
      return v.t - v.p[id].pose < 1.6 ? '✌️' : 'Pose !'
    },
    draw(g, v, ps, id, t) {
      sky(g, t, '#dd9ec7', '#ffd895', '#1290a1', 281)
      oval(g, 480, 479, 683, 164, '#ffdb98')
      icon(g, '🌴', 80, 270, 173)
      icon(g, '🌴', 906, 270, 180)
      const x = fieldX(v.frame[0]),
        y = fieldY(v.frame[1])
      rect(g, x - 187, y - 120, 374, 240, '#fff2')
      g.strokeStyle = 'white'
      g.lineWidth = 7
      g.strokeRect(x - 187, y - 120, 374, 240)
      prop(g, 'Camera', x + 187, y - 120, 86)
      for (const i of [-1, 1]) {
        line(g, x + i * 62, y - 119, x + i * 62, y + 119, 2, '#fffa')
        line(g, x - 186, y + i * 40, x + 186, y + i * 40, 2, '#fffa')
      }
      for (const pl of ps) {
        const p = v.p[pl.id],
          X = fieldX(p.x),
          Y = fieldY(p.y)
        if (pl.id === id) oval(g, X, Y, 40, 40, '#ffcc2b')
        avatar(g, pl, X, Y, 64)
        if (v.snap) text(g, p.score + '/3', X, Y - 48, 27)
        else if (v.t - p.pose < 1.6) icon(g, '✌️', X + 31, Y - 14, 35)
      }
      if (v.flash) rect(g, 0, 0, 960, 480, '#ffffff88')
      tag(
        g,
        480,
        35,
        'Photo ' + (v.r + 1) + ' / 3   •   ' + (v.snap ? 'Clic !' : v.left.toFixed(1) + ' s'),
        372,
      )
    },
  },
)

register('I11', 'Slalom du lagon', 'Choisis ta voie. Étoile +2, mine −1.', slalom)
register('I12', 'Tour du port', 'Lâche au-dessus de ta pile. Posée +1, centrée +3.', cargo)
