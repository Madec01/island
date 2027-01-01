// Coordinates of the two cameras, in 1280 × 720 television pixels and
// 512 × 512 orthographic island pixels. Labels and hit targets stay separate.
import { paintModel } from './activities.js'
import { encounters, duels } from '../games/adventure-data.js'
import { quests } from '../games/catalog.js'
const { sin, cos, min, max, abs, PI } = Math
const clip = (x) => max(0, min(1, x)),
  ease = (x) => clip(x) ** 2 * (3 - 2 * clip(x))
import anchors from './world-anchors.json'
const clue = ['🫧', '🍌', '🏮', '🏝', '📡', '👣', '🍄', '✦', '⛏', '💨']
const actor = {
  R01: 'A03',
  R03: 'A06',
  R04: 'chest',
  R05: 'shell',
  R06: 'A01',
  R11: 'L10',
  R12: 'L09',
  R13: 'coin',
  R14: 'L10',
  R15: 'gem',
  R16: 'gem',
  R17: 'egg',
  R18: 'fire',
  R19: 'gem',
  R21: 'chest',
  R22: 'M01',
  R24: 'A06',
  R26: 'coin',
  R29: 'torch',
  R31: 'A04',
  R35: 'market',
}
const scenes = Object.fromEntries([...encounters, ...duels].map((a) => [a.id, a]))
const bossSite = { B01: 'plage', B02: 'epave', B03: 'volcan', B04: 'camp' }
const cause = ['shell', 'A03', 'canoe', 'gem', 'A01', 'torch', 'chest', 'A09']
function oval(c, x, y, r, h, col) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, r, h, 0, 0, 2 * PI)
  c.fill()
}
function path(c, coords, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [x, y] of coords) c.lineTo(x, y)
  c.stroke()
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 1, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, '#fff0')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function text(c, value, x, y, size, color = '#fff3a7', width = 200) {
  c.font = size + 'px "Lilita One",sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = size * 0.18
  c.strokeStyle = '#133249'
  c.strokeText(value, x, y, width)
  c.fillStyle = color
  c.fillText(value, x, y, width)
}
function model(c, key, x, y, size) {
  oval(c, x, y + size * 0.286, size * 0.34, size * 0.068, '#17204e50')
  paintModel(c, key, x, y, size)
}
function cascade(c, x, y, amount, clock) {
  const spread = amount * 43
  c.save()
  c.translate(x, y)
  oval(c, 0, 0, 31 * amount, 48, '#15253c')
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 10 + Math.sign(i - 2.5) * spread
    path(
      c,
      [
        [u, -42],
        [u + 3 * sin(i + clock * 4), 40],
      ],
      i % 2 ? '#2de7f5' : '#1797cf',
      12,
    )
    const q = (clock * 0.82 + i / 6) % 1
    path(
      c,
      [
        [u, -42 + 66 * q],
        [u, -28 + 66 * q],
      ],
      '#dbfffc',
      4,
    )
    oval(c, u, 42, 14, 9 + sin(clock * 3 + i) * 2, '#f2fffc')
  }
  if (amount > 0.7) {
    glow(c, 0, 7, 45, '#ffbe3a')
    paintModel(c, 'L06', 0, 0, 78)
  }
  c.restore()
}
function site(c, p, x, y, t, clock, opening) {
  const progress = p.open ? 1 : opening ? ease(t / 0.86) : 0
  if (p.id === 'L06') cascade(c, x, y, progress, clock)
  if (progress > 0.5 && p.id !== 'L06') {
    glow(c, x, y, 48, '#fcff99b0')
    model(c, p.id, x, y, progress * 92)
  }
  if (progress < 1) {
    c.save()
    for (let i = 0; i < 7; i++) {
      const u = x + (i - 3) * (12 + 24 * progress) + 4 * sin(clock + i)
      oval(
        c,
        u,
        y + 7 * cos(clock * 1.2 + i),
        28,
        20,
        'rgba(220,246,250,' + 0.59 * (1 - progress) + ')',
      )
    }
    c.globalAlpha = 1 - progress
    text(c, clue[Number(p.id.slice(1)) - 1] || '?', x, y + 4 * sin(clock * 2), 35)
    if (p.id === 'L06') {
      for (let i = 1; i <= 3; i++) oval(c, x + 25 * i, y + 32 + i * 14, 4, 7, '#036399bf')
    }
    c.restore()
  }
}
function weather(c, id, t, clock, at) {
  if (!id) return
  const wave = ease(t / 3)
  if (id === 'G01') {
    const [x, y] = at('sable')
    model(c, 'raft', x + sin(clock * 3) * 11, y + 36, 132)
  }
  if (id === 'G06') {
    const [x, y] = at('pirate')
    model(c, 'L03', x - 91, y + 88 + 8 * sin(clock), 117)
  }
  if (id === 'G04')
    for (let i = 0; i < 5; i++) model(c, 'chest', 122 + 250 * i, 645 + 19 * sin(clock * 2 + i), 76)
  if (id === 'G05') {
    for (let i = 0; i < 6; i++)
      oval(c, 368 + i * 58 + sin(clock * 25 + i) * 6, 305 + sin(i) * 25, 10, 8, '#4b3758')
    path(
      c,
      [
        [314, 323],
        [395, 310],
        [410, 332],
        [514, 291],
        [543, 324],
        [613, 312],
      ],
      '#70343f',
      8,
    )
  }
  if (id === 'G07' || id === 'G15') {
    const [x, y] = at(id === 'G07' ? 'volcan' : 'temple')
    const points = [
      [x, y - 18],
      [x - 42, y + 66],
      [x + 7, y + 51],
      [x - 12, y + 105],
      [x + 62, y + 167],
    ]
    if (id === 'G07' || sin(clock * 9) > 0.45)
      path(c, points, id === 'G07' ? '#ff5a0a' : '#ffffbc', 16)
    if (id === 'G15') {
      c.fillStyle = '#17264a38'
      c.fillRect(-20, -300, 1330, 1350)
      for (let i = 0; i < 66; i++) {
        const rx = (i * 221) % 1290,
          ry = ((i * 167 + clock * 450) % 935) - 95
        path(
          c,
          [
            [rx, ry],
            [rx - 7, ry + 20],
          ],
          '#cefbff9f',
          2,
        )
      }
    }
  }
  if (id === 'G08') {
    for (let i = 0; i < 27; i++) {
      const y = 737 - wave * 183 + 13 * sin(i + clock * 3)
      oval(c, i * 51, y, 48, 42, '#117bc8b4')
      oval(c, i * 51, y - 26, 44, 14, '#bffffbef')
    }
  }
  if (id === 'G09') {
    for (let i = 0; i < 10; i++)
      oval(c, 101 + wave * 109 + sin(i + clock * 4) * 9, 499 - i * 29, 25 + i * 6, 21, '#435a73ad')
  }
  if (id === 'G10') {
    c.fillStyle = '#160b4599'
    c.fillRect(-20, -450, 1330, 1800)
    glow(c, 670, 60, 125, '#ffdb64')
    oval(c, 670, 60, 49, 49, '#161430')
  }
  if (id === 'G11') {
    for (let i = 0; i < 3; i++) {
      const x = 161 + i * 103 + 17 * sin(clock * 3 + i)
      path(
        c,
        [
          [x - 13, 126],
          [x, 230],
        ],
        '#28532d',
        4,
      )
      paintModel(c, 'A01', x, 236 + sin(clock * 4 + i) * 17, 92)
    }
  }
  if (id === 'G12') {
    for (let j = 0; j < 5; j++) paintModel(c, 'print', 182 + j * 76, 247 + j * 29, 67)
    paintModel(c, 'A09', 558 + 24 * sin(clock), 364, 188)
  }
  if (id === 'G13') {
    const [x, y] = at('L04')
    oval(c, x, y + 22, 94, 41, '#bcfcf1')
    oval(c, x, y + 19, 88, 37, '#ffdd83')
    model(c, 'chest', x, y, 93)
  }
  if (id === 'G14') {
    const [x, y] = at('camp')
    path(
      c,
      [
        [x, y - 112],
        [x, y],
      ],
      '#d0fb8b9f',
      62,
    )
    model(c, 'B04', x, y - 122 + sin(clock * 4) * 17, 139)
  }
}
function prophecy(c, id, win, x, y, clock, phase, t) {
  const lift = sin(clock * 3) * 7
  if (typeof win === 'boolean') {
    if (win) {
      glow(c, x, y, 70, '#ffec76d0')
      model(c, { B01: 'shell', B02: 'chest', B03: 'L09', B04: 'market' }[id], x, y + lift, 123)
      if (id === 'B02') text(c, '+12', x, y - 48, 31)
    } else if (id === 'B02') {
      for (let i = 0; i < 11; i++) {
        oval(c, x - 23 + sin(i + clock) * 13, y + 12 * i - 72, 111, 24, '#0d8cac9f')
        const u = x - 122 + i * 26,
          v = y + 91 + sin(clock * 2 + i) * 15
        path(
          c,
          [
            [u - 17, v],
            [u + 13, v + sin(i) * 13],
          ],
          '#733c2b',
          13,
        )
      }
      paintModel(c, 'tentacle', x + 42, y + lift, 142)
    } else if (id === 'B03') {
      path(
        c,
        [
          [x, y],
          [x - 69, y + 133],
          [x + 56, y + 197],
          [x + 89, y + 257],
        ],
        '#ff550c',
        23,
      )
    } else if (id === 'B01') model(c, 'C05', x, y + 12, 131)
    else model(c, 'B04', x + 85 * cos(clock), y - 72 + lift, 131)
    return
  }
  const magnitude = phase === 'evolve' ? 1 - ease(t / 4) : 1
  if (id === 'B02') {
    oval(c, x, y + 32, 142, 71, '#31174966')
    paintModel(c, 'tentacle', x - 33, y - 43 + lift, 165 * magnitude)
    paintModel(c, 'B02', x + 87, y + 34 + lift, 134 * magnitude)
  } else if (id === 'B01')
    model(c, 'B01', x + 93 * cos(clock * 1.35), y + 46 + 15 * sin(clock), 128 * magnitude)
  else if (id === 'B03') model(c, 'egg', x + 13, y - 18 + lift, 87 * magnitude)
  else {
    glow(c, x, y, 91, '#b6ff6b')
    paintModel(c, 'B04', x + lift * 3, y - 65, 115 * magnitude)
  }
}
function encounter(c, sc, x, y, t, clock, important) {
  const q = scenes[sc.id],
    k = sc.id[0]
  const key =
    actor[sc.id] || (k === 'K' ? 'L03' : k === 'P' ? 'chest' : k === 'W' ? 'market' : sc.id)
  const size = (important ? 114 : 80) * (0.87 + 0.13 * ease(t / 0.5))
  const u = x + 11 * sin(clock * 2),
    v = y + 8 * cos(clock * 2)
  if (sc.id === 'L06' || sc.id === 'L01' || sc.id === 'L09') {
    const tx = x - 58 + (sc.level || 0) * 23
    glow(c, tx, y - 18, 58, '#ffda58')
    paintModel(c, 'torch', tx, y - 19, 82)
    text(c, [4, 8, 14, 22, 35][sc.level || 0] + '', tx, y - 61, 29)
  } else if (k === 'D') {
    path(
      c,
      [
        [x - 62, y],
        [x + 62, y],
      ],
      '#ffe168',
      7,
    )
    text(c, q?.icon || '⚔', u, v, 46)
  } else {
    if (!paintModel(c, key, u, v, size)) text(c, q?.icon || '✦', u, v, 40)
    if (k === 'R' && actor[sc.id]) text(c, q.icon, u + 37, v - 22, 29)
  }
  if (sc.id === 'R03') {
    const k = ease((t - 0.4) / 1.6)
    paintModel(c, 'coin', x + 82, y + 48, 84)
    paintModel(c, 'A06', u + (x + 82 - u) * k, v + (y + 45 - v) * k - sin(k * PI) * 64, 79)
  }
  if (sc.done) text(c, '✓', x + 37, y - 14, 34, '#72ffa1')
}
// The only input here is the recipient's public world projection. In particular
// all positions and props are independent of unconfirmed destination choices.
export function landscape(c, s, t, clock, layout) {
  const world = s.world
  if (!world || s.final || ['lobby', 'podium', 'intro'].includes(s.phase)) return
  const mobile = !!layout
  const at = (key) => {
    const a = anchors[key] || anchors.plage
    return mobile ? [a[2] * 2.5, (a[3] - 256) * 2.5 + 360] : a
  }
  c.save()
  if (mobile) {
    c.translate(layout.w / 2, layout.y)
    c.scale(layout.side / 1280, layout.side / 1280)
    c.translate(-640, -360)
  }
  const now = s.phase === 'announce' ? t : 9
  weather(c, world.event, now, clock, at)
  const ongoing = s.phase === 'explore' || s.phase === 'loot'
  const scenes = ongoing ? world.scenes || [] : []
  for (const f of world.fog || []) {
    const [x, y] = at(f.id)
    const opened = scenes.some((sc) => sc.id === f.id)
    site(c, f, x, y, s.phase === 'loot' ? 10 : t, clock, opened)
  }
  const m = world.merchant
  if (m) {
    const [x, y] = at(m.place)
    const f = (m.soon ? 0.36 : 1) * ease(now / 3)
    const left = x < 640
    const u = (left ? 22 : 1258) * (1 - f) + (x + (left ? -64 : 64)) * f,
      v = 601 * (1 - f) + (y + 45) * f
    for (let i = 1; i < 4; i++) oval(c, u + (left ? -1 : 1) * i * 28, v + 34, 22, 3, '#f4fffea0')
    if (m.id !== 'M01' && m.id !== 'M02' && m.id !== 'M05')
      paintModel(c, 'speedboat', u, v + 34, 170)
    model(c, m.id, u, v + 7 * sin(clock * 3), 145)
    if (m.id === 'M01') paintModel(c, 'A02', u + 41, v - 41, 67)
    if (m.id === 'M03') glow(c, u, v - 25, 68, '#a66bfff0')
  }
  const byPlace = {}
  for (const b of world.buildings || []) {
    const [x, y] = at(b.place)
    const j = byPlace[b.place] || 0
    byPlace[b.place] = j + 1
    const built = scenes.find(
      (sc) => sc.done && sc.place === b.place && (sc.id === 'WORK' || sc.id === b.id),
    )
    const grow = s.phase === 'explore' && built ? ease(t / 0.62) : 1
    const px = x + ((j % 3) - 1) * 62
    const py = y + 55 + Math.floor(j / 3) * 47
    if (grow > 0) {
      c.save()
      c.translate(px, py)
      const progress = b.id === 'C01' ? ease(now / 1.9) : 1
      c.scale(grow * (0.05 + progress * 0.95), grow)
      model(c, b.id, 0, 0, 98)
      c.restore()
    }
  }
  if (world.omen && bossSite[world.omen])
    prophecy(c, world.omen, undefined, ...at(bossSite[world.omen]), clock, s.phase, t)
  const aftermath = world.aftermath
  if (aftermath && bossSite[aftermath.code])
    prophecy(c, aftermath.code, aftermath.win, ...at(bossSite[aftermath.code]), clock, s.phase, t)
  if (world.quest) {
    const q = world.quest
    const key = cause[quests.indexOf(q.name)] || 'gem'
    for (let i = 0; i < q.goal; i++) {
      const x = 571 + i * 32,
        y = 357
      oval(c, x, y, 15, 15, i < q.progress ? '#ffeca1' : '#11274988')
      if (i < q.progress) paintModel(c, key, x, y, 42)
    }
  }
  const highlights = scenes.filter((a) => !a.done).slice(0, 2)
  for (const sc of scenes) {
    let [x, y] = at(sc.id[0] === 'L' ? sc.id : sc.place)
    const important = mobile ? sc.players.includes(s.me?.id) : highlights.includes(sc)
    if (important && s.scene) continue
    if (important) glow(c, x, y, 98, '#ffea848c')
    encounter(c, sc, x + (x > 840 ? -103 : 84), y - 21, t, clock, important)
  }
  c.restore()
}

// Close-up on the player's own excursion. The other public scenes stay visible
// on the island. Nothing here needs a vote, an offer or another private answer.
export function closeup(c, s, t, clock, layout, visitor) {
  const event = s.world?.scenes?.find((e) => e.players.includes(s.me?.id))
  if (!event || s.phase !== 'explore' || !s.scene) return
  const { w, h } = layout
  const size = min(w / 350, h / 290)
  const people = event.players.map((id) => s.players.find((p) => p.id === id)).filter(Boolean)
  const hero = people.find((p) => p.id === s.me.id)
  if (!hero || !size) return
  const partner = people.find((p) => p !== hero)
  const key = event.id
  const levels = s.scene.track
  const arrive = ease(t / 0.48)
  const solved = s.scene.done && s.scene.text?.includes('encaiss')
  c.save()
  const veil = c.createLinearGradient(0, h * 0.28, 0, h)
  veil.addColorStop(0, '#03223d00')
  veil.addColorStop(0.68, '#033148a0')
  veil.addColorStop(1, '#032040db')
  c.globalAlpha = arrive
  c.fillStyle = veil
  c.fillRect(0, 0, w, h)
  c.translate(w * 0.5, h - 68 * size + 25 * (1 - arrive))
  c.scale(size, size)
  oval(c, 0, 27, 166, 34, '#00294c80')
  oval(c, 0, 20, 163, 33, '#077990')
  oval(c, 0, 15, 160, 31, '#9cf6e6')
  oval(c, 0, 10, 152, 31, '#d08243')
  oval(c, 0, 6, 152, 30, '#ffe79d')
  const bounce = sin(clock * 4)
  const npc = (p, x, right = false) => {
    oval(c, x, 13, 33, 6, '#92562670')
    visitor(c, p, x, 14, 95, 0, 3 + 3 * bounce, false, solved ? 8 : p.reaction ? 4 : 0, right)
  }
  if (levels) {
    const progress = levels.index
    const goal = [-101, -49, 0, 49, 101][progress] || 0
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 50
      oval(c, x, 7, 27, 10, j < progress ? '#a76839' : '#924c2c')
      oval(c, x, 3, 26, 9, j <= progress ? '#ffbd3d' : '#c07e51')
    }
    if (key === 'L06') cascade(c, 0, -108, ease(t / 0.87), clock)
    else model(c, key, 0, -107, 121)
    glow(c, goal, -65, 74, '#ffda4b95')
    npc(hero, goal)
    paintModel(c, 'torch', goal + 35, -47 + bounce, 86)
    text(c, String(levels.levels[progress]), goal + 35, -93, 23)
  } else if (partner) {
    npc(hero, -86)
    npc(partner, 86, true)
    encounter(c, event, 0, -52, t, clock, true)
  } else {
    const merchant = key.startsWith('M')
    const id = key === 'WORK' ? 'market' : key.startsWith('K') ? 'L03' : actor[key] || key
    const x = 68 + 28 * (1 - arrive)
    npc(hero, -72)
    glow(c, x, -53, 78, merchant ? '#ffb545b0' : '#a1ffb780')
    if (merchant) paintModel(c, 'market', x, -90, 158)
    if (!paintModel(c, id, x, -40 + bounce * 3, 139)) text(c, s.scene.icon || '✦', x, -45, 64)
    if (key === 'M01') paintModel(c, 'A02', x + 40, -90 + bounce * 3, 58)
    if (key === 'R03') {
      paintModel(c, 'coin', -50, 4, 47)
      const k = ease(t / 1.82)
      paintModel(c, 'A06', x + (-40 - x) * k, -17 - 51 * sin(k * PI), 72)
    }
  }
  if (solved)
    for (let i = 0; i < 7; i++) {
      const f = (clock * 0.62 + i / 7) % 1
      paintModel(c, 'coin', -89 + 160 * f, -18 - 86 * sin(f * PI), 41)
    }
  c.restore()
}
