export const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function rand(seed = 1) {
  let x = seed >>> 0
  return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const stations = [
  { id: 0, x: 0, z: -11.65, yaw: 0, tag: '01', name: 'Network', label: 'Patch the cables', color: '#ff9c46' },
  {
    id: 1,
    x: -9.68,
    z: 0,
    yaw: Math.PI / 2,
    tag: '02',
    name: 'Power',
    label: 'Restore power',
    color: '#ffca58',
  },
  {
    id: 2,
    x: 9.68,
    z: 0,
    yaw: -Math.PI / 2,
    tag: '03',
    name: 'Cooling',
    label: 'Start the pumps',
    color: '#69edff',
  },
  {
    id: 3,
    x: 0,
    z: 11.65,
    yaw: Math.PI,
    tag: '04',
    name: 'Uplink',
    label: 'Send the backup',
    color: '#98ffb8',
  },
]
export const racks = [-1, 1].flatMap((x) =>
  [-1, 1].map((z) => ({ x: x * 4.32, z: z * 5.86, w: 2.55, d: 6.42 })),
)
export const waypoint = (s) =>
  s.id === 4 ? { x: s.x, z: s.z } : { x: s.x + Math.sin(s.yaw) * 2.22, z: s.z + Math.cos(s.yaw) * 2.22 }
export function walk(p, dx, dz) {
  for (const [key, d] of [
    ['x', dx],
    ['z', dz],
  ]) {
    const from = p[key]
    p[key] += d
    p.x = clamp(p.x, -9.22, 9.22)
    p.z = clamp(p.z, -11.2, 11.2)
    if (
      racks.some((b) => Math.abs(p.x - b.x) < b.w / 2 + 0.38 && Math.abs(p.z - b.z) < b.d / 2 + 0.38) ||
      stations.some(
        (s) =>
          Math.abs((p.x - s.x) * Math.cos(s.yaw) - (p.z - s.z) * Math.sin(s.yaw)) < 2.64 &&
          (p.x - s.x) * Math.sin(s.yaw) + (p.z - s.z) * Math.cos(s.yaw) < 1.81,
      )
    )
      p[key] = from
  }
}
export function lineClear(a, b) {
  const n = Math.ceil(distance(a, b) * 5)
  for (let i = 0; i <= n; i++) {
    const u = i / Math.max(1, n),
      x = a.x + (b.x - a.x) * u,
      z = a.z + (b.z - a.z) * u
    if (racks.some((r) => Math.abs(x - r.x) < r.w / 2 + 0.355 && Math.abs(z - r.z) < r.d / 2 + 0.355))
      return false
  }
  return true
}
// Visibility graph around the actual cabinets, shared by the floor arrows and Bit.
const corners = racks.flatMap((r) =>
  [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => ({ x: r.x + x * (r.w / 2 + 0.66), z: r.z + z * (r.d / 2 + 0.66) })),
  ),
)
const paths = corners.map((a) => corners.map((b) => (lineClear(a, b) ? distance(a, b) : Infinity)))
export function route(a, b) {
  if (lineClear(a, b)) return [b]
  const n = corners.length,
    points = [...corners, b]
  const dist = points.map((c) => (lineClear(a, c) ? distance(a, c) : Infinity))
  const prev = [],
    seen = new Set()
  for (let k = 0; k <= n; k++) {
    let i = -1
    for (let j = 0; j <= n; j++) if (!seen.has(j) && (i === -1 || dist[j] < dist[i])) i = j
    if (i === n || !Number.isFinite(dist[i])) break
    seen.add(i)
    for (let j = 0; j <= n; j++) {
      const len = j === n ? (lineClear(points[i], b) ? distance(points[i], b) : Infinity) : paths[i][j]
      if (dist[i] + len < dist[j]) {
        dist[j] = dist[i] + len
        prev[j] = i
      }
    }
  }
  let out = [b]
  for (let j = prev[n]; j !== undefined; j = prev[j]) out.unshift(points[j])
  return out
}
