import { points, multiplier, doubleShot, winnerPoints } from '../config/scoring.js'

// completed excludes this return. Only a legal first bounce can add points.
function scoreReturn(q, completed) {
  const base = points[q],
    mult = multiplier(completed),
    gold = doubleShot(completed + 1)
  const combo = base * (mult - 1),
    extra = gold ? base * mult : 0
  return { base, mult, gold, combo, extra, value: base + combo + extra }
}
function applyReturn(state, q) {
  const result = scoreReturn(q, state.hits)
  state.breakdown.basePoints += result.base
  state.breakdown.comboBonus += result.combo
  state.breakdown.doubleBonus += result.extra
  state.score += result.value
  state.hits++
  if (q === 2) state.perfects++
  return result
}
function applyWinner(state) {
  state.winners++
  state.score += winnerPoints
  state.breakdown.winnerBonus += winnerPoints
}
export { applyReturn, applyWinner, scoreReturn }
