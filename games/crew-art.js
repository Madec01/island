import { box, path, label, oval, ink, cream, gold, hot, mint } from './crew-kit.js'

/** Toutes les coordonnées sont locales aux personnages, sur le canevas de jeu 960 × 540. */
export function fin(g, x, y, direction, t) {
  g.save()
  g.translate(x, y)
  g.scale(direction, 1)
  oval(g, -4, 27, 64, 16, '#01436d60')
  for (let i = 0; i < 8; i++) {
    const f = (t * 2 + i / 8) % 1
    oval(g, -36 - 54 * f, 14 + Math.sin(i * 7) * 22, 11 * (1 - f), 6 * (1 - f), '#eaffff99')
  }
  if (g.canvas?.drawModel?.(g, 'teamShark', 0, 0, 157)) {
    g.restore()
    return
  }
  g.save()
  g.translate(-38, -2)
  g.rotate(0.26 * Math.sin(t * 9))
  path(
    g,
    [
      [6, -5],
      [-31, -29],
      [-23, -1],
      [-32, 24],
      [4, 7],
    ],
    '#1b517e',
  )
  g.restore()
  path(
    g,
    [
      [-26, -17],
      [-27, -48],
      [7, -22],
    ],
    '#194670',
  )
  oval(g, 0, 1, 53, 33, ink)
  oval(g, 0, -1, 50, 29, '#548ecd')
  oval(g, 9, 10, 42, 19, cream)
  path(
    g,
    [
      [-12, 6],
      [-37, 29],
      [3, 15],
    ],
    '#275b98',
  )
  oval(g, 23, -9, 12, 12, cream)
  oval(g, 26, -8, 7, 9, ink)
  path(
    g,
    [
      [7, -22],
      [34, -15],
    ],
    ink,
    5,
  )
  path(
    g,
    [
      [7, 7],
      [43, 8],
      [33, 23],
      [16, 21],
    ],
    '#b33151',
  )
  for (let i = 0; i < 3; i++)
    path(
      g,
      [
        [10 + 11 * i, 7],
        [19 + 11 * i, 7],
        [15 + 11 * i, 15],
      ],
      cream,
    )
  g.restore()
}
export function flyingSaucer(g, x, y, t) {
  g.save()
  g.translate(x, y)
  oval(g, 0, 42, 62, 18, '#001c3d6c')
  g.rotate(0.09 * Math.sin(t * 5))
  if (g.canvas?.drawModel?.(g, 'teamSaucer', 0, 0, 158)) {
    g.restore()
    return
  }
  oval(g, 0, -8, 38, 34, '#1d224e')
  oval(g, 0, -8, 34, 31, '#70ebee')
  oval(g, -15, -24, 8, 5, cream)
  oval(g, 0, -3, 20, 19, '#95ed5a')
  for (const sign of [-1, 1]) oval(g, sign * 9, -8, 5, 8, ink)
  oval(g, 0, 8, 67, 21, ink)
  oval(g, 0, 4, 63, 18, '#8645cf')
  oval(g, 0, -1, 59, 12, '#dc9fff')
  for (let i = 0; i < 7; i++) {
    const a = (2 * Math.PI * i) / 7 + t * 2
    if (Math.sin(a) > 0) oval(g, 55 * Math.cos(a), 8 + 7 * Math.sin(a), 6, 4, i % 2 ? mint : gold)
  }
  g.restore()
}
export function ring(g, x, y, color, size, t) {
  g.save()
  g.translate(x, y + 3 * Math.sin(t * 4))
  g.scale(size, size * 0.8)
  oval(g, 0, 9, 28, 27, '#01274b70')
  if (!g.canvas?.drawModel?.(g, 'teamBuoy', 0, 0, 72)) {
    for (let i = 0; i < 8; i++) {
      g.beginPath()
      g.arc(0, 0, 21, (i * Math.PI) / 4, ((i + 1) * Math.PI) / 4 + 0.03)
      g.lineCap = 'butt'
      g.lineWidth = 12
      g.strokeStyle = i % 2 ? cream : '#ff512f'
      g.stroke()
    }
  }
  oval(g, 0, 0, 13, 13, color)
  g.restore()
}
export function crystal(g, x, y, t) {
  g.save()
  g.translate(x, y + 5 * Math.sin(t * 3))
  oval(g, 0, 35, 34, 9, '#48dcff3b')
  if (g.canvas?.drawModel?.(g, 'teamGem', 0, 0, 80)) {
    g.restore()
    return
  }
  path(
    g,
    [
      [-32, -11],
      [-20, -28],
      [19, -28],
      [32, -11],
      [0, 26],
    ],
    '#f6ffff',
  )
  path(
    g,
    [
      [-28, -11],
      [-18, -23],
      [17, -23],
      [28, -11],
      [0, 20],
    ],
    '#00bdd9',
  )
  path(
    g,
    [
      [-28, -11],
      [28, -11],
      [0, 20],
    ],
    '#2686e9',
  )
  path(
    g,
    [
      [-11, -11],
      [11, -11],
      [0, 20],
    ],
    '#82f9ff',
  )
  path(
    g,
    [
      [-11, -11],
      [11, -11],
      [0, -23],
    ],
    cream,
  )
  const d = 9 + Math.sin(t * 4) * 6
  path(
    g,
    [
      [21, -19 - d],
      [21, -19 + d],
    ],
    cream,
    3,
  )
  path(
    g,
    [
      [21 - d, -19],
      [21 + d, -19],
    ],
    cream,
    3,
  )
  g.restore()
}
export function temple(g, x, y) {
  g.save()
  g.translate(x, y)
  oval(g, 0, 35, 61, 19, '#190d29aa')
  if (g.canvas?.drawModel?.(g, 'teamTemple', 0, 0, 145)) {
    g.restore()
    return
  }
  box(g, -42, -23, 84, 66, '#251935', 4)
  box(g, -54, 28, 108, 14, '#dc8844', 4)
  box(g, -48, 20, 96, 12, gold, 4)
  for (const side of [-1, 1]) {
    box(g, side * 33 - 10, -24, 20, 46, '#d98131', 4)
    for (let i = 0; i < 3; i++) box(g, side * 33 - 10, -21 + i * 14, 17, 11, '#ffcb59', 2)
  }
  path(
    g,
    [
      [-58, -18],
      [0, -56],
      [58, -18],
    ],
    gold,
  )
  label(g, '☀', 0, -30, 29, cream)
  g.restore()
}
export function clearing(g, x, y, t) {
  oval(g, x, y + 18, 57, 23, '#0e423b')
  if (g.canvas?.drawModel?.(g, 'teamBush', x, y + 2 * Math.sin(t * 3), 145)) return
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI
    oval(
      g,
      x + Math.cos(a) * 32,
      y - Math.sin(a) * 16 + 3 * Math.sin(t * 3 + a),
      23,
      20,
      i % 2 ? '#409e40' : '#7bc441',
    )
    oval(g, x + Math.cos(a) * 34, y - Math.sin(a) * 17 - 11, 9, 5, '#b3dc52')
  }
  for (const dx of [-28, 0, 33]) oval(g, x + dx, y + 4, 4, 4, '#ffe382')
}
export function craft(g, x, y, t) {
  g.save()
  g.translate(x, y)
  g.rotate(0.055 * Math.sin(t * 4))
  for (let i = 0; i < 16; i++) {
    const f = (t * 1.1 + i / 16) % 1
    oval(
      g,
      Math.sin(i * 5) * f * 65,
      74 + f * 165,
      13 + f * 32,
      22 + f * 24,
      f > 0.48 ? '#fdf1df88' : i % 2 ? gold : '#f78036',
    )
  }
  if (g.canvas?.drawModel?.(g, 'teamRocket', 0, 0, 282)) {
    g.restore()
    return
  }
  for (const sign of [-1, 1]) {
    path(
      g,
      [
        [sign * 31, -6],
        [sign * 78, 28],
        [sign * 84, 103],
        [sign * 35, 70],
      ],
      ink,
    )
    path(
      g,
      [
        [sign * 36, 2],
        [sign * 73, 31],
        [sign * 78, 90],
        [sign * 38, 65],
      ],
      hot,
    )
  }
  box(g, -36, 53, 72, 37, ink, 11)
  oval(g, 0, -3, 54, 102, ink)
  oval(g, 0, -3, 48, 96, cream)
  path(
    g,
    [
      [-44, -50],
      [-27, -87],
      [0, -119],
      [27, -87],
      [44, -50],
    ],
    hot,
  )
  box(g, -42, 41, 84, 24, hot, 5)
  oval(g, 0, -6, 38, 38, ink)
  oval(g, 0, -6, 31, 31, '#40bcea')
  oval(g, -11, -19, 10, 6, '#ddfffc')
  g.restore()
}
export function crate(g, x, y, size) {
  g.save()
  g.translate(x, y)
  if (g.canvas?.drawModel?.(g, 'teamCargo', 0, 0, size * 1.64)) {
    g.restore()
    return
  }
  g.scale(size / 56, size / 56)
  box(g, -29, -29, 58, 58, '#48202b', 8)
  box(g, -25, -25, 50, 50, '#f5bb60', 5)
  box(g, -19, -19, 38, 38, '#af5b31', 3)
  for (const sign of [-1, 1])
    path(
      g,
      [
        [sign * 19, -19],
        [-sign * 19, 19],
      ],
      '#ffd078',
      6,
    )
  for (const i of [-1, 1]) for (const j of [-1, 1]) oval(g, i * 21, j * 21, 2.4, 2.4, ink)
  g.restore()
}
