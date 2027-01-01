import * as teams from './crew-team.js'
import * as boss from './crew-boss.js'
import * as coop from './crew-coop.js'
import * as bluff from './crew-bluff.js'
import { portrait } from './crew-mobile.js'

export const games = Object.fromEntries(
  Object.entries({ ...teams, ...boss, ...coop, ...bluff }).map(([code, game]) => [
    code,
    portrait(game),
  ]),
)
