import './voyage.css'
import { tools, merchants } from './games/catalog.js'
import { showScene } from './games/adventure-ui.js'

const drafts = new WeakMap()
const join = (...parts) => parts.filter(Boolean).join(' · ')
const signed = (n) => (n > 0 ? '+' + n : String(n))
function node(type, cls, text) {
  const el = document.createElement(type)
  if (cls) el.className = cls
  if (text != null) el.textContent = text
  return el
}
function button(action, cls, text, run, pressed) {
  const b = node('button', cls, text)
  b.dataset.a = action
  if (pressed != null) b.setAttribute('aria-pressed', String(!!pressed))
  b.onclick = (e) => {
    e.stopPropagation()
    if (b.isConnected) run()
  }
  return b
}
function dropdown(id, label, list, value, change) {
  const box = node('select')
  box.id = id
  box.setAttribute('aria-label', label)
  for (const [k, v] of list) box.add(new Option(v, k, false, value === k))
  box.onchange = () => change(box.value)
  return box
}
function purse(s, me) {
  const player = s.players.find((p) => p.id === me.id)
  const bank = player.bank || 0
  return { bank, pocket: me.pocket ?? player.gold - bank, player }
}
function status(s, me) {
  const { bank, pocket, player } = purse(s, me)
  return join(
    'Sac ' + pocket,
    'Coffre ' + bank,
    me.tip?.includes(player.buddy) ? '' : player.buddy,
    me.tip,
  )
}
function goal(w) {
  const q = w.quest
  return q ? join('✦ ' + q.name, q.progress + '/' + q.goal, q.hint) : ''
}
function banner(s) {
  const w = s.world
  const merchant = w.merchant
  const news = join(
    w.aftermath?.effect,
    s.event,
    w.note,
    merchant && (merchant.soon ? 'Bientôt · ' : '') + merchants[+merchant.id.slice(1) - 1],
  )
  return join(news, w.camp, s.round === 1 && '⚡ À plusieurs, plouf !', s.round===s.rounds&&'Dernière chance pour ta poche')
}

function choice(s, me, send, el, canvas, brief) {
  let draft = drafts.get(el)
  if (!draft) {
    draft = { value: { ...me.choice } }
    drafts.set(el, draft)
  }
  const d = draft.value
  if (me.ready) {
    canvas.dataset.selected = me.choice?.place || d.place || ''
    canvas.onPlace = null
    const site = s.places.find((p) => p.id === canvas.dataset.selected)
    brief.textContent = goal(s.world)
    el.replaceChildren(
      node('h2', '', '✓ Choix verrouillé'),
      node('p', '', join(site?.name, s.ready + ' / ' + s.players.length + ' prêts')),
    )
    return
  }
  const { pocket } = purse(s, me)
  const item = tools.find((i) => i.name === me.item)
  const fake = me.flags?.fake === s.round
  const key = JSON.stringify([d, s.places, me.item, me.tip, me.zoom, fake])
  brief.textContent = join(s.event, s.world.note, s.ready + ' / ' + s.players.length + ' prêts')
  if (draft.key === key) return
  draft.key = key
  const current = s.places.find((p) => p.id === d.place)
  const options = [...(current?.offers || [])]
  if (current && d.use && ['Grappin', 'Téléporteur'].includes(me.item)) {
    for (const site of s.places)
      for (const o of site.offers || []) {
        if (!o.id.startsWith('L') || options.some((local) => local.id === o.id)) continue
        if (me.item === 'Téléporteur' && !s.world.fog.some((z) => z.id === o.id && z.open)) continue
        options.push({ ...o, site, label: site.name + ' · ' + o.label })
      }
  }
  const offer = options.find((o) => o.id === d.scene)
  const target = d.use && ['Boomerang', 'Échange', 'Fausse carte'].includes(me.item)
  function update(change) {
    Object.assign(d, change)
    if (d.place) send('pick', { ...d })
    choice(s, me, send, el, canvas, brief)
  }
  canvas.dataset.selected = offer?.site?.id || d.place || ''
  canvas.onPlace = (place) => {
    if (place !== d.place || offer?.site) update({ place, scene: '', exit: '' })
  }
  const preview = node('div')
  preview.id = 'selection'
  preview.setAttribute('aria-live', 'polite')
  const destination = offer?.site || current
  const normal =
    destination &&
    (destination.masked || destination.gold === null
      ? (destination.range || '4–30') + ' pièces'
      : destination.gold
        ? destination.gold + ' à partager'
        : destination.id === 'camp'
          ? 'Dépôt intégral + bouée'
          : 'Objet')
  if (!current) preview.append('Touche une pancarte sur l’île')
  else {
    const insured =
      destination.id === 'camp' ||
      offer?.id === 'L10' ||
      s.world.fog?.some((z) => z.id === offer?.id && !z.open)
    const cap = insured ? 0 : (me.cap ?? Math.min(10, Math.floor(pocket / 4)))
    const risk = join(
      destination.crack && '⚡ À plusieurs, 0',
      cap > 0 &&
        (destination.danger || destination.trap
          ? '⚠ Sac −' + cap + ' max'
          : d.use && me.item === 'Bouclier'
            ? 'Vol bloqué'
            : 'Vol ≤ ' + cap),
    )
    preview.append(
      node('b', '', destination.name),
      ' · ',
      join(offer?.replace ? 'Excursion' : normal, risk),
    )
  }
  const panel = node('div', 'voy-panel')
  panel.append(preview)
  if (options.length) {
    const select = (id) => update({ scene: id, exit: id === 'L10' ? 'plage' : '' })
    if (options.length < 3) {
      const row = node('div', 'voy-row')
      for (const o of options) {
        const active = d.scene === o.id
        const b = button(
          'offer' + o.id,
          'voy-offer' + (active ? ' on' : ''),
          (active ? '✓ ' : '＋ ') + o.label,
          () => select(active ? '' : o.id),
          active,
        )
        b.dataset.scene = o.id
        row.append(b)
      }
      panel.append(row)
    } else {
      panel.append(
        dropdown(
          'offer',
          'Annexe',
          [
            ['', 'Choisir une annexe (' + options.length + ')'],
            ...options.map((o) => [o.id, o.label]),
          ],
          d.scene,
          select,
        ),
      )
      if (offer) panel.append(node('span', 'voy-effect', offer.label))
    }
  }
  if (offer?.replace)
    panel.append(node('span', 'voy-risk', 'Remplace la collecte · gain minimal 0'))
  if (d.use && item)
    panel.append(
      node(
        'span',
        'voy-effect',
        item.name === 'Longue-vue' && me.zoom ? '🔎 ' + me.zoom : item.effect,
      ),
    )
  const extras = node('div', 'voy-row')
  if (target)
    extras.append(
      dropdown(
        'target',
        'Cible',
        [
          ['', 'Choisir la cible'],
          ...s.players.filter((p) => p.id !== me.id).map((p) => [p.id, p.name]),
        ],
        d.target,
        (target) => update({ target }),
      ),
    )
  if (offer?.id === 'L10')
    extras.append(
      dropdown(
        'exit',
        'Sortie',
        [
          ['plage', 'Plage +4'],
          ['temple', 'Temple · Torche'],
        ],
        d.exit,
        (exit) => update({ exit }),
      ),
    )
  if (fake)
    extras.append(
      dropdown(
        'path',
        'Indice douteux',
        [
          ['', 'Piste douteuse'],
          ['A', 'Piste A'],
          ['B', 'Piste B'],
        ],
        d.path,
        (path) => update({ path }),
      ),
    )
  if (extras.children.length) panel.append(extras)
  const row = node('div', 'voy-row')
  if (me.item)
    row.append(
      button(
        'use',
        'item' + (d.use ? ' on' : ''),
        (d.use ? '✓ ' : '') + me.item,
        () =>
          update({
            use: !d.use,
            target: '',
            scene: current?.offers?.some((o) => o.id === d.scene) ? d.scene : '',
          }),
        !!d.use,
      ),
    )
  const lock = button('lock', 'go', 'Valider en secret', () => {
    lock.disabled = true
    send('pick', { ...d, ready: true })
    setTimeout(() => {
      if (lock.isConnected) lock.disabled = false
    }, 900)
  })
  lock.disabled = !current || (target && !d.target)
  row.append(lock)
  el.replaceChildren(panel, row)
}

function loot(s, me, el, brief, details) {
  details.replaceChildren()
  for (const p of s.players) {
    const line = node('div')
    const img = node('img')
    img.src = import.meta.env.BASE_URL + 'art/' + p.animal + '.png'
    img.alt = ''
    const r = s.results[p.id]
    line.append(img, node('span', '', p.name), node('strong', '', r.text || signed(r.gain)))
    details.append(line)
  }
  brief.textContent = me
    ? join(s.results[me.id].auto && 'Choix automatique', status(s, me))
    : 'Le butin'
  if (!me) return
  const moves = me.receipt || []
  const total = moves.reduce((v, m) => v + m.delta, 0)
  const receipt = node('div', 'voy-receipt')
  receipt.append(
    node('b', '', join('Mon butin', signed(total))),
    node(
      'p',
      '',
      moves.map((m) => m.label + (m.delta ? ' ' + signed(m.delta) : '')).join(' · ') ||
        s.results[me.id].text,
    ),
  )
  el.replaceChildren(receipt)
}

export function plateau(s, me, send, el) {
  if (
    s.version !== 2 ||
    s.final ||
    !s.world ||
    !['announce', 'choice', 'lock', 'reveal', 'explore', 'loot'].includes(s.phase)
  )
    return false
  const main = el.closest('main')
  main.classList.add('voyage')
  const get = (selector) => main.querySelector(selector)
  const brief = get('#brief'),
    mission = get('#mission')
  const w = s.world
  mission.textContent = me && s.phase !== 'loot' ? status(s, me) : ''
  if (s.phase === 'choice' && me) choice(s, me, send, el, get('canvas'), brief)
  else if (s.phase === 'announce' || s.phase === 'choice') {
    brief.textContent = join(
      banner(s),
      s.phase === 'choice' && s.ready + ' / ' + s.players.length + ' prêts',
    )
    mission.textContent = goal(w)
    if (me) {
      const m = me.mission
      el.replaceChildren(
        node(
          'p',
          'voy-private',
          join(status(s, me), m && join('★ ' + m.label, m.value + '/' + m.target)),
        ),
      )
    }
  } else if (s.phase === 'lock') brief.textContent = 'Choix verrouillés'
  else if (s.phase === 'reveal') {
    brief.textContent = s.log?.join(' · ') || 'En route !'
    if (me && !el.firstElementChild) {
      const row = node('div', 'voy-row')
      for (const value of ['😂', '💦', '❤️', '😱'])
        row.append(button('react' + value, '', value, () => send('reaction', { value })))
      el.replaceChildren(row)
    }
  } else if (s.phase === 'explore') {
    brief.textContent = s.scene ? '' : goal(w)
    showScene(el, s, (a) => send('scene', { a }))
  } else loot(s, me, el, brief, get('#details'))
  return true
}
