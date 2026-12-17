import { $, fmt, golden, lemon } from './dom.js'
import {
  powerStops,
  chargeMs,
  powerBand,
  tapMs,
  requiredQuality,
  powerColors,
  powerLabels,
} from '../config/gameplay.js'
import { tr } from '../services/i18n.js'
import { updateChase } from '../social/FriendChase.js'
import { multiplier, doubleShot, doubleEvery } from '../config/scoring.js'
import { match, demo, profile } from '../core/State.js'
import { elapsedMs } from '../core/math.js'
import { swingQuality } from '../gameplay/PowerShot.js'

function setGaugeStops() {
  const dots = Array.from({ length: doubleEvery }, () => document.createElement('i'))
  $('dots').replaceChildren(...dots)
  for (const [i, name] of ['drive', 'sweet', 'limit'].entries())
    $('charge').style.setProperty('--' + name, powerStops[i] * 100 + '%')
}
function powerRule(key) {
  const [, green, yellow] = powerStops.map((x) => Math.round(x * 100))
  if (key === 'safeGuide') return tr(key, green, yellow - 1)
  if (key === 'riskGuide') return tr(key, yellow)
  return tr(key, chargeMs / 1000)
}
let message = ''
function tell(text, lit = false) {
  if (message === text) return
  message = text
  $('tip').textContent = text
  $('tip').classList.toggle('ready', lit)
}

function showAward(choice, base, mult, gold, value) {
  const q = choice.quality
  const grade = ['normal', 'good', 'perfect'][q]
  $('award').className = grade
  $('grade').textContent = tr(choice.band === 4 ? 'rescued' : grade)
  $('gain').textContent = '+' + fmt(value)
  $('swingOffset').textContent = q === 2 ? '' : tr(choice.late ? 'swungLate' : 'swungEarly')
  $('baseTerm').textContent = tr('baseTerm', base)
  $('comboTerm').textContent = tr('comboTerm', mult)
  $('doubleTerm').textContent = gold ? tr('doubleTerm') : ''
  $('formula').hidden = mult === 1 && !gold
  $('winBonus').hidden = true
  $('award').hidden = false
}
function hud() {
  updateChase()
  const mult = multiplier(match.hits),
    gold = doubleShot(match.hits + 1)
  $('total').textContent = fmt(match.score)
  $('best').textContent = fmt(Math.max(match.before, match.score))
  $('multi').textContent = '×' + mult
  $('streak').textContent = tr('streak', match.hits)
  $('multi').classList.toggle('raised', match.hits > 0 && mult > multiplier(match.hits - 1))
  paintRival()
  $('next').classList.toggle('double', gold)
  $('gold').textContent = gold
    ? '🔥 ' + tr('nextDouble') + ' ×2'
    : tr('toBoost', doubleEvery - 1 - (match.hits % doubleEvery))
  Array.from($('dots').children).forEach((e, i) =>
    e.classList.toggle('on', i < match.hits % doubleEvery)
  )
}

function cueIncoming() {
  if (demo()) return
  const gold = doubleShot(match.hits + 1)
  $('shotNo').textContent = tr('count', match.hits + 1)
  $('shotNo').style.color = gold ? golden : lemon
  if (gold) $('gold').textContent = '🔥 ' + tr('boost') + ' ×2'
}

function refreshCharge(stamp) {
  const ms = elapsedMs(stamp, match.press.stamp),
    band = powerBand(ms)
  match.press.ms = ms
  if (ms < tapMs) return
  const bounced = match.phase === 'receive' && match.flight.bounced
  const ready =
    bounced &&
    swingQuality(
      (match.time - match.flight.started - match.flight.pre) / match.flight.post,
      profile.skill.core
    ) >= requiredQuality[band]
  const gauge = $('charge')
  gauge.hidden = false
  gauge.classList.toggle('ready', ready)
  gauge.classList.toggle('over', band === 4)
  gauge.style.setProperty('--band', powerColors[band])
  gauge.style.setProperty('--level', Math.min(100, (ms * 100) / chargeMs) + '%')
  $('chargeLabel').textContent = tr(powerLabels[band])
  $('chargePercent').textContent = band === 4 ? '100%+' : Math.floor((ms * 100) / chargeMs) + '%'
  $('chargeCue').textContent = tr(ready ? 'releaseCue' : bounced ? 'aimCue' : 'holdCue')
}

function paintRival() {
  const r = match.rivalry.current
  const progress = match.hits - r.base
  $('rivalCount').textContent = progress + '/10'
  $('rivalTrack').style.setProperty('--progress', progress * 10 + '%')
}

export { powerRule, paintRival, hud, cueIncoming, tell, refreshCharge, setGaugeStops, showAward }
