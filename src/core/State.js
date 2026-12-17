const app = {
  state: 'home',
  mode: 'casual',
  play: false,
  view: '',
  redraw: true,
  rebuild: true,
  arenaDirty: true,
  lastFrame: 0,
}
const tour = {
  id: 4,
  empty: false,
  night: false,
  roof: 0,
  tourPaused: false,
  orbiting: false,
  slide: 0,
  azimuth: 0,
  elevation: 0,
  distance3d: 0,
  aimHeight: 0,
  angle: 0,
}
const profile = {
  currentName: '玩家 1',
  master: { scores: [], bests: {} },
  scores: [],
  bests: {},
  persist: true,
  latest: '',
  myPortrait: 0,
  knownProfile: '',
  skill: null,
}
const match = {
  mode: 'casual',
  score: 0,
  hits: 0,
  perfects: 0,
  before: 0,
  breakdown: null,
  winners: 0,
  missReason: '',
  missAdvice: '',
  phase: '',
  time: 0,
  flight: null,
  phaseStart: 0,
  press: null,
  freeSwing: -5,
  rivalry: null,
  swings: 0,
  actors: [{ s: 1 }, { s: -1 }],
}
const effects = { trail: [], bounce: null }
const challenge = {
  race: null,
  matchUpload: null,
  lastFinish: null,
  boardMode: 'casual',
  deviceView: false,
  preview: null,
  linkState: '',
  starting: false,
  incoming: null,
}
const demo = () => app.state === 'home' || app.state === 'tour'
export { tour, effects, app, match, demo, profile, challenge }
