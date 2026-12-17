import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fakeBrowser, fakeCourt } from './environment.js'
import { app, challenge, match, profile } from '../src/core/State.js'
import { language, tr } from '../src/services/i18n.js'

const $ = fakeBrowser()
fakeCourt()
const { result, renderFinish } = await import('../src/ui/Result.js')
const { closeDialog } = await import('../src/ui/Dialogs.js')
const { openMatch, sendMatch } = await import('../src/services/Upload.js')

function setup(mode = 'casual') {
  Object.assign(app, { state: 'end', mode })
  Object.assign(match, {
    mode,
    score: 2910,
    hits: 36,
    before: 3240,
    breakdown: { basePoints: 535, comboBonus: 1725, doubleBonus: 500, winnerBonus: 150 },
  })
  profile.skill = { history: [] }
  challenge.race = { mode: 'normal' }
  challenge.matchUpload = null
  language.locale = 0
}

test('Recap shows the last score and the server rank, keeping stats in a separate view', () => {
  setup()
  for (const locale of [0, 1, 2]) {
    language.locale = locale
    challenge.matchUpload = { me: { rank: 12, score: 3240 } }
    result()
    assert.equal($('title').textContent, tr('rallyScore'))
    assert.equal($('result').textContent, '2,910')
    assert.equal($('sharedStatus').textContent, tr('sharedRank', 12))
    assert.equal($('rankLabel').textContent, tr('casualRank'))
    assert.equal($('primary').textContent, tr('replay'))
    assert.equal($('inviteFriend').hidden, false)
    assert.equal($('home').hidden, false)
    for (const id of ['kicker', 'finalPair', 'stats', 'ledger', 'summary', 'raceOutcome']) {
      assert.equal($(id).hidden, true, id)
    }
    $('secondary').onclick()
    assert.equal(app.view, 'details')
    assert.equal($('finishScore').hidden, true)
    assert.equal($('ledger').hidden, false)
    assert.match($('ledger').innerHTML, /1,725/)
    assert.equal($('personalBest').textContent, '3,240')
    closeDialog()
    assert.equal(app.view, 'end')
    assert.equal($('ledger').hidden, true)
    assert.equal($('finishScore').hidden, false)
  }
})

test('No fabricated rank for private, pending, offline, unranked or malformed responses', async () => {
  setup('master')
  result()
  assert.equal($('rankLabel').textContent, tr('masterRank'))
  assert.equal($('sharedStatus').textContent, tr('localOnly'))
  assert.equal($('home').hidden, false)
  $('shareScore').checked = true
  for (const [me, expected] of [
    [null, 'unranked'],
    [{ rank: 0 }, 'notSent'],
    ['offline', 'notSent'],
    [{ rank: 11, score: 3275 }, 'sharedRank'],
  ]) {
    globalThis.fetch = async (_, init) => {
      const { op, gameMode } = JSON.parse(init.body)
      assert.equal(gameMode, 'master')
      if (me === 'offline') throw Error('offline')
      return {
        ok: true,
        json: async () => ({ gameMode, top: [], ticket: 'ok', me: op === 'board' ? me : null }),
      }
    }
    match.score = 0
    match.hits = 0
    openMatch(false)
    result()
    assert.equal($('sharedStatus').textContent, tr('syncing'))
    assert.equal($('home').hidden, false)
    assert.equal($('inviteFriend').hidden, true)
    await sendMatch(challenge.matchUpload)
    renderFinish()
    assert.equal($('result').textContent, '0')
    assert.equal($('sharedStatus').textContent, tr(expected, 11))
    assert.equal($('inviteFriend').hidden, expected !== 'sharedRank')
    assert.equal($('home').hidden, false)
  }
})

test('Opening a different leaderboard never replaces the rank for the completed match', async () => {
  setup()
  const { loadBoard } = await import('../src/ui/Leaderboard.js')
  $('name').value = profile.knownProfile = 'Demo'
  challenge.matchUpload = { gameMode: 'casual', name: 'Demo', me: { rank: 12, score: 3240 } }
  globalThis.fetch = async (_, init) => {
    const { gameMode } = JSON.parse(init.body)
    return {
      ok: true,
      json: async () => ({
        gameMode,
        top: [],
        me: { rank: gameMode === 'master' ? 3 : 14, score: 3240, hits: 36, name: 'Demo' },
      }),
    }
  }
  result()
  $('rankLink').onclick()
  assert.equal(app.view, 'rank')
  assert.equal($('home').hidden, true)
  await loadBoard()
  challenge.boardMode = 'master'
  await loadBoard()
  closeDialog()
  assert.equal(app.view, 'end')
  assert.equal($('result').textContent, '2,910')
  assert.equal($('sharedStatus').textContent, tr('sharedRank', 14))
  assert.equal($('home').hidden, false)
})
