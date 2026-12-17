import { app, match, profile } from '../core/State.js'
import { $ } from '../ui/dom.js'
import { elapsedMs, clamp } from '../core/math.js'
import { tapMs, powerBand, timing } from '../config/gameplay.js'
import { tell } from '../ui/HUD.js'
import { tr } from '../services/i18n.js'
import { swingQuality } from '../gameplay/PowerShot.js'

// Use input timestamps for power and the simulation clock for ball position.
// Only a release commits a swing, except for a tap still down at contact.

function inputTime(stamp) {
  return app.lastFrame ? match.time + Math.min(0.085, (stamp - app.lastFrame) / 1000) : match.time
}
function canSwing() {
  return app.play && !app.view && ['feed', 'receive', 'return', 'winner'].includes(match.phase)
}
function startPress(source, direction, stamp) {
  if (match.press || !canSwing()) return false
  match.press = { source, direction, stamp, at: inputTime(stamp) }
  return true
}
function cancelPress(source) {
  if (!match.press || (source !== undefined && source !== match.press.source)) return
  match.press = null
  $('charge').hidden = true
}
function releasePress(source, stamp) {
  if (!match.press || match.press.source !== source) return
  const p = match.press,
    ms = elapsedMs(stamp, p.stamp)
  const at = inputTime(stamp)
  // A release delivered between animation frames may be past racket contact.
  if (match.phase === 'receive' && at >= match.flight.started + match.flight.duration) {
    const contact = match.flight.started + match.flight.duration
    match.flight.heldLate = resolveHeld(stamp - (at - contact) * 1000)
    return
  }
  cancelPress()
  shoot(p.direction, ms < tapMs ? p.at : at, ms)
}
function resolveHeld(contactStamp) {
  if (!match.press) return false
  const p = match.press,
    ms = elapsedMs(contactStamp, p.stamp)
  cancelPress()
  if (contactStamp >= p.stamp && ms < tapMs) shoot(p.direction, p.at, ms)
  return ms >= tapMs
}

function shoot(direction = 0, at = match.time, ms = 0) {
  if (!canSwing()) return
  // Practice swings animate immediately without committing this incoming shot.
  if (match.phase !== 'receive' || at - match.flight.started < match.flight.pre) {
    match.freeSwing = match.time
    match.swings++
    if (match.phase === 'receive') {
      $('award').hidden = true
      match.flight.practice = true
      tell(tr('air'))
    }
    return
  }
  const f = match.flight,
    t = at - f.started
  if (t >= f.duration) return
  const progress = clamp((t - f.pre) / f.post),
    quality = swingQuality(progress, profile.skill.core)
  const prev = f.input
  f.input = {
    at: t,
    direction: match.mode === 'master' ? 0 : direction,
    quality,
    band: powerBand(ms),
    late: progress > timing.ideal,
    wind: prev
      ? Math.max(0.045, (prev.wind * (f.duration - t)) / Math.max(0.001, f.duration - prev.at))
      : 0.29,
  }
  match.freeSwing = -5
  tell(tr(quality === 2 ? 'timing' : prev ? 'second' : 'swing'), true)
}

export { cancelPress, startPress, releasePress, shoot, resolveHeld }
