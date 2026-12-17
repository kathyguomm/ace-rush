import { logStage } from '../ai/Progression.js'
import { app, profile, match, challenge } from './State.js'
import { volume } from '../services/Audio.js'
import { saveData } from '../services/Storage.js'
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
  if (match.hits) {
    profile.scores.push({
      name: profile.currentName,
      score: match.score,
      hits: match.hits,
      id: profile.latest,
    })
    profile.scores.sort((a, b) => b.score - a.score || b.hits - a.hits)
    profile.scores = profile.scores.slice(0, 10)
    profile.bests['@' + profile.currentName] = Math.max(match.score, match.before)
  }
  saveData()
  finishRace()
  result()
}

function finishRace() {
  challenge.lastFinish = { at: Date.now(), mode: challenge.race.mode }
  measure(challenge.race.mode, 'end')
  if (challenge.race.won) measure(challenge.race.mode, 'win')
  const upload = challenge.matchUpload
  if (upload)
    sendMatch(upload).then(() => {
      if (challenge.matchUpload !== upload || app.state !== 'end') return
      if (app.view === 'end') renderFinish()
      if (app.view === 'rank' && !challenge.deviceView) loadBoard()
    })
}

export { finish }
