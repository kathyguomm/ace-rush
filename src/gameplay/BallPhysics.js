import { mix } from '../core/math.js'
import { radius } from '../config/gameplay.js'
import { beyondLine } from './LineJudge.js'

// Metres and seconds. Both the umpire and the renderer use this first bounce.
export function trajectory(player, incoming, x0, x1, pre, post, plan) {
  const step = plan?.step || 0
  const z0 = incoming ? -12.4 : 12.4 - player.forward
  let z1 = incoming ? 12.4 - step : -12.4
  const y0 = incoming ? 1.01 : 1.01 + player.lift,
    y1 = plan?.height ?? 1.01
  const sign = incoming ? 1 : -1,
    drag = plan?.drag ?? 0.77,
    span = pre + drag * post
  // Extrapolate through the chosen first contact, using the same drag model as positionBall.
  if (plan?.longDepth) z1 = z0 + ((-plan.longDepth - z0) * span) / pre
  const landing = { x: mix(x0, x1, pre / span), z: mix(z0, z1, pre / span) }
  const long = !incoming && beyondLine(landing.z)
  return {
    sign,
    x0,
    x1,
    y0,
    y1,
    z0,
    z1,
    landing,
    long,
    kind: plan?.kind,
    pre,
    post,
    duration: pre + post,
    drag,
    span,
  }
}

export function positionAt(f, t, target) {
  let b = t - f.pre
  let progress = (Math.min(t, f.pre) + Math.max(0, b) * f.drag) / f.span
  let y =
    b <= 0
      ? mix(f.y0, radius, t / f.pre) + 4.905 * t * (f.pre - t)
      : mix(radius, f.y1, b / f.post) + 4.905 * b * (f.post - b)
  target.set(mix(f.x0, f.x1, progress), Math.max(radius, y), mix(f.z0, f.z1, progress))
}
