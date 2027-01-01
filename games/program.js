import { mix, assign } from '../rules.js'
import { eligible } from './social-client.js'
export const route = 'I01 E01 S01 B02 S05 I04 C03 S07 B03 E04 S11 I06'.split(' ')
export const defaults = {
  mode: 'mix',
  silent: false,
  sound: true,
  mime: true,
  reading: true,
  remote: false,
  boat: true,
  quick: '',
  seated: false,
}
export function configure(r, v) {
  if (r.phase !== 'lobby' || !v) return
  r.options ??= { ...defaults }
  for (const k of Object.keys(defaults)) {
    if (typeof v[k] === 'boolean' && typeof defaults[k] === 'boolean') r.options[k] = v[k]
  }
  if (['mix', 'party'].includes(v.mode)) r.options.mode = v.mode
  if (typeof v.quick === 'string' && /^(|series|I1[12]|S0[1-9]|S1[0-6]|F0[12])$/.test(v.quick))
    r.options.quick = v.quick
}
const group = (key, n) => Array.from({ length: n }, (_, i) => key + String(i + 1).padStart(2, '0'))
export function socialList(r) {
  const n = r.players.length,
    o = r.options
  if (n < 2 || n > 8 || r.players.some((p) => p.bot || p.away)) return []
  return group('S', 16)
    .filter((k) => eligible(k, n, o) && (k !== 'S13' || o.seated))
    .concat(
      n >= 4 && !o.silent && !o.remote && o.reading !== false ? ['F02'] : [],
      n % 2 === 0 ? ['F01'] : [],
    )
}
export const arcade = ['I11', 'I12']
const accusation = ['S01', 'S02', 'S03', 'S10', 'F02']
function genres(pool, wanted, discovery = true) {
  const chosen = []
  function take(family) {
    const code = pool.find((k) => family.includes(k) && !chosen.includes(k))
    if (code && chosen.length < wanted) chosen.push(code)
  }
  take(discovery ? ['S01'] : ['S01', 'S02', 'S03', 'F02'])
  if (chosen.includes('F02')) pool = pool.filter((k) => k !== 'S01')
  else if (pool.includes('S01')) pool = pool.filter((k) => k !== 'F02')
  take(['S05', 'S12'])
  take(['S07', 'S08', 'S09', 'S14', 'S15'])
  take(['F01', 'S11', 'S16'])
  for (const k of pool) {
    if (accusation.includes(k) && chosen.filter((x) => accusation.includes(x)).length >= 2) continue
    take([k])
  }
  return chosen
}
export function prepare(r, opt = {}) {
  const { players, rounds: n, options: o, random: f } = r,
    h = players.length
  const pool = mix(socialList(r), f)
  const discovery = !r.history?.S01topic?.length
  if (r.quick) {
    if (arcade.includes(o.quick)) return assign(players, [o.quick], f)
    if (!pool.length) return []
    const selected = pool.includes(o.quick) ? [o.quick] : genres(pool, 5, discovery)
    return assign(players, selected, f)
  }
  if (
    opt.ref &&
    h === 4 &&
    n === 12 &&
    route.filter((x) => x[0] === 'S').every((k) => pool.includes(k))
  )
    return assign(players, route, f)
  const take = (k, c) => mix(group(k, c), f)
  const I = take('I', 12),
    B = h === 2 ? [] : take('B', 4),
    C = take('C', 3),
    E = h < 4 ? [] : h % 2 ? mix(['E02', 'E03'], f) : take('E', 5)
  const intro = I.splice(
    I.findIndex((x) => ['I01', 'I02', 'I06'].includes(x)),
    1,
  )[0]
  const party = o.mode === 'party'
  const S = genres(pool, (n - 4) / 2 + (party ? 2 : 0), discovery)
  // À deux avec un bot, treize titres d’action existent. F01 sait choisir
  // secrètement par pictogramme, indépendamment du choix humain.
  if (h === 2 && n === 14 && !S.length) S.push('F01')
  const slots = n - S.length - 1
  const rest = [...B.splice(0, n === 10 || party ? 1 : 2), ...C.splice(0, h === 2 ? 2 : 1)]
  // Garde au moins un autre jeu individuel quand les créneaux sont rares.
  rest.push(...E.splice(0, Math.min(2, slots - rest.length - 1)))
  rest.push(...I.splice(0, slots - rest.length))
  while (rest.length < slots) rest.push(C.pop() || B.pop() || E.pop())
  const action = mix(rest, f),
    list = [intro]
  // Répartir régulièrement les créneaux sociaux garantit une respiration
  // entre deux conversations. Le premier reste proche du début.
  const positions = S.map((_, j) =>
    Math.min(
      n - 1 - 2 * (S.length - 1 - j),
      2 + Math.round((j * (n - 3)) / Math.max(1, S.length - 1)),
    ),
  )
  for (let i = 1; i < n; i++) {
    if (positions.includes(i)) list.push(S.shift())
    else {
      const j = action.findIndex((x) => x[0] !== list.at(-1)[0] && (x[0] !== 'B' || i >= 2))
      list.push(action.splice(Math.max(0, j), 1)[0])
    }
  }
  return assign(players, list, f)
}
