const lineups = [
  [
    { id: 'ning', type: 'steady' },
    { id: 'yuan', type: 'steady' },
  ],
  [
    { id: 'misaki', type: 'depth' },
    { id: 'kai', type: 'depth' },
  ],
  [
    { id: 'wang', type: 'alternate' },
    { id: 'zhang', type: 'alternate' },
    { id: 'shang', type: 'alternate' },
  ],
  [
    { id: 'gauff', type: 'surge' },
    { id: 'zheng', type: 'serve' },
    { id: 'shelton', type: 'surge' },
  ],
  [
    { id: 'rybakina', type: 'flat' },
    { id: 'osaka', type: 'flat' },
    { id: 'medvedev', type: 'flat' },
  ],
  [
    { id: 'swiatek', type: 'spin' },
    { id: 'sabalenka', type: 'speed' },
    { id: 'alcaraz', type: 'drop' },
    { id: 'sinner', type: 'speed' },
  ],
  [
    { id: 'li', type: 'switch' },
    { id: 'serena', type: 'power' },
    { id: 'djokovic', type: 'counter' },
    { id: 'nadal', type: 'kick' },
    { id: 'federer', type: 'mix' },
  ],
]
const playerPortraits = Array.from({ length: 30 }, (_, i) => i)

const rivalPortraits = {
  ning: 6,
  yuan: 7,
  misaki: 8,
  kai: 9,
  wang: 30,
  zhang: 31,
  shang: 32,
  gauff: 33,
  zheng: 34,
  shelton: 35,
  rybakina: 36,
  osaka: 37,
  medvedev: 38,
  swiatek: 39,
  sabalenka: 40,
  alcaraz: 41,
  sinner: 42,
  li: 43,
  serena: 44,
  djokovic: 45,
  nadal: 46,
  federer: 47,
}

const kitColors = ['#8effde', '#ff77c3', '#ffe55a', '#bc9bff', '#72e4ff', '#ff9270', '#e5ff53']
const nextDuration = 1.5

export { rivalPortraits, playerPortraits, lineups, kitColors, nextDuration }
