import {
  workshop,
  openWorkshop,
  settleWorkshops,
  casinoForm,
  endCasino,
  openCasino,
} from './adventure-port.js'
import { startEncounter, encounter, crater } from './adventure-encounter.js'
import { initParty, partyForm, endParty } from './adventure-party.js'
import { companion, pets, shop, secretForm } from './adventure-sites.js'
export { eligibleEncounter } from './adventure-encounter.js'
import { secrets, merchants } from './catalog.js'
import { levels, encounters } from './adventure-data.js'
import {
  earn,
  award,
  member,
  party,
  close,
  form,
  depth,
  settleDepth,
  pirate,
  merchantVisit,
} from './adventure-core.js'
import { startDuel, duelForm, duelTick } from './adventure-duel.js'

export { encounters }
function open(r, s) {
  const n = +s.id.slice(1) - 1
  const p = party(r, s)[0]
  if (s.id === 'WORK' || s.id.startsWith('C')) return openWorkshop(r, s, p)
  if (s.id === 'L03' || s.id.startsWith('K')) return openCasino(r, s)
  if (s.id.startsWith('D')) return startDuel(r, s)
  if (s.id.startsWith('R')) return startEncounter(r, s, party(r, s)[0])
  if (s.id.startsWith('P')) return initParty(r, s)
  if (s.id.startsWith('A')) {
    s.title = pets[n].title
    s.icon = pets[n].icon
  }
  if (s.id.startsWith('L')) {
    s.title = secrets[n]?.name
    s.icon = ['🫧', '🐒', '🏮', '🏝️', '⚗️', '💦', '🔮', '🛸', '⛏️', '🕯️'][n]
    if (s.id === 'L10' && p.choice?.exit) {
      if (p.choice.exit === 'temple') award(r, s, p, 'Torche')
      else earn(r, s, p, 4, 'Sortie plage')
    }
    if (['L01', 'L06'].includes(s.id)) {
      s.level = s.public.level = s.id === 'L06' ? 1 : 0
      s.stairs = true
    }
  }
  if (s.id.startsWith('M')) {
    s.title = merchants[n]
    s.icon = ['🏴‍☠️', '🦝', '🔮', '🐢', '🛸'][n]
    merchantVisit(party(r, s)[0], s.id)
    const offset = (r.round * 3) % 20
    s.stock = [0, 6, 13].map((i) => (offset + i) % 20)
  }
}
export function startScenes(r, requests) {
  const seen = new Set()
  r.world.scenes = []
  r.scenes = []
  for (const req of requests) {
    const ids = [...new Set(req.players)]
    if (!ids.length || ids.some((id) => seen.has(id) || !member(r, id))) continue
    for (const id of ids) seen.add(id)
    const pub = {
      id: req.id === 'P02' ? 'D01' : req.id,
      place: req.place,
      players: ids,
      level: 0,
      done: false,
    }
    const s = {
      ...pub,
      pot: req.pot,
      public: pub,
      token: [r.match, r.round, r.serial, r.scenes.length].join('-'),
      inputs: Object.fromEntries(
        ids.map((id, i) => [
          id,
          { seq: 0, n: 0, score: 0, at: -1000, botAt: r.time + 950 + i * 135 },
        ]),
      ),
    }
    r.scenes.push(s)
    r.world.scenes.push(pub)
    open(r, s)
  }
}
function menu(r, s, p) {
  if (s.done) return form(s.message || 'Terminé')
  if (s.game) return casinoForm(r, s, p)
  if (s.plans) return workshop(r, s, p)
  if (s.stairs) return depth(r, s, p)
  if (s.id.startsWith('D')) return duelForm(r, s, p)
  if (s.id === 'M01') return pirate(r, s, p)
  if (s.id.startsWith('M')) return shop(r, s, p)
  if (s.id.startsWith('R')) return encounter(r, s, p)
  if (s.id.startsWith('A')) return companion(r, s, p)
  if (s.id.startsWith('P')) return partyForm(r, s, p)
  if (s.id.startsWith('L')) return secretForm(r, s, p)
  return form('Tu peux reprendre la route.').pass(s)
}
function find(r, p) {
  return p && r.scenes?.find((s) => s.players.includes(p.id))
}
export function sceneView(r, p) {
  const s = find(r, p)
  if (!s) return null
  const { actions, text, ...extra } = menu(r, s, p)
  const { add, pass, ...fields } = extra
  return {
    scene: s.token,
    seq: s.inputs[p.id].seq + 1,
    id: s.id,
    title: s.title,
    icon: s.icon,
    done: s.done,
    text,
    ...fields,
    actions: actions.map(({ apply, ...a }) => a),
  }
}
export function actScene(r, p, a) {
  const s = find(r, p)
  if (
    !s ||
    s.done ||
    !a ||
    s.token !== a.scene ||
    r.time >= r.deadline ||
    a.seq !== s.inputs[p.id].seq + 1
  )
    return false
  if (s.game && r.time >= s.ends) {
    endCasino(r, s, true)
    return false
  }
  const button = menu(r, s, p).actions.find((x) => !x.disabled && x.key === a.key)
  if (!button) return false
  s.inputs[p.id].seq++
  button.apply()
  return true
}
function timeout(r, s) {
  if (s.done) return
  if (s.game) return endCasino(r, s, true)
  if (s.stairs || s.id === 'L09') return settleDepth(r, s, party(r, s)[0], levels[s.level])
  if (s.id === 'R16') return crater(r, s, party(r, s)[0], 8)
  if (s.id.startsWith('P')) return endParty(r, s)
  if (s.id.startsWith('D')) return duelTick(r, s, true)
  close(s, 'Tu conserves tes gains')
}
export function tickScenes(r) {
  settleWorkshops(r)
  for (const s of r.scenes) {
    if (s.done) continue
    if (s.id.startsWith('D')) duelTick(r, s)
    if (s.game) endCasino(r, s)
    if (s.done) continue
    for (const p of party(r, s)) {
      if (s.stairs && p.away) {
        timeout(r, s)
        continue
      }
      const d = s.inputs[p.id]
      if (!p.bot || r.time < d.botAt) continue
      d.botAt = r.time + 590
      const view = sceneView(r, p)
      const options = view.actions.filter((a) => !a.disabled)
      if (!options.length) continue
      const choice =
        options.find((a) => a.key === 'bank' || a.key === 'join' || a.key === 'pass') ||
        options[(r.round + p.animal || 0) % options.length]
      actScene(r, p, { scene: s.token, seq: view.seq, key: choice.key })
    }
  }
}
export function finishScenes(r) {
  if (!r.scenes) return
  settleWorkshops(r, true)
  for (const s of r.scenes || []) timeout(r, s)
}
