import { displayName, askBoard, measure } from './API.js'
import { profile, challenge, match } from '../core/State.js'
import { $ } from '../ui/dom.js'
import { gameId } from './Profile.js'

function openMatch(local) {
  const gameMode = match.mode
  const name = displayName(profile.currentName)
  challenge.matchUpload =
    !local && $('shareScore').checked
      ? {
          name,
          gameMode,
          mode: challenge.race.mode,
          shots: [],
          ticket: askBoard({ op: 'start', name, gameMode })
            .then((r) => r.ticket)
            .catch(() => null),
          status: 'syncing',
        }
      : null
}
async function sendMatch(match) {
  try {
    let data
    if (match.shots.length) {
      const ticket = await match.ticket
      if (!ticket) throw Error('offline')
      data = await askBoard({
        op: 'finish',
        gameMode: match.gameMode,
        name: match.name,
        ticket,
        shots: match.shots.join(''),
      })
      if (!data.me) throw Error('no rank')
      profile.knownProfile = match.name
      try {
        localStorage.setItem(gameId + '-lastShared', match.name)
      } catch {}
    } else data = await askBoard({ op: 'board', gameMode: match.gameMode, name: match.name })
    if (data.me && (!Number.isSafeInteger(data.me.rank) || data.me.rank < 1)) throw Error('bad rank')
    match.me = data.me
    match.status = data.me ? 'ranked' : 'unranked'
  } catch {
    match.status = 'notSent'
  }
  if (match.shots.length) measure(match.mode, match.me ? 'sync' : 'fail', match.gameMode)
}

export { openMatch, sendMatch }
