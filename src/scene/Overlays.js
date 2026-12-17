import { footwork } from './Footwork.js'
import { pen } from '../ui/Canvas.js'
import { tau, pi, clamp } from '../core/math.js'
import { project } from './Camera.js'
import { match, effects, demo, app, profile } from '../core/State.js'
import { W, H, golden, lemon } from '../ui/dom.js'
import {
  powerColors,
  powerBand,
  chargeMs,
  powerStops,
  court,
  tapMs,
  perfectWindow,
  timing,
} from '../config/gameplay.js'
import { doubleShot } from '../config/scoring.js'
import { ball } from './Player.js'

function circle(x, y, r, fill, stroke, width = 2) {
  pen.beginPath()
  pen.arc(x, y, r, 0, tau)
  if (fill) {
    pen.fillStyle = fill
    pen.fill()
  }
  if (stroke) {
    pen.lineWidth = width
    pen.strokeStyle = stroke
    pen.stroke()
  }
}

function drawChargeArc(ms) {
  const [x, y] = project(match.actors[0].x, 0.03, 12.92 - match.actors[0].forward)
  const r = Math.min(W() * 0.067, H() * 0.077) + (H() < 440 ? 8 : 11)
  const angle = (u) => pi * (0.04 + 0.92 * u)
  pen.save()
  pen.translate(x, y)
  pen.scale(1, H() < 440 ? 0.45 : 0.52)
  pen.lineCap = 'round'
  pen.lineWidth = 11
  pen.strokeStyle = '#051832cc'
  pen.beginPath()
  pen.arc(0, 0, r, angle(0), angle(1))
  pen.stroke()
  pen.lineWidth = 7
  pen.strokeStyle = powerColors[powerBand(ms)]
  pen.beginPath()
  pen.arc(0, 0, r, angle(0), angle(clamp(ms / chargeMs)))
  pen.stroke()
  pen.lineWidth = 2
  pen.strokeStyle = '#031328'
  for (const u of powerStops) {
    const a = angle(u),
      dx = Math.cos(a),
      dy = Math.sin(a)
    pen.beginPath()
    pen.moveTo(dx * (r - 5), dy * (r - 5))
    pen.lineTo(dx * (r + 5), dy * (r + 5))
    pen.stroke()
  }
  pen.restore()
}
function drawLineCall() {
  const [x, y] = project(effects.bounce.x, 0.02, effects.bounce.z)
  const [u, v] = project(-5.485, 0.02, -court.baseline),
    [w, h] = project(5.485, 0.02, -court.baseline)
  pen.save()
  pen.lineWidth = 3
  pen.strokeStyle = '#ff5047'
  pen.shadowColor = '#591125'
  pen.shadowBlur = 5
  pen.beginPath()
  pen.moveTo(u, v)
  pen.lineTo(w, h)
  pen.stroke()
  const size = Math.min(16, Math.max(5, W() * 0.013), Math.max(5, (v - y) * 1.25))
  pen.translate(x, y)
  pen.scale(1, 0.56)
  circle(0, 0, size, '#ff312c88', '#fff', 2)
  circle(0, 0, size + 3, '#0000', '#ff584f', 2)
  circle(0, 0, 3, '#fff')
  pen.restore()
}
function overlays() {
  pen.clearRect(0, 0, W(), H())
  const gold = match.flight?.gold || (!demo() && match.phase === 'feed' && doubleShot(match.hits + 1))
  if (ball.visible) {
    const [x, y] = project(...ball.position.toArray())
    if (match.phase !== 'feed' && !app.view) {
      effects.trail.push({ x, y, t: match.time })
      effects.trail = effects.trail.filter((v) => match.time - v.t < (gold ? 0.17 : 0.082))
      pen.save()
      pen.lineCap = 'round'
      for (let k = 1; k < effects.trail.length; k++) {
        const a = effects.trail[k - 1],
          b = effects.trail[k]
        const fade = k / effects.trail.length
        pen.strokeStyle = gold
          ? 'rgba(255,174,22,' + fade * 0.9 + ')'
          : 'rgba(241,255,121,' + fade * 0.45 + ')'
        pen.lineWidth = 1 + fade * (gold ? 7 : 4)
        pen.beginPath()
        pen.moveTo(a.x, a.y)
        pen.lineTo(b.x, b.y)
        pen.stroke()
      }
      pen.restore()
    }
    const r = Math.max(
      3.3,
      Math.abs(project(ball.position.x + 0.077, ball.position.y, ball.position.z)[0] - x)
    )
    pen.save()
    pen.shadowBlur = gold ? 14 : 7
    pen.shadowColor = gold ? '#ffac00' : '#faff61'
    if (gold) circle(x, y, r + 3, null, '#ffcf58', 1.5)
    circle(x, y, r, gold ? '#ffb317' : '#edff45', gold ? '#fff3ab' : '#738533', 0.85)
    circle(x - r * 0.26, y - r * 0.33, r * 0.34, '#ffffbb')
    pen.restore()
  }
  if (match.phase === 'out') {
    drawLineCall()
    return
  }
  if (effects.bounce && match.time - effects.bounce.at < 0.28) {
    let u = (match.time - effects.bounce.at) / 0.28,
      [x, y] = project(effects.bounce.x, 0.06, effects.bounce.z)
    pen.save()
    pen.globalAlpha = 1 - u
    pen.translate(x, y)
    pen.scale(1, 0.41)
    circle(0, 0, 8 + 22 * u, null, gold ? golden : 'white', 2.6)
    pen.restore()
  }
  if (demo()) return
  if (match.mode === 'master' && match.phase === 'receive') footwork()
  if (match.press && match.press.ms >= tapMs) drawChargeArc(match.press.ms)
  if (match.phase === 'receive' && match.flight.bounced && (!match.flight.input || match.press)) {
    let [x, y] = project(match.actors[0].x, 0.03, 12.92 - match.actors[0].forward),
      u = clamp((match.time - match.flight.started - match.flight.pre) / match.flight.post)
    pen.save()
    pen.translate(x, y)
    pen.scale(1, 0.38)
    pen.lineWidth = 3
    pen.strokeStyle = lemon
    let rr = Math.min(W() * 0.067, H() * 0.077)
    pen.beginPath()
    pen.arc(0, 0, rr, -pi / 2, -pi / 2 + (1 - u) * tau)
    pen.stroke()
    let zone = perfectWindow(profile.skill.core)
    pen.strokeStyle = '#ffbf31'
    pen.lineWidth = 6
    pen.beginPath()
    pen.arc(
      0,
      0,
      rr,
      -pi / 2 + (1 - timing.ideal - zone) * tau,
      -pi / 2 + (1 - timing.ideal + zone) * tau
    )
    pen.stroke()
    pen.restore()
  }
}

export { overlays }
