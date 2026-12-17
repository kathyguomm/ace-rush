import { $, fmt } from './dom.js'
import { challenge, profile, app } from '../core/State.js'
import { playerName, displayName, askBoard } from '../services/API.js'
import { rivalLabel } from '../social/FriendChase.js'
import { tr } from '../services/i18n.js'
import { scoresFor } from '../services/Storage.js'
import { nick } from '../services/Profile.js'
import { rememberBoardOrigin, dialog, closeDialog } from './Dialogs.js'

let boardRequest = 0
function showRows(list, own) {
  const container = $('rows')
  container.replaceChildren()
  const entries = list.slice()
  if (own && own.rank > list.length) entries.push(own)
  entries.forEach((v, i) => {
    const el = document.createElement('div')
    el.className =
      'row' +
      ((challenge.deviceView ? v.id === profile.latest : v.mine) ? ' mine' : '') +
      (i === list.length ? ' outside' : '')
    const label = challenge.deviceView ? playerName(v.name) : rivalLabel(v)
    for (const [tag, t] of [
      ['b', String(v.rank || i + 1).padStart(2, '0')],
      ['span', label + ' · ' + tr('streak', v.hits)],
      ['span', fmt(v.score)],
    ]) {
      const e = document.createElement(tag)
      e.textContent = t
      el.append(e)
    }
    container.append(el)
  })
}
async function loadBoard(local = false) {
  const mode = challenge.boardMode,
    scores = scoresFor(mode).scores
  $('boardCasual').setAttribute('aria-pressed', String(mode === 'casual'))
  $('boardMaster').setAttribute('aria-pressed', String(mode === 'master'))
  $('kicker').textContent = 'ACE RUSH / ' + tr(mode) + ' · TOP 10'
  const serial = ++boardRequest
  challenge.deviceView = local
  $('localTab').setAttribute('aria-pressed', String(local))
  $('allTab').setAttribute('aria-pressed', String(!local))
  $('refreshBoard').hidden = local
  $('refreshBoard').disabled = !local
  $('title').textContent = tr(local ? 'local' : 'global')
  $('summary').textContent = tr(local ? (scores.length ? 'boardInfo' : 'noScores') : 'waiting')
  $('rows').replaceChildren()
  if (local) {
    showRows(scores)
    return
  }
  const name = displayName(nick())
  try {
    const data = await askBoard(profile.knownProfile === name ? { op: 'board', name } : null, 8500, mode)
    if (serial !== boardRequest || app.view !== 'rank') return
    $('summary').textContent = tr(data.top.length ? 'info' : 'noScores')
    showRows(data.top, data.me)
    // Only refresh the result for the finished match, even when viewing both boards.
    const upload = challenge.matchUpload
    if (
      app.state === 'end' &&
      upload?.gameMode === mode &&
      upload.name === name &&
      upload.me &&
      Number.isSafeInteger(data.me?.rank) &&
      data.me.rank > 0
    ) {
      upload.me = data.me
    }
  } catch {
    if (serial === boardRequest && app.view === 'rank') $('summary').textContent = tr('offline')
  } finally {
    if (serial === boardRequest) $('refreshBoard').disabled = false
  }
}
$('allTab').onclick = () => loadBoard()
$('localTab').onclick = () => loadBoard(true)
$('refreshBoard').onclick = () => loadBoard()
function rankings(onReturn) {
  challenge.boardMode = app.mode
  rememberBoardOrigin(typeof onReturn === 'function' ? onReturn : null)
  dialog(
    'rank',
    tr('global'),
    'ACE RUSH　/　TOP 10',
    '',
    tr(app.state === 'end' ? 'backResult' : 'home'),
    closeDialog
  )
  loadBoard()
}

for (const [id, mode] of [
  ['boardCasual', 'casual'],
  ['boardMaster', 'master'],
])
  $(id).onclick = () => {
    challenge.boardMode = mode
    loadBoard(challenge.deviceView)
  }
export { rankings, loadBoard }
