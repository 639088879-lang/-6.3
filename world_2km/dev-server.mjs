import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { extname, join, relative, sep } from 'node:path';

// Convert the file URL before joining request paths (drive letters, spaces, Unicode).
const workspace = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.PORT || 4173);
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2',
  '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
};

export function previewPath(urlPath) {
  const decoded = decodeURIComponent((urlPath || '/').split('?')[0]);
  const candidate = decoded === '/' ? '/index.html' : decoded;
  const absolute = join(workspace, candidate);
  if (!absolute.startsWith(workspace)) return null;
  // The local UE project and its reference images are outside the preview.
  if (relative(workspace, absolute).split(sep)[0].toLowerCase() === 'ue_qingye') return null;
  if (existsSync(absolute) && statSync(absolute).isDirectory()) return join(absolute, 'index.html');
  if (decoded.endsWith('/') && !existsSync(absolute)) return join(absolute, 'index.html');
  return absolute;
}

export const server = createServer((request, response) => {
  const file = previewPath(request.url);
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }
  response.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(response);
});

if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(port, '127.0.0.1', () => {
  console.log(`Qingye 4 km preview: http://127.0.0.1:${port}/world_2km/`);
  console.log('Local high-fidelity asset streaming scaffold is enabled.');
});
