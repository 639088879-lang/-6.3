#!/usr/bin/env node
/*
 * Offline audit for the assets captured from the public deployment.
 * Uses only Node.js built-ins so it can run without installing dependencies.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(process.argv[2] || 'staging_inspect');
const assetsRoot = path.join(root, 'assets');
const outputPath = path.join(root, 'audit_summary.json');

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function rel(file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function mediaType(file) {
  const ext = path.extname(file).toLowerCase();
  return ({
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ktx2': 'image/ktx2',
  })[ext] || 'application/octet-stream';
}

function resourceFiles() {
  const files = [];
  const index = path.join(root, 'index.html');
  if (fs.existsSync(index)) files.push(index);
  files.push(...walk(assetsRoot));
  return files;
}

function sizeStats(files) {
  return files.map((file) => {
    const data = fs.readFileSync(file);
    const gzip = zlib.gzipSync(data, { level: 9 }).length;
    return {
      file: rel(file),
      mediaType: mediaType(file),
      bytes: data.length,
      gzipBytes: gzip,
      gzipRatio: data.length ? Number((gzip / data.length).toFixed(4)) : 0,
    };
  });
}

function readJsonChunk(buffer) {
  if (buffer.length < 20 || buffer.toString('ascii', 0, 4) !== 'glTF') {
    throw new Error('missing glTF magic header');
  }
  const version = buffer.readUInt32LE(4);
  const declaredLength = buffer.readUInt32LE(8);
  let offset = 12;
  let json = null;
  const chunks = [];
  const binChunks = [];
  while (offset + 8 <= buffer.length) {
    const chunkLength = buffer.readUInt32LE(offset);
    const chunkType = buffer.toString('ascii', offset + 4, offset + 8);
    const start = offset + 8;
    const end = start + chunkLength;
    if (end > buffer.length) throw new Error(`truncated ${chunkType} chunk`);
    const body = buffer.subarray(start, end);
    chunks.push({ type: chunkType, bytes: chunkLength });
    if (chunkType === 'JSON' && json === null) {
      const text = body.toString('utf8').replace(/\u0000+$/g, '').trim();
      json = JSON.parse(text);
    } else if (chunkType === 'BIN\u0000' || chunkType === 'BIN ') {
      binChunks.push(body);
    }
    offset = end;
  }
  if (!json) throw new Error('missing JSON chunk');
  return { version, declaredLength, json, bin: binChunks[0] || Buffer.alloc(0), chunks };
}

function readDataUri(uri) {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(uri || '');
  if (!match) return null;
  return match[2] ? Buffer.from(match[3], 'base64') : Buffer.from(decodeURIComponent(match[3]));
}

function imageDimensions(data, mimeType = '') {
  if (!data || data.length < 10) return null;
  if (data[0] === 0x89 && data.toString('ascii', 1, 4) === 'PNG') {
    if (data.length >= 24) return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), format: 'PNG' };
  }
  if (data[0] === 0xff && data[1] === 0xd8) {
    let i = 2;
    while (i + 9 < data.length) {
      if (data[i] !== 0xff) { i += 1; continue; }
      while (data[i] === 0xff) i += 1;
      const marker = data[i++];
      if (marker === 0xd8 || marker === 0xd9) continue;
      if (i + 1 >= data.length) break;
      const length = data.readUInt16BE(i);
      const sof = (marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf);
      if (sof && i + 7 < data.length) {
        return { height: data.readUInt16BE(i + 3), width: data.readUInt16BE(i + 5), format: 'JPEG' };
      }
      i += Math.max(length, 2);
    }
  }
  if (data.length >= 30 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') {
    const kind = data.toString('ascii', 12, 16);
    if (kind === 'VP8X' && data.length >= 30) {
      return { width: 1 + data[24] + (data[25] << 8) + (data[26] << 16), height: 1 + data[27] + (data[28] << 8) + (data[29] << 16), format: 'WEBP' };
    }
  }
  return { format: mimeType || 'unknown' };
}

function countTriangles(mode, count) {
  if (mode === 5 || mode === 6) return Math.max(0, count - 2);
  if (mode === 4 || mode === undefined || mode === null) return Math.floor(count / 3);
  if (mode === 1) return Math.floor(count / 2);
  if (mode === 2 || mode === 3) return Math.max(0, count - 1);
  return 0;
}

function hasExtension(value, name) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((item) => hasExtension(item, name));
  if (Object.prototype.hasOwnProperty.call(value, name)) return true;
  return Object.values(value).some((item) => hasExtension(item, name));
}

function parseGlb(file) {
  const result = { file: rel(file), bytes: fs.statSync(file).size };
  try {
    const { version, declaredLength, json, bin, chunks } = readJsonChunk(fs.readFileSync(file));
    const accessors = json.accessors || [];
    let vertices = 0;
    let triangles = 0;
    let primitiveCount = 0;
    for (const mesh of json.meshes || []) {
      for (const primitive of mesh.primitives || []) {
        primitiveCount += 1;
        const positionIndex = primitive.attributes?.POSITION;
        const positionCount = positionIndex === undefined ? 0 : (accessors[positionIndex]?.count || 0);
        vertices += positionCount;
        const indexCount = primitive.indices === undefined
          ? positionCount
          : (accessors[primitive.indices]?.count || 0);
        triangles += countTriangles(primitive.mode, indexCount);
      }
    }

    const images = (json.images || []).map((image, index) => {
      let data = null;
      let embedded = false;
      if (image.bufferView !== undefined) {
        const view = json.bufferViews?.[image.bufferView];
        if (view) {
          const start = (view.byteOffset || 0);
          data = bin.subarray(start, start + (view.byteLength || 0));
          embedded = true;
        }
      } else if (image.uri?.startsWith('data:')) {
        data = readDataUri(image.uri);
        embedded = Boolean(data);
      }
      const dims = imageDimensions(data, image.mimeType);
      return {
        index,
        name: image.name || null,
        mimeType: image.mimeType || null,
        embedded,
        bytes: data?.length || null,
        width: dims?.width || null,
        height: dims?.height || null,
        format: dims?.format || null,
      };
    });
    const textures = (json.textures || []).map((texture, index) => ({
      index,
      source: texture.source ?? null,
      image: texture.source === undefined ? null : images[texture.source] || null,
    }));
    const materials = (json.materials || []).map((material, index) => ({
      index,
      name: material.name || null,
      alphaMode: material.alphaMode || 'OPAQUE',
      doubleSided: Boolean(material.doubleSided),
    }));
    const extensionsUsed = json.extensionsUsed || [];
    const extensionsRequired = json.extensionsRequired || [];
    const draco = extensionsUsed.includes('KHR_draco_mesh_compression') || hasExtension(json, 'KHR_draco_mesh_compression');
    const meshopt = extensionsUsed.includes('EXT_meshopt_compression') || hasExtension(json, 'EXT_meshopt_compression');
    result.ok = true;
    result.version = version;
    result.declaredLength = declaredLength;
    result.chunks = chunks;
    result.meshes = (json.meshes || []).length;
    result.primitives = primitiveCount;
    result.vertices = vertices;
    result.triangles = triangles;
    result.materials = materials;
    result.images = images;
    result.textures = textures;
    result.extensionsUsed = extensionsUsed;
    result.extensionsRequired = extensionsRequired;
    result.compression = { draco, meshopt };
  } catch (error) {
    result.ok = false;
    result.error = error instanceof Error ? error.message : String(error);
  }
  return result;
}

function sourceMapAudit(files) {
  const mapFiles = files.filter((file) => file.endsWith('.map')).map(rel);
  const referenced = [];
  for (const file of files) {
    if (!/\.(js|css)$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const matches = [...text.matchAll(/[#@]\s*sourceMappingURL\s*=\s*([^\s*]+)\s*\*?\/?/g)];
    for (const match of matches) referenced.push({ file: rel(file), reference: match[1] });
  }
  const jsFiles = files.filter((file) => file.endsWith('.js')).map(rel);
  const cssFiles = files.filter((file) => file.endsWith('.css')).map(rel);
  const html = fs.existsSync(path.join(root, 'index.html')) ? fs.readFileSync(path.join(root, 'index.html'), 'utf8') : '';
  const moduleScripts = [...html.matchAll(/<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
  const preloadScripts = [...html.matchAll(/<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']+)["']/gi)].map((m) => m[1]);
  return {
    mapFiles,
    referenced,
    hasSourceMaps: mapFiles.length > 0 || referenced.length > 0,
    jsFiles,
    cssFiles,
    moduleScripts,
    preloadScripts,
    likelyBundled: jsFiles.length <= 3 && moduleScripts.length <= 1,
  };
}

const files = resourceFiles();
const sizes = sizeStats(files);
const glbs = files.filter((file) => file.toLowerCase().endsWith('.glb')).map(parseGlb);
const sourceMaps = sourceMapAudit(files);
const summary = {
  generatedAt: new Date().toISOString(),
  root,
  resourceCount: files.length,
  resources: sizes,
  rankings: {
    raw: [...sizes].sort((a, b) => b.bytes - a.bytes),
    gzip: [...sizes].sort((a, b) => b.gzipBytes - a.gzipBytes),
  },
  sourceMaps,
  glbs,
};
fs.writeFileSync(outputPath, `${JSON.stringify(summary, null, 2)}\n`);

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MiB`;
}

console.log(`Resource count: ${files.length}`);
console.log('\nRaw size ranking');
for (const item of summary.rankings.raw) console.log(`${formatBytes(item.bytes).padStart(10)}  ${item.file}`);
console.log('\nGzip size ranking');
for (const item of summary.rankings.gzip) console.log(`${formatBytes(item.gzipBytes).padStart(10)}  ${item.file}`);
console.log('\nSource map / module audit');
console.log(JSON.stringify(sourceMaps, null, 2));
console.log('\nGLB audit');
for (const item of glbs) console.log(JSON.stringify(item));
console.log(`\nWrote ${path.relative(process.cwd(), outputPath)}`);
