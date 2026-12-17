const T = THREE,
  V = T.Vector3,
  P = (x, y, z) => new V(x, y, z)
const mobile = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 560
export { T, V, mobile, P }
