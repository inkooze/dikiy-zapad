import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const ARCHIVE = path.resolve('art-vk-archive');
const OUT_VK = path.resolve('public/assets/vk');
const OUT_ICONS = path.resolve('public/assets/icons');

function loadPng(p) {
  const png = PNG.sync.read(fs.readFileSync(p));
  return { width: png.width, height: png.height, data: Buffer.from(png.data) };
}
function loadJpg(rel) {
  const raw = jpeg.decode(fs.readFileSync(path.join(ARCHIVE, rel)), { useTArray: true, formatAsRGBA: true });
  return { width: raw.width, height: raw.height, data: Buffer.from(raw.data) };
}
function savePng(img, p) {
  const png = new PNG({ width: img.width, height: img.height });
  img.data.copy(png.data);
  fs.writeFileSync(p, PNG.sync.write(png));
}
function cropImg(img, x0, y0, w, h) {
  const sx = Math.max(0, Math.floor(x0)), sy = Math.max(0, Math.floor(y0));
  const ex = Math.min(img.width, Math.floor(x0 + w)), ey = Math.min(img.height, Math.floor(y0 + h));
  const cw = Math.max(1, ex - sx), ch = Math.max(1, ey - sy);
  const out = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const off = ((sy + y) * img.width + sx) * 4;
    img.data.copy(out, y * cw * 4, off, off + cw * 4);
  }
  return { width: cw, height: ch, data: out };
}
function trimTransparent(img, pad = 2) {
  let minX = img.width, minY = img.height, maxX = -1, maxY = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x; if (y < minY) minY = y;
        if (x > maxX) maxX = x; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return img;
  const x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad);
  return cropImg(img, x0, y0, Math.min(img.width, maxX + pad + 1) - x0, Math.min(img.height, maxY + pad + 1) - y0);
}
function rgbToHsv(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max];
}
function makeGrassMatcher(img, allowShadow = false) {
  let rs = 0, gs = 0, bs = 0, n = 0;
  for (let y = 12; y < Math.min(50, img.height); y += 2) {
    for (let x = 12; x < Math.min(50, img.width); x += 2) {
      const o = (y * img.width + x) * 4;
      const [h, s, v] = rgbToHsv(img.data[o], img.data[o + 1], img.data[o + 2]);
      if (h >= 70 && h <= 130 && s >= 0.5 && v >= 0.35) { rs += img.data[o]; gs += img.data[o + 1]; bs += img.data[o + 2]; n++; }
    }
  }
  const mr = n ? rs / n : 96, mg = n ? gs / n : 176, mb = n ? bs / n : 22;
  return (r, g, b) => {
    const [h, s, v] = rgbToHsv(r, g, b);
    if (g > 115 && r < 82 && b < 82 && g - r > 55 && g - b > 45) return true;
    const dist = Math.hypot(r - mr, g - mg, b - mb);
    if (dist < 42 && g > r + 24 && g > b + 55) return true;
    if (h >= 76 && h <= 106 && s >= 0.62 && v >= 0.50 && g - r >= 26 && g - b >= 68) return true;
    if (allowShadow && h >= 76 && h <= 108 && s >= 0.60 && v >= 0.25 && v <= 0.56 && b < 46 && g - b > 46 && g - r > 16) return true;
    return false;
  };
}
function floodFillRemoveBg(img, isBgFn) {
  const { width: w, height: h } = img;
  const out = Buffer.from(img.data);
  const vis = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let hd = 0, tl = 0;
  const seed = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x; if (vis[p]) return;
    const o = p * 4;
    if (isBgFn(out[o], out[o + 1], out[o + 2])) { vis[p] = 1; q[tl++] = p; }
  };
  for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
  for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
  while (hd < tl) {
    const p = q[hd++]; out[p * 4 + 3] = 0;
    const x = p % w, y = (p - x) / w;
    if (x > 0) seed(x - 1, y); if (x + 1 < w) seed(x + 1, y);
    if (y > 0) seed(x, y - 1); if (y + 1 < h) seed(x, y + 1);
  }
  return { width: w, height: h, data: out };
}
function keepLargestComponent(img) {
  const { width: w, height: h, data } = img;
  const vis = new Int32Array(w * h).fill(-1);
  const q = new Int32Array(w * h);
  let bestId = -1, bestCount = 0, cid = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p0 = y * w + x;
      if (vis[p0] !== -1 || data[p0 * 4 + 3] <= 20) continue;
      let hd = 0, tl = 0, cnt = 0;
      vis[p0] = cid; q[tl++] = p0;
      while (hd < tl) {
        const p = q[hd++]; cnt++;
        const px = p % w, py = (p - px) / w;
        for (let dy = -2; dy <= 2; dy++) {
          const ny = py + dy; if (ny < 0 || ny >= h) continue;
          for (let dx = -2; dx <= 2; dx++) {
            const nx = px + dx; if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (vis[np] === -1 && data[np * 4 + 3] > 20) { vis[np] = cid; q[tl++] = np; }
          }
        }
      }
      if (cnt > bestCount) { bestCount = cnt; bestId = cid; }
      cid++;
    }
  }
  if (bestId === -1) return trimTransparent(img, 2);
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (vis[i] === bestId) {
      const o = i * 4;
      out[o] = data[o]; out[o + 1] = data[o + 1]; out[o + 2] = data[o + 2]; out[o + 3] = data[o + 3];
    }
  }
  return trimTransparent({ width: w, height: h, data: out }, 2);
}

// 1. Strip thin horizontal tan ribbon bar from TOP of ALL icons & ani_horse/tree_*
function stripTopTitleBar(img) {
  let maxCut = 0;
  for (let y = 0; y < Math.min(18, img.height - 24); y++) {
    let tanCount = 0;
    let totalOpaque = 0;
    for (let x = 0; x < img.width; x++) {
      const o = (y * img.width + x) * 4;
      if (img.data[o + 3] > 20) {
        totalOpaque++;
        const r = img.data[o], g = img.data[o + 1], b = img.data[o + 2];
        // Tan/beige title bar edge line
        if (r > 165 && g > 140 && b > 95 && r - b < 95 && Math.abs(r - g) < 42) tanCount++;
      }
    }
    if (totalOpaque > img.width * 0.45 && tanCount > totalOpaque * 0.7) maxCut = y + 2;
  }
  if (maxCut > 0) {
    return trimTransparent(cropImg(img, 0, maxCut, img.width, img.height - maxCut), 2);
  }
  return img;
}

for (const dir of [OUT_ICONS, OUT_VK]) {
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.png')) continue;
    if (dir === OUT_VK && !/^(ani_horse|ani_cow|ani_bull|tree_)/.test(f)) continue;
    const p = path.join(dir, f);
    savePng(stripTopTitleBar(loadPng(p)), p);
  }
}

// 2. Fix tree_peach bottom text ("Урожай: 3ч 0м")
for (const p of [
  path.join(OUT_ICONS, 'tree_peach.png'),
  path.join(OUT_VK, 'tree_peach_s2.png'),
  path.join(OUT_VK, 'tree_peach_s3.png'),
  path.join(OUT_VK, 'tree_peach_s4.png'),
]) {
  if (!fs.existsSync(p)) continue;
  const img = loadPng(p);
  savePng(trimTransparent(cropImg(img, 0, 0, img.width, img.height - 14), 2), p);
}

// 3. Fix ani_chicken_s3 (was yellow arrow) & ani_sheep_s4 (had yellow speck)
{
  const s1 = path.join(OUT_VK, 'ani_chicken_s1.png');
  const s2 = path.join(OUT_VK, 'ani_chicken_s2.png');
  const s3 = path.join(OUT_VK, 'ani_chicken_s3.png');
  const s4 = path.join(OUT_VK, 'ani_chicken_s4.png');
  fs.copyFileSync(s2, s3); // young white hen
  fs.copyFileSync(s1, s2); // chick -> s1 & s2 (s2 scaled slightly bigger in game)
  // s4 already plump adult white hen!
}
{
  fs.copyFileSync(path.join(OUT_VK, 'ani_sheep_s3.png'), path.join(OUT_VK, 'ani_sheep_s4.png'));
}

// 4. Clean crop_cotton_s4 & crop_sunflower_s4 (keep strictly largest ripe cluster!)
for (const id of ['cotton', 'sunflower']) {
  const p = path.join(OUT_VK, `crop_${id}_s4.png`);
  savePng(keepLargestComponent(loadPng(p)), p);
}

// 5. Extract PURE whole ripe trees (NO giant fruit overlay next to them!) from the right side of the icon (left 64% of icon)
//    OR better: clean top-right tree straight from each tree card!
const TREE_CARDS = {
  apple: '045', cherry: '007', pear: '010', peach: '033',
  apricot: '001', orange: '005', walnut: '009', plum: '035', lemon: '022',
};
for (const [id, num] of Object.entries(TREE_CARDS)) {
  const iconP = path.join(OUT_ICONS, `tree_${id}.png`);
  const ic = loadPng(iconP);
  // Crop the pure tree strictly on the LEFT ~66% of the shop icon — drops the giant foreground apple/cherry/pear!
  // Actually let's check: keep the whole tree crown + trunk (left 68% of width, zero overlaid giant fruit on bottom-right!)
  const wCut = Math.floor(ic.width * 0.68);
  const pure = trimTransparent(cropImg(ic, 0, 0, wCut, ic.height), 1);
  // Only overwrite if tree icon actually had a giant side fruit (aspect ratio wide >= 0.95)
  const useImg = ic.width / ic.height >= 0.95 ? keepLargestComponent(pure) : ic;
  savePng(useImg, path.join(OUT_VK, `tree_${id}_s4.png`));
  savePng(useImg, path.join(OUT_VK, `tree_${id}_s3.png`));
  savePng(useImg, path.join(OUT_VK, `tree_${id}_s2.png`));
  // Also make s1 a clean small sapling from s2 if s1 looks broken
  const s1p = path.join(OUT_VK, `tree_${id}_s1.png`);
  if (!fs.existsSync(s1p) || loadPng(s1p).width < 16) savePng(useImg, s1p);
}

// 6. Clean crop_cotton_s4 & crop_sunflower_s4 — re-extract right half cleanly for sunflower
{
  const img = loadJpg('crops/039.jpg');
  const clean = floodFillRemoveBg(cropImg(img, 180, 0, 210, 260), makeGrassMatcher(img, false));
  savePng(keepLargestComponent(clean), path.join(OUT_VK, 'crop_sunflower_s4.png'));
}

console.log('FINAL SPRITE FIX DONE!');
