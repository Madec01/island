import { room, add, begin, tick, input, project, advance } from './engine.js'

// La version statique vit dans un seul onglet. Aucun salon réseau n'est créé.
export class Practice {
  readyState = 1
  constructor() {
    queueMicrotask(() => this.onopen())
  }
  close() {
    clearInterval(this.loop)
    this.readyState = 3
  }
  show() {
    const r = this.room
    r.seq++
    this.onmessage({
      data: JSON.stringify({ ...project(r, r.host, Date.now()), tv: false, music: true, speed: 1 }),
    })
  }
  send(raw) {
    const m = JSON.parse(raw)
    if (m.type === 'new') {
      const r = (this.room = room('SOLO',2))
      r.host = add(r, { name: m.name, color: m.color, animal: m.animal }).id
      for (const name of ['Léa', 'Noé', 'Lou']) add(r, { name, bot: true })
      this.loop = setInterval(() => {
        tick(r, Date.now())
        this.show()
      }, 100)
      return this.show()
    }
    const r = this.room,
      now = Date.now()
    if (!r || m.serial !== r.serial) return
    if (m.type === 'mute') r.muted = !r.muted
    if (r.phase === 'lobby') {
      if (m.type === 'bot') add(r, { name: 'Mousse ' + r.uid, bot: true })
      if (m.type === 'remove') r.players = r.players.filter((p) => !p.bot || p.id !== m.player)
      if (m.type === 'intro') r.intro = !r.intro
      if (m.type === 'rounds') r.rounds = m.value
      if (m.type === 'begin') begin(r, now)
    } else if (m.type === 'skipIntro' && r.phase === 'intro') advance(r, now)
    else if (m.type === 'again' && r.phase === 'podium') {
      const players = r.players.map(({ name, bot, color, animal }) => ({
        name,
        bot,
        color,
        animal,
      }))
      const { rounds, intro, muted, serial } = r
      Object.assign(r, room('SOLO',2), { rounds, intro, muted, serial: serial + 1 })
      players.forEach((p) => add(r, p))
      r.host = r.players[0].id
    } else input(r, r.players[0], m, now)
    this.show()
  }
}
