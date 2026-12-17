// The sensor frame is fixed to the phone. Hold the calibrated landscape axis even
// if the OS rotates the browser UI while the player lowers one edge of the phone.
const normalize = (degrees) => ((degrees % 360) + 360) % 360
const horizontal = (a) => a === 90 || a === 270
export function displayAngle(
  display = globalThis.screen,
  legacy = globalThis.orientation,
  wide = globalThis.innerWidth > globalThis.innerHeight
) {
  const current = display?.orientation
  const degrees = normalize(current?.angle ?? legacy ?? 0)
  if (!wide || horizontal(degrees)) return degrees
  if (horizontal(normalize(legacy))) return normalize(legacy)
  return current?.type === 'landscape-secondary' ? 270 : 90
}

let pinned = null,
  nativeLock = null,
  turn = 0,
  layoutCSS
export const screenAngle = () => pinned ?? displayAngle()
export const inLandscape = () => pinned !== null
export const swapped = () => turn !== 0

export function pinLandscape() {
  if (!(globalThis.innerWidth > globalThis.innerHeight)) return
  pinned = displayAngle()
  const orientation = globalThis.screen?.orientation
  if (!orientation?.lock || !orientation.type?.startsWith('landscape')) return
  // Some browsers require fullscreen. A rejected request must not block play.
  const request = { orientation }
  nativeLock = request
  try {
    Promise.resolve(orientation.lock(orientation.type)).catch(() => {
      if (nativeLock === request) nativeLock = null
    })
  } catch {
    nativeLock = null
  }
}

export function releaseLandscape() {
  pinned = null
  const lock = nativeLock
  nativeLock = null
  if (lock) {
    try {
      lock.orientation.unlock()
    } catch {}
  }
  if (turn) {
    syncLandscape()
    window.dispatchEvent(new Event('resize'))
  }
}

// Convert the existing responsive layout to the court's viewport, including
// safe areas. Only the layout sheet is transformed, never imagery or scripts.
export function rotatedLayout(css, angle) {
  const edges = ['top', 'right', 'bottom', 'left']
  const flip = { height: 'width', width: 'height', portrait: 'landscape', landscape: 'portrait' }
  return css
    .replace(/@media[^{]+/g, (condition) =>
      condition.replace(/\b(width|height|portrait|landscape)\b/g, (word) => flip[word])
    )
    .replace(/(\d[dls]?v)([wh])\b/g, (_, unit, axis) => unit + (axis === 'w' ? 'h' : 'w'))
    .replace(
      /safe-area-inset-(top|right|bottom|left)/g,
      (_, edge) => 'safe-area-inset-' + edges[(edges.indexOf(edge) + angle / 90) % 4]
    )
}

export function syncLandscape() {
  const portrait = globalThis.innerWidth < globalThis.innerHeight
  const actual = displayAngle()
  const next = pinned !== null && portrait ? normalize(pinned - (actual === 180 ? 180 : 0)) : 0
  if (next === turn) return
  turn = next
  const sheet = document.getElementById('layout')
  layoutCSS ??= sheet.textContent
  sheet.textContent = turn ? rotatedLayout(layoutCSS, turn) : layoutCSS
  if (turn) document.body.dataset.turn = String(turn)
  else delete document.body.dataset.turn
}

// A real reversal of the handset still requires a new neutral pose.
export function keepLandscape() {
  if (pinned === null) return false
  // Orientation and resize can arrive in either order. A transient portrait
  // angle with the old wide viewport is not a switch to the other landscape.
  const raw = normalize(globalThis.screen?.orientation?.angle ?? globalThis.orientation)
  if (horizontal(raw) && raw !== pinned) return false
  syncLandscape()
  return true
}
