import { box, oval } from './crew-kit.js'
import { avatar } from './common.js'
const cream = '#fff6d8',
  ink = '#072948',
  aqua = '#61ead7',
  gold = '#ffcf3d'
export const features = [
  ['🐧', '🐸', '🦝', '🐵', '🐼', '🐷', '🐥', '🦈'],
  ['🎩', '👑', '🧢', '👒'],
  ['🔵', '🔴', '🟢', '🟣'],
  ['🌸', '🎀', '⭐', '🍀'],
]
function portrait(g, design, x, y, scale) {
  g.save()
  g.translate(x, y)
  g.scale(scale, scale)
  const [face, hat, glasses, accessory] = design
  oval(g, 0, 0, 114, 114, '#16758e')
  const icon = (str, x, y, n) => {
    g.font = n + 'px sans-serif'
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = cream
    g.fillText(str || '?', x, y)
  }
  if (face >= 0) avatar(g, { animal: face, color: '#56dccf' }, 0, 0, 172)
  else icon('?', 0, 0, 86)
  if (hat >= 0) icon(features[1][hat], 0, -77, 92)
  if (glasses >= 0) {
    g.strokeStyle = ['#214fe4', '#f13c3b', '#3ab83f', '#9b39d2'][glasses]
    g.lineWidth = 10
    g.beginPath()
    g.moveTo(-12, -9)
    g.lineTo(12, -9)
    g.stroke()
    for (const x of [-33, 33]) {
      oval(g, x, -7, 24, 24, '#fffb')
      g.stroke()
    }
  }
  if (accessory >= 0) icon(features[3][accessory], 0, 77, 68)
  g.restore()
}
function grid(g, symbols, design, x, y, side) {
  const d = side / 3
  for (let i = 0; i < 9; i++) {
    const u = x + ((i % 3) - 1) * d,
      b = y + (Math.floor(i / 3) - 1) * d
    box(g, u - d * 0.47, b - d * 0.47, d * 0.94, d * 0.94, i % 2 ? '#efcd8d' : '#ffe2a7', d * 0.14)
    g.font = d * 0.68 + 'px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = ink
    g.fillText(symbols[design.indexOf(i)] || '', u, b)
  }
}
const bundles = new WeakMap()
export function linkBoard(el, v, send) {
  const canvas =
    el.closest('main')?.querySelector('canvas') || document.querySelector('canvas[data-mobile="1"]')
  if (!canvas) return
  const old = bundles.get(canvas)
  if (old?.id === v.from && v.stage === 'map' && !v.witness) {
    old.view = v
    return
  }
  if (old) {
    old.abort.abort()
    bundles.delete(canvas)
  }
  if (v.stage !== 'map' || v.witness) return
  canvas.style.touchAction = 'none'
  const pair = { id: v.from, view: v, abort: new AbortController() }
  bundles.set(canvas, pair)
  const options = { signal: pair.abort.signal }
  const pos = (e) => {
    const r = canvas.getBoundingClientRect(),
      scale = Math.min(r.width / 660, r.height / 600)
    const x = (e.clientX - r.x - r.width / 2) / scale + 330,
      y = (e.clientY - r.y - r.height / 2) / scale + 300
    const cell =
      x >= 156 && x < 504 && y >= 147 && y < 495
        ? Math.floor((x - 156) / 116) + Math.floor((y - 147) / 116) * 3
        : -1
    return { x, y, cell }
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return
      const { x, y, cell } = pos(e)
      const n =
        y > 500 && x > 50 && x < 610
          ? Math.floor((x - 50) / 140)
          : cell >= 0
            ? pair.view.design.indexOf(cell)
            : -1
      if (n >= 0) pair.slot = n
      if (pair.slot == null) return
      canvas.setPointerCapture(e.pointerId)
      pair.drag = pos(e)
      e.preventDefault()
    },
    options,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (pair.drag && e.isPrimary) pair.drag = pos(e)
    },
    options,
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      pair.drag = null
    },
    options,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!pair.drag || !e.isPrimary) return
      const { cell } = pos(e)
      if (cell >= 0) {
        send({ k: 'place', slot: pair.slot, n: cell })
        pair.slot = null
      }
      pair.drag = null
    },
    options,
  )
}
export function panel(canvas, g, v, ps, w, h, m, t, text, id) {
  const name = (id) => ps.find((x) => x.id === id)?.name || ''
  const line = (msg, y, size = 35, color = cream) => text(g, msg, w / 2, y, size, w - 38, color)
  const tag = (msg, y, size = 35) => {
    box(g, 26, y - 34, w - 52, 68, ink, 22)
    line(msg, y, size, aqua)
  }
  const { stage } = v
  if (v.comparison) {
    const own = m ? v.duos.findIndex((pair) => pair.includes(id)) : -1
    const n = own >= 0 ? 1 : v.comparison.length,
      cols = n > 1 ? 2 : 1,
      rows = n > 2 ? 2 : 1,
      cell = w / cols,
      high = (h - 86) / rows
    const shown = own >= 0 ? [v.comparison[own]] : v.comparison
    shown.forEach(({ ref, copy, score }, i) => {
      const x = ((i % cols) + 0.5) * cell,
        y = 90 + Math.floor(i / cols) * high
      text(
        g,
        v.duos[own >= 0 ? own : i].map(name).join(' + ') + ' • ' + score + '/4',
        x,
        y + 20,
        26,
        cell - 10,
        gold,
      )
      if (own >= 0) {
        text(g, 'Modèle', w * 0.25, 195, 28, w / 2, aqua)
        text(g, 'Copie', w * 0.75, 195, 28, w / 2, aqua)
      }
      const side = Math.min(cell * 0.44, high - 55)
      for (const [j, d] of [ref, copy].entries()) {
        const u = x + (j - 0.5) * side * 1.08,
          b = y + high * 0.56
        if (v.symbols) grid(g, v.symbols, d, u, b, side)
        else portrait(g, d, u, b, side / 245)
      }
    })
    return true
  }
  if (v.duos && v.partner) {
    line(
      (v.witness ? 'Décris à ' : 'Écoute ') + name(v.partner) + ' • ' + v.round + '/2',
      111,
      33,
      gold,
    )
    if (m && v.stage === 'map') {
      grid(g, v.symbols, v.design, 330, 321, 348)
      const pair = bundles.get(canvas)
      v.symbols.forEach((symbol, i) => {
        const x = 120 + 140 * i
        box(g, x - 60, 507, 120, 83, pair?.slot === i ? gold : ink, 20)
        text(g, symbol, x, 549, 58, 105)
      })
      if (pair?.drag) text(g, v.symbols[pair.slot], pair.drag.x, pair.drag.y, 83, 100)
    } else if (v.design && !v.symbols) portrait(g, v.design, w / 2, h * 0.58, 1.45)
    else line(v.witness ? 'Décris de mémoire !' : 'Écoute ton partenaire', h / 2, 38)
    return true
  }
  if (v.duos) {
    v.duos.forEach(([first, last], i) => {
      const [a, b] = v.round === 1 ? [first, last] : [last, first]
      const y = 105 + ((h - 100) * (i + 0.5)) / v.duos.length
      tag(name(a) + '   →   ' + name(b), y)
    })
    return true
  }
  if (v.code === 'S16' && ['pick', 'dilemma'].includes(stage)) {
    line(v.round + ' / 3 • ' + name(v.performer), 130, 33, gold)
    avatar(
      g,
      ps.find((p) => p.id === v.performer),
      w / 2,
      232 + 5 * Math.sin(5 * t),
      142,
    )
    line(v.question, 336, 36)
    v.choices.forEach((choice, i) => {
      const x = ((i + 0.5) * w) / 2
      box(g, x - w * 0.235, 393, w * 0.47, 100, ink, 26)
      text(g, choice, x, 444, 34, w * 0.44, aqua)
    })
    return true
  }
  if (v.stories) {
    const k = v.changed
    line('Le détail • ' + v.choices[k], 130, 38, gold)
    v.partners.forEach((id, i) => {
      line(name(id), 196 + i * 155, 31)
      tag(v.stories[id].join(' • '), 258 + i * 155)
    })
    return true
  }
  if (v.message) {
    line('Phrase de départ', 142, 34, gold)
    tag(v.message.join(' '), 214, 31)
    line('À l’arrivée', 320, 34, gold)
    tag(v.parts.join(' ') || '…', 395, 31)
    return true
  }
  if (stage === 'barter' && v.bag) {
    line('Commande', 126, 34, gold)
    tag(v.orderItems.join('  +  '), 200)
    line('Tes ressources de troc', 286)
    tag(v.bag.join('  +  '), 355)
    line(
      v.incoming.length ? '📨 ' + v.incoming.length + ' offre(s) reçue(s)' : 'Négociez un échange',
      457,
      34,
    )
    line(v.ready.length + ' / ' + ps.length + ' commandes réunies', 530, 32, gold)
    return true
  }
  if (stage === 'counting' || v.goal) {
    const collision = t - v.collision < 1.3
    line('❤️'.repeat(v.hearts), 145, 45)
    oval(g, w / 2, h * 0.575, 125, 125, collision ? '#b3374a' : ink)
    line(v.count + ' / ' + v.goal, h * 0.575, 65, gold)
    line(
      collision
        ? 'Collision ! Reprenez au signal'
        : v.missing
          ? 'Il manque des voix. Reprenez !'
          : v.spoken === false
            ? 'À toi de participer'
            : 'Écoutez le groupe',
      h - 57,
      37,
    )
    return true
  }
  if (v.groups) {
    line(v.question, 118, 33, gold)
    v.groups.forEach((group, i) => {
      tag(v.choices[i] + '  ' + (group.map(name).join(' • ') || '—'), 186 + i * 96, 34)
    })
    return true
  }
  if (stage === 'say' && v.chosen) {
    line(v.chosen, h * 0.54, 185)
    return true
  }
  if (stage === 'taboo') {
    line('Propose • ' + name(v.guesser), 124, 34, gold)
    avatar(
      g,
      ps.find((x) => x.id === v.speaker),
      w / 2,
      241,
      147,
    )
    tag('Décrit • ' + name(v.speaker), 365)
    line(v.referee ? 'Arbitre • ' + name(v.referee) : 'Trois mots en 40 s', 438, 31)
    v.camps.forEach((c, i) =>
      line(
        c.map(name).join(' + ') + ' • ' + v.scores[c[0]],
        h - 62 + i * 35,
        30,
        i === v.camp ? gold : cream,
      ),
    )
    return true
  }
  return false
}
