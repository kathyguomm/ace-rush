import { $ } from '../ui/dom.js'
import { tr } from '../services/i18n.js'
import { tour, app } from '../core/State.js'
import { models, crowdMat, hemi, sun, bg, ground, scene, mat, canvas } from './Renderer.js'
import { tourCamera, resize } from './Camera.js'
import { resetGame } from '../core/Rally.js'
import { goHome } from '../core/Game.js'
import { T } from './Three.js'

const cameras = [
  ['stands', 0.59, 0.545, 37, 2.2, 54],
  ['baseline', 0.105, 0.135, 19.9, 0.68, 62],
  ['top', 0, 1.5705, 57, 0, 52],
  ['arena', 0.7, 0.84, 149, 14, 55],
  ['broadcast', 0, 0.337, 35.6, 0.46, 32],
  ['closeup', 2.89, 0.079, 8.9, 0.99, 23],
]
const fingers = new Map()
function tourLabels() {
  $('roof').textContent = tr(['open', 'shut', 'hide'][tour.roof])
  $('light').textContent = tr(tour.night ? 'night' : 'day')
  $('spin').textContent = tr(tour.orbiting ? 'stop' : 'orbit')
  $('clear').textContent = tr(tour.empty ? 'restore' : 'clear')
  $('freeze').textContent = tr(tour.tourPaused ? 'playDemo' : 'pause')
  $('freeze').disabled = tour.empty
  for (const [name, on] of [
    ['spin', tour.orbiting],
    ['light', tour.night],
    ['clear', tour.empty],
    ['freeze', tour.tourPaused],
  ])
    $(name).setAttribute('aria-pressed', String(on))
  Array.from($('views').children).forEach((btn, i) =>
    btn.setAttribute('aria-pressed', String(i === tour.id))
  )
}
function syncTour() {
  for (const m of models)
    if (m.name.includes('Spectators') || m.name.startsWith('12 -')) m.visible = !tour.empty
  for (let j = 7; j < 10; j++) models[j].visible = tour.roof !== 2
  crowdMat.color.setScalar(tour.night ? 0.43 : 1)
  hemi.intensity = tour.night ? 1.18 : 1.95
  sun.intensity = tour.night ? 0.81 : 1.58
  sun.color.set(tour.night ? 0xc0deff : 0xffefda)
  bg.set(tour.night ? 0x051530 : 0x91c0ea)
  ground.material.color.set(tour.night ? 0x162e4a : 0x8ba8be)
  scene.fog.color.set(tour.night ? 0x142d52 : 0xb4d2ee)
  models.slice(0, 3).forEach((m) => {
    if (m.material === mat) m.material = mat.clone()
    m.material.color.setScalar(tour.night ? 1.91 : 1)
  })
  app.arenaDirty = app.rebuild = app.redraw = true
  tourLabels()
}
function placeRoof() {
  const off = 29 * tour.slide ** 2 * (3 - 2 * tour.slide)
  models[8].position.z = off
  models[9].position.z = -off
  app.arenaDirty = app.rebuild = app.redraw = true
}
function tourFrame(dt) {
  if (tour.orbiting) {
    tour.azimuth += dt * 0.19
    tourCamera()
  }
  const dest = tour.roof === 1 ? 1 : 0
  if (tour.slide !== dest) {
    tour.slide += Math.sign(dest - tour.slide) * Math.min(dt * 0.75, Math.abs(dest - tour.slide))
    placeRoof()
  }
}
function setCamera(i) {
  tour.id = i
  ;[, tour.azimuth, tour.elevation, tour.distance3d, tour.aimHeight, tour.angle] = cameras[i]
  tour.orbiting = false
  if (i === 2) tour.roof = 2
  else if (tour.roof === 2) tour.roof = 0
  syncTour()
  tourCamera()
}
cameras.forEach(([label], i) => {
  const button = document.createElement('button')
  button.dataset.copy = label
  button.onclick = () => setCamera(i)
  $('views').append(button)
})
$('tourBtn').onclick = () => {
  if (app.state !== 'home' || app.view) return
  app.state = 'tour'
  resetGame()
  for (const name of ['landing', 'wash', 'brand', 'rank', 'audio']) $(name).hidden = true
  $('tourPanel').hidden = $('leave').hidden = false
  document.body.classList.add('touring')
  setCamera(0)
  resize()
}
function leaveTour() {
  app.state = 'home'
  tour.orbiting = tour.tourPaused = tour.empty = tour.night = false
  tour.id = 4
  tour.slide = tour.roof = 0
  fingers.clear()
  placeRoof()
  syncTour()
  $('tourPanel').hidden = $('leave').hidden = true
  $('audio').hidden = false
  document.body.classList.remove('touring')
  goHome()
}
$('leave').onclick = leaveTour
$('roof').onclick = () => {
  tour.roof = (tour.roof + 1) % 3
  syncTour()
}
$('light').onclick = () => {
  tour.night = !tour.night
  syncTour()
}
$('clear').onclick = () => {
  tour.empty = !tour.empty
  syncTour()
}
$('freeze').onclick = () => {
  tour.tourPaused = !tour.tourPaused
  tourLabels()
}
$('spin').onclick = () => {
  tour.orbiting = !tour.orbiting
  if (tour.orbiting && tour.elevation > 1.5) {
    tour.elevation = 1.12
  }
  tourLabels()
}
function spread() {
  const [a, b] = fingers.values()
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}
canvas.onpointerdown = (e) => {
  if (app.state !== 'tour') return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, [e.clientX, e.clientY])
  tour.orbiting = false
  tourLabels()
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    (e) => fingers.delete(e.pointerId)
function zoomTour(k) {
  tour.distance3d = T.MathUtils.clamp(tour.distance3d * k, 3, 230)
  tourCamera()
}
canvas.onpointermove = (e) => {
  const old = fingers.get(e.pointerId)
  if (!old || app.state !== 'tour') return
  const d = fingers.size === 2 && spread()
  fingers.set(e.pointerId, [e.clientX, e.clientY])
  if (d) zoomTour(d / Math.max(1, spread()))
  else {
    tour.azimuth -= (e.clientX - old[0]) * 0.005
    tour.elevation = T.MathUtils.clamp(tour.elevation + (e.clientY - old[1]) * 0.005, 0.024, 1.5706)
    tourCamera()
  }
}
canvas.onwheel = (e) => {
  if (app.state === 'tour') {
    e.preventDefault()
    zoomTour(Math.exp(e.deltaY * 0.0012))
  }
}

export { tourLabels, leaveTour, tourFrame }
