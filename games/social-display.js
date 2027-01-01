import { inputs } from './social-input.js'
import { panel, linkBoard } from './social-panels.js'
import { avatar } from './common.js'
import { box, oval } from './crew-kit.js'
const cream = '#fff6d8',
  gold = '#ffcf3d',
  ink = '#072948',
  aqua = '#61ead7'
function label(g, str, x, y, size, max, color = cream) {
  g.fillStyle = color
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold ' + size + 'px Fredoka, sans-serif'
  g.fillText(str ?? '', x, y, max)
}
function camp(g, w, h, t, code) {
  const glow = g.createLinearGradient(0, 0, 0, h)
  glow.addColorStop(0, '#131c47')
  glow.addColorStop(0.62, ['#bf6079', '#407b99', '#715b98', '#c67151'][Number(code.slice(1)) % 4])
  glow.addColorStop(0.63, '#047e93')
  glow.addColorStop(1, '#082447')
  g.fillStyle = glow
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 33; i++) {
    const r = 1.6 + Math.sin(t * 2 + i)
    oval(g, (i * 151) % w, 40 + ((i * 83) % (h * 0.42)), r, r, '#fff4cb')
  }
  oval(g, 0.87 * w, 0.32 * h, 40, 40, '#ffd680')
  oval(g, 0.855 * w, 0.3 * h, 32, 32, '#755780')
  for (let i = 0; i < 29; i++)
    box(
      g,
      ((i * 79) % w) + 12 * Math.sin(i + t),
      h * 0.64 + ((i * 43) % 85),
      25 + i,
      3,
      '#77d4dd66',
      2,
    )
  oval(g, w / 2, h, w * 0.7, h * 0.3, '#173545')
  oval(g, w / 2, h, w * 0.61, h * 0.27, '#102038')
}
function group(canvas, g, v, ps, w, m, t) {
  const y = m ? 144 : 130,
    h = m ? 220 : 265
  canvas.camp = {
    x: 0,
    y,
    w,
    h,
    speaker: v.speaker || null,
    exposed: v.stage === 'verdict' ? (v.odd ?? null) : null,
  }
  canvas.camp.escape =
    v.stage === 'verdict' && v.odd ? Math.min(1, Math.max(0, t - v.from - 0.4) / 1.65) : 0
  for (const [i, p] of ps.entries()) {
    const a = (2 * Math.PI * i) / ps.length,
      x =
        w / 2 +
        w * 0.34 * Math.sin(a) +
        (p.id === v.odd ? (Math.sin(a) >= 0 ? 1 : -1) * w * 0.65 * canvas.camp.escape : 0),
      cy = y + h * 0.49 + h * 0.34 * Math.cos(a)
    const jump = p.id === v.speaker ? 16 * Math.abs(Math.sin(t * 5)) : 3 * Math.sin(t * 3 + i)
    oval(g, x, cy + 32, 36, 9, '#0004')
    avatar(g, p, x, cy - jump, p.id === v.speaker ? 95 : 68)
  }
  if (!canvas.drawPawn)
    for (let i = 0; i < 12; i++)
      oval(
        g,
        w / 2 + Math.sin(i * 4 + t * 7) * i * 2,
        y + h * 0.55 - i * 4 + Math.sin(i + t * 8) * 6,
        28 - i * 2,
        32 - i * 2,
        i % 2 ? gold : '#ff7639',
      )
}
function roster(g, v, ps, w, h, m, t) {
  const by = (id) => ps.find((x) => x.id === id)
  const list = (v.order || ps.map((p) => p.id)).map(by).filter(Boolean)
  const cols = list.length > 4 && m ? 4 : list.length,
    rows = Math.ceil(list.length / cols)
  const cell = w / cols,
    rh = (m ? 226 : 138) / rows,
    sz = m && rows > 1 ? 47 : 60
  for (const [i, p] of list.entries()) {
    const x = cell * (0.5 + (i % cols)),
      y = h - rh * (rows - Math.floor(i / cols)) + (rh - sz - 49) / 2 + sz / 2
    const active = p.id === v.speaker || p.id === v.odd
    if (active) oval(g, x, y, sz * 0.62, sz * 0.62, gold)
    avatar(g, p, x, y, sz)
    label(g, p.name, x, y + sz / 2 + 17, m ? 24 : 20, cell - 8, active ? gold : cream)
    const vote = v.votes?.[p.id]
    const detail =
      v.stage === 'line'
        ? ''
        : v.votes
          ? '→ ' + (by(vote)?.name || '—')
          : v.numbers
            ? (v.numbers[p.id] ?? '—')
            : v.scores
              ? v.scores[p.id] + ' pts'
              : i + 1
    const drop = v.votes ? Math.min(1, Math.max(0, (t - v.from) * 4 - i * 0.11)) : 1
    g.globalAlpha = drop
    label(g, detail, x, y + sz / 2 + 41 - 10 * (1 - drop), m ? 24 : 20, cell - 5, aqua)
    g.globalAlpha = 1
  }
}
export function render(canvas, v, ps, id, t) {
  const m = canvas.dataset.mobile === '1',
    w = m ? 660 : 960,
    h = m ? 600 : 540
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const g = canvas.getContext('2d')
  canvas.camp = null
  camp(g, w, h, t, v.code)
  const elapsed = Math.max(0, v.until - t)
  box(g, 12, 12, w - 24, 63, ink, 24)
  label(g, v.heading, w / 2 - 35, 44, m ? 32 : 35, w - 132)
  label(g, Math.ceil(elapsed) + ' s', w - 62, 44, 31, 88, gold)
  box(
    g,
    24,
    76,
    (w - 48) * Math.max(0.001, Math.min(1, elapsed / (v.until - v.from))) || 1,
    5,
    aqua,
    2,
  )
  if (v.stage === 'cancel' || panel(canvas, g, v, ps, w, h, m, t, label, id)) return
  const speaker = ps.find((x) => x.id === v.speaker)
  let sub = speaker
    ? speaker.name + ' • Levez les yeux'
    : v.stage === 'verdict'
      ? 'Bravo au camp gagnant !'
      : 'Levez les yeux'
  const status = {
    read: 'Ton écran reste privé',
    number: 'Un nombre de 0 à 999',
    line: 'Du plus petit au plus grand • Essai ' + v.attempt + '/2',
    vote: 'Un bulletin par personne',
    revote: 'Votez parmi les ex æquo',
    bluff: 'Le groupe attend la réponse',
    pick: 'Une seule réponse',
    detail: 'Un choix par enquêteur',
    countdown: 'Gardez vos téléphones en main',
    gesture: 'Détective • Garde les yeux fermés',
  }
  if (status[v.stage]) sub = status[v.stage]
  if (v.odd)
    sub =
      v.major +
      '   /   ' +
      ps.find((x) => x.id === v.odd)?.name +
      ' • ' +
      v.minor +
      (v.bonus ? ' +2' : '')
  if (v.question && !v.odd) sub = v.question
  if (v.code === 'S02' && v.odd) sub = ps.find((x) => x.id === v.odd)?.name + ' • ' + v.minor
  const name = (i) => ps.find((x) => x.id === i)?.name
  if (v.partners)
    sub = v.answer
      ? name(v.speaker) + ' → ' + name(v.answer)
      : 'Complices • ' + v.partners.map(name).join(' + ')
  if (v.leader) sub = 'Chef • ' + name(v.leader)
  if (v.neighbor && v.stage === 'whisper') sub = name(v.speaker) + ' → ' + name(v.neighbor)
  if (v.round && v.total) sub = v.round + ' / ' + v.total + ' • ' + sub
  if (v.stage === 'perform' && id === v.speaker)
    sub = 'À toi ! Lis la carte puis pose le téléphone.'
  if (v.ready) sub = v.ready.length + ' / ' + ps.length + ' commandes'
  if (v.objective) sub = 'Objectif • ' + v.objective
  label(g, sub, w / 2, 111, m ? 31 : 33, w - 40, gold)
  group(canvas, g, v, ps, w, m, t)
  roster(g, v, ps, w, h, m, t)
}
function reveal(btn, text) {
  const original = btn.textContent
  let pointer = null
  function hide() {
    pointer = null
    btn.textContent = original
    btn.style.background = ink
    window.removeEventListener('blur', hide)
    document.removeEventListener('visibilitychange', hide)
  }
  btn.oncontextmenu = (e) => e.preventDefault()
  btn.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    e.preventDefault()
    btn.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    btn.textContent = text
    btn.style.background = '#994465'
    window.addEventListener('blur', hide)
    document.addEventListener('visibilitychange', hide)
  }
  btn.onpointerup =
    btn.onpointercancel =
    btn.onlostpointercapture =
      (e) => {
        if (e.pointerId === pointer) hide()
      }
  btn.onkeydown = (e) => {
    if (e.key === ' ') btn.textContent = text
  }
  btn.onkeyup = btn.onblur = hide
}
const prior = new WeakMap()
export function controls(el, v, ps, id, send) {
  const { t, duration, ...stable } = v
  const key = JSON.stringify([id, stable])
  if (prior.get(el) === key && el.firstChild) return
  prior.set(el, key)
  linkBoard(el, v, send)
  const pad = document.createElement('div')
  el.replaceChildren(pad)
  pad.style.cssText =
    'display:grid;gap:5px;width:100%;height:100%;min-height:0;grid-auto-rows:minmax(48px,1fr)'
  function row() {
    const r = document.createElement('div')
    r.style.cssText = 'display:flex;gap:5px;min-width:0;min-height:0'
    pad.append(r)
    return r
  }
  function button(r, text, a, primary = false) {
    const b = document.createElement('button')
    b.type = 'button'
    b.style.cssText =
      'min-width:0;min-height:48px;line-height:1.02;overflow:hidden;overflow-wrap:anywhere;padding:3px;touch-action:none;user-select:none;-webkit-touch-callout:none;font-size:clamp(14px,4vw,18px);background:' +
      (primary ? gold + ';color:' + ink : ink)
    b.textContent = text
    b.onclick = () => {
      if (a) send(a)
    }
    r.append(b)
    return b
  }
  const stage = v.stage
  if (['verdict', 'cancel'].includes(stage)) {
    const r = row()
    button(r, v.winners?.includes(id) ? '★ Bravo !' : v.heading).disabled = true
    return
  }
  const footRow = inputs(v, ps, id, send, row, button, reveal)
  if (v.locked) button(row(), '✓ Réponse enregistrée').disabled = true
  else if (['vote', 'revote'].includes(stage) || (stage === 'observe' && id === v.detective)) {
    const candidates = (v.candidates || ps.map((x) => x.id)).filter(
      (i) => i !== id && !v.missed?.includes(i),
    )
    let r
    candidates.forEach((i, k) => {
      if (k % 4 === 0) r = row()
      const p = ps.find((x) => x.id === i)
      const b = button(r, p.name, { k: stage === 'observe' ? 'suspect' : 'vote', n: i })
      const img = document.createElement('img')
      img.src = './art/' + p.animal + '.png'
      img.style.cssText = 'display:block;margin:auto;height:52%;max-height:45px'
      img.alt = ''
      b.prepend(img)
    })
  } else if (stage === 'bluff' && v.choices) {
    const r = row()
    v.choices.forEach((choice, n) => button(r, choice, { k: 'guess', n }, true))
  }
  if (v.word && stage !== 'line') {
    const r = row()
    reveal(button(r, 'Maintenir pour voir'), v.word)
    if (stage === 'read' && !v.read) button(r, 'J’ai lu', { k: 'read' }, true)
  }
  const foot = footRow || row()
  if (stage === 'line') reveal(button(foot, 'Voir ma valeur'), v.word)
  else if (stage === 'clue' && v.speaker === id) button(foot, 'Indice suivant', { k: 'next' }, true)
  else if (pad.childElementCount === 1) {
    const action = {
      memory: v.witness ? 'Mémorise !' : 'Attends le signal',
      map: 'Décris la carte',
      portrait: 'Décris de mémoire',
      compare: 'Comparez',
      say: v.chosen || 'Au signal',
      gesture: 'Yeux fermés',
    }
    button(foot, action[stage] || 'Levez les yeux').disabled = true
  }
  const pass = button(foot, 'Je passe', { k: 'pass' })
  pass.style.background = '#164e66'
  pass.title = 'Changer de sujet sans pénalité'
}
