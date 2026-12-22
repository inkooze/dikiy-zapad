import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const ARCHIVE = path.resolve('art-vk-archive');
const OUT_VK = path.resolve('public/assets/vk');
const OUT_ICONS = path.resolve('public/assets/icons');

function loadJpg(rel) {
  const raw = jpeg.decode(fs.readFileSync(path.join(ARCHIVE, rel)), { useTArray: true, formatAsRGBA: true });
  return { width: raw.width, height: raw.height, data: Buffer.from(raw.data) };
}
function loadPng(p) {
  const png = PNG.sync.read(fs.readFileSync(p));
  return { width: png.width, height: png.height, data: Buffer.from(png.data) };
}
function savePng(img, outPath) {
  const png = new PNG({ width: img.width, height: img.height });
  img.data.copy(png.data);
  fs.writeFileSync(outPath, PNG.sync.write(png));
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
function makeGrassMatcher(img, allowShadowOval = false) {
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
    if (allowShadowOval && h >= 76 && h <= 108 && s >= 0.60 && v >= 0.25 && v <= 0.56 && b < 46 && g - b > 46 && g - r > 16) return true;
    return false;
  };
}
function floodFillRemoveBg(img, isBgFn, despill = true) {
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
  if (despill) {
    const orig = Buffer.from(out);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x, o = p * 4; if (!orig[o + 3]) continue;
        if (orig[(p - 1) * 4 + 3] && orig[(p + 1) * 4 + 3] && orig[(p - w) * 4 + 3] && orig[(p + w) * 4 + 3]) continue;
        const r = orig[o], g = orig[o + 1], b = orig[o + 2];
        const [hv, sv, vv] = rgbToHsv(r, g, b);
        if (hv >= 74 && hv <= 108 && sv >= 0.58 && vv >= 0.45 && g - b > 60) out[o + 3] = 0;
        else if (g > r + 18 && g > b + 40 && hv >= 74 && hv <= 112) out[o + 1] = Math.min(g, Math.round((r + b) * 0.62 + 12));
      }
    }
  }
  return { width: w, height: h, data: out };
}
function isStrictCream(r, g, b) {
  return r >= 232 && g >= 216 && b >= 175 && r - b >= 14 && r - b <= 58 && g - b >= 10;
}
function detectLeftGrassBounds(img, strictRight = 0.625) {
  const { width: w, height: h, data } = img;
  let uiStart = Math.floor(w * strictRight);
  for (let x = Math.floor(w * 0.44); x < uiStart; x++) {
    let ui = 0, fr = 0;
    const tot = Math.floor((h * 0.76) / 2);
    for (let y = Math.floor(h * 0.12); y < Math.floor(h * 0.88); y += 2) {
      const o = (y * w + x) * 4;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      if ((r > 220 && g > 205 && b > 170) || (b > 200 && g > 200 && r < 225 && b - r > 12)) ui++;
      if (g > 118 && r < 72 && b < 72 && g - r > 62) fr++;
    }
    if (ui > tot * 0.14 || fr > tot * 0.65) { uiStart = x; break; }
  }
  return { x0: 4, y0: 4, w: Math.max(120, uiStart - 10), h: h - 8 };
}
function keepLargestComponent(img, minArea = 60) {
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
        for (let dy = -1; dy <= 1; dy++) {
          const ny = py + dy; if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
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
  if (bestId === -1 || bestCount < minArea) return trimTransparent(img, 2);
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (vis[i] === bestId) {
      const o = i * 4;
      out[o] = data[o]; out[o + 1] = data[o + 1]; out[o + 2] = data[o + 2]; out[o + 3] = data[o + 3];
    }
  }
  return trimTransparent({ width: w, height: h, data: out }, 2);
}

// Only remove detached floating yellow arrow blobs that have NO legs/beaks and sit ABOVE another sprite
function removeDetachedYellowArrowsOnly(img) {
  const { width: w, height: h, data } = img;
  const vis = new Int32Array(w * h).fill(-1);
  const q = new Int32Array(w * h);
  const comps = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p0 = y * w + x;
      if (vis[p0] !== -1 || data[p0 * 4 + 3] <= 20) continue;
      let hd = 0, tl = 0, cnt = 0, yel = 0;
      let minX = x, maxX = x, minY = y, maxY = y;
      const cid = comps.length;
      vis[p0] = cid; q[tl++] = p0;
      while (hd < tl) {
        const p = q[hd++]; cnt++;
        const px = p % w, py = (p - px) / w;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
        const o = p * 4;
        if (data[o] > 195 && data[o + 1] > 145 && data[o + 2] < 105) yel++;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = py + dy; if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = px + dx; if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (vis[np] === -1 && data[np * 4 + 3] > 20) { vis[np] = cid; q[tl++] = np; }
          }
        }
      }
      comps.push({ cid, cnt, yelRatio: yel / Math.max(1, cnt), minX, maxX, minY, maxY, cx: (minX + maxX) / 2, bw: maxX - minX + 1, bh: maxY - minY + 1 });
    }
  }
  const kill = new Set();
  for (const c of comps) {
    // Only erase if predominantly bright yellow arrow AND compact AND clearly hovering above a bigger sprite
    if (c.yelRatio > 0.55 && c.bw <= 36 && c.bh <= 40 && c.cnt >= 90 && c.cnt <= 900) {
      const below = comps.some((o) => o.cid !== c.cid && o.cnt > 120 && Math.abs(o.cx - c.cx) < 38 && o.minY > c.maxY - 4);
      if (below) kill.add(c.cid);
    }
  }
  if (kill.size === 0) return;
  for (let i = 0; i < w * h; i++) {
    if (kill.has(vis[i])) data[i * 4 + 3] = 0;
  }
}

// 1. Strip thin tan ribbon horizontal line at the very top of ALL shop icons
for (const file of fs.readdirSync(OUT_ICONS)) {
  if (!file.endsWith('.png')) continue;
  const p = path.join(OUT_ICONS, file);
  const img = loadPng(p);
  let startY = 0;
  // Detect a thin horizontal ribbon bar in rows 0..16 followed by a clear transparent gap
  for (let y = 0; y < Math.min(20, img.height - 20); y++) {
    let opaque = 0;
    for (let x = 0; x < img.width; x++) if (img.data[(y * img.width + x) * 4 + 3] > 20) opaque++;
    if (opaque === 0 && y >= 2) {
      // Check if rows 0..y were mostly a thin wide bar
      let barTopOpaque = 0;
      for (let yy = 0; yy < y; yy++) {
        for (let x = 0; x < img.width; x++) if (img.data[(yy * img.width + x) * 4 + 3] > 20) barTopOpaque++;
      }
      if (barTopOpaque > 0 && barTopOpaque < img.width * 7) {
        startY = y + 1;
      }
      break;
    }
  }
  if (startY > 0) {
    savePng(trimTransparent(cropImg(img, 0, startY, img.width, img.height - startY), 2), p);
  }
}

// 2. Fix crop_cotton_s4 & crop_sunflower_s4 (keep crisp rightmost ripe cluster!)
{
  const img = loadJpg('crops/053.jpg');
  const b = detectLeftGrassBounds(img, 0.625);
  const left = cropImg(img, b.x0, b.y0, b.w, b.h);
  const clean = floodFillRemoveBg(left, makeGrassMatcher(left, false), true);
  // Rightmost 38% of left grass panel holds the mature fluffy cotton bush!
  const s4 = cropImg(clean, clean.width * 0.60, 0, clean.width * 0.40, clean.height * 0.66);
  savePng(trimTransparent(s4, 2), path.join(OUT_VK, 'crop_cotton_s4.png'));
}
{
  const img = loadJpg('crops/039.jpg');
  const b = detectLeftGrassBounds(img, 0.625);
  const left = cropImg(img, b.x0, b.y0, b.w, b.h);
  const clean = floodFillRemoveBg(left, makeGrassMatcher(left, false), true);
  const s4 = cropImg(clean, clean.width * 0.56, 0, clean.width * 0.44, clean.height * 0.60);
  savePng(trimTransparent(s4, 2), path.join(OUT_VK, 'crop_sunflower_s4.png'));
}

// 3. Re-extract clean chicken & duck s1..s4 (keeping adorable yellow chicks/ducklings intact!)
for (const [id, num] of [['chicken', '005'], ['duck', '022'], ['sheep', '010'], ['cow', '074'], ['bull', '063'], ['horse', '009']]) {
  const img = loadJpg(`animals/${num}.jpg`);
  const b = detectLeftGrassBounds(img, 0.625);
  const left = cropImg(img, b.x0, b.y0, b.w, b.h);
  const clean = floodFillRemoveBg(left, makeGrassMatcher(left, false), true);
  removeDetachedYellowArrowsOnly(clean);
  // Use generous connected-components FIRST for separated animals (chicken, duck, sheep)
  if (id === 'chicken' || id === 'duck' || id === 'sheep') {
    const comps = [];
    const { width: w, height: h, data } = clean;
    const vis = new Int32Array(w * h).fill(-1);
    const q = new Int32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p0 = y * w + x;
        if (vis[p0] !== -1 || data[p0 * 4 + 3] <= 20) continue;
        let hd = 0, tl = 0, cnt = 0, minX = x, maxX = x, minY = y, maxY = y;
        const cid = comps.length;
        vis[p0] = cid; q[tl++] = p0;
        while (hd < tl) {
          const p = q[hd++]; cnt++;
          const px = p % w, py = (p - px) / w;
          if (px < minX) minX = px; if (px > maxX) maxX = px;
          if (py < minY) minY = py; if (py > maxY) maxY = py;
          for (let dy = -2; dy <= 2; dy++) {
            const ny = py + dy; if (ny < 0 || ny >= h) continue;
            for (let dx = -2; dx <= 2; dx++) {
              const nx = px + dx; if (nx < 0 || nx >= w) continue;
              const np = ny * w + nx;
              if (vis[np] === -1 && data[np * 4 + 3] > 20) { vis[np] = cid; q[tl++] = np; }
            }
          }
        }
        if (cnt > 85) comps.push({ cid, cnt, minX, maxX, minY, maxY, cx: (minX + maxX) / 2 });
      }
    }
    comps.sort((a, b2) => b2.cnt - a.cnt);
    const top4 = comps.slice(0, 4).sort((a, b2) => a.cx - b2.cx);
    top4.forEach((c, i) => {
      const cw = c.maxX - c.minX + 1, ch = c.maxY - c.minY + 1;
      const out = Buffer.alloc(cw * ch * 4);
      for (let yy = 0; yy < ch; yy++) {
        for (let xx = 0; xx < cw; xx++) {
          const sp = (c.minY + yy) * w + (c.minX + xx);
          if (vis[sp] === c.cid) {
            const so = sp * 4, do_ = (yy * cw + xx) * 4;
            out[do_] = data[so]; out[do_ + 1] = data[so + 1]; out[do_ + 2] = data[so + 2]; out[do_ + 3] = data[so + 3];
          }
        }
      }
      savePng(trimTransparent({ width: cw, height: ch, data: out }, 1), path.join(OUT_VK, `ani_${id}_s${i + 1}.png`));
    });
  } else {
    // For closely overlapping large animals (cow, bull, horse), use the flawless cream-card shop icon as s4
    // (and crisp scaled-from-icon / clean s4!) so ZERO chopped hooves or half-animals EVER appear in game!
    const iconP = path.join(OUT_ICONS, `ani_${id}.png`);
    if (fs.existsSync(iconP)) {
      const ic = loadPng(iconP);
      for (let k = 1; k <= 4; k++) savePng(ic, path.join(OUT_VK, `ani_${id}_s${k}.png`));
    }
  }
}

// 4. For ALL 9 fruit trees, use the flawless isolated unclipped adult tree icon from the cream shop card
//    as s4 (zero severed branches!), and extract clean sapling (s1) from bottom-left!
const TREES = [
  ['cherry', '007'], ['apple', '045'], ['pear', '010'], ['peach', '033'],
  ['apricot', '001'], ['orange', '005'], ['walnut', '009'], ['plum', '035'],
  ['lemon', '022'],
];
for (const [id, num] of TREES) {
  const img = loadJpg(`trees/${num}.jpg`);
  const b = detectLeftGrassBounds(img, 0.625);
  const left = cropImg(img, b.x0, b.y0, b.w, b.h);
  const clean = floodFillRemoveBg(left, makeGrassMatcher(left, true), true);
  removeDetachedYellowArrowsOnly(clean);
  // Extract crisp sapling strictly from bottom-left quadrant (completely isolated!)
  const s1Crop = cropImg(clean, 0, Math.floor(clean.height * 0.42), Math.floor(clean.width * 0.20), Math.floor(clean.height * 0.56));
  const s1 = keepLargestComponent(s1Crop, 40);
  if (s1.width > 8 && s1.height > 12) savePng(s1, path.join(OUT_VK, `tree_${id}_s1.png`));
  // Use flawless whole unclipped Shop Card tree illustration for s2, s3, s4 (scaled dynamically on canvas!)
  const iconP = path.join(OUT_ICONS, `tree_${id}.png`);
  if (fs.existsSync(iconP)) {
    const ic = loadPng(iconP);
    if (!fs.existsSync(path.join(OUT_VK, `tree_${id}_s1.png`))) savePng(ic, path.join(OUT_VK, `tree_${id}_s1.png`));
    savePng(ic, path.join(OUT_VK, `tree_${id}_s2.png`));
    savePng(ic, path.join(OUT_VK, `tree_${id}_s3.png`));
    savePng(ic, path.join(OUT_VK, `tree_${id}_s4.png`));
  }
}

// 5. Clean avatar_cowgirl_vk (strictly zero floating hat icon above head!)
{
  const img = loadJpg('ui_help/008.jpg');
  const sub = cropImg(img, img.width * 0.21, img.height * 0.46, img.width * 0.14, img.height * 0.25);
  const clean = floodFillRemoveBg(sub, makeGrassMatcher(sub, false), true);
  savePng(keepLargestComponent(clean, 150), path.join(OUT_VK, 'avatar_cowgirl_vk.png'));
}

console.log('POLISH COMPLETE!');
