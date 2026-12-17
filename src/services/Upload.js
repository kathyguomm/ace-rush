import { displayName, askBoard, measure } from './API.js'
import { profile, challenge, match } from '../core/State.js'
import { $, fmt } from '../ui/dom.js'
import { tr } from './i18n.js'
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
          message: '',
        }
      : null
}
async function sendMatch(match) {
  match.message = tr('syncing')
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
    match.me = data.me
    match.message = data.me ? tr('sharedRank', data.me.rank, fmt(data.me.score)) : tr('needBest')
  } catch {
    match.message = tr('notSent')
  }
  if (match.shots.length) measure(match.mode, match.me ? 'sync' : 'fail', match.gameMode)
}

export { openMatch, sendMatch }
