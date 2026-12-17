import { $ } from '../ui/dom.js'
import { app } from '../core/State.js'
import { tr } from './i18n.js'

let audioCtx,
  mixBus,
  noise,
  enabled = false
function noiseNode(freq, bandwidth) {
  let a = audioCtx.createBufferSource(),
    filter = audioCtx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = bandwidth
  a.buffer = noise
  a.loop = true
  a.connect(filter)
  return [a, filter]
}
$('audio').onclick = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    mixBus = audioCtx.createGain()
    mixBus.gain.value = 0
    mixBus.connect(audioCtx.destination)
    noise = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 3.2), audioCtx.sampleRate)
    let data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    for (let [fr, gain] of [
      [380, 0.063],
      [950, 0.021],
      [2600, 0.007],
    ]) {
      let [a, filter] = noiseNode(fr, 1.15),
        v = audioCtx.createGain()
      v.gain.value = gain
      filter.connect(v)
      v.connect(mixBus)
      a.start(0, Math.random() * 2)
    }
  }
  audioCtx.resume()
  enabled = !enabled
  volume()
  soundIcon()
}
function volume() {
  if (mixBus)
    mixBus.gain.setTargetAtTime(
      enabled && app.play && !document.hidden ? 0.72 : 0,
      audioCtx.currentTime,
      0.04
    )
}
document.addEventListener('visibilitychange', volume)
function impact(bounce, far) {
  if (!enabled || !app.play) return
  let now = audioCtx.currentTime
  for (let [delay, scale] of [
    [0, 1],
    [0.072, 0.17],
    [0.13, 0.076],
    [0.205, 0.036],
  ]) {
    let start = now + delay + (far ? 0.065 : 0.015),
      strength = scale * (far ? 0.62 : 1) * (bounce ? 0.46 : 1)
    let [noiseSrc, filter] = noiseNode(bounce ? 540 : 1690, 1.08),
      osc = audioCtx.createOscillator()
    let pitch = (bounce ? 132 : 261) * (1 + Math.random() * 0.13)
    osc.frequency.setValueAtTime(pitch, start)
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.48, start + 0.082)
    for (let [src, node, gain, decay] of [
      [osc, osc, 0.27, 0.115],
      [noiseSrc, filter, 0.93, 0.068],
    ]) {
      let v = audioCtx.createGain()
      v.gain.setValueAtTime(0.0001, start)
      v.gain.exponentialRampToValueAtTime(strength * gain, start + 0.002)
      v.gain.exponentialRampToValueAtTime(0.0001, start + decay)
      node.connect(v)
      v.connect(mixBus)
      src.start(start)
      src.stop(start + decay + 0.01)
    }
  }
}

function soundIcon() {
  $('audio').setAttribute('aria-label', tr(enabled ? 'soundOff' : 'soundOn'))
  $('audio').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="' +
    (enabled ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 10l5 5m0-5-5 5') +
    '"/></svg>'
}
function note(frequency, time = 0) {
  if (!enabled || !audioCtx) return
  let osc = audioCtx.createOscillator(),
    amp = audioCtx.createGain(),
    t = audioCtx.currentTime + time
  osc.frequency.value = frequency
  osc.type = 'sine'
  osc.connect(amp)
  amp.connect(mixBus)
  amp.gain.setValueAtTime(0.0001, t)
  amp.gain.exponentialRampToValueAtTime(0.21, t + 0.01)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.27)
  osc.start(t)
  osc.stop(t + 0.28)
}

export { soundIcon, volume, note, impact }
