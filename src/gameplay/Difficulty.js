import { gameId, nick } from '../services/Profile.js'
import { app, profile, demo, match } from '../core/State.js'
import { tr } from '../services/i18n.js'
import { clamp } from '../core/math.js'

let logName
function loadSkill() {
  logName = gameId + (app.mode === 'master' ? '-coach-m-' : '-coach-a-') + nick()
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(logName))
  } catch {}
  profile.skill =
    saved && Array.isArray(saved.history) && Number.isFinite(saved.scale) && Number.isFinite(saved.core)
      ? saved
      : { history: [], scale: 1, core: 1 }
}

function report() {
  const n = profile.skill.history.length
  if (!n) return ''
  const rate = (q) => Math.round((100 * profile.skill.history.filter((v) => v >= q).length) / n) + '%'
  return tr('stats', n, rate(1), rate(2))
}
function sample(ok, perfect) {
  profile.skill.history.push(ok ? (perfect ? 2 : 1) : 0)
  if (profile.skill.history.length > 30) profile.skill.history.shift()
  // A successful shot narrows the following window, a miss widens it.
  // Equal expected log steps at 90% returns and 20% perfect shots.

  profile.skill.scale = Math.max(
    0.58,
    Math.min(1.62, profile.skill.scale * Math.exp(ok ? -0.019 : 0.171))
  )
  profile.skill.core = Math.max(
    0.39,
    Math.min(1.65, profile.skill.core * Math.exp(ok && perfect ? -0.072 : 0.018))
  )
  try {
    localStorage.setItem(logName, JSON.stringify(profile.skill))
  } catch {
    profile.persist = false
  }
}

const difficulty = () => (demo() ? 0.42 : clamp(match.hits / 22))

export { loadSkill, report, difficulty, sample }
