import { reach } from '../config/gameplay.js'
import { clamp, limit } from '../core/math.js'

// Metres and seconds. The approach target guides the feet, not the choice of stroke.
export const assist = 0.7,
  speed = 2.65,
  tolerance = 0.55,
  stretch = 0.76,
  sideline = 4.12
const autoSpeed = 4.45,
  reaction = 0.36,
  recoveryTime = 0.3,
  brakeDistance = 1,
  deliberateTilt = 0.78

// Keep the original direction and budget even if the player runs across the ball.
export function approach(x, target, duration, delay = 0.065) {
  const goal = limit(target - approachSide(x, target) * reach, sideline)
  const budget = (goal - x) * assist
  return {
    goal,
    target,
    budget,
    delay,
    seconds: Math.min(duration - delay - 0.08, Math.max(0.44, Math.abs(budget) / autoSpeed)),
    spent: 0,
    parked: x === goal,
    push: 0,
    released: false,
    secondGoal: null,
  }
}

// Both sides of the ball are valid. A close ball calls for a compact swing, not a miss.
export const maxReach = reach + stretch
export function distanceOff(x, lane) {
  return Math.max(0, Math.abs(lane.target - x) - maxReach)
}
export function updateStroke(actor, lane, contact) {
  const offset = lane.target - actor.x
  // Avoid flickering between strokes during the backswing. Resolve even a late crossing at contact.
  if (Math.abs(offset) > (contact ? 0 : 0.07)) actor.hand = Math.sign(offset)
  actor.adjust = limit(offset - actor.hand * reach, reach)
  if (Math.abs(offset) > reach) actor.adjust = limit(actor.adjust, stretch)
}
export function runPlayer(actor, dx, dt) {
  const x = limit(actor.x + dx, sideline),
    delta = x - actor.x
  actor.step += Math.abs(delta) / 0.177
  if (delta) actor.dir = Math.sign(delta)
  actor.run = Math.max(actor.run, clamp(Math.abs(delta) / Math.max(dt, 0.001) / speed))
  actor.x = x
}
// Stay planted through small corrections. An uninterrupted hard lean can still
// edge forward; re-tilting deliberately after leveling lets the player cross over.
function plantedStep(lane, steer, dt) {
  if (Math.abs(steer) < 0.12) lane.released = true
  if (Math.abs(steer) < deliberateTilt || lane.push * steer < 0) lane.push = 0
  if (Math.abs(steer) < deliberateTilt) return 0
  lane.push += Math.sign(steer) * dt
  if (lane.released && Math.abs(lane.push) >= 0.22) {
    if (steer * (lane.target - lane.goal) <= 0) return steer * speed * dt
    // Brake a second time if the player chooses the opposite stance.
    const next = lane.target + Math.sign(steer) * reach
    lane.secondGoal = limit(next, sideline)
    return 0
  }
  return Math.abs(lane.push) > 0.45 ? steer * 0.38 * dt : 0
}

export function track(actor, lane, elapsed, dt, steer) {
  const total = lane.budget * clamp((elapsed - lane.delay) / lane.seconds)
  const automatic = total - lane.spent
  // Discard unused assistance; never carry it over into a second approach.
  lane.spent = total
  let step
  if (lane.secondGoal !== null) {
    step = steer * speed * dt
    const remaining = lane.secondGoal - actor.x
    if (step * (lane.secondGoal - lane.goal) > 0) step = limit(step, Math.abs(remaining))
  } else if (lane.parked) step = plantedStep(lane, steer, dt)
  else {
    const gap = lane.goal - actor.x
    // A short, light tilt should be useful as soon as the opponent strikes.
    const intent = Math.sign(steer) * Math.pow(Math.abs(steer), 0.74)
    step = automatic + intent * speed * dt
    if (step * gap > 0) {
      const cap = 0.52 + (autoSpeed + speed) * clamp(Math.abs(gap) / brakeDistance)
      step = limit(step, Math.min(Math.abs(gap), cap * dt))
    }
    if (Math.abs(gap - step) < 1e-6) lane.parked = true
  }
  runPlayer(actor, step, dt)
}

export function moveMaster(round, dt, steer) {
  const actor = round.actors[0],
    f = round.flight
  if (round.phase === 'receive') {
    const elapsed = Math.min(round.time - f.started, f.duration)
    track(actor, f.lane, elapsed, Math.min(dt, Math.max(0, elapsed - f.moved)), steer)
    f.moved = elapsed
    updateStroke(actor, f.lane, elapsed >= f.duration)
  } else if (['return', 'winner', 'feed'].includes(round.phase)) {
    // Ignore the old lean until the phone levels or changes direction.
    if (round.phase === 'return') {
      if (Math.abs(steer) < 0.09 || f.carry * steer < 0) f.carry = 0
      if (round.time - f.started < recoveryTime || f.carry) steer = 0
    } else steer = 0
    const dx = steer ? steer * speed * dt : limit(-actor.x, 3.25 * dt)
    runPlayer(actor, dx, dt)
  }
}

export function approachSide(x, target) {
  const side = Math.sign(target - x) || 1
  return Math.abs(target - side * reach) > sideline ? -side : side
}

// Plan from the actual contact position, including when the player has not recovered.
// Allow reaction time before using the full manual speed, and keep the bounce in singles.
export function masterDelivery(x, from, hits, desired, pre, post, drag) {
  if (hits < 3) {
    desired = [reach, -4.04, 4.04][hits]
    pre = Math.max(pre, 1.36)
    post = Math.max(post, 0.35)
  } else {
    const wider = Math.min(4.28, Math.abs(desired) + 0.62 + 0.045 * Math.min(hits, 18))
    desired = Math.sign(desired) * wider
  }
  const side = approachSide(x, desired)
  const goal = limit(desired - side * reach, sideline)
  const travel = Math.abs(goal - x)
  const minDuration = Math.max(
    reaction + (travel * (1 - assist)) / speed,
    0.16 + (travel * assist) / autoSpeed
  )
  pre = Math.max(pre, minDuration - post)
  const bound = 4.08
  const edge = (v) => v + ((v - from) * drag * post) / pre
  const target = Math.max(edge(-bound), Math.min(edge(bound), goal + side * reach))
  return { target, pre, post }
}
