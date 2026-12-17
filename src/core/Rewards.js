import { applyReturn, applyWinner } from '../gameplay/Scoring.js'
import { match, challenge } from './State.js'
import { sample } from '../gameplay/Difficulty.js'
import { showAward, hud } from '../ui/HUD.js'
import { note } from '../services/Audio.js'

function creditReturn(f) {
  const choice = f.shot,
    q = choice.quality
  const { base, mult, gold, value } = applyReturn(match, q)
  if (challenge.matchUpload) challenge.matchUpload.shots.push(q)
  sample(true, q === 2)

  showAward(choice, base, mult, gold, value)
  if (gold) {
    note(659)
    note(988, 0.075)
    note(1319, 0.15)
  } else note(q === 2 ? 830 : 535)
  hud()
}

function creditWinner() {
  if (challenge.matchUpload) challenge.matchUpload.shots[match.hits - 1] += 3
  applyWinner(match)
}
export { creditReturn, creditWinner }
