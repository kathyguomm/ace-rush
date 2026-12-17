import { match, profile, effects, demo } from '../core/State.js'
import { gameId } from '../services/Profile.js'
import { $ } from '../ui/dom.js'
import { setUniform, ball } from '../scene/Player.js'
import { chooseOpponent, styleHint } from './Strategy.js'
import { showOpponentPortrait } from '../ui/Avatars.js'
import { cancelPress } from '../input/Swing.js'
import { moveTo, stepForward } from '../gameplay/Movement.js'
import { paintRival } from '../ui/HUD.js'
import { displayName } from '../services/API.js'
import { tr } from '../services/i18n.js'
import { note } from '../services/Audio.js'

// Local to this nickname. Store aggregate attempts and a bounded challenge log,
// without sending opponent data to the shared score service.
function logStage(outcome) {
  const r = match.rivalry?.current
  if (!r || r.closed) return
  r.closed = true
  const returns = match.hits - r.base,
    passed = outcome === 'pass'
  try {
    const key = gameId + (match.mode === 'master' ? '-master' : '') + '-next-v1-' + profile.currentName
    const data = JSON.parse(localStorage.getItem(key) || 'null') || {
      stages: {},
      players: {},
      recent: [],
    }
    const row = (data.stages[r.stage] ??= {
      attempts: 0,
      passed: 0,
      missed: 0,
      abandoned: 0,
      first3Attempts: [0, 0, 0],
      first3Misses: [0, 0, 0],
    })
    const player = (data.players[r.id] ??= { best: 0, passed: 0, played: 0 })
    player.played++
    player.best = Math.max(player.best, returns)
    if (passed) player.passed++
    row.attempts++
    if (passed) row.passed++
    else if (outcome === 'miss') row.missed++
    else row.abandoned++
    if (r.stage > 0)
      for (let i = 0; i < 3; i++) {
        const miss = i === returns && outcome === 'miss'
        if (i < returns || miss) row.first3Attempts[i]++
        if (miss) row.first3Misses[i]++
      }
    const resolved = row.passed + row.missed
    row.passRate = resolved ? row.passed / resolved : null
    row.missRates = row.first3Attempts.map((v, i) => (v ? row.first3Misses[i] / v : null))
    data.recent.push({
      at: Date.now(),
      stage: r.stage,
      opponent: r.id,
      returns,
      outcome,
      early: r.surprise,
    })
    data.recent = data.recent.slice(-120)
    localStorage.setItem(key, JSON.stringify(data))
  } catch {}
}
function clearRival() {
  if (match.rivalry && match.phase !== 'intro')
    logStage(match.hits === match.rivalry.current.base + 10 ? 'pass' : 'quit')
  match.rivalry = null
  $('arrival').hidden = true
  $('hud').classList.remove('changing')
  setUniform(null)
}
function pickRival() {
  const stage = match.hits / 10
  const r = chooseOpponent(stage, match.rivalry.seen, match.rivalry.current?.id)
  match.rivalry.current = r
  setUniform(r)
  showOpponentPortrait(r)
  $('hud').style.setProperty('--kit', r.color)
  $('rivalName').textContent = r.name
  $('rivalName').title = styleHint(r)
}
function introduceOpponent() {
  cancelPress()
  logStage('pass')
  match.phase = 'intro'
  match.phaseStart = match.time
  match.flight = null
  effects.bounce = null
  effects.trail = []
  ball.visible = false
  match.freeSwing = -5
  for (const [i, a] of match.actors.entries()) {
    moveTo(a, i ? 0.6 : 0, 0.83)
    a.swung = -5
    a.lift = 0
    a.hand = 1
  }
  stepForward(0, 0.82)
  pickRival()
  paintRival()
  $('arrivalPlayerName').textContent = displayName(profile.currentName)
  $('arrivalTitle').textContent = tr('nextUp')
  $('arrivalName').textContent = match.rivalry.current.name
  $('arrivalHint').textContent = styleHint(match.rivalry.current)
  $('arrivalRound').textContent = tr('rivalStage', match.hits / 10 + 1)
  $('arrivalBar').style.transform = 'scaleX(1)'
  $('hud').classList.add('changing')
  $('arrival').hidden = false
  note(660)
  note(880, 0.09)
}

function readyForChange() {
  return !demo() && match.hits === match.rivalry.current.base + 10
}

export { clearRival, pickRival, readyForChange, introduceOpponent, logStage }
