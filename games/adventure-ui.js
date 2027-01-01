const style = `
.expCard{--glow:#70ffdc;position:relative;isolation:isolate;display:grid;gap:6px;background:linear-gradient(140deg,#094963,#082740);color:#fff6dc;padding:9px 11px 12px;border:2px solid #90fff080;border-radius:23px;box-shadow:inset 0 3px #fff1,0 4px 0 #062d4677;text-align:center;overflow:hidden}
.expCard::after{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 98% 0,var(--glow),transparent 62%);opacity:.2}
.expCard[data-type="K"],.expCard[data-type="D"]{--glow:#ffa343}
.expCard[data-type="M"]{--glow:#ffe884}
.expCups{height:63px;position:relative}
.expCups span{position:absolute;top:8px;width:27%;font-size:32px;line-height:1.15;transition:left .09s linear}
.expCups i{position:absolute;bottom:0;left:42%;font-size:14px;color:#fff7bc}
.expWheel{display:block;width:72px;height:72px;box-shadow:inset 0 0 0 5px #fef3aa;margin:auto;border-radius:50%;background:repeating-conic-gradient(#fdd349 0 45deg,#d05543 45deg 90deg);animation:expSpin .92s ease-out forwards}
@keyframes expSpin{from{transform:rotate(-720deg)}to{transform:rotate(var(--angle))}}
.expFinish{font-size:39px;animation:expBounce .8s ease-out}
@keyframes expBounce{0%{transform:translateX(-25%)}100%{transform:none}}
@media(prefers-reduced-motion:reduce){.expFinish,.expWheel{animation:none}}
.expCard h3{display:flex;align-items:center;justify-content:center;gap:9px;font:400 clamp(18px,5.4vw,24px)/1 'Lilita One',sans-serif;margin:0}
.expCard h3 span{font-size:1.12em;filter:drop-shadow(0 3px #041c4277)}
.expCard p{margin:0;font-size:15px;line-height:1.07;text-wrap:balance}
.expBanner{font:bold 16px/1.08 'Fredoka',sans-serif;color:var(--glow)}
.expActions{display:grid;gap:6px;grid-template-columns:repeat(2,minmax(0,1fr))}
.expActions button{font:650 16px/1.03 'Fredoka',sans-serif;min-height:49px;min-width:0;padding:4px 6px 7px;border-radius:14px;background:linear-gradient(#e7fbff,#a6e6ec);color:#073651;box-shadow:inset 0 -4px #60b9c5;overflow-wrap:anywhere}
.expActions button:last-child:nth-child(odd){grid-column:1/-1}
.expActions .good{background:linear-gradient(#fff098,#ffc43d);box-shadow:inset 0 -4px #e89c22}
.expActions .quiet{background:#092b47;color:#c4f5f7;border:1px solid #388493;box-shadow:none}
.expActions .risk{background:linear-gradient(#ffb184,#ff8860);box-shadow:inset 0 -4px #d75c4b;color:#502315}
.expActions .tapped{filter:brightness(1.28);transform:translateY(2px)}
.expLadder{display:flex;justify-content:space-around;position:relative;align-items:center;margin:0 auto;width:100%;height:38px}
.expLadder::before{content:"";position:absolute;left:8%;right:8%;top:50%;height:4px;background:#5e9aad99;z-index:-1}
.expLadder b{display:grid;place-items:center;width:35px;height:35px;border:2px solid #6faac1;border-radius:100%;background:#123a54;color:white}
.expLadder b.past{background:#087b78;border-color:#57d6bc}
.expLadder b.here{color:#14374b;background:#ffdf58;border-color:#fffaab;box-shadow:0 0 14px #ffda67aa;transform:scale(1.1)}
.expSpectate{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
.expSpectate>div{flex:1 1 145px;background:#072c48bf;padding:9px;border:1px solid #85ddd969;border-radius:16px;display:grid;gap:3px}
.expSpectate strong{color:var(--gold)}
.expSpectate small{font-size:.94em}
.tv.explore #actions:not(:empty){display:flex}
.tv.explore .expSpectate{font-size:clamp(19px,2vw,32px)}
@media (orientation:landscape) and (max-height:450px){.expCard{padding:6px;gap:4px}.expActions button{min-height:48px}}
`
function node(tag, cls, text) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text != null) el.textContent = text
  return el
}
function spectators(s) {
  const box = node('div', 'expSpectate')
  const names = {
    L: 'Exploration',
    K: 'Sur le bateau',
    M: 'Marché',
    R: 'Rencontre',
    A: 'Compagnon',
    D: 'Duel',
    C: 'Chantier',
    P: 'Entente',
    W: 'Atelier',
  }
  const list = (s.world?.scenes || [])
    .slice()
    .sort((a, b) => Number(a.done) - Number(b.done))
    .slice(0, 2)
  for (const x of list) {
    const row = node('div')
    const players = x.players.map((id) => s.players.find((p) => p.id === id)?.name).join(' + ')
    row.append(
      node('strong', null, players),
      node(
        'small',
        null,
        (names[x.id[0]] || 'Exploration') +
          (x.done ? ' · ✓' : x.level ? ' · palier ' + (x.level + 1) : '…'),
      ),
    )
    box.append(row)
  }
  return box
}
export function showScene(el, s, send) {
  if (!document.getElementById('exploration-theme')) {
    const tag = node('style', null, style)
    tag.id = 'exploration-theme'
    document.head.append(tag)
  }
  const v = s.scene
  el._sceneSend = send
  const stamp = JSON.stringify(v || s.world?.scenes)
  if (el.firstChild && el._sceneStamp === stamp) return
  el._sceneStamp = stamp
  if (!v) {
    el.replaceChildren(spectators(s))
    return
  }
  const card = node('div', 'expCard')
  card.dataset.type = v.id[0]
  const title = node('h3')
  title.append(
    node('span', null, v.done ? '✓' : v.icon),
    document.createTextNode(v.title || 'Exploration'),
  )
  card.append(title)
  if (v.text) card.append(node('p', null, v.text))
  if (v.banner) card.append(node('div', 'expBanner', v.banner))
  if (v.cups) {
    const prior = el.querySelector('.expCups')
    const row = prior || node('div', 'expCups')
    v.cups.state.forEach((position, i) => {
      const c = row.children[i] || node('span', null, '🥥')
      c.style.left = 3 + 33 * position + '%'
      if (i === v.cups.visible && !c.firstElementChild) c.append(node('i', null, '●'))
      if (i !== v.cups.visible) c.firstElementChild?.remove()
      if (!c.parentElement) row.append(c)
    })
    if (prior) return
    card.append(row)
  }
  if (v.show) {
    const reel = node(
      'div',
      v.show.id === 'K01' ? 'expWheel' : 'expFinish',
      v.show.id === 'K01' ? '' : v.icon,
    )
    reel.style.setProperty('--angle', -45 * v.show.result - 22.5 + 'deg')
    card.append(reel)
  }
  if (v.meter != null) {
    const bar = node('div')
    bar.style.cssText =
      'height:17px;border-radius:9px;position:relative;background:linear-gradient(90deg,#e4704a 38.7%,#6cede0 38.7% 80.6%,#e4704a 80.6%)'
    const pointer = node('div')
    pointer.style.cssText =
      'width:8px;height:24px;position:absolute;border:2px solid #05334c;background:white;top:-4px;border-radius:5px;left:calc(' +
      v.meter * 100 +
      '% - 4px)'
    bar.append(pointer)
    card.append(bar)
  }
  if (v.track) {
    const strip = node('div', 'expLadder')
    v.track.levels.forEach((x, i) =>
      strip.append(node('b', i === v.track.index ? 'here' : i < v.track.index ? 'past' : '', x)),
    )
    card.append(strip)
  }
  if (v.actions.length) {
    const buttons = node('div', 'expActions')
    if (v.columns) {
      buttons.style.gridTemplateColumns = 'repeat(' + v.columns + ',minmax(0,1fr))'
    }
    for (const action of v.actions) {
      const b = node(
        'button',
        action.good ? 'good' : action.risk ? 'risk' : action.quiet ? 'quiet' : '',
        action.label,
      )
      if (v.columns) b.style.gridColumn = action.quiet && v.id !== 'P05' ? '1/-1' : 'auto'
      b.disabled = !!action.disabled
      b.type = 'button'
      b.dataset.sceneKey = action.key
      const commit = () => {
        b.classList.add('tapped')
        el._sceneSend({ scene: v.scene, seq: v.seq, key: action.key })
      }
      if (v.meter != null || ['D02', 'D03', 'P04'].includes(v.id)) {
        b.onpointerdown = (e) => {
          if (e.isPrimary && !b.disabled) commit()
        }
        b.onclick = (e) => {
          if (e.detail === 0) commit()
        }
      } else b.onclick = commit
      buttons.append(b)
    }
    card.append(buttons)
  }
  el.replaceChildren(card)
}
