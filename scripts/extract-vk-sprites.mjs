import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const ARCHIVE = path.resolve('art-vk-archive');
const OUT_VK = path.resolve('public/assets/vk');
const OUT_ICONS = path.resolve('public/assets/icons');
const OUT_UI = path.resolve('public/assets/ui');
fs.mkdirSync(OUT_VK, { recursive: true });
fs.mkdirSync(OUT_ICONS, { recursive: true });
fs.mkdirSync(OUT_UI, { recursive: true });

// Clear previous vk & icons so no stale broken images survive
for (const d of [OUT_VK, OUT_ICONS]) {
  for (const f of fs.readdirSync(d)) {
    if (f.endsWith('.png')) fs.unlinkSync(path.join(d, f));
  }
}

function loadJpg(relPath) {
  const buf = fs.readFileSync(path.join(ARCHIVE, relPath));
  const raw = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
  return { width: raw.width, height: raw.height, data: Buffer.from(raw.data) };
}

function savePng(img, outPath) {
  const png = new PNG({ width: img.width, height: img.height });
  img.data.copy(png.data);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, PNG.sync.write(png));
}

function cropImg(img, x0, y0, w, h) {
  const sx = Math.max(0, Math.floor(x0));
  const sy = Math.max(0, Math.floor(y0));
  const ex = Math.min(img.width, Math.floor(x0 + w));
  const ey = Math.min(img.height, Math.floor(y0 + h));
  const cw = Math.max(1, ex - sx);
  const ch = Math.max(1, ey - sy);
  const out = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const srcOff = ((sy + y) * img.width + sx) * 4;
    img.data.copy(out, y * cw * 4, srcOff, srcOff + cw * 4);
  }
  return { width: cw, height: ch, data: out };
}

function trimTransparent(img, pad = 2) {
  let minX = img.width, minY = img.height, maxX = -1, maxY = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return img;
  const x0 = Math.max(0, minX - pad);
  const y0 = Math.max(0, minY - pad);
  const x1 = Math.min(img.width, maxX + pad + 1);
  const y1 = Math.min(img.height, maxY + pad + 1);
  return cropImg(img, x0, y0, x1 - x0, y1 - y0);
}

function rgbToHsv(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

// Strict adaptive meadow-green matcher:
// Matches bright Social Quantum yellow-green grass (#4fa812 .. #85d428) + solid VK frame (#249334)
// WITHOUT eating deep forest/emerald foliage (trees, cabbage, watermelon, leaves)!
function makeGrassMatcher(img, allowShadowOval = false) {
  // Sample top-left & bottom-left grass region to confirm grass median hue/value
  let rSum = 0, gSum = 0, bSum = 0, n = 0;
  for (let y = 12; y < Math.min(50, img.height); y += 2) {
    for (let x = 12; x < Math.min(50, img.width); x += 2) {
      const o = (y * img.width + x) * 4;
      const r = img.data[o], g = img.data[o + 1], b = img.data[o + 2];
      const [h, s, v] = rgbToHsv(r, g, b);
      if (h >= 70 && h <= 130 && s >= 0.5 && v >= 0.35) {
        rSum += r; gSum += g; bSum += b; n++;
      }
    }
  }
  const medR = n > 0 ? rSum / n : 96;
  const medG = n > 0 ? gSum / n : 176;
  const medB = n > 0 ? bSum / n : 22;

  return (r, g, b) => {
    const [h, s, v] = rgbToHsv(r, g, b);
    // Solid VK outer green margin frame (#239638 / #229839 / #309028)
    if (g > 115 && r < 82 && b < 82 && g - r > 55 && g - b > 45) return true;
    // Close Euclidean distance to this card's exact mottled grass color
    const dr = r - medR, dg = g - medG, db = b - medB;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist < 42 && g > r + 24 && g > b + 55) return true;
    // Bright neon yellow-green grass highlights (never dark foliage!)
    if (h >= 76 && h <= 106 && s >= 0.62 && v >= 0.50 && g - r >= 26 && g - b >= 68) return true;
    // Optional: shadowed grass oval directly under trees (still clearly yellow-green H 80..108, low R, low B)
    if (allowShadowOval && h >= 76 && h <= 108 && s >= 0.60 && v >= 0.28 && v <= 0.55 && b < 42 && g - b > 48 && g - r > 18) return true;
    return false;
  };
}

// Strict cream parchment background matcher (inside right-panel shop card)
function isCreamBg(r, g, b) {
  const [, s] = rgbToHsv(r, g, b);
  return r >= 216 && g >= 200 && b >= 160 && r >= g - 4 && g >= b && (r - b) <= 68 && s <= 0.30;
}

// Border-only BFS flood fill with gentle 1px green despill (never strips interior foliage!)
function floodFillRemoveBg(img, isBgFn, despillGreen = false) {
  const { width: w, height: h } = img;
  const out = Buffer.from(img.data);
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  function trySeed(x, y) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    const o = p * 4;
    if (isBgFn(out[o], out[o + 1], out[o + 2])) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  }

  for (let x = 0; x < w; x++) { trySeed(x, 0); trySeed(x, h - 1); }
  for (let y = 0; y < h; y++) { trySeed(0, y); trySeed(w - 1, y); }

  while (head < tail) {
    const p = queue[head++];
    out[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) trySeed(x - 1, y);
    if (x + 1 < w) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y + 1 < h) trySeed(x, y + 1);
  }

  if (despillGreen) {
    const orig = Buffer.from(out);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const o = p * 4;
        if (orig[o + 3] === 0) continue;
        const touchesBg =
          orig[(p - 1) * 4 + 3] === 0 ||
          orig[(p + 1) * 4 + 3] === 0 ||
          orig[(p - w) * 4 + 3] === 0 ||
          orig[(p + w) * 4 + 3] === 0;
        if (!touchesBg) continue;
        const r = orig[o], g = orig[o + 1], b = orig[o + 2];
        const [hv, sv, vv] = rgbToHsv(r, g, b);
        if (hv >= 74 && hv <= 108 && sv >= 0.58 && vv >= 0.45 && g - b > 60) {
          out[o + 3] = 0;
        } else if (g > r + 18 && g > b + 40 && hv >= 74 && hv <= 112) {
          out[o + 1] = Math.min(g, Math.round((r + b) * 0.62 + 12));
        }
      }
    }
  }
  return { width: w, height: h, data: out };
}

// Strict left grass square detector — stops BEFORE any cream card, light-blue tooltip, or vertical separator bar!
function detectLeftGrassBounds(img, strictRightPct = 0.64) {
  const { width: w, height: h, data } = img;
  const maxRight = Math.floor(w * strictRightPct);

  // Detect any right-side UI panel (cream card, light-blue tooltip, brown wood border)
  let uiStartX = maxRight;
  for (let x = Math.floor(w * 0.44); x < maxRight; x++) {
    let uiPixels = 0;
    let solidFrame = 0;
    const sampleCount = Math.floor((h * 0.76) / 2);
    for (let y = Math.floor(h * 0.12); y < Math.floor(h * 0.88); y += 2) {
      const o = (y * w + x) * 4;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      // Cream parchment OR light-blue tooltip OR white label
      const isCream = r > 220 && g > 205 && b > 170;
      const isBlueTip = b > 200 && g > 200 && r < 225 && b - r > 12;
      const isDarkBorder = r < 40 && g < 40 && b < 40;
      if (isCream || isBlueTip || isDarkBorder) uiPixels++;
      if (g > 118 && r < 72 && b < 72 && g - r > 62) solidFrame++;
    }
    if (uiPixels > sampleCount * 0.14 || solidFrame > sampleCount * 0.65) {
      uiStartX = x;
      break;
    }
  }

  const isFrame = (x, y) => {
    const o = (y * w + x) * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    return g > 115 && r < 75 && b < 75 && g - r > 55;
  };
  let x0 = 0;
  while (x0 < 26 && isFrame(x0, Math.floor(h / 2))) x0++;
  let y0 = 0;
  while (y0 < 26 && isFrame(Math.floor((x0 + uiStartX) / 2), y0)) y0++;
  let y1 = h - 1;
  while (y1 > h - 26 && isFrame(Math.floor((x0 + uiStartX) / 2), y1)) y1--;
  let x1 = Math.max(x0 + 120, uiStartX - 6);
  while (x1 > x0 + 120 && isFrame(x1, Math.floor(h / 2))) x1--;
  return { x0: x0 + 2, y0: y0 + 2, w: x1 - x0 - 4, h: y1 - y0 - 4 };
}

// Erase detached floating yellow downward arrows above animals/trees BEFORE segmentation
function eraseYellowArrows(img) {
  const { width: w, height: h, data } = img;
  const isYellow = (o) => {
    const r = data[o], g = data[o + 1], b = data[o + 2], a = data[o + 3];
    return a > 20 && r > 188 && g > 142 && b < 110 && r - b > 95;
  };
  const visited = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p0 = y * w + x;
      if (visited[p0] || !isYellow(p0 * 4)) continue;
      let head = 0, tail = 0;
      visited[p0] = 1; q[tail++] = p0;
      let minX = x, maxX = x, minY = y, maxY = y;
      const pixels = [];
      while (head < tail) {
        const p = q[head++];
        pixels.push(p);
        const px = p % w, py = (p - px) / w;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
        for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]) {
          const nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const np = ny * w + nx;
          if (!visited[np] && isYellow(np * 4)) { visited[np] = 1; q[tail++] = np; }
        }
      }
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      // Social Quantum downward arrow is compact (~16-38px tall & wide)
      if (pixels.length >= 60 && pixels.length <= 1200 && bw <= 42 && bh <= 48) {
        // Erase arrow AND its 2px dark brown outline
        for (const p of pixels) {
          const px = p % w, py = (p - px) / w;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = px + dx, ny = py + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const o = (ny * w + nx) * 4;
              // Clear yellow + dark outline pixels around arrow (don't erase distant dark objects)
              const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
              if (isYellow(o) || lum < 110) data[o + 3] = 0;
            }
          }
        }
      }
    }
  }
}

// Segment disconnected components on left grass panel left-to-right
function segmentComponents(img, expectedCount = 4, minArea = 55) {
  const { width: w, height: h, data } = img;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = data[i * 4 + 3] > 20 ? 1 : 0;

  const compId = new Int32Array(w * h).fill(-1);
  const comps = [];
  const q = new Int32Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p0 = y * w + x;
      if (!solid[p0] || compId[p0] !== -1) continue;
      let head = 0, tail = 0;
      compId[p0] = comps.length;
      q[tail++] = p0;
      let minX = x, maxX = x, minY = y, maxY = y, count = 0;
      while (head < tail) {
        const p = q[head++];
        const px = p % w, py = (p - px) / w;
        count++;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
        // Strict 1px 8-connectivity so adjacent bulls/trees stay separate!
        for (let dy = -1; dy <= 1; dy++) {
          const ny = py + dy; if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = px + dx; if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (solid[np] && compId[np] === -1) {
              compId[np] = comps.length;
              q[tail++] = np;
            }
          }
        }
      }
      comps.push({ id: comps.length, minX, maxX, minY, maxY, w: maxX - minX + 1, h: maxY - minY + 1, cx: (minX + maxX) / 2, count });
    }
  }

  // Filter out tiny specks and vertical edge slivers (aspect ratio > 4.5)
  const valid = comps.filter((c) => c.count >= minArea && c.w / Math.max(1, c.h) < 4.5 && c.h / Math.max(1, c.w) < 4.5);
  valid.sort((a, b) => b.count - a.count);
  const picked = valid.slice(0, expectedCount).sort((a, b) => a.cx - b.cx);

  return picked.map((c) => {
    const pad = 2;
    const x0 = Math.max(0, c.minX - pad), y0 = Math.max(0, c.minY - pad);
    const cw = Math.min(w, c.maxX + pad + 1) - x0;
    const ch = Math.min(h, c.maxY + pad + 1) - y0;
    const out = Buffer.alloc(cw * ch * 4);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const sp = (y0 + y) * w + (x0 + x);
        if (compId[sp] === c.id) {
          const so = sp * 4, do_ = (y * cw + x) * 4;
          out[do_] = data[so]; out[do_ + 1] = data[so + 1]; out[do_ + 2] = data[so + 2]; out[do_ + 3] = data[so + 3];
        }
      }
    }
    return trimTransparent({ width: cw, height: ch, data: out }, 1);
  });
}

// Column-valley vertical split fallback (perfect for 4 diagonal trees/bulls whose shadows barely touch!)
function splitByDiagonalValleys(img, numStages = 4) {
  const trim = trimTransparent(img, 0);
  const { width: w, height: h, data } = trim;
  const colMass = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    let m = 0;
    for (let y = 0; y < h; y++) if (data[(y * w + x) * 4 + 3] > 20) m++;
    colMass[x] = m;
  }
  const cuts = [0];
  for (let i = 1; i < numStages; i++) {
    const target = Math.floor((w * i) / numStages);
    const win = Math.max(10, Math.floor(w * 0.08));
    let bestX = target, bestVal = Infinity;
    for (let x = Math.max(10, target - win); x <= Math.min(w - 10, target + win); x++) {
      if (colMass[x] < bestVal) { bestVal = colMass[x]; bestX = x; }
    }
    cuts.push(bestX);
  }
  cuts.push(w);
  return Array.from({ length: numStages }, (_, k) =>
    trimTransparent(cropImg(trim, cuts[k], 0, cuts[k + 1] - cuts[k], h), 1)
  );
}

// Strict cream-only Shop Card Icon Extractor (ignores blue tooltip boxes above or below!)
function extractShopIconFromCard(img, outPath) {
  const { width: w, height: h, data } = img;
  const startX = Math.floor(w * 0.50);

  // Locate STRICT warm cream card region (NOT light blue tooltip!)
  const isStrictCream = (r, g, b) => r >= 232 && g >= 216 && b >= 175 && r - b >= 14 && r - b <= 58 && g - b >= 10;

  let cardX0 = -1, cardX1 = -1;
  for (let x = startX; x < w; x++) {
    let c = 0;
    for (let y = 0; y < h; y += 2) {
      const o = (y * w + x) * 4;
      if (isStrictCream(data[o], data[o + 1], data[o + 2])) c++;
    }
    if (c >= 45) {
      if (cardX0 === -1) cardX0 = x;
      cardX1 = x;
    }
  }
  if (cardX0 === -1 || cardX1 - cardX0 < 60) return false;

  // Locate vertical span of STRICT cream interior rows
  let cardY0 = -1, cardY1 = -1;
  for (let y = 0; y < h; y++) {
    let c = 0, tot = 0;
    for (let x = cardX0 + 8; x < cardX1 - 8; x += 2) {
      tot++;
      const o = (y * w + x) * 4;
      if (isStrictCream(data[o], data[o + 1], data[o + 2])) c++;
    }
    if (tot > 0 && c / tot > 0.45) {
      if (cardY0 === -1) cardY0 = y;
      cardY1 = y;
    }
  }
  if (cardY0 === -1 || cardY1 - cardY0 < 90) return false;

  const ch = cardY1 - cardY0;
  // Find vertical blank cream row strictly BELOW the icon and ABOVE stats text ("Урожай:", "Рост:", "Опыт:")
  const ix0 = cardX0 + 10;
  const ix1 = cardX1 - 10;
  const iy0 = cardY0 + 18;
  let iy1 = cardY0 + Math.floor(ch * 0.56);
  // Scan bottom-up from ~64% down to ~38% looking for a solid cream gap >= 3px tall right below the illustration
  let creamRun = 0;
  for (let y = cardY0 + Math.floor(ch * 0.62); y >= cardY0 + Math.floor(ch * 0.36); y--) {
    let nonCream = 0;
    for (let x = ix0 + 8; x < ix1 - 8; x += 2) {
      const o = (y * w + x) * 4;
      if (!isCreamBg(data[o], data[o + 1], data[o + 2])) nonCream++;
    }
    if (nonCream <= 2) {
      creamRun++;
      if (creamRun >= 3) { iy1 = y + 2; break; }
    } else {
      creamRun = 0;
    }
  }

  const sub = cropImg(img, ix0, iy0, ix1 - ix0, Math.max(40, iy1 - iy0));
  // Clear outer top corner bell/pin fragments
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < 16; x++) {
      const o1 = (y * sub.width + x) * 4;
      const o2 = (y * sub.width + (sub.width - 1 - x)) * 4;
      if (!isCreamBg(sub.data[o1], sub.data[o1 + 1], sub.data[o1 + 2])) sub.data[o1 + 3] = 0;
      if (!isCreamBg(sub.data[o2], sub.data[o2 + 1], sub.data[o2 + 2])) sub.data[o2 + 3] = 0;
    }
  }
  const cleaned = floodFillRemoveBg(sub, isCreamBg, false);
  const trimmed = trimTransparent(cleaned, 2);
  if (trimmed.width < 18 || trimmed.height < 18) return false;
  savePng(trimmed, outPath);
  return true;
}

// =========================================================================
// VERIFIED EXACT MAPPINGS
// =========================================================================

const CROPS = [
  ['clover', '019'], ['tomato', '040'], ['pumpkin', '049'], ['tulip', '050'],
  ['potato', '018'], ['cranberry', '021'], ['flax', '024'], ['rose', '045'],
  ['pineapple', '001'], ['grape', '010'], ['corn', '022'], ['cabbage', '017'],
  ['sunflower', '039'], ['wheat', '041'], ['carrot', '028'], ['strawberry', '020'],
  ['cotton', '053'], ['watermelon', '003'], ['flowers', '004'],
];

const ANIMALS = [
  ['chicken', '005'], ['turkey', '068'], ['peacock', '013'], ['goat', '070'],
  ['sheep', '010'], ['goose', '065'], ['rabbit', '079'], ['pig', '052'],
  ['duck', '022'], ['cow', '074'], ['bull', '063'], ['alpaca', '057'],
  ['horse', '009'],
];

const TREES = [
  ['cherry', '007'], ['apple', '045'], ['pear', '010'], ['peach', '033'],
  ['apricot', '001'], ['orange', '005'], ['walnut', '009'], ['plum', '035'],
  ['lemon', '022'],
];

const BUILDINGS = [
  ['ambar', 'buildings/ambar/001.jpg'],
  ['magazin', 'buildings/magazin/001.jpg'],
  ['lachuga', 'buildings/lachuga/001.jpg'],
  ['pochta', 'buildings/pochta/001.jpg'],
  ['rynok', 'buildings/rynok/001.jpg'],
  ['fishpond', 'buildings/fishpond/001.jpg'],
  ['taverna', 'buildings/taverna/001.jpg'],
  ['sheriff', 'buildings/sheriff/001.jpg'],
  ['zooshop', 'buildings/zooshop/001.jpg'],
  ['tir', 'buildings/tir/001.jpg'],
  ['pekarnya', 'buildings/pekarnya/001.jpg'],
  ['sheepfarm', 'buildings/sheepfarm/001.jpg'],
  ['saray', 'buildings/saray/001.jpg'],
  ['kuznitsa', 'buildings/kuznitsa/001.jpg'],
  ['plotnik', 'buildings/plotnik/001.jpg'],
  ['povozka', 'buildings/povozka/001.jpg'],
  ['greenhouse', 'buildings/greenhouse/001.jpg'],
  ['beekeeper', 'buildings/beekeeper/001.jpg'],
  ['academy', 'buildings/academy/001.jpg'],
  ['atelier', 'buildings/atelier/001.jpg'],
  ['zemlya', 'buildings/zemlya/001.jpg'],
];

const summary = { crops: 0, animals: 0, trees: 0, buildings: 0, icons: 0, fallbacks: [] };

// 1. CROPS (use tight grass bounds + adaptive grass matcher — green crops keep 100% solid interiors!)
for (const [id, num] of CROPS) {
  const img = loadJpg(`crops/${num}.jpg`);
  const b = detectLeftGrassBounds(img, 0.625);
  const left = cropImg(img, b.x0, b.y0, b.w, b.h);
  const cleanLeft = floodFillRemoveBg(left, makeGrassMatcher(left, false), true);
  let stages = segmentComponents(cleanLeft, 4, 80);
  if (stages.length < 4) {
    stages = splitByDiagonalValleys(cleanLeft, 4);
    summary.fallbacks.push(`crop ${id} (${num}) -> valley split`);
  }
  stages.forEach((st, i) => savePng(st, path.join(OUT_VK, `crop_${id}_s${i + 1}.png`)));
  if (extractShopIconFromCard(img, path.join(OUT_ICONS, `crop_${id}.png`))) summary.icons++;
  summary.crops++;
}

// 2. ANIMALS (erase yellow arrows FIRST, then segment cleanly!)
for (const [id, num] of ANIMALS) {
  const img = loadJpg(`animals/${num}.jpg`);
  const b = detectLeftGrassBounds(img, 0.625);
  const left = cropImg(img, b.x0, b.y0, b.w, b.h);
  const cleanLeft = floodFillRemoveBg(left, makeGrassMatcher(left, false), true);
  eraseYellowArrows(cleanLeft);
  let stages = segmentComponents(cleanLeft, 4, 65);
  if (stages.length < 4) {
    stages = splitByDiagonalValleys(cleanLeft, 4);
    summary.fallbacks.push(`animal ${id} (${num}) -> valley split`);
  }
  stages.forEach((st, i) => savePng(st, path.join(OUT_VK, `ani_${id}_s${i + 1}.png`)));
  if (extractShopIconFromCard(img, path.join(OUT_ICONS, `ani_${id}.png`))) summary.icons++;
  summary.animals++;
}

// 3. TREES (allow shadow oval removal so trunks stand cleanly without huge dark ovals, keep 100% solid canopy!)
for (const [id, num] of TREES) {
  const img = loadJpg(`trees/${num}.jpg`);
  const b = detectLeftGrassBounds(img, 0.625);
  const left = cropImg(img, b.x0, b.y0, b.w, b.h);
  const cleanLeft = floodFillRemoveBg(left, makeGrassMatcher(left, true), true);
  eraseYellowArrows(cleanLeft);
  // Trees are arranged strictly left-to-right; valley split keeps each tree whole with zero severed canopy!
  const stages = splitByDiagonalValleys(cleanLeft, 4);
  stages.forEach((st, i) => savePng(st, path.join(OUT_VK, `tree_${id}_s${i + 1}.png`)));
  if (extractShopIconFromCard(img, path.join(OUT_ICONS, `tree_${id}.png`))) summary.icons++;
  summary.trees++;
}

// 4. BUILDINGS (for atelier mask out right-side floating "Ателье (Открыть)" white box!)
for (const [id, rel] of BUILDINGS) {
  const img = loadJpg(rel);
  let left;
  if (id === 'atelier') {
    left = cropImg(img, 4, 4, img.width - 8, img.height - 8);
    // Clear the floating white/grey "Ателье (Открыть)" tooltip box strictly on the right edge
    const gx0 = Math.floor(left.width * 0.60);
    const gy0 = Math.floor(left.height * 0.34);
    const gy1 = Math.floor(left.height * 0.56);
    for (let y = gy0; y <= gy1; y++) {
      for (let x = gx0; x < left.width; x++) {
        left.data[(y * left.width + x) * 4 + 3] = 0;
      }
    }
  } else {
    const b = detectLeftGrassBounds(img, 0.64);
    left = cropImg(img, b.x0, b.y0, b.w, b.h);
  }
  const cleanLeft = floodFillRemoveBg(left, makeGrassMatcher(left, false), true);
  // Clear alpha on masked rectangle explicitly for atelier
  if (id === 'atelier') {
    const gx0 = Math.floor(cleanLeft.width * 0.60);
    const gy0 = Math.floor(cleanLeft.height * 0.34);
    const gy1 = Math.floor(cleanLeft.height * 0.56);
    for (let y = gy0; y <= gy1; y++) {
      for (let x = gx0; x < cleanLeft.width; x++) {
        cleanLeft.data[(y * cleanLeft.width + x) * 4 + 3] = 0;
      }
    }
  }
  const comps = segmentComponents(cleanLeft, 1, 200);
  savePng(comps.length > 0 ? comps[0] : trimTransparent(cleanLeft, 2), path.join(OUT_VK, `bldg_${id}.png`));
  if (extractShopIconFromCard(img, path.join(OUT_ICONS, `bldg_${id}.png`))) summary.icons++;
  summary.buildings++;
}

// 5. Real wooden Scaffolding
{
  const img = loadJpg('buildings/beekeeper/002.jpg');
  const cleaned = floodFillRemoveBg(img, makeGrassMatcher(img, false), true);
  savePng(trimTransparent(cleaned, 2), path.join(OUT_VK, 'bldg_scaffolding.png'));
}

// 6. Real isolated Mole predator
{
  const img = loadJpg('ui_help/014.jpg');
  const sub = cropImg(img, 120, Math.floor(img.height * 0.52), 160, Math.floor(img.height * 0.22));
  const cleaned = floodFillRemoveBg(sub, makeGrassMatcher(sub, false), true);
  savePng(trimTransparent(cleaned, 2), path.join(OUT_VK, 'pred_mole.png'));
}

// 7. Seamless 128x128 Meadow Grass Tile
{
  const src = loadJpg('buildings/beekeeper/002.jpg');
  const size = 128;
  const patch = cropImg(src, 10, src.height - size - 10, size, size);
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sx2 = (x + size / 2) % size;
      const sy2 = (y + size / 2) % size;
      const w1 = Math.sin((x / size) * Math.PI) * Math.sin((y / size) * Math.PI);
      const w2 = 1 - w1;
      const o1 = (y * size + x) * 4, o2 = (sy2 * size + sx2) * 4;
      out[o1] = Math.round(patch.data[o1] * w1 + patch.data[o2] * w2);
      out[o1 + 1] = Math.round(patch.data[o1 + 1] * w1 + patch.data[o2 + 1] * w2);
      out[o1 + 2] = Math.round(patch.data[o1 + 2] * w1 + patch.data[o2 + 2] * w2);
      out[o1 + 3] = 255;
    }
  }
  savePng({ width: size, height: size, data: out }, path.join(OUT_VK, 'grass_tile.png'));
}

// 8. Clean Cowgirl avatar (strictly below the tiny floating blue hat icon!)
{
  const img = loadJpg('ui_help/008.jpg');
  const sub = cropImg(img, img.width * 0.21, img.height * 0.43, img.width * 0.14, img.height * 0.28);
  const cleaned = floodFillRemoveBg(sub, makeGrassMatcher(sub, false), true);
  savePng(trimTransparent(cleaned, 2), path.join(OUT_VK, 'avatar_cowgirl_vk.png'));
}

// 9. HD Official Splash Wallpaper
fs.copyFileSync(path.join(ARCHIVE, 'wallpapers/001.jpg'), path.join(OUT_UI, 'splash_hd.jpg'));

console.log('EXTRACTION v2 SUMMARY:', JSON.stringify(summary, null, 2));
