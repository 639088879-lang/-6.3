import { mouthZ, portal, opening, waterLevel } from './hydrology.js?v=20270102-21';
import { rimDivisions } from './karst.js?v=20270102-21';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, TERRAIN_LOD, VIEW } from './config.js?v=20270102-21';
import { surfaceColor, roadDistance } from './biomes.js?v=20270102-21';
import { sampleTerrainHeight } from './height.js?v=20270102-21';
export { sampleTerrainHeight };

const FINE = TERRAIN_LOD[0].subdivisions;
const STEP = CHUNK_SIZE / FINE;

export class TerrainSampler {
  heightAt(x, z) { return sampleTerrainHeight(x, z); }

  normalAt(x, z, target) {
    const dx = this.heightAt(x - STEP, z) - this.heightAt(x + STEP, z);
    // One-sided slope at the opening. Never mix the arch and the shore.
    const atMouth=x>portal.left && x<portal.right;
    const near=atMouth && z===portal.back ? z : z-STEP;
    const far=atMouth && z===mouthZ ? z : z+STEP;
    const dz=(this.heightAt(x,near)-this.heightAt(x,far))*(2*STEP/(far-near));
    return target.set(dx, 2 * STEP, dz).normalize();
  }
}

class TerrainGeometry {
  constructor(sampler) {
    this.sampler = sampler;
    this.positions = [];
    this.colors = [];
    this.surface = [];
    this.meadow = [];
    this.bank = [];
    this.understory = [];
    this.heightNormals = [];
    this.uvs = [];
    this.indices = [];
    this.normal = new T.V();
    this.color = new T.C();
  }

  vertex(x, z) {
    const index = this.positions.length / 3;
    this.positions.push(x, this.sampler.heightAt(x, z), z);
    const normal = this.sampler.normalAt(x, z, this.normal);
    // The same centred gradient is available on both sides of a LOD seam.
    this.heightNormals.push(normal.x,normal.y,normal.z);
    const { color, water, wheat, meadow, shade, conifer } = surfaceColor(x, z);
    this.surface.push(water, wheat, Math.max(0, 1 - roadDistance(x, z, 40) / 40));
    this.meadow.push(meadow);
    const depth=water ? waterLevel(x,z)-this.positions.at(-2) : -5;
    this.bank.push(Math.max(-5,Math.min(depth,12)));
    this.understory.push(shade,conifer);
    if (meadow > .15) this.hasMeadow = true;
    if (wheat > 0) this.hasWheat = true;
    const cliff = Math.min(.18, (1 - normal.y) * .45);
    this.color.setRGB(color[0] + cliff, color[1] + cliff * .8, color[2] + cliff * .72).convertSRGBToLinear();
    this.colors.push(this.color.r, this.color.g, this.color.b);
    this.uvs.push(x / 5, z / 5);
    return index;
  }

  finish() {
    const geometry = new T.k();
    for (const [key, values, size] of [['position', this.positions, 3], ['color', this.colors, 3], ['uv', this.uvs, 2], ['surface', this.surface, 3], ['meadow', this.meadow, 1], ['understory', this.understory, 2], ['bank', this.bank, 1]]) {
      geometry.setAttribute(key, new T.w(new Float32Array(values), size));
    }
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    const {normal,position}=geometry.attributes;
    const reference=new T.V(), face=this.normal;
    for (let i=0;i<normal.count;i++) {
      reference.fromArray(this.heightNormals,i*3);
      const seam=position.getX(i)%CHUNK_SIZE===0 || position.getZ(i)%CHUNK_SIZE===0;
      // Stitched edges need identical normals. Inside a chunk retain some
      // mesh curvature, damping the bias of the fixed triangle diagonal.
      if (!seam) reference.lerp(face.fromBufferAttribute(normal,i),.28).normalize();
      normal.setXYZ(i,reference.x,reference.y,reference.z);
    }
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
  // with two finer neighbours and temporary 1:4 ratios during streaming.
  update(lod, neighbours) {
    const n = TERRAIN_LOD[lod].subdivisions;
    const ratios = neighbours.map(level => Math.max(1, TERRAIN_LOD[level].subdivisions / n));
    if (lod === this.lod && ratios.every((ratio, i) => ratio === this.ratios[i])) return;
    this.lod = lod;
    this.ratios = ratios;
    const grid = new TerrainGeometry(this.sampler);
    this.fans = new Map();
    const step = CHUNK_SIZE / n;
    const x0 = -HALF_WORLD + this.cx * CHUNK_SIZE, z0 = -HALF_WORLD + this.cz * CHUNK_SIZE;
    const vertex = (x, z) => grid.vertex(Math.fround(x0 + x * step), Math.fround(z0 + z * step));
    for (let z = 0; z <= n; z++) for (let x = 0; x <= n; x++) vertex(x, z);
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      if (lod===0 && opening(x0+x*step,z0+z*step)) continue;
      const a = z * (n + 1) + x, b = a + 1, c = a + n + 1, d = c + 1;
      const rim = lod===0 && rimDivisions(x0+x*step,z0+z*step);
      const west = rim ? rim[0] : x===0 ? ratios[0] : 1;
      const south = rim ? rim[1] : z===n-1 ? ratios[1] : 1;
      const east = rim ? rim[2] : x===n-1 ? ratios[2] : 1;
      const north = rim ? rim[3] : z===0 ? ratios[3] : 1;
      if (west+south+east+north===4) {
        grid.indices.push(a, c, b, b, c, d);
        continue;
      }
      const start=grid.indices.length;
      const center = vertex(x + .5, z + .5);
      const ring = [a];
      for (let i = 1; i < west; i++) ring.push(vertex(x, z + i / west));
      ring.push(c);
      for (let i = 1; i < south; i++) ring.push(vertex(x + i / south, z + 1));
      ring.push(d);
      for (let i = 1; i < east; i++) ring.push(vertex(x + 1, z + 1 - i / east));
      ring.push(b);
      for (let i = 1; i < north; i++) ring.push(vertex(x + 1 - i / north, z));
      ring.push(a);
      for (let i = 1; i < ring.length; i++) grid.indices.push(center, ring[i - 1], ring[i]);
      this.fans.set(a,[start,grid.indices.length]);
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = grid.finish();
    this.hasMeadow = !!grid.hasMeadow;
    this.hasWheat = !!grid.hasWheat;
    if (this.hasWheat) this.mesh.geometry.boundingSphere.radius += 1.5;
    this.mesh.name = `TerrainChunk_${this.cx}_${this.cz}_LOD${lod}`;
    return true;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}

// Estimate error against the actual diagonal of each 25 m background cell.
// Curved slopes keep more samples even outside the active streaming radius.
// This is derived once from the same smoothed lattice as walking and water.
export function backgroundLod(tile) {
  const last=TERRAIN_LOD.length-1;
  const step=CHUNK_SIZE/TERRAIN_LOD[last].subdivisions;
  const x0=tile.cx*CHUNK_SIZE-HALF_WORLD,z0=tile.cz*CHUNK_SIZE-HALF_WORLD;
  const height=(x,z)=>tile.sampler.heightAt(x0+x,z0+z);
  let error=0;
  for (let z=0;z<CHUNK_SIZE;z+=step) for (let x=0;x<CHUNK_SIZE;x+=step) {
    const centre=height(x+step/2,z+step/2);
    const planar=(height(x+step,z)+height(x,z+step))*.5;
    error=Math.max(error,Math.abs(centre-planar));
  }
  return error>3.6 ? 1 : error>1.2 ? 2 : last;
}

// Concentric ridges share the outermost LOD0 edge, then halve the density
// as the distance increases. No vertical wall or open edge at the world limit.
export function buildHorizon(sampler) {
  const grid = new TerrainGeometry(sampler);
  let previous;
  let segments = GRID_SIZE * FINE;
  for (const distance of [0, 8, 24, 56, 120, 220, 360, 560, 840, 1200, 1700, 2300, 3100, VIEW.horizon]) {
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
