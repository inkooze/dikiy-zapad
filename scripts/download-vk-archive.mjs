import fs from 'node:fs';
import path from 'node:path';

const JSON_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\0d6acb0a-6cc3-4cab-baa0-a81ddab1860f\\browser_sandbox\\outputs';
const OUT_ROOT = path.resolve('art-vk-archive');

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(JSON_DIR, name), 'utf8')).value;
}

function cleanUrl(u) {
  if (!u || typeof u !== 'string') return null;
  const s = u.replace(/\\u0026/g, '&').trim();
  return s.startsWith('http') ? s : null;
}

function pidFromUrl(u) {
  if (!u) return '';
  const m = String(u).match(/photo-\d+_(\d+)/);
  return m ? m[1] : String(u);
}

// Convert VK item object to { pid, url, caption }
function norm(item) {
  if (!item) return null;
  const rawUrl = item.imgUrl || item.img || item.bestSrc || item.thumb;
  const url = cleanUrl(rawUrl);
  if (!url) return null;
  const pid = item.pid ? String(item.pid) : pidFromUrl(item.url || '') || String(item.idx ?? item.n ?? item.i ?? url.slice(-16));
  const caption = (item.cap || item.text || '').replace(/\s+/g, ' ').trim();
  return { pid, url, caption };
}

function mergeDedup(lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    for (const raw of list || []) {
      const it = norm(raw);
      if (!it) continue;
      if (seen.has(it.pid)) continue;
      seen.add(it.pid);
      out.push(it);
    }
  }
  return out;
}

// Build download manifest
const manifest = [];
const meta = {};

function addCategory(cat, items, maxCount = 999) {
  const slice = items.slice(0, maxCount);
  meta[cat] = [];
  slice.forEach((it, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    const file = path.join(OUT_ROOT, cat, `${num}.jpg`);
    manifest.push({ cat, num, pid: it.pid, url: it.url, file, caption: it.caption });
    meta[cat].push({ num, pid: it.pid, file: `${cat}/${num}.jpg`, url: it.url, caption: it.caption });
  });
}

// 1. CROPS (all 134 ordered #1..#134)
const s36 = readJson('step_36.json');
const s38 = readJson('step_38.json');
const s130 = readJson('step_130.json');
const s132 = readJson('step_132.json');
const s134 = readJson('step_134.json');
addCategory('crops', mergeDedup([s36.items, s38.items, s130.items, s132.items, s134.items]));

// 2. ANIMALS (all 80 ordered)
const s51 = readJson('step_51.json');
const s55 = readJson('step_55.json');
const s136 = readJson('step_136.json');
addCategory('animals', mergeDedup([s51.viewerItems, s55.viewerItems, s136.items, s55.grid]));

// 3. TREES (all 87 ordered)
const s59 = readJson('step_59.json');
const s138 = readJson('step_138.json');
const s140 = readJson('step_140.json');
addCategory('trees', mergeDedup([s59.viewerItems, s138.items, s140.items, s59.grid]));

// 4. BUILDINGS (first 8 viewer + fallback grid photos per album)
const s28 = readJson('step_28.json');
const s63 = readJson('step_63.json');
const s65 = readJson('step_65.json');
const s67 = readJson('step_67.json');
const s69 = readJson('step_69.json');
const s71 = readJson('step_71.json');
const s75 = readJson('step_75.json');
const s77 = readJson('step_77.json');
const s79 = readJson('step_79.json');
const s81 = readJson('step_81.json');
const s83 = readJson('step_83.json');
const s85 = readJson('step_85.json');
const s98 = readJson('step_98.json');
const s100 = readJson('step_100.json');
const s102 = readJson('step_102.json');
const s106 = readJson('step_106.json');
const s108 = readJson('step_108.json');
const s142 = readJson('step_142.json');
const s144 = readJson('step_144.json');
const s146 = readJson('step_146.json');
const s153 = readJson('step_153.json');
const s155 = readJson('step_155.json');
const s157 = readJson('step_157.json');
const s159 = readJson('step_159.json');
const s161 = readJson('step_161.json');
const s163 = readJson('step_163.json');
const s165 = readJson('step_165.json');

const buildingAlbums = {
  magazin: (s28.results || []).map((x) => ({ pid: x.i ?? x.url, imgUrl: x.bestSrc, text: x.text })),
  ambar: mergeDedup([s142.viewer, s142.grid]),
  rynok: mergeDedup([s144.viewer, s144.grid]),
  pochta: mergeDedup([s146.pochta.viewer, s146.pochta.grid]),
  taverna: mergeDedup([s146.taverna.viewer, s146.taverna.grid]),
  pekarnya: mergeDedup([s153.pekarnya.viewer, s153.pekarnya.grid]),
  lachuga: mergeDedup([s153.lachuga.viewer, s153.lachuga.grid]),
  fishpond: mergeDedup([s155.fishpond.viewer, s155.fishpond.grid]),
  sheepfarm: mergeDedup([s155.sheepfarm.viewer, s155.sheepfarm.grid]),
  saray: mergeDedup([s65.saray.viewerItems, s65.saray.grid]),
  tir: mergeDedup([s65.tir.viewerItems, s65.tir.grid]),
  kuznitsa: mergeDedup([s67.kuznitsa.viewerItems, s67.kuznitsa.grid]),
  zemlya: mergeDedup([s67.zemlya.viewerItems, s67.zemlya.grid]),
  plotnik: mergeDedup([s69.plotnik.viewerItems, s69.plotnik.grid]),
  povozka: mergeDedup([s69.povozka.viewerItems, s69.povozka.grid]),
  sheriff: mergeDedup([s71.viewerItems, s71.grid]),
  fisher: mergeDedup([s75.viewerItems, s75.grid]),
  beekeeper: mergeDedup([s77.viewerItems, s77.grid]),
  zooshop: mergeDedup([s79.viewerItems, s79.grid]),
  collector: mergeDedup([s81.viewerItems, s81.grid]),
  railway: mergeDedup([s83.viewerItems, s83.grid]),
  santa: mergeDedup([s85.viewerItems, s85.grid]),
  atelier: mergeDedup([s98.viewer, s98.grid]),
  academy: mergeDedup([s100.viewer, s100.grid]),
  wedding: mergeDedup([s102.viewer, s102.grid]),
  ranch: mergeDedup([s63.viewerItems, s63.grid]),
  cowshed: mergeDedup([s108.viewer, s108.grid]),
  greenhouse: mergeDedup([s159.greenhouse.viewer, s159.greenhouse.grid]),
  usadba: mergeDedup([s161.usadba.viewer, s161.usadba.grid]),
};

for (const [k, items] of Object.entries(buildingAlbums)) {
  addCategory(`buildings/${k}`, items, 8);
}

// 5. TRAPS / PREDATORS, BUTTERFLIES, ICE, UI_HELP, WALLPAPERS, COLLECTIONS_UI, POKER
addCategory('traps', mergeDedup([s157.viewer, s157.grid]), 24);
addCategory('butterflies', mergeDedup([s159.butterflies.viewer, s159.butterflies.grid]), 14);
addCategory('ice', mergeDedup([s163.ice.viewer, s163.ice.grid]), 12);
const s32 = readJson('step_32.json');
addCategory('ui_help', mergeDedup([s32.items]), 30);
addCategory('wallpapers', mergeDedup([s165.wallpaper.viewer, s165.wallpaper.grid]), 8);
addCategory('collections_ui', mergeDedup([s106.viewer, s67.zemlya.viewerItems]), 16);
addCategory('poker', mergeDedup([s161.poker.viewer, s161.poker.grid]), 10);

fs.mkdirSync(OUT_ROOT, { recursive: true });
fs.writeFileSync(path.join(OUT_ROOT, 'manifest.json'), JSON.stringify(meta, null, 2), 'utf8');

console.log(`Prepared ${manifest.length} downloads across ${Object.keys(meta).length} categories.`);

// Concurrent download with 1 retry
const CONCURRENCY = 12;
let ok = 0;
let skipped = 0;
let failed = 0;
const failures = [];

async function downloadOne(item) {
  fs.mkdirSync(path.dirname(item.file), { recursive: true });
  if (fs.existsSync(item.file) && fs.statSync(item.file).size > 500) {
    skipped++;
    return;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 15000);
      const resp = await fetch(item.url, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://vk.ru/' },
      });
      clearTimeout(t);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length < 300) throw new Error(`Tiny buffer ${buf.length}`);
      fs.writeFileSync(item.file, buf);
      ok++;
      return;
    } catch (err) {
      if (attempt === 1) {
        failed++;
        failures.push({ file: item.file, url: item.url, err: String(err) });
      }
    }
  }
}

let cursor = 0;
async function worker() {
  while (cursor < manifest.length) {
    const idx = cursor++;
    await downloadOne(manifest[idx]);
    if ((ok + skipped + failed) % 100 === 0) {
      console.log(`Progress: ${ok + skipped + failed}/${manifest.length} (ok=${ok}, skip=${skipped}, fail=${failed})`);
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
console.log(`DONE! ok=${ok}, skipped=${skipped}, failed=${failed}`);
if (failures.length > 0) {
  fs.writeFileSync(path.join(OUT_ROOT, 'failures.json'), JSON.stringify(failures, null, 2), 'utf8');
  console.log(`First 5 failures:`, failures.slice(0, 5));
}
