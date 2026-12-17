import { $, tapLayout } from './dom.js'
import { tr, languages, language } from '../services/i18n.js'
import { app } from '../core/State.js'
import { rules } from './Dialogs.js'
import { alias } from '../services/API.js'
import { drawMyPortrait } from './Avatars.js'
import { soundIcon } from '../services/Audio.js'
import { refreshRecord } from '../services/Storage.js'
import { tourLabels } from '../scene/Tour.js'
import { renderInvite } from '../social/Challenges.js'

function showControlsHint() {
  $('intro').textContent = tr(tapLayout.matches ? 'tapIntro' : 'intro')
}
tapLayout.onchange = () => {
  showControlsHint()
  if (app.view === 'rules') rules()
}
function translate() {
  document.documentElement.lang = languages[language.locale]
  document.title = 'ACE RUSH · ' + tr('ai')
  $('lang').value = languages[language.locale]
  $('lang').setAttribute('aria-label', tr('language'))
  document.querySelectorAll('[data-copy]').forEach((e) => (e.textContent = tr(e.dataset.copy)))
  showControlsHint()
  $('name').placeholder = alias
  $('pause').setAttribute('aria-label', tr('pause'))
  $('exit').setAttribute('aria-label', tr('close'))
  drawMyPortrait()
  soundIcon()
  refreshRecord()
  tourLabels()
  renderInvite()
}
$('lang').onchange = () => {
  language.locale = languages.indexOf($('lang').value)
  try {
    localStorage.setItem('ace-language', languages[language.locale])
  } catch {}
  try {
    const url = new URL(location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', ['zh', 'en', 'ja'][language.locale])
      history.replaceState(history.state, '', url)
    }
  } catch {}
  translate()
  $('lang').blur()
}

export { translate }
