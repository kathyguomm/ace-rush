import { points, comboStep, comboCap, doubleEvery, winnerPoints } from '../config/scoring.js'
import { app, match } from '../core/State.js'
import { $, tapLayout, fmt } from './dom.js'
import { goHome } from '../core/Game.js'
import { tr } from '../services/i18n.js'
import { powerColors } from '../config/gameplay.js'
import { powerRule } from './HUD.js'
import { cancelPress } from '../input/Swing.js'
import { volume } from '../services/Audio.js'

let returnFromBoard = null
function rememberBoardOrigin(fn) {
  returnFromBoard = fn
}
function dialog(which, title, sub, summary, main, fn, second = '', fn2 = null) {
  app.view = which
  $('challengeActions').hidden = which !== 'end'
  $('myLinks').hidden = which !== 'rank'
  $('raceOutcome').hidden = true
  $('finalPair').hidden = which !== 'end'
  $('boardControls').hidden = which !== 'rank'
  $('sharedStatus').hidden = which !== 'end'
  $('modal').hidden = false
  $('title').textContent = title
  $('kicker').textContent = sub
  $('result').hidden = $('stats').hidden = $('ledger').hidden = which !== 'end'
  $('rows').hidden = which !== 'rank'
  $('home').hidden = app.state === 'home' || which === 'rank'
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
function pauseGame() {
  if (!app.play || app.view) return
  cancelPress()
  app.play = false
  volume()
  dialog(
    'pause',
    tr('paused'),
    'ACE RUSH',
    tr('pts', fmt(match.score)) + ' · ' + tr('streak', match.hits),
    tr('resume'),
    closeDialog
  )
}
function closeDialog() {
  if (app.view === 'rank' && app.state === 'end') {
    returnFromBoard?.()
    return
  }
  if (app.view === 'end') {
    goHome()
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

export { rules, rememberBoardOrigin, dialog, closeDialog, pauseGame }
