// The rest countdown between sets. It runs here and not in the workout page, so it goes on, and beeps, while another page
// is open. Its end time also goes in localStorage, so it's still there after the phone drops the app in the background.

export interface Rest {
  secondsLeft: number
  /** The whole rest in seconds, with any time added. */
  total: number
}

const STORAGE_KEY = 'ironza:rest-timer'
const TICK_MS = 250

let rest: Rest | null = null
let endsAt = 0
let ticker: ReturnType<typeof setInterval> | undefined
let restored = false
let audio: AudioContext | null = null
const listeners = new Set<() => void>()

/** Shows the rest that ends at `end`, or none, and remembers it. */
function update(end: number, total: number) {
  clearInterval(ticker)
  endsAt = end
  const secondsLeft = Math.ceil((end - Date.now()) / 1000)
  rest = secondsLeft > 0 ? { secondsLeft, total } : null
  if (rest) ticker = setInterval(tick, TICK_MS)
  try {
    if (rest) localStorage.setItem(STORAGE_KEY, JSON.stringify({ endsAt, total }))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Without storage the countdown lasts as long as the app stays open.
  }
  listeners.forEach((listener) => listener())
}

/** Goes by the end time, so the countdown stays right while the phone is locked. */
function tick() {
  const secondsLeft = Math.ceil((endsAt - Date.now()) / 1000)
  if (secondsLeft <= 0) {
    stopRest()
    if ('vibrate' in navigator) navigator.vibrate([200, 100, 200])
    beep()
  } else if (rest && secondsLeft !== rest.secondsLeft) {
    rest = { ...rest, secondsLeft }
    listeners.forEach((listener) => listener())
  }
}

/** Picks up a rest that was still running when the app was closed or reloaded; one that ended since is dropped. */
function restore() {
  if (restored) return
  restored = true
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (typeof saved !== 'object' || saved === null) return
    const { endsAt: end, total } = saved as { endsAt?: unknown; total?: unknown }
    // More time left than the whole rest means the phone's clock was changed.
    if (typeof end === 'number' && typeof total === 'number' && end - Date.now() <= total * 1000) update(end, total)
    else update(0, 0)
  } catch {
    // Unreadable or blocked storage: nothing to pick up.
  }
}

/** Starts the countdown, in place of one that's running. Call it from a tap, or phones keep the beep muted. */
export function startRest(seconds: number) {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!audio && Ctor) audio = new Ctor()
  void audio?.resume().catch(() => {})
  update(Date.now() + seconds * 1000, seconds)
}

export function addRest(seconds: number) {
  if (rest) update(endsAt + seconds * 1000, rest.total + seconds)
}

export function stopRest() {
  update(0, 0)
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  restore()
  return () => {
    listeners.delete(listener)
  }
}

export const currentRest = () => rest

function beep() {
  if (!audio) return
  try {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, audio.currentTime)
    gain.gain.setValueAtTime(0.3, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.6)
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime + 0.6)
  } catch {
    // Sound is a nice-to-have; the vibration and the UI still signal the end.
  }
}
