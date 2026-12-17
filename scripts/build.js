import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const read = (path) => readFile(path, 'utf8')
const graph = new Map()
async function bundle(entry, css = false) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    charset: 'utf8',
    target: 'es2022',
    minify: true,
    metafile: true,
    platform: 'browser',
    loader: { '.webp': 'dataurl' },
    format: css ? undefined : 'iife',
  })
  for (const [name, input] of Object.entries(result.metafile.inputs)) {
    graph.set(
      name,
      input.imports.map((i) => i.path)
    )
  }
  return result.outputFiles[0].text
}
function verifyDependencies() {
  const done = new Set()
  function visit(name, stack = []) {
    if (stack.includes(name)) throw Error('Circular imports: ' + [...stack, name].join(' -> '))
    if (done.has(name)) return
    for (const dep of graph.get(name) || []) visit(dep, [...stack, name])
    done.add(name)
  }
  for (const name of graph.keys()) visit(name)
}
// The published app must also run directly from file:// with no asset server.
export async function renderPage(entry = 'src/main.js') {
  const blocks = {
    LANGUAGE: await bundle('src/boot.js'),
    ATLAS: await bundle('styles/atlas.css', true),
    STYLE: await bundle('styles/main.css', true),
    ENGINE: await read('vendor/three.min.js'),
    GAME: await bundle(entry),
  }
  verifyDependencies()
  const template = await read('src/page.html')
  return template.replace(/\/\*(LANGUAGE|ATLAS|STYLE|ENGINE|GAME)\*\//g, (_, key) => blocks[key])
}
if (process.argv[1] === resolve('scripts/build.js')) {
  const page = await renderPage()
  await mkdir('dist', { recursive: true })
  for (const dest of ['index.html', 'Ace-Rush.html']) await writeFile('dist/' + dest, page)
  console.log('Built self-contained game:', Buffer.byteLength(page), 'bytes')
}
