import { pen } from '../ui/Canvas.js'
import { project } from './Camera.js'
import { match } from '../core/State.js'
import { distanceOff, tolerance } from '../modes/MasterMode.js'
import { W, H } from '../ui/dom.js'
import { tr } from '../services/i18n.js'

// A court-aligned strip below the swing clock; its endpoints are the actual contact limits.
export function footwork() {
  const actor = match.actors[0],
    lane = match.flight.lane
  const z = 12.92 - actor.forward
  const [x, y] = project(actor.x, 0.03, z)
  const left = project(lane.goal - tolerance, 0.03, z)[0]
  const right = project(lane.goal + tolerance, 0.03, z)[0]
  const center = (left + right) / 2
  const ready = !distanceOff(actor.x, lane),
    towardsRight = actor.x < lane.goal
  const color = ready ? '#69ffb0' : '#ffda51'
  const line = Math.min(H() - 35, y + Math.min(W() * 0.067, H() * 0.077) * 0.55 + 19)
  pen.save()
  pen.lineCap = 'round'
  function segment(a, b, stroke, width) {
    pen.beginPath()
    pen.moveTo(a, line)
    pen.lineTo(b, line)
    pen.strokeStyle = stroke
    pen.lineWidth = width
    pen.stroke()
  }
  segment(left, right, '#031733', 13)
  segment(left, right, color, 7)
  if (!ready) {
    pen.setLineDash([3, 5])
    segment(x, towardsRight ? left : right, '#ffffffdb', 2)
    pen.setLineDash([])
  }
  pen.beginPath()
  pen.arc(x, line, 5, 0, Math.PI * 2)
  pen.fillStyle = '#fff'
  pen.fill()
  pen.lineWidth = 2
  pen.strokeStyle = '#031733'
  pen.stroke()
  const icon = ready ? '✓' : towardsRight ? '→' : '←'
  const label =
    match.hits < 3 ? icon + ' ' + tr(ready ? 'inReach' : towardsRight ? 'moveRight' : 'moveLeft') : icon
  pen.font = 'bold 15px system-ui,sans-serif'
  const half = Math.ceil(pen.measureText(label).width / 2) + 9
  const cx = Math.max(half + 4, Math.min(W() - half - 4, center))
  pen.beginPath()
  pen.moveTo(cx - half + 9, line + 21)
  pen.lineTo(cx + half - 9, line + 21)
  pen.lineWidth = 22
  pen.strokeStyle = '#031733ed'
  pen.stroke()
  pen.fillStyle = color
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillText(label, cx, line + 21)
  pen.restore()
}
