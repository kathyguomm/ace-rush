import { $ } from '../ui/dom.js'
import { app, challenge, profile, match } from './State.js'
import { volume } from '../services/Audio.js'
import { resize } from '../scene/Camera.js'
import { resetGame } from './Rally.js'
import { refreshRecord, record } from '../services/Storage.js'
import { nick } from '../services/Profile.js'
import { loadSkill } from '../gameplay/Difficulty.js'
import { openMatch } from '../services/Upload.js'
import { resetSetup, hideSetup, modeControls } from '../ui/Master.js'
import { hud } from '../ui/HUD.js'

function toggleBase(home) {
  for (let item of ['landing', 'wash', 'brand', 'rank', 'lang']) $(item).hidden = !home
  for (let item of ['touch', 'hud', 'pause']) $(item).hidden = home
  $('hud').classList.toggle('master', !home && app.mode === 'master')
  $('modal').hidden = true
  app.view = ''
  volume()
  resize()
}

function goHome() {
  resetSetup()
  app.mode = challenge.preview?.gameMode === 'master' ? 'master' : 'casual'
  modeControls()
  challenge.race = null
  app.state = 'home'
  app.play = false
  resetGame()
  refreshRecord()
  toggleBase(true)
}
export function practice() {
  goHome()
  app.mode = 'master'
  app.state = 'practice'
  toggleBase(false)
  for (const id of ['touch', 'hud', 'pause']) $(id).hidden = true
  app.lastFrame = 0
}
function beginRound(local) {
  hideSetup()
  document.activeElement?.blur()
  profile.currentName = nick()
  loadSkill()
  match.before = record()
  app.state = 'match'
  app.play = true
  resetGame()
  openMatch(local)
  hud()
  toggleBase(false)
}

export { goHome, beginRound }
