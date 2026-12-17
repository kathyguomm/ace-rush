const pi = Math.PI,
  tau = pi * 2
const mix = (a, b, q) => a + (b - a) * q,
  clamp = (q) => Math.min(1, Math.max(0, q)),
  ease = (q) => clamp(q) ** 2 * (3 - 2 * clamp(q))

const limit = (v, m) => Math.min(m, Math.max(-m, v))

// Avoid float subtraction moving an exact threshold (e.g. 720 ms) into the previous band.
const elapsedMs = (end, start) => Math.max(0, Math.round((end - start) * 1e6) / 1e6)

export { pi, tau, ease, mix, clamp, elapsedMs, limit }
