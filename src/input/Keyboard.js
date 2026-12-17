import { app, challenge, match } from '../core/State.js'
import { $ } from '../ui/dom.js'
import { closeDialog, pauseGame } from '../ui/Dialogs.js'
import { startRound } from '../social/Challenges.js'
import { startPress, releasePress, shoot } from './Swing.js'
import { sharePanel } from '../social/Share.js'
import { leaveTour } from '../scene/Tour.js'
export function bindKeyboard() {
  addEventListener('keyup', (e) => {
    if (e.code === 'Space') releasePress('space', e.timeStamp)
  })
  addEventListener('keydown', (e) => {
    if ($('faceDialog').open || sharePanel.open || challenge.starting) return
    if (app.state === 'practice' || app.view === 'calibration') return
    if (e.isComposing || e.target === $('lang') || e.target === $('shareScore')) return
    if (app.state === 'tour') {
      if (e.key === 'Escape') leaveTour()
      return
    }
    if (e.target.tagName === 'BUTTON' && e.code === 'Space' && !app.play) return
    if (e.target === $('name')) {
      if (e.key === 'Enter') {
        e.preventDefault()
        startRound()
      }
      return
    }
    if (e.key === 'Escape') {
      app.view ? closeDialog() : pauseGame()
      return
    }
    if (app.play && !app.view && !e.repeat && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      if (!match.press) shoot(e.key === 'ArrowLeft' ? -1 : 1)
      return
    }
    if (e.code !== 'Space' && e.key !== 'Enter') return
    if (e.target.tagName === 'BUTTON' && e.key === 'Enter') return
    e.preventDefault()
    if (e.repeat) return
    if (app.view) {
      $('primary').click()
      return
    }
    if (app.state === 'home') startRound()
    else if (e.code === 'Space') startPress('space', 0, e.timeStamp)
    else if (!match.press) shoot()
  })
}
