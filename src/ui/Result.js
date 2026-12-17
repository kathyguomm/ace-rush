import { app, match, profile, challenge } from '../core/State.js'
import { tr } from '../services/i18n.js'
import { fmt, $ } from './dom.js'
import { report } from '../gameplay/Difficulty.js'
import { dialog } from './Dialogs.js'
import { playerName } from '../services/API.js'
import { startRound } from '../social/Challenges.js'
import { rankings } from './Leaderboard.js'
import { raceResult } from '../social/FriendChase.js'

function result() {
  dialog('end', tr('rallyScore'), '', '', tr('replay'), startRound, tr('roundDetails'), showDetails)
  const score = fmt(match.score)
  $('result').textContent = score
  $('result').style.setProperty('--digits', Math.max(6, score.length))
  $('rankLink').onclick = () => rankings(result)
  $('rankLabel').textContent = tr(match.mode === 'master' ? 'masterRank' : 'casualRank')
  renderFinish()
}

function showDetails() {
  let details = match.missAdvice
    ? '<div id="missAdvice">' + tr(match.missAdvice, Math.max(0.1, match.gap).toFixed(1)) + '</div>'
    : ''
  if (!match.hits && !match.missAdvice) details += tr('retryHint') + '<br>'
  else if (match.before > match.score) details += tr('behind', fmt(match.before - match.score)) + '<br>'
  details += report()
  if (match.rivalry) {
    const r = match.rivalry.current
    details += '<div id="stageReport">' + tr('cleared', r.stage, r.name, match.hits - r.base) + '</div>'
  }
  if (!profile.persist) details += '<br>' + tr('temporary')
  dialog(
    'details',
    tr(match.score > match.before ? 'newBest' : match.hits ? 'end' : 'again'),
    tr(match.mode) + ' · ' + playerName(profile.currentName) + '　/　' + match.missReason,
    details,
    tr('backResult'),
    result
  )
  $('stats').innerHTML = [
    ['returns', match.hits],
    ['perfects', match.perfects],
    ['winners', match.winners],
    ['best', fmt(Math.max(match.before, match.score))],
  ]
    .map(
      ([label, n]) =>
        '<div>' +
        tr(label) +
        '<b' +
        (label === 'best' ? ' id="personalBest"' : '') +
        '>' +
        n +
        '</b></div>'
    )
    .join('')
  $('ledger').innerHTML = Object.entries({ ...match.breakdown, roundScore: match.score })
    .map(([key, n]) => {
      const bonus = key.endsWith('Bonus') && n > 0
      return '<div class="' + key + '">' + tr(key) + '<b>' + (bonus ? '+' : '') + fmt(n) + '</b></div>'
    })
    .join('')
  $('raceOutcome').hidden = !challenge.race?.friend
  $('raceOutcome').textContent = challenge.race?.friend ? raceResult(challenge.race, match.score) : ''
  renderFinish()
}

function renderFinish() {
  const upload = challenge.matchUpload
  if (app.view === 'details') {
    $('personalBest').textContent = fmt(Math.max(match.before, match.score, upload?.me?.score || 0))
    return
  }
  const rank = upload?.me?.rank
  const ranked = Number.isSafeInteger(rank) && rank > 0
  $('rankLink').classList.toggle('ranked', ranked)
  $('sharedStatus').textContent = ranked
    ? tr('sharedRank', fmt(rank))
    : tr(upload ? upload.status || 'syncing' : 'localOnly')
  $('inviteFriend').hidden = !ranked
}

export { result, renderFinish }
