import { match } from '../core/State.js'
import { mix, ease } from '../core/math.js'
import { players, ball } from './Player.js'

function pose() {
  for (let i = 0; i < 2; i++) {
    let a = match.actors[i],
      swing = match.time - a.swung
    if (match.phase === 'feed' && i === 1) swing = match.time - match.phaseStart - 1.15
    if ((match.phase === 'receive' || match.phase === 'return') && match.flight.receiver === a) {
      let t = match.time - match.flight.started,
        left = match.flight.duration - t
      if (i === 1) swing = match.flight.long ? -1 : match.flight.beaten ? Math.min(-0.14, -left) : -left
      else if (!match.flight.input) swing = Math.min(-left, -0.29)
      else {
        let span = Math.max(0.001, match.flight.duration - match.flight.input.at)
        swing = -left * Math.max(1, (match.flight.input.wind || 0.29) / span)
      }
    }
    if (i === 1 && match.phase === 'out') swing = -1
    if (i === 0 && match.press && match.phase === 'receive' && !match.flight.input) {
      swing = mix(swing, -0.34, ease((match.press.ms || 0) / 240))
    } else if (i === 0 && match.time - match.freeSwing < 0.39) {
      let u = (match.time - match.freeSwing) / 0.39
      const air = u < 0.3 ? mix(-0.28, 0, ease(u / 0.3)) : mix(0, 0.84, (u - 0.3) / 0.7)
      swing = mix(air, swing, ease((u - 0.77) / 0.23))
    }
    players[i](
      a.x,
      swing,
      a.hand,
      a.run,
      a.step,
      ball.position.x,
      ball.position.z,
      a.dir,
      a.forward,
      a.lift,
      i === 0 && match.mode === 'master' ? a.adjust : 0
    )
  }
}

export { pose }
