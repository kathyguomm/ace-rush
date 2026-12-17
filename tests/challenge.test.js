import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { fakeBrowser } from './environment.js'
import { app, challenge, profile } from '../src/core/State.js'
const $ = fakeBrowser()
const code = '9'.repeat(32),
  name = 'Mia'
location.search = '?challenge=' + code
let requestedMode
let requests = [],
  events = [],
  gotLocal,
  openedRounds = 0,
  latest = 145,
  fault,
  own = false,
  copied
const beginRound = (local) => {
  app.state = 'match'
  gotLocal = local
  openedRounds++
}
const goHome = () => {
  app.state = 'home'
  app.view = ''
  challenge.race = null
}
mock.module('../src/core/Game.js', { exports: { goHome, beginRound } })
mock.module('../src/services/Storage.js', { exports: { record: () => 40, refreshRecord() {} } })
$('name').value = name
challenge.matchUpload = { me: { score: 215 }, name }
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: async (txt) => {
      copied = txt
    },
  },
})
$('shareScore').checked = true
globalThis.fetch = async (url, init) => {
  const payload = JSON.parse(init.body)
  if (payload.op === 'metric') {
    events.push(payload)
    return { ok: true }
  }
  const data = await askBoard(payload)
  return { ok: true, json: () => data }
}
const askBoard = async (payload) => {
  requests.push(payload)
  if (fault) throw Object.assign(Error(), { status: fault })
  if (payload?.op === 'resolve')
    return {
      target: { gameMode: requestedMode, name: '小林', initial: 145, score: latest, hits: 5, mine: own },
    }
  if (payload?.op === 'invite') return { invite: { name, score: 215, hits: 6, id: code } }
  return {
    top: [
      { name, score: 20, mine: true },
      { name: 'Bo', score: 150 },
    ],
  }
}

const { raceAt } = await import('../src/social/FriendChase.js')
const { startRound, loadInvite } = await import('../src/social/Challenges.js')
await import('../src/social/Share.js')
test('Challenge lifecycle', async () => {
  await loadInvite()
  assert.equal($('startText').textContent, '挑战小林')
  await Promise.all([startRound(), startRound()])
  assert.equal(openedRounds, 1)
  latest = 165
  assert.equal(challenge.race.friend.score, 145)
  app.state = 'end'
  app.view = 'end'
  await startRound()
  assert.equal(challenge.race.friend.score, 165)
  challenge.race.won = true
  await $('inviteFriend').onclick()
  await $('copyLink').onclick()
  assert.equal(copied, 'https://kathyguomm.github.io/ace-rush/?challenge=' + code)
  assert.equal(events.filter((e) => e.event === 'send').length, 1)
  app.state = 'end'
  app.view = 'end'
  fault = 404
  await startRound()
  assert.equal(app.state, 'home')
  assert.equal(challenge.linkState, 'invalidRace')
  fault = null
  await startRound()
  assert.equal(challenge.race.friend, null)
  assert.equal(challenge.race.top[0].score, 150)
  goHome()
  fault = 503
  await loadInvite()
  assert.equal(challenge.linkState, 'noRace')
  await startRound()
  assert(gotLocal && !challenge.race.friend)
  goHome()
  fault = null
  own = true
  await loadInvite()
  await startRound()
  assert.equal(raceAt(challenge.race, 0).kind, 'ownRace')
  goHome()
  own = false
  await loadInvite()
  latest = 180
  await startRound()
  assert.equal(app.state, 'home')
  assert.equal(challenge.preview.score, 180)
  await startRound()
  assert.equal(challenge.race.friend.score, 180)
  assert.equal(events.filter((e) => e.event === 'accept').length, 1)
  assert(events.every((e) => !e.key && !e.name && !e.id))
  console.log(
    'PASS replay refresh, mid-round lock, copy format, revoked, offline, own link and double tap'
  )
})

test('A desktop may leave a master challenge but never beat its target in casual', async () => {
  goHome()
  requestedMode = 'master'
  latest = 180
  await loadInvite()
  assert.equal(app.mode, 'master')
  assert.match($('raceTarget').textContent, /大师/)
  assert.equal($('copyIncoming').hidden, false)
  const before = events.filter((e) => e.event === 'accept').length
  await startRound()
  assert.equal(app.mode, 'casual')
  assert.equal(challenge.race.friend, null)
  assert.notEqual(raceAt(challenge.race, 210).kind, 'friend')
  assert.equal(events.filter((e) => e.event === 'accept').length, before)
})
