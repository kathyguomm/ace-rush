import { bindControls } from './input/Browser.js'
import { language, languages } from './services/i18n.js'
import { setGaugeStops } from './ui/HUD.js'
import { translate } from './ui/Language.js'
import { goHome } from './core/Game.js'
import { loadInvite } from './social/Challenges.js'
import { frame } from './core/Loop.js'

language.locale = Math.max(0, languages.indexOf(document.documentElement.lang))
bindControls()
setGaugeStops()
translate()
goHome()
loadInvite()
requestAnimationFrame(frame)
