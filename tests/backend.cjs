// Node 24. Run the actual API handler and migrations against a throwaway SQLite database.
const { DatabaseSync } = require('node:sqlite'),
  { registerHooks } = require('node:module')
const { applyReturn, applyWinner } = require('../src/gameplay/Scoring.js')
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const root = path.resolve(__dirname, '../../ace-rush-scores')
const sql = new DatabaseSync(':memory:')
for (const file of fs
  .readdirSync(root + '/drizzle')
  .filter((f) => f.endsWith('.sql'))
  .sort())
  sql.exec(fs.readFileSync(root + '/drizzle/' + file, 'utf8'))
const DB = {
  prepare(query) {
    const s = sql.prepare(query)
    return {
      args: [],
      bind(...values) {
        this.args = values
        return this
      },
      first() {
        return s.get(...this.args)
      },
      all() {
        return { results: s.all(...this.args) }
      },
      run() {
        return { meta: s.run(...this.args) }
      },
      execute() {
        return s.columns().length ? this.all() : this.run()
      },
    }
  },
  batch(statements) {
    sql.exec('BEGIN')
    try {
      const r = statements.map((s) => s.execute())
      sql.exec('COMMIT')
      return r
    } catch (e) {
      sql.exec('ROLLBACK')
      throw e
    }
  },
}
// Load the real route with a local stand-in for the Cloudflare binding.
globalThis.testRallyEnv = { DB }
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers')
      return { url: 'data:text/javascript,export const env=globalThis.testRallyEnv', shortCircuit: true }
    return nextResolve(specifier, context)
  },
})
const { POST, GET } = require(root + '/app/api/rally/route.ts')
hooks.deregister()
delete globalThis.testRallyEnv
const A = 'a'.repeat(64),
  B = 'b'.repeat(64),
  name = '小林'
async function api(key, op, inputs = {}, status = 200) {
  const resp = await POST(
    new Request('https://example.org/api/rally', {
      method: 'POST',
      body: JSON.stringify({ key, name, op, ...inputs }),
    })
  )
  const body = await resp.json()
  assert.equal(resp.status, status, JSON.stringify(body))
  return body
}
async function play(key, shots, who = name) {
  const { ticket } = await api(key, 'start', { name: who })
  sql.exec('UPDATE rallies SET started=started-180000')
  const input = { ticket, shots, name: who, score: 999999 }
  const result = await api(key, 'finish', input)
  await api(key, 'finish', input, 409)
  return result.me
}
module.exports = { POST, GET, api, play, A, B, sql }
if (require.main === module)
  (async () => {
    assert.equal((await api(A, 'board')).top.length, 0)
    await api(A, 'invite', {}, 404)
    assert.equal((await play(A, '11112')).score, 155)
    assert.equal((await play(A, '0')).score, 155)
    const { invite } = await api(A, 'invite')
    assert.match(invite.id, /^[a-f0-9]{32}$/)
    const id = invite.id
    assert.equal((await api(A, 'invite')).invite.id, id)
    const resolve = async (key) => (await api(key, 'resolve', { id })).target
    assert.equal((await resolve(A)).mine, 1)
    assert.equal((await resolve(B)).mine, 0)
    await play(B, '222222')
    const reply = (await api(B, 'invite')).invite
    assert.equal((await api(A, 'resolve', { id: reply.id })).target.score, 220)
    for (let i = 0; i < 35; i++) await play(B, '222222', 'rival' + i)
    assert.equal((await api(A, 'board')).me.rank, 37)
    const first = await resolve(B)
    assert.equal(first.score, 155)
    assert(first.tag && first.tag !== reply.tag)
    assert.deepEqual(Object.keys(first).sort(), [
      'gameMode',
      'hits',
      'initial',
      'mine',
      'name',
      'score',
      'tag',
    ])
    await play(A, '222225')
    assert.equal((await resolve(B)).score, 250)
    assert.equal((await resolve(B)).initial, 155)
    assert.equal(first.score, 155)
    const newer = (await api(A, 'invite')).invite
    assert.notEqual(newer.id, id)
    await api(B, 'revoke', { id }, 404)
    await api(A, 'revoke', { id })
    await api(B, 'resolve', { id }, 404)
    assert.equal((await api(A, 'links')).links.length, 1)
    assert.equal((await api(B, 'resolve', { id: newer.id })).target.score, 250)
    await api(A, 'metric', { mode: 'friend', event: 'accept' })
    await api(B, 'metric', { mode: 'other', event: 'bad' }, 400)
    assert.equal(first.gameMode, 'casual')
    const master = { gameMode: 'master' }
    assert.deepEqual((await api(A, 'board', master)).top, [])
    await api(A, 'start', { gameMode: 'invalid' }, 400)
    const duel = { name: 'Mia' }
    const round = await api(A, 'start', { ...duel, ...master })
    sql.exec('UPDATE rallies SET started=started-180000')
    const submit = { ...duel, ticket: round.ticket, shots: '11111' }
    await api(A, 'finish', submit, 409)
    const score = await api(A, 'finish', { ...submit, ...master })
    assert.equal(score.me.rank, 1)
    assert.equal(score.me.score, 135)
    const match = await api(A, 'start', { ...duel, ...master })
    sql.exec('UPDATE rallies SET started=started-180000')
    const updated = await api(A, 'finish', {
      ...submit,
      ...master,
      ticket: match.ticket,
      shots: '21121',
    })
    assert.equal(updated.me.score, 150)
    const invitation = (await api(A, 'invite', { ...duel, ...master })).invite
    assert.equal(invitation.gameMode, 'master')
    await api(B, 'resolve', { id: invitation.id }, 409)
    const target = (await api(B, 'resolve', { id: invitation.id, supportsMaster: true })).target
    assert.equal(target.score, 150)
    assert.equal(target.gameMode, 'master')
    assert.equal((await play(A, '22222', 'Mia')).score, 180)
    assert.equal((await play(A, '222122', 'Mia')).score, 210)
    assert.equal((await api(A, 'board', { ...duel, ...master })).me.score, 150)
    assert.equal((await api(A, 'links', master)).links.length, 1)
    assert.equal((await api(A, 'links')).links.length, 1)
    const publicMaster = await GET(new Request('https://example.org/api/rally?gameMode=master'))
    assert.deepEqual(
      (await publicMaster.json()).top.map((r) => r.score),
      [150]
    )
    console.log('PASS separate leaderboards, invitations, one-use mode-bound tickets and legacy records')
    const C = 'c'.repeat(64)
    await play(C, '22', 'Amy')
    await play(C, '0000', 'Ben')
    const same = await play(C, '111', 'Chris')
    assert(same.score === 45)
    assert(
      (await api(C, 'board', { name: 'Ben' })).me.rank < (await api(C, 'board', { name: 'Amy' })).me.rank
    )
    const longTenth = await play(C, '222000222', 'Power')
    assert.equal(longTenth.score, 320)
    assert.equal(longTenth.hits, 9)
    // Exercise every tag at each combo threshold and double-shot position.
    for (let offset = 0; offset < 6; offset++) {
      const round = {
        score: 0,
        hits: 0,
        winners: 0,
        perfects: 0,
        breakdown: { basePoints: 0, comboBonus: 0, doubleBonus: 0, winnerBonus: 0 },
      }
      let shots = ''
      for (let i = 0; i < 30; i++) {
        const tag = (i + offset) % 6
        shots += tag
        applyReturn(round, tag % 3)
        if (tag >= 3) applyWinner(round)
        const server = await play(C, shots, 'Parity' + offset)
        assert.equal(round.score, server.score, shots)
        assert.equal(round.hits, server.hits, shots)
      }
    }
    console.log('PASS browser / real API parity for 180 shot sequences')
    console.log(
      'PASS two profiles, #37, changing best, same name, equal points, revoke, duplicate submission and counters'
    )
  })().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
