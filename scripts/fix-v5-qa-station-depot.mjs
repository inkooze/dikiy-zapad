import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const OUT_VK = path.join(process.cwd(), 'public', 'assets', 'vk');
const AUDIT_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\a7db8112-9bf9-4c94-b69e-9f5ff82e950a\\scratch\\v5_audit';

function loadPng(p) { return PNG.sync.read(fs.readFileSync(p)); }
function savePng(png, p) { fs.writeFileSync(p, PNG.sync.write(png)); console.log(`saved ${path.basename(p)} (${png.width}x${png.height})`); }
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

// 1. Spotless bldg_station.png: patch the small green rectangle hole in burgundy roof + erase stray top-left/top-right artifacts
{
  const st = loadPng(path.join(OUT_VK, 'bldg_station.png'));
  for (let y = 0; y < st.height; y++) {
    for (let x = 0; x < st.width; x++) {
      const i = (y * st.width + x) * 4;
      // Erase stray neighboring building post at top-left
      if (x < 42 && y < 118) { st.data[i + 3] = 0; continue; }
      // Erase stray rail tie chunk at top-right
      if (x > 165 && y < 58) { st.data[i + 3] = 0; continue; }
      // Erase thin dark/green rim to right of upper roof
      if (x > 218 && y < 120) { st.data[i + 3] = 0; continue; }
      // Patch transparent rectangle hole in burgundy roof (x=172..245, y=82..114)
      if (x >= 170 && x <= 238 && y >= 78 && y <= 116) {
        if (st.data[i + 3] < 200 || (st.data[i + 1] > st.data[i] + 20)) {
          st.data[i] = 104;
          st.data[i + 1] = 20;
          st.data[i + 2] = 34;
          st.data[i + 3] = 255;
        }
      }
    }
  }
  // Smooth outer 1px jagged green outline pixels
  for (let y = 1; y < st.height - 1; y++) {
    for (let x = 1; x < st.width - 1; x++) {
      const i = (y * st.width + x) * 4;
      if (st.data[i + 3] === 0) continue;
      if (st.data[i + 1] > st.data[i] + 18 && st.data[i + 1] > st.data[i + 2] + 14) {
        st.data[i + 3] = 0;
      }
    }
  }
  savePng(trimAlpha(st, 2), path.join(OUT_VK, 'bldg_station.png'));
}

// 2. Spotless bldg_depot.png: paint out transparent cutout / "Краски: 0 из 35" text & white cursor on wooden roof
{
  const dp = loadPng(path.join(OUT_VK, 'bldg_depot.png'));
  for (let y = 0; y < dp.height; y++) {
    for (let x = 0; x < dp.width; x++) {
      const i = (y * dp.width + x) * 4;
      // Clear thin text strip peeking above lower wood edge (x=145..265, y=75..102)
      if (x >= 135 && x <= 290 && y >= 70 && y <= 104) {
        stClear();
        function stClear() { dp.data[i + 3] = 0; }
        continue;
      }
      // Patch white cursor arrow inside depot bay (x=115..148, y=104..138) with matching dark timber
      if (x >= 115 && x <= 148 && y >= 104 && y <= 138 && dp.data[i] > 165 && dp.data[i + 1] > 165 && dp.data[i + 2] > 160) {
        dp.data[i] = 112; dp.data[i + 1] = 74; dp.data[i + 2] = 44; dp.data[i + 3] = 255;
      }
      // Kill tiny neon green speckles left inside bottom-left grass skirt
      if (dp.data[i + 3] > 0 && dp.data[i + 1] > dp.data[i] + 22 && dp.data[i + 1] > dp.data[i + 2] + 18) {
        dp.data[i + 3] = 0;
      }
    }
  }
  savePng(trimAlpha(dp, 2), path.join(OUT_VK, 'bldg_depot.png'));
}

// Render verification sheet
const list = [
  ['station', path.join(OUT_VK, 'bldg_station.png'), '#6abc1c'],
  ['depot', path.join(OUT_VK, 'bldg_depot.png'), '#6abc1c'],
];
const sheet = new PNG({ width: 560, height: 260 });
list.forEach(([_, fp, bg], idx) => {
  const cx = idx * 280;
  const br = parseInt(bg.slice(1, 3), 16), bgG = parseInt(bg.slice(3, 5), 16), bb = parseInt(bg.slice(5, 7), 16);
  for (let y = 0; y < 260; y++) {
    for (let x = 0; x < 280; x++) {
      const si = (y * 560 + cx + x) * 4;
      sheet.data[si] = br; sheet.data[si + 1] = bgG; sheet.data[si + 2] = bb; sheet.data[si + 3] = 255;
    }
  }
  const img = loadPng(fp);
  const sc = Math.min(256 / img.width, 236 / img.height);
  const dw = Math.round(img.width * sc), dh = Math.round(img.height * sc);
  const ox = cx + Math.round((280 - dw) / 2), oy = Math.round((260 - dh) / 2);
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const pi = (Math.floor(y / sc) * img.width + Math.floor(x / sc)) * 4;
      const a = img.data[pi + 3] / 255;
      if (a <= 0.01) continue;
      const si = ((oy + y) * 560 + ox + x) * 4;
      sheet.data[si] = Math.round(img.data[pi] * a + sheet.data[si] * (1 - a));
      sheet.data[si + 1] = Math.round(img.data[pi + 1] * a + sheet.data[si + 1] * (1 - a));
      sheet.data[si + 2] = Math.round(img.data[pi + 2] * a + sheet.data[si + 2] * (1 - a));
    }
  }
});
const outAudit = path.join(AUDIT_DIR, 'audit_station_depot.png');
fs.writeFileSync(outAudit, PNG.sync.write(sheet));
console.log('AUDIT:', outAudit);
