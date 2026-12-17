import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calibrate, connected, tilt, stopTilt } from '../src/input/Tilt.js'

test('Permission, level calibration, steering, screen rotation, signal loss and disposal', async (t) => {
  const events = new EventTarget()
  let now = 0,
    authorization = 'denied',
    attempts = 0,
    ready = 0,
    error = ''
  t.mock.method(performance, 'now', () => now)
  Object.defineProperty(globalThis, 'navigator', {
    value: { userAgent: 'Android Mobile', maxTouchPoints: 5 },
    configurable: true,
  })
  Object.assign(globalThis, {
    window: events,
    screen: { width: 412, height: 920, orientation: { angle: 0 } },
    isSecureContext: true,
    DeviceOrientationEvent: {
      async requestPermission() {
        attempts++
        return authorization
      },
    },
  })
  function send(gamma, beta = 0) {
    now += 50
    events.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta, gamma }))
  }
  const start = () =>
    calibrate(
      () => ready++,
      (reason) => (error = reason)
    )
  assert.equal(attempts, 0)
  await start()
  assert.equal(error, 'denied')
  assert.equal(connected(), false)
  authorization = 'granted'
  await start()
  for (let i = 0; i < 22; i++) send(null)
  assert(!tilt.ready)
  for (let i = 0; i < 20; i++) send(7)
  assert(!tilt.ready)
  send(7)
  assert(connected())
  for (let i = 0; i < 5; i++) send(9)
  assert.equal(tilt.steer, 0)
  for (let i = 0; i < 9; i++) send(-12)
  assert.equal(tilt.steer, -1)
  for (let i = 0; i < 9; i++) send(24)
  assert.equal(tilt.steer, 1)
  screen.orientation.angle = 90
  assert(!connected())
  await start()
  for (let i = 0; i < 21; i++) send(32, -8)
  for (let i = 0; i < 9; i++) send(32, 10)
  assert.equal(tilt.steer, 1)
  assert.equal(ready, 2)
  assert(!connected(now + 601))
  stopTilt()
  send(32, 0)
  assert(!tilt.ready)
  const stale = start()
  stopTilt()
  await stale
  for (let i = 0; i < 21; i++) send(0)
  assert.equal(ready, 2)
})
