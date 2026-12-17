import { resize } from '../scene/Camera.js'
import { app } from '../core/State.js'
import { pauseGame, rules } from '../ui/Dialogs.js'
import { canvas } from '../scene/Renderer.js'
import { $ } from '../ui/dom.js'
import { rankings } from '../ui/Leaderboard.js'
import { startRound } from '../social/Challenges.js'
import { goHome } from '../core/Game.js'
import { bindPointer } from './Pointer.js'
import { bindKeyboard } from './Keyboard.js'
export function bindControls() {
  bindPointer()
  bindKeyboard()
  let queuedResize
  addEventListener('resize', () => {
    cancelAnimationFrame(queuedResize)
    queuedResize = requestAnimationFrame(resize)
  })
  addEventListener('orientationchange', () => {
    if (app.play) pauseGame()
  })
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => {
    if (app.play) pauseGame()
  })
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
    if (document.hidden) pauseGame()
  })
  window.addEventListener('blur', pauseGame)
}
