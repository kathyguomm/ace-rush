import { timing, perfectWindow, requiredQuality, powerTiers } from '../config/gameplay.js'

function swingQuality(progress, core) {
  const delta = Math.abs(progress - timing.ideal)
  return delta < perfectWindow(core) ? 2 : delta < timing.good ? 1 : 0
}

function returnPlan(q, band) {
  // Overload can only be saved by perfect timing, and falls back to blue speed.
  const long = q < requiredQuality[band]
  const speed = band === 4 && !long ? 1 : Math.min(3, band)
  return {
    pre: [1.26, 1.12, 0.942][q] * powerTiers[speed].pre,
    post: powerTiers[speed].post,
    drag: powerTiers[speed].drag,
    longDepth: long ? (band === 4 ? 13.95 : 13.2) : 0,
    cue: band >= 3 ? 'watching' : ['returned', 'driveHit', 'sweetHit'][band],
  }
}

export { swingQuality, returnPlan }
