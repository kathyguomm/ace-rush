import { challenge, app, profile } from '../core/State.js'
import { $, fmt } from '../ui/dom.js'
import { tr } from '../services/i18n.js'
import { shortLabel, rivalLabel, raceSnapshot } from './FriendChase.js'
import { askBoard, measure, displayName } from '../services/API.js'
import { nick } from '../services/Profile.js'
import { modeControls, prepare } from '../ui/Master.js'
import { connected, isPhone } from '../input/Tilt.js'
import { record, refreshRecord } from '../services/Storage.js'
import { goHome, beginRound } from '../core/Game.js'

const challengeId = new URLSearchParams(location.search).get('challenge')

challenge.incoming = challengeId
let generation = 0,
  opened = false,
  accepted = false
function renderInvite() {
  modeControls()
  const active = challenge.incoming !== null,
    friend = active && challenge.preview && !challenge.preview.mine
  $('incoming').hidden = !active
  $('pitch').hidden = active
  $('retryLink').hidden = challenge.linkState !== 'noRace'
  $('raceNote').textContent = challenge.linkState
    ? tr(challenge.linkState)
    : challenge.preview?.mine
      ? tr('myself')
      : challenge.preview?.score > challenge.preview?.initial
        ? tr('newRecord', shortLabel(challenge.preview))
        : tr('friend')
  $('raceTarget').textContent = challenge.preview
    ? tr(challenge.preview.gameMode || 'casual') +
      ' · ' +
      rivalLabel(challenge.preview) +
      ' · ' +
      tr('pts', fmt(challenge.preview.score)) +
      ' · ' +
      tr('streak', challenge.preview.hits)
    : ''
  $('raceTarget').hidden = !challenge.preview
  $('dismissRace').title = tr('leaveRace')
  $('dismissRace').setAttribute('aria-label', tr('leaveRace'))
  $('startText').textContent = challenge.starting
    ? tr('preparing')
    : friend
      ? tr('playFriend', shortLabel(challenge.preview, 6))
      : tr(['noRace', 'lookup'].includes(challenge.linkState) ? 'localPlay' : 'start')
  if (challenge.preview?.gameMode === 'master' && !isPhone()) {
    $('raceNote').textContent = tr('noSensor')
    $('startText').textContent = tr('playCasual')
  }
  $('start').title = friend ? tr('playFriend', rivalLabel(challenge.preview)) : ''
}
export function leaveRace() {
  app.mode = 'casual'
  refreshRecord()
  generation++
  challenge.incoming = null
  challenge.preview = null
  challenge.linkState = ''
  try {
    const url = new URL(location.href)
    url.searchParams.delete('challenge')
    history.replaceState(null, '', url)
  } catch {}
  renderInvite()
}
$('dismissRace').onclick = leaveRace
$('retryLink').onclick = loadInvite
async function fetchTarget() {
  if (!/^[a-f0-9]{32}$/.test(challenge.incoming || '')) throw Object.assign(Error(), { status: 404 })
  const { target } = await askBoard(
    { op: 'resolve', supportsMaster: true, id: challenge.incoming },
    3600
  )
  if (!target || !Number.isInteger(target.score)) throw Error('record')
  if (!['casual', 'master'].includes(target.gameMode ?? 'casual')) throw Error('mode')
  return target
}
function failedLink(error) {
  challenge.preview = null
  challenge.linkState = error.status === 404 ? 'invalidRace' : 'noRace'
  renderInvite()
}
async function loadInvite() {
  if (challenge.incoming === null) {
    renderInvite()
    return
  }
  const seq = ++generation
  challenge.preview = null
  challenge.linkState = 'lookup'
  renderInvite()
  try {
    const target = await fetchTarget()
    if (seq !== generation) return
    challenge.preview = target
    if (target.gameMode === 'master') {
      app.mode = 'master'
      refreshRecord()
    }
    challenge.linkState = ''
    if (!target.mine && !opened) {
      opened = true
      measure('friend', 'open')
    }
    renderInvite()
  } catch (error) {
    if (seq === generation) failedLink(error)
  }
}
function setPreparing(value) {
  challenge.starting = value
  $('tiltPanel').inert = value
  $('tiltStart').textContent = tr(value ? 'preparing' : 'start')
  $('start').disabled = $('primary').disabled = value
  $('landing').inert = $('modal').inert = value
  document.querySelector('header').inert = value
  if (app.view === 'end') $('primary').textContent = tr(value ? 'preparing' : 'replay')
  renderInvite()
}
async function startRound() {
  if (challenge.starting || app.state === 'tour' || app.state === 'match') return
  if (app.state === 'home' && challenge.preview?.gameMode === 'master' && !isPhone()) leaveRace()
  const mode = app.mode
  if (mode === 'master' && (app.state === 'home' || !connected())) return prepare(false)
  const isReplay = app.state === 'end'
  const name = displayName(nick())
  const local = ['lookup', 'noRace'].includes(challenge.linkState)
  let target = null,
    board = [],
    best = record()
  setPreparing(true)
  try {
    if (challenge.incoming !== null && !challenge.linkState) {
      target = await fetchTarget()
      if ((target.gameMode ?? 'casual') !== mode) throw Error('mode')
      const changed = challenge.preview && target.score !== challenge.preview.score
      challenge.preview = target
      if (changed && !isReplay) {
        if (app.state === 'practice') goHome()
        renderInvite()
        return
      }
      if (target.mine) best = Math.max(best, target.score)
    } else if (!local) {
      const request =
        $('shareScore').checked || name === profile.knownProfile ? { op: 'board', name } : null
      try {
        const data = await askBoard(request, 2000)
        board = data.top
        best = Math.max(best, data.me?.score || 0)
      } catch {}
    }
  } catch (error) {
    if (isReplay || app.state === 'practice') goHome()
    app.mode = 'casual'
    refreshRecord()
    failedLink(error)
    return
  } finally {
    setPreparing(false)
  }
  if (document.hidden || app.mode !== mode || (mode === 'master' && !connected())) return
  if (local && challenge.linkState === 'lookup') {
    generation++
    challenge.linkState = 'noRace'
    renderInvite()
  }
  challenge.race = raceSnapshot(target, board, best, target?.mine)
  if (
    challenge.lastFinish &&
    challenge.lastFinish.gameMode === mode &&
    Date.now() - challenge.lastFinish.at <= 30000
  )
    measure(challenge.lastFinish.mode, 'retry', challenge.lastFinish.gameMode)
  challenge.lastFinish = null
  if (challenge.race.friend && !accepted) {
    accepted = true
    measure('friend', 'accept')
  }
  measure(challenge.race.mode, 'start')
  beginRound(local)
}

export { renderInvite, startRound, loadInvite }
