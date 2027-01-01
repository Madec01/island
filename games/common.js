export const animals = ['🐧', '🐸', '🦝', '🐵', '🐼', '🐷', '🐥', '🦈']
const imgs =
  typeof Image === 'undefined'
    ? []
    : animals.map((_, i) => {
        let a = new Image()
        a.src = './art/' + i + '.png'
        return a
      })
export function avatar(c, p, x, y, size = 50) {
  if (!p) return
  c.save()
  c.translate(x, y)
  c.fillStyle = p.color
  c.strokeStyle = '#fff'
  c.lineWidth = 2
  c.beginPath()
  c.arc(0, 0, size * 0.51, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  if (c.canvas?.drawPawn?.(c, p, size)) {
    c.restore()
    return
  }
  let a = imgs[p.animal]
  if (a?.naturalWidth) c.drawImage(a, -size / 2, -size / 2, size, size)
  else {
    c.font = size * 0.8 + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(animals[p.animal], 0, 0)
  }
  c.restore()
}
