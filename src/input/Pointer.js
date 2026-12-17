import { $, tapLayout, W } from '../ui/dom.js'
import { startPress, releasePress, cancelPress } from './Swing.js'
export function bindPointer() {
  const pad = $('touch')
  pad.oncontextmenu = (e) => e.preventDefault()
  pad.onpointerdown = (e) => {
    if (e.button !== 0 || e.isPrimary === false) return
    e.preventDefault()
    const aim = tapLayout.matches || e.pointerType !== 'mouse' ? 0 : e.clientX < W() / 2 ? -1 : 1
    if (startPress(e.pointerId, aim, e.timeStamp)) pad.setPointerCapture(e.pointerId)
  }
  pad.onpointerup = (e) => releasePress(e.pointerId, e.timeStamp)
  pad.onpointercancel = pad.onlostpointercapture = (e) => cancelPress(e.pointerId)
}
