import { app, demo, tour, match } from './State.js'
import { tourFrame } from '../scene/Tour.js'
import { checkMotion, previewFrame } from '../ui/Master.js'
import { pose } from '../scene/Animation.js'
import { tick } from './Rally.js'
import { finish } from './Finish.js'
import { renderer, show } from '../scene/Renderer.js'
import { overlays } from '../scene/Overlays.js'
import { $ } from '../ui/dom.js'

function frame(now) {
  let dt = app.lastFrame ? Math.min(0.085, (now - app.lastFrame) / 1000) : 0
  app.lastFrame = now
  checkMotion()
  if (app.state === 'practice' || app.view === 'calibration') {
    previewFrame(dt)
    if (app.state === 'practice') {
      pose()
      app.redraw = true
    }
    dt = 0
  }
  const touring = app.state === 'tour'
  if (touring) tourFrame(dt)
  const active = !app.view && (demo() || app.play) && !(touring && (tour.tourPaused || tour.empty))
  if (active) {
    tick(dt)
    if (match.phase === 'done') finish()
  }
  if (app.redraw || active) {
    renderer.shadowMap.needsUpdate = app.arenaDirty
    show(app.rebuild)
    if (!touring) overlays()
    app.redraw = app.rebuild = app.arenaDirty = false
    $('load').hidden = true
  }
  requestAnimationFrame(frame)
}

export { frame }
