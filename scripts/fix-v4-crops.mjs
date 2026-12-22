import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const ARCHIVE = path.resolve('art-vk-archive');
const OUT_VK = path.resolve('public/assets/vk');
const OUT_SQ = path.resolve('public/assets/ui/sq');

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
      if (img.data[(y * img.width + x) * 4 + 3] > 24) {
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
function sampleCornerGrass(img, bx = 6, by = 6, size = 34) {
  let rs = 0, gs = 0, bs = 0, n = 0;
  for (let y = by; y < Math.min(img.height, by + size); y += 2) {
    for (let x = bx; x < Math.min(img.width, bx + size); x += 2) {
      const o = (y * img.width + x) * 4;
      const [h, s, v] = rgbToHsv(img.data[o], img.data[o + 1], img.data[o + 2]);
      if (h >= 68 && h <= 130 && s >= 0.48 && v >= 0.34) {
        rs += img.data[o]; gs += img.data[o + 1]; bs += img.data[o + 2]; n++;
      }
    }
  }
  return n ? [rs / n, gs / n, bs / n] : [96, 176, 22];
}
function makeStrictGrassMatcher(mr, mg, mb, allowShadowOval = false) {
  return (r, g, b) => {
    const [h, s, v] = rgbToHsv(r, g, b);
    const dist = Math.hypot(r - mr, g - mg, b - mb);
    if (dist < 38 && g > r + 24 && g > b + 56) return true;
    if (h >= 76 && h <= 104 && s >= 0.65 && v >= 0.50 && g - r >= 26 && g - b >= 74) return true;
    if (allowShadowOval && h >= 76 && h <= 106 && s >= 0.60 && v >= 0.25 && v <= 0.54 && b < 44 && g - b > 48 && g - r > 18) return true;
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
  // Gentle despill only on 1px outer boundary
  const orig = Buffer.from(out);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x, o = p * 4; if (!orig[o + 3]) continue;
      if (orig[(p - 1) * 4 + 3] && orig[(p + 1) * 4 + 3] && orig[(p - w) * 4 + 3] && orig[(p + w) * 4 + 3]) continue;
      const r = orig[o], g = orig[o + 1], b = orig[o + 2];
      const [hv, sv, vv] = rgbToHsv(r, g, b);
      if (hv >= 75 && hv <= 105 && sv >= 0.62 && vv >= 0.48 && g - b > 65) out[o + 3] = 0;
      else if (g > r + 20 && g > b + 44 && hv >= 72 && hv <= 112) out[o + 1] = Math.min(g, Math.round((r + b) * 0.58 + 12));
    }
  }
  return { width: w, height: h, data: out };
}
function keepLargestComponent(img, gap = 2) {
  const { width: w, height: h, data } = img;
  const vis = new Int32Array(w * h).fill(-1);
  const q = new Int32Array(w * h);
  let bestId = -1, bestCount = 0, cid = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p0 = y * w + x;
      if (vis[p0] !== -1 || data[p0 * 4 + 3] <= 24) continue;
      let hd = 0, tl = 0, cnt = 0;
      vis[p0] = cid; q[tl++] = p0;
      while (hd < tl) {
        const p = q[hd++]; cnt++;
        const px = p % w, py = (p - px) / w;
        for (let dy = -gap; dy <= gap; dy++) {
          const ny = py + dy; if (ny < 0 || ny >= h) continue;
          for (let dx = -gap; dx <= gap; dx++) {
            const nx = px + dx; if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (vis[np] === -1 && data[np * 4 + 3] > 24) { vis[np] = cid; q[tl++] = np; }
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
function removeCreamBg(img, tol = 32) {
  const { width: w, height: h } = img;
  const bgR = img.data[Math.min(2, w - 1) * 4];
  const bgG = img.data[Math.min(2, w - 1) * 4 + 1];
  const bgB = img.data[Math.min(2, w - 1) * 4 + 2];
  const out = Buffer.from(img.data);
  const vis = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let hd = 0, tl = 0;
  const isCream = (r, g, b) =>
    Math.hypot(r - bgR, g - bgG, b - bgB) < tol ||
    (r > 232 && g > 220 && b > 188 && Math.abs(r - g) < 28 && r - b < 56);
  const seed = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x; if (vis[p]) return;
    const o = p * 4;
    if (isCream(out[o], out[o + 1], out[o + 2])) { vis[p] = 1; q[tl++] = p; }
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

// 1. Re-extract ALL 9 fruit trees cleanly WITHOUT eating inner leaves!
console.log('Polishing fruit trees (full lush canopies)...');
{
  const aSrc = loadJpg('ui_help/015.jpg');
  const [mr, mg, mb] = sampleCornerGrass(aSrc, 12, 220, 40);
  const bgFn = makeStrictGrassMatcher(mr, mg, mb, true);
  // Mask out the small top-right yellow circular icon before cropping!
  const crop = cropImg(aSrc, 118, 134, 152, 188);
  for (let y = 0; y < 34; y++) {
    for (let x = crop.width - 42; x < crop.width; x++) {
      const o = (y * crop.width + x) * 4;
      crop.data[o] = mr; crop.data[o + 1] = mg; crop.data[o + 2] = mb;
    }
  }
  const apple = keepLargestComponent(floodFillRemoveBg(crop, bgFn), 2);
  savePng(apple, path.join(OUT_VK, 'tree_apple_s4.png'));
  savePng(apple, path.join(OUT_VK, 'tree_apple_s3.png'));
  savePng(apple, path.join(OUT_VK, 'tree_apple_s2.png'));
}
const TREES = {
  apricot: { file: 'trees/001.jpg', s4: [222, 48, 168, 224], xMax: 248, yMin: 168 },
  orange:  { file: 'trees/005.jpg', s4: [176, 60, 216, 206], xMax: 215, yMin: 145 },
  cherry:  { file: 'trees/007.jpg', s4: [215, 76, 174, 210], xMax: 256, yMin: 175 },
  walnut:  { file: 'trees/009.jpg', s4: [210, 58, 180, 214], xMax: 248, yMin: 165 },
  pear:    { file: 'trees/010.jpg', s4: [222, 48, 170, 224], xMax: 252, yMin: 165 },
  lemon:   { file: 'trees/022.jpg', s4: [204, 52, 186, 222], xMax: 246, yMin: 165 },
  peach:   { file: 'trees/033.jpg', s4: [216, 52, 180, 220], xMax: 256, yMin: 160 },
  plum:    { file: 'trees/035.jpg', s4: [218, 68, 172, 214], xMax: 258, yMin: 170 },
};
for (const [id, spec] of Object.entries(TREES)) {
  const src = loadJpg(spec.file);
  const [mr, mg, mb] = sampleCornerGrass(src, 12, 12, 36);
  const bgFn = makeStrictGrassMatcher(mr, mg, mb, true);
  const [sx, sy, sw, sh] = spec.s4;
  const c = cropImg(src, sx, sy, sw, sh);
  for (let y = 0; y < c.height; y++) {
    const wy = sy + y;
    for (let x = 0; x < c.width; x++) {
      const wx = sx + x;
      if ((wy > spec.yMin && wx < spec.xMax - (c.height - y) * 0.12) || (id === 'cherry' && wy < 92 && wx < 248)) {
        const o = (y * c.width + x) * 4;
        c.data[o] = Math.round(mr); c.data[o + 1] = Math.round(mg); c.data[o + 2] = Math.round(mb);
      }
    }
  }
  const clean = keepLargestComponent(floodFillRemoveBg(c, bgFn), 2);
  savePng(clean, path.join(OUT_VK, `tree_${id}_s4.png`));
  savePng(clean, path.join(OUT_VK, `tree_${id}_s3.png`));
  savePng(clean, path.join(OUT_VK, `tree_${id}_s2.png`));
}

// 2. Re-extract FULL LUSH Wild Pines (NO internal hole eating!) + clean wild mushroom!
console.log('Polishing wild forest pines & workshop...');
{
  const north = loadJpg('north/020.jpg');
  const [mr, mg, mb] = sampleCornerGrass(north, 6, 130, 36);
  const bgFn = makeStrictGrassMatcher(mr, mg, mb, true);

  const pineL = keepLargestComponent(floodFillRemoveBg(cropImg(north, 0, 108, 178, 286), bgFn), 2);
  savePng(pineL, path.join(OUT_VK, 'obs_wild_pine.png'));

  const pineR = keepLargestComponent(floodFillRemoveBg(cropImg(north, 744, 120, 178, 286), bgFn), 2);
  savePng(pineR, path.join(OUT_VK, 'obs_wild_oak.png'));

  // Crisp frosted winter wild pine
  const sData = Buffer.from(pineL.data);
  for (let y = 1; y < pineL.height; y++) {
    for (let x = 0; x < pineL.width; x++) {
      const o = (y * pineL.width + x) * 4;
      if (sData[o + 3] < 40) continue;
      const r = sData[o], g = sData[o + 1], b = sData[o + 2];
      const topEdge = y < 3 || sData[((y - 3) * pineL.width + x) * 4 + 3] < 30 || sData[((y - 2) * pineL.width + x) * 4 + 3] < 30;
      const isFoliage = g > r + 10 && g > 55 && y < pineL.height * 0.78;
      if (topEdge && y < pineL.height * 0.78) {
        sData[o] = 236; sData[o + 1] = 244; sData[o + 2] = 252;
      } else if (isFoliage && (x * 7 + y * 11) % 13 < 2) {
        sData[o] = 220; sData[o + 1] = 234; sData[o + 2] = 248;
      } else if (isFoliage) {
        sData[o] = Math.min(255, Math.round(r * 0.72 + 24));
        sData[o + 1] = Math.min(255, Math.round(g * 0.76 + 32));
        sData[o + 2] = Math.min(255, Math.round(b * 0.8 + 42));
      }
    }
  }
  savePng({ width: pineL.width, height: pineL.height, data: sData }, path.join(OUT_VK, 'obs_wild_pine_snow.png'));

  // Replace dirty wild mushroom crop with clean existing orig/obs_mushroom.png
  fs.copyFileSync(path.resolve('public/assets/orig/obs_mushroom.png'), path.join(OUT_VK, 'obs_wild_mushroom.png'));

  // Clean workshop building with stricter grass matcher (keeps vines clean, drops speckled grass!)
  const ws = loadJpg('workshop/008.jpg');
  const [wr, wg, wb] = sampleCornerGrass(ws, 10, 10, 36);
  const wsFn = (r, g, b) => {
    const [h, s, v] = rgbToHsv(r, g, b);
    return (Math.hypot(r - wr, g - wg, b - wb) < 46 && g > r + 18) || (h >= 72 && h <= 112 && s >= 0.45 && v >= 0.42 && g - r > 22);
  };
  savePng(keepLargestComponent(floodFillRemoveBg(cropImg(ws, 60, 80, 280, 260), wsFn), 2), path.join(OUT_VK, 'bldg_workshop.png'));
}

// 3. Clean Material Icons (strip "0 из 10" text bottom & title top!)
console.log('Polishing material, food, craft & ctx icons...');
{
  const matJobs = [
    ['buildings/pekarnya/005.jpg', 'mat_shingles.png',  62, 180, 98, 70],
    ['buildings/pekarnya/005.jpg', 'mat_blueprint.png', 228, 178, 102, 72],
    ['buildings/pekarnya/005.jpg', 'mat_limestone.png', 394, 178, 102, 72],
    ['buildings/pekarnya/005.jpg', 'mat_paint.png',     64, 364, 96, 76],
    ['buildings/pekarnya/005.jpg', 'mat_roller.png',    228, 364, 102, 76],
    ['buildings/taverna/005.jpg',  'mat_bricks.png',    60, 180, 98, 70],
    ['buildings/taverna/005.jpg',  'mat_mirror.png',    230, 174, 96, 80],
    ['buildings/ambar/007.jpg',    'mat_nails.png',     58, 176, 100, 72],
    ['buildings/ambar/007.jpg',    'mat_cement.png',    390, 176, 100, 72],
    ['buildings/ambar/007.jpg',    'mat_rope.png',      58, 360, 100, 70],
    ['buildings/ambar/007.jpg',    'mat_hook.png',      226, 358, 100, 72],
    ['buildings/lachuga/005.jpg',  'mat_hammer.png',    224, 180, 104, 68],
    ['buildings/lachuga/005.jpg',  'mat_plane.png',     390, 180, 104, 70],
    ['buildings/lachuga/005.jpg',  'mat_clay.png',      226, 366, 102, 70],
    ['buildings/academy/005.jpg',  'mat_flask.png',     226, 176, 102, 76],
    ['buildings/academy/005.jpg',  'mat_docs.png',      390, 178, 102, 72],
    ['buildings/academy/005.jpg',  'mat_scroll.png',    58, 366, 102, 70],
    ['buildings/academy/005.jpg',  'mat_putty.png',     226, 364, 102, 74],
  ];
  for (const [rel, name, x, y, w, h] of matJobs) {
    const src = loadJpg(rel);
    const c = cropImg(src, x, y, w, h);
    savePng(trimTransparent(removeCreamBg(c, 34), 2), path.join(OUT_SQ, name));
  }

  // Clean food plates (above quantity boxes & red arrow!)
  const u9 = loadJpg('ui_help/009.jpg');
  for (const [name, x, y, w, h] of [
    ['food_breakfast.png',  74, 186, 94, 56],
    ['food_lunch.png',     188, 186, 94, 56],
    ['food_dinner.png',    304, 186, 94, 54],
  ]) {
    const c = cropImg(u9, x, y, w, h);
    savePng(trimTransparent(removeCreamBg(c, 34), 2), path.join(OUT_SQ, name));
  }

  // Clean craft icons from traps/009.jpg (below cream card title strip!)
  const t9 = loadJpg('traps/009.jpg');
  for (const [name, x, y, w, h] of [
    ['craft_bones.png',     96, 224, 100, 62],
    ['craft_soup.png',     514, 228, 100, 56],
    ['craft_candy.png',     96, 404, 100, 58],
    ['craft_fire.png',     316, 404,  76, 62],
    ['craft_lollipop.png', 518, 404,  92, 62],
  ]) {
    const c = cropImg(t9, x, y, w, h);
    savePng(trimTransparent(removeCreamBg(c, 34), 2), path.join(OUT_SQ, name));
  }

  // Clean ctx_move / ctx_rotate / ctx_barn from ui_help/004.jpg (640x320, measured!)
  const u4 = loadJpg('ui_help/004.jpg');
  for (const [name, x, y, w, h] of [
    ['ctx_move.png',   425, 102, 26, 26],
    ['ctx_rotate.png', 425, 130, 26, 26],
    ['ctx_barn.png',   425, 158, 26, 26],
  ]) {
    const c = cropImg(u4, x, y, w, h);
    savePng(trimTransparent(removeCreamBg(c, 38), 1), path.join(OUT_SQ, name));
  }
}

// 4. Clean arrow-free metallic button icons for set_quality & set_camera (copy exact bevel plate from set_zoom_in!)
{
  const basePlate = loadPng(path.join(OUT_SQ, 'set_zoom_in.png'));
  function makeCleanDrawerIcon(outName, drawFn) {
    const { width: w, height: h } = basePlate;
    const data = Buffer.from(basePlate.data);
    // Fill inner square with clean dark metallic grey gradient
    for (let y = 5; y < h - 5; y++) {
      for (let x = 5; x < w - 5; x++) {
        const o = (y * w + x) * 4;
        const g = Math.round(92 - (y / h) * 30);
        data[o] = g; data[o + 1] = g; data[o + 2] = g; data[o + 3] = 255;
      }
    }
    const px = (x, y, r, g, b, a = 255) => {
      const ix = Math.round(x), iy = Math.round(y);
      if (ix < 5 || iy < 5 || ix >= w - 5 || iy >= h - 5) return;
      const o = (iy * w + ix) * 4;
      const al = a / 255;
      data[o] = Math.round(data[o] * (1 - al) + r * al);
      data[o + 1] = Math.round(data[o + 1] * (1 - al) + g * al);
      data[o + 2] = Math.round(data[o + 2] * (1 - al) + b * al);
    };
    drawFn(px, w, h);
    savePng({ width: w, height: h, data }, path.join(OUT_SQ, outName));
  }

  // set_quality: silver snowflake / season star matching SQ metallic style
  makeCleanDrawerIcon('set_quality.png', (px, w, h) => {
    const cx = w / 2, cy = h / 2;
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      for (let r = 0; r <= 9; r += 0.5) {
        const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
        px(x, y, 225, 240, 255); px(x + 0.6, y, 210, 232, 255); px(x, y + 0.6, 175, 210, 245);
      }
    }
    for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) px(cx + c, cy + r, 255, 255, 255);
  });

  // set_camera: classic golden photo camera icon matching SQ drawer
  makeCleanDrawerIcon('set_camera.png', (px, w, h) => {
    for (let y = 12; y <= 23; y++) for (let x = 8; x <= 26; x++) px(x, y, 214, 172, 92);
    for (let y = 9; y <= 12; y++) for (let x = 13; x <= 21; x++) px(x, y, 232, 198, 128);
    for (let y = 14; y <= 21; y++) for (let x = 13; x <= 21; x++) {
      const d = Math.hypot(x - 17, y - 17.5);
      if (d <= 4.2 && d >= 2.2) px(x, y, 255, 238, 180);
      else if (d < 2.2) px(x, y, 60, 110, 150);
    }
    px(23, 14, 255, 255, 220); px(24, 14, 255, 255, 220);
  });
}

// 5. Remove avatar_ranger_clean.png (we have spotless cowboy + cowgirl!)
console.log('FIXED V4 CROPS!');
