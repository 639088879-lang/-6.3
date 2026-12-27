import fs from 'node:fs';

const width = 1600;
const height = 900;
const clumpXs = [400, 800, 1200];
const panicles = [
  [-74, 0, 0.93, -0.16], [-42, -6, 1.02, -0.09], [-12, 3, 1.08, -0.03],
  [22, -3, 0.99, 0.08], [54, 4, 1.08, 0.14], [-57, 10, 0.84, -0.22],
  [41, 7, 0.88, 0.18], [-22, 18, 1.13, -0.04], [12, 13, 1.17, 0.04],
];

function grain(x, y, angle, scale, index) {
  const w = 12 * scale;
  const h = 27 * scale;
  const dx = Math.cos(angle) * h;
  const dy = Math.sin(angle) * h;
  const px = -Math.sin(angle) * w;
  const py = Math.cos(angle) * w;
  const tipX = x + dx;
  const tipY = y + dy;
  const c = index % 3 === 0 ? '#f6d675' : index % 3 === 1 ? '#e9a83b' : '#c97824';
  return `<path d="M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + px * .52).toFixed(1)} ${(y + py * .52).toFixed(1)} Q ${(x + dx * .55 + px * .25).toFixed(1)} ${(y + dy * .55 + py * .25).toFixed(1)} ${(tipX + px * .13).toFixed(1)} ${(tipY + py * .13).toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(tipX - px * .13).toFixed(1)} ${(tipY - py * .13).toFixed(1)} Q ${(x + dx * .55 - px * .25).toFixed(1)} ${(y + dy * .55 - py * .25).toFixed(1)} ${(x - px * .52).toFixed(1)} ${(y - py * .52).toFixed(1)} Z" fill="${c}" stroke="#8d4c16" stroke-opacity=".35" stroke-width="1"/>`;
}

function makePanicle(cx, offset, scale, lean, clumpIndex) {
  const baseY = 668 + offset * .08;
  const topY = baseY - 315 * scale;
  const topX = cx + lean * 70 * scale;
  let content = `<path d="M ${cx + offset * .2} ${baseY} C ${cx + offset * .15} ${baseY - 105 * scale}, ${cx + offset * .3 + lean * 10} ${baseY - 210 * scale}, ${topX} ${topY}" fill="none" stroke="#60762b" stroke-width="7" stroke-linecap="round"/><path d="M ${topX} ${topY + 25} C ${topX - lean * 14} ${topY + 100}, ${topX + lean * 10} ${topY + 190}, ${topX - lean * 8} ${topY + 274}" fill="none" stroke="#b37a21" stroke-width="4" stroke-linecap="round"/>`;
  for (let branch = 0; branch < 5; branch += 1) {
    const t = (branch + 1) / 6;
    const y = topY + 35 + t * 205 * scale;
    const x = topX + lean * (y - topY) * .12;
    const side = branch % 2 ? -1 : 1;
    const endX = x + side * (42 + branch * 3) * scale;
    const endY = y + 21 * scale;
    content += `<path d="M ${x.toFixed(1)} ${y.toFixed(1)} Q ${(x + side * 18 * scale).toFixed(1)} ${(y + 6 * scale).toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}" fill="none" stroke="#b37a21" stroke-width="3" stroke-linecap="round"/>`;
    for (let g = 0; g < 2; g += 1) {
      const f = .42 + g * .42;
      const gx = x + (endX - x) * f;
      const gy = y + (endY - y) * f;
      const angle = side * (.22 + g * .08) - .86;
      content += grain(gx, gy, angle, scale * (.76 + g * .05), branch * 2 + g + clumpIndex);
    }
  }
  return content;
}

let plants = '';
for (let c = 0; c < clumpXs.length; c += 1) {
  plants += `<ellipse cx="${clumpXs[c]}" cy="690" rx="126" ry="24" fill="#0b1b12" opacity=".5"/>`;
  for (const [offset, yOffset, scale, lean] of panicles) plants += makePanicle(clumpXs[c], offset, scale + yOffset * .001, lean, c);
}

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5b6b4d"/><stop offset=".54" stop-color="#273a28"/><stop offset="1" stop-color="#0d1711"/></linearGradient>
    <linearGradient id="mist" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#f0d67a" stop-opacity="0"/><stop offset=".5" stop-color="#f0d67a" stop-opacity=".18"/><stop offset="1" stop-color="#f0d67a" stop-opacity="0"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>
  <ellipse cx="800" cy="270" rx="620" ry="180" fill="url(#mist)" filter="url(#soft)"/>
  <path d="M0 690 Q320 650 640 695 T1280 690 T1600 698 V900 H0 Z" fill="#122519"/>
  <g opacity=".98">${plants}</g>
  <rect x="44" y="38" width="1512" height="100" rx="18" fill="#09130d" fill-opacity=".68" stroke="#f0d67a" stroke-opacity=".25"/>
  <text x="78" y="73" fill="#efbd4d" font-family="system-ui,sans-serif" font-size="14" font-weight="700" letter-spacing="4">青野 · 漫游 / RICE CLOSEUP</text>
  <text x="78" y="112" fill="#fff3c7" font-family="system-ui,sans-serif" font-size="31" font-weight="700">成熟稻穗 · 3 丛并排特写</text>
  <rect x="1178" y="62" width="328" height="50" rx="25" fill="#3f2b0f" fill-opacity=".8" stroke="#f7c95d" stroke-opacity=".6"/>
  <text x="1342" y="94" text-anchor="middle" fill="#ffe49a" font-family="system-ui,sans-serif" font-size="15">LOD0 · 近景 · 2,790 面 / 丛</text>
  <rect x="44" y="760" width="1512" height="98" rx="18" fill="#09130d" fill-opacity=".72" stroke="#f0d67a" stroke-opacity=".2"/>
  <text x="78" y="796" fill="#f6d675" font-family="system-ui,sans-serif" font-size="15" font-weight="700">每丛 9 穗</text>
  <text x="78" y="826" fill="#d7d9bd" font-family="system-ui,sans-serif" font-size="14">细长带尖谷粒 · 穗轴细 · 分枝散开 · 根部茎秆连续</text>
  <text x="1190" y="796" fill="#f6d675" font-family="ui-monospace,monospace" font-size="14">#E9A83B  暖金</text>
  <text x="1190" y="822" fill="#f6d675" font-family="ui-monospace,monospace" font-size="14">#F6D675  浅金</text>
  <text x="1190" y="848" fill="#c97824" font-family="ui-monospace,monospace" font-size="14">#8D4C16  里层 AO</text>
</svg>`;

fs.mkdirSync('screenshots', { recursive: true });
fs.writeFileSync('screenshots/rice_closeup_step1.svg', svg);
console.log('Wrote screenshots/rice_closeup_step1.svg');
