const radius = 0.078,
  reach = 1.044

const tapMs = 150,
  chargeMs = 800
const powerTiers = [
  { key: 'softShot', min: 0, color: '#ffffff', required: 0, pre: 1, post: 0.31, drag: 0.77 },
  { key: 'driveShot', min: 240, color: '#70c8ff', required: 0, pre: 0.93, post: 0.28, drag: 0.685 },
  { key: 'sweetShot', min: 560, color: '#56efa2', required: 0, pre: 0.86, post: 0.24, drag: 0.59 },
  { key: 'riskyShot', min: 720, color: '#ffd34c', required: 1, pre: 0.8, post: 0.2, drag: 0.49 },
  { key: 'overShot', color: '#ff7470', required: 2 },
]
const powerColors = powerTiers.map((t) => t.color)
const powerLabels = powerTiers.map((t) => t.key)
const requiredQuality = powerTiers.map((t) => t.required)
const powerStops = powerTiers.slice(1, 4).map((t) => t.min / chargeMs)
function powerBand(ms) {
  if (ms > chargeMs) return 4
  for (let i = 3; i > 0; i--) if (ms >= powerTiers[i].min) return i
  return 0
}
const court = { baseline: 11.84, lineWidth: 0.09 }
const timing = { ideal: 0.64, perfect: 0.078, cap: 0.19, good: 0.25 }
const perfectWindow = (core) => Math.min(timing.cap, timing.perfect * core)
export {
  court,
  powerColors,
  powerBand,
  chargeMs,
  powerStops,
  tapMs,
  perfectWindow,
  timing,
  requiredQuality,
  powerLabels,
  reach,
  radius,
  powerTiers,
}
