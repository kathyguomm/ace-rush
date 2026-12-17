import { lineups, kitColors } from '../config/opponents.js'
import { dictionary } from '../services/i18n.js'

function chooseOpponent(stage, seen, lastId) {
  const surprise = stage === 0 && Math.random() < 0.1
  const group = surprise ? lineups.slice(2).flat() : lineups[Math.min(stage, lineups.length - 1)]
  let choices = group.filter((row) => !seen.has(row.id))
  if (!choices.length) {
    for (const { id } of group) seen.delete(id)
    choices = group.filter((row) => row.id !== lastId)
  }
  const { id, type } = choices[Math.floor(Math.random() * choices.length)]
  seen.add(id)
  return {
    id,
    name: dictionary().players[id],
    type,
    surprise,
    stage,
    base: stage * 10,
    closed: false,
    variation: Math.floor(Math.random() * 2),
    color: kitColors[(stage + (surprise ? 3 : 0)) % kitColors.length],
  }
}
function styleHint(r) {
  if (r.surprise && !['alternate', 'drop', 'kick'].includes(r.type)) return dictionary().hints.rookie
  return dictionary().hints[r.type]
}
// The coach owns the entire post-bounce input window. Profiles affect only
// travel to the bounce, depth, height, and the computer's recovery.
function delivery(r, n, opening, pre) {
  const k = r.variation
  let kind = 'rally'
  if (r.surprise) {
    if (r.type === 'kick') kind = n % 2 ? 'high' : 'rally'
    else if (r.type === 'drop' || r.type === 'alternate')
      kind = n % (r.type === 'drop' ? 3 : 2) === 1 ? 'short' : 'rally'
    else kind = n % 2 ? 'slow' : 'rally'
  } else
    switch (r.type) {
      case 'steady':
        kind = 'steady'
        break
      case 'depth':
        if (n === 2 + k || n === 6 + k || n === 9) kind = 'touch'
        break
      case 'alternate':
        kind = n % 2 ? 'short' : 'deep'
        break
      case 'surge':
        if (n === 2 + k || n === 5 + k || n === 8 + k) kind = 'fast'
        break
      case 'serve':
        kind = opening ? 'fast' : n % 3 === 1 ? 'slow' : 'rally'
        break
      case 'flat':
        kind = n % 2 ? 'flat' : 'slow'
        break
      case 'spin':
        kind = n % 2 ? 'fast' : 'high'
        break
      case 'speed':
        kind = n % 3 === 2 ? 'slow' : 'fast'
        break
      case 'drop':
        if (n === 1 + k || n === 5 || n === 8 + k) kind = 'short'
        break
      case 'switch':
        kind = n % 2 ? 'slow' : 'fast'
        break
      case 'power':
        kind = opening || n % 4 < 2 ? 'fast' : n % 4 === 2 ? 'rally' : 'high'
        break
      case 'counter':
        kind = n % 3 === 1 ? 'high' : n % 3 === 2 ? 'deep' : 'rally'
        break
      case 'kick':
        kind = n % 4 === 3 ? 'deep' : 'high'
        break
      case 'mix':
        kind = ['short', 'flat', 'rally', 'high'][n % 4]
        break
    }
  const normal = r.stage === 0 ? 1.25 : 1.04
  // seconds to bounce, forward movement in metres, contact height, horizontal retention
  const values = {
    steady: [opening ? 1.23 : 1.245 + (pre - 1.23) * 0.15, 0, 1.01, 0.77],
    rally: [pre, 0, 1.01, 0.77],
    deep: [1.13, 0, 1.04, 0.61],
    touch: [1.05, 1.1, 0.94, 0.78],
    short: [r.stage === 0 ? 1.21 : 0.95, 2.35, 0.89, 0.74],
    slow: [normal + 0.255, 0, 1.03, 0.74],
    fast: [0.88, 0, 1, 0.83],
    flat: [0.88, 0, 0.92, 0.83],
    high: [normal + 0.35, 0.18, 1.39, 0.7],
  }
  const [seconds, step, height, drag] = values[kind]
  return { kind, pre: Math.min(1.6, Math.max(r.stage === 0 ? 1.2 : 0.85, seconds)), step, height, drag }
}

export { chooseOpponent, styleHint, delivery }
