import { tools } from './catalog.js'
import { change, give } from './wallet.js'
import { bag, close, form, party, privateState, random } from './adventure-core.js'

const names = ['Pacte ou trahison', 'Duel', 'Enchères', 'Alliance', 'Proposition de départ', 'Troc']
export function initParty(r, s) {
  const i = +s.id.slice(1) - 1
  s.title = names[i]
  s.icon = ['🤝', '⚔️', '💰', '🧰', '💬', '🔄'][i]
  if ((![2, 3].includes(i) && s.players.length !== 2) || s.players.length < 2)
    close(s, 'Partage simple')
  if (s.id === 'P06' && party(r, s).some((p) => !p.item)) close(s, 'Pas de troc possible')
  if (s.id === 'P03') s.lot = tools[random(r, 20)]
}
function settle(r, s) {
  const group = party(r, s),
    [p, q] = group
  const states = group.map((p) => privateState(s, p)),
    [u, v] = states
  if (!states.every((d) => d.lock)) return
  if (s.id === 'P01') {
    const a = r.results[p.id].gain,
      b = r.results[q.id].gain
    if (!u.steal && !v.steal) return close(s, 'Pacte tenu · partage')
    const pot = s.pot || a + b
    change(r, p, (u.steal && !v.steal ? pot : 0) - a, 'Pacte')
    change(r, q, (v.steal && !u.steal ? pot : 0) - b, 'Pacte')
    close(
      s,
      u.steal && v.steal ? 'Deux vols · aucun gain' : (u.steal ? p : q).name + ' prend le pot',
    )
  } else if (s.id === 'P03') {
    const top = Math.max(...states.map((d) => d.bid))
    if (!top) return close(s, 'Objet invendu')
    const tied = group.filter((p) => privateState(s, p).bid === top),
      winner = tied[random(r, tied.length)]
    if (!change(r, winner, -top, 'Enchères')) return close(s, 'Vente annulée')
    give(r, winner, s.lot.name)
    close(s, winner.name + ' remporte la vente · ' + top)
  } else if (s.id === 'P04') {
    const times = states.map((d) => d.when).filter(Number.isFinite)
    const ok = times.length > 1 && Math.max(...times) - Math.min(...times) <= 1250
    if (ok) for (const p of group) if (privateState(s, p).when != null) change(r, p, 3, 'Alliance')
    close(s, ok ? 'Alliance réussie · +3 chacun' : 'Partage ordinaire')
  } else if (s.id === 'P06') {
    ;[p.item, q.item] = [q.item, p.item]
    close(s, 'Objets échangés')
  }
}
function departure(r, s, q) {
  const [a, b] = party(r, s),
    cost = s.price,
    part = r.results[b.id].gain
  if (q !== b || !cost || bag(a) < cost || bag(b) < part) return close(s, 'Accord impossible')
  const pot = s.pot || part + r.results[a.id].gain
  change(r, a, -cost, 'Départ · proposition')
  change(r, b, cost, 'Départ · accord')
  change(r, b, -part, 'Part cédée')
  change(r, a, pot - r.results[a.id].gain, 'Pot repris')
  close(s, a.name + ' reprend le pot · ' + cost + ' pour ' + b.name)
}
export function partyForm(r, s, p) {
  const d = privateState(s, p),
    [a, b] = party(r, s)
  if (d.lock) return form('Choix enregistré. En attente du groupe…')
  const share = () => close(s, 'Partage simple')
  const lock = () => {
    d.lock = true
    settle(r, s)
  }
  const ui = form()
  const no = () => ui.add('pass', 'Garder ma part', share, { quiet: true })
  if (s.id === 'P01') {
    if (!s.ready) {
      if (d.ready) return form('Accord demandé…')
      ui.text = 'Deux vols annulent les deux parts. Un seul voleur prend tout.'
      ui.add('join', 'Accepter le risque', () => {
        d.ready = true
        s.ready = s.players.every((id) => s.inputs[id].ready)
      })
      return no()
    }
    ui.text = 'Votre décision reste secrète.'
    return ui
      .add('share', 'Partager', () => {
        d.steal = false
        lock()
      })
      .add(
        'steal',
        'Voler',
        () => {
          d.steal = true
          lock()
        },
        { risk: true },
      )
  }
  if (s.id === 'P03') {
    d.amount ??= Math.min(1, bag(p))
    ui.text =
      s.lot.name + ' · sac ' + bag(p) + (p.item ? ' · poche pleine, lot converti en +2' : '')
    ui.add('less', '−1', () => d.amount--, { disabled: d.amount <= 1 })
    ui.add('more', '+1', () => d.amount++, { disabled: d.amount >= bag(p) })
    ui.add(
      'offer',
      'Miser ' + d.amount,
      () => {
        d.bid = d.amount
        lock()
      },
      { disabled: !d.amount || d.amount > bag(p), good: true },
    )
    return ui.add(
      'pass',
      'Passer',
      () => {
        d.bid = 0
        lock()
      },
      { quiet: true },
    )
  }
  if (s.id === 'P04') {
    const t = Math.max(0, Math.ceil((r.start + 5000 - r.time) / 1000))
    ui.text = 'Appuyez ensemble à zéro · +3 chacun.'
    return ui
      .add(
        'touch',
        t ? 'Prêts ? ' + t : 'Maintenant !',
        () => {
          d.when = r.time
          lock()
        },
        { good: t === 0 },
      )
      .add('pass', 'Passer', lock, { quiet: true })
  }
  if (s.id === 'P05') {
    if (p === a && !s.price) {
      ui.text = 'Propose des pièces à ' + b.name + ' pour reprendre le pot.'
      for (let i = 1; i <= 5; i++)
        ui.add(
          'price' + i,
          '' + i,
          () => {
            s.price = i
          },
          { disabled: bag(a) < i },
        )
      ui.columns = 3
      return no()
    }
    if (!s.price || p === a) {
      ui.text = 'En attente de ' + (p === a ? b : a).name + '…'
      return no()
    }
    ui.text = 'Céder ta part de ' + r.results[p.id].gain + ' à ' + a.name + ' ?'
    ui.add('accept', 'Accepter ' + s.price, () => departure(r, s, p))
    return no()
  }
  ui.text = 'Échanger ' + p.item + ' contre ' + (a === p ? b : a).item + ' ?'
  ui.add('trade', 'Accepter le troc', lock)
  return no()
}
export function endParty(r, s) {
  if (s.id === 'P03' || s.id === 'P04') {
    for (const p of party(r, s)) {
      const d = privateState(s, p)
      if (!d.lock) {
        d.lock = true
        d.bid = 0
      }
    }
    settle(r, s)
  } else close(s, 'Partage simple')
}
