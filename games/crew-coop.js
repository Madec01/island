import { craft } from './crew-art.js'
import {
  challenge,
  choose,
  ids,
  name,
  index,
  mapPlayers,
  commonScore,
  flash,
  scene,
  box,
  path,
  label,
  icon,
  oval,
  player,
  meter,
  ink,
  cream,
  gold,
  hot,
  mint,
  clamp,
} from './crew-kit.js'

const glyphs = ['☀️', '🧊', '⚡', '❤️', '🌙', '🌿', '🔔', '⚓']
function panel(c, id) {
  const offset = ids(c).indexOf(id)
  return Array.from(
    { length: 4 },
    (_, i) => glyphs[(offset + i) % glyphs.length],
  )
}
function order(c, v, id) {
  const all = ids(c),
    target = all[(all.indexOf(id) + 1) % all.length]
  c.state.orders[id] = {
    target,
    n: Math.floor(c.random() * 4),
    until: c.t + 6 - (3 * c.t) / c.duration,
    show: false,
  }
}
export const C03 = challenge(
  'C03',
  'Décollage immédiat',
  'Annonce la commande et écoute tes amis !',
  {
    init(c, v) {
      v.progress = 0
      v.goal = Math.ceil(c.players.length * c.duration * 0.29)
      c.state.orders = {}
      for (const id of ids(c)) order(c, v, id)
    },
    input(c, v, id, a) {
      const req = c.state.orders
      if (a.k === 'send') {
        req[id].show = true
        flash(c, id, '📣')
        return
      }
      if (a.k !== 'key' || !index(a.n, 4)) return
      const from = ids(c).find((p) => req[p].target === id)
      const r = req[from]
      if (c.t < (r.lock || 0)) return
      if (r.n === a.n) {
        v.progress++
        flash(c, id, '⭐')
        order(c, v, from)
        req[from].lock = c.t + 0.7
      } else {
        flash(c, id, '💨')
        r.lock = c.t + 1.1
      }
    },
    bot(c, v, id, go) {
      const r = Object.values(c.state.orders).find((r) => r.target === id)
      go('send')
      if (r.show && c.random() < 0.54) go('key', r.n)
      return 0.89 + c.random() * 0.4
    },
    tick(c, v) {
      for (const [id, r] of Object.entries(c.state.orders))
        if (c.t >= r.until) {
          flash(c, id, '⌛')
          order(c, v, id)
        }
      commonScore(c, v.progress >= v.goal)
    },
    view(c, v, id) {
      if (!id) return {}
      const own = c.state.orders[id],
        incoming = Object.values(c.state.orders).find((r) => r.target === id)
      return {
        keys: panel(c, id),
        symbol: panel(c, own.target)[own.n],
        msg: incoming.show ? incoming.n : null,
        order: own.n,
        target: name(c, own.target),
        sent: own.show,
        hint:
          'Dis à ' +
          name(c, own.target) +
          ' de toucher ' +
          panel(c, own.target)[own.n] +
          ' • ' +
          Math.ceil(own.until - c.t) +
          ' s',
      }
    },
    buttons(v) {
      return {
        cols: 4,
        items: [
          [
            (v.sent ? '✓ ' : '📣 ') + v.target + ' ' + v.symbol,
            'send',
            0,
            !v.sent,
            4,
          ],
          ...v.keys.map((text, i) => [text, 'key', i, v.msg === i]),
        ],
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#111b48', '#764dac')
      for (let i = 0; i < 48; i++)
        oval(g, (i * 173) % 960, (i * 723 + 31 * t) % 540, 2, 2, cream)
      const stage = clamp(v.progress / v.goal)
      oval(g, 480, 698, 770, 285, '#4573ad')
      oval(g, 480, 735, 770, 300, '#14406a')
      const y = 347 - 184 * stage + Math.cos(6 * t) * 5
      craft(g, 480, y + 26, t)
      ps.forEach((p, i) => {
        const x = i % 2 === 0 ? 148 : 812,
          py = 124 + 112 * Math.floor(i / 2)
        box(g, x - 128, py - 40, 256, 80, ink, 36)
        player(g, v, ps, p.id, x - 84, py, 62, me)
        label(g, p.name, x + 36, py, 27, cream, false, 151)
      })
      meter(
        g,
        v.progress >= v.goal
          ? 'Décollage réussi !'
          : 'Poussée  ' + v.progress + ' / ' + v.goal,
        v.progress,
        v.goal,
      )
    },
  },
)

export const C01 = challenge(
  'C01',
  'Tous à la cale !',
  'Bouche les fuites et glisse vers le haut pour écoper.',
  {
    init(c, v) {
      v.water = 35
      v.leaks = [1, 4]
      c.state.pump = {}
      v.next = 1
    },
    input(c, v, id, a) {
      if (a.k === 'patch' && v.leaks.includes(a.n)) {
        v.leaks.splice(v.leaks.indexOf(a.n), 1)
        flash(c, id, '🔨')
        v.last = { n: a.n, id, t: c.t }
      }
      if (a.k === 'bucket' && c.t >= (c.state.pump[id] || 0)) {
        v.water = Math.max(0, v.water - 12 / c.players.length)
        c.state.pump[id] = c.t + 0.74
        flash(c, id, '🪣')
      }
    },
    bot(c, v, id, go) {
      if (v.leaks.length && (v.water < 25 || c.random() < 0.63))
        go('patch', choose(c, v.leaks))
      else if (v.water >= 15) go('bucket')
      return 0.83 + c.random() * 0.54
    },
    tick(c, v) {
      if (c.t >= v.next) {
        const free = [0, 1, 2, 3, 4, 5].filter((n) => !v.leaks.includes(n))
        if (free.length) v.leaks.push(choose(c, free))
        v.next =
          c.t +
          2.7 /
            (0.75 + c.players.length * 0.58) /
            (1 + (0.73 * c.t) / c.duration)
      }
      v.water = clamp(
        v.water + c.dt * (1.55 + (v.leaks.length * 5) / c.players.length),
        0,
        100,
      )
      commonScore(c, v.water < 100)
    },
    view() {
      return {}
    },
    buttons(v) {
      return {
        cols: 4,
        swipe: 'bucket',
        items: [
          ...Array.from({ length: 6 }, (_, i) => [
            v.leaks.includes(i) ? '💦 ' + (i + 1) : '· ' + (i + 1),
            'patch',
            i,
            v.leaks.includes(i),
          ]),
          ['🪣 ↑', 'bucket', null, false, 2],
        ],
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#744230', '#26151a')
      for (let i = 0; i < 13; i++)
        box(g, i * 76, 0, 72, 540, i % 2 ? '#975936' : '#a66b40', 5)
      for (let i = 0; i < 6; i++) {
        const x = 180 + 300 * (i % 3),
          y = 153 + 148 * Math.floor(i / 3)
        if (!g.canvas?.drawModel?.(g, v.leaks.includes(i) ? 'teamLeak' : 'teamSeal', x, y, 182)) {
          oval(g, x, y, 76, 66, '#52272b')
          oval(g, x, y, 66, 59, '#dca55b')
          oval(g, x, y, 54, 49, v.leaks.includes(i) ? '#0985ba' : '#734536')
        }
        if (v.leaks.includes(i))
          for (let j = 0; j < 20; j++) {
            const f = (t * 1.6 + j / 20) % 1
            oval(
              g,
              x + Math.sin(j) * f * 65,
              y - 86 * f + 300 * f * f,
              7 + f * 10,
              13,
              '#6be8ff',
            )
          }
        label(g, i + 1, x, y, 49, v.leaks.includes(i) ? gold : cream)
        if (v.last?.n === i && v.t - v.last.t < 1)
          player(g, v, ps, v.last.id, x + 65, y, 62, me)
      }
      for (let i = 0; i <= 96; i++)
        box(
          g,
          i * 10,
          510 - v.water * 4 + 10 * Math.sin(i * 0.22 + t * 3),
          10,
          540,
          '#0eb4e6b5',
          0,
        )
      ps.forEach((p, i) =>
        player(
          g,
          v,
          ps,
          p.id,
          ((i + 0.5) * 960) / ps.length,
          467 + 7 * Math.sin(t * 3 + i),
          67,
          me,
        ),
      )
      meter(
        g,
        'Eau à bord • ' + Math.floor(v.water) + ' %',
        v.water,
        100,
        180,
        15,
        600,
        v.water > 70 ? hot : '#3e94df',
      )
    },
  },
)

function wind(c, v) {
  v.wind = v.next
  const n = Math.max(1, Math.floor(c.players.length * 0.58))
  v.next = choose(c, [-1, 1]) * (1 + Math.floor(c.random() * n))
  v.at = c.t + 4.4
}
export const C02 = challenge(
  'C02',
  'Pont suspendu',
  'Répartissez votre poids pour traverser ensemble.',
  {
    init(c, v) {
      v.next = 0
      v.progress = 0
      v.pos = mapPlayers(c, () => 0)
      wind(c, v)
      v.balance = 0
    },
    input(c, v, id, a) {
      if (a.k === 'step' && index(a.n, 3)) v.pos[id] = a.n - 1
    },
    bot(c, v, id, go) {
      const balance = v.wind + Object.values(v.pos).reduce((a, b) => a + b, 0)
      if (c.random() < 0.6 && balance !== 0)
        go('step', clamp(v.pos[id] + 1 - Math.sign(balance), 0, 2))
      return 0.45 + c.random() * 0.7
    },
    tick(c, v) {
      if (c.t >= v.at) wind(c, v)
      v.balance = v.wind + Object.values(v.pos).reduce((a, b) => a + b, 0)
      if (!v.balance)
        v.progress = clamp(v.progress + c.dt / (c.duration * 0.61))
      commonScore(c, v.progress >= 1)
    },
    view(c, v, id) {
      return {
        hint: v.balance
          ? 'Compense ' +
            Math.abs(v.balance) +
            ' vers la ' +
            (v.balance > 0 ? 'gauche' : 'droite')
          : 'Équilibre parfait • Tiens bon !',
      }
    },
    buttons(v, ps, me) {
      return {
        items: ['◀ Gauche', 'Centre', 'Droite ▶'].map((x, i) => [
          x,
          'step',
          i,
          v.pos[me] === i - 1,
        ]),
      }
    },
    draw(g, v, ps, me, t) {
      scene(g, t, '#7dc954', '#076967')
      for (let i = 0; i < 12; i++)
        icon(g, '🌴', (i * 99) % 1000, 90 + 38 * Math.sin(i), 115)
      box(g, 0, 379, 960, 180, '#1884b8', 0)
      for (let i = 0; i < 16; i++)
        icon(g, '🌊', (i * 85) % 1000, 464 + 22 * Math.sin(t * 2 + i), 86)
      g.save()
      g.translate(480, 309)
      g.rotate(clamp(v.balance * 0.105, -0.28, 0.28) + Math.sin(t * 3) * 0.008)
      for (const side of [-1, 1])
        path(
          g,
          [
            [side * 400, 21],
            [side * 510, -430],
          ],
          '#5a3327',
          12,
        )
      box(g, -436, 8, 872, 38, '#4e3025')
      for (let i = 0; i < 18; i++)
        if (!g.canvas?.drawModel?.(g, 'teamPlank', -408 + i * 48, 18, 66))
          box(g, -430 + i * 48, 0, 44, 35, '#d59251', 5)
      for (let j = -1; j <= 1; j++) {
        const list = ps.filter((p) => v.pos[p.id] === j)
        list.forEach((p, i) =>
          player(
            g,
            v,
            ps,
            p.id,
            270 * j + 63 * ((i % 4) - (Math.min(list.length, 4) - 1) / 2),
            -38 - 68 * Math.floor(i / 4),
            58,
            me,
          ),
        )
      }
      g.restore()
      const arrow = (n) => (n < 0 ? '◀ ' : n > 0 ? '▶ ' : '• ') + Math.abs(n)
      meter(
        g,
        'Traversée • ' + Math.floor(v.progress * 100) + ' %',
        v.progress,
        1,
      )
      label(
        g,
        'Vent ' +
          arrow(v.wind) +
          '    /    Dans ' +
          Math.ceil(v.at - v.t) +
          ' s   ' +
          arrow(v.next),
        480,
        108,
        33,
        gold,
      )
      label(
        g,
        v.balance ? 'Écart  ' + arrow(v.balance) : 'Équilibre !',
        480,
        492,
        41,
        v.balance ? cream : mint,
      )
    },
  },
)
