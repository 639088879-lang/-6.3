import { CHUNK_SIZE, HALF_WORLD, TERRAIN_LOD, WORLD_SIZE } from './config.js';
import { fbm, lerp, smoothstep } from './noise.js';
import { regionAt, regionColor, roadInfo, waterInfo } from './biomes.js';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';

export class TerrainSampler {
  heightAt(x, z) {
    const broad = fbm(x * .0024 + 12, z * .0024 - 5, 5);
    const detail = fbm(x * .012 - 7, z * .012 + 9, 4);
    const summit = Math.exp(-((x * x) / 210000 + ((z - 735) * (z - 735)) / 150000));
    const ridgeX = Math.exp(-((x - 560) * (x - 560)) / 130000) * smoothstep(-800, 620, z) * .55;
    const ridgeZ = Math.exp(-((z + 720) * (z + 720)) / 180000) * .45;
    const edge = smoothstep(.58, 1, Math.max(Math.abs(x), Math.abs(z)) / HALF_WORLD);
    const lake = Math.exp(-(((x + 520) * (x + 520)) / 90000 + ((z + 560) * (z + 560)) / 56000));
    const river = waterInfo(x, z)?.kind === 'stream' ? 1 : 0;
    let height = 14 + broad * 26 + detail * 7 + summit * 182 + ridgeX * 58 + ridgeZ * 48 + edge * 68;
    height -= lake * 34;
    height -= river * 3.6;
    const cabinBlend = 1 - smoothstep(34, 68, Math.hypot(x, z - 780));
    height = lerp(height, 205 + detail * 1.5, cabinBlend);
    const waterfallBlend = 1 - smoothstep(12, 34, Math.hypot(x - 250, z - 260));
    height = lerp(height, height + 18 * waterfallBlend, waterfallBlend);
    return height;
  }

  normalAt(x, z, target) {
    const e = .75;
    const left = this.heightAt(x - e, z); const right = this.heightAt(x + e, z);
    const down = this.heightAt(x, z - e); const up = this.heightAt(x, z + e);
    target.set(left - right, e * 2, down - up).normalize();
    return target;
  }
}

function addVertexColor(colors, color) { colors.push(color[0], color[1], color[2]); }

export class TerrainChunk {
  constructor({ scene, sampler, cx, cz, lod, season }) {
    this.scene = scene; this.sampler = sampler; this.cx = cx; this.cz = cz; this.lod = lod; this.season = season; this.mesh = null;
    this.build();
  }

  build() {
    const resolution = TERRAIN_LOD[this.lod].subdivisions;
    const verticesPerSide = resolution + 1;
    const positions = []; const colors = []; const indices = [];
    const x0 = -HALF_WORLD + this.cx * CHUNK_SIZE; const z0 = -HALF_WORLD + this.cz * CHUNK_SIZE;
    const step = CHUNK_SIZE / resolution;
    const normal = new T.V();
    for (let z = 0; z <= resolution; z += 1) for (let x = 0; x <= resolution; x += 1) {
      const worldX = x0 + x * step; const worldZ = z0 + z * step;
      positions.push(worldX, this.sampler.heightAt(worldX, worldZ), worldZ);
      const id = regionAt(worldX, worldZ); const color = regionColor(id, worldX, worldZ, this.season);
      this.sampler.normalAt(worldX, worldZ, normal);
      const slope = Math.max(0, 1 - (normal.y || 1));
      const cliffBoost = Math.min(.24, slope * .52);
      addVertexColor(colors, [Math.min(1, color[0] + cliffBoost), Math.min(1, color[1] + cliffBoost * .8), Math.min(1, color[2] + cliffBoost * .72)]);
    }
    for (let z = 0; z < resolution; z += 1) for (let x = 0; x < resolution; x += 1) {
      const a = z * verticesPerSide + x; const b = a + 1; const c = a + verticesPerSide; const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
    const geometry = new T.k();
    geometry.setAttribute('position', new T.w(new Float32Array(positions), 3));
    geometry.setAttribute('color', new T.w(new Float32Array(colors), 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const material = new T.x({ vertexColors: true, roughness: .96, metalness: 0, flatShading: false });
    material.userData.worldTerrain = true;
    this.mesh = new T.M(geometry, material);
    this.mesh.name = `TerrainChunk_${this.cx}_${this.cz}_LOD${this.lod}`;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.scene.add(this.mesh);
  }

  rebuildGeometry() {}

  setLod(lod) {
    if (lod === this.lod) return;
    this.lod = lod;
    this.disposeMesh();
    this.build();
  }

  setSeason(season) {
    if (season === this.season) return;
    this.season = season;
    this.disposeMesh();
    this.build();
  }

  disposeMesh() {
    if (!this.mesh) return;
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    if (Array.isArray(this.mesh.material)) this.mesh.material.forEach((material) => material.dispose());
    else this.mesh.material.dispose();
    this.mesh = null;
  }

  dispose() { this.disposeMesh(); }
}
