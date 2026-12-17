import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fakeBrowser, fakeCourt } from './environment.js'
import { tilt, velocity, lateral, isPhone } from '../src/input/Tilt.js'
import {
  contactSide,
  approach,
  track,
  masterDelivery,
  distanceOff,
  speed,
  assist,
  sideline,
} from '../src/modes/MasterMode.js'
import { app, match, challenge, profile } from '../src/core/State.js'
import { reach } from '../src/config/gameplay.js'
const $ = fakeBrowser()
fakeCourt()
const { beginRound } = await import('../src/core/Game.js')
const { raceSnapshot } = await import('../src/social/FriendChase.js')
const { tick } = await import('../src/core/Rally.js')
const { shoot, startPress, releasePress } = await import('../src/input/Swing.js')
const { finish } = await import('../src/core/Finish.js')
const { readData, record } = await import('../src/services/Storage.js')
const { pauseGame } = await import('../src/ui/Dialogs.js')
const near = (x, y) => assert(Math.abs(x - y) < 1e-7, [x, y].join(' vs '))

test('Telephones only, screen-relative axes, dead zone and maximum velocity', () => {
  const nav = { userAgent: 'iPhone', maxTouchPoints: 5 },
    screen = { width: 390, height: 844 }
  assert(isPhone(nav, screen))
  for (const userAgent of ['iPad', 'Macintosh', 'Android Tablet', 'Windows NT'])
    assert(!isPhone({ ...nav, userAgent }, screen))
  assert(!isPhone({ ...nav, userAgent: 'Android Mobile' }, { width: 1024, height: 760 }))
  for (const dir of [-1, 1]) {
    for (const [angle, beta, gamma] of [
      [0, 0, 15],
      [90, 15, 36],
      [180, 0, -15],
      [270, -15, -36],
    ]) {
      near(lateral(beta * dir, gamma * dir, angle), dir * 15)
    }
    near(velocity(3 * dir), 0)
    near(velocity(9 * dir), dir / 2)
    near(velocity(21 * dir), dir)
  }
  near(lateral(50, 0, 0), 0)
  assert.equal(lateral(null, null, 0), null)
})
test('4m left and right, exact 2.8m cap and 1.2m correction, reversal and no drift', () => {
  for (const dir of [-1, 1]) {
    const lane = approach(0, dir * 4, 1.8),
      actor = { x: 0, step: 0, run: 0 }
    for (let i = 1; i <= 90; i++) track(actor, lane, i / 100, 0.01, 0)
    near(actor.x, dir * 2.8)
    assert(distanceOff(actor.x, lane) > 0)
    track(actor, lane, 1, 0.1, -dir)
    track(actor, lane, 1.1, 0.1, dir)
    for (let i = 0; i < 10; i++)
      track(actor, lane, 1.1 + 0.05 * i, 0.05, i % 2 ? (dir * 1.2) / (speed * 0.25 * 2) : 0)
    near(actor.x, dir * 3.4)
    track(actor, lane, 1.8, 0.2, (dir * 0.6) / (speed * 0.2))
    near(actor.x, dir * 4)
    near(lane.spent, dir * 2.8)
    near(distanceOff(actor.x, lane), 0)
  }
})
test('Fast changes of direction stay reachable, first bounce inside singles', () => {
  for (let i = -41; i <= 41; i++)
    for (const from of [-4.14, 4.14])
      for (const d of [-4, 4, -1, 1]) {
        const x = i / 10
        const { pre, post, target } = masterDelivery(x, from, 35, d, 0.85, 0.207, 0.83)
        const goal = target - contactSide(x, target) * reach
        assert(Math.abs(goal) <= sideline + 1e-8)
        assert((pre + post - 0.36) * speed + 1e-7 >= Math.abs(goal - x) * (1 - assist))
        assert(Math.abs(from + ((target - from) * pre) / (pre + 0.83 * post)) <= 4.081)
      }
})
function start() {
  $('shareScore').checked = false
  $('name').value = 'Mia'
  challenge.race = raceSnapshot({ name: 'Friend', score: 180 }, [], 0, false)
  app.mode = 'master'
  tilt.steer = 0
  beginRound(true)
}
function until(predicate, steer = 0) {
  for (let i = 0; i < 1800; i++) {
    if (predicate()) return
    tilt.steer = typeof steer === 'function' ? steer() : steer
    tick(1 / 120)
  }
  assert.fail('Timed out in ' + match.phase)
}
function second() {
  start()
  until(() => match.phase === 'receive' && match.flight.bounced)
  near(match.flight.lane.goal, 0)
  shoot()
  until(() => match.phase === 'receive' && match.hits === 1)
  assert(match.flight.lane.goal < -2.9)
}
test('Contact priority, concurrent charge, second swing, late rescue, three distinct results', () => {
  second()
  const score = match.score
  until(() => match.flight.bounced)
  shoot()
  until(() => match.phase === 'done')
  assert.equal(match.missAdvice, 'leanLeft')
  assert.equal(match.score, score)
  assert.equal(match.hits, 1)
  assert.equal(challenge.race.won, false)
  second()
  const steering = () => (match.time - match.flight.started < 0.34 ? -1 : 0)
  startPress(2, 0, match.time * 1000)
  until(() => match.phase === 'done', steering)
  assert.equal(match.missAdvice, 'holdAdvice')
  assert.equal(match.hits, 1)
  second()
  shoot()
  until(() => match.time - match.flight.started > 0.98)
  startPress(2, 0, match.time * 1000)
  until(() => match.flight.bounced)
  releasePress(2, match.time * 1000)
  assert(match.flight.input)
  assert(distanceOff(match.actors[0].x, match.flight.lane) > 0)
  until(() => match.phase !== 'receive', -1)
  assert.equal(match.phase, 'return')
  until(() => match.phase === 'receive')
  assert.equal(match.hits, 2)
  assert(match.flight.lane.goal > 2.9)
  second()
  until(() => match.time - match.flight.started > 0.16)
  startPress(3, 0, match.time * 1000)
  until(() => match.flight.bounced, steering)
  // Complete the remaining correction after release.
  releasePress(3, match.time * 1000)
  until(
    () => match.phase !== 'receive',
    () => (match.actors[0].x > -2.94 ? -1 : 0)
  )
  until(() => match.phase === 'done')
  assert.equal(match.missAdvice, 'outOver')
  assert.equal(match.hits, 1)
  second()
  startPress(4, 0, match.time * 1000)
  pauseGame()
  assert.equal(match.press, null)
  assert.equal(app.play, false)
  assert.equal(match.mode, 'master')
})
test('Existing personal best remains casual after recording a Master result and reloading', () => {
  localStorage.setItem(
    'ace-rush-rally-v3-adaptive',
    JSON.stringify({ name: 'Mia', bests: { '@Mia': 200 }, top: [] })
  )
  readData()
  assert.equal(record('master'), 0)
  start()
  match.score = 150
  match.hits = 5
  finish()
  readData()
  assert.equal(record('casual'), 200)
  assert.equal(record('master'), 150)
  assert.equal(profile.master.scores[0].score, 150)
  assert.equal(profile.scores.length, 0)
})
test('Same stance at contact keeps shot, grade and points independent of tilt', (t) => {
  t.mock.method(Math, 'random', () => 0.64)
  function play(dir) {
    start()
    profile.skill = { history: [], scale: 1, core: 1 }
    until(() => match.phase === 'receive' && match.flight.bounced)
    const f = match.flight
    until(() => match.time - f.started >= f.pre + f.post * 0.63)
    shoot(dir)
    until(() => match.time - f.started >= f.duration - 0.01)
    const dt = f.duration - (match.time - f.started)
    match.actors[0].x = -dir * dt * speed
    tilt.steer = dir
    tick(dt + 1e-7)
    const next = match.flight
    near(match.actors[0].x, 0)
    until(() => match.hits === 1)
    return [next.x1, next.quality, match.score]
  }
  assert.deepEqual(play(-1), play(1))
})
