import { aiStrike } from '../ai/Shot.js'
import { cueIncoming, tell, hud, refreshCharge } from '../ui/HUD.js'
import { match, effects, app, demo, challenge } from './State.js'
import { stepForward, moveTo, advanceMovement } from '../gameplay/Movement.js'
import { ball } from '../scene/Player.js'
import { tr } from '../services/i18n.js'
import { styleHint } from '../ai/Strategy.js'
import { cancelPress, resolveHeld } from '../input/Swing.js'
import { $ } from '../ui/dom.js'
import { clearRival, pickRival, readyForChange, introduceOpponent } from '../ai/Progression.js'
import { sample } from '../gameplay/Difficulty.js'
import { reach } from '../config/gameplay.js'
import { shootBall, positionBall } from './Flight.js'
import { returnPlan } from '../gameplay/PowerShot.js'
import { note, impact } from '../services/Audio.js'
import { clamp } from './math.js'
import { nextDuration } from '../config/opponents.js'
import { beyondLine } from '../gameplay/LineJudge.js'
import { creditReturn, creditWinner } from './Rewards.js'
import { tilt } from '../input/Tilt.js'
import { moveMaster, distanceOff } from '../modes/MasterMode.js'
import { casualMode } from '../modes/CasualMode.js'
import { winnerPoints } from '../config/scoring.js'
import { updateChase } from '../social/FriendChase.js'
import { pose } from '../scene/Animation.js'

function feed(initial, changed = false) {
  cueIncoming()
  match.phase = 'feed'
  match.phaseStart = match.time
  match.flight = null
  effects.trail = []
  effects.bounce = null
  if (initial) {
    match.actors.forEach((a, i) =>
      Object.assign(a, {
        forward: 0,
        forwardPath: null,
        lift: 0,
        x: i ? 0.6 : 0,
        run: 0,
        step: 0,
        dir: 1,
        hand: 1,
        adjust: 0,
        swung: -5,
        path: null,
      })
    )
  } else {
    stepForward(0, 0.78)
    match.actors.forEach((a, i) => {
      if (i || match.mode !== 'master') moveTo(a, i ? 0.6 : 0, 0.78)
      a.hand = 1
      a.lift = 0
    })
  }
  ball.visible = false
  if (initial && !changed && match.rivalry) {
    const r = match.rivalry.current
    tell(r.surprise ? tr('earlyStar', r.name) : styleHint(r))
  } else tell(tr(initial ? 'feed' : 'restart'))
}
function resetGame() {
  cancelPress()
  match.mode = demo() ? 'casual' : app.mode
  match.gap = 0
  match.missAdvice = ''
  $('outCall').hidden = true
  clearRival()

  match.freeSwing = -5
  match.swings = 0
  match.time = 0
  app.lastFrame = 0
  match.phaseStart = 0
  match.score = match.hits = match.winners = match.perfects = 0
  match.missReason = ''
  match.breakdown = { basePoints: 0, comboBonus: 0, doubleBonus: 0, winnerBonus: 0 }
  $('award').hidden = $('winBonus').hidden = true
  if (!demo()) {
    match.rivalry = { seen: new Set(), current: null }
    pickRival()
  }
  feed(true)
}

function playerStrike() {
  const f = match.flight,
    choice = f.input,
    bot = match.actors[1],
    q = choice.quality
  const direction =
    choice.direction || (Math.abs(bot.x) > 0.14 ? -Math.sign(bot.x) : Math.random() < 0.5 ? -1 : 1)
  let width = [1.4, 2.74, 3.94][q] + (Math.random() - 0.5) * 0.42
  if (demo()) width = 1.35 + Math.random() * 2.35
  const plan = returnPlan(q, choice.band || 0)
  shootBall(false, f.x1, direction * width, plan.pre, plan.post, q, plan)
  match.flight.shot = choice
  if (match.mode === 'master') match.flight.carry = Math.sign(tilt.steer)
}

function callOut(f) {
  cancelPress()
  match.phase = 'out'
  match.phaseStart = match.time
  match.missReason = tr('outLong')
  match.missAdvice = f.shot.band === 4 ? 'outOver' : f.shot.late ? 'outLate' : 'outEarly'
  $('outCall').textContent = match.missReason
  $('outCall').hidden = false
  $('award').hidden = true
  sample(false, false)
  note(210)
  note(124, 0.13)
}

function advance(stamp) {
  if (match.phase === 'intro') {
    const elapsed = match.time - match.phaseStart
    $('arrivalBar').style.transform = 'scaleX(' + clamp(1 - elapsed / nextDuration) + ')'
    if (elapsed >= nextDuration) {
      $('arrival').hidden = true
      $('hud').classList.remove('changing')
      $('award').hidden = true
      feed(true, true)
      hud()
    }
    return
  }
  if (match.phase === 'feed') {
    let d = match.time - match.phaseStart
    if (d > 0.45) {
      ball.visible = true
      let t = d - 1.15
      ball.position.set(match.actors[1].x - reach, 1.01 - 2.5 * t - 4.905 * t * t, -12.4 - 1.8 * t)
    }
    if (d >= 1.15) aiStrike(true)
    return
  }
  let f = match.flight,
    t = match.time - f.started,
    remain = f.duration - t
  if (match.phase === 'out') {
    // Slow the rebound so the mark remains visible during the line call.
    positionBall(f, f.pre + (match.time - match.phaseStart) * 0.27)
    if (match.time - match.phaseStart >= 0.8) {
      ball.visible = false
      match.phase = 'done'
      $('outCall').hidden = true
    }
    return
  }
  positionBall(f, t)
  if (match.phase === 'miss') {
    if (match.time - match.phaseStart > 0.53) {
      ball.visible = false
      match.phase = 'done'
    }
    return
  }
  if (match.phase === 'winner') {
    if (match.time - match.phaseStart > 0.36) {
      if (readyForChange()) introduceOpponent()
      else feed(false)
    }
    return
  }
  // Give the swing cue priority before the next bounce, even on a fast return.
  if (match.phase === 'receive' && !demo() && t >= f.pre - 0.2 && !$('award').hidden)
    $('award').hidden = true
  if (t >= f.pre && !f.bounced) {
    f.bounced = true
    impact(true, f.sign < 0)
    effects.bounce = { at: match.time, ...f.landing }
    if (!demo() && f.sign === -1) {
      if (beyondLine(effects.bounce.z)) {
        positionBall(f, f.pre)
        callOut(f)
        return
      }
      creditReturn(f)
    }
    if (f.sign === 1 && !f.input) tell(tr('now'), true)
  }
  if (demo() && f.sign === 1 && !f.input && remain < 0.2) f.input = { at: t, direction: 0, quality: 1 }
  if (remain > 0) return
  if (f.sign === 1) {
    const held = resolveHeld(stamp + remain * 1000) || f.heldLate
    const master = match.mode === 'master',
      actor = match.actors[0]
    match.gap = master ? distanceOff(actor.x, f.lane) : 0
    if (f.input && (master ? !match.gap : casualMode.canReach(actor, f))) playerStrike()
    else {
      sample(false, false)
      match.phase = 'miss'
      match.phaseStart = match.time
      if (held) match.missAdvice = 'holdAdvice'
      match.missReason = tr(held ? 'notReleased' : f.practice ? 'missed' : 'late')
      if (match.gap) {
        match.missReason = tr('footMiss')
        match.missAdvice = actor.x < f.lane.target ? 'leanRight' : 'leanLeft'
      } else if (master && !held) match.missAdvice = 'tapAfter'
      tell(
        match.missAdvice ? tr(match.missAdvice, Math.max(0.1, match.gap).toFixed(1)) : match.missReason
      )
      note(164)
      note(106, 0.12)
    }
  } else if (f.beaten) {
    creditWinner()
    match.phase = 'winner'
    match.phaseStart = match.time
    hud()
    $('winBonus').textContent = tr('winner') + ' +' + winnerPoints
    $('winBonus').hidden = false
    tell(tr('win'))
    note(780)
    note(1040, 0.11)
  } else if (readyForChange()) introduceOpponent()
  else aiStrike()
}

function tick(dt) {
  if (challenge.race?.flashUntil && match.time >= challenge.race.flashUntil) {
    challenge.race.flashUntil = 0
    challenge.race.multi = 0
    updateChase()
  }
  match.time += dt
  if (match.mode === 'master') match.actors[0].run = 0
  advanceMovement()
  if (match.mode === 'master') moveMaster(match, dt, tilt.steer)

  const stamp = app.lastFrame || match.time * 1000
  advance(stamp)
  if (match.press) refreshCharge(stamp)
  pose()
}

export { resetGame, tick }
