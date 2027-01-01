import { duo } from './social-duo.js'
import { performanceGame, tabooGame } from './social-stage.js'
import { line, orchestra, barter, message, count } from './social-circle.js'
import { games as clients, eligible, duration } from './social-client.js'
import { ids, mapPlayers } from './social-tools.js'
import { deduction } from './social-deduction.js'
export { eligible, duration }
const logic = {
  ...deduction,
  S04: performanceGame,
  S05: performanceGame,
  S06: tabooGame,
  S07: duo,
  S08: performanceGame,
  S09: line,
  S10: orchestra,
  S11: barter,
  S12: performanceGame,
  S13: message,
  S14: count,
  S15: duo,
  S16: performanceGame,
}
export function pay(c, code) {
  return mapPlayers(c, (id) => (!c.cancelled && c.state.reward?.[id]) || 0)
}
export function winners(c, code) {
  return (!c.cancelled && c.state.win?.slice()) || []
}
export const games = Object.fromEntries(
  Object.entries(clients).map(([code, g]) => {
    const game = logic[code]
    return [
      code,
      {
        ...g,
        init(c) {
          c.options ??= {}
          c.state = { pub: { code }, memory: c.demo ? {} : (c.history ??= {}) }
          c.scores = mapPlayers(c, () => 0)
          if (
            !c.demo &&
            (!eligible(code, c.players.length, c.options) || c.players.some((p) => p.bot || p.away))
          ) {
            c.cancelled = true
            return
          }
          game.init(c, c.state, c.state.pub)
        },
        input(c, id, a) {
          const s = c.state,
            p = s.pub
          if (
            c.countdown ||
            !a ||
            typeof a !== 'object' ||
            c.cancelled ||
            c.done ||
            c.t >= p.until ||
            p.stage === 'verdict' ||
            !c.players.some((x) => x.id === id && !x.away)
          )
            return
          if (a.k === 'pass') {
            c.cancelled = true
            return
          }
          if (!c.demo && c.players.some((p) => p.away)) return
          game.input(c, s, p, id, a)
        },
        tick(c) {
          if (c.cancelled || c.done) return
          const s = c.state,
            p = s.pub
          if (p.stage !== 'verdict' && !c.demo && c.players.some((p) => p.away)) {
            // Pendant la grâce de reconnexion, ne pas révéler même si un vote expire.
            s.pausedAt ??= c.t
            if (c.t - s.pausedAt >= 4 || c.t >= c.duration) c.cancelled = true
            return
          }
          if (s.pausedAt != null) {
            p.until = Math.min(c.duration, p.until + c.t - s.pausedAt)
            delete s.pausedAt
          }
          if (p.stage === 'verdict') {
            if (c.t + 0.0001 >= p.until) c.done = true
            return
          }
          game.tick(c, s, p, c.t + 0.0001 >= p.until)
          // Une reprise tardive peut avoir décalé plusieurs échéances. Clôturer
          // les étapes encore ouvertes au terme absolu, sans action supplémentaire.
          if (c.t + 0.0001 >= c.duration) {
            for (let n = 0; n < 24 && p.stage !== 'verdict' && !c.cancelled; n++)
              game.tick(c, s, p, true)
            c.done = p.stage === 'verdict'
            if (!c.done) c.cancelled = true
          }
        },
        cleanup(c) {
          c.state = {}
        },
        view(c, id = null) {
          if (c.countdown)
            return {
              code,
              stage: 'countdown',
              heading: c.state.pub.duos ? 'Binômes • Qui décrit en premier ?' : 'Préparez-vous !',
              ...(c.state.pub.duos ? { duos: c.state.pub.duos, round: 1 } : {}),
              hint: g.rule,
              t: 0,
              until: 3,
              from: 0,
              duration: c.duration,
            }
          if (c.cancelled)
            return {
              code,
              stage: 'cancel',
              heading: 'Changement de sujet',
              hint: 'Un instant…',
              t: c.t,
              duration: c.duration,
              from: 0,
              until: c.duration,
            }
          const s = c.state,
            p = s.pub
          const own = ids(c).includes(id) && p.stage !== 'verdict' ? game.view(c, s, p, id) : {}
          return {
            ...p,
            t: c.t,
            duration: c.duration,
            hint: p.heading,
            ...own,
            ...(c.demo ? { hint: g.rule, demo: true } : {}),
          }
        },
      },
    ]
  }),
)
