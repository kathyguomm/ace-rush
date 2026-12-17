import { screenAngle, pinLandscape, releaseLandscape, inLandscape } from './Orientation.js'
import { clamp } from '../core/math.js'

export function isPhone(nav = globalThis.navigator, display = globalThis.screen) {
  if (!nav || !display || !nav.maxTouchPoints) return false
  const ua = nav.userAgent
  if (/iPad|Tablet|Macintosh|Silk\//i.test(ua)) return false
  return (
    (/iPhone|iPod/i.test(ua) ||
      (/Android/i.test(ua) && (/Mobile/i.test(ua) || nav.userAgentData?.mobile))) &&
    Math.min(display.width, display.height) < 600
  )
}
export const tilt = { ready: false, steer: 0, progress: 0 }
// Project gravity onto the right edge of the rendered screen, independent of compass heading.
export function lateral(beta, gamma, angle) {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma) || Math.abs(beta) > 180 || Math.abs(gamma) > 90)
    return null
  const rad = Math.PI / 180
  const x = Math.sin(gamma * rad) * Math.cos(beta * rad),
    y = Math.sin(beta * rad)
  const component = angle === 90 ? y : angle === 270 ? -y : angle === 180 ? -x : x
  return Math.asin(component) / rad
}
export function velocity(delta, landscape = false) {
  const dead = landscape ? 2 : 3,
    full = landscape ? 9 : 15
  return Math.abs(delta) <= dead ? 0 : Math.sign(delta) * clamp((Math.abs(delta) - dead) / (full - dead))
}

let generation = 0,
  remove = null,
  last = -Infinity,
  angle = 0
export function stopTilt(keepGrip = false) {
  generation++
  remove?.()
  remove = null
  if (!keepGrip) releaseLandscape()
  Object.assign(tilt, { ready: false, steer: 0, progress: 0 })
}
export function connected(now = performance.now(), timeout = 600) {
  return tilt.ready && screenAngle() === angle && now - last < timeout
}
export async function calibrate(onReady, onFail) {
  stopTilt(true)
  const token = generation,
    sensor = globalThis.DeviceOrientationEvent
  if (!isPhone() || !sensor || !globalThis.isSecureContext) {
    releaseLandscape()
    return onFail('noSensor')
  }
  if (!inLandscape()) pinLandscape()
  try {
    if (sensor.requestPermission && (await sensor.requestPermission()) !== 'granted') {
      if (generation === token) {
        stopTilt()
        onFail('denied')
      }
      return
    }
  } catch {
    if (generation === token) {
      stopTilt()
      onFail('denied')
    }
    return
  }
  if (token !== generation) return
  angle = screenAngle()
  let start,
    neutral = 0,
    count = 0,
    turnedAt = null,
    filtered = 0
  last = -Infinity
  const timeout = setTimeout(() => {
    stopTilt()
    onFail('noSignal')
  }, 6500)
  // Some browsers emit orientation only when the angle changes. Motion can confirm
  // a stationary device, but may never substitute a new direction for a missing angle.
  let gravity = null
  function heartbeat(event) {
    const g = event.accelerationIncludingGravity
    if (!gravity || !g || ![g.x, g.y, g.z].every(Number.isFinite)) return
    const length = Math.hypot(g.x, g.y, g.z)
    if (length < 8.8 || length > 10.8) return
    const dot = (g.x * gravity.x + g.y * gravity.y + g.z * gravity.z) / length
    if (Math.abs(dot) > 0.9994) sample(gravity.value)
  }
  function read(event) {
    const value = lateral(event.beta, event.gamma, angle)
    if (value === null || screenAngle() !== angle) return
    const b = (event.beta * Math.PI) / 180,
      g = (event.gamma * Math.PI) / 180
    gravity = { x: -Math.cos(b) * Math.sin(g), y: Math.sin(b), z: Math.cos(b) * Math.cos(g), value }
    sample(value)
  }
  function sample(value) {
    const now = performance.now(),
      gap = now - last
    last = now
    if (!tilt.ready) {
      if (gap > 500 || Math.abs(value - neutral) > 3) {
        start = now
        count = 0
      }
      neutral += (value - neutral) / ++count
      tilt.progress = clamp((now - start) / 1000)
      if (tilt.progress === 1 && count >= 4) {
        clearTimeout(timeout)
        tilt.ready = true
        onReady()
      }
      return
    }
    filtered += (value - neutral - filtered) * (1 - Math.exp(-Math.min(gap, 100) / 65))
    tilt.steer = velocity(filtered, inLandscape())
    if (inLandscape() && Math.abs(value - neutral) > 45) {
      turnedAt ??= now
      if (now - turnedAt >= 300) {
        stopTilt()
        onFail('interrupted')
      }
    } else turnedAt = null
  }
  window.addEventListener('deviceorientation', read)
  window.addEventListener('devicemotion', heartbeat)
  remove = () => {
    clearTimeout(timeout)
    window.removeEventListener('deviceorientation', read)
    window.removeEventListener('devicemotion', heartbeat)
  }
}
