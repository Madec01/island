import { change, give } from './wallet.js'
import { tools, buddies } from './catalog.js'
import { chances, levels, rooms } from './adventure-data.js'

export const bag = (p) => Math.max(0, p.gold - (p.bank || 0))
export const item = (name) => tools.find((o) => o.name === name)
export const random = (r, n) => Math.floor(r.islandRandom() * n)
export const member = (r, id) => r.players.find((q) => q.id === id)
export const party = (r, s) => s.players.map((id) => member(r, id))
export const privateState = (s, p) => s.inputs[p.id]
export function close(s, message) {
  s.done = true
  s.public.done = true
  s.message = message
}
export function earn(r, s, p, n, reason = s.title) {
  if (n) change(r, p, n, reason)
  close(s, reason + ' · ' + (n > 0 ? '+' : '') + n)
}
export function award(r, s, p, name) {
  const full = p.item || r.round >= r.rounds
  give(r, p, name)
  close(s, full ? 'Poche pleine ou dernier tour · +2' : name + ' dans ta poche')
}
export function mark(s, p, key, value, message) {
  p.flags[key] = value
  close(s, message)
}
export function adopt(r, s, p, index) {
  p.buddy = buddies[index]
  p.buddyUntil = r.round + 3
  close(s, p.buddy + ' te rejoint dès la prochaine manche !')
}
export function replacePet(p, name) {
  return p.buddy ? 'Remplace ' + p.buddy + ' par ' + name : 'Adopte ' + name
}
// Forms are rebuilt by the server on every input. Only the explicitly mapped
// display properties are projected. Form callbacks and secret values stay here.
export function form(text = '', extra = {}) {
  const actions = []
  return {
    text,
    actions,
    ...extra,
    add(key, label, apply, options = {}) {
      actions.push({ key, label, apply, ...options })
      return this
    },
    pass(s, label = 'Repartir') {
      return this.add('pass', label, () => close(s, 'Aucune dépense'), { quiet: true })
    },
  }
}
export function settleDepth(r, s, p, amount) {
  if (amount >= 14) p.flags.deep = true
  const delta = amount - (s.credit || 0)
  if (delta) change(r, p, delta, s.title)
  close(s, amount ? amount + ' pièces encaissées' : 'La salle s’effondre · 0 pièce')
}
export function depth(r, s, p) {
  const current = levels[s.level],
    next = levels[s.level + 1],
    risk = chances[s.level]
  const theme = s.id === 'L01' ? 'Plongée' : s.id === 'L09' ? 'Rails' : 'Galerie'
  return form(theme + ' · ' + rooms[s.level] + ' · Seule la somme en jeu est exposée.', {
    track: { levels, index: s.level, risk },
  })
    .add('bank', 'Encaisser ' + current, () => settleDepth(r, s, p, current), { good: true })
    .add(
      'try',
      'Tenter ' + next + ' · risque ' + risk + ' %',
      () => {
        if (random(r, 100) < risk) return settleDepth(r, s, p, 0)
        s.public.level = ++s.level
        if (s.level === levels.length - 1) settleDepth(r, s, p, next)
      },
      { risk: true },
    )
}
export function merchantVisit(p, id) {
  const shops = (p.flags.shops ??= [])
  if (!shops.includes(id)) shops.push(id)
}
export function sale(r, s, p, offers) {
  if (s.pending) {
    const o = offers.find((q) => q.key === s.pending.key)
    if (!o) return form('Offre indisponible.').pass(s)
    return form(o.detail || 'Un seul achat par visite.', { banner: o.label })
      .add(
        'confirm',
        o.price ? 'Payer ' + o.price : 'Confirmer',
        () => {
          if (o.price && !change(r, p, -o.price, o.label)) return
          o.apply()
        },
        { disabled: bag(p) < o.price, good: true },
      )
      .add(
        'back',
        'Retour',
        () => {
          delete s.pending
        },
        { quiet: true },
      )
      .pass(s)
  }
  const ui = form('Sac · ' + bag(p) + ' pièces' + (p.item ? '  |  Poche · ' + p.item : ''))
  for (const o of offers)
    ui.add(
      o.key,
      o.label + (o.price ? ' · ' + o.price : ''),
      () => {
        s.pending = { key: o.key }
      },
      { disabled: bag(p) < o.price },
    )
  return ui.pass(s)
}
export function itemOffer(s, p, o) {
  return {
    key: o.id,
    label: o.name,
    price: o.price,
    detail: o.effect + (p.item ? ' Remplace ' + p.item + '.' : ''),
    apply: () => {
      p.item = o.name
      close(s, o.name + ' · −' + o.price)
    },
  }
}
export function pirate(r, s, p) {
  const offers = s.stock.map((i) => itemOffer(s, p, tools[i]))
  const held = item(p.item)
  if (held) {
    const value = Math.floor(held.price / 2)
    offers.push({
      key: 'sell',
      label: 'Vendre ' + held.name + ' +' + value,
      price: 0,
      detail: 'Ta poche sera libre.',
      apply() {
        p.item = null
        earn(r, s, p, value, 'Vente')
      },
    })
  }
  return sale(r, s, p, offers)
}
