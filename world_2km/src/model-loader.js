import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import DracoDecoderModule from '../vendor/draco/decoder.js';
import { ASSET_MANIFEST } from './config.js?v=20261230-17';

const attributes = { POSITION:'position', NORMAL:'normal', TEXCOORD_0:'uv', TEXCOORD_1:'uv1' };
const widths = { SCALAR:1, VEC2:2, VEC3:3 };

async function download(url, signal) {
  const response = await fetch(url, {signal});
  if (!response.ok) throw Error(url.pathname+' '+response.status);
  return response.arrayBuffer();
}

async function webp(bytes) {
  const url = URL.createObjectURL(new Blob([bytes], {type:'image/webp'}));
  try {
    return await new T.T().loadAsync(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Copy out of the WASM heap before freeing the mesh or growing memory again.
function decompress(module, bytes, extension, geometry) {
  const decoder = new module.Decoder(), mesh = new module.Mesh();
  const buffer = new module.DecoderBuffer();
  function copy(ArrayType, count, read) {
    const size = count * ArrayType.BYTES_PER_ELEMENT;
    const ptr = module._malloc(size);
    try {
      if (!read(size, ptr)) throw Error('Invalid Draco attribute');
      return new ArrayType(module.HEAPU8.buffer, ptr, count).slice();
    } finally {
      module._free(ptr);
    }
  }
  try {
    buffer.Init(bytes, bytes.length);
    const status = decoder.DecodeBufferToMesh(buffer, mesh);
    if (!status.ok() || !mesh.ptr) throw Error(status.error_msg());
    const n = mesh.num_points();
    const indices = copy(n>65534 ? Uint32Array : Uint16Array, mesh.num_faces()*3, (size, ptr) =>
      n>65534 ? decoder.GetTrianglesUInt32Array(mesh,size,ptr) : decoder.GetTrianglesUInt16Array(mesh,size,ptr));
    geometry.setIndex(new T.w(indices,1));
    for (const [semantic,id] of Object.entries(extension.attributes)) {
      const attr = decoder.GetAttributeByUniqueId(mesh,id);
      const width = attr.num_components();
      const data = copy(Float32Array,n*width,(size,ptr) =>
        decoder.GetAttributeDataArrayForAllPoints(mesh,attr,module.DT_FLOAT32,size,ptr));
      geometry.setAttribute(attributes[semantic],new T.w(data,width));
    }
  } finally {
    module.destroy(buffer);
    module.destroy(mesh);
    module.destroy(decoder);
  }
}

// The shipped files have one baked, rigid mesh per scene. The two existing
// landmark trees share an uncompressed GLB with external WebP maps.
async function unpack(entry, buffer, source, decorate) {
  const {url,key,controller} = entry;
  const view = new DataView(buffer);
  const word = offset => view.getUint32(offset,true);
  if (word(0)!==0x46546c67 || word(4)!==2 || word(8)!==buffer.byteLength) throw Error('Invalid GLB '+key);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,word(12))));
  const bin = 28+word(12);
  const bytes = id => {
    const v = json.bufferViews[id];
    return new Uint8Array(buffer,bin+(v.byteOffset||0),v.byteLength);
  };
  function raw(index) {
    const a = json.accessors[index], data = bytes(a.bufferView);
    const ArrayType = {5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    return new T.w(new ArrayType(buffer,data.byteOffset+(a.byteOffset||0),a.count*widths[a.type]),widths[a.type]);
  }
  const module = json.extensionsUsed?.includes('KHR_draco_mesh_compression') ? await source.decoder() : null;
  const maps = new Map();
  function texture(info, color=false) {
    if (!info) return null;
    const channel = info.texCoord ?? 0;
    const id = info.index+':'+channel;
    if (!maps.has(id)) maps.set(id,(async () => {
      const image = json.images[json.textures[info.index].extensions.EXT_texture_webp.source];
      const data = image.uri ? await source.read(new URL(image.uri,url),controller.signal) : bytes(image.bufferView);
      const map = await source.image(data);
      if (controller.signal.aborted) { map.dispose(); return null; }
      map.flipY = false;
      map.channel = channel;
      map.wrapS = map.wrapT = T.E;
      map.anisotropy = 4;
      if (color) map.colorSpace = T.S;
      entry.textures.add(map);
      return map;
    })());
    return maps.get(id);
  }
  await Promise.all(json.materials.map(async (def,i) => {
    const pbr = def.pbrMetallicRoughness;
    const [map, normalMap, roughnessMap] = await Promise.all([
      texture(pbr.baseColorTexture,true), texture(def.normalTexture), texture(pbr.metallicRoughnessTexture),
    ]);
    if (controller.signal.aborted) return;
    const part = def.extras?.part ?? def.name;
    const material = new T.x({
      map, normalMap, roughnessMap, metalness:0, roughness:pbr.roughnessFactor ?? 1,
      side:def.doubleSided ? T.X : 0, shadowSide:T.X,
      alphaTest:def.alphaMode==='MASK' ? def.alphaCutoff : 0,
    });
    material.name = def.name;
    entry.materials.set(i,material);
    decorate(material,part,key);
  }));
  if (controller.signal.aborted) return;
  const levels = [];
  for (const scene of json.scenes) {
    const level = [];
    for (const index of scene.nodes) {
      const node = json.nodes[index];
      if (node.matrix || node.translation || node.rotation || node.scale) throw Error('Expected baked GLB '+key);
      for (const prim of json.meshes[node.mesh].primitives) {
        const geometry = new T.k();
        entry.geometry.push(geometry);
        const extension = prim.extensions?.KHR_draco_mesh_compression;
        if (extension) decompress(module,bytes(extension.bufferView),extension,geometry);
        else {
          geometry.setIndex(raw(prim.indices));
          for (const [semantic,id] of Object.entries(prim.attributes)) geometry.setAttribute(attributes[semantic],raw(id));
        }
        if (geometry.index.count!==json.accessors[prim.indices].count) throw Error('Unexpected face count '+key);
        geometry.computeBoundingSphere();
        const def = json.materials[prim.material];
        level.push({geometry,material:entry.materials.get(prim.material),part:def.extras?.part ?? def.name});
      }
    }
    levels.push(level);
  }
  entry.levels = levels;
}

export class LocalAssetStreamer {
  constructor({read=download,image=webp,decoder=DracoDecoderModule}={}) {
    this.read = read;
    this.image = image;
    this.decoder = () => this.module ??= read(new URL('../vendor/draco/draco_decoder_gltf.wasm',import.meta.url))
      .then(wasmBinary => decoder({wasmBinary}));
    this.entries = new Map();
    this.dirty = new Set();
    this.errors = [];
    this.frame = 0;
    this.stats = {requests:0,bytes:0,resident:0,disposed:0};
  }

  request(key,decorate,tile) {
    let entry = this.entries.get(key);
    if (!entry) {
      const path = key==='elder' ? 'grove/elder' : 'models/'+ASSET_MANIFEST[key];
      const url = new URL('../assets/'+path+'.glb',import.meta.url);
      url.search=new URL(import.meta.url).search;
      const controller = new AbortController();
      entry = {key,url,controller,waiting:new Set(),refs:0,materials:new Map(),textures:new Set(),geometry:[]};
      this.entries.set(key,entry);
      this.stats.requests++;
      this.stats.resident++;
      entry.promise = this.read(url,controller.signal).then(async data => {
        if (controller.signal.aborted) return;
        this.stats.bytes += data.byteLength;
        await unpack(entry,data,this,decorate);
        if (controller.signal.aborted) return;
        for (const owner of entry.waiting) this.dirty.add(owner);
        entry.waiting.clear();
        entry.used = this.frame;
      }).catch(error => {
        if (controller.signal.aborted) return;
        entry.failed = true;
        entry.waiting.clear();
        this.errors.push(key+' '+String(error));
        console.error(key,error);
      });
    }
    entry.used = this.frame;
    if (tile && !entry.levels && !entry.failed) entry.waiting.add(tile);
    return entry.levels ? entry : null;
  }

  forget(tile) {
    for (const entry of this.entries.values()) entry.waiting.delete(tile);
  }

  get pending() {
    return [...this.entries.values()].filter(entry=>!entry.levels && !entry.failed).length;
  }

  collect(force=false) {
    this.frame++;
    for (const [key,entry] of this.entries) {
      if (entry.refs) entry.used = this.frame;
      if (!force && (this.frame-entry.used<90 || entry.waiting.size)) continue;
      entry.controller.abort();
      entry.waiting.clear();
      entry.geometry.forEach(g=>g.dispose());
      entry.materials.forEach(m=>m.dispose());
      entry.textures.forEach(t=>t.dispose());
      this.entries.delete(key);
      this.stats.disposed++;
      this.stats.resident--;
    }
  }

  dispose() { this.collect(true); this.dirty.clear(); }
}
