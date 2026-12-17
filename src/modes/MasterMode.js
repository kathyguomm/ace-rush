import { reach } from '../config/gameplay.js'
import { clamp, limit } from '../core/math.js'

// Metres, seconds. Assistance is a fixed displacement, never a fraction of the remaining gap.
export const assist = 0.7,
  speed = 2.65,
  tolerance = 0.55,
  sideline = 4.12
const autoSpeed = 4.45,
  reaction = 0.36

export function approach(x, goal, duration, delay = 0.065) {
  const budget = (goal - x) * assist
  return {
    goal,
    budget,
    delay,
    seconds: Math.min(duration - delay - 0.08, Math.max(0.44, Math.abs(budget) / autoSpeed)),
    spent: 0,
  }
}
export function distanceOff(x, lane) {
  return Math.max(0, Math.abs(x - lane.goal) - tolerance)
}
export function runPlayer(actor, dx, dt) {
  const x = limit(actor.x + dx, sideline),
    delta = x - actor.x
  actor.step += Math.abs(delta) / 0.177
  if (delta) actor.dir = Math.sign(delta)
  actor.run = Math.max(actor.run, clamp(Math.abs(delta) / Math.max(dt, 0.001) / speed))
  actor.x = x
}
export function track(actor, lane, elapsed, dt, steer) {
  const total = lane.budget * clamp((elapsed - lane.delay) / lane.seconds)
  runPlayer(actor, total - lane.spent + steer * speed * dt, dt)
  lane.spent = total
}
export function moveMaster(round, dt, steer) {
  const actor = round.actors[0],
    f = round.flight
  if (round.phase === 'receive') {
    const elapsed = Math.min(round.time - f.started, f.duration)
    track(actor, f.lane, elapsed, Math.min(dt, Math.max(0, elapsed - f.moved)), steer)
    f.moved = elapsed
  } else if (['return', 'winner', 'feed'].includes(round.phase)) {
    const dx = steer ? steer * speed * dt : limit(-actor.x, 3.25 * dt)
    runPlayer(actor, dx, dt)
  }
}

export function contactSide(x, target) {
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
  const side = contactSide(x, desired)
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
