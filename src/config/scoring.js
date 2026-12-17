const points = [10, 15, 20],
  winnerPoints = 30,
  comboStep = 3,
  comboCap = 5,
  doubleEvery = 5
const multiplier = (completed) => Math.min(comboCap, 1 + Math.floor(completed / comboStep))
const doubleShot = (number) => number > 0 && number % doubleEvery === 0
export { doubleShot, multiplier, doubleEvery, winnerPoints, points, comboStep, comboCap }
