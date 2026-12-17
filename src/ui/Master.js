import { app, challenge, match } from '../core/State.js'
import { inLandscape } from '../input/Orientation.js'
import { stopTilt, tilt, connected, isPhone, calibrate } from '../input/Tilt.js'
import { runPlayer, speed } from '../modes/MasterMode.js'
import { tr } from '../services/i18n.js'
import { measure } from '../services/API.js'
import { $, fmt } from './dom.js'
import { gameId } from '../services/Profile.js'
import { record } from '../services/Storage.js'

let actions,
  countdown = 0,
  resume = false
export function bindMaster(handlers) {
  actions = handlers
  $('chooseMaster').onclick = () => {
    if (app.state === 'home' && !app.view && !challenge.starting) prepare(false)
  }
  $('chooseCasual').onclick = () => {
    if (app.state === 'home' && !app.view) actions.casual()
  }
  $('tiltBack').onclick = () => {
    if (!challenge.starting) actions.home()
  }
  $('tiltCasual').onclick = () => {
    if (challenge.starting) return
    actions.home()
    actions.casual()
    actions.start()
  }
  $('tiltRetry').onclick = () => prepare(resume)
  $('tiltStart').onclick = () => actions.start()
  for (const id of ['copyIncoming', 'tiltCopy'])
    $(id).onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.href)
        $(id).textContent = tr('copied')
      } catch {
        const field = $(id === 'tiltCopy' ? 'fallbackLink' : 'incomingUrl')
        field.hidden = false
        field.value = location.href
        field.select()
      }
    }
}

export function modeControls() {
  const invited = challenge.preview?.gameMode === 'master'
  $('modePick').hidden = !isPhone() || !!challenge.preview || challenge.linkState === 'lookup'
  $('copyIncoming').hidden = !invited
  $('incomingUrl').hidden = true
  $('chooseCasual').setAttribute('aria-pressed', String(app.mode === 'casual'))
  $('chooseMaster').setAttribute('aria-pressed', String(app.mode === 'master'))
}
export function hideSetup() {
  $('tiltPanel').hidden = true
  $('tiltCount').hidden = true
  countdown = 0
}
export function resetSetup() {
  stopTilt()
  hideSetup()
  resume = false
}
function status(key, failed = false) {
  const ready = key === 'tiltReady'
  $('tiltMessage').textContent =
    tr(ready && inLandscape() ? 'tiltWide' : key) +
    (failed && challenge.preview?.gameMode === 'master' && key !== 'noSensor'
      ? ' ' + tr('noSensor')
      : '')
  $('tiltTitle').textContent = tr(ready ? 'tiltReadyTitle' : failed ? 'tiltProblem' : 'calibration')
  $('tiltStart').hidden = !ready || resume
  $('tiltRetry').hidden = !failed && !ready
  $('tiltRetry').textContent = tr(ready ? 'recalibrate' : 'detect')
  $('tiltCasual').hidden = !failed
  $('tiltBar').hidden = failed
  $('tiltPanel').hidden = false
  $('tiltPanel').classList.toggle('failed', failed)
  $('fallbackLink').hidden = true
  $('tiltCopy').hidden = !(failed && challenge.preview?.gameMode === 'master')
  $('tiltBack').textContent = tr(resume ? 'quitMaster' : 'home')
  $('tiltBest').textContent =
    tr('master') +
    '  /  ' +
    tr(resume ? 'roundScore' : 'best') +
    '  ' +
    fmt(resume ? match.score : record('master'))
  $('tiltCount').hidden = true
}
function failure(reason) {
  if (app.play) {
    actions.pause()
    return
  }
  if (app.state === 'end') {
    stopTilt()
    return
  }
  stopTilt()
  countdown = 0
  status(reason, true)
  $('tiltRetry').hidden = !isPhone()
}
export function prepare(continuing) {
  if (!actions || challenge.starting) return
  resume = continuing
  countdown = 0
  if (!resume && app.state !== 'practice') actions.practice()
  if (!isPhone()) return failure('noSensor')
  if (!globalThis.isSecureContext) return failure('insecure')
  status('holdSteady')
  const source = challenge.preview ? 'friend' : 'normal'
  let first = false
  try {
    const key = gameId + '-tilt-tried'
    first = !resume && !localStorage.getItem(key)
    if (first) localStorage.setItem(key, '1')
  } catch {}
  if (first) measure(source, 'firstCalibration', 'master')
  measure(source, 'calibrate', 'master')
  calibrate(() => {
    if (first) measure(source, 'firstReady', 'master')
    measure(source, 'calibrated', 'master')
    if (!resume) {
      status('tiltReady')
      return
    }
    countdown = performance.now() + 3000
    $('tiltPanel').hidden = true
    $('tiltCount').hidden = false
  }, failure)
}
export function interruptSetup() {
  if (app.state === 'practice' || app.view === 'calibration') failure('interrupted')
  else if (app.state === 'end') stopTilt()
}
export function checkMotion() {
  if (app.play && match.mode === 'master') {
    // Do not commit a miss while waiting for the normal dropout timeout.
    const f = match.flight
    const contact = match.phase === 'receive' && f.started + f.duration - match.time <= 0.1
    if (!connected(performance.now(), contact ? 200 : 600)) actions?.pause('signal')
  }
  if (app.state === 'end' && tilt.ready && !connected()) stopTilt()
}
export function previewFrame(dt) {
  if (tilt.ready && !connected()) failure('noSignal')
  if (countdown) {
    const remaining = countdown - performance.now()
    $('tiltCount').textContent = Math.max(1, Math.ceil(remaining / 1000))
    if (remaining <= 0 && connected() && !document.hidden) {
      hideSetup()
      actions.resume()
    }
  }
  $('tiltBar').style.setProperty('--fill', tilt.progress * 100 + '%')
  $('tiltBar').style.setProperty('--axis', 50 + tilt.steer * 46 + '%')
  if (app.state === 'practice') {
    const actor = match.actors[0]
    actor.run = 0
    runPlayer(actor, tilt.steer * speed * dt, dt)
  }
}
