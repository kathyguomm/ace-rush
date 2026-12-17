import test from 'node:test'
import assert from 'node:assert/strict'
import { applyReturn, applyWinner } from '../src/gameplay/Scoring.js'

// Fixed examples accepted by the current leaderboard. A rules update needs an API migration.
test('Leaderboard shot encoding and totals', () => {
  for (const [shots, expected] of [
    ['0', 10],
    ['1', 15],
    ['2', 20],
    ['3', 40],
    ['4', 45],
    ['5', 50],
    ['222225', 250],
    ['222000222', 320],
    ['2222222225', 590],
  ]) {
    const round = {
      score: 0,
      hits: 0,
      winners: 0,
      perfects: 0,
      breakdown: { basePoints: 0, comboBonus: 0, doubleBonus: 0, winnerBonus: 0 },
    }
    for (const code of shots) {
      applyReturn(round, Number(code) % 3)
      if (Number(code) >= 3) applyWinner(round)
    }
    assert.equal(round.score, expected, shots)
    assert.equal(round.hits, shots.length)
    assert.equal(
      Object.values(round.breakdown).reduce((a, b) => a + b),
      expected
    )
  }
})
