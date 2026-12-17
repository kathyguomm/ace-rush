import { copyFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const server = new URL('../../ace-rush-scores/app/api/rally/route.ts', import.meta.url)
if (existsSync(server)) {
  execFileSync(process.execPath, ['tests/backend.cjs'], { stdio: 'inherit' })
} else {
  console.warn('No adjacent ace-rush-scores checkout. Skipped optional API integration suite.')
}
await copyFile('dist/index.html', 'index.html')
console.log('Updated the GitHub Pages entry. Commit index.html together with the sources.')
