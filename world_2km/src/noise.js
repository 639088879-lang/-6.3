export function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
export function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
export function lerp(a, b, t) { return a + (b - a) * t; }
export function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
export function valueNoise(x, z) {
  const ix = Math.floor(x); const iz = Math.floor(z);
  const fx = x - ix; const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx); const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz); const b = hash2(ix + 1, iz); const c = hash2(ix, iz + 1); const d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}
export function fbm(x, z, octaves = 5) {
  let amplitude = .5; let frequency = 1; let total = 0; let weight = 0;
  for (let i = 0; i < octaves; i += 1) {
    total += valueNoise(x * frequency, z * frequency) * amplitude;
    weight += amplitude; amplitude *= .5; frequency *= 2.03;
  }
  return total / weight;
}
export function distanceToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax; const dz = bz - az; const lengthSq = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / lengthSq, 0, 1);
  const x = ax + dx * t; const z = az + dz * t;
  return { distance: Math.hypot(px - x, pz - z), t, x, z };
}
export function distanceToPolyline(x, z, points) {
  let nearest = { distance: Infinity, index: -1, t: 0, x: 0, z: 0 };
  for (let i = 0; i < points.length - 1; i += 1) {
    const hit = distanceToSegment(x, z, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
    if (hit.distance < nearest.distance) nearest = { ...hit, index: i };
  }
  return nearest;
}
