import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const jpeg = require('jpeg-js');
const { PNG } = require('pngjs');

const ROOT = process.cwd();
const OUT_VK = path.join(ROOT, 'public', 'assets', 'vk');
const AUDIT_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\a7db8112-9bf9-4c94-b69e-9f5ff82e950a\\scratch\\v5_audit';
fs.mkdirSync(AUDIT_DIR, { recursive: true });

function loadJpg(rel) {
  const buf = fs.readFileSync(path.join(ROOT, rel));
  return jpeg.decode(buf, { useTArray: true, tolerantDecoding: true });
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
      out.data[di + 3] = 255;
    }
  }
  return out;
}
function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}
function floodRemove(png, matchFn, defringeGreen = true) {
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
  if (defringeGreen) {
    const copyA = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) copyA[i] = png.data[i * 4 + 3];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (copyA[i] === 0) continue;
        let bg = 0;
        if (copyA[i - 1] === 0) bg++;
        if (copyA[i + 1] === 0) bg++;
        if (copyA[i - w] === 0) bg++;
        if (copyA[i + w] === 0) bg++;
        if (bg > 0) {
          const p = i * 4;
          const r = png.data[p], g = png.data[p + 1], b = png.data[p + 2];
          if (g > r + 14 && g > b + 12) {
            png.data[p + 3] = bg >= 2 ? 0 : Math.min(copyA[i], 90);
            png.data[p + 1] = Math.round((r + b) / 2);
          }
        }
      }
    }
  }
}
function trimAlpha(png, pad = 2) {
  let minX = png.width, minY = png.height, maxX = -1, maxY = -1;
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      if (png.data[(y * png.width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return png;
  const x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad);
  const w = Math.min(png.width - x0, maxX - minX + 1 + pad * 2);
  const h = Math.min(png.height - y0, maxY - minY + 1 + pad * 2);
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y0 + y) * png.width + (x0 + x)) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = png.data[si]; out.data[di + 1] = png.data[si + 1];
      out.data[di + 2] = png.data[si + 2]; out.data[di + 3] = png.data[si + 3];
    }
  }
  return out;
}
function isGrass(r, g, b) {
  return (g > 85 && g > r * 1.18 && g > b * 1.32) || (g > r + 24 && g > b + 24);
}
function isYellowHighlight(r, g, b) {
  return r > 190 && g > 155 && b < 95 && r >= g - 15;
}

// =========================================================================
// 1. SPOTLESS COMPLETE bldg_station.png FROM 029.jpg (984x583, ZERO tooltip!)
// =========================================================================
const img029 = loadJpg('art-vk-archive/wave4/railway/029.jpg');
// Station occupies roughly x=512..805, y=200..478 in 984x583
const stX0 = 512, stY0 = 200, stW = 294, stH = 278;
const stPng = crop(img029, stX0, stY0, stW, stH);

// Tight isometric silhouette polygon around the brick station (excluding outer cobble & farmer!)
// Coords in local cropped space (subtract stX0=512, stY0=200)
const stPoly = [
  [185, 8],    // top peak of burgundy roof
  [212, 16],   // roof upper-right
  [235, 62],   // upper-right eave
  [280, 96],   // right awning peak
  [284, 128],  // right awning edge
  [260, 145],  // right lower annex roof
  [282, 165],  // right annex edge
  [282, 224],  // right annex bottom corner
  [210, 266],  // bottom-right front door/step
  [158, 272],  // bottom center
  [10, 200],   // bottom-left wing step
  [4, 148],    // left wing outer corner
  [18, 128],   // left wing roof peak
  [66, 98],    // left upper wall join
  [78, 52],    // brick clock gable left edge
  [112, 28],   // brick clock gable upper-left
  [142, 14],   // roof peak left
];
for (let y = 0; y < stH; y++) {
  for (let x = 0; x < stW; x++) {
    if (!pointInPoly(x, y, stPoly)) {
      stPng.data[(y * stW + x) * 4 + 3] = 0;
    }
  }
}
floodRemove(stPng, (r, g, b) => isGrass(r, g, b));
const stationFinal = trimAlpha(stPng, 2);
fs.writeFileSync(path.join(OUT_VK, 'bldg_station.png'), PNG.sync.write(stationFinal));
console.log(`saved bldg_station.png (${stationFinal.width}x${stationFinal.height})`);

// =========================================================================
// 2. SPOTLESS COMPLETE bldg_depot.png FROM 038.jpg + 034.jpg (600x400)
// =========================================================================
const img038 = loadJpg('art-vk-archive/wave4/railway/038.jpg');
const img034 = loadJpg('art-vk-archive/wave4/railway/034.jpg');

// Exact pixel offset alignment of 034 -> 038 (search around dx=+25, dy=+1!)
let bestDx = 25, bestDy = 1, bestErr = Infinity;
for (let dy = -6; dy <= 8; dy++) {
  for (let dx = 18; dx <= 34; dx++) {
    let err = 0, cnt = 0;
    for (let y = 225; y <= 305; y += 2) {
      for (let x = 155; x <= 255; x += 2) {
        const i38 = (y * img038.width + x) * 4;
        const i34 = ((y + dy) * img034.width + (x + dx)) * 4;
        err += Math.abs(img038.data[i38] - img034.data[i34])
             + Math.abs(img038.data[i38 + 1] - img034.data[i34 + 1])
             + Math.abs(img038.data[i38 + 2] - img034.data[i34 + 2]);
        cnt++;
      }
    }
    const mean = err / cnt;
    if (mean < bestErr) { bestErr = mean; bestDx = dx; bestDy = dy; }
  }
}
console.log(`depot alignment 034->038: dx=${bestDx}, dy=${bestDy}, meanErr=${bestErr.toFixed(2)}`);

// Work on full 038 frame crop (x=136..464, y=82..374)
const dpX0 = 136, dpY0 = 82, dpW = 328, dpH = 292;
const dpPng = crop(img038, dpX0, dpY0, dpW, dpH);

// Tooltip box in 038.jpg absolute coords: x=268..397, y=118..190 (plus black outline!)
// Replace tooltip area with aligned 034.jpg where 034 isn't tooltip either (y < 130 or x < 316)
// And detect light-blue tooltip + black box border inside x=265..400, y=115..194
for (let y = 112; y <= 198; y++) {
  for (let x = 262; x <= 402; x++) {
    const lx = x - dpX0, ly = y - dpY0;
    if (lx < 0 || ly < 0 || lx >= dpW || ly >= dpH) continue;
    const di = (ly * dpW + lx) * 4;
    const r = dpPng.data[di], g = dpPng.data[di + 1], b = dpPng.data[di + 2];

    const isTooltipRegion = x >= 270 && x <= 397 && y >= 118 && y <= 190;
    const isTooltipBlue = b > 205 && g > 215 && r > 185;
    const isTooltipBorder = (x >= 268 && x <= 274) || (x >= 393 && x <= 399) || (y >= 116 && y <= 122) || (y >= 185 && y <= 192);
    const isCursor = x >= 266 && x <= 284 && y >= 188 && y <= 212 && r > 190 && g > 190 && b > 190;

    if (isCursor) {
      // Paint cursor over with warm loco cab teal-gold
      dpPng.data[di] = 74; dpPng.data[di + 1] = 118; dpPng.data[di + 2] = 148;
      continue;
    }

    if (isTooltipRegion || (isTooltipBlue && y <= 194) || (isTooltipBorder && r < 40 && g < 40 && b < 40)) {
      // Check aligned 034.jpg pixel — use it if it's NOT inside 034's own tooltip box (x=314..456, y=132..234)
      const sx = x + bestDx, sy = y + bestDy;
      const in034Tooltip = sx >= 314 && sx <= 456 && sy >= 132 && sy <= 234;
      if (!in034Tooltip && sx >= 0 && sy >= 0 && sx < img034.width && sy < img034.height) {
        const si = (sy * img034.width + sx) * 4;
        dpPng.data[di] = img034.data[si];
        dpPng.data[di + 1] = img034.data[si + 1];
        dpPng.data[di + 2] = img034.data[si + 2];
      } else {
        // Check if pixel is above depot roof silhouette (grass) vs inside wooden arch
        const topSlope = 148 + Math.max(0, (x - 320) * 0.25);
        if (y < topSlope) {
          dpPng.data[di + 3] = 0;
        } else {
          // Sample vertical plank wood texture variation for natural interior wall!
          const plankShade = ((x % 9) < 2 ? -14 : ((x % 9) === 4 ? 8 : 0)) + ((y - 148) * -0.4);
          dpPng.data[di] = Math.max(60, Math.min(200, Math.round(156 + plankShade)));
          dpPng.data[di + 1] = Math.max(40, Math.min(155, Math.round(108 + plankShade * 0.72)));
          dpPng.data[di + 2] = Math.max(20, Math.min(100, Math.round(56 + plankShade * 0.45)));
        }
      }
    }
  }
}

// Also kill the remaining small cyan/blue tooltip text bleed inside x=272..396, y=120..189
const dpPoly = [
  [125, 16],   // top center pulley
  [214, 18],   // top-right gantry corner
  [262, 68],   // upper-right sign board
  [288, 92],   // sign board edge
  [292, 134],  // sign board lower
  [308, 178],  // locomotive nose right
  [306, 232],  // locomotive cowcatcher (clips neighboring station annex!)
  [272, 260],  // bottom-right track
  [196, 286],  // bottom center arch foot
  [170, 280],  // front left foot
  [4, 198],    // left stone corner
  [6, 132],    // left arch outer curve
  [36, 70],    // upper-left arch curve
  [82, 32],    // top-left arch curve
];
for (let y = 0; y < dpH; y++) {
  for (let x = 0; x < dpW; x++) {
    if (!pointInPoly(x, y, dpPoly)) {
      dpPng.data[(y * dpW + x) * 4 + 3] = 0;
    }
  }
}
floodRemove(dpPng, (r, g, b) => isGrass(r, g, b) || isYellowHighlight(r, g, b));
// Defringe inner edge pixels of yellow hover glow left directly on border
for (let y = 1; y < dpH - 1; y++) {
  for (let x = 1; x < dpW - 1; x++) {
    const i = (y * dpW + x) * 4;
    if (dpPng.data[i + 3] === 0) continue;
    const r = dpPng.data[i], g = dpPng.data[i + 1], b = dpPng.data[i + 2];
    const touchesEmpty = dpPng.data[i - 1] === 0 || dpPng.data[i + 7] === 0 || dpPng.data[((y - 1) * dpW + x) * 4 + 3] === 0 || dpPng.data[((y + 1) * dpW + x) * 4 + 3] === 0;
    if (touchesEmpty && isYellowHighlight(r, g, b)) {
      dpPng.data[i + 3] = 0;
    }
  }
}
const depotFinal = trimAlpha(dpPng, 2);
fs.writeFileSync(path.join(OUT_VK, 'bldg_depot.png'), PNG.sync.write(depotFinal));
console.log(`saved bldg_depot.png (${depotFinal.width}x${depotFinal.height})`);

// Render clean visual audit sheet on meadow grass #6abc1c
const sheet = new PNG({ width: 640, height: 320 });
const entries = [
  ['station', stationFinal],
  ['depot', depotFinal],
];
entries.forEach(([, img], idx) => {
  const cx = idx * 320;
  for (let y = 0; y < 320; y++) {
    for (let x = 0; x < 320; x++) {
      const si = (y * 640 + cx + x) * 4;
      sheet.data[si] = 106; sheet.data[si + 1] = 188; sheet.data[si + 2] = 28; sheet.data[si + 3] = 255;
    }
  }
  const sc = Math.min(296 / img.width, 296 / img.height);
  const dw = Math.round(img.width * sc), dh = Math.round(img.height * sc);
  const ox = cx + Math.round((320 - dw) / 2), oy = Math.round((320 - dh) / 2);
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const pi = (Math.floor(y / sc) * img.width + Math.floor(x / sc)) * 4;
      const a = img.data[pi + 3] / 255;
      if (a <= 0.01) continue;
      const si = ((oy + y) * 640 + ox + x) * 4;
      sheet.data[si] = Math.round(img.data[pi] * a + sheet.data[si] * (1 - a));
      sheet.data[si + 1] = Math.round(img.data[pi + 1] * a + sheet.data[si + 1] * (1 - a));
      sheet.data[si + 2] = Math.round(img.data[pi + 2] * a + sheet.data[si + 2] * (1 - a));
    }
  }
});
const auditPath = path.join(AUDIT_DIR, 'audit_station_depot_v2.png');
fs.writeFileSync(auditPath, PNG.sync.write(sheet));
console.log('AUDIT:', auditPath);
