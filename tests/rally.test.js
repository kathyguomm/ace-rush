import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { fakeBrowser, fakeCourt } from './environment.js'
import { app, match, profile, challenge } from '../src/core/State.js'
import { mix } from '../src/core/math.js'
import { lineups, playerPortraits, rivalPortraits } from '../src/config/opponents.js'
import { language, dictionary, tr } from '../src/services/i18n.js'
import { radius, powerBand } from '../src/config/gameplay.js'
import { returnPlan } from '../src/gameplay/PowerShot.js'
import { beyondLine } from '../src/gameplay/LineJudge.js'
import { chooseOpponent, styleHint, delivery } from '../src/ai/Strategy.js'
const $ = fakeBrowser(),
  ball = fakeCourt()
const samples = []
mock.module('../src/gameplay/Difficulty.js', {
  exports: {
    sample: (ok) => samples.push(ok),
    difficulty: () => (app.state === 'match' ? Math.min(1, match.hits / 22) : 0.42),
    loadSkill() {},
    report() {
      return ''
    },
  },
})
mock.module('../src/services/Upload.js', { exports: { openMatch() {}, async sendMatch() {} } })
const { portrait, rivalFaceIndex } = await import('../src/ui/Avatars.js')
const { positionBall } = await import('../src/core/Flight.js')
const { aiStrike } = await import('../src/ai/Shot.js')
const { resetGame, tick: simulate } = await import('../src/core/Rally.js')
const { frame } = await import('../src/core/Loop.js')
const { finish } = await import('../src/core/Finish.js')
const { hud } = await import('../src/ui/HUD.js')
const { shoot, startPress, releasePress, cancelPress } = await import('../src/input/Swing.js')
const { pauseGame, closeDialog } = await import('../src/ui/Dialogs.js')
const { raceSnapshot, raceAt, raceResult, updateChase } = await import('../src/social/FriendChase.js')
test('Rally, controls, opponents and scoring across a full match', (ctx) => {
  let seed = 1883
  ctx.mock.method(
    Math,
    'random',
    () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  )
  Object.assign(app, { play: true, state: 'match', redraw: false, rebuild: false })
  profile.currentName = 'Demo'
  profile.skill = { scale: 1, core: 1 }
  $('name').value = 'Demo'
  challenge.matchUpload = { shots: [] }
  const allFaces = lineups.flat().map(({ id }) => rivalPortraits[id])
  assert.equal(allFaces.length, 22)
  assert.equal(new Set([...allFaces, ...playerPortraits]).size, 48)
  assert(allFaces.every((v) => Number.isInteger(v) && v >= 0 && v < 48))
  assert.equal(allFaces.filter((v) => v >= 30).length, 18)
  assert.deepEqual(
    playerPortraits,
    Array.from({ length: 30 }, (_, i) => i)
  )
  for (const selected of playerPortraits) {
    profile.myPortrait = selected
    const rivals = Object.keys(rivalPortraits).map(rivalFaceIndex)
    assert.equal(new Set(rivals).size, 22)
    assert(rivals.every((i) => i !== selected && Number.isInteger(i) && i >= 0 && i < 48))
  }
  profile.myPortrait = 0
  console.log('PASS all 30 avatars against all 22 rivals without duplicates')
  let emit = 0
  function tick(dt) {
    const feeding = match.phase === 'feed'
    simulate(dt)
    if (feeding && match.phase === 'receive') emit++
    if (match.phase === 'done' && app.play) finish()
  }
  const record = () => JSON.parse(localStorage['ace-rush-rally-v3-next-v1-Demo'])
  function until(cond) {
    for (let i = 0; i < 1200 && !cond(); i++) tick(1 / 120)
    assert(cond(), match.phase + ' ' + match.hits)
  }
  function hit(forceWin = false) {
    until(() => match.phase === 'receive')
    shoot(-1)
    tick(0.08)
    shoot(1)
    assert(!match.flight.input)
    until(() => match.flight.bounced)
    shoot(-1)
    until(() => match.time - match.flight.started > match.flight.pre + match.flight.post * 0.63)
    shoot(1)
    assert.equal(match.flight.input.direction, 1)
    assert.equal(match.flight.input.quality, 2)
    until(() => match.phase === 'return')
    match.flight.beaten = forceWin
    const uncredited = match.hits
    until(() => match.time - match.flight.started >= match.flight.pre - 0.06)
    assert.equal(match.hits, uncredited)
    until(() => match.flight.bounced)
    assert.equal(match.hits, uncredited + 1)
  }
  const seen = new Set()
  let rare = 0
  for (let i = 0; i < 10000; i++) {
    let r = chooseOpponent(0, new Set())
    seen.add(r.id)
    if (r.surprise) rare++
    for (let n = 0; n < 10; n++) assert(delivery(r, n, !n, 1.16).pre >= 1.2)
  }
  assert.equal(seen.size, 20)
  assert(rare > 900 && rare < 1100)
  console.log('Starter pool, 10k draws:', rare, 'early stars, all 18 stars + 2 club players')
  for (language.locale = 0; language.locale < 3; language.locale++) {
    for (let arr of lineups.flat()) {
      let r = { type: arr.type, stage: 6, variation: 0 }
      assert(dictionary().players[arr.id] && styleHint(r))
      for (let n = 0; n < 10; n++) assert(delivery(r, n, n === 0, 1).pre >= 0.85)
    }
  }
  language.locale = 0
  const target = { name: '小林', score: 145, hits: 7 }
  challenge.race = raceSnapshot(target, [], 0, false)
  target.score = 220
  assert.equal(challenge.race.friend.score, 145)
  for (const [value, gap] of [
    [0, '145 分'],
    [135, '还差 10 分'],
    [145, '追平了！'],
    [165, '超过 20 分！'],
  ]) {
    match.score = value
    updateChase()
    assert.equal($('chaseGap').textContent, gap)
    assert.equal(challenge.race.won, value > 145)
  }
  assert.equal(raceResult(challenge.race, 145), '追平小林！')
  assert.equal(raceResult(challenge.race, 165), '你赢了小林 20 分')
  assert.equal(raceResult(challenge.race, 135), '还差 10 分追平小林')
  assert.equal(raceSnapshot(target, [], 0, false).friend.score, 220)
  assert.equal(raceAt(raceSnapshot(null, [], 0, false), 0).kind, 'firstCatch')
  assert.equal(raceAt(raceSnapshot(target, [{ score: 100 }], 220, true), 0).kind, 'ownRace')
  challenge.race = raceSnapshot(
    null,
    [
      { mine: 1, score: 5 },
      { score: 100, name: 'B' },
      { score: 20, name: 'A' },
      { score: 40, name: 'C' },
    ],
    150,
    false
  )
  assert.equal(raceAt(challenge.race, 0).target.name, 'A')
  assert.equal(raceAt(challenge.race, 20).target.name, 'A')
  assert.equal(raceAt(challenge.race, 21).target.name, 'C')
  assert.equal(raceAt(challenge.race, 100).target.name, 'B')
  match.score = 120
  match.hits = 1
  updateChase()
  assert.equal($('chaseGap').textContent, '一次超过 3 人！')
  assert.equal(raceAt(challenge.race, 120).kind, 'ownRace')
  assert.equal(raceAt(challenge.race, 151).kind, 'leadRace')
  console.log('PASS score gap, tie, direct pass, self, empty board, multiple passes, personal best')
  match.score = match.hits = 0
  challenge.race = raceSnapshot({ name: '小林', score: 580 }, [], 0, false)
  resetGame()
  hud()
  let first = match.rivalry.current
  for (let i = 1; i <= 9; i++) {
    hit()
    until(() => match.phase === 'receive')
    assert.equal(match.rivalry.current, first)
    assert.equal(match.hits, i)
  }
  assert.equal(emit, 1)
  assert.equal(match.flight.gold, true)
  assert.equal($('gold').textContent, '🔥 双倍球 ×2')
  let prev = match.score
  hit(true)
  assert.equal(match.hits, 10)
  assert.equal(match.score - prev, 160)
  assert.equal($('shotNo').textContent, '第 10 球')
  assert.equal($('grade').textContent, 'PERFECT')
  assert.equal($('gain').textContent, '+160')
  assert.equal($('baseTerm').textContent, '20 基础分')
  assert.equal($('comboTerm').textContent, '×4 连击')
  assert.equal($('doubleTerm').textContent, '×2 双倍')
  assert.equal($('winBonus').hidden, true)
  until(() => match.phase === 'winner')
  assert.equal(match.score - prev, 190)
  assert.equal(challenge.matchUpload.shots[9], 5)
  assert.equal($('gain').textContent, '+160')
  assert.equal($('winBonus').textContent, 'WINNER 制胜球 +30')
  assert.equal($('winBonus').hidden, false)
  assert.deepEqual(match.breakdown, {
    basePoints: 200,
    comboBonus: 240,
    doubleBonus: 120,
    winnerBonus: 30,
  })
  assert.equal(match.score, 590)
  assert.equal($('chaseGap').textContent, '超过 10 分！')
  const highlightedUntil = challenge.race.flashUntil
  until(() => match.phase === 'intro')
  assert.equal(match.winners, 1)
  assert.equal(match.rivalry.current.stage, 1)
  assert.equal($('award').hidden, false)
  const other = match.rivalry.current
  assert.equal($('multi').textContent, '×4')
  assert(!ball.visible && !match.flight)
  assert.equal(emit, 1)
  tick(0.45)
  pauseGame()
  let t = match.time
  for (let i = 1; i <= 180; i++) frame(i * 16)
  assert.equal(t, match.time)
  closeDialog()
  assert.equal(challenge.race.flashUntil, highlightedUntil)
  assert.equal(match.rivalry.current, other)
  shoot()
  assert.equal(match.freeSwing, -5)
  until(() => match.phase === 'feed')
  assert(match.time - match.phaseStart < 0.01)
  assert(match.time - t >= 1.04 && match.time - t < 1.07)
  assert.equal($('award').hidden, true)
  assert.equal($('shotNo').textContent, '第 11 球')
  until(() => match.phase === 'receive')
  assert.equal(challenge.race.friend.score, 580)
  assert.equal($('chaseGap').textContent, '领先 10 分')
  assert.equal(emit, 2)
  assert.equal(match.score - prev, 190)
  assert.equal(match.hits, 10)
  hit()
  until(() => match.phase === 'receive')
  shoot()
  until(() => app.state === 'end')
  let log = record()
  assert.equal(log.stages[0].passed, 1)
  assert.equal(log.stages[1].missRates[1], 1)
  assert.equal(log.recent.length, 2)
  console.log('PASS 9/10, winner once, no double feed, 1.5s active time, pause, retry, miss telemetry')
  challenge.race = raceSnapshot(null, [], 0, false)
  app.play = true
  app.view = ''
  app.state = 'match'
  challenge.matchUpload.shots = []
  resetGame()
  hud()
  assert.equal(match.hits, 0)
  assert.equal(match.rivalry.current.base, 0)
  assert.equal(match.score, 0)
  assert.deepEqual(match.breakdown, { basePoints: 0, comboBonus: 0, doubleBonus: 0, winnerBonus: 0 })
  const ids = new Set([match.rivalry.current.id])
  for (let i = 1; i <= 125; i++) {
    hit()
    assert.equal(match.flight.gold, i % 5 === 0)
    assert.equal($('award').hidden, false)
    assert.equal($('formula').hidden, i <= 3)
    assert.equal($('comboTerm').textContent, '×' + Math.min(5, Math.ceil(i / 3)) + ' 连击')
    assert.equal($('doubleTerm').textContent, i % 5 === 0 ? '×2 双倍' : '')
    if ([1, 5, 10, 15].includes(i))
      assert.equal($('gain').textContent, { 1: '+20', 5: '+80', 10: '+160', 15: '+200' }[i])
    if (i % 5 === 4) assert.equal($('gold').textContent, '🔥 下球双倍 ×2')
    assert.equal(
      Object.values(match.breakdown).reduce((a, b) => a + b),
      match.score
    )
    if (i % 10 === 0) {
      until(() => match.phase === 'intro')
      let r = match.rivalry.current
      assert.equal(r.stage, i / 10)
      const expected = { style: {} }
      portrait(expected, rivalPortraits[r.id])
      for (const id of ['rivalFace', 'arrivalRival', 'finalRival']) {
        assert.equal($(id).style.backgroundImage, expected.style.backgroundImage)
        assert.equal($(id).style.backgroundPosition, expected.style.backgroundPosition)
      }
      assert.equal($('arrivalPlayerName').textContent, profile.currentName)
      if (i <= 100) assert(!ids.has(r.id))
      ids.add(r.id)
      assert(!match.flight && !ball.visible)
      let count = emit
      until(() => match.phase === 'receive')
      assert.equal(emit, count + 1)
    }
  }
  assert.equal(challenge.matchUpload.shots.length, 125)
  assert.equal(
    match.score,
    challenge.matchUpload.shots.reduce(
      (sum, q, i) =>
        sum +
        [10, 15, 20][q % 3] * Math.min(5, 1 + Math.floor(i / 3)) * (i % 5 === 4 ? 2 : 1) +
        (q >= 3 ? 30 : 0),
      0
    )
  )
  assert.equal(match.winners, 0)
  assert.equal($('multi').textContent, '×5')
  assert.equal(match.rivalry.current.base, 120)
  assert.equal($('rivalCount').textContent, '5/10')
  assert(record().recent.filter((x) => x.outcome === 'pass').length === 13)
  console.log('PASS long streak 125; every ten changes; final pool rotates; restart clean')
  // A local round has no encoded upload to reconstruct scores from.
  challenge.matchUpload = null
  for (language.locale = 0; language.locale < 3; language.locale++) {
    resetGame()
    hud()
    for (const [timing, quality, offset, value] of [
      [0.15, 0, 'swungEarly', 10],
      [0.8, 1, 'swungLate', 15],
      [0.64, 2, null, 20],
      [0.45, 1, 'swungEarly', 30],
      [0.12, 0, 'swungEarly', 40],
    ]) {
      until(() => match.phase === 'receive' && match.flight.bounced)
      assert.equal($('award').hidden, true)
      assert.equal(match.flight.gold, match.hits === 4)
      until(() => match.time - match.flight.started >= match.flight.pre + match.flight.post * timing)
      shoot(1)
      until(() => match.phase === 'return')
      until(() => match.flight.bounced)
      match.flight.beaten = match.hits === 4
      assert.equal($('grade').textContent, tr(['normal', 'good', 'perfect'][quality]))
      assert.equal($('swingOffset').textContent, offset ? tr(offset) : '')
      assert.equal($('gain').textContent, '+' + value)
    }
    assert.equal(match.score, 145)
    assert.deepEqual(match.breakdown, {
      basePoints: 70,
      comboBonus: 25,
      doubleBonus: 20,
      winnerBonus: 30,
    })
  }
  language.locale = 0
  console.log(
    'PASS scoring factors, bonus timing, double-ball forecast, local mixed shots and three languages'
  )
  // Exercise press/release, flight and scoring together with a controlled simulation clock.
  function powerRound() {
    app.state = 'match'
    app.view = ''
    app.play = true
    app.lastFrame = 0
    challenge.matchUpload = { shots: [] }
    challenge.race = raceSnapshot(null, [], 0, false)
    resetGame()
    hud()
    until(() => match.phase === 'receive')
  }
  function goTo(at) {
    assert(at >= match.time - 0.00001)
    while (at - match.time > 0.009) tick(1 / 120)
    tick(Math.max(0, at - match.time))
  }
  function moment(progress) {
    return match.flight.started + match.flight.pre + match.flight.post * progress
  }
  function holdFor(ms, progress) {
    const at = moment(progress)
    goTo(at - ms / 1000)
    const down = match.time * 1000
    assert(startPress('space', 0, down))
    goTo(at)
    releasePress('space', down + ms)
    assert(!match.press)
  }
  assert.deepEqual(
    [0, 149, 150, 239, 240, 559, 560, 719, 720, 800, 801].map(powerBand),
    [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4]
  )
  assert.equal(beyondLine(-11.885), false)
  assert.equal(beyondLine(-11.885 - radius), false)
  assert.equal(beyondLine(-11.885 - radius - 0.0001), true)
  for (const ms of [719, 720, 800, 801]) {
    for (const q of [0, 1, 2]) {
      powerRound()
      const initial = samples.length
      holdFor(ms, [0.2, 0.48, 0.64][q])
      assert.equal(match.flight.input.quality, q)
      assert.equal(match.flight.input.band, powerBand(ms))
      until(() => match.phase === 'return')
      const out = ms > 800 ? q !== 2 : ms >= 720 && q === 0
      assert.equal(match.flight.long, out)
      assert.equal(match.score, 0)
      assert.equal(challenge.matchUpload.shots.length, 0)
      assert.equal(samples.length, initial)
      positionBall(match.flight, match.flight.pre)
      assert.equal(ball.position.z, match.flight.landing.z)
      assert.equal(ball.position.x, match.flight.landing.x)
      assert.equal(beyondLine(ball.position.z), out)
      until(() => match.flight.bounced)
      assert.equal(samples.length, initial + 1)
      assert.equal(samples.at(-1), !out)
      assert.equal(match.phase, out ? 'out' : 'return')
      assert.equal(match.score, out ? 0 : [10, 15, 20][q])
      assert.equal(match.hits, out ? 0 : 1)
      assert.deepEqual(challenge.matchUpload.shots, out ? [] : [q])
      if (out) {
        assert.equal(match.flight.beaten, false)
        assert.equal(match.missAdvice, ms === 801 ? 'outOver' : 'outEarly')
        assert.equal($('outCall').hidden, false)
        tick(0.79)
        assert.equal(match.phase, 'out')
        tick(0.02)
        assert.equal(app.state, 'end')
        assert.equal(samples.length, initial + 1)
      } else {
        if (ms > 800) assert.equal($('grade').textContent, tr('rescued'))
        match.flight.beaten = false
        positionBall(match.flight, match.flight.duration)
        assert(beyondLine(ball.position.z))
        until(() => match.phase === 'receive')
        assert.equal(match.hits, 1)
      }
    }
  }
  for (let q = 0; q <= 2; q++) {
    let lastDepth = 0,
      lastDuration = 2
    for (let band = 0; band <= 3; band++) {
      const plan = returnPlan(q, band)
      if (plan.longDepth) continue
      const span = plan.pre + plan.post * plan.drag,
        depth = (24.8 * plan.pre) / span - 12.4
      assert(depth > lastDepth && plan.pre + plan.post < lastDuration)
      lastDuration = plan.pre + plan.post
      lastDepth = depth
      for (const z0 of [12.4, 10.05]) {
        const net = (z0 * span) / (z0 + 12.4)
        assert(mix(0.89, radius, net / plan.pre) + 4.905 * net * (plan.pre - net) > 1.04)
      }
    }
  }
  const save = returnPlan(2, 4),
    blue = returnPlan(2, 1)
  for (const key of ['pre', 'post', 'drag']) assert.equal(save[key], blue[key])
  console.log(
    'PASS 719/720/800/801 ms × 3 timings, net clearance, depth, line contact, long and rebound'
  )
  powerRound()
  goTo(moment(0.18))
  startPress(1, 1, match.time * 1000)
  const pressTime = match.time * 1000
  goTo(moment(0.55))
  releasePress(1, pressTime + 149)
  assert.equal(match.flight.input.quality, 0)
  assert.equal(match.flight.input.band, 0)
  powerRound()
  holdFor(150, 0.64)
  assert.equal(match.flight.input.quality, 2)
  powerRound()
  holdFor(730, 0.16)
  assert.equal(match.flight.input.band, 3)
  holdFor(30, 0.69)
  assert.equal(match.flight.input.band, 0)
  until(() => match.phase === 'return' && match.flight.bounced)
  assert.equal(match.hits, 1)
  powerRound()
  holdFor(440, -0.2)
  assert(!match.flight.input && match.flight.practice)
  goTo(moment(0.8))
  startPress(2, 0, match.time * 1000)
  until(() => match.phase === 'return')
  assert.equal(match.flight.shot.band, 0)
  assert(!match.press)
  powerRound()
  startPress(2, 0, match.time * 1000)
  tick(0.42)
  assert.equal($('charge').hidden, false)
  assert(!startPress(3, 0, match.time * 1000))
  cancelPress(3)
  assert(match.press)
  cancelPress(2)
  assert(!match.press && !match.flight.input && !match.flight.practice)
  startPress(4, 0, match.time * 1000)
  tick(0.25)
  pauseGame()
  assert(!match.press && $('charge').hidden)
  closeDialog()
  releasePress(4, match.time * 1000 + 9999)
  assert(!match.flight.input && !match.flight.practice)
  holdFor(240, 0.64)
  assert.equal(match.flight.input.band, 1)
  powerRound()
  startPress('space', 0, match.time * 1000)
  until(() => match.phase === 'miss')
  assert.equal(match.missAdvice, 'holdAdvice')
  assert(!match.press)
  assert.equal(match.score, 0)
  console.log(
    'PASS tap vs hold, last moment tap, replacement, air swings, pause, cancellation and unreleased miss'
  )
  for (const n of [5, 10]) {
    powerRound()
    for (let i = 1; i < n; i++) {
      hit()
      until(() => match.phase === 'receive')
    }
    const prev = match.score,
      ledger = JSON.stringify(match.breakdown),
      ai = match.rivalry.current,
      attempts = samples.length
    challenge.race = raceSnapshot({ name: 'Mia', score: prev + 1 }, [], 0, false)
    updateChase()
    holdFor(754, 0.96)
    until(() => match.phase === 'return')
    assert(match.flight.gold && match.flight.long)
    until(() => app.state === 'end')
    assert.equal(match.missAdvice, 'outLate')
    assert.equal(match.score, prev)
    assert.equal(match.hits, n - 1)
    assert.equal(match.perfects, n - 1)
    assert.equal(match.winners, 0)
    assert.equal(challenge.race.won, false)
    assert.equal(match.rivalry.current, ai)
    assert.equal(JSON.stringify(match.breakdown), ledger)
    assert.equal(challenge.matchUpload.shots.length, n - 1)
    assert.equal(samples.length, attempts + 1)
  }
  console.log('PASS no bonus, winner, extra upload, chase or opponent change on long shots 5 and 10')
  powerRound()
  challenge.race = raceSnapshot({ name: 'Mia', score: 321 }, [], 0, false)
  for (const q of [2, 2, 2, 0, 0, 0, 2, 2, 2]) {
    goTo(moment(q === 2 ? 0.64 : 0.15))
    shoot(1)
    until(() => match.phase === 'return')
    match.flight.beaten = false
    until(() => match.phase === 'receive')
  }
  assert.equal(match.score, 320)
  holdFor(720, 0.18)
  until(() => app.state === 'end')
  assert.deepEqual([match.hits, match.score, match.winners, challenge.race.won], [9, 320, 0, false])
  assert.equal(challenge.matchUpload.shots.join(''), '222000222')
  assert.equal(
    Object.values(match.breakdown).reduce((a, b) => a + b),
    320
  )
  powerRound()
  const contact = match.flight.started + match.flight.duration
  goTo(contact - 0.01)
  app.lastFrame = 5000
  startPress(10, 0, 5002)
  releasePress(10, 5017)
  assert(!match.press && match.flight.input?.band === 0)
  app.lastFrame = 0
  until(() => match.phase === 'return' && match.flight.bounced)
  assert.equal(match.hits, 1)
  console.log('PASS 320-point run with a long tenth shot, and release across a frame boundary')
  for (let type of [
    'drop',
    'speed',
    'kick',
    'counter',
    'switch',
    'flat',
    'alternate',
    'surge',
    'serve',
  ]) {
    let r = { stage: 6, type, variation: 0, base: 60 }
    match.rivalry.current = r
    match.hits = 61
    for (let scale of [0.58, 1, 1.62]) {
      profile.skill.scale = scale
      match.actors[0].x = 0
      match.actors[1].x = 0
      match.actors[1].hand = 1
      aiStrike(false)
      assert(match.flight.post >= 0.207 && match.flight.post <= 0.49)
      assert(match.flight.duration >= 1.057)
      positionBall(match.flight, match.flight.pre)
      assert(Math.abs(ball.position.y - radius) < 0.00001)
      if (type === 'drop') assert(match.flight.z1 < 11)
      if (type === 'kick') assert(match.flight.y1 > 1.3)
      if (type === 'speed') assert(match.flight.pre < 0.9)
    }
  }
  app.state = 'tour'
  resetGame()
  for (let i = 0; i < 15000; i++) tick(1 / 120)
  assert.equal(match.hits, 0)
  assert(!match.rivalry)
  assert.equal(match.score, 0)
  console.log('PASS shot patterns, adaptive window bounds, arena tour isolation')
  for (let stage = 0; stage < 7; stage++) {
    for (const { id, type } of lineups[stage]) {
      for (let n = 0; n < 10; n++) {
        for (const post of [0.207, 0.49]) {
          const p = delivery({ type, stage, variation: 0 }, n, n === 0, 1.04)
          const tNet = (12.4 * (p.pre + p.drag * post)) / (24.8 - p.step)
          const yNet = mix(1.01, radius, tNet / p.pre) + 4.905 * tNet * (p.pre - tNet)
          assert(yNet >= 1.04, id + ' net clearance ' + yNet)
          const zBounce = mix(-12.4, 12.4 - p.step, p.pre / (p.pre + p.drag * post))
          assert(zBounce > 0 && zBounce < 11.89, id + ' bounce ' + zBounce)
        }
      }
    }
  }
  console.log('PASS all profiles clear the net and bounce in court')
})
