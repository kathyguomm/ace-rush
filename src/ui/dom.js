const $ = (id) => document.getElementById(id)
const lemon = '#e4ff49',
  golden = '#ffbf31',
  coral = '#ff6855',
  ink = '#051832'

const W = () => innerWidth,
  H = () => innerHeight,
  short = () => Math.min(W(), H())

const tapLayout = matchMedia('(pointer:coarse), (max-width:760px), (max-height:540px)')

function fmt(n) {
  return n.toLocaleString('en-US')
}

export { W, H, $, golden, lemon, tapLayout, fmt }
