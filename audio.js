let engine,
  master,
  music,
  track,
  source,
  loading,
  owner = false,
  enabled = false,
  previous = '',
  lit,
  second,
  last = 0
const buffers = {}
export async function unlock(send) {
  try {
    if (!engine) {
      engine = new (window.AudioContext || window.webkitAudioContext)()
      master = engine.createDynamicsCompressor()
      master.connect(engine.destination)
      music = engine.createGain()
      music.connect(master)
      engine.onstatechange = () => send('audio', { on: engine.state === 'running' })
    }
    await engine.resume()
    enabled = engine.state === 'running'
    send('audio', { on: enabled })
    return enabled
  } catch {
    return false
  }
}
export function sound(freq = 520, delay = 0, down = false, local = false) {
  if (!enabled || (!owner && !local) || engine.state !== 'running') return
  let o = engine.createOscillator(),
    g = engine.createGain(),
    t = engine.currentTime + delay
  o.connect(g)
  g.connect(master)
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(down ? 80 : freq * 1.35, t + 0.2)
  g.gain.setValueAtTime(0.13 * Number(localStorage.fx ?? 0.65), t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
  o.start(t)
  o.stop(t + 0.3)
}
let speaker
export function score(s, left) {
  owner = s.music && !s.muted
  if (!enabled) return
  if (s.game?.startsWith('S') && s.phase === 'play' && s.view?.speaker !== speaker) {
    speaker = s.view?.speaker
    if (speaker) sound(628)
  }
  let next =
    s.phase === 'lobby'
      ? 0
      : s.phase === 'result' || s.phase === 'podium'
        ? 5
        : s.final
          ? 4
          : s.game
            ? 'FCS'.includes(s.game[0])
              ? 3
              : 2
            : 1
  music.gain.setTargetAtTime(
    owner ? Number(localStorage.volume ?? 0.55) * (next === 3 ? 0.34 : 0.75) : 0,
    engine.currentTime,
    0.075,
  )
  if (owner && next !== track && loading !== next && performance.now() > last) {
    loading = next
    last = performance.now() + 300
    Promise.resolve(
      buffers[next] ||
        fetch('./music/' + next + '.mp3')
          .then((r) => r.arrayBuffer())
          .then((a) => engine.decodeAudioData(a)),
    )
      .then((b) => {
        if (!buffers[next] && next !== 5) {
          // Fenêtre de 6 ms pour éviter un clic au point de boucle.
          for (let channel = 0; channel < b.numberOfChannels; channel++) {
            let data = b.getChannelData(channel),
              fade = Math.round(0.006 * b.sampleRate)
            for (let i = 0; i < fade; i++) {
              data[i] *= i / fade
              data[data.length - 1 - i] *= i / fade
            }
          }
        }
        buffers[next] = b
        if (loading !== next) return
        let t = engine.currentTime
        if (source) {
          source.g.gain.setTargetAtTime(0, t, 0.14)
          try {
            source.stop(t + 0.7)
          } catch {}
        }
        source = engine.createBufferSource()
        source.buffer = b
        source.loop = next !== 5
        let g = engine.createGain()
        source.g = g
        source.connect(g)
        g.connect(music)
        g.gain.value = 0
        g.gain.setTargetAtTime(1, t, 0.08)
        source.start()
        track = next
        loading = null
      })
      .catch(() => {
        loading = null
        last = performance.now() + 5000
      })
  }
  if (track === 2 && source)
    source.playbackRate.setTargetAtTime(
      s.phase === 'play' && left <= 8 ? 1.09 : 1,
      engine.currentTime,
      0.5,
    )
  if (previous !== s.phase) {
    previous = s.phase
    if (s.phase === 'reveal' && Object.values(s.results).some((x) => x.fall)) {
      sound(930, 2.4, true)
      sound(270, 3.2, true)
    }
    if (s.phase === 'loot') {
      sound(750)
      sound(1050, 0.12)
    }
    if (s.phase === 'play') sound(960)
  }
  if (s.phase === 'count' && left !== second) {
    second = left
    sound(440)
  }
  if (s.game === 'I05' && s.view.lit !== lit) {
    lit = s.view.lit
    if (lit >= 0) sound([294, 370, 440, 587][lit])
  }
}
