import { $ } from '../ui/dom.js'
import { app, challenge, profile, match } from './State.js'
import { volume } from '../services/Audio.js'
import { resize } from '../scene/Camera.js'
import { resetGame } from './Rally.js'
import { refreshRecord, record } from '../services/Storage.js'
import { nick } from '../services/Profile.js'
import { loadSkill } from '../gameplay/Difficulty.js'
import { openMatch } from '../services/Upload.js'
import { hud } from '../ui/HUD.js'

function toggleBase(home) {
  for (let item of ['landing', 'wash', 'brand', 'rank', 'lang']) $(item).hidden = !home
  for (let item of ['touch', 'hud', 'pause']) $(item).hidden = home
  $('modal').hidden = true
  app.view = ''
  volume()
  resize()
}

function goHome() {
  challenge.race = null
  app.state = 'home'
  app.play = false
  resetGame()
  refreshRecord()
  toggleBase(true)
}
function beginRound(local) {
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
