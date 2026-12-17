import { $ } from '../ui/dom.js'

const gameId = 'ace-rush-rally-v3'

function nick() {
  return $('name').value.trim().slice(0, 12) || '玩家 1'
}

export { gameId, nick }
