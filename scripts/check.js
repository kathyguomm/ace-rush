import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import assert from 'node:assert/strict'
const page = readFileSync('dist/index.html', 'utf8')
assert.equal(page, readFileSync('dist/Ace-Rush.html', 'utf8'))
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length, 4)
for (const [, code] of scripts) new Script(code)
assert.doesNotMatch(page, /<(script|link|img)\b[^>]+(?:src|href)=|@import\s|url\(["']?\.\.\//i)
assert.equal(page.match(/data:image\/webp;base64,/g)?.length, 3)
const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id)
assert.equal(ids.length, new Set(ids).size)
console.log('Verified inline scripts, atlas sheets, unique IDs and identical standalone output')
