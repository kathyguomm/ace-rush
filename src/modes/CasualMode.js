import { moveTo } from '../gameplay/Movement.js'

// In casual mode, both lateral tracking and recovery are automatic.
function approachPlayer(receiver, goal, duration, delay) {
  moveTo(
    receiver,
    goal,
    Math.min(duration - delay - 0.06, Math.max(0.45, Math.abs(goal - receiver.x) / 4.45)),
    delay
  )
}
function recoverPlayer(player, duration) {
  moveTo(player, player.x * 0.4, Math.min(0.98, duration - 0.35), 0.33)
}
const casualMode = { approach: approachPlayer, recover: recoverPlayer, canReach: () => true }
export { casualMode }
