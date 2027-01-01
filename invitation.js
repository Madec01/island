import QRCode from 'qrcode'
const options = { width: 420, margin: 3, color: { dark: '#082c45' } }
export function link(base, code) {
  const url = new URL(base)
  url.searchParams.set('code', code)
  return url.href
}
export function displayQR(element, url) {
  QRCode.toDataURL(url, options).then((src) => {
    if (element?.isConnected) element.src = src
  })
}
export function sharePanel(dlg, base, code, toast) {
  const url = link(base, code)
  dlg.innerHTML = `<h2>Inviter des amis</h2><img class="shareQr" alt="QR pour rejoindre le salon"><strong class="shareCode">${code}</strong><input readonly aria-label="Lien d’invitation"><div class="row"><button id="copy">Copier le lien</button>${navigator.share ? '<button id="share">Partager</button>' : ''}</div><button class="go" data-a="close">Retour à l’île</button>`
  const field = dlg.querySelector('input')
  field.value = url
  displayQR(dlg.querySelector('img'), url)
  dlg.querySelector('#copy').onclick = async (e) => {
    let ok = false
    try {
      await navigator.clipboard.writeText(url)
      ok = true
    } catch {
      field.focus()
      field.select()
      field.setSelectionRange(0, url.length)
      try {
        ok = document.execCommand('copy')
      } catch {}
    }
    e.target.textContent = ok ? 'Lien copié ✓' : 'Lien sélectionné'
    if (!ok) field.focus()
  }
  if (navigator.share)
    dlg.querySelector('#share').onclick = async () => {
      try {
        await navigator.share({ title: 'À la dérive', text: 'Rejoins notre salon ' + code, url })
      } catch (e) {
        if (e.name !== 'AbortError') toast('Copie le lien pour le partager.')
      }
    }
  dlg.showModal()
}
// Les onglets du même navigateur ne partagent que le code public du salon.
// L’association reste exécutée par le socket authentifié de l’hôte.
export function screenChannel(hostCode, attach, done) {
  if (!('BroadcastChannel' in window)) return null
  const channel = new BroadcastChannel('derive-screen-v2-' + new URL('./', location.href).pathname)
  channel.onmessage = ({ data }) => {
    const code = hostCode()
    if (code && data.ask) channel.postMessage({ offer: code })
    if (code && data.choose === code) attach(data.screen)
    if (data.offer && /^[A-Z2-9]{6}$/.test(data.offer)) {
      const area = document.querySelector('#hostRooms')
      if (area && !area.querySelector('[data-room="' + data.offer + '"]')) {
        let b = document.createElement('button')
        b.dataset.room = data.offer
        b.textContent = 'Associer au salon ' + data.offer
        b.onclick = () =>
          channel.postMessage({
            choose: data.offer,
            screen: new URLSearchParams(location.hash.slice(1)).get('ecran'),
          })
        area.appendChild(b)
      }
    }
    if (data.done) done(data.done)
  }
  return channel
}
