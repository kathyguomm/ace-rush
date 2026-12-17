import { match, demo, effects } from '../core/State.js'
import { stepForward, moveTo } from '../gameplay/Movement.js'
import { limit } from '../core/math.js'
import { trajectory, positionAt } from '../gameplay/BallPhysics.js'
import { reach } from '../config/gameplay.js'
import { difficulty } from '../gameplay/Difficulty.js'
import { approach, contactSide } from '../modes/MasterMode.js'
import { casualMode } from '../modes/CasualMode.js'
import { doubleShot } from '../config/scoring.js'
import { cueIncoming, tell } from '../ui/HUD.js'
import { ball } from '../scene/Player.js'
import { impact } from '../services/Audio.js'
import { tr } from '../services/i18n.js'

// A shot travels from racket to bounce and from bounce to the opposite racket.
// Friction reduces horizontal velocity after the bounce.
function shootBall(incoming, x0, x1, pre, post, quality = 0, plan = null) {
  const path = trajectory(match.actors[0], incoming, x0, x1, pre, post, plan)
  const { sign, long, y1, z0, y0, duration } = path
  if (incoming) match.actors[0].lift = y1 - 1.01
  stepForward(plan?.step || 0, incoming ? duration - 0.08 : 0.84)
  const receiver = match.actors[incoming ? 0 : 1],
    sender = match.actors[incoming ? 1 : 0]
  const side =
      incoming && match.mode === 'master'
        ? contactSide(receiver.x, x1)
        : Math.sign(x1 - receiver.x) || 1,
    goal = x1 - side * reach
  const dist = Math.abs(goal - receiver.x),
    aiSpeed =
      3.72 +
      difficulty() * 0.96 +
      (match.rivalry?.current.type === 'counter' && !match.rivalry.current.surprise ? 0.94 : 0)
  let delay = incoming ? 0.065 : 0.135 + 0.075 * quality

  const budget = (duration - delay - 0.06) * aiSpeed
  let beaten = !demo() && !incoming && !long && dist > budget + 0.11
  let dest = beaten ? receiver.x + limit(goal - receiver.x, budget) : goal
  receiver.hand = side * receiver.s
  const master = match.mode === 'master'
  const lane = master && incoming ? approach(receiver.x, goal, duration, delay) : null
  if (lane) receiver.path = null
  else if (long) {
    receiver.path = null
    receiver.run = 0
  } else if (incoming) casualMode.approach(receiver, goal, duration, delay)
  else
    moveTo(
      receiver,
      dest,
      beaten ? duration - delay : Math.min(duration - delay - 0.06, Math.max(0.45, dist / aiSpeed)),
      delay
    )
  sender.swung = match.time
  if (!incoming) {
    if (master) sender.path = null
    else casualMode.recover(sender, duration)
  } else moveTo(sender, sender.x * 0.66, Math.min(0.98, duration - 0.35), 0.33)
  match.flight = {
    ...path,
    lane,
    moved: 0,
    gold: !demo() && doubleShot(match.hits + 1),
    beaten,
    started: match.time,
    bounced: false,
    input: null,
    receiver,
    quality,
  }
  match.phase = incoming ? 'receive' : 'return'
  if (incoming) cueIncoming()
  ball.visible = true
  ball.position.set(x0, y0, z0)
  effects.trail = []
  effects.bounce = null
  impact(false, incoming)
  tell(tr(incoming ? 'wait' : plan?.cue || 'returned'))
}

function positionBall(f, t) {
  positionAt(f, t, ball.position)
}
export { shootBall, positionBall }
