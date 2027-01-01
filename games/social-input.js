import { features } from './social-panels.js'
export function inputs(v, ps, id, send, row, button, reveal) {
  const stage = v.stage
  function select(r, choices) {
    const sel = document.createElement('select')
    sel.style.cssText = 'min-width:0;min-height:48px;font-size:16px;padding:3px;flex:1 1 50%'
    choices.forEach(([key, str]) => sel.add(new Option(str, key)))
    r.append(sel)
    return sel
  }
  if (stage === 'number') {
    if (!v.locked) {
      const r = row(),
        input = document.createElement('input')
      input.type = 'text'
      input.inputMode = 'numeric'
      input.maxLength = 3
      input.placeholder = '0 à 999'
      input.style.minWidth = '0'
      input.setAttribute('aria-label', 'Ta réponse')
      r.append(input)
      const submit = () => {
        if (/^\d{1,3}$/.test(input.value)) send({ k: 'number', n: Number(input.value) })
      }
      input.onkeydown = (e) => {
        if (e.key === 'Enter') submit()
      }
      button(r, 'Valider', null, true).onclick = submit
    }
  } else if (v.canPick && !v.locked) {
    let r
    v.choices.forEach((a, n) => {
      if (n % 2 === 0) r = row()
      const b = button(r, a, { k: 'pick', n }, true)
      if (stage === 'agree') b.style.fontSize = '30px'
    })
  } else if (stage === 'line') {
    let r
    v.positions.forEach((a, n) => {
      if (n % 4 === 0) r = row()
      button(r, String(a), { k: 'rank', n }, v.rank === n)
    })
  } else if (stage === 'taboo' && v.card) {
    reveal(
      button(
        row(),
        'Maintenir • ' + (v.speaker === id ? 'Mon mot et les interdits' : 'Les mots interdits'),
      ),
      v.speaker === id
        ? v.card[0] + ' • Interdits ⛔ ' + v.card.slice(1).join(', ')
        : '⛔ ' + v.card.join(', '),
    )
    const r = row()
    if (v.speaker === id) button(r, 'Trouvé !', { k: 'ok' }, true)
    button(r, v.speaker === id ? 'Autre mot' : 'Interdit !', { k: 'skip' })
  } else if (stage === 'counting') {
    const b = button(row(), 'Je parle !', null, true)
    b.style.fontSize = '26px'
    b.onpointerdown = (e) => {
      if (e.isPrimary) {
        e.preventDefault()
        send({ k: 'tap' })
      }
    }
    b.onclick = (e) => {
      if (e.detail === 0) send({ k: 'tap' })
    }
    b.parentNode.style.gridRow = 'span 2'
  } else if (stage === 'compose' && v.options) {
    const r = row()
    v.options.forEach((str, n) => button(r, str, { k: 'part', n }, true))
  } else if (stage === 'map' && v.design && !v.witness) {
    const r = row()
    const piece = select(
      r,
      v.symbols.map((x, i) => [i, x]),
    )
    const cell = select(
      r,
      Array.from({ length: 9 }, (_, i) => [i, 'Case ' + (i + 1)]),
    )
    button(row(), 'Placer sur la carte', null, true).onclick = () =>
      send({ k: 'place', slot: +piece.value, n: +cell.value })
  } else if (stage === 'portrait' && v.design && !v.witness) {
    let r
    features.forEach((items, slot) => {
      if (slot % 2 === 0) r = row()
      const choice = select(r, [
        [-1, ['Visage', 'Chapeau', 'Lunettes', 'Accessoire'][slot]],
        ...items.map((x, i) => [i, x]),
      ])
      choice.options[0].disabled = true
      choice.value = v.design[slot]
      choice.onchange = () => send({ k: 'place', slot, n: +choice.value })
    })
  } else if (stage === 'barter') {
    const name = (i) => ps.find((p) => p.id === i)?.name
    const r = row()
    const goods = select(
      r,
      v.bag.map((item, i) => [i, 'Je donne ' + item]),
    )
    const to = select(
      r,
      ps.filter((p) => p.id !== id).map((p) => [p.id, 'À ' + p.name]),
    )
    const offers = row()
    const btn = button(offers, v.offer ? 'Changer • ' + name(v.offer.to) : 'Proposer', null, true)
    btn.onclick = () => send({ k: 'offer', slot: +goods.value, n: to.value })
    if (v.offer) button(offers, 'Annuler', { k: 'cancel' })
    if (v.incoming.length) {
      const incoming = row()
      const src = select(
        incoming,
        v.incoming.map(({ from, item }, i) => [i, name(from) + ' • ' + item]),
      )
      const accept = button(incoming, 'Accepter', null, true)
      accept.style.flex = '0 1 30%'
      accept.onclick = () => {
        const o = v.incoming[src.value]
        send({ k: 'accept', n: o.from, slot: +goods.value, serial: o.serial })
      }
      return offers
    }
  }
}
