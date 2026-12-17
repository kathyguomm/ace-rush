import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { fakeBrowser, fakeCourt } from './environment.js'
import { match, challenge } from '../src/core/State.js'
const $ = fakeBrowser(),
  ball = fakeCourt()
const { beginRound } = await import('../src/core/Game.js')
const { tick } = await import('../src/core/Rally.js')
const { raceSnapshot } = await import('../src/social/FriendChase.js')
const { startPress, releasePress, shoot } = await import('../src/input/Swing.js')

// Recorded in the unmodified 6c08ab5 browser build. Every 13th simulation step at 120 Hz.
// Round floats to 7 decimal places to allow for platform math library differences.
test('Baseline replay: motion, opponents, power, scoring and the final out', (t) => {
  $('shareScore').checked = false
  $('name').value = 'Rally'
  let seedQA = 91807
  t.mock.method(
    Math,
    'random',
    () => (seedQA = (Math.imul(seedQA, 1664525) + 1013904223) >>> 0) / 4294967296
  )

  challenge.race = raceSnapshot({ name: 'Luna', score: 321 }, [], 0, false)
  beginRound(true)
  const log = []
  for (let n = 0; n < 32000; n++) {
    if (match.phase === 'receive' && !match.flight.input) {
      const i = match.hits % 6,
        d = match.time - match.flight.started
      const held = match.hits === 41 ? 750 : [0, 320, 600, 739, 665, 0][i]
      const at =
        match.flight.pre +
        match.flight.post * (match.hits === 41 ? 0.12 : [0.64, 0.47, 0.64, 0.51, 0.64, 0.17][i])
      if (!match.press && held && d >= at - held / 1000) startPress(3, 0, match.time * 1000)
      if (d >= at) {
        if (held) releasePress(3, match.time * 1000)
        else shoot(0)
      }
    }
    tick(1 / 120)
    if (n % 13 === 0 || match.phase === 'done')
      log.push([
        n,
        match.phase,
        match.hits,
        match.score,
        match.winners,
        match.perfects,
        match.rivalry?.current?.id,
        ...match.actors.map((a) => [a.x, a.forward, a.run, a.hand]),
        ball.position.x,
        ball.position.y,
        ball.position.z,
        match.flight?.gold,
        match.flight?.beaten,
        match.flight?.shot?.quality,
        match.flight?.shot?.band,
        match.missAdvice,
      ])
    if (match.phase === 'done') break
  }

  assert.deepEqual(
    { score: match.score, hits: match.hits, breakdown: match.breakdown, missAdvice: match.missAdvice },
    {
      score: 3880,
      hits: 41,
      breakdown: { basePoints: 685, comboBonus: 2230, doubleBonus: 575, winnerBonus: 390 },
      missAdvice: 'outEarly',
    }
  )
  assert.equal(log.length, 1301)
  const samples = JSON.stringify(log, (_, v) => (typeof v === 'number' ? +v.toFixed(7) : v))
  assert.equal(
    createHash('sha256').update(samples).digest('hex'),
    'c7a62e0d26b3dbc3f0f71725b6c1a50e75973bde63d0edb858c140309ab6066a'
  )
})
