import { tr } from '../services/i18n.js'
import { fmt, $ } from '../ui/dom.js'
import { challenge, app, match } from '../core/State.js'

// One immutable target list per rally. The active target is derived from points only.
function raceSnapshot(friend, board, best, self) {
  const top =
    self || friend ? [] : board.filter((v) => !v.mine && v.score > 0).sort((a, b) => a.score - b.score)
  return {
    friend: friend && !self ? { ...friend } : null,
    top,
    best,
    mode: friend && !self ? 'friend' : 'normal',
    last: 0,
    passed: 0,
    won: false,
  }
}
function raceAt(r, points) {
  if (r.friend) return { kind: 'friend', target: r.friend, passed: 0 }
  const passed = r.top.filter((v) => v.score < points).length
  if (passed < r.top.length) return { kind: 'topRace', target: r.top[passed], passed }
  if (r.best > 0 && r.best >= points) return { kind: 'ownRace', target: { score: r.best }, passed }
  return { kind: points || r.best || r.top.length ? 'leadRace' : 'firstCatch', passed }
}
function rivalLabel(v) {
  return v.name + (v.tag ? ' #' + v.tag : '')
}
function shortLabel(v, max = 8) {
  const chars = Array.from(v.name)
  return (
    (chars.length > max ? chars.slice(0, max - 1).join('') + '…' : v.name) + (v.tag ? ' #' + v.tag : '')
  )
}
function raceResult(r, points) {
  const delta = points - r.friend.score
  return tr(
    delta === 0 ? 'raceTie' : delta > 0 ? 'raceWon' : 'raceLost',
    rivalLabel(r.friend),
    fmt(Math.abs(delta))
  )
}
function updateChase() {
  if (!challenge.race || app.state !== 'match') return
  const { target, passed, kind } = raceAt(challenge.race, match.score)
  const delta = target ? match.score - target.score : 0
  const overtook = kind === 'friend' && delta > 0 && !challenge.race.won
  if (challenge.race.hit !== match.hits) {
    challenge.race.hit = match.hits
    challenge.race.priorPassed = challenge.race.passed
  }
  const group = passed - challenge.race.priorPassed
  const line = $('chaseHud')
  const flash = group > 1 || overtook
  if (overtook) challenge.race.won = true
  if (match.score !== challenge.race.last) {
    challenge.race.passed = passed
    challenge.race.last = match.score
    if (flash) challenge.race.flashUntil = match.time + 1.25
    if (group > 1) challenge.race.multi = group
  }
  const hot = match.time < challenge.race.flashUntil
  line.classList.toggle('lit', hot)
  line.classList.toggle('ahead', delta > 0)
  const label =
    kind === 'friend'
      ? shortLabel(target)
      : kind === 'topRace'
        ? tr(kind) + ' · ' + shortLabel(target, 4)
        : tr(kind)
  $('chaseWho').textContent = label
  $('chaseGap').textContent =
    hot && challenge.race.multi
      ? tr('passedMany', challenge.race.multi)
      : !target
        ? ''
        : !match.score
          ? tr('pts', fmt(target.score))
          : delta < 0
            ? tr('moreRace', fmt(-delta))
            : delta === 0
              ? tr('tieRace')
              : tr(hot ? 'passedRace' : 'aheadRace', fmt(delta))
  line.title = target
    ? [tr(kind), target.name ? rivalLabel(target) : '', tr('pts', fmt(target.score))].join(' ')
    : label
}

export { raceAt, rivalLabel, raceResult, updateChase, shortLabel, raceSnapshot }
