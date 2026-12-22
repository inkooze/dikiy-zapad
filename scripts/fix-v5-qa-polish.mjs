import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const ROOT = process.cwd();
const OUT_VK = path.join(ROOT, 'public', 'assets', 'vk');
const OUT_ORIG = path.join(ROOT, 'public', 'assets', 'orig');
const AUDIT_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\a7db8112-9bf9-4c94-b69e-9f5ff82e950a\\scratch\\v5_audit';
fs.mkdirSync(AUDIT_DIR, { recursive: true });

function loadPng(p) {
  return PNG.sync.read(fs.readFileSync(p));
}
function savePng(png, p) {
  fs.writeFileSync(p, PNG.sync.write(png));
  console.log(`saved ${path.basename(p)} (${png.width}x${png.height})`);
}
function crop(png, x0, y0, w, h) {
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y0 + y) * png.width + (x0 + x)) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = png.data[si];
      out.data[di + 1] = png.data[si + 1];
      out.data[di + 2] = png.data[si + 2];
      out.data[di + 3] = png.data[si + 3];
    }
  }
  return out;
}
function trimAlpha(png, pad = 2) {
  let minX = png.width, minY = png.height, maxX = -1, maxY = -1;
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      if (png.data[(y * png.width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return png;
  const x0 = Math.max(0, minX - pad);
  const y0 = Math.max(0, minY - pad);
  const w = Math.min(png.width - x0, maxX - minX + 1 + pad * 2);
  const h = Math.min(png.height - y0, maxY - minY + 1 + pad * 2);
  return crop(png, x0, y0, w, h);
}
function floodRemove(png, matchFn) {
  const w = png.width, h = png.height;
  const vis = new Uint8Array(w * h);
  const stk = [];
  const push = (x, y) => {
    const i = y * w + x;
    if (vis[i]) return;
    const p = i * 4;
    if (png.data[p + 3] === 0 || matchFn(png.data[p], png.data[p + 1], png.data[p + 2], x, y)) {
      vis[i] = 1;
      stk.push(i);
    }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stk.length) {
    const i = stk.pop();
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  for (let i = 0; i < w * h; i++) {
    if (vis[i]) png.data[i * 4 + 3] = 0;
  }
}

// 1. SPOTLESS obs_wild_pine_snow.png — frost our spotless REAL VK spruce obs_wild_pine.png!
{
  const src = loadPng(path.join(OUT_VK, 'obs_wild_pine.png'));
  const out = new PNG({ width: src.width, height: src.height });
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      const i = (y * src.width + x) * 4;
      const r = src.data[i], g = src.data[i + 1], b = src.data[i + 2], a = src.data[i + 3];
      if (a < 10) { out.data[i + 3] = 0; continue; }
      const isWood = r > g + 8 && r > b + 15 && y > src.height * 0.65;
      if (isWood) {
        out.data[i] = r; out.data[i + 1] = g; out.data[i + 2] = b; out.data[i + 3] = a;
        continue;
      }
      // Natural frost on top/lit green needles
      const upper = y < src.height * 0.82;
      const bright = (r + g + b) / 3;
      const isTopEdge = y > 1 && src.data[((y - 2) * src.width + x) * 4 + 3] < 40;
      const frost = isTopEdge && upper ? 0.85 : (upper && bright > 72 && g >= r) ? Math.min(0.72, (bright - 65) / 95) : 0.14;
      out.data[i] = Math.round(r * (1 - frost) + 235 * frost);
      out.data[i + 1] = Math.round(g * (1 - frost) + 246 * frost);
      out.data[i + 2] = Math.round(b * (1 - frost) + 255 * frost);
      out.data[i + 3] = a;
    }
  }
  savePng(out, path.join(OUT_VK, 'obs_wild_pine_snow.png'));
}

// 2. Clean bldg_station.png — kill grass-green/olive/cyan border blocks around roof gables
{
  const st = loadPng(path.join(OUT_VK, 'bldg_station.png'));
  console.log('station size:', st.width, st.height);
  floodRemove(st, (r, g, b, x, y) => {
    const isGreen = g > r + 14 && g > b + 12;
    const isGrass = g > 95 && g > r * 1.12 && b < g * 0.72;
    const isPaleGrey = r > 175 && g > 175 && b > 170 && Math.abs(r - g) < 20;
    const isSky = b > r + 25 && b > 130;
    const isCornerTop = y < st.height * 0.35 && (x < st.width * 0.38 || x > st.width * 0.62) && (g >= r && g >= b);
    return isGreen || isGrass || isPaleGrey || isSky || isCornerTop;
  });
  savePng(trimAlpha(st, 2), path.join(OUT_VK, 'bldg_station.png'));
}

// 3. Clean bldg_depot.png — erase the baked "Краски: 0 из 35" progress bar & mouse cursor arrow
{
  const dp = loadPng(path.join(OUT_VK, 'bldg_depot.png'));
  console.log('depot size:', dp.width, dp.height);
  // Find & smoothly replace light-blue/cyan progress bar strip in upper-middle of depot roof
  for (let y = 0; y < dp.height; y++) {
    for (let x = 0; x < dp.width; x++) {
      const i = (y * dp.width + x) * 4;
      const r = dp.data[i], g = dp.data[i + 1], b = dp.data[i + 2], a = dp.data[i + 3];
      if (a < 10) continue;
      // Progress bar is cyan/light-blue horizontal band across roof
      const isBarBlue = b > r + 22 && b > 115 && g > 105 && y < dp.height * 0.52 && x > dp.width * 0.28;
      const isGreenText = g > r + 28 && g > b + 20 && y < dp.height * 0.50 && x > dp.width * 0.30;
      const isWhiteCursor = r > 215 && g > 215 && b > 215 && x > dp.width * 0.26 && x < dp.width * 0.42 && y > dp.height * 0.22 && y < dp.height * 0.48;
      if (isBarBlue || isGreenText || isWhiteCursor) {
        // Warm brown roof wood tone matching adjacent shingles
        dp.data[i] = 128;
        dp.data[i + 1] = 84;
        dp.data[i + 2] = 48;
      }
    }
  }
  floodRemove(dp, (r, g, b) => (g > r + 16 && g > b + 12) || (b > r + 30 && b > 140));
  savePng(trimAlpha(dp, 2), path.join(OUT_VK, 'bldg_depot.png'));
}

// 4. Clean pred_wolf.png — remove yellow/orange/star box around the wolf silhouette
{
  const wf = loadPng(path.join(OUT_ORIG, 'pred_wolf.png'));
  console.log('wolf size:', wf.width, wf.height);
  floodRemove(wf, (r, g, b) => {
    const isYellow = r > 175 && g > 130 && b < 110;
    const isOrange = r > 165 && g > 75 && b < 90;
    const isGreen = g > r + 12 && g > b + 10;
    const isPaleStar = r > 215 && g > 205 && b > 130;
    return isYellow || isOrange || isGreen || isPaleStar;
  });
  // Also kill remaining bright yellow star pixels hugging the wolf body at bottom
  for (let y = Math.floor(wf.height * 0.55); y < wf.height; y++) {
    for (let x = 0; x < wf.width; x++) {
      const i = (y * wf.width + x) * 4;
      const r = wf.data[i], g = wf.data[i + 1], b = wf.data[i + 2];
      if (r > 180 && g > 145 && b < 120) wf.data[i + 3] = 0;
    }
  }
  savePng(trimAlpha(wf, 2), path.join(OUT_ORIG, 'pred_wolf.png'));
}

// 5. Clean deco_lamp.png & deco_bench.png — strip grass & cobblestone corners cleanly
{
  const lm = loadPng(path.join(OUT_ORIG, 'deco_lamp.png'));
  console.log('lamp size:', lm.width, lm.height);
  floodRemove(lm, (r, g, b) => {
    const isGrass = g > r + 12 && g > b + 10;
    const isGreyBg = Math.abs(r - g) < 16 && Math.abs(g - b) < 16 && r > 125;
    const isTanBg = r > 140 && g > 120 && b > 95 && r - b < 55;
    return isGrass || isGreyBg || isTanBg;
  });
  savePng(trimAlpha(lm, 2), path.join(OUT_ORIG, 'deco_lamp.png'));

  const bn = loadPng(path.join(OUT_ORIG, 'deco_bench.png'));
  console.log('bench size:', bn.width, bn.height);
  floodRemove(bn, (r, g, b) => {
    const isGrass = g > r + 12 && g > b + 10;
    const isLightStone = r > 150 && g > 142 && b > 128 && Math.abs(r - b) < 28;
    const isCoolStone = Math.abs(r - g) < 16 && Math.abs(g - b) < 16 && r > 110;
    return isGrass || isLightStone || isCoolStone;
  });
  savePng(trimAlpha(bn, 2), path.join(OUT_ORIG, 'deco_bench.png'));
}

// 6. Soften bldg_greenhouse.png hard vertical right edge
{
  const gh = loadPng(path.join(OUT_VK, 'bldg_greenhouse.png'));
  for (let y = 0; y < gh.height; y++) {
    for (let x = gh.width - 10; x < gh.width; x++) {
      const i = (y * gh.width + x) * 4;
      if (gh.data[i + 3] > 0) {
        const t = (gh.width - 1 - x) / 10;
        gh.data[i + 3] = Math.round(gh.data[i + 3] * Math.max(0, Math.min(1, t)));
      }
    }
  }
  savePng(gh, path.join(OUT_VK, 'bldg_greenhouse.png'));
}

// Render visual audit sheet on bright magenta-check / grass background
const list = [
  ['pine_snow', path.join(OUT_VK, 'obs_wild_pine_snow.png'), '#e7f2f9'],
  ['station', path.join(OUT_VK, 'bldg_station.png'), '#6abc1c'],
  ['depot', path.join(OUT_VK, 'bldg_depot.png'), '#6abc1c'],
  ['wolf', path.join(OUT_ORIG, 'pred_wolf.png'), '#488227'],
  ['lamp', path.join(OUT_ORIG, 'deco_lamp.png'), '#6fb83b'],
  ['bench', path.join(OUT_ORIG, 'deco_bench.png'), '#6fb83b'],
];
const cellW = 240, cellH = 220;
const sheet = new PNG({ width: cellW * 3, height: cellH * 2 });
list.forEach(([label, fp, bg], idx) => {
  const cx = (idx % 3) * cellW;
  const cy = Math.floor(idx / 3) * cellH;
  const br = parseInt(bg.slice(1, 3), 16);
  const bgG = parseInt(bg.slice(3, 5), 16);
  const bb = parseInt(bg.slice(5, 7), 16);
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      const si = ((cy + y) * sheet.width + (cx + x)) * 4;
      sheet.data[si] = br; sheet.data[si + 1] = bgG; sheet.data[si + 2] = bb; sheet.data[si + 3] = 255;
    }
  }
  const img = loadPng(fp);
  const sc = Math.min((cellW - 20) / img.width, (cellH - 20) / img.height);
  const dw = Math.round(img.width * sc);
  const dh = Math.round(img.height * sc);
  const ox = cx + Math.round((cellW - dw) / 2);
  const oy = cy + Math.round((cellH - dh) / 2);
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const sx = Math.min(img.width - 1, Math.floor(x / sc));
      const sy = Math.min(img.height - 1, Math.floor(y / sc));
      const pi = (sy * img.width + sx) * 4;
      const a = img.data[pi + 3] / 255;
      if (a <= 0.01) continue;
      const si = ((oy + y) * sheet.width + (ox + x)) * 4;
      sheet.data[si] = Math.round(img.data[pi] * a + sheet.data[si] * (1 - a));
      sheet.data[si + 1] = Math.round(img.data[pi + 1] * a + sheet.data[si + 1] * (1 - a));
      sheet.data[si + 2] = Math.round(img.data[pi + 2] * a + sheet.data[si + 2] * (1 - a));
    }
  }
});
const auditPath = path.join(AUDIT_DIR, 'audit_qa_polish.png');
fs.writeFileSync(auditPath, PNG.sync.write(sheet));
console.log('AUDIT_SHEET:', auditPath);
