import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, SPAWN, TERRAIN_LOD, WATER_NODES } from './config.js?v=20261227-2';
import { fbm, hash2, lerp, smoothstep } from './noise.js?v=20261227-2';
import { regionAt, regionColor, roadInfo, waterInfo } from './biomes.js?v=20261227-2';

const FINE = TERRAIN_LOD[0].subdivisions;
const STEP = CHUNK_SIZE / FINE;
const SIDE = GRID_SIZE * FINE + 1;
const heights = new Float32Array(SIDE * SIDE).fill(NaN);

function terrainNode(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  // Continue the enclosing ridge beyond the walkable square, out into the fog.
  const rim = smoothstep(830, 1190, edge);
  const mountains = rim > 0 ? 130 + 360 * fbm(x * .0031, z * .0031, 4) : 0;
  if (rim === 1) return mountains;
  const broad = fbm(x * .0024 + 12, z * .0024 - 5, 5);
  const detail = fbm(x * .012 - 7, z * .012 + 9, 4) - .5;
  const summit = Math.exp(-(x ** 2 / 210000 + (z - 735) ** 2 / 150000));
  const ridgeX = Math.exp(-((x - 560) ** 2) / 130000) * smoothstep(-800, 620, z) * .55;
  const ridgeZ = Math.exp(-((z + 720) ** 2) / 180000) * .45;
  const [lx, lz] = WATER_NODES.lake;
  const lake = Math.exp(-((x - lx) ** 2 / 90000 + (z - lz) ** 2 / 56000));
  const [wx, wz] = WATER_NODES.waterfall;
  const cliff = 1 - smoothstep(10, 40, Math.hypot(x - wx, z - wz));
  const road = roadInfo(x, z)?.strength ?? 0;
  const bed = waterInfo(x, z)?.depth ?? 0;
  const base = 18 + broad * 26 + summit * 182 + ridgeX * 58 + ridgeZ * 48
    + smoothstep(580, 1000, edge) * 68 - lake * 34 + cliff * 18;
  const surface = base + detail * (7 - road * 6) - road * .18 - bed;
  const clearing = smoothstep(36, 93, Math.hypot(x - SPAWN.x, z - SPAWN.z));
  return lerp(lerp(243, surface, clearing), mountains, rim);
}

function nodeHeight(ix, iz) {
  const index = iz * SIDE + ix;
  if (Number.isNaN(heights[index])) heights[index] = terrainNode(ix * STEP - HALF_WORLD, iz * STEP - HALF_WORLD);
  return heights[index];
}

// Interpolate on the exact b–c diagonal drawn at LOD0, including at chunk borders.
// Coarser vertices are a subset of this lattice. The scheduler pins LOD0 underfoot.
export function sampleTerrainHeight(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > HALF_WORLD) return terrainNode(x, z);
  const gx = (x + HALF_WORLD) / STEP;
  const gz = (z + HALF_WORLD) / STEP;
  const ix = Math.min(SIDE - 2, Math.floor(gx));
  const iz = Math.min(SIDE - 2, Math.floor(gz));
  const u = gx - ix, v = gz - iz;
  if (!u && !v) return nodeHeight(ix, iz);
  const b = nodeHeight(ix + 1, iz), c = nodeHeight(ix, iz + 1);
  if (u + v <= 1) return (1 - u - v) * nodeHeight(ix, iz) + u * b + v * c;
  return (u + v - 1) * nodeHeight(ix + 1, iz + 1) + (1 - v) * b + (1 - u) * c;
}

export class TerrainSampler {
  heightAt(x, z) { return sampleTerrainHeight(x, z); }

  normalAt(x, z, target) {
    const dx = this.heightAt(x - STEP, z) - this.heightAt(x + STEP, z);
    const dz = this.heightAt(x, z - STEP) - this.heightAt(x, z + STEP);
    return target.set(dx, 2 * STEP, dz).normalize();
  }
}

// A shared, mipmapped grain tile modulates both lightness and bump normals.
// World-space UVs stay continuous across chunk and LOD changes.
export function terrainMaterial() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const grain = hash2(x, z) * .5 + hash2(x >> 1, z >> 1) * .3 + hash2(x >> 3, z >> 3) * .2;
    const i = (z * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 142 + grain * 113;
    data[i + 3] = 255;
  }
  const tile = new T.aD(data, size, size);
  tile.wrapS = tile.wrapT = T.E; // RepeatWrapping
  tile.generateMipmaps = true;
  tile.magFilter = T.ac;
  tile.minFilter = T.a8;
  tile.needsUpdate = true;
  return new T.x({ vertexColors: true, roughness: .96, map: tile, bumpMap: tile, bumpScale: .018 });
}

class TerrainGeometry {
  constructor(sampler, season) {
    this.sampler = sampler;
    this.season = season;
    this.positions = [];
    this.colors = [];
    this.normals = [];
    this.uvs = [];
    this.indices = [];
    this.normal = new T.V();
    this.color = new T.C();
  }

  vertex(x, z) {
    const index = this.positions.length / 3;
    this.positions.push(x, this.sampler.heightAt(x, z), z);
    const normal = this.sampler.normalAt(x, z, this.normal);
    this.normals.push(normal.x, normal.y, normal.z);
    const id = Math.max(Math.abs(x), Math.abs(z)) > HALF_WORLD ? 'mountain' : regionAt(x, z);
    const color = regionColor(id, x, z, this.season);
    const cliff = Math.min(.18, (1 - normal.y) * .45);
    this.color.setRGB(color[0] + cliff, color[1] + cliff * .8, color[2] + cliff * .72).convertSRGBToLinear();
    this.colors.push(this.color.r, this.color.g, this.color.b);
    this.uvs.push(x / 9, z / 9);
    return index;
  }

  finish() {
    const geometry = new T.k();
    for (const [key, values, size] of [['position', this.positions, 3], ['normal', this.normals, 3], ['color', this.colors, 3], ['uv', this.uvs, 2]]) {
      geometry.setAttribute(key, new T.w(new Float32Array(values), size));
    }
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

export class TerrainChunk {
  constructor({ scene, sampler, material, cx, cz }) {
    this.sampler = sampler;
    this.cx = cx;
    this.cz = cz;
    this.mesh = new T.M(new T.k(), material);
    scene.add(this.mesh);
  }

  // Split only the coarse side of a shared edge. A fan also handles corners
  // with two finer neighbours and temporary 1:8 ratios during streaming.
  update(lod, season, neighbours) {
    const n = TERRAIN_LOD[lod].subdivisions;
    const ratios = neighbours.map(level => Math.max(1, TERRAIN_LOD[level].subdivisions / n));
    if (lod === this.lod && season === this.season && ratios.every((ratio, i) => ratio === this.ratios[i])) return;
    this.lod = lod;
    this.season = season;
    this.ratios = ratios;
    const grid = new TerrainGeometry(this.sampler, season);
    const step = CHUNK_SIZE / n;
    const x0 = -HALF_WORLD + this.cx * CHUNK_SIZE, z0 = -HALF_WORLD + this.cz * CHUNK_SIZE;
    const vertex = (x, z) => grid.vertex(x0 + x * step, z0 + z * step);
    for (let z = 0; z <= n; z++) for (let x = 0; x <= n; x++) vertex(x, z);
    const [west, south, east, north] = ratios;
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const a = z * (n + 1) + x, b = a + 1, c = a + n + 1, d = c + 1;
      const stitch = (x === 0 && west > 1) || (z === n - 1 && south > 1) ||
        (x === n - 1 && east > 1) || (z === 0 && north > 1);
      if (!stitch) {
        grid.indices.push(a, c, b, b, c, d);
        continue;
      }
      const center = vertex(x + .5, z + .5);
      const ring = [a];
      if (!x) for (let i = 1; i < west; i++) ring.push(vertex(x, z + i / west));
      ring.push(c);
      if (z === n - 1) for (let i = 1; i < south; i++) ring.push(vertex(x + i / south, z + 1));
      ring.push(d);
      if (x === n - 1) for (let i = 1; i < east; i++) ring.push(vertex(x + 1, z + 1 - i / east));
      ring.push(b);
      if (!z) for (let i = 1; i < north; i++) ring.push(vertex(x + 1 - i / north, z));
      ring.push(a);
      for (let i = 1; i < ring.length; i++) grid.indices.push(center, ring[i - 1], ring[i]);
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = grid.finish();
    this.mesh.name = `TerrainChunk_${this.cx}_${this.cz}_LOD${lod}`;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}

// Concentric ridges share the outermost LOD0 edge, then halve the density
// as the distance increases. No vertical wall or open edge at the world limit.
export function buildHorizon(sampler, season) {
  const grid = new TerrainGeometry(sampler, season);
  let previous;
  let segments = GRID_SIZE * FINE;
  for (const distance of [0, 8, 24, 56, 120, 220, 360, 560, 840, 1200, 1700, 2300]) {
    const r = HALF_WORLD + distance;
    const ring = [];
    for (let side = 0; side < 4; side++) for (let i = 0; i < segments; i++) {
      const t = i * (2 * r / segments) - r;
      const x = [-r, t, r, -t][side], z = [t, r, -t, -r][side];
      ring.push(grid.vertex(x, z));
    }
    if (previous) {
      const ratio = previous.length / ring.length;
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        const a = previous[i * ratio], b = previous[j * ratio];
        const mid = ratio === 2 ? previous[i * ratio + 1] : a;
        if (ratio === 2) grid.indices.push(a, ring[i], mid);
        grid.indices.push(mid, ring[i], ring[j], mid, ring[j], b);
      }
    }
    previous = ring;
    segments = Math.max(80, segments / 2);
  }
  return grid.finish();
}
