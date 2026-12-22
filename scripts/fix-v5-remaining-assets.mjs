import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const jpeg = require('jpeg-js');
const { PNG } = require('pngjs');

const ROOT = process.cwd();
const OUT_VK = path.join(ROOT, 'public', 'assets', 'vk');
const OUT_UI = path.join(ROOT, 'public', 'assets', 'ui');
const OUT_ORIG = path.join(ROOT, 'public', 'assets', 'orig');
const AUDIT_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\a7db8112-9bf9-4c94-b69e-9f5ff82e950a\\scratch\\v5_audit';
fs.mkdirSync(AUDIT_DIR, { recursive: true });

function loadImg(rel) {
  const b = fs.readFileSync(path.join(ROOT, rel));
  return b[0] === 0x89 ? PNG.sync.read(b) : jpeg.decode(b, { useTArray: true, tolerantDecoding: true });
}

function crop(img, x0, y0, w, h) {
  x0 = Math.max(0, Math.round(x0));
  y0 = Math.max(0, Math.round(y0));
  w = Math.min(img.width - x0, Math.round(w));
  h = Math.min(img.height - y0, Math.round(h));
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y0 + y) * img.width + (x0 + x)) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = img.data[si];
      out.data[di + 1] = img.data[si + 1];
      out.data[di + 2] = img.data[si + 2];
      out.data[di + 3] = img.data[si + 3] ?? 255;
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
  if (maxX < minX || maxY < minY) return png;
  return crop(png, Math.max(0, minX - pad), Math.max(0, minY - pad), maxX - minX + 1 + pad * 2, maxY - minY + 1 + pad * 2);
}

function floodRemove(png, matchFn, feather = true, defringeGreen = false) {
  const w = png.width, h = png.height;
  const vis = new Uint8Array(w * h);
  const st = [];
  const push = (x, y) => {
    const i = y * w + x;
    if (vis[i]) return;
    const p = i * 4;
    if (matchFn(png.data[p], png.data[p + 1], png.data[p + 2], x, y)) {
      vis[i] = 1;
      st.push(i);
    }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (st.length) {
    const i = st.pop();
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  for (let i = 0; i < w * h; i++) if (vis[i]) png.data[i * 4 + 3] = 0;
  if (feather) {
    const a0 = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) a0[i] = png.data[i * 4 + 3];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (a0[i] === 0) continue;
        let bg = 0;
        if (a0[i - 1] === 0) bg++;
        if (a0[i + 1] === 0) bg++;
        if (a0[i - w] === 0) bg++;
        if (a0[i + w] === 0) bg++;
        if (bg > 0) {
          const p = i * 4;
          const r = png.data[p], g = png.data[p + 1], b = png.data[p + 2];
          if (defringeGreen && g > r + 14 && g > b + 14) {
            png.data[p + 3] = bg >= 2 ? 0 : Math.min(a0[i], 85);
            png.data[p + 1] = Math.round((r + b) / 2);
          } else if (bg >= 3) {
            png.data[p + 3] = Math.min(a0[i], 130);
          }
        }
      }
    }
  }
  return png;
}

function keepLargest(png, minRatio = 0.2) {
  const w = png.width, h = png.height;
  const lbl = new Int32Array(w * h);
  const sz = [0];
  let cur = 0;
  for (let i = 0; i < w * h; i++) {
    if (lbl[i] || png.data[i * 4 + 3] < 20) continue;
    cur++;
    let c = 0;
    const st = [i];
    lbl[i] = cur;
    while (st.length) {
      const k = st.pop();
      c++;
      const x = k % w, y = (k / w) | 0;
      const go = (n) => { if (!lbl[n] && png.data[n * 4 + 3] >= 20) { lbl[n] = cur; st.push(n); } };
      if (x > 0) go(k - 1);
      if (x < w - 1) go(k + 1);
      if (y > 0) go(k - w);
      if (y < h - 1) go(k + w);
    }
    sz.push(c);
  }
  let best = 0, bs = 0;
  for (let i = 1; i < sz.length; i++) if (sz[i] > bs) { bs = sz[i]; best = i; }
  for (let i = 0; i < w * h; i++) {
    const l = lbl[i];
    if (l && l !== best && sz[l] < bs * minRatio) png.data[i * 4 + 3] = 0;
  }
  return png;
}

function isCream(r, g, b) {
  return r > 214 && g > 205 && b > 175 && Math.abs(r - g) < 28 && (r - b) < 52;
}
function isGrass(r, g, b) {
  return g > r + 26 && g > b + 36 && g > 90 && r < 145 && b < 78;
}

function save(png, dest) {
  fs.writeFileSync(dest, PNG.sync.write(png));
  console.log(`SAVED ${path.relative(ROOT, dest)} (${png.width}x${png.height})`);
  return png;
}

const audit = [];

// 1. Bottom-right 2x2 tool pad buttons (INTACT complete square parchment tiles from ui_help_full/040.jpg!)
{
  const pad = loadImg('art-vk-archive/ui_help_full/040.jpg');
  audit.push(['ui_cursor', save(crop(pad, 34, 167, 51, 50), path.join(OUT_UI, 'ui_cursor.png'))]);
  audit.push(['ui_cross', save(crop(pad, 91, 167, 51, 50), path.join(OUT_UI, 'ui_cross.png'))]);
  audit.push(['ui_shop', save(crop(pad, 34, 227, 51, 50), path.join(OUT_UI, 'ui_shop.png'))]);
  audit.push(['ui_storage', save(crop(pad, 91, 227, 51, 50), path.join(OUT_UI, 'ui_storage.png'))]);
}

// 2. Spotless whole Cactus (trees/015.jpg Stage 3 — zero cut sides, zero flowers!)
{
  const img = loadImg('art-vk-archive/trees/015.jpg');
  const c = crop(img, 176, 98, 88, 154);
  floodRemove(c, (r, g, b, x, y) => {
    if (isGrass(r, g, b)) return true;
    // Remove dark green shadow oval under base of cactus
    if (y > 130 && g > r + 15 && g > b + 15 && g < 110) return true;
    return false;
  }, true, false);
  keepLargest(c, 0.25);
  audit.push(['obs_cactus_clean', save(trimAlpha(c, 2), path.join(OUT_VK, 'obs_cactus_clean.png'))]);
}

// 3. Spotless high-res Boulder (forest/025.jpg Известняк card!)
{
  const img = loadImg('art-vk-archive/forest/025.jpg');
  const c = crop(img, 378, 132, 124, 100);
  floodRemove(c, (r, g, b, x, y) => {
    if (isCream(r, g, b)) return true;
    if (x <= 1 || y <= 1 || x >= c.width - 2 || y >= c.height - 2) {
      if (r > 190 && g > 180 && b > 145) return true;
    }
    return false;
  }, true, false);
  keepLargest(c, 0.2);
  audit.push(['obs_rock_clean', save(trimAlpha(c, 2), path.join(OUT_VK, 'obs_rock_clean.png'))]);
}

// 4. Clean orig/deco_well.png & orig/deco_scarecrow.png (remove disconnected corner fragments!)
{
  const well = loadImg('public/assets/orig/deco_well.png');
  // Clear top/corner debris regions outside well circle
  for (let y = 0; y < well.height; y++) {
    for (let x = 0; x < well.width; x++) {
      if (y < 7 || (y < 14 && x > well.width - 28)) well.data[(y * well.width + x) * 4 + 3] = 0;
    }
  }
  keepLargest(well, 0.35);
  audit.push(['deco_well', save(trimAlpha(well, 2), path.join(OUT_ORIG, 'deco_well.png'))]);
}
{
  const sc = loadImg('public/assets/orig/deco_scarecrow.png');
  // Remove left house wall, top-right oval, bottom-left brick wall, bottom-right cat ears
  for (let y = 0; y < sc.height; y++) {
    for (let x = 0; x < sc.width; x++) {
      const kill = (x < 16 && y < 60) || (x > 64 && y < 34) || (x < 50 && y > 72) || (x > 46 && y > 76);
      if (kill) sc.data[(y * sc.width + x) * 4 + 3] = 0;
    }
  }
  keepLargest(sc, 0.35);
  audit.push(['deco_scarecrow', save(trimAlpha(sc, 2), path.join(OUT_ORIG, 'deco_scarecrow.png'))]);
}

// 5. Clean bldg_mine.png (clone-stamp over tiny white mouse cursor arrow on left roof plank!)
{
  const mine = loadImg('public/assets/vk/bldg_mine.png');
  // Also remove any leftover pale blue tooltip rectangle pixels in top-left corner
  for (let y = 0; y < 34; y++) {
    for (let x = 0; x < 52; x++) {
      const k = (y * mine.width + x) * 4;
      const r = mine.data[k], g = mine.data[k + 1], b = mine.data[k + 2];
      if (r > 175 && g > 205 && b > 220) mine.data[k + 3] = 0;
    }
  }
  // Clone-stamp white cursor arrow on roof plank using neighboring pixels +16px right
  for (let y = 20; y < 56; y++) {
    for (let x = 0; x < 34; x++) {
      const k = (y * mine.width + x) * 4;
      if (mine.data[k + 3] === 0) continue;
      const r = mine.data[k], g = mine.data[k + 1], b = mine.data[k + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 180 && sat < 30) {
        const sx = Math.min(mine.width - 1, x + 16);
        const sk = (y * mine.width + sx) * 4;
        mine.data[k] = mine.data[sk];
        mine.data[k + 1] = mine.data[sk + 1];
        mine.data[k + 2] = mine.data[sk + 2];
      }
    }
  }
  keepLargest(mine, 0.25);
  audit.push(['bldg_mine', save(trimAlpha(mine, 2), path.join(OUT_VK, 'bldg_mine.png'))]);
}

// 6. Clean bldg_station.png (fill occluded tooltip area with burgundy roof shingle color & clean border!)
{
  const st = loadImg('public/assets/vk/bldg_station.png');
  for (let y = 0; y < st.height; y++) {
    for (let x = 0; x < st.width; x++) {
      const k = (y * st.width + x) * 4;
      if (st.data[k + 3] === 0) continue;
      const r = st.data[k], g = st.data[k + 1], b = st.data[k + 2];
      // Clear stray black/white tooltip border pixels on upper-right slope
      if (x > st.width * 0.62 && y > 70 && y < 140) {
        const lum = (r + g + b) / 3;
        if (lum > 185 && Math.abs(r - b) < 35) {
          // Fill inside roof slope with burgundy roof tone (#6f1b24)
          if (x < st.width * 0.80 && y < 126) {
            st.data[k] = 112; st.data[k + 1] = 28; st.data[k + 2] = 36;
          } else {
            st.data[k + 3] = 0;
          }
        }
      }
    }
  }
  audit.push(['bldg_station', save(trimAlpha(st, 2), path.join(OUT_VK, 'bldg_station.png'))]);
}

// 7. Clean bldg_depot.png (mask remaining blue tooltip box pixels at top-right!)
{
  const dp = loadImg('public/assets/vk/bldg_depot.png');
  for (let y = 0; y < 92; y++) {
    for (let x = 110; x < dp.width; x++) {
      const k = (y * dp.width + x) * 4;
      if (dp.data[k + 3] === 0) continue;
      const r = dp.data[k], g = dp.data[k + 1], b = dp.data[k + 2];
      if ((r > 180 && g > 205 && b > 215) || (r < 55 && g < 55 && b < 55 && y > 20 && y < 86)) {
        dp.data[k + 3] = 0;
      }
    }
  }
  keepLargest(dp, 0.25);
  audit.push(['bldg_depot', save(trimAlpha(dp, 2), path.join(OUT_VK, 'bldg_depot.png'))]);
}

// Audit contact sheet over magenta
const cols = 4, cw = 160, ch = 136;
const rows = Math.ceil(audit.length / cols);
const sh = new PNG({ width: cols * cw, height: rows * ch });
for (let i = 0; i < sh.data.length; i += 4) { sh.data[i] = 255; sh.data[i + 1] = 0; sh.data[i + 2] = 255; sh.data[i + 3] = 255; }
audit.forEach(([, png], idx) => {
  const ox = (idx % cols) * cw, oy = Math.floor(idx / cols) * ch;
  const sc = Math.min((cw - 12) / png.width, (ch - 12) / png.height, 2.5);
  const dw = Math.max(1, Math.floor(png.width * sc)), dh = Math.max(1, Math.floor(png.height * sc));
  const dx0 = ox + Math.floor((cw - dw) / 2), dy0 = oy + Math.floor((ch - dh) / 2);
  for (let y = 0; y < dh; y++) {
    const sy = Math.min(png.height - 1, Math.floor(y / sc));
    for (let x = 0; x < dw; x++) {
      const sx = Math.min(png.width - 1, Math.floor(x / sc));
      const si = (sy * png.width + sx) * 4, a = png.data[si + 3] / 255;
      if (a <= 0.01) continue;
      const di = ((dy0 + y) * sh.width + (dx0 + x)) * 4;
      sh.data[di] = Math.round(png.data[si] * a + sh.data[di] * (1 - a));
      sh.data[di + 1] = Math.round(png.data[si + 1] * a + sh.data[di + 1] * (1 - a));
      sh.data[di + 2] = Math.round(png.data[si + 2] * a + sh.data[di + 2] * (1 - a));
    }
  }
});
const auditPath = path.join(AUDIT_DIR, 'audit_b2.png');
fs.writeFileSync(auditPath, PNG.sync.write(sh));
console.log(`AUDIT B2: ${auditPath}`);
