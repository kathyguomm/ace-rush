import { court, radius } from '../config/gameplay.js'

const baselineEdge = court.baseline + court.lineWidth / 2 // Outer edge of the 9 cm stripe used by the court mesh.
const beyondLine = (z) => z < -(baselineEdge + radius)

export { beyondLine }
