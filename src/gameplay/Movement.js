import { match } from '../core/State.js'
import { clamp, mix, ease, pi } from '../core/math.js'

function stepForward(z, seconds) {
  const a = match.actors[0]
  a.forwardPath = { from: a.forward || 0, to: z, start: match.time, seconds }
}

function moveTo(a, x, seconds, delay = 0) {
  a.path = { from: a.x, to: x, start: match.time + delay, seconds }
}
function run(a) {
  let p = a.path
  if (!p) return
  let t = clamp((match.time - p.start) / p.seconds),
    shift = p.to - p.from
  let nx = mix(p.from, p.to, ease(t))
  a.step += Math.abs(nx - a.x) / 0.177
  a.x = nx
  a.dir = Math.sign(shift) * a.s
  a.run = clamp((Math.abs(shift) / p.seconds) * 0.32) * Math.sin(pi * t)
}

function advanceMovement() {
  for (let a of match.actors) run(a)
  const me = match.actors[0],
    p = me.forwardPath
  if (p) {
    const t = clamp((match.time - p.start) / p.seconds)
    const z = mix(p.from, p.to, ease(t))
    me.step += Math.abs(z - me.forward) / 0.177
    me.forward = z
    me.run = Math.max(me.run, clamp((Math.abs(p.to - p.from) / p.seconds) * 0.33) * Math.sin(pi * t))
    if (t >= 1) me.forwardPath = null
  }
}
export { moveTo, stepForward, advanceMovement }
