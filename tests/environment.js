import { mock } from 'node:test'

export function fakeBrowser() {
  const nodes = new Map()
  function element() {
    return {
      value: '',
      classList: { toggle() {}, remove() {}, add() {} },
      children: [],
      dataset: {},
      style: { setProperty() {} },
      parentElement: {},
      setAttribute() {},
      replaceChildren() {},
      append() {},
      showModal() {},
      focus() {},
      select() {},
    }
  }
  const $ = (id) => {
    if (!nodes.has(id)) nodes.set(id, element())
    return nodes.get(id)
  }
  Object.assign(globalThis, {
    document: {
      getElementById: $,
      createElement: element,
      addEventListener() {},
      querySelector: () => element(),
      activeElement: null,
    },
    matchMedia: () => ({ matches: false }),
    location: { search: '' },
    localStorage: {
      getItem(k) {
        return this[k]
      },
      setItem(k, v) {
        this[k] = v
      },
    },
    requestAnimationFrame() {},
    fetch: async () => {
      throw Error('Unexpected network request')
    },
  })
  return $
}
export function fakeCourt() {
  const ball = {
    position: {
      x: 0,
      y: 1,
      z: 0,
      set(x, y, z) {
        Object.assign(this, { x, y, z })
      },
    },
  }
  mock.module('../src/scene/Player.js', {
    exports: { ball, players: [() => {}, () => {}], setUniform() {} },
  })
  mock.module('../src/scene/Camera.js', { exports: { resize() {}, project() {} } })
  mock.module('../src/scene/Renderer.js', { exports: { renderer: { shadowMap: {} }, show() {} } })
  mock.module('../src/scene/Tour.js', { exports: { tourFrame() {} } })
  mock.module('../src/scene/Overlays.js', { exports: { overlays() {} } })
  return ball
}
