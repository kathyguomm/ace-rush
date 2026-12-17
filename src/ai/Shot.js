import { match, profile, demo } from '../core/State.js'
import { difficulty } from '../gameplay/Difficulty.js'
import { reach } from '../config/gameplay.js'
import { delivery } from './Strategy.js'
import { masterDelivery } from '../modes/MasterMode.js'
import { shootBall } from '../core/Flight.js'
export function aiStrike(opening = false) {
  const ai = match.actors[1],
    me = match.actors[0],
    level = difficulty()
  const from = ai.x - ai.hand * reach
  let underPressure = !opening && Math.abs(ai.x) > 2.05
  let away = Math.abs(me.x) > 0.19 ? -Math.sign(me.x) : Math.random() < 0.5 ? 1 : -1
  let dir = Math.random() < (underPressure ? 0.49 : 0.73) ? away : -away
  let width = opening
    ? 1.86
    : underPressure
      ? 0.7 + Math.random() * 1.96
      : 1.36 + Math.random() * (2.24 + 0.47 * level)
  let pre = 1.255 - 0.238 * level + (Math.random() - 0.5) * 0.112 + (underPressure ? 0.14 : 0)
  let post = 0.329 - 0.071 * level + (Math.random() - 0.5) * 0.046
  if (opening) {
    pre = 1.23
    post = 0.348 + (Math.random() - 0.5) * 0.032
  }
  if (!demo()) post = Math.min(0.49, Math.max(0.207, post * profile.skill.scale))
  const plan = demo() ? null : delivery(match.rivalry.current, match.hits % 10, opening, pre)
  if (match.mode === 'master') {
    const shot = masterDelivery(me.x, from, match.hits, dir * width, plan.pre, post, plan.drag)
    return shootBall(true, from, shot.target, shot.pre, shot.post, 0, plan)
  }
  shootBall(true, from, dir * width, plan?.pre ?? pre, post, 0, plan)
}
