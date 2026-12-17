import { $, fmt } from '../ui/dom.js'
import { tr } from '../services/i18n.js'
import { askBoard, measure } from '../services/API.js'
import { challenge, match } from '../core/State.js'
import { renderInvite } from './Challenges.js'
import { rivalLabel } from './FriendChase.js'

const sharePanel = $('inviteDialog')
let outgoing = null,
  shareSeq = 0
function openPanel(manage) {
  const seq = ++shareSeq
  outgoing = null
  $('inviteTitle').textContent = tr(manage ? 'myLinks' : 'invite')
  $('shareInfo').hidden = manage
  $('sharedLinks').hidden = !manage
  $('sharedLinks').replaceChildren()
  $('shareTools').hidden = $('copyField').hidden = true
  $('shareMessage').textContent = tr('waiting')
  $('closeInvite').setAttribute('aria-label', tr('close'))
  sharePanel.showModal()
  return seq
}
function addRevoke(container, id) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = tr('revoke')
  let armed = false
  button.onclick = async () => {
    if (!armed) {
      armed = true
      button.textContent = tr('confirmRevoke')
      return
    }
    const seq = shareSeq
    button.disabled = true
    try {
      await askBoard({ op: 'revoke', id })
      if (seq !== shareSeq) return
      if (challenge.incoming === id) {
        challenge.preview = null
        challenge.linkState = 'invalidRace'
        renderInvite()
      }
      if (outgoing?.id === id) {
        outgoing = null
        $('shareTools').hidden = $('copyField').hidden = true
      } else container.remove()
      $('shareMessage').textContent = tr('revoked')
    } catch {
      if (seq === shareSeq) $('shareMessage').textContent = tr('cannotRace')
      button.disabled = false
    }
  }
  container.append(button)
}
$('myLinks').onclick = async () => {
  const seq = openPanel(true)
  try {
    const { links } = await askBoard({ op: 'links', gameMode: challenge.boardMode })
    if (seq !== shareSeq) return
    $('shareMessage').textContent = links.length ? '' : tr('noLinks')
    for (const item of links) {
      const row = document.createElement('div'),
        label = document.createElement('span')
      label.textContent =
        tr(item.gameMode || 'casual') +
        ' · ' +
        rivalLabel(item) +
        ' · ' +
        tr('pts', fmt(item.initial)) +
        ' · #' +
        item.id.slice(-5)
      row.append(label)
      addRevoke(row, item.id)
      $('sharedLinks').append(row)
    }
  } catch {
    if (seq === shareSeq) $('shareMessage').textContent = tr('cannotRace')
  }
}
$('inviteFriend').onclick = async () => {
  if (!challenge.matchUpload?.me || !$('shareScore').checked) return
  const seq = openPanel(false)
  try {
    const gameMode = challenge.matchUpload.gameMode || 'casual'
    const { invite } = await askBoard({ op: 'invite', gameMode, name: challenge.matchUpload.name })
    if (seq !== shareSeq) return
    if (!invite || (invite.gameMode || 'casual') !== gameMode || !/^[a-f0-9]{32}$/.test(invite.id))
      throw Error('invite')
    outgoing = { ...invite, url: 'https://kathyguomm.github.io/ace-rush/?challenge=' + invite.id }
    $('shareMessage').textContent = ''
    $('shareTools').hidden = false
    $('inviteOwner').textContent =
      tr(gameMode) + ' · ' + rivalLabel(invite) + ' · ' + tr('streak', invite.hits)
    $('shareHint').hidden = match.score >= invite.score
    $('shareHint').textContent = tr('shareHint', fmt(match.score), fmt(invite.score))
    $('inviteScore').textContent = tr('pts', fmt(invite.score))
    $('nativeShare').hidden = !navigator.share
    $('copyField').value = outgoing.url
    $('revokeBox').replaceChildren()
    addRevoke($('revokeBox'), invite.id)
  } catch {
    if (seq === shareSeq) $('shareMessage').textContent = tr('cannotRace')
  }
}
function countShare() {
  if (challenge.race.won && !challenge.race.sent) {
    challenge.race.sent = true
    measure('friend', 'send')
  }
}
$('nativeShare').onclick = async () => {
  if (!outgoing) return
  try {
    await navigator.share({
      title: 'ACE RUSH',
      text: tr('shareMode', fmt(outgoing.score), tr(outgoing.gameMode || 'casual')),
      url: outgoing.url,
    })
    countShare()
  } catch (e) {
    if (e.name !== 'AbortError') manualCopy()
  }
}
function manualCopy() {
  $('copyField').hidden = false
  $('copyField').focus()
  $('copyField').select()
  $('shareMessage').textContent = tr('manualCopy')
}
$('copyLink').onclick = async () => {
  if (!outgoing) return
  try {
    await navigator.clipboard.writeText(outgoing.url)
    $('copyField').hidden = false
    $('shareMessage').textContent = tr('copied')
    countShare()
  } catch {
    manualCopy()
  }
}
$('closeInvite').onclick = () => sharePanel.close()
sharePanel.onclose = () => {
  shareSeq++
  outgoing = null
}

export { sharePanel }
