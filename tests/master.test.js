import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fakeBrowser, fakeCourt } from './environment.js'
import { tilt, velocity, lateral, isPhone } from '../src/input/Tilt.js'
import {
  updateStroke,
  moveMaster,
  maxReach,
  approachSide,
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
    const actor = { x: -dir, step: 0, run: 0 }
    const lane = approach(actor.x, dir * (3 + reach), 1.8)
    for (let i = 1; i <= 90; i++) track(actor, lane, i / 100, 0.01, 0)
    near(actor.x, dir * 1.8)
    assert(distanceOff(actor.x, lane) > 0)
    track(actor, lane, 1, 0.1, -dir)
    track(actor, lane, 1.1, 0.1, dir)
    near(actor.x, dir * 1.8)
    // Alternate tilt and neutral, without generating any additional assist.
    for (let i = 111; i <= 180; i++) track(actor, lane, i / 100, 0.01, i % 7 === 0 ? 0 : dir)
    near(actor.x, dir * 3)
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
        const goal = target - approachSide(x, target) * reach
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
    match.actors[0].x = 0 // Planted: a last-frame tilt must not move the player.
    tilt.steer = dir
    tick(dt + 1e-7)
    const next = match.flight
    near(match.actors[0].x, 0)
    until(() => match.hits === 1)
    return [next.x1, next.quality, match.score]
  }
  assert.deepEqual(play(-1), play(1))
})

test('Early tilt, full hold, late correction, reversing and no tilt on the same wide ball', () => {
  for (const hz of [20, 30, 60, 120])
    for (const dir of [-1, 1]) {
      function run(steer) {
        const actor = { x: 0, step: 0, run: 0 },
          lane = approach(0, dir * 4.04, 1.7)
        for (let i = 1; i <= 1.7 * hz; i++) track(actor, lane, i / hz, 1 / hz, dir * steer(i / hz))
        return { x: actor.x * dir, miss: distanceOff(actor.x, lane) }
      }
      assert(run(() => 0).miss > 0)
      assert(run(() => -1).miss > 0)
      for (const curve of [
        (t) => (t < 0.4 ? 0.6 : 0),
        () => 1,
        () => 0.4,
        (t) => (t < 1.35 ? 0 : 0.55),
        (t) => (t < 0.28 ? -1 : 1),
        (t) => (t < 0.65 ? 1 : 0.15),
      ]) {
        const r = run(curve)
        assert.equal(r.miss, 0)
        assert(r.x <= 3.55, 'Overshot the optimal stance by more than a normal swing')
      }
    }
})

test('Leveling and deliberately leaning again permits crossing. The racket follows the new side.', () => {
  for (const dir of [-1, 1]) {
    const actor = { x: 0, step: 0, run: 0, hand: dir }
    const lane = approach(0, dir * 2, 1.7)
    for (let i = 1; i <= 170; i++) {
      track(actor, lane, i / 100, 0.01, i < 55 || i > 70 ? dir : 0)
      updateStroke(actor, lane, i === 170)
    }
    assert(actor.x * dir > 2)
    assert.equal(actor.hand, -dir)
    assert.equal(distanceOff(actor.x, lane), 0)
    near(actor.x + actor.hand * reach + actor.adjust, lane.target)
  }
})

test('Contact chooses either stroke after release, including body shots, reaches and misses', () => {
  for (const target of [-1.9, 1.9])
    for (const side of [-1, 1])
      for (const distance of [0.02, reach, reach + 0.69, maxReach - 0.0001, maxReach + 0.01]) {
        start()
        until(() => match.phase === 'receive' && match.flight.bounced)
        const f = match.flight,
          me = match.actors[0]
        f.x1 = target
        f.lane = approach(target + side * reach, target, f.duration)
        shoot()
        const before = match.score
        until(() => match.time - f.started >= f.duration - 0.01)
        me.x = target - side * distance
        me.hand = -side
        tick(0.012)
        assert.equal(me.hand, side)
        if (distance > maxReach) {
          assert.equal(match.phase, 'miss')
          assert.equal(match.missAdvice, side === 1 ? 'leanRight' : 'leanLeft')
          assert.equal(match.score, before)
        } else {
          assert.equal(match.phase, 'return')
          near(me.x + me.hand * reach + me.adjust, match.flight.x0)
          until(() => match.hits === 1)
          assert.equal(match.score, 10)
        }
      }
})
test('Follow-through ignores old lean, then accepts renewed input', () => {
  const actor = { x: 3, step: 0, run: 0 }
  const round = { phase: 'return', actors: [actor], time: 0, flight: { started: 0, carry: 1 } }
  for (let i = 1; i <= 50; i++) {
    round.time = i * 0.01
    moveMaster(round, 0.01, 1)
  }
  near(actor.x, 3 - 0.5 * 3.25)
  moveMaster(round, 0.01, 0)
  const x = actor.x
  moveMaster(round, 0.01, 1)
  assert(actor.x > x)
})
