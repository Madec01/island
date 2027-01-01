const ns = 'urn:x-cast:com.madec.aladerive'
let appId = import.meta.env.VITE_CAST_APP_ID,
  context,
  session,
  timer
export function setupSender(status, send) {
  if (!appId) return status('ID Cast à configurer')
  if (
    !window.isSecureContext ||
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
    return status('Utilise Chrome Android en HTTPS')
  window.__onGCastApiAvailable = (available) => {
    if (!available) return status('Cast indisponible')
    context = cast.framework.CastContext.getInstance()
    context.setOptions({
      receiverApplicationId: appId,
      autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
    })
    context.addEventListener(cast.framework.CastContextEventType.SESSION_STATE_CHANGED, (e) => {
      if (['SESSION_STARTED', 'SESSION_RESUMED'].includes(e.sessionState)) {
        session = context.getCurrentSession()
        session.addMessageListener(ns, (_, msg) => {
          try {
            let m = typeof msg === 'string' ? JSON.parse(msg) : msg
            if (m.v === 1 && m.ready && m.code === current) {
              clearInterval(timer)
              status('Télé connectée')
            }
          } catch {}
        })
        send('ticket')
      } else if (e.sessionState === 'SESSION_ENDED') {
        session = null
        clearInterval(timer)
        status('Caster à nouveau')
      }
    })
    status('Caster sur la télé')
  }
  load('https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1', null, () =>
    status('SDK Cast inaccessible'),
  )
}
function load(src, onload, onerror) {
  let s = document.createElement('script')
  s.src = src
  s.onload = onload
  s.onerror = onerror
  document.head.append(s)
}
let current
export async function launch(status, send) {
  if (!context)
    return status(
      appId
        ? 'Cast indisponible · essaie Chrome Android en HTTPS'
        : 'ID Cast manquant · utilise Associer une TV',
    )
  try {
    if (session) {
      send('ticket')
      return
    }
    await context.requestSession()
  } catch {
    status('Sélection annulée ou impossible')
  }
}
export function disconnect() {
  context?.endCurrentSession(true)
}
export function associate({ ticket, code }, status) {
  current = code
  let n = 0
  clearInterval(timer)
  function transmit() {
    if (n++ >= 5) {
      clearInterval(timer)
      return status('Télé sans réponse · réessayer')
    }
    session?.sendMessage(ns, { v: 1, ticket, code }).catch(() => status('Échec de transmission'))
  }
  timer = setInterval(transmit, 3000)
  transmit()
}
export function receiver(connect, status) {
  load(
    'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js',
    () => {
      const c = cast.framework.CastReceiverContext.getInstance()
      let last,
        ready = false
      c.addCustomMessageListener(ns, (e) => {
        let m = e.data
        if (m?.v !== 1 || !m.ticket || !m.code) return
        function ack() {
          ready = true
          c.sendCustomMessage(ns, e.senderId, { v: 1, ready: true, code: m.code })
        }
        if (last === m.ticket) {
          if (ready) ack()
          return
        }
        last = m.ticket
        ready = false
        connect({ type: 'cast', code: m.code, ticket: m.ticket }, ack)
      })
      const options = new cast.framework.CastReceiverOptions()
      options.disableIdleTimeout = true
      options.skipPlayersLoad = true
      options.customNamespaces = { [ns]: cast.framework.system.MessageType.JSON }
      c.start(options)
      status('En attente du téléphone…')
    },
    () => status('Récepteur Cast inaccessible'),
  )
}
