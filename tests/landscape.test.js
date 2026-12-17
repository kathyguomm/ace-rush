import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calibrate, connected, tilt, stopTilt, velocity } from '../src/input/Tilt.js'
import {
  displayAngle,
  screenAngle,
  swapped,
  rotatedLayout,
  keepLandscape,
  inLandscape,
} from '../src/input/Orientation.js'

test('Both landscape grips, old iOS angles and landscape sensitivity', () => {
  assert.equal(displayAngle({ orientation: { angle: 0 } }, -90, true), 270)
  assert.equal(
    displayAngle({ orientation: { angle: 0, type: 'landscape-secondary' } }, undefined, true),
    270
  )
  assert.equal(displayAngle({}, 90, true), 90)
  assert.equal(displayAngle({ orientation: { angle: 180 } }, 0, false), 180)
  assert.equal(velocity(2, true), 0)
  assert.equal(velocity(9, true), 1)
  assert.equal(velocity(-9, true), -1)
  assert.equal(velocity(15), 1)
  assert.equal(velocity(3), 0)
})
test('Fallback follows the court for media, safe areas and viewport units', () => {
  const css =
    '@media(orientation:landscape) and (max-height:540px){#a{width:33vw;height:95dvh;right:env(safe-area-inset-right)}}'
  assert.equal(
    rotatedLayout(css, 90),
    '@media(orientation:portrait) and (max-width:540px){#a{width:33vh;height:95dvw;right:env(safe-area-inset-bottom)}}'
  )
  assert.equal(rotatedLayout(rotatedLayout(css, 270), 90), css)
})
for (const side of [90, 270])
  test('Pinned calibration survives an OS rotation at ' + side + ' degrees', async (t) => {
    let now = 0,
      ready = 0,
      failure = '',
      locked = '',
      unlocks = 0
    const sign = side === 90 ? 1 : -1
    t.mock.method(performance, 'now', () => now)
    const events = new EventTarget()
    const sheet = { textContent: '@media(orientation:landscape){}' }
    const orientation = {
      angle: side,
      type: sign === 1 ? 'landscape-primary' : 'landscape-secondary',
      async lock(type) {
        locked = type
        if (side === 270) throw Error('fullscreen unavailable')
      },
      unlock() {
        unlocks++
      },
    }
    Object.defineProperty(globalThis, 'navigator', {
      value: { userAgent: 'iPhone', maxTouchPoints: 5 },
      configurable: true,
    })
    Object.assign(globalThis, {
      innerWidth: 844,
      innerHeight: 390,
      screen: { width: 390, height: 844, orientation },
      window: events,
      document: { body: { dataset: {} }, getElementById: () => sheet },
      isSecureContext: true,
      DeviceOrientationEvent: {},
    })
    const send = (beta, n = 8) => {
      for (let i = 0; i < n; i++) {
        now += 50
        events.dispatchEvent(
          Object.assign(new Event('deviceorientation'), { beta: beta * sign, gamma: -27 * sign })
        )
      }
    }
    await calibrate(
      () => ready++,
      (reason) => (failure = reason)
    )
    assert.equal(locked, orientation.type)
    send(3, 21)
    assert.equal(ready, 1)
    send(10)
    assert(tilt.steer > 0.65)
    orientation.angle = 0
    orientation.type = 'portrait-primary'
    assert(keepLandscape())
    Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 })
    assert(keepLandscape())
    assert(swapped())
    assert.equal(screenAngle(), side)
    assert.equal(document.body.dataset.turn, String(side))
    send(13)
    assert.equal(tilt.steer, 1)
    send(-8)
    assert.equal(tilt.steer, -1)
    send(3)
    assert.equal(tilt.steer, 0)
    assert(connected())
    assert.equal(failure, '')
    await calibrate(
      () => ready++,
      (reason) => (failure = reason)
    )
    send(3, 21)
    assert.equal(ready, 2)
    assert(swapped())
    assert.equal(screenAngle(), side)
    send(13)
    assert.equal(tilt.steer, 1)
    orientation.angle = side
    Object.assign(globalThis, { innerWidth: 844, innerHeight: 390 })
    assert(keepLandscape())
    assert(!swapped())
    orientation.angle = 360 - side
    assert(!keepLandscape())
    send(57, 8)
    assert.equal(failure, 'interrupted')
    assert.equal(connected(), false)
    assert(!inLandscape())
    assert.equal(unlocks, side === 90 ? 1 : 0)
    stopTilt()
  })
