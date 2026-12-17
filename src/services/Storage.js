import { gameId, nick } from './Profile.js'
import { profile } from '../core/State.js'
import { $, fmt } from '../ui/dom.js'
import { loadSkill, report } from '../gameplay/Difficulty.js'

function boardKey() {
  return gameId + '-adaptive'
}

function readData() {
  try {
    const data = JSON.parse(localStorage.getItem(boardKey()) || '{}')
    profile.scores = Array.isArray(data.top) ? data.top : []
    profile.bests = data.bests || {}
    let name = data.name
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
function saveData() {
  try {
    localStorage.setItem(
      boardKey(),
      JSON.stringify({ top: profile.scores, bests: profile.bests, name: profile.currentName })
    )
  } catch {
    profile.persist = false
  }
}

function record() {
  return profile.bests['@' + nick()] || 0
}
function refreshRecord() {
  loadSkill()
  $('recent').textContent = report()
  $('record').textContent = fmt(record())
}
readData()
$('name').oninput = refreshRecord

export { refreshRecord, record, saveData, readData }
