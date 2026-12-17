import { logStage } from '../ai/Progression.js'
import { app, profile, match, challenge } from './State.js'
import { volume } from '../services/Audio.js'
import { saveData, scoresFor } from '../services/Storage.js'
import { result, renderFinish } from '../ui/Result.js'
import { measure } from '../services/API.js'
import { sendMatch } from '../services/Upload.js'
import { loadBoard } from '../ui/Leaderboard.js'

function finish() {
  logStage('miss')
  app.play = false
  app.state = 'end'
  volume()
  profile.latest = Date.now().toString(36) + Math.random().toString(36).slice(2)
  const store = scoresFor(match.mode)
  if (match.hits) {
    store.scores.push({
      name: profile.currentName,
      score: match.score,
      hits: match.hits,
      id: profile.latest,
    })
    store.scores.sort((a, b) => b.score - a.score || b.hits - a.hits)
    store.scores = store.scores.slice(0, 10)
    store.bests['@' + profile.currentName] = Math.max(match.score, match.before)
  }
  saveData(match.mode)
  finishRace()
  result()
}

function finishRace() {
  challenge.lastFinish = { at: Date.now(), gameMode: match.mode, mode: challenge.race.mode }
  measure(challenge.race.mode, 'end')
  if (match.mode === 'master' && match.hits < 10) measure(challenge.race.mode, 'earlyMiss', match.mode)
  if (match.gap)
    measure(challenge.race.mode, match.hits < 10 ? 'earlyPosition' : 'missPosition', match.mode)
  if (challenge.race.won) measure(challenge.race.mode, 'win')
  const upload = challenge.matchUpload
  if (upload)
    sendMatch(upload).then(() => {
      if (challenge.matchUpload !== upload || app.state !== 'end') return
      if (app.view === 'end' || app.view === 'details') renderFinish()
      if (app.view === 'rank' && !challenge.deviceView) loadBoard()
    })
}

export { finish }
