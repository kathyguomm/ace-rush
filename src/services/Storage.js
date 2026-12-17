import { gameId, nick } from './Profile.js'
import { profile, app } from '../core/State.js'
import { $, fmt } from '../ui/dom.js'
import { loadSkill, report } from '../gameplay/Difficulty.js'

export function scoresFor(mode = app.mode) {
  return mode === 'master' ? profile.master : profile
}
function boardKey(mode) {
  return gameId + (mode === 'master' ? '-master' : '-adaptive')
}

function readData() {
  try {
    let name
    for (const mode of ['master', 'casual']) {
      const data = JSON.parse(localStorage.getItem(boardKey(mode)) || '{}')
      const store = scoresFor(mode)
      store.scores = Array.isArray(data.top) ? data.top : []
      store.bests = data.bests || {}
      name = data.name ?? name
    }
    name = localStorage.getItem(gameId + '-name') || name
    if (name == null) {
      const prev = 'ace-rush-rally-v2'
      const key = prev + (localStorage.getItem(prev + '-mode') === 'fixed' ? '-fixed' : '-adaptive')
      name = JSON.parse(localStorage.getItem(key) || '{}').name
    }
    if (typeof name === 'string' && name !== '玩家 1') $('name').value = name
  } catch {
    profile.persist = false
  }
}
function saveData(mode = app.mode) {
  const store = scoresFor(mode)
  try {
    localStorage.setItem(
      boardKey(mode),
      JSON.stringify({ top: store.scores, bests: store.bests, name: profile.currentName })
    )
    localStorage.setItem(gameId + '-name', profile.currentName)
  } catch {
    profile.persist = false
  }
}

function record(mode = app.mode) {
  return scoresFor(mode).bests['@' + nick()] || 0
}
function refreshRecord() {
  loadSkill()
  $('recent').textContent = report()
  $('record').textContent = fmt(record())
}
readData()
$('name').oninput = refreshRecord

export { refreshRecord, record, saveData, readData }
