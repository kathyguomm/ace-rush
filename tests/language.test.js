import assert from 'node:assert/strict'
import { selectLanguage } from '../src/language.js'
import { language, dictionary } from '../src/services/i18n.js'
function get(document, location, storage) {
  globalThis.localStorage = storage
  selectLanguage(document, location)
  return document.documentElement.lang
}
for (const saved of ['zh-CN', 'ja', 'en', null]) {
  const pref = { getItem: () => saved }
  for (const [search, expected] of [
    ['?lang=en', 'en'],
    ['?lang=zh', 'zh-CN'],
    ['?lang=zh-CN', 'zh-CN'],
    ['?lang=EN&challenge=abc', 'en'],
    ['?lang=unknown', saved || 'zh-CN'],
    ['', saved || 'zh-CN'],
  ]) {
    assert.equal(get({ documentElement: {} }, { search }, pref), expected)
  }
}
assert.equal(get({ documentElement: {} }, { search: '?lang=en' }, undefined), 'en')
assert.equal(get({ documentElement: {} }, { search: '' }, undefined), 'zh-CN')
console.log('PASS invitation language, local preference, invalid/missing input and disabled storage')

const zh = dictionary()
for (language.locale = 1; language.locale < 3; language.locale++) {
  const other = dictionary()
  assert.deepEqual(Object.keys(other).sort(), Object.keys(zh).sort())
  for (const key in zh) {
    if (typeof zh[key] === 'object')
      assert.deepEqual(Object.keys(other[key]).sort(), Object.keys(zh[key]).sort())
    else
      assert.deepEqual(
        (zh[key].match(/\{\d+\}/g) || []).sort(),
        (other[key].match(/\{\d+\}/g) || []).sort(),
        key
      )
  }
}
