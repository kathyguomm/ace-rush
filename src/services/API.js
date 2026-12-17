import { gameId } from './Profile.js'
import { app, profile } from '../core/State.js'
import { $ } from '../ui/dom.js'

const boardURL = 'https://ace-rush-scores-kathyguomm.j7yzmpwrph.chatgpt.site/api/rally'
function makeKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
    v.toString(16).padStart(2, '0')
  ).join('')
}

let playerKey = makeKey()
try {
  const saved = localStorage.getItem(gameId + '-player')
  if (saved && /^[a-f0-9]{64}$/.test(saved)) playerKey = saved
  else localStorage.setItem(gameId + '-player', playerKey)
  profile.knownProfile = localStorage.getItem(gameId + '-lastShared') || ''
  $('shareScore').checked = localStorage.getItem(gameId + '-sharing') !== 'off'
} catch {}
$('shareScore').onchange = () => {
  try {
    localStorage.setItem(gameId + '-sharing', $('shareScore').checked ? 'on' : 'off')
  } catch {}
}
const guestAlias = 'ACE-' + makeKey().slice(0, 5).toUpperCase()
let alias = guestAlias
try {
  alias = localStorage.getItem(gameId + '-alias') || guestAlias
  localStorage.setItem(gameId + '-alias', alias)
} catch {}
function displayName(name) {
  return name === '玩家 1' ? alias : name
}
async function askBoard(payload, timeout = 8500, gameMode = payload?.gameMode ?? app.mode) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(
      !payload && gameMode === 'master' ? boardURL + '?gameMode=master' : boardURL,
      {
        method: payload ? 'POST' : 'GET',
        body: payload ? JSON.stringify({ ...payload, gameMode, key: playerKey }) : undefined,
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
      }
    )
    if (!response.ok) throw Object.assign(Error('board ' + response.status), { status: response.status })
    const data = await response.json()
    if (
      (!payload || ['start', 'board', 'finish'].includes(payload.op)) &&
      (data.gameMode ?? 'casual') !== gameMode
    )
      throw Error('wrong board')
    if (
      payload?.op === 'start'
        ? !data.ticket
        : (!payload || ['board', 'finish'].includes(payload.op)) && !Array.isArray(data.top)
    )
      throw Error('bad response')
    return data
  } finally {
    clearTimeout(timer)
  }
}

const playerName = (v) => displayName(v)

function measure(mode, event, gameMode = app.mode) {
  if (!$('shareScore').checked) return
  fetch(boardURL, {
    method: 'POST',
    body: JSON.stringify({ op: 'metric', mode, event, gameMode }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => {})
}

export { alias, displayName, askBoard, measure, playerName }
