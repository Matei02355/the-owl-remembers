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
  [-1, 1].map((z) => ({ x: x * 4.32, z: z * 5.86, w: 2.55, d: 6.42 }))
)
const bounds = { x: 9.22, z: 11.2 }
// The walking collider and visibility graph share the same padded footprints.
const obstacles = [
  ...racks.map((r) => ({
    minX: r.x - r.w / 2 - 0.38,
    maxX: r.x + r.w / 2 + 0.38,
    minZ: r.z - r.d / 2 - 0.38,
    maxZ: r.z + r.d / 2 + 0.38,
  })),
  ...stations.map((s) => {
    const x = Math.round(Math.sin(s.yaw)),
      z = Math.round(Math.cos(s.yaw))
    return {
      minX: s.x + (x ? Math.min(x * 1.81, -x * 2) : -2.64),
      maxX: s.x + (x ? Math.max(x * 1.81, -x * 2) : 2.64),
      minZ: s.z + (z ? Math.min(z * 1.81, -z * 2) : -2.64),
      maxZ: s.z + (z ? Math.max(z * 1.81, -z * 2) : 2.64),
    }
  }),
]
export const waypoint = (s) => ({ x: s.x + Math.sin(s.yaw) * 2.22, z: s.z + Math.cos(s.yaw) * 2.22 })
export function walk(p, dx, dz) {
  for (const [key, d] of [
    ['x', dx],
    ['z', dz],
  ]) {
    const from = p[key]
    p[key] += d
    p.x = clamp(p.x, -bounds.x, bounds.x)
    p.z = clamp(p.z, -bounds.z, bounds.z)
    if (obstacles.some((r) => p.x > r.minX && p.x < r.maxX && p.z > r.minZ && p.z < r.maxZ))
      p[key] = from
  }
}
// Clip the segment against the open interior of each rectangular obstacle.
function crosses(a, b, r) {
  let start = 0,
    end = 1
  for (const [axis, lo, hi] of [
    ['x', r.minX, r.maxX],
    ['z', r.minZ, r.maxZ],
  ]) {
    const d = b[axis] - a[axis]
    if (d === 0) {
      if (a[axis] <= lo || a[axis] >= hi) return false
      continue
    }
    const t1 = (lo - a[axis]) / d,
      t2 = (hi - a[axis]) / d
    start = Math.max(start, Math.min(t1, t2))
    end = Math.min(end, Math.max(t1, t2))
    if (start >= end) return false
  }
  return true
}
export function lineClear(a, b) {
  return !obstacles.some((r) => crosses(a, b, r))
}
// Visibility graph around the actual cabinets, shared by the floor arrows and Bit.
const corners = obstacles
  .flatMap((r) =>
    [r.minX - 0.28, r.maxX + 0.28].flatMap((x) =>
      [r.minZ - 0.28, r.maxZ + 0.28].map((z) => ({ x, z }))
    )
  )
  .filter((p) => Math.abs(p.x) <= bounds.x && Math.abs(p.z) <= bounds.z)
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
