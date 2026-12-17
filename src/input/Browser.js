import { keepLandscape, syncLandscape } from './Orientation.js'
import { resize } from '../scene/Camera.js'
import { app } from '../core/State.js'
import { pauseGame, rules, resumeMaster } from '../ui/Dialogs.js'
import { canvas } from '../scene/Renderer.js'
import { $ } from '../ui/dom.js'
import { rankings } from '../ui/Leaderboard.js'
import { bindMaster, interruptSetup } from '../ui/Master.js'
import { startRound, leaveRace } from '../social/Challenges.js'
import { goHome, practice } from '../core/Game.js'
import { bindPointer } from './Pointer.js'
import { bindKeyboard } from './Keyboard.js'
export function bindControls() {
  bindMaster({
    practice,
    home: goHome,
    start: startRound,
    pause: pauseGame,
    resume: resumeMaster,
    casual: leaveRace,
  })
  const interrupt = () => {
    interruptSetup()
    pauseGame()
  }
  bindPointer()
  bindKeyboard()
  let queuedResize
  const redraw = () => {
    cancelAnimationFrame(queuedResize)
    queuedResize = requestAnimationFrame(() => {
      syncLandscape()
      resize()
    })
  }
  const rotate = () => {
    if (!keepLandscape()) interrupt()
    redraw()
  }
  addEventListener('resize', redraw)
  addEventListener('orientationchange', rotate)
  screen.orientation?.addEventListener?.('change', rotate)
  matchMedia('(orientation:portrait)').addEventListener?.('change', rotate)
  addEventListener('pagehide', interrupt)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    if (app.play) pauseGame()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    resize()
    app.rebuild = app.redraw = true
  })

  $('rules').onclick = rules
  $('rank').onclick = rankings
  $('start').onclick = startRound
  $('home').onclick = goHome
  $('pause').onclick = pauseGame
  $('modal').onclick = (e) => {
    if (e.target === $('modal') && app.view === 'end') startRound()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt()
  })
  window.addEventListener('blur', () => {
    if (app.play || app.view === 'calibration') interrupt()
  })
}
