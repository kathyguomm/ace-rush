import { swapped } from '../input/Orientation.js'
const $ = (id) => document.getElementById(id)
const lemon = '#e4ff49',
  golden = '#ffbf31',
  coral = '#ff6855',
  ink = '#051832'

const W = () => (swapped() ? innerHeight : innerWidth),
  H = () => (swapped() ? innerWidth : innerHeight),
  short = () => Math.min(W(), H())

const tapLayout = matchMedia('(pointer:coarse), (max-width:760px), (max-height:540px)')

function fmt(n) {
  return n.toLocaleString('en-US')
}

export { W, H, $, golden, lemon, tapLayout, fmt }
