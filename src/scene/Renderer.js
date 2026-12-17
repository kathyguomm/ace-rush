import { radius } from '../config/gameplay.js'
import { T, mobile } from './Three.js'
import { parts } from './Arena.js'
import { pi } from '../core/math.js'
import { ball, cast } from './Player.js'
import { tour } from '../core/State.js'

const renderer = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.55))
const canvas = renderer.domElement
document.body.prepend(canvas)
let scene = new T.Scene(),
  cam = new T.PerspectiveCamera(45, 1, 0.05, 550)
let mat = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  side: T.DoubleSide,
  roughness: 0.88,
})
let crowdMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
let models = parts.map(({ v, c, i, name }, j) => {
  let fan = name.includes('Spectators')
  let g = new T.BufferGeometry()
  g.setAttribute('position', fan ? new T.BufferAttribute(v, 3) : new T.Float32BufferAttribute(v, 3))
  g.setAttribute(
    'color',
    fan ? new T.BufferAttribute(c, 3, true) : new T.Uint16BufferAttribute(c, 3, true)
  )
  g.setIndex(fan ? new T.BufferAttribute(i, 1) : i)
  g.computeVertexNormals()
  let m = new T.Mesh(g, fan ? crowdMat : mat)
  m.name = name
  scene.add(m)
  return m
})
parts.length = 0
let hemi = new T.HemisphereLight(0xe9f5ff, 0xc0cae2, 1.95),
  sun = new T.DirectionalLight(0xffefda, 1.58)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
sun.castShadow = true
sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048)
Object.assign(sun.shadow.camera, { left: -51, right: 51, top: 60, bottom: -60, near: 0.5, far: 164 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias = -0.00009
sun.shadow.normalBias = 0.022
models.forEach((m, i) => {
  m.castShadow = i !== 0
  m.receiveShadow = true
})
sun.position.set(-23, 74, 19)
scene.add(hemi, sun)
let bg = new T.Color(0x91c0ea)
scene.background = bg
scene.fog = new T.FogExp2(0xb4d2ee, 0.0027)
let ground = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshBasicMaterial({ color: 0x8ba8be }))
ground.rotation.x = -pi / 2
ground.position.y = -0.2
scene.add(ground)
let shade = document.createElement('canvas')
shade.width = shade.height = 256
let ctx = shade.getContext('2d'),
  gd = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
gd.addColorStop(0, '#081f37')
gd.addColorStop(0.78, '#081f37')
gd.addColorStop(1, '#081f3700')
ctx.fillStyle = gd
ctx.fillRect(0, 0, 256, 256)
let shadow = new T.Mesh(
  new T.PlaneGeometry(127, 156),
  new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shade),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  })
)
shadow.rotation.x = -pi / 2
shadow.position.set(2, -0.18, -2)
scene.add(shadow)

models.filter((m) => m.name.startsWith('14 -')).forEach((m) => (m.visible = false))

ball.scale.setScalar(radius)
const live = new T.Scene()
live.add(cast, hemi.clone(), sun.clone())
let key = live.children[2]
key.castShadow = true
key.shadow.mapSize.set(mobile ? 768 : 1536, mobile ? 768 : 1536)
key.shadow.normalBias = 0.006
key.shadow.bias = -0.000025
Object.assign(key.shadow.camera, { left: -20, right: 20, bottom: -24, top: 24, near: 2, far: 125 })
key.shadow.camera.updateProjectionMatrix()
cast.traverse((m) => {
  if (m.isMesh) {
    m.castShadow = true
    m.receiveShadow = true
  }
})
const receiver = new T.Mesh(
  new T.PlaneGeometry(21.12, 41.1),
  new T.ShadowMaterial({ opacity: 0.46, color: 0x031531, depthWrite: false })
)
receiver.receiveShadow = true
receiver.rotation.x = -pi / 2
receiver.position.y = 0.018
live.add(receiver)
let blobs = cast.children.map((m, i) => {
  let sm = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  )
  sm.rotation.x = -pi / 2
  live.add(sm)
  return sm
})
const cache = new T.WebGLRenderTarget(1, 1, {
  samples: renderer.capabilities.isWebGL2 ? (mobile ? 2 : 4) : 0,
  depthTexture: new T.DepthTexture(1, 1),
})
const copyScene = new T.Scene(),
  copyCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
copyCam.position.z = 1
let copy = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { blur: { value: 0 }, pic: { value: cache.texture }, dep: { value: cache.depthTexture } },
    vertexShader: 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform float blur;uniform sampler2D pic,dep;varying vec2 uv0;void main(){
 gl_FragColor=texture2D(pic,uv0);
 if(blur>0.0){
 float dep0=texture2D(dep,uv0).x;
 float radius=smoothstep(.991,.996,dep0)*.005;
 for(int j=0;j<16;j++){
 float t=float(j)*2.39996;
 gl_FragColor+=texture2D(pic,uv0+vec2(cos(t)*.58,sin(t))*radius*sqrt((float(j)+1.)/16.));
 }
 gl_FragColor/=17.;
 }
 gl_FragDepth=texture2D(dep,uv0).x;
 #include <colorspace_fragment>
 }`,
  })
)
copyScene.add(copy)
const footShadows = [],
  contactMap = new T.CanvasTexture(shade)
cast.traverse((o) => {
  if (o.name !== 'tennis shoe') return
  let m = new T.Mesh(
    new T.PlaneGeometry(0.235, 0.414),
    new T.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false, opacity: 0.8 })
  )
  m.rotation.x = -pi / 2
  live.add(m)
  footShadows.push([o, m])
})
function show(rebuild) {
  for (let [o, m] of footShadows) {
    m.position.set(0, 0, -0.052)
    o.localToWorld(m.position)
    m.material.opacity = 0.78 * Math.exp(-Math.max(0, m.position.y - 0.095) * 24)
    m.position.y = 0.024
    m.rotation.z = o.rotation.y
  }
  let usable = renderer.capabilities.isWebGL2
  if (usable && rebuild) {
    cache.setSize(canvas.width, canvas.height)
    renderer.setRenderTarget(cache)
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
  }
  renderer.autoClear = true
  copy.material.uniforms.blur.value = tour.id === 5 && !tour.empty ? 1 : 0
  if (usable) renderer.render(copyScene, copyCam)
  else renderer.render(scene, cam)
  if (tour.empty) return
  renderer.autoClear = false
  live.children[1].intensity = tour.night ? 2.14 : 1.63
  live.children[2].intensity = tour.night ? 1.4 : 2.17
  blobs.forEach((m, i) => {
    let o = cast.children[i],
      ballShadow = o === ball
    m.visible = o.visible
    m.position.set(o.position.x + 0.13, 0.022, o.position.z - 0.086)
    if (ballShadow) {
      m.position.x -= 0.13
      m.scale.set(0.19, 0.14, 1)
      m.material.opacity = 0.59 - o.position.y * 0.14
    } else {
      m.scale.set(i < 2 ? 1.53 : 0.86, 0.58, 1)
      m.material.opacity = 0.24
    }
  })
  receiver.material.opacity = tour.night || tour.roof == 1 ? 0.19 : 0.46
  renderer.shadowMap.needsUpdate = true
  renderer.render(live, cam)
  renderer.autoClear = true
}

let fill = new T.DirectionalLight(0xffefe8, 1.06)
fill.position.set(5, 7, -11)
live.add(fill)

export { renderer, cam, models, crowdMat, hemi, sun, bg, ground, scene, mat, canvas, show }
