import { rivalPortraits, playerPortraits } from '../config/opponents.js'
import { profile } from '../core/State.js'
import { $ } from './dom.js'
import { gameId } from '../services/Profile.js'
import { tr } from '../services/i18n.js'

function portrait(node, index) {
  const sheet = index < 30 ? 0 : index < 39 ? 1 : 2
  const tile = sheet === 0 ? index : (index - 30) % 9
  const columns = sheet === 0 ? 6 : 3
  const row = Math.floor(tile / columns),
    col = tile % columns
  // Use the actual centre of each source row, leaving a narrow bleed for round masks.
  const size = sheet === 0 ? 204 : 410
  const cx = sheet === 0 ? col * 229 + 114.5 : col * 418 + 209
  const cy = sheet === 0 ? [121, 361, 597, 824, 1039][row] : row * 418 + 209
  const w = sheet === 0 ? 1374 : 1254,
    h = sheet === 0 ? 1145 : 1254
  node.style.backgroundImage = 'var(--atlas' + sheet + ')'
  node.style.backgroundSize = (w / size) * 100 + '% ' + (h / size) * 100 + '%'
  node.style.backgroundPosition =
    ((cx - size / 2) / (w - size)) * 100 + '% ' + ((cy - size / 2) / (h - size)) * 100 + '%'
}
// Only the four club rivals share the player's original portrait sheet.
function rivalFaceIndex(id) {
  const primary = rivalPortraits[id]
  return primary === profile.myPortrait ? { ning: 1, yuan: 4, misaki: 14, kai: 22 }[id] : primary
}
function showOpponentPortrait(r) {
  for (const id of ['rivalFace', 'arrivalRival', 'finalRival']) portrait($(id), rivalFaceIndex(r.id))
  $('finalPair').style.setProperty('--kit', r.color)
}

const faceKey = gameId + '-avatar'
try {
  const stored = Number(localStorage.getItem(faceKey))
  if (playerPortraits.includes(stored)) profile.myPortrait = stored
} catch {}
// Keep the selected player in the middle. Swap places if a teammate is tapped.
const lineup = [17, 18, 0, 3, 4]
function selectPortrait(index) {
  profile.myPortrait = index
  try {
    localStorage.setItem(faceKey, String(index))
  } catch {}
  drawMyPortrait()
}
function showGallery() {
  $('faceDialog').showModal()
  const chosen = $('faces').children[profile.myPortrait]
  chosen.focus({ preventScroll: true })
  chosen.scrollIntoView({ block: 'nearest' })
}
function drawMyPortrait() {
  for (const id of ['homeFace', 'playerFace', 'arrivalPlayer', 'finalPlayer'])
    portrait($(id), profile.myPortrait)
  $('editFace').title = tr('pickFace')
  $('editFace').setAttribute('aria-label', tr('pickFace'))
  $('squad').setAttribute('aria-label', tr('pickFace'))
  $('faceExit').setAttribute('aria-label', tr('close'))
  $('faceCount').textContent =
    String(profile.myPortrait + 1).padStart(2, '0') + ' / ' + playerPortraits.length
  const slot = lineup.indexOf(profile.myPortrait)
  if (slot >= 0) lineup[slot] = lineup[2]
  lineup[2] = profile.myPortrait
  for (const [i, button] of Array.from($('five').children).entries()) {
    const index = lineup[i],
      image = button.firstElementChild
    const label = i === 2 ? tr('openRoster', playerPortraits.length) : tr('playerOption', index + 1)
    button.setAttribute('aria-label', label)
    button.title = label
    if (image.dataset.id !== String(index)) {
      portrait(image, index)
      if (image.dataset.id && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        image.animate(
          [
            { opacity: 0.45, scale: '1.12' },
            { opacity: 1, scale: 1 },
          ],
          { duration: 210 }
        )
      image.dataset.id = index
    }
  }
  for (const [i, button] of Array.from($('faces').children).entries()) {
    button.setAttribute('aria-label', tr('playerOption', i + 1))
    button.setAttribute('aria-pressed', String(playerPortraits[i] === profile.myPortrait))
  }
}
for (const [i] of lineup.entries()) {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.append(document.createElement('span'))
  if (i === 2) {
    btn.setAttribute('aria-haspopup', 'dialog')
    const badge = document.createElement('b')
    badge.setAttribute('aria-hidden', 'true')
    badge.innerHTML =
      '<svg viewBox="0 0 16 16"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>'
    badge.append(String(playerPortraits.length))
    btn.append(badge)
  }
  btn.onclick = () => (i === 2 ? showGallery() : selectPortrait(lineup[i]))
  $('five').append(btn)
}
for (const index of playerPortraits) {
  const btn = document.createElement('button')
  btn.type = 'button'
  const thumb = document.createElement('span')
  thumb.className = 'face'
  portrait(thumb, index)
  btn.append(thumb)
  btn.onclick = () => {
    selectPortrait(index)
    $('faceDialog').close()
  }
  $('faces').append(btn)
}
$('editFace').onclick = showGallery
$('faceExit').onclick = () => $('faceDialog').close()
$('faceDialog').onclick = (e) => {
  if (e.target !== $('faceDialog')) return
  const r = e.target.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    e.target.close()
}

export { drawMyPortrait, showOpponentPortrait, rivalFaceIndex, portrait }
