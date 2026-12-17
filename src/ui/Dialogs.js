import { isPhone } from '../input/Tilt.js'
import { points, comboStep, comboCap, doubleEvery, winnerPoints } from '../config/scoring.js'
import { app, match } from '../core/State.js'
import { $, tapLayout, fmt } from './dom.js'
import { goHome } from '../core/Game.js'
import { tr } from '../services/i18n.js'
import { powerColors } from '../config/gameplay.js'
import { powerRule } from './HUD.js'
import { cancelPress } from '../input/Swing.js'
import { prepare } from './Master.js'
import { stopTilt } from '../input/Tilt.js'
import { volume } from '../services/Audio.js'

let returnFromBoard = null
let returnFromDetails = null
function rememberBoardOrigin(fn) {
  returnFromBoard = fn
}
function dialog(which, title, sub, summary, main, fn, second = '', fn2 = null) {
  app.view = which
  const end = which === 'end'
  const details = which === 'details'
  returnFromDetails = details ? fn : null
  $('modal').dataset.view = which
  $('inviteFriend').hidden = true
  $('exit').setAttribute('aria-label', tr(end ? 'home' : 'close'))
  $('myLinks').hidden = which !== 'rank'
  $('raceOutcome').hidden = true
  $('finalPair').hidden = !details
  $('boardModes').hidden = which !== 'rank'
  $('boardControls').hidden = which !== 'rank'
  $('finishScore').hidden = !end
  $('modal').hidden = false
  $('title').textContent = title
  $('kicker').textContent = sub
  $('kicker').hidden = $('summary').hidden = end
  $('stats').hidden = $('ledger').hidden = !details
  $('rows').hidden = which !== 'rank'
  $('home').hidden = end || app.state === 'home' || which === 'rank'
  $('summary').innerHTML = summary
  $('primary').textContent = main
  $('primary').onclick = fn
  $('secondary').hidden = !second
  $('secondary').textContent = second
  $('secondary').onclick = fn2
  $('exit').onclick = which === 'end' ? goHome : closeDialog
  $('primary').focus({ preventScroll: true })
  $('primary').parentElement.scrollTop = 0
}

function rules() {
  const rule = (label, desc, ...values) =>
    '<div class="rule">' + tr(label, ...values) + '<strong>' + desc + '</strong></div>'
  const guide =
    '<div class="powerGuide">' +
    tr('chargeGuide') +
    ['safeGuide', 'riskGuide', 'overGuide']
      .map((k, i) => '<div style="--band:' + powerColors[i + 2] + '">' + powerRule(k) + '</div>')
      .join('') +
    '</div>'
  dialog(
    'rules',
    tr('rules'),
    'ACE RUSH　/　' + tr('ai'),
    tr(tapLayout.matches ? 'tapHelp' : 'help') +
      (isPhone() ? '<p><strong>' + tr('master') + '</strong> ' + tr('masterGuide') + '</p>' : '') +
      guide +
      '<p>' +
      tr('timingRule') +
      '</p><p><strong>' +
      tr('nextUp') +
      '</strong> ' +
      tr('rivalRules') +
      '</p>' +
      rule('scale', tr('pts', points.join(' / '))) +
      rule('everyCombo', tr('mult', comboCap), comboStep) +
      rule('everyDouble', tr('double'), doubleEvery, 2 * doubleEvery, 3 * doubleEvery) +
      '<p>' +
      tr('extra', winnerPoints) +
      '</p>',
    tr('ok'),
    closeDialog
  )
}
function pauseGame(reason) {
  if (!app.play || app.view) return
  cancelPress()
  app.play = false
  if (match.mode === 'master') stopTilt()
  volume()
  dialog(
    'pause',
    tr('paused'),
    'ACE RUSH / ' + tr(match.mode),
    (reason === 'signal' ? tr('noSignal') + '<br>' : '') +
      tr('pts', fmt(match.score)) +
      ' · ' +
      tr('streak', match.hits),
    tr(match.mode === 'master' ? 'calibrateResume' : 'resume'),
    closeDialog
  )
}
function closeDialog() {
  if (app.view === 'details') {
    returnFromDetails?.()
    return
  }
  if (app.view === 'rank' && app.state === 'end') {
    returnFromBoard?.()
    return
  }
  if (app.view === 'end') {
    goHome()
    return
  }
  if (app.view === 'calibration') return
  if (app.view === 'pause' && match.mode === 'master') {
    $('modal').hidden = true
    app.view = 'calibration'
    prepare(true)
    return
  }
  if (app.view === 'pause') {
    app.play = true
    app.lastFrame = 0
    volume()
  }
  app.view = ''
  $('modal').hidden = true
  document.activeElement?.blur()
}

export function resumeMaster() {
  app.view = ''
  app.play = true
  app.lastFrame = 0
  volume()
}
export { rules, rememberBoardOrigin, dialog, closeDialog, pauseGame }
