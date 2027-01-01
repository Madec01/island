import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-700.css'
import './style.css'
import { games as social } from './games/social-client.js'
import { draw3D } from './art/activities.js'
import { plateau } from './voyage-ui.js'
import { preferences } from './preferences.js'
let quickStart = false,
  stopBeacon
async function associate(screen) {
  if (!phoneHost) return send('attach', { screen })
  if (!host()) return
  send('pair')
  try {
    await (await import('./phone.js')).inviteScreen(ws.peer, screen, s.code)
    pairing = null
    history.replaceState(null, '', location.pathname + location.search)
    channel?.postMessage({ done: s.code })
    dlg.close()
    toast('Connexion de l’écran…')
  } catch {
    toast('QR indisponible. Entre le code TV sur l’écran.')
  }
}
import { link, displayQR, sharePanel, screenChannel } from './invitation.js'
import { games as solo } from './games/solo.js'
import { games as group } from './games/group.js'
import { items, effects, events, notes } from './rules.js'
import { drawBoard, animateTitle } from './board.js'
import { unlock, sound, score } from './audio.js'
import * as cast from './cast.js'
// Compatibilité des anciens moteurs de navigateur de télévision.
if (!CanvasRenderingContext2D.prototype.roundRect)
  CanvasRenderingContext2D.prototype.roundRect = CanvasRenderingContext2D.prototype.rect
if (!Object.hasOwn)
  Object.hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key)
const phoneHost = import.meta.env.MODE === 'phone'
const practice = import.meta.env.MODE === 'pages' && !import.meta.env.VITE_WS_URL
const games = { ...solo, ...group, ...social },
  $ = (q) => document.querySelector(q),
  main = $('main'),
  dlg = $('dialog'),
  params = new URLSearchParams(location.search),
  arcadeStart =
    params.get('arcade') === 'lagon' ? 'I11' : params.get('arcade') === 'port' ? 'I12' : '',
  receiver = location.pathname.endsWith('receiver.html'),
  tv = receiver || location.pathname.endsWith('tv.html'),
  base = new URL(import.meta.env.VITE_PUBLIC_BASE_URL || './', location.href),
  endpoint =
    import.meta.env.VITE_WS_URL ||
    (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host
if (phoneHost) base.searchParams.set('v', '23')
const store =
    'derive' +
    (tv ? 'tv' : 'player') +
    location.pathname +
    (window.parent !== window ? window.name : ''),
  animals = [
    'Pingouin',
    'Grenouille',
    'Raton laveur',
    'Singe',
    'Panda',
    'Cochon',
    'Canard',
    'Requin',
  ],
  palette = ['#ff735a', '#6dd153', '#bb96ff', '#f2a347', '#57cee8', '#ff86bc', '#ffdf40', '#4389ff']
const icon = (i, cls = '') =>
  `<img draggable=false class="animal ${cls}" alt="${animals[i]}" src="./art/${i}.png">`
let frameCount = 0
let s,
  ws,
  auth,
  seq = 0,
  mode = '',
  animal = 0,
  color = 0,
  stamp = '',
  sync = 0,
  rtt = 0,
  attempt = 0,
  failed = false,
  ready,
  lab = false,
  castText = 'Configurer Cast',
  mounted = false,
  choice = {},
  qrc = '',
  lastTime = 0,
  delay = 0
let pairing = new URLSearchParams(location.hash.slice(1)).get('ecran')
let personalView = localStorage.view === 'pad' ? 'pad' : 'full'
const channel =
  !tv &&
  screenChannel(
    () => (host() ? s.code : null),
    associate,
    (code) => {
      if (!s && pairing && document.querySelector('[data-room="' + code + '"]')) {
        pairing = null
        history.replaceState(null, '', location.pathname + location.search)
        home()
        toast('Écran associé. Reviens à ton onglet de jeu.')
      }
    },
  )
function confirmScreen() {
  dlg.innerHTML =
    '<h2>Ajouter cet écran ?</h2><p>Il verra uniquement la partie publique du salon <b>' +
    s.code +
    '</b>.</p>' +
    btn('confirm', 'Associer à mon salon', 'go') +
    btn('close', 'Annuler')
  dlg.showModal()
}
// Certains lecteurs de QR réutilisent l’onglet sans recharger la page.
if (!tv)
  window.addEventListener('hashchange', () => {
    pairing = new URLSearchParams(location.hash.slice(1)).get('ecran')
    if (!pairing) return
    if (host()) confirmScreen()
    else if (!s) home()
    else toast('Seul l’hôte peut associer cet écran.')
  })
let rules = [
  'Choisis en secret où chercher de l’or.',
  'Seul, tu prends tout. À plusieurs, vous partagez.',
  'À deux ou plus sur un sol fissuré, plouf !',
  'Encaisse ou tente ta chance. Le plus riche gagne !',
]
const btn = (a, t, cls = '') => `<button data-a="${a}" class="${cls}">${t}</button>`
const brand = '<div class="brand">À la <em>dérive</em></div>'
const settings = btn('settings', '⚙', 'settings')
const coin = (n) => (s?.quick ? '★ ' + n : `<b class="gold"><i></i>${n}</b>`)
function toast(t) {
  $('#toast').textContent = t
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => ($('#toast').textContent = ''), 3500)
}
function home(step = '') {
  mode = step
  main.className = 'home'
  main.innerHTML = `<section class="hero"><span class="sun"></span><div class="gulls">﹀　 ﹀</div>${brand}<div class="isle"></div><div class="crew">${[1, 0, 3].map((i) => icon(i)).join('')}</div></section>
<section class="welcome">${settings}${
    step === 'cast'
      ? '<h2 id="msg">Connexion Cast…</h2>'
      : step
        ? `<div class="row"><button data-a="back" class="back">‹</button><h2>${step === 'new' ? 'Créer un salon' : step === 'tv' ? 'Afficher un salon' : 'Rejoindre'}</h2></div>
${step === 'tv' ? '<img id="createQr" alt="Association temporaire"><p>Scanne pour ajouter cet écran depuis ton téléphone.</p>' : ''}
<form>${step === 'new' ? '' : '<input id="code" placeholder="Code à 6 caractères" maxlength=16 required autocomplete=off autocorrect=off spellcheck=false autocapitalize=characters>'}
${step === 'tv' ? '<p>Ou saisis le code obtenu avec « Ajouter un écran » sur le téléphone de l’hôte.</p>' : `<input id="name" placeholder="Ton pseudo" maxlength=11 required autocomplete=nickname><div id="pick"></div>`}
<div id="connectionStatus" role="status" aria-live="polite"></div><button class="go">${step === 'new' ? 'Créer' : step === 'tv' ? 'Associer' : 'Embarquer'}　→</button></form>`
        : phoneHost
          ? `<div class="eyebrow">${arcadeStart ? games[arcadeStart].title + ' · 3D' : 'EXPLORATION · 2.3'}</div>${pairing ? '<h2>Ajouter cet écran</h2><div id="hostRooms"></div>' : ''}${btn('new', 'Héberger sur mon téléphone', 'go')}${btn('join', 'Rejoindre', 'light')}${btn('quick', 'Jeux de salon')}<p>Garde cette page ouverte. Internet requis. Relais automatique si la connexion directe échoue. Si l’hôte ferme la page, la partie se termine.</p><a class="link" href="./tv.html">Ajouter un écran</a>`
          : practice
            ? `<div class="eyebrow">À LA DÉRIVE</div><a class="link go" href="./exploration/">Exploration · téléphone hôte</a><a class="link" href="./amis/">Entre amis · version classique</a>${btn('new', 'Jouer en solo', 'go')}<a class="link" href="./Salon.zip" download>↓ Télécharger le jeu entre amis</a><a class="link" href="https://github.com/Madec01/island#readme">Guide multijoueur Wi-Fi</a>`
            : `<div class="eyebrow">2 À 8 JOUEURS　 •　 15 À 30 MIN</div>${pairing ? '<h2>Ajouter cet écran</h2><div id="hostRooms"></div>' : ''}${btn('new', 'Créer une partie', 'go')}${btn('join', 'Rejoindre', 'light')}${btn('quick', 'Jeux de salon')}<a class="link" href="./tv.html">▣　Ajouter un écran</a>`
  }</section>`
  if (!step && !practice && !tv) animateTitle(main.querySelector('.hero'))
  if (phoneHost && step === 'tv') {
    const qr = $('#createQr')
    stopBeacon?.()
    import('./phone.js').then(({ screenBeacon }) => {
      if (!qr.isConnected) return
      stopBeacon = screenBeacon(
        (ticket) => {
          const url = new URL(base)
          url.hash = 'ecran=' + ticket
          displayQR(qr, url.href)
        },
        (code) => {
          if (qr.isConnected) connect({ type: 'tv', code, ticket: code })
        },
        () => toast('Utilise le code TV pour associer cet écran.'),
      )
    })
  } else if (step === 'tv') connect({ type: 'screen' })
  if (pairing && !step) channel?.postMessage({ ask: true })
  if ($('#code')) $('#code').value = (params.get('code') || '').slice(0, 6)
  if ($('#name')) {
    $('#name').value = localStorage.nick || ''
    pick()
  }
  if ($('form'))
    $('form').onsubmit = (e) => {
      e.preventDefault()
      if ($('form .go').disabled) return
      const code = $('#code')?.value.replace(/[\s-]/g, '').toUpperCase()
      if (step !== 'new' && !/^[A-Z0-9]{6}$/.test(code)) {
        update(
          '#connectionStatus',
          'Le code contient 6 lettres ou chiffres. Vérifie le code du salon.',
        )
        $('#code')?.focus()
        return
      }
      if ($('#code')) $('#code').value = code
      document.activeElement?.blur()
      unlock(send)
      let name = $('#name')?.value
      if (name) localStorage.nick = name
      connect({
        type: step,
        version: params.has('v1') ? 1 : 2,
        options: quickStart
          ? { quick: 'S01' }
          : arcadeStart && step === 'new'
            ? { quick: arcadeStart }
            : undefined,
        name,
        animal,
        color: palette[color],
        code,
        ticket: code,
      })
    }
}
function pick() {
  $('#pick').innerHTML =
    `<div class="faces">${animals.map((_, i) => btn('animal' + i, icon(i), animal === i ? 'on' : '')).join('')}</div><div class="colors">${palette.map((p, i) => btn('color' + i, '<span aria-label="Couleur ' + (i + 1) + '" style="background:' + p + '">' + (i === color ? '✓' : '') + '</span>')).join('')}</div>`
}
function send(type, data = {}) {
  if (ws?.readyState !== 1 || !s) return
  const { code, match, serial, round, phase } = s
  let m = JSON.stringify({
    ...data,
    type,
    v: 1,
    code,
    match,
    serial,
    round,
    phase,
    seq: ++seq,
    id: seq + '-' + performance.now(),
    at: clock(),
  })
  let sock = ws
  if (delay)
    setTimeout(() => {
      if (sock.readyState === 1) sock.send(m)
    }, delay)
  else sock.send(m)
}
function connecting(message, pending = true) {
  const button = $('form .go'),
    status = $('#connectionStatus')
  if (!button || !status) {
    toast(message)
    return
  }
  button.disabled = pending
  button.dataset.label ||= button.textContent
  button.textContent = pending ? 'Connexion…' : button.dataset.label
  status.textContent = message
  if (message) button.scrollIntoView({ block: 'nearest' })
}
async function connect(info, callback) {
  const request = ++attempt
  const report = (message) => {
    if (request === attempt) connecting(message)
  }
  stopBeacon?.()
  const previous = ws
  ws = null
  previous?.close()
  failed = false
  ready = callback
  if (location.protocol === 'https:' && !endpoint.startsWith('wss:'))
    return toast('Adresse WSS requise')
  let first = true
  let sock
  try {
    if (phoneHost) report(info.type === 'new' ? 'Création du salon…' : 'Recherche du salon…')
    const module = phoneHost ? await import('./phone.js') : null
    if (request !== attempt) return
    sock = ws = phoneHost
      ? new module.Phone(info, report)
      : practice
        ? new (await import('./practice.js')).Practice()
        : new WebSocket(endpoint)
  } catch {
    if (request !== attempt) return
    return connecting(
      phoneHost
        ? 'Connexion impossible. Ouvre le lien dans Safari ou Chrome et vérifie Internet.'
        : 'Serveur inaccessible. Vérifie son adresse.',
      false,
    )
  }
  sock.onopen = () => sock.send(JSON.stringify({ ...info, v: 1 }))
  sock.onmessage = (e) => {
    if (sock !== ws) return
    let m = JSON.parse(e.data)
    if (m.screen) {
      const url = new URL(base)
      url.hash = 'ecran=' + m.screen
      displayQR($('#createQr'), url.href)
      return
    }
    if (m.attached) {
      pairing = null
      history.replaceState(null, '', location.pathname + location.search)
      channel?.postMessage({ done: s.code })
      dlg.close()
      toast('Écran associé')
      return
    }
    if (m.notice) {
      dlg.close()
      toast(m.notice)
      return
    }
    if (m.error) {
      failed = true
      sessionStorage.removeItem(store)
      auth = null
      s = null
      stamp = ''
      if (!$('#connectionStatus') || info.type === 'resume')
        home(receiver ? 'cast' : tv ? 'tv' : mode || 'join')
      if (info.code && $('#code')) $('#code').value = info.code
      connecting(m.error, false)
      return
    }
    if (m.auth) {
      if (s && s.code !== m.code) stamp = ''
      lab = m.lab
      auth = { type: 'resume', code: m.code, token: m.auth }
      if (!phoneHost || info.type !== 'new') sessionStorage.setItem(store, JSON.stringify(auth))
      return
    }
    if (m.ticket) return cast.associate(m, status)
    if (m.pong) {
      rtt = 0.7 * rtt + 0.3 * (Date.now() - m.pong)
      return
    }
    if (!m.phase) return
    let prev = s
    s = m
    sync = performance.now()
    if (
      prev &&
      s.seq !== prev.seq &&
      prev.phase === 'lobby' &&
      s.phase === 'lobby' &&
      s.players.length > prev.players.length
    )
      sound(580)
    if (lab) {
      main.dataset.phase = s.phase
      main.dataset.frames = frameCount
    }
    if (!prev || prev.serial !== s.serial || prev.code !== s.code) {
      choice = { ...s.me?.choice }
      stamp = ''
    }
    if (ready) {
      ready()
      ready = null
      unlock(send)
    } else if (first && tv) unlock(send)
    first = false
    if (document.hidden) score(s, 0)
    if (prev?.tv && !s.tv && s.me) {
      personalView = 'full'
      toast(host() ? 'Écran déconnecté · jeu sur téléphone' : 'Jeu complet rétabli')
    }
    if (!prev && host() && pairing) confirmScreen()
    if (s.phase !== 'lobby' && dlg.querySelector('.shareQr') && dlg.open) dlg.close()
    display()
  }
  sock.onclose = (e) => {
    if (sock !== ws || failed) return
    if (s) {
      s.music = false
      score(s, 0)
    }
    if (e.code === 4003) {
      auth = null
      s = null
      stamp = ''
      sessionStorage.removeItem(store)
      home(receiver ? 'cast' : 'tv')
      toast('Écran retiré')
      return
    }
    if (e.code === 4001) {
      s = null
      auth = null
      sessionStorage.removeItem(store)
      home(receiver ? 'cast' : tv ? 'tv' : 'join')
      toast('Session reprise dans un autre onglet.')
      return
    }
    toast('Reconnexion en cours…')
    setTimeout(() => {
      if (ws === sock) connect(auth || info, ready)
    }, 1200)
  }
}
setInterval(() => {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ v: 1, type: 'ping', at: Date.now() }))
}, 2500)
function clock() {
  return s.now + (performance.now() - sync + rtt / 2) * (s.speed ?? 1)
}
function status(t) {
  castText = t
  if ($('#cast')) $('#cast').textContent = t
}
function update(sel, h) {
  let el = $(sel)
  if (el && el._html !== h) {
    el.innerHTML = h
    el._html = h
  }
}
function roster() {
  return s.players
    .map(
      (p) =>
        `<div class="member" style="--c:${p.color}">${icon(p.animal)}<span>${p.name}${p.away ? ' ☁' : p.bot ? ' ◇' : p.id === s.host ? ' ★' : ''}</span>${s.phase === 'lobby' ? (p.bot && host() ? btn('kick' + p.id, '×', 'kick') : '') : coin(p.gold)}${p.reaction ? '<big>' + p.reaction + '</big>' : ''}</div>`,
    )
    .join('')
}
function host() {
  return !!s?.me && s.me.id === s.host
}
function lobby() {
  if (!practice && s.code !== qrc) {
    qrc = s.code
    displayQR($('#qr'), link(base, s.code))
  }
  const q = s.options?.quick
  const allowed =
    !q ||
    ['I11', 'I12'].includes(q) ||
    (q === 'series' ? s.available.length : s.available.includes(q))
  let tools = host()
    ? `<div class="row">${[10, 12, 14].map((n, i) => btn('rounds' + n, ['Courte', 'Classique', 'Grande'][i] + '<small>' + n + ' manches</small>', s.rounds === n ? 'on' : '')).join('')}</div>
<div class="row">${s.version === 2 && !practice ? btn('prefs', q === 'series' ? 'Série ★' : q ? games[q].title : s.options.mode === 'party' ? 'Entre potes ▾' : 'Mixte ▾') : ''}${practice ? 'Partie solo · adversaires robots' : s.tv ? btn('detach', 'Retirer l’écran') : btn('pair', s.pair ? 'TV · ' + s.pair : 'Ajouter un écran')}${import.meta.env.VITE_CAST_APP_ID ? btn('cast', '<span id="cast">' + castText + '</span>') : ''}</div>
<div class="row">${s.players.length < 8 ? btn('bot', '+ Robot') : ''}${btn('intro', s.intro ? '✓ Règles' : 'Sans intro')}${btn('mute', s.muted ? 'Son coupé' : '♫ Son')}</div>
<button class="go" data-a="begin" ${s.players.length < 2 || !allowed ? 'disabled' : ''}>${q && !allowed ? 'Invitez des amis ou changez de jeu' : 'Lancer la partie'}</button>`
    : '<h3>En attente du départ…</h3>'
  update('#actions', tools)
  update('#codeText', s.code)
}
function heading() {
  let { round, rounds, phase, final, game } = s
  return phase === 'lobby'
    ? 'Le salon'
    : phase === 'podium'
      ? 'Podium'
      : phase === 'intro'
        ? 'Les règles'
        : game
          ? games[game].title
          : final
            ? 'Les trois coffres'
            : 'Manche ' + round + ' / ' + rounds
}
function choose() {
  $('main canvas').dataset.selected = choice.place || ''
  let me = s.me
  if (!me || s.phase !== 'choice') return
  if (me.ready)
    return update(
      '#actions',
      '<h2>✓ Choix verrouillé</h2><p>' +
        s.places.find((x) => x.id === me.choice.place)?.name +
        ' · ' +
        s.ready +
        ' prêts</p>',
    )
  let use = choice.use,
    needs = use && items.slice(1, 3).includes(me.item)
  update(
    '#actions',
    `<div id="selection">${choice.place ? 'Destination · <b>' + s.places.find((x) => x.id === choice.place)?.name + '</b>' : 'Touche une pancarte sur l’île'}</div>
${me.item && !s.final ? btn('use', me.item + ' · ' + effects[items.indexOf(me.item)], use ? 'on item' : 'item') : ''}
${
  needs
    ? `<select id="target"><option value="">Choisir la cible</option>${s.players
        .filter((p) => p.id !== me.id)
        .map(
          (p) =>
            '<option value="' +
            p.id +
            '" ' +
            (choice.target === p.id ? 'selected' : '') +
            '>' +
            p.name +
            '</option>',
        )
        .join('')}</select>`
    : ''
}
<button class="go" data-a="lock" ${!choice.place || (needs && !choice.target) ? 'disabled' : ''}>Valider en secret</button>`,
  )
  if ($('#target'))
    $('#target').onchange = (e) => {
      choice.target = e.target.value
      select()
    }
}
function select() {
  choose()
  if (choice.place) send('pick', choice)
}
function briefing() {
  let { phase, final, game, players, me, event, results } = s
  if (phase === 'lobby')
    return phoneHost && host() ? 'Garde cet onglet ouvert pendant la partie.' : ''
  if (phase === 'explore') return me && s.scene ? s.scene.title : 'Exploration en cours'
  if (phase === 'podium' && s.quick) return 'Une étoile par victoire'
  if (phase === 'podium') return 'Avant finale + coffre + sauvetage • mission +8'
  if (game) {
    let teams =
      s.teams
        ?.map(
          (g, i) =>
            ['◆', '●', '▲', '■'][i] +
            ' ' +
            g.map((id) => players.find((p) => p.id === id).name).join(' + '),
        )
        .join('　') || ''
    if (me && s.teams?.length)
      teams = s.teams
        .filter((g) => g.includes(me.id))
        .map(
          (g) =>
            'Avec ' +
            g
              .filter((id) => id !== me.id)
              .map((id) => players.find((p) => p.id === id).name)
              .join(' et '),
        )
        .join('')
    let role = s.boss ? 'Boss · ' + players.find((p) => p.id === s.boss).name : teams
    if (phase === 'demo' && game === 'F02') return 'Exemple · les vrais rôles arrivent au décompte'
    if (phase === 'result')
      return game === 'HELI'
        ? 'Tous repêchés !'
        : game[0] === 'B'
          ? players.find((p) => p.id === s.boss).award.score
            ? 'Le boss gagne !'
            : 'Victoire du groupe !'
          : game[0] === 'C'
            ? players[0].award.score
              ? 'Défi réussi !'
              : 'Raté de peu…'
            : 'Résultats'
    return (
      (phase === 'demo' ? 'Essai · ' : '') +
      (s.view.hint || games[game].rule) +
      (role && !(game === 'E01' && me) ? ' <small>' + role + '</small>' : '')
    )
  }
  if (phase === 'intro') return '<div id="rule"></div>'
  if (phase === 'evolve')
    return s.round === s.rounds ? 'En route vers l’hélicoptère !' : 'La mer monte…'
  if (['announce', 'choice'].includes(phase))
    return (
      (final
        ? 'Sans objet · seul le 30 est fissuré'
        : event
          ? event + ' · ' + (s.world?.note || notes[events.indexOf(event)] || '')
          : s.round === s.rounds
            ? 'Derniers objets avant la finale'
            : '⚡ À plusieurs, plouf !') +
      '　' +
      (phase === 'choice' ? s.ready + ' / ' + players.length + ' prêts' : '')
    )
  if (phase === 'lock') return 'Choix verrouillés'
  if (phase === 'reveal') return s.log.join(' · ') || 'En route !'
  if (phase === 'loot')
    return me
      ? (results[me.id].auto ? 'Choix automatique · ' : '') + results[me.id].text
      : 'Le butin'
  return ''
}
function display() {
  let { phase, me, game, players } = s
  let key = [
    s.code,
    s.serial,
    phase === 'lobby' || phase === 'podium' ? host() : false,
    me?.id,
  ].join('-')
  if (stamp !== key) {
    stamp = key
    main.className = (tv ? 'tv ' : 'phone ') + phase
    main.innerHTML = `<header><h2 id="title"></h2><b id="money"></b><b id="time"></b>${receiver ? '' : settings}</header>
<section class="scene"><canvas width="${game ? 960 : tv ? 1280 : 768}" height="${game ? 540 : tv ? 720 : 432}"></canvas><div id="count"></div></section>
<div id="brief"></div><div id="viewSwitch"></div><div id="details"></div>
${phase === 'lobby' && !practice ? '<section class="join"><img id="qr"><div>Code du salon<strong id="codeText"></strong></div>' + (tv ? '' : btn('invite', 'Inviter', 'light invite')) + '</section>' : ''}
<div id="people"></div><div id="mission"></div><section id="actions"></section>`
    if (!tv && me) {
      const c = $('main canvas')
      c.dataset.mobile = '1'
      c.onPlace = (id) => {
        if (s.phase === 'choice' && !s.me.ready) {
          choice.place = id
          select()
        }
      }
    }
    if (phase === 'lobby') qrc = ''
    if (phase === 'intro' && host()) update('#actions', btn('skipIntro', 'Passer'))
    if (phase === 'podium') podium()
    if (!me && !tv && phase !== 'lobby') toast('Spectateur · attends la revanche')
  }
  const showModes = !!(s.tv && me && game && ['play', 'demo', 'count'].includes(phase))
  const pad = showModes && personalView === 'pad'
  main.classList.toggle('pad', pad)
  main.classList.toggle('has-screen', !!s.tv)
  main.classList.toggle('challenge', !!game && phase !== 'result')
  update(
    '#viewSwitch',
    showModes
      ? btn('view', pad ? 'Jouer sur mon téléphone' : 'Passer en manette', 'viewToggle')
      : '',
  )
  update('#title', heading())
  update('#people', roster())
  update('#brief', briefing())
  if (me) {
    let p = players.find((p) => p.id === me.id)
    update('#money', coin(p.gold))
    if (me.mission && phase !== 'podium')
      update(
        '#mission',
        '★ ' +
          me.mission.label +
          ' · ' +
          me.mission.value +
          '/' +
          me.mission.target +
          '　+8 ' +
          (me.item ? ' | ' + me.item : ''),
      )
  }
  if (dlg.open && s.pair && dlg.querySelector('[data-a=pair]'))
    dlg.querySelector('[data-a=pair]').textContent = 'Code TV · ' + s.pair
  if (phase === 'lobby') lobby()
  if (s.version === 2 && !s.final && plateau(s, me, send, $('#actions'))) return
  if (phase === 'choice') choose()
  if (game && me && ['play', 'demo'].includes(phase))
    games[game].controls($('#actions'), s.view, players, me.id, (a) => send('act', { a }))
  if (['loot', 'result'].includes(phase))
    update(
      '#details',
      players
        .map(
          (p) =>
            `<div>${icon(p.animal)}${p.name} <strong>${phase === 'loot' ? s.results[p.id].text : s.quick ? '★ +' + p.award.gain : p.award.score + ' pts · +' + p.award.gain + (p.award.item ? ' / ' + p.award.item : '')}</strong></div>`,
        )
        .join(''),
    )
  if (['reveal', 'evolve', 'result'].includes(phase) && me)
    update(
      '#actions',
      '<div class="row">' +
        ['😂', '💦', '❤️', '😱'].map((x) => btn('react' + x, x)).join('') +
        '</div>',
    )
}
function podium() {
  update(
    '#details',
    s.players
      .map(
        (p) =>
          `<div class="rank"><b>${p.rank}</b>${icon(p.animal)}<span>${p.name} · ${p.title}<small>${s.quick ? 'Jeux de salon' : p.mission.label + ' +' + p.bonus + '　|　' + p.before + ' + ' + p.chest + ' + ' + p.rescue}</small></span>${coin(p.gold)}</div>`,
      )
      .join(''),
  )
  update('#brief', 'Avant finale + coffre + sauvetage • mission +8')
  if (!tv)
    update(
      '#actions',
      '<div class="row">' +
        btn('photo', 'Photo souvenir') +
        (host() ? btn('again', s.quick ? 'Encore une' : 'Revanche', 'go') : '') +
        '</div>',
    )
}
function frame(now) {
  requestAnimationFrame(frame)
  if (
    document.hidden ||
    !s ||
    !$('main canvas') ||
    now - lastTime < (localStorage.motion === 'off' ? 65 : s.game ? 15 : 30)
  )
    return
  lastTime = now
  frameCount++
  let t = Math.max(0, (clock() - s.start) / 1000),
    left = Math.max(0, Math.ceil((s.deadline - clock()) / 1000))
  update('#time', s.deadline ? left + ' s' : '')
  score(s, left)
  if (s.phase === 'count') update('#count', String(left || 'Go !'))
  if (s.phase === 'intro') update('#rule', rules[Math.min(3, Math.floor(t / 3.5))])
  if (s.game) {
    games[s.game].render(
      $('canvas'),
      s.view,
      s.players,
      s.me?.id || null,
      Math.min(s.view.duration, s.phase === 'play' || s.phase === 'demo' ? t : s.view.t),
    )
    if (s.version === 2 && !['I11', 'I12'].includes(s.game)) draw3D($('main canvas'), s, t)
  } else drawBoard($('canvas'), s, t)
}
requestAnimationFrame(frame)
function replay() {
  dlg.innerHTML =
    '<canvas width=960 height=540 style="position:static;height:auto"></canvas><h3></h3>' +
    btn('close', 'Fermer', 'go')
  dlg.showModal()
  let start = performance.now(),
    canvas = dlg.querySelector('canvas'),
    crew = [
      { id: 'p1', name: 'Pim', animal: 0, color: palette[0], gold: 0 },
      { id: 'p2', name: 'Tom', animal: 1, color: palette[1], gold: 0 },
    ]
  function loop() {
    if (!dlg.open || !canvas.isConnected) return
    let t = (performance.now() - start) / 1000
    if (t > 14) {
      dlg.close()
      return
    }
    drawBoard(canvas, { players: crew, phase: 'intro', round: 0, rounds: 12, places: [] }, t)
    dlg.querySelector('h3').textContent = rules[Math.floor(t / 3.5)]
    requestAnimationFrame(loop)
  }
  loop()
}
function settingsPanel() {
  dlg.innerHTML = `<h2>Préférences</h2><label>Musique <input id="volume" type=range min=0 max=1 step=.05 value="${localStorage.volume ?? 0.55}"></label>
<label>Effets <input id="fx" type=range min=0 max=1 step=.05 value="${localStorage.fx ?? 0.65}"></label>
<label><input id="motion" type=checkbox ${localStorage.motion === 'off' ? 'checked' : ''}> Mouvement réduit</label>
<label><input id="buzz" type=checkbox ${localStorage.buzz === 'yes' ? 'checked' : ''}> Vibrations</label>
${btn('audio', 'Activer le son')}${btn('rules', 'Revoir les règles')}${host() ? (practice ? '' : s.tv ? btn('detach', 'Retirer l’écran') : btn('pair', 'Ajouter un écran' + (s.pair ? ' · ' + s.pair : ''))) + (import.meta.env.VITE_CAST_APP_ID ? btn('cast', castText) : '') + btn('mute', s.muted ? 'Rétablir le son' : 'Couper le son') : ''}${host() && mounted ? btn('disconnect', 'Arrêter Cast') : ''}
<details><summary>Règles et crédits</summary>${rules.join('<br>')}<p>Départage par trésors en solo puis victoires individuelles.</p>À la dérive · Créations Blender originales · Musique instrumentale originale Sound · Fredoka et Lilita One (OFL).</details>
${s ? btn('leave', 'Quitter le salon') : ''}${btn('close', 'Fermer', 'go')}`
  dlg.showModal()
  for (let k of ['volume', 'fx', 'motion', 'buzz'])
    $('#' + k).oninput = (e) =>
      (localStorage[k] =
        e.target.type === 'range'
          ? e.target.value
          : e.target.checked
            ? k === 'motion'
              ? 'off'
              : 'yes'
            : 'no')
}
document.addEventListener('click', async (e) => {
  let a = e.target.closest('[data-a]')?.dataset.a
  if (e.target.id === 'qr' && !tv) return sharePanel(dlg, base, s.code, toast)
  if (!a) return
  if (localStorage.buzz === 'yes') navigator.vibrate?.(16)
  if (a === 'invite') return sharePanel(dlg, base, s.code, toast)
  if (a === 'view') {
    personalView = personalView === 'pad' ? 'full' : 'pad'
    localStorage.view = personalView
    display()
    return
  }
  if (a === 'detach') {
    send('detach')
    cast.disconnect()
    if (dlg.open) dlg.close()
    return
  }
  if (a === 'confirm') {
    associate(pairing)
    return
  }
  if (a === 'settings') return settingsPanel()
  if (a === 'rules') {
    dlg.close()
    replay()
    return
  }
  if (a === 'close') return dlg.close()
  if (a === 'audio') return toast((await unlock(send)) ? 'Audio activé' : 'Son indisponible')
  if (a === 'disconnect') return cast.disconnect()
  if (a === 'leave') {
    send('leave')
    failed = true
    sessionStorage.removeItem(store)
    location.replace('./')
    return
  }
  if (a === 'back') {
    attempt++
    if (!s) {
      const previous = ws
      ws = null
      previous?.close()
    }
    if (tv) location.href = './'
    else home()
    return
  }
  if (a === 'prefs') return preferences(dlg, s, games, send)
  if (a === 'quick') {
    quickStart = true
    return home('new')
  }
  if (a === 'new') quickStart = false
  if (['new', 'join'].includes(a)) return home(a)
  if (a.startsWith('animal')) {
    animal = +a.slice(6)
    return pick()
  }
  if (a.startsWith('color')) {
    color = +a.slice(5)
    return pick()
  }
  if (a === 'pair' && dlg.open) {
    send('pair')
    return
  }
  if (a === 'cast') {
    if (dlg.open) dlg.close()
    if (!mounted) {
      mounted = true
      status('Activation…')
      return cast.setupSender((t) => {
        status(t)
        if (!t.startsWith('Caster')) {
          mounted = false
          toast(t)
        } else toast('Cast prêt · touche à nouveau pour choisir la télé')
      }, send)
    }
    return cast.launch(toast, send)
  }
  if (a.startsWith('rounds')) return send('rounds', { value: +a.slice(6) })
  if (a.startsWith('kick')) return send('remove', { player: a.slice(4) })
  if (a.startsWith('place')) {
    choice.place = a.slice(5)
    return select()
  }
  if (a === 'use') {
    choice.use = !choice.use
    return select()
  }
  if (a === 'lock') {
    sound(520, 0, false, true)
    return send('pick', { ...choice, ready: true })
  }
  if (a.startsWith('react')) return send('reaction', { value: a.slice(5) })
  if (a === 'photo') {
    let c = $('canvas'),
      b = document.createElement('a')
    b.download = 'Equipage.png'
    b.href = c.toDataURL()
    b.click()
    return
  }
  if (a === 'mute' && dlg.open) dlg.close()
  if (a === 'begin' && lab)
    return send('begin', {
      ref: params.has('ref'),
      scene: params.get('scene'),
      global: params.get('global'),
      quest: params.get('quest'),
      force: params.get('game'),
      event: params.get('event'),
      seed: params.get('seed') || undefined,
    })
  send(a)
})
window.addEventListener('message', (e) => {
  if (lab && e.origin === location.origin && e.data?.lab) {
    delay = e.data.delay || 0
    if (e.data.force) params.set('game', e.data.force)
    send('lab', e.data)
  }
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && auth && ws?.readyState !== 1) connect(auth)
})
document.addEventListener(
  'pointerdown',
  () => {
    if (s) unlock(send)
  },
  { once: true },
)
let cached = JSON.parse(sessionStorage.getItem(store) || 'null')
if (phoneHost)
  window.addEventListener('beforeunload', (event) => {
    if (ws?.stop && host() && !failed && s.players.length > 1) {
      event.preventDefault()
      event.returnValue = true
    }
  })
if (practice) {
  if (tv) location.replace('./')
  else home()
} else if (receiver) {
  home('cast')
  cast.receiver(connect, (t) => update('#msg', t))
  if (cached) connect(cached, () => {})
} else if (cached && (!params.has('code') || cached.code === params.get('code'))) connect(cached)
else home(tv ? 'tv' : params.has('code') ? 'join' : '')
