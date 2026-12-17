import { renderer, cam } from './Renderer.js'
import { W, H } from '../ui/dom.js'
import { effects, app, tour } from '../core/State.js'
import { fx, pen } from '../ui/Canvas.js'
import { pi } from '../core/math.js'
import { P } from './Three.js'

function resize() {
  renderer.setSize(W(), H())
  effects.trail = []
  const pr = Math.min(2, devicePixelRatio)
  fx.width = Math.round(W() * pr)
  fx.height = Math.round(H() * pr)
  pen.setTransform(pr, 0, 0, pr, 0, 0)
  let portrait = W() / H() < 0.92,
    home = app.state === 'home'
  cam.aspect = W() / H()
  if (app.state === 'tour') {
    cam.clearViewOffset()
    tourCamera()
    return
  }
  cam.position.set(home && !portrait ? 3.5 : 0, portrait ? 16 : home ? 11 : 10.8, home ? 32 : 32.5)
  cam.lookAt(0, 0, portrait ? 3.5 : home ? 1 : 2.65)
  cam.near = 0.44
  cam.fov = (2 * Math.atan(Math.max(0.237, (portrait ? 0.205 : 0.244) / cam.aspect)) * 180) / pi
  cam.clearViewOffset()
  if (home)
    cam.setViewOffset(
      W(),
      H(),
      portrait ? 0 : -W() * 0.18,
      portrait ? H() * (H() < 700 ? 0.205 : 0.165) : 0,
      W(),
      H()
    )
  else if (portrait) cam.setViewOffset(W(), H(), 0, H() * 0.051, W(), H())
  if (!home && app.mode === 'master') {
    if (!portrait) {
      cam.fov = Math.max(cam.fov, 32)
      cam.setViewOffset(W(), H(), app.state === 'practice' ? -W() * 0.2 : 0, H() * 0.022, W(), H())
    } else if (H() < 710 && app.state === 'match') {
      cam.setViewOffset(W(), H(), 0, H() * 0.104, W(), H())
    }
  }
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  app.rebuild = app.redraw = true
}

function project(x, y, z) {
  const q = P(x, y, z).project(cam)
  return [((q.x + 1) * W()) / 2, ((1 - q.y) * H()) / 2]
}

function tourCamera() {
  let r = tour.distance3d,
    b = tour.elevation,
    a = tour.azimuth,
    z = tour.id === 5 ? 12.75 : 0
  cam.near = r > 80 ? 2 : r > 28 ? 0.55 : 0.08
  cam.position.set(
    r * Math.cos(b) * Math.sin(a),
    r * Math.sin(b) + tour.aimHeight,
    z + r * Math.cos(b) * Math.cos(a)
  )
  cam.lookAt(0, tour.aimHeight, z)
  cam.fov =
    (2 *
      Math.atan(
        Math.tan((tour.angle * pi) / 360) *
          Math.max(1, (tour.id === 3 ? 1.32 : tour.id === 5 ? 1.72 : 0.85) / cam.aspect)
      ) *
      180) /
    pi
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  app.rebuild = app.redraw = true
}

export { tourCamera, resize, project }
