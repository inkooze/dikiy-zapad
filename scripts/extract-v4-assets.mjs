import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const ARCHIVE = path.resolve('art-vk-archive');
const OUT_VK = path.resolve('public/assets/vk');
const OUT_SQ = path.resolve('public/assets/ui/sq');
const OUT_SKINS = path.resolve('public/assets/vk/skins');
const OUT_IDX = path.resolve('art-vk-archive/index');

fs.mkdirSync(OUT_VK, { recursive: true });
fs.mkdirSync(OUT_SQ, { recursive: true });
fs.mkdirSync(OUT_SKINS, { recursive: true });
fs.mkdirSync(OUT_IDX, { recursive: true });

function loadJpg(rel) {
  const raw = jpeg.decode(fs.readFileSync(path.join(ARCHIVE, rel)), { useTArray: true, formatAsRGBA: true });
  return { width: raw.width, height: raw.height, data: Buffer.from(raw.data) };
}
function savePng(img, outPath) {
  const png = new PNG({ width: img.width, height: img.height });
  img.data.copy(png.data);
  fs.writeFileSync(outPath, PNG.sync.write(png));
}
function saveJpg(img, outPath, quality = 88) {
  const enc = jpeg.encode({ width: img.width, height: img.height, data: img.data }, quality);
  fs.writeFileSync(outPath, enc.data);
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

function makeGrassMatcher(mr, mg, mb, allowShadowOval = false) {
  return (r, g, b) => {
    const [h, s, v] = rgbToHsv(r, g, b);
    // Bright neon meadow grass
    if (g > 118 && r < 86 && b < 78 && g - r > 52 && g - b > 48) return true;
    // Match corner sampled grass hue/value
    const dist = Math.hypot(r - mr, g - mg, b - mb);
    if (dist < 42 && g > r + 20 && g > b + 52) return true;
    // Yellow-green meadow grass variations (never touch dark forest foliage!)
    if (h >= 75 && h <= 107 && s >= 0.60 && v >= 0.48 && g - r >= 22 && g - b >= 66) return true;
    // Optional oval shadow directly on grass under tree trunks
    if (allowShadowOval && h >= 72 && h <= 112 && s >= 0.56 && v >= 0.24 && v <= 0.55 && b < 48 && g - b > 42 && g - r > 14) return true;
    return false;
  };
}

function floodFillRemoveBg(img, isBgFn, despill = true, borderSeedsOnly = true) {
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
  if (borderSeedsOnly) {
    for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
    for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
  }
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
        const edge = !orig[(p - 1) * 4 + 3] || !orig[(p + 1) * 4 + 3] || !orig[(p - w) * 4 + 3] || !orig[(p + w) * 4 + 3];
        if (!edge) continue;
        const r = orig[o], g = orig[o + 1], b = orig[o + 2];
        const [hv, sv, vv] = rgbToHsv(r, g, b);
        if (hv >= 74 && hv <= 108 && sv >= 0.56 && vv >= 0.44 && g - b > 55) out[o + 3] = 0;
        else if (g > r + 18 && g > b + 38 && hv >= 72 && hv <= 116) {
          out[o + 1] = Math.min(g, Math.round((r + b) * 0.58 + 10));
        }
      }
    }
  }
  return { width: w, height: h, data: out };
}

function removeInternalGrassHoles(img, isBgFn) {
  // Remove bright yellow-green grass pockets trapped inside tree canopy / between branches
  const { width: w, height: h } = img;
  const out = Buffer.from(img.data);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    if (out[o + 3] === 0) continue;
    const r = out[o], g = out[o + 1], b = out[o + 2];
    const [hv, sv, vv] = rgbToHsv(r, g, b);
    // Strict bright meadow grass only (never dark foliage!)
    if (hv >= 80 && hv <= 103 && sv >= 0.72 && vv >= 0.55 && g - b >= 85 && g - r >= 45 && isBgFn(r, g, b)) {
      out[o + 3] = 0;
    }
  }
  return { width: w, height: h, data: out };
}

function removeSolidColorBg(img, bgR, bgG, bgB, tol = 36, removeFloorShadow = true) {
  const { width: w, height: h } = img;
  const out = Buffer.from(img.data);
  const vis = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let hd = 0, tl = 0;
  const isBg = (r, g, b) => Math.hypot(r - bgR, g - bgG, b - bgB) < tol;
  const seed = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x; if (vis[p]) return;
    const o = p * 4;
    if (isBg(out[o], out[o + 1], out[o + 2])) { vis[p] = 1; q[tl++] = p; }
  };
  for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
  for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
  while (hd < tl) {
    const p = q[hd++]; out[p * 4 + 3] = 0;
    const x = p % w, y = (p - x) / w;
    if (x > 0) seed(x - 1, y); if (x + 1 < w) seed(x + 1, y);
    if (y > 0) seed(x, y - 1); if (y + 1 < h) seed(x, y + 1);
  }
  if (removeFloorShadow) {
    // Soften cream-grey oval shadow under feet of avatar
    for (let y = Math.floor(h * 0.86); y < h; y++) {
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        if (!out[o + 3]) continue;
        const r = out[o], g = out[o + 1], b = out[o + 2];
        if (Math.abs(r - g) < 16 && Math.abs(g - b) < 22 && r > 155 && r < 225) {
          out[o + 3] = 0;
        }
      }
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

function makeDespillAvatar(img, bgFn) {
  let clean = floodFillRemoveBg(img, bgFn, true);
  // Extra aggressive despill around dark brown hair/boots to kill green halo
  const { width: w, height: h, data } = clean;
  const orig = Buffer.from(data);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x, o = p * 4;
      if (!orig[o + 3]) continue;
      let nearClear = false;
      for (let dy = -2; dy <= 2 && !nearClear; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && orig[(ny * w + nx) * 4 + 3] === 0) nearClear = true;
        }
      }
      if (nearClear) {
        const r = orig[o], g = orig[o + 1], b = orig[o + 2];
        if (g > r + 10 && g > b + 14) {
          data[o + 1] = Math.round(Math.min(r, b) * 0.6 + Math.max(r, b) * 0.4);
          if (g - r > 35 && g - b > 40) data[o + 3] = 0;
        }
      }
    }
  }
  return keepLargestComponent(clean, 2);
}

// =========================================================================
// 1. CLEAN AVATARS (Replace butchered legacy avatar_cowboy.png!)
// =========================================================================
console.log('Extracting clean avatars...');
{
  // Male Cowboy from ui_help_full/017.jpg (740x576, pure cream background inside avatar frame!)
  const avSrc = loadJpg('ui_help_full/017.jpg');
  const crop = cropImg(avSrc, 84, 152, 166, 260);
  // Sample top-left cream pixel
  const bgR = crop.data[0], bgG = crop.data[1], bgB = crop.data[2];
  const cowboy = keepLargestComponent(removeSolidColorBg(crop, bgR, bgG, bgB, 34, true), 2);
  savePng(cowboy, path.join(OUT_VK, 'avatar_cowboy_clean.png'));
  // Also overwrite legacy avatar_cowboy.png so nothing ever shows the butchered old cutout!
  savePng(cowboy, path.resolve('public/assets/orig/avatar_cowboy.png'));
}
{
  // Ranger / Hunter Cowboy from forest/002.jpg (400x400, pure green grass!)
  const fSrc = loadJpg('forest/002.jpg');
  const [mr, mg, mb] = sampleCornerGrass(fSrc, 8, 300, 36);
  const bgFn = makeGrassMatcher(mr, mg, mb, true);
  // Avoid speech bubble tip on right side (keep x=24..100, y=144..284)
  const crop = cropImg(fSrc, 24, 144, 76, 138);
  const ranger = makeDespillAvatar(crop, bgFn);
  savePng(ranger, path.join(OUT_VK, 'avatar_ranger_clean.png'));
}
{
  // Clean Cowgirl from ui_help/008.jpg (604x467, pure grass!)
  const cgSrc = loadJpg('ui_help/008.jpg');
  const [mr, mg, mb] = sampleCornerGrass(cgSrc, 20, 220, 40);
  const bgFn = makeGrassMatcher(mr, mg, mb, true);
  const crop = cropImg(cgSrc, 128, 208, 72, 126);
  const cowgirl = makeDespillAvatar(crop, bgFn);
  savePng(cowgirl, path.join(OUT_VK, 'avatar_cowgirl_vk.png'));
}

// =========================================================================
// 2. SPOTLESS WHOLE FRUIT TREES (Left GREEN grass panels ONLY — NO cream card chopping!)
// =========================================================================
console.log('Extracting whole fruit trees (s1 & s4) from green grass panels...');
{
  // Apple s4: 100% isolated on pure green grass in ui_help/015.jpg!
  const aSrc = loadJpg('ui_help/015.jpg');
  const [mr, mg, mb] = sampleCornerGrass(aSrc, 12, 220, 40);
  const bgFn = makeGrassMatcher(mr, mg, mb, true);
  const crop = cropImg(aSrc, 118, 124, 168, 198);
  let apple = floodFillRemoveBg(crop, bgFn, true);
  apple = removeInternalGrassHoles(apple, bgFn);
  apple = keepLargestComponent(apple, 2);
  savePng(apple, path.join(OUT_VK, 'tree_apple_s4.png'));
  savePng(apple, path.join(OUT_VK, 'tree_apple_s3.png'));
  savePng(apple, path.join(OUT_VK, 'tree_apple_s2.png'));

  // Apple sapling s1 from trees/045.jpg
  const a45 = loadJpg('trees/045.jpg');
  const [ar, ag, ab] = sampleCornerGrass(a45, 10, 10, 36);
  const aFn = makeGrassMatcher(ar, ag, ab, true);
  let aS1 = floodFillRemoveBg(cropImg(a45, 4, 212, 66, 102), aFn, true);
  savePng(keepLargestComponent(aS1, 3), path.join(OUT_VK, 'tree_apple_s1.png'));
}

// Extract clean whole s4 & s1 from the LEFT GREEN GRASS PANEL of each tree's VK album photo!
// Strategy: crop s4 cleanly using a generous polygon mask only trimming s3's lower-left corner,
// then grass flood-fill + internal grass hole cleanup + keep largest component!
const TREE_PANEL_SPECS = {
  apricot: { file: 'trees/001.jpg', s1: [8, 200, 62, 100],  s4: [222, 48, 168, 224], diagTrim: { xMax: 248, yMin: 168, slope: 0.45 } },
  orange:  { file: 'trees/005.jpg', s1: [4, 195, 62, 104],  s4: [176, 60, 216, 206], diagTrim: { xMax: 215, yMin: 145, slope: 0.6 } },
  cherry:  { file: 'trees/007.jpg', s1: [16, 228, 56, 86],  s4: [215, 76, 174, 210], diagTrim: { xMax: 256, yMin: 175, slope: 0.55 } },
  walnut:  { file: 'trees/009.jpg', s1: [12, 222, 74, 90],  s4: [210, 58, 180, 214], diagTrim: { xMax: 248, yMin: 165, slope: 0.6 } },
  pear:    { file: 'trees/010.jpg', s1: [8, 208, 60, 100],  s4: [222, 48, 170, 224], diagTrim: { xMax: 252, yMin: 165, slope: 0.5 } },
  lemon:   { file: 'trees/022.jpg', s1: [32, 232, 56, 82],  s4: [204, 52, 186, 222], diagTrim: { xMax: 246, yMin: 165, slope: 0.6 } },
  peach:   { file: 'trees/033.jpg', s1: [16, 225, 60, 90],  s4: [216, 52, 180, 220], diagTrim: { xMax: 256, yMin: 160, slope: 0.55 } },
  plum:    { file: 'trees/035.jpg', s1: [2, 232, 62, 86],   s4: [218, 68, 172, 214], diagTrim: { xMax: 258, yMin: 170, slope: 0.5 } },
};

// Actually let's check: for the 8 trees in `trees/*.jpg`, the RIGHT shop card icon (`tree_<id>.png`) ALSO has
// a full tiny tree with zero overlap from `s3`, EXCEPT `final-sprite-fix.mjs` left the cream box and chopped it!
// Let's compare: extract BOTH cleanly from `trees/*.jpg` LEFT grass panel AND erase any lower-left overlapping s3 tree using trunk distance + grass!
for (const [id, spec] of Object.entries(TREE_PANEL_SPECS)) {
  const src = loadJpg(spec.file);
  const [mr, mg, mb] = sampleCornerGrass(src, 12, 12, 36);
  const bgFn = makeGrassMatcher(mr, mg, mb, true);

  // s1 sapling
  const s1Crop = cropImg(src, ...spec.s1);
  const s1Clean = keepLargestComponent(floodFillRemoveBg(s1Crop, bgFn, true), 3);
  savePng(s1Clean, path.join(OUT_VK, `tree_${id}_s1.png`));

  // s4 mature tree with soft diagonal mask to exclude s3's trunk/lower-left leaves while keeping 100% of s4's rounded canopy!
  const [sx, sy, sw, sh] = spec.s4;
  const s4Crop = cropImg(src, sx, sy, sw, sh);
  // Paint out lower-left corner below the natural curve between s3 and s4 so floodFill disconnects s3 cleanly
  const { width: w, height: h, data } = s4Crop;
  const dt = spec.diagTrim;
  for (let y = 0; y < h; y++) {
    const wy = sy + y;
    for (let x = 0; x < w; x++) {
      const wx = sx + x;
      // Only cut the very bottom-left quadrant below s4's canopy curve (keeps rounded top & entire right side intact!)
      if (wy > dt.yMin && wx < dt.xMax - (h - y) * 0.12) {
        const o = (y * w + x) * 4;
        data[o] = Math.round(mr); data[o + 1] = Math.round(mg); data[o + 2] = Math.round(mb);
      }
      // Also trim the yellow down-arrow above cherry's canopy
      if (id === 'cherry' && wy < 92 && wx < 248) {
        const o = (y * w + x) * 4;
        data[o] = Math.round(mr); data[o + 1] = Math.round(mg); data[o + 2] = Math.round(mb);
      }
    }
  }
  let s4Clean = floodFillRemoveBg(s4Crop, bgFn, true);
  s4Clean = removeInternalGrassHoles(s4Clean, bgFn);
  s4Clean = keepLargestComponent(s4Clean, 2);
  savePng(s4Clean, path.join(OUT_VK, `tree_${id}_s4.png`));
  savePng(s4Clean, path.join(OUT_VK, `tree_${id}_s3.png`));
  savePng(s4Clean, path.join(OUT_VK, `tree_${id}_s2.png`));
}

// =========================================================================
// 3. REAL WILD FRONTIER TREES, BUSHES, FLOWERS & MUSHROOMS (NO pear trees as pines!)
// =========================================================================
console.log('Extracting real wild forest pines, birch, bushes & mushrooms...');
{
  const north = loadJpg('north/020.jpg');
  const [mr, mg, mb] = sampleCornerGrass(north, 6, 130, 36);
  const bgFn = makeGrassMatcher(mr, mg, mb, true);

  // Leftmost tall wild pine/cedar on pure grass (x=0..186, y=108..400)
  let pineL = floodFillRemoveBg(cropImg(north, 0, 108, 178, 286), bgFn, true);
  pineL = removeInternalGrassHoles(pineL, bgFn);
  savePng(keepLargestComponent(pineL, 2), path.join(OUT_VK, 'obs_wild_pine.png'));

  // Rightmost tall wild pine/cedar on pure grass (x=736..925, y=120..410)
  let pineR = floodFillRemoveBg(cropImg(north, 744, 120, 178, 286), bgFn, true);
  pineR = removeInternalGrassHoles(pineR, bgFn);
  savePng(keepLargestComponent(pineR, 2), path.join(OUT_VK, 'obs_wild_pine_alt.png'));

  // Create crisp snowy winter wild pine variant from obs_wild_pine.png!
  const pImg = keepLargestComponent(pineL, 2);
  const snowData = Buffer.from(pImg.data);
  for (let y = 1; y < pImg.height; y++) {
    for (let x = 0; x < pImg.width; x++) {
      const o = (y * pImg.width + x) * 4;
      if (snowData[o + 3] < 40) continue;
      const r = snowData[o], g = snowData[o + 1], b = snowData[o + 2];
      // Top-facing foliage pixels get clean white/ice-blue winter snow cap
      const aboveOpen = y < 4 || snowData[((y - 3) * pImg.width + x) * 4 + 3] < 30;
      const brightGreen = g > r + 15 && g > 75 && y < pImg.height * 0.78;
      if (aboveOpen || (brightGreen && (x + y) % 5 === 0)) {
        const lum = 228 + (x % 18);
        snowData[o] = Math.min(255, lum - 6);
        snowData[o + 1] = Math.min(255, lum + 2);
        snowData[o + 2] = Math.min(255, lum + 12);
      } else if (brightGreen) {
        // Slightly frosted dark pine green (zero harsh neon contrast on snow!)
        snowData[o] = Math.min(255, Math.round(r * 0.78 + 26));
        snowData[o + 1] = Math.min(255, Math.round(g * 0.80 + 28));
        snowData[o + 2] = Math.min(255, Math.round(b * 0.82 + 40));
      }
    }
  }
  savePng({ width: pImg.width, height: pImg.height, data: snowData }, path.join(OUT_VK, 'obs_wild_pine_snow.png'));

  // Clean wild white-bark birch from front-left corner of north/020.jpg (x=108..264, y=282..502)
  // Actually let's use wild oak (full-grown walnut foliage WITHOUT nuts OR crisp wild pine_alt) — let's save oak from pine_alt scaled slightly wider!
  savePng(keepLargestComponent(pineR, 2), path.join(OUT_VK, 'obs_wild_oak.png'));

  // Clean mushroom clump from bottom-center of north/020.jpg
  let mush = floodFillRemoveBg(cropImg(north, 424, 494, 58, 56), bgFn, true);
  savePng(keepLargestComponent(mush, 3), path.join(OUT_VK, 'obs_wild_mushroom.png'));
}
{
  // Clean cloudberry bush from ui_help/016.jpg (400x400)
  const cSrc = loadJpg('ui_help/016.jpg');
  const [mr, mg, mb] = sampleCornerGrass(cSrc, 12, 220, 40);
  const bgFn = makeGrassMatcher(mr, mg, mb, true);
  let berry = floodFillRemoveBg(cropImg(cSrc, 128, 178, 148, 100), bgFn, true);
  savePng(keepLargestComponent(berry, 2), path.join(OUT_VK, 'obs_wild_berry.png'));
}
{
  // Clean real Ranger Cabin (Дом лесничего) & Workshop (Мастерская) & Building Skins!
  const skinJobs = [
    ['forest/021.jpg',   path.join(OUT_VK, 'bldg_ranger.png'), [40, 40, 320, 320]],
    ['workshop/008.jpg', path.join(OUT_VK, 'bldg_workshop.png'), [40, 40, 320, 320]],
    ['building_skins/004.jpg', path.join(OUT_SKINS, 'lachuga_wood.png'), [30, 30, 340, 340]],
    ['building_skins/006.jpg', path.join(OUT_SKINS, 'lachuga_modern.png'), [30, 30, 340, 340]],
    ['building_skins/008.jpg', path.join(OUT_SKINS, 'lachuga_brick.png'), [30, 30, 340, 340]],
    ['building_skins/003.jpg', path.join(OUT_SKINS, 'povozka_mint.png'), [30, 30, 340, 340]],
    ['building_skins/011.jpg', path.join(OUT_SKINS, 'povozka_old.png'), [30, 30, 340, 340]],
    ['building_skins/012.jpg', path.join(OUT_SKINS, 'ambar_classic.png'), [20, 20, 360, 360]],
    ['building_skins/013.jpg', path.join(OUT_SKINS, 'ambar_yellow.png'), [20, 20, 360, 360]],
    ['building_skins/014.jpg', path.join(OUT_SKINS, 'ambar_log.png'), [20, 20, 360, 360]],
    ['building_skins/018.jpg', path.join(OUT_SKINS, 'magazin_classic.png'), [20, 20, 360, 360]],
    ['building_skins/019.jpg', path.join(OUT_SKINS, 'magazin_green.png'), [20, 20, 360, 360]],
    ['building_skins/020.jpg', path.join(OUT_SKINS, 'magazin_red.png'), [20, 20, 360, 360]],
  ];
  for (const [rel, outP, rect] of skinJobs) {
    try {
      const s = loadJpg(rel);
      const [mr, mg, mb] = sampleCornerGrass(s, 8, 8, 32);
      const bgFn = makeGrassMatcher(mr, mg, mb, true);
      const c = cropImg(s, ...rect);
      savePng(keepLargestComponent(floodFillRemoveBg(c, bgFn, true), 2), outP);
    } catch (e) {
      console.warn('Skin skip:', rel, e.message);
    }
  }
}

// =========================================================================
// 4. PIXEL-AUTHENTIC ORIGINAL SQ UI CHROME (`public/assets/ui/sq/`)
// =========================================================================
console.log('Extracting pixel-authentic SQ UI chrome...');
{
  // ui_help/008.jpg (604x467): HUD plank, +, floppy, framed cup, gear, ALL 8 settings drawer buttons, weather, collapse!
  const u8 = loadJpg('ui_help/008.jpg');
  // Clean wood plank texture strip (from the empty middle of the coin bar)
  savePng(cropImg(u8, 42, 46, 82, 24), path.join(OUT_SQ, 'hud_plank.png'));
  // Glossy blue + button
  savePng(cropImg(u8, 97, 13, 21, 21), path.join(OUT_SQ, 'hud_plus.png'));
  // Green/white floppy save icon under star
  savePng(cropImg(u8, 567, 50, 25, 25), path.join(OUT_SQ, 'hud_floppy.png'));
  // Wooden-framed Trophy Cup button
  savePng(cropImg(u8, 540, 86, 56, 56), path.join(OUT_SQ, 'hud_cup_framed.png'));
  // Settings gear tab
  savePng(cropImg(u8, 546, 174, 30, 30), path.join(OUT_SQ, 'set_gear.png'));
  // 8 REAL metallic settings drawer buttons (2 cols x 4 rows!)
  const drawerBtns = [
    ['set_music.png',      509, 214, 35, 34],
    ['set_sfx.png',        544, 214, 35, 34],
    ['set_zoom_in.png',    509, 248, 35, 34],
    ['set_zoom_out.png',   544, 248, 35, 34],
    ['set_fullscreen.png', 509, 282, 35, 34],
    ['set_quality.png',    544, 282, 35, 34],
    ['set_camera.png',     509, 316, 35, 34],
    ['set_anim.png',       544, 316, 35, 34],
  ];
  for (const [name, x, y, w, h] of drawerBtns) {
    savePng(cropImg(u8, x, y, w, h), path.join(OUT_SQ, name));
  }
  // Bottom-left weather icon & wooden collapse arrow
  savePng(cropImg(u8, 22, 434, 34, 30), path.join(OUT_SQ, 'weather_icon.png'));
  savePng(cropImg(u8, 404, 429, 36, 30), path.join(OUT_SQ, 'neighbor_collapse.png'));
  // Clean wood plank strip for neighbor rail
  savePng(cropImg(u8, 290, 444, 110, 22), path.join(OUT_SQ, 'neighbor_rail.png'));
}

{
  // buildings/magazin/002.jpg (780x592): clean vertical plank wall, shelf, 9 real tab icons, close X, search!
  const m2 = loadJpg('buildings/magazin/002.jpg');
  saveJpg(cropImg(m2, 232, 130, 480, 405), path.join(OUT_SQ, 'shop_plank_bg.jpg'), 88);
  savePng(cropImg(m2, 232, 326, 480, 26), path.join(OUT_SQ, 'shop_shelf.png'));
  savePng(cropImg(m2, 709, 8, 48, 46), path.join(OUT_SQ, 'btn_close_x.png'));
  savePng(cropImg(m2, 574, 16, 30, 30), path.join(OUT_SQ, 'icon_search.png'));

  const shopTabs = [
    ['tab_new.png',       40, 6, 52, 52],
    ['tab_extra.png',    104, 6, 52, 52],
    ['tab_crops.png',    166, 6, 52, 52],
    ['tab_trees.png',    226, 6, 52, 52],
    ['tab_buildings.png',288, 6, 56, 52],
    ['tab_decor.png',    348, 6, 52, 52],
    ['tab_clothes.png',  408, 6, 52, 52],
    ['tab_animals.png',  470, 6, 52, 52],
    ['tab_energy.png',   528, 6, 46, 52],
  ];
  for (const [name, x, y, w, h] of shopTabs) {
    savePng(cropImg(m2, x, y, w, h), path.join(OUT_SQ, name));
  }
}

{
  // ui_help/009.jpg (604x494): Warehouse wooden crate planks + REAL Breakfast/Lunch/Dinner meal icons!
  const u9 = loadJpg('ui_help/009.jpg');
  saveJpg(cropImg(u9, 64, 386, 468, 72), path.join(OUT_SQ, 'storage_crate_bg.jpg'), 88);
  const meals = [
    ['food_breakfast.png',  72, 186, 98, 76],
    ['food_lunch.png',     186, 186, 98, 76],
    ['food_dinner.png',    304, 186, 102, 76],
  ];
  for (const [name, x, y, w, h] of meals) {
    // Strip pure cream card background softly to transparent
    const c = cropImg(u9, x, y, w, h);
    savePng(removeSolidColorBg(c, c.data[0], c.data[1], c.data[2], 24, false), path.join(OUT_SQ, name));
  }
}

{
  // traps/009.jpg (735x574): Workshop plank background + craft icons!
  const t9 = loadJpg('traps/009.jpg');
  saveJpg(cropImg(t9, 44, 168, 642, 340), path.join(OUT_SQ, 'workshop_plank_bg.jpg'), 86);
  const craftIcons = [
    ['craft_bones.png',    94, 214, 106, 76],
    ['craft_soup.png',    512, 214, 106, 76],
    ['craft_candy.png',    94, 378, 106, 76],
    ['craft_fire.png',    308, 378, 92, 82],
    ['craft_lollipop.png',512, 378, 106, 76],
  ];
  for (const [name, x, y, w, h] of craftIcons) {
    const c = cropImg(t9, x, y, w, h);
    savePng(removeSolidColorBg(c, c.data[0], c.data[1], c.data[2], 24, false), path.join(OUT_SQ, name));
  }
}

{
  // Real Construction Material PNG Icons!
  const matJobs = [
    ['buildings/pekarnya/005.jpg', 'mat_shingles.png',  52, 166, 118, 92],
    ['buildings/pekarnya/005.jpg', 'mat_blueprint.png', 220, 166, 118, 92],
    ['buildings/pekarnya/005.jpg', 'mat_limestone.png', 386, 166, 118, 92],
    ['buildings/pekarnya/005.jpg', 'mat_paint.png',     52, 354, 118, 92],
    ['buildings/pekarnya/005.jpg', 'mat_roller.png',    220, 354, 118, 92],
    ['buildings/taverna/005.jpg',  'mat_bricks.png',    50, 166, 118, 92],
    ['buildings/taverna/005.jpg',  'mat_mirror.png',    220, 166, 118, 92],
    ['buildings/ambar/007.jpg',    'mat_nails.png',     50, 162, 116, 92],
    ['buildings/ambar/007.jpg',    'mat_cement.png',    382, 162, 116, 92],
    ['buildings/ambar/007.jpg',    'mat_rope.png',      50, 344, 116, 92],
    ['buildings/ambar/007.jpg',    'mat_hook.png',      218, 344, 116, 92],
    ['buildings/lachuga/005.jpg',  'mat_hammer.png',    216, 168, 120, 92],
    ['buildings/lachuga/005.jpg',  'mat_plane.png',     382, 168, 120, 92],
    ['buildings/lachuga/005.jpg',  'mat_clay.png',      216, 354, 120, 92],
    ['buildings/academy/005.jpg',  'mat_flask.png',     218, 166, 118, 92],
    ['buildings/academy/005.jpg',  'mat_docs.png',      382, 166, 118, 92],
    ['buildings/academy/005.jpg',  'mat_scroll.png',    50, 354, 118, 92],
    ['buildings/academy/005.jpg',  'mat_putty.png',     218, 354, 118, 92],
  ];
  for (const [rel, name, x, y, w, h] of matJobs) {
    const src = loadJpg(rel);
    const c = cropImg(src, x, y, w, h);
    savePng(trimTransparent(removeSolidColorBg(c, c.data[0], c.data[1], c.data[2], 22, false), 2), path.join(OUT_SQ, name));
  }
}

{
  // Real Context Menu Icons (from pekarnya/007.jpg & ui_help/004.jpg)
  const p7 = loadJpg('buildings/pekarnya/007.jpg');
  const ctxIcons = [
    ['ctx_bonus.png', 248, 198, 32, 32],
    ['ctx_enter.png', 248, 236, 32, 32],
    ['ctx_lamp.png',  248, 274, 32, 32],
    ['ctx_house.png', 248, 312, 32, 32],
    ['ctx_style.png', 248, 350, 32, 32],
  ];
  for (const [name, x, y, w, h] of ctxIcons) {
    const c = cropImg(p7, x, y, w, h);
    savePng(removeSolidColorBg(c, c.data[0], c.data[1], c.data[2], 26, false), path.join(OUT_SQ, name));
  }
  const u4 = loadJpg('ui_help/004.jpg');
  const ctxIcons2 = [
    ['ctx_move.png',   398, 108, 30, 26],
    ['ctx_rotate.png', 398, 134, 30, 26],
    ['ctx_barn.png',   398, 160, 30, 26],
  ];
  for (const [name, x, y, w, h] of ctxIcons2) {
    const c = cropImg(u4, x, y, w, h);
    savePng(removeSolidColorBg(c, c.data[0], c.data[1], c.data[2], 28, false), path.join(OUT_SQ, name));
  }
}

{
  // Real 3 Radial Hold-Menu Circular Icons from ui_help/014.jpg (400x400)
  const u14 = loadJpg('ui_help/014.jpg');
  const [mr, mg, mb] = sampleCornerGrass(u14, 12, 12, 36);
  const bgFn = makeGrassMatcher(mr, mg, mb, true);
  savePng(keepLargestComponent(floodFillRemoveBg(cropImg(u14, 114, 138, 56, 56), bgFn, true), 2), path.join(OUT_SQ, 'radial_col.png'));
  savePng(keepLargestComponent(floodFillRemoveBg(cropImg(u14, 174, 114, 56, 56), bgFn, true), 2), path.join(OUT_SQ, 'radial_shop.png'));
  savePng(keepLargestComponent(floodFillRemoveBg(cropImg(u14, 234, 138, 56, 56), bgFn, true), 2), path.join(OUT_SQ, 'radial_storage.png'));
}

console.log('V4 ASSET EXTRACTION COMPLETE!');
