import React, { useEffect, useImperativeHandle, useRef } from 'react';
import {
  ANIMAL_BY_ID,
  BUILDING_BY_ID,
  BUILDING_SKINS,
  CROP_BY_ID,
  DECORATION_BY_ID,
  EXPANSIONS,
  OBSTACLE_INFO,
  PREDATOR_BY_ID,
  TREE_BY_ID,
  formatDuration,
} from '../game/catalog';
import { BANDIT_BOSS_AVATAR, BANDIT_SCOUT_AVATAR, createDefaultAvatar } from '../game/avatarCatalog';
import { drawAvatar } from './avatarRenderer';
import {
  getBuildingIncomeReady,
  getPlotStatus,
  getPredatorCovering,
  getPredatorExtraEnergy,
} from '../game/engine';
import type {
  ActionQueueItem,
  FloatingText,
  LootDrop,
  PlacementMode,
  RanchState,
  Season,
  ToolMode,
  WorldEntity,
} from '../game/types';
import {
  TILE_H,
  TILE_W,
  drawFence,
  drawLootOrb,
  drawPlowedPlot,
  drawTrainLocomotive,
} from './proceduralArt';
import { getLoadedSprite } from './spriteLoader';
import { ANIMAL_HEIGHTS, BUILDING_DRAW_SPECS, PREDATOR_HEIGHTS, TREE_HEIGHTS } from './spriteMeta';

export interface IsoCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  centerCamera: () => void;
  captureScreenshot: () => string | null;
  triggerTrainPass: () => void;
}

interface IsoCanvasProps {
  ranch: RanchState;
  viewEntities: WorldEntity[];
  viewMapSize: number;
  viewSeason: Season;
  isVisiting: boolean;
  toolMode: ToolMode;
  placement: PlacementMode | null;
  actionQueue: ActionQueueItem[];
  activeProgress: { entityId: string; progress: number; label: string } | null;
  lootDrops: LootDrop[];
  floatingTexts: FloatingText[];
  onEntityClick: (entity: WorldEntity, sx: number, sy: number) => void;
  onEntityHold?: (entity: WorldEntity, sx: number, sy: number) => void;
  onTileClick: (tx: number, ty: number) => void;
  onCollectLoot: (dropId: string) => void;
  onCancelPlacement: () => void;
  onOpenExpand?: () => void;
}

interface Particle {
  wx: number;
  wy: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
}

const SPEECH_LINES = [
  'Хорошая погода для урожая!',
  'Эх, пирога бы с яблоками!',
  'Пора проверить почту.',
  'Волки снова близко...',
  'Настоящий Дикий Запад!',
  'Собери урожай с грядок!',
];

function drawDownArrow(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-6, -16);
  ctx.lineTo(6, -16);
  ctx.lineTo(6, -5);
  ctx.lineTo(12, -5);
  ctx.lineTo(0, 7);
  ctx.lineTo(-12, -5);
  ctx.lineTo(-6, -5);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -16, 0, 7);
  g.addColorStop(0, '#fff27a');
  g.addColorStop(0.55, '#ffc922');
  g.addColorStop(1, '#d98a00');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#633800';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export const IsoCanvas = React.forwardRef<IsoCanvasHandle, IsoCanvasProps>(
  (
    {
      ranch,
      viewEntities,
      viewMapSize,
      viewSeason,
      isVisiting,
      toolMode,
      placement,
      actionQueue,
      activeProgress,
      lootDrops,
      floatingTexts,
      onEntityClick,
      onEntityHold,
      onTileClick,
      onCollectLoot,
      onCancelPlacement,
      onOpenExpand,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const grassPatternRef = useRef<CanvasPattern | null>(null);
    const camRef = useRef({ x: 0, y: 260, zoom: 1.0 });
    const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
    const holdRef = useRef<{ timer: number | null; entity: WorldEntity | null; startMs: number; sx: number; sy: number; triggered: boolean }>({
      timer: null, entity: null, startMs: 0, sx: 0, sy: 0, triggered: false,
    });
    const hoverRef = useRef<{ tx: number; ty: number; entity: WorldEntity | null; mx: number; my: number }>({
      tx: -1, ty: -1, entity: null, mx: 0, my: 0,
    });
    const avatarRef = useRef({
      x: 6.5, y: 8.2, tx: 6.5, ty: 8.2, swing: 0,
      bubbleText: 'Хорошая погода для урожая!',
      bubbleUntil: Date.now() + 7000,
      nextBubbleAt: Date.now() + 18000,
    });
    const trainAnimRef = useRef({ active: false, progress: -2 });
    const particlesRef = useRef<Particle[]>([]);
    const snowRef = useRef<SnowFlake[]>(
      Array.from({ length: 70 }, () => ({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        r: 1.8 + Math.random() * 3,
        vy: 34 + Math.random() * 48,
        vx: -14 + Math.random() * 28,
      }))
    );

    const propsRef = useRef({
      ranch, viewEntities, viewMapSize, viewSeason, isVisiting,
      toolMode, placement, actionQueue, activeProgress, lootDrops, floatingTexts,
      onEntityClick, onEntityHold, onTileClick, onCollectLoot, onOpenExpand,
    });
    propsRef.current = {
      ranch, viewEntities, viewMapSize, viewSeason, isVisiting,
      toolMode, placement, actionQueue, activeProgress, lootDrops, floatingTexts,
      onEntityClick, onEntityHold, onTileClick, onCollectLoot, onOpenExpand,
    };

    const hoverCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
    const getHoveredOutlineCanvas = (img: HTMLImageElement, color: string, keyPrefix: string): HTMLCanvasElement | null => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w <= 0 || h <= 0) return null;
      const pad = 4;
      const cacheKey = `${keyPrefix}|${color}|${w}x${h}`;
      if (hoverCacheRef.current?.key === cacheKey) return hoverCacheRef.current.canvas;

      const c = document.createElement('canvas');
      c.width = w + pad * 2;
      c.height = h + pad * 2;
      const g = c.getContext('2d');
      if (!g) return null;

      // Build solid tinted silhouette once when hover target changes (0ms blur cost per frame!)
      const sil = document.createElement('canvas');
      sil.width = w;
      sil.height = h;
      const sg = sil.getContext('2d');
      if (!sg) return null;
      sg.drawImage(img, 0, 0);
      sg.globalCompositeOperation = 'source-in';
      sg.fillStyle = color;
      sg.fillRect(0, 0, w, h);

      const offsets: [number, number][] = [
        [-2.5, 0], [2.5, 0], [0, -2.5], [0, 2.5],
        [-2, -2], [2, -2], [-2, 2], [2, 2],
      ];
      for (const [ox, oy] of offsets) {
        g.drawImage(sil, pad + ox, pad + oy);
      }
      g.drawImage(img, pad, pad);

      hoverCacheRef.current = { key: cacheKey, canvas: c };
      return c;
    };

    const isoToWorld = (ix: number, iy: number) => ({
      x: (ix - iy) * (TILE_W / 2),
      y: (ix + iy) * (TILE_H / 2),
    });

    const screenToIso = (sx: number, sy: number, cw: number, ch: number) => {
      const cam = camRef.current;
      const wx = (sx - cw / 2) / cam.zoom + cam.x;
      const wy = (sy - ch / 2) / cam.zoom + cam.y;
      const wyAdj = wy + TILE_H / 2;
      const ix = (wx / (TILE_W / 2) + wyAdj / (TILE_H / 2)) / 2;
      const iy = (wyAdj / (TILE_H / 2) - wx / (TILE_W / 2)) / 2;
      return { ix, iy, wx, wy };
    };

    const centerCamera = () => {
      const mid = isoToWorld(propsRef.current.viewMapSize * 0.43, propsRef.current.viewMapSize * 0.40);
      camRef.current = { x: mid.x, y: mid.y, zoom: 1.0 };
    };

    useEffect(() => {
      centerCamera();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useImperativeHandle(ref, () => ({
      zoomIn: () => { camRef.current.zoom = Math.min(1.85, camRef.current.zoom * 1.16); },
      zoomOut: () => { camRef.current.zoom = Math.max(0.55, camRef.current.zoom / 1.16); },
      centerCamera,
      captureScreenshot: () => canvasRef.current?.toDataURL('image/png') ?? null,
      triggerTrainPass: () => { trainAnimRef.current = { active: true, progress: -2 }; },
    }));

    useEffect(() => {
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancelPlacement(); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [onCancelPlacement]);

    const pickEntityAt = (sx: number, sy: number, cw: number, ch: number): WorldEntity | null => {
      const { viewEntities } = propsRef.current;
      const cam = camRef.current;
      const wx = (sx - cw / 2) / cam.zoom + cam.x;
      const wy = (sy - ch / 2) / cam.zoom + cam.y;
      const { ix, iy } = screenToIso(sx, sy, cw, ch);

      const sorted = [...viewEntities]
        .filter((e) => !(e.type === 'decoration' && e.kind === 'path_cobble'))
        .sort((a, b) => (b.x + b.sizeW + b.y + b.sizeH) - (a.x + a.sizeW + a.y + a.sizeH));

      // 1) Exact footprint diamond match FIRST (plots, trees, animals, buildings)
      for (const e of sorted) {
        if (ix >= e.x && ix < e.x + e.sizeW && iy >= e.y && iy < e.y + e.sizeH) {
          return e;
        }
      }
      // 2) Visual sprite bounding box anchored identically to draw()
      for (const e of sorted) {
        if (e.type === 'plot') continue;
        const foot = isoToWorld(e.x + (e.sizeW - 1) / 2, e.y + (e.sizeH - 1) / 2);
        const boxW = e.type === 'building' ? e.sizeW * 38 : e.type === 'tree' ? 42 : 32;
        const boxH = e.type === 'building' ? 136 : e.type === 'tree' ? 102 : e.type === 'decoration' ? 84 : 60;
        if (wx >= foot.x - boxW && wx <= foot.x + boxW && wy >= foot.y - boxH && wy <= foot.y + 18) {
          return e;
        }
      }
      for (const e of viewEntities) {
        if (e.type === 'decoration' && e.kind === 'path_cobble') {
          if (ix >= e.x && ix < e.x + 1 && iy >= e.y && iy < e.y + 1) return e;
        }
      }
      return null;
    };

    const spawnBurst = (wx: number, wy: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 0.6 + Math.random() * 1.4;
        particlesRef.current.push({
          wx, wy, z: 0.35, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          vz: 1.4 + Math.random() * 2.0, life: 0.55 + Math.random() * 0.25,
          maxLife: 0.8, color, size: 3 + Math.random() * 3.2,
        });
      }
    };

    const clearHoldTimer = () => {
      if (holdRef.current.timer !== null) {
        window.clearTimeout(holdRef.current.timer);
        holdRef.current.timer = null;
      }
      holdRef.current.entity = null;
      holdRef.current.startMs = 0;
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button === 2) { onCancelPlacement(); return; }
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      dragRef.current = {
        active: true, startX: sx, startY: sy,
        origX: camRef.current.x, origY: camRef.current.y, moved: false,
      };
      e.currentTarget.setPointerCapture(e.pointerId);

      // Start Hold-Click Radial Quick Menu timer on animals/crops/trees (ui_help/013..014.jpg!)
      clearHoldTimer();
      const ent = !propsRef.current.placement && !propsRef.current.isVisiting ? pickEntityAt(sx, sy, rect.width, rect.height) : null;
      if (ent && (ent.type === 'animal' || ent.type === 'tree' || ent.type === 'plot' || ent.type === 'predator')) {
        holdRef.current = {
          entity: ent, startMs: Date.now(), sx: e.clientX, sy: e.clientY, triggered: false,
          timer: window.setTimeout(() => {
            if (dragRef.current.active && !dragRef.current.moved) {
              holdRef.current.triggered = true;
              propsRef.current.onEntityHold?.(ent, e.clientX, e.clientY);
            }
          }, 700),
        };
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const { ix, iy, wx, wy } = screenToIso(sx, sy, rect.width, rect.height);
      hoverRef.current = { tx: Math.floor(ix), ty: Math.floor(iy), entity: pickEntityAt(sx, sy, rect.width, rect.height), mx: sx, my: sy };

      for (const drop of propsRef.current.lootDrops) {
        if (Date.now() - drop.spawnedAt < 350) continue;
        const dp = isoToWorld(drop.wx, drop.wy);
        if (Math.hypot(dp.x - wx, dp.y - drop.z * 26 - wy) < 34) propsRef.current.onCollectLoot(drop.id);
      }

      if (dragRef.current.active) {
        const dx = sx - dragRef.current.startX;
        const dy = sy - dragRef.current.startY;
        if (Math.hypot(dx, dy) > 6) {
          dragRef.current.moved = true;
          clearHoldTimer();
        }
        if (dragRef.current.moved) {
          camRef.current.x = dragRef.current.origX - dx / camRef.current.zoom;
          camRef.current.y = dragRef.current.origY - dy / camRef.current.zoom;
        }
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!dragRef.current.active) return;
      const moved = dragRef.current.moved;
      const wasHold = holdRef.current.triggered;
      clearHoldTimer();
      dragRef.current.active = false;
      holdRef.current.triggered = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
      if (moved || wasHold) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const { ix, iy, wx, wy } = screenToIso(sx, sy, rect.width, rect.height);

      for (const drop of propsRef.current.lootDrops) {
        const dp = isoToWorld(drop.wx, drop.wy);
        if (Math.hypot(dp.x - wx, dp.y - drop.z * 26 - wy) < 38) {
          propsRef.current.onCollectLoot(drop.id);
          return;
        }
      }

      const tx = Math.floor(ix);
      const ty = Math.floor(iy);
      const { placement, viewMapSize, ranch, isVisiting } = propsRef.current;

      // Clickable Frontier Expansion Signposts outside SE / SW borders on Main Ranch!
      if (!placement && !isVisiting && (ranch.activeLocation ?? 'main') === 'main') {
        const nextExp = EXPANSIONS.find((ex) => ex.tier === ranch.unlockedTier + 1);
        if (nextExp) {
          const sePost = isoToWorld(viewMapSize + 0.9, Math.floor(viewMapSize / 2));
          const swPost = isoToWorld(Math.floor(viewMapSize / 2), viewMapSize + 0.9);
          if (Math.hypot(sePost.x - wx, sePost.y - 16 - wy) < 48 || Math.hypot(swPost.x - wx, swPost.y - 16 - wy) < 48) {
            propsRef.current.onOpenExpand?.();
            return;
          }
        }
      }

      if (placement) {
        if (tx >= 0 && ty >= 0 && tx < viewMapSize && ty < viewMapSize) {
          propsRef.current.onTileClick(tx, ty);
          spawnBurst(tx + 0.5, ty + 0.5, '#ffe066', 9);
        }
        return;
      }

      const ent = pickEntityAt(sx, sy, rect.width, rect.height);
      if (ent) {
        avatarRef.current.tx = Math.max(0.5, Math.min(viewMapSize - 0.5, ent.x + ent.sizeW / 2));
        avatarRef.current.ty = Math.max(0.5, Math.min(viewMapSize - 0.5, ent.y + ent.sizeH + 0.25));
        avatarRef.current.swing = 1.0;
        spawnBurst(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, ent.type === 'predator' ? '#ff4030' : '#ffe066', 6);
        propsRef.current.onEntityClick(ent, e.clientX, e.clientY);
      } else if (tx >= 0 && ty >= 0 && tx < viewMapSize && ty < viewMapSize) {
        avatarRef.current.tx = tx + 0.5;
        avatarRef.current.ty = ty + 0.5;
        propsRef.current.onTileClick(tx, ty);
      }
    };

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        camRef.current.zoom = Math.max(0.55, Math.min(1.85, camRef.current.zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
      };
      canvas.addEventListener('wheel', onWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', onWheel);
    }, []);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let raf = 0;
      let lastTs = performance.now();

      const draw = (ts: number) => {
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        const now = Date.now();

        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cw = Math.max(1, Math.floor(rect.width));
        const ch = Math.max(1, Math.floor(rect.height));
        if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
          canvas.width = Math.floor(cw * dpr);
          canvas.height = Math.floor(ch * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const { ranch: state, viewEntities, viewMapSize, viewSeason, toolMode, placement, actionQueue, activeProgress, lootDrops, floatingTexts, isVisiting } = propsRef.current;
        const animOn = state.animationsEnabled !== false;
        const time = animOn ? ts / 1000 : 0;

        // If an action queue item is active, keep farmer walking straight toward it!
        if (actionQueue.length > 0 && !isVisiting) {
          const head = actionQueue[0];
          avatarRef.current.tx = Math.max(0.5, Math.min(viewMapSize - 0.5, head.tx));
          avatarRef.current.ty = Math.max(0.5, Math.min(viewMapSize - 0.5, head.ty));
        }

        const activeLoc = state.activeLocation ?? 'main';
        const isCellar = !isVisiting && activeLoc === 'cellar';
        const isForest = !isVisiting && activeLoc === 'forest';
        const isButterflies = !isVisiting && activeLoc === 'butterflies';
        const isSuburb = !isVisiting && activeLoc === 'suburb';

        // 1. REAL Seamless Social Quantum Meadow Grass Texture (or dark stone cavern / crisp winter snow)
        if (isCellar) {
          ctx.fillStyle = '#1c1714';
          ctx.fillRect(0, 0, cw, ch);
        } else if (viewSeason === 'winter') {
          ctx.fillStyle = '#e7f2f9';
          ctx.fillRect(0, 0, cw, ch);
        } else {
          if (!grassPatternRef.current) {
            const gTile = getLoadedSprite('vk/grass_tile');
            if (gTile) grassPatternRef.current = ctx.createPattern(gTile, 'repeat');
          }
          ctx.fillStyle = '#539e14';
          ctx.fillRect(0, 0, cw, ch);
        }

        const cam = camRef.current;
        ctx.save();
        ctx.translate(cw / 2, ch / 2);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-cam.x, -cam.y);

        // Paint outer world with tiled grass so panning feels continuous (skip in underground cellar!)
        if (!isCellar && viewSeason === 'summer' && grassPatternRef.current) {
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = grassPatternRef.current;
          ctx.fillRect(cam.x - cw / cam.zoom, cam.y - ch / cam.zoom, (cw * 2) / cam.zoom, (ch * 2) / cam.zoom);
          ctx.restore();
        }

        // Playable ranch diamond with subtle frontier border (no clunky thick white dashed box!)
        const cTop = isoToWorld(0, 0);
        const cRight = isoToWorld(viewMapSize, 0);
        const cBot = isoToWorld(viewMapSize, viewMapSize);
        const cLeft = isoToWorld(0, viewMapSize);

        ctx.beginPath();
        ctx.moveTo(cTop.x, cTop.y - TILE_H / 2);
        ctx.lineTo(cRight.x, cRight.y - TILE_H / 2);
        ctx.lineTo(cBot.x, cBot.y - TILE_H / 2);
        ctx.lineTo(cLeft.x, cLeft.y - TILE_H / 2);
        ctx.closePath();
        if (isCellar) {
          ctx.fillStyle = '#3b332d';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 195, 105, 0.42)';
        } else if (viewSeason === 'winter') {
          ctx.fillStyle = '#f3f9fd';
          ctx.fill();
          ctx.strokeStyle = 'rgba(130, 175, 205, 0.55)';
        } else if (isForest) {
          ctx.fillStyle = '#488227';
          ctx.fill();
          ctx.strokeStyle = 'rgba(180, 225, 145, 0.35)';
        } else if (isButterflies) {
          ctx.fillStyle = '#7ed12c';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 248, 170, 0.55)';
        } else if (isSuburb) {
          ctx.fillStyle = '#6fb83b';
          ctx.fill();
          ctx.strokeStyle = 'rgba(235, 228, 185, 0.5)';
        } else {
          ctx.fillStyle = grassPatternRef.current ?? '#6abc1c';
          ctx.fill();
          ctx.strokeStyle = 'rgba(225, 255, 195, 0.45)';
        }
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cellar stone border & warm torch glows!
        if (isCellar) {
          for (const tp of [isoToWorld(0, 0), isoToWorld(viewMapSize - 1, 0), isoToWorld(0, viewMapSize - 1), isoToWorld(viewMapSize - 1, viewMapSize - 1)]) {
            const g = ctx.createRadialGradient(tp.x, tp.y - 12, 4, tp.x, tp.y - 12, 95);
            g.addColorStop(0, 'rgba(255, 195, 85, 0.55)');
            g.addColorStop(1, 'rgba(255, 140, 35, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(tp.x, tp.y - 12, 95, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Corner wooden frontier survey posts
        for (const pt of [cTop, cRight, cBot, cLeft]) {
          ctx.fillStyle = isCellar ? '#5a5049' : '#6d411c';
          ctx.strokeStyle = '#2a1608';
          ctx.lineWidth = 1.4;
          ctx.fillRect(pt.x - 4, pt.y - TILE_H / 2 - 18, 8, 20);
          ctx.strokeRect(pt.x - 4, pt.y - TILE_H / 2 - 18, 8, 20);
          ctx.fillStyle = isCellar ? '#ff9d2e' : '#ffd449';
          ctx.fillRect(pt.x - 5, pt.y - TILE_H / 2 - 21, 10, 4);
        }

        // Clickable Frontier Expansion Signposts outside Main Ranch borders!
        if (!isVisiting && activeLoc === 'main') {
          const nextExp = EXPANSIONS.find((ex) => ex.tier === state.unlockedTier + 1);
          if (nextExp) {
            const drawSign = (sx: number, sy: number) => {
              ctx.save();
              ctx.fillStyle = '#5c3818';
              ctx.strokeStyle = '#2a1608';
              ctx.lineWidth = 1.6;
              ctx.fillRect(sx - 4, sy - 20, 8, 24);
              ctx.strokeRect(sx - 4, sy - 20, 8, 24);
              ctx.fillStyle = '#f5dea6';
              ctx.strokeStyle = '#5c3410';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(sx - 56, sy - 46, 112, 28, 6);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#3d2107';
              ctx.font = '800 11px Nunito, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(`Расширить ${nextExp.size}×${nextExp.size}`, sx, sy - 32);
              ctx.restore();
            };
            const sePost = isoToWorld(viewMapSize + 0.9, Math.floor(viewMapSize / 2));
            const swPost = isoToWorld(Math.floor(viewMapSize / 2), viewMapSize + 0.9);
            drawSign(sePost.x, sePost.y);
            drawSign(swPost.x, swPost.y);
          }
        }

        // Only show faint isometric placement grid while placing/moving!
        if (placement) {
          ctx.strokeStyle = viewSeason === 'winter' ? 'rgba(60,110,150,0.22)' : 'rgba(255,255,255,0.24)';
          ctx.lineWidth = 1;
          for (let i = 0; i <= viewMapSize; i++) {
            const a = isoToWorld(i, 0);
            const b = isoToWorld(i, viewMapSize);
            ctx.beginPath(); ctx.moveTo(a.x, a.y - TILE_H / 2); ctx.lineTo(b.x, b.y - TILE_H / 2); ctx.stroke();
            const c = isoToWorld(0, i);
            const d = isoToWorld(viewMapSize, i);
            ctx.beginPath(); ctx.moveTo(c.x, c.y - TILE_H / 2); ctx.lineTo(d.x, d.y - TILE_H / 2); ctx.stroke();
          }
        }

        // Continuous FULL-SPAN isometric Railway on Main Ranch only (no floating stripe in cellar!)
        if (!isCellar) {
          const rStart = isoToWorld(-1.15, -18);
          const rEnd = isoToWorld(-1.15, viewMapSize + 20);
          const dxr = rEnd.x - rStart.x;
          const dyr = rEnd.y - rStart.y;
          const len = Math.hypot(dxr, dyr);
          const steps = Math.floor(len / 18);
          const nx = (-dyr / len) * 14;
          const ny = (dxr / len) * 14;
          ctx.strokeStyle = viewSeason === 'winter' ? 'rgba(130, 148, 165, 0.72)' : 'rgba(122, 108, 88, 0.85)';
          ctx.lineWidth = 34;
          ctx.lineCap = 'butt';
          ctx.beginPath(); ctx.moveTo(rStart.x, rStart.y); ctx.lineTo(rEnd.x, rEnd.y); ctx.stroke();
          ctx.strokeStyle = '#5c3818';
          ctx.lineWidth = 5;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const px = rStart.x + dxr * t;
            const py = rStart.y + dyr * t;
            ctx.beginPath();
            ctx.moveTo(px - nx, py - ny);
            ctx.lineTo(px + nx, py + ny);
            ctx.stroke();
          }
          for (const off of [-0.62, 0.62]) {
            ctx.strokeStyle = '#48505a';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(rStart.x + nx * off, rStart.y + ny * off);
            ctx.lineTo(rEnd.x + nx * off, rEnd.y + ny * off);
            ctx.stroke();
            ctx.strokeStyle = '#bcc8d4';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
          // Full-span railway ends cleanly without floating bare square
        }

        // Outer wild forest border ring (skip in underground cellar!)
        if (!isCellar) {
          const pineImg = getLoadedSprite(viewSeason === 'winter' ? 'vk/obs_wild_pine_snow' : 'vk/obs_wild_pine');
          const oakImg = getLoadedSprite(viewSeason === 'winter' ? 'vk/obs_wild_pine_snow' : 'vk/obs_wild_oak');
          if (pineImg) {
            ctx.save();
            const drawWild = (tx: number, ty: number, useAlt: boolean, scMul: number) => {
              const p = isoToWorld(tx, ty);
              const img = useAlt && oakImg ? oakImg : pineImg;
              const h = 112 * scMul;
              const w = (img.naturalWidth / img.naturalHeight) * h;
              ctx.globalAlpha = viewSeason === 'winter' ? 0.92 : 0.88;
              ctx.drawImage(img, p.x - w / 2, p.y - h + 18, w, h);
            };
            // Back edges (top-right y=-1.8 and top-left x=-2.8 beyond railway!)
            for (let x = -1; x <= viewMapSize + 1; x += 2) {
              drawWild(x + (x % 3) * 0.25, -1.65, (x & 2) === 0, 0.92 + ((x * 7) % 3) * 0.08);
            }
            for (let y = 0; y <= viewMapSize; y += 2.3) {
              drawWild(-2.9, y, Math.floor(y) % 2 === 0, 0.94 + (Math.floor(y * 3) % 3) * 0.08);
            }
            for (let y = -0.5; y <= viewMapSize + 1; y += 2.4) {
              drawWild(viewMapSize + 1.4, y, Math.floor(y) % 2 === 1, 0.92 + (Math.floor(y * 5) % 3) * 0.08);
            }
            ctx.restore();
          }
        }

        if (trainAnimRef.current.active && !isCellar) {
          trainAnimRef.current.progress += dt * 2.5;
          const ty = trainAnimRef.current.progress;
          if (ty > viewMapSize + 4) trainAnimRef.current.active = false;
          else {
            const tp = isoToWorld(-1.1, ty);
            const locoImg = getLoadedSprite('vk/train_loco');
            if (locoImg) {
              const lw = 148;
              const lh = (locoImg.naturalHeight / locoImg.naturalWidth) * lw;
              ctx.drawImage(locoImg, tp.x - lw / 2, tp.y - lh + 18, lw, lh);
            } else {
              drawTrainLocomotive(ctx, tp.x, tp.y - 12);
            }
          }
        }

        // 2. Crisp Isometric Cobblestone Paving Tiles
        for (const e of viewEntities) {
          if (e.type === 'decoration' && e.kind === 'path_cobble') {
            const p = isoToWorld(e.x, e.y);
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - TILE_H / 2 + 1);
            ctx.lineTo(p.x + TILE_W / 2 - 2, p.y);
            ctx.lineTo(p.x, p.y + TILE_H / 2 - 1);
            ctx.lineTo(p.x - TILE_W / 2 + 2, p.y);
            ctx.closePath();
            ctx.fillStyle = viewSeason === 'winter' ? '#cbd5de' : '#bfb49f';
            ctx.fill();
            ctx.strokeStyle = '#807664';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            // Subtle inner stone pavers
            const stones: [number, number, number, number, string][] = [
              [-14, -4, 11, 5, '#d6cbb8'],
              [2, -6, 12, 5, '#c9bea9'],
              [-8, 5, 13, 5, '#cfc5b2'],
              [10, 3, 10, 5, '#dbd1bf'],
              [0, 0, 9, 4, '#b8ac96'],
            ];
            for (const [ox, oy, rx, ry, col] of stones) {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.ellipse(p.x + ox, p.y + oy, rx, ry, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }

        // Fence adjacency map
        const fenceMap = new Map<string, string>();
        for (const e of viewEntities) {
          if (e.type === 'decoration' && (e.kind === 'fence_wood' || e.kind === 'fence_brick')) {
            fenceMap.set(`${e.x},${e.y}`, e.kind);
          }
        }

        // Avatar movement
        const av = avatarRef.current;
        const dx = av.tx - av.x;
        const dy = av.ty - av.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.06) {
          const step = Math.min(dist, dt * 4.5);
          av.x += (dx / dist) * step;
          av.y += (dy / dist) * step;
        }
        if (av.swing > 0) av.swing = Math.max(0, av.swing - dt * 2.8);
        if (now > av.nextBubbleAt) {
          av.bubbleText = SPEECH_LINES[Math.floor(Math.random() * SPEECH_LINES.length)];
          av.bubbleUntil = now + 5000;
          av.nextBubbleAt = now + 20000 + Math.random() * 14000;
        }

        // Predator red danger zone set
        const predDangerSet = new Set<string>();
        const activePredators = viewEntities.filter((e) => e.type === 'predator');
        for (const e of viewEntities) {
          if (e.type === 'predator') continue;
          const cx = e.x + e.sizeW / 2;
          const cy = e.y + e.sizeH / 2;
          for (const pr of activePredators) {
            const def = PREDATOR_BY_ID[pr.kind];
            if (def && Math.hypot(cx - (pr.x + 0.5), cy - (pr.y + 0.5)) <= def.dangerRadius) {
              predDangerSet.add(e.id);
              break;
            }
          }
        }

        // Faint crimson zone ring on ground under predators
        for (const pr of activePredators) {
          const def = PREDATOR_BY_ID[pr.kind];
          if (!def) continue;
          const pp = isoToWorld(pr.x, pr.y);
          ctx.fillStyle = `rgba(215, 25, 18, ${0.13 + Math.sin(time * 4) * 0.04})`;
          ctx.strokeStyle = 'rgba(220, 28, 18, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(pp.x, pp.y, def.dangerRadius * TILE_W * 0.44, def.dangerRadius * TILE_H * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // 3. Depth-sorted world objects (100% REAL EXTRACTED VK SPRITES!)
        type DrawItem = { depth: number; draw: () => void };
        const items: DrawItem[] = [];

        for (const e of viewEntities) {
          if (e.type === 'decoration' && e.kind === 'path_cobble') continue;
          const depth = e.type === 'plot'
            ? (e.x + e.y) - 0.55
            : (e.x + e.sizeW - 1) + (e.y + e.sizeH - 1);
          const isHovered = hoverRef.current.entity?.id === e.id && !placement;
          const inDanger = predDangerSet.has(e.id);

          items.push({
            depth,
            draw: () => {
              const p = isoToWorld(e.x + (e.sizeW - 1) / 2, e.y + (e.sizeH - 1) / 2);

              // === 4-STAGE REAL VK CROPS ===
              if (e.type === 'plot') {
                const st = getPlotStatus(e, state, now, isVisiting);
                if (st.stage === 'empty' || !e.cropId) {
                  drawPlowedPlot(ctx, p.x, p.y, null, 'empty', 0, viewSeason, time);
                } else {
                  const stageNum =
                    st.stage === 'ripe' || st.stage === 'withered' ? 4
                    : st.progress < 0.33 ? 1
                    : st.progress < 0.66 ? 2
                    : 3;
                  const cropDef = CROP_BY_ID[e.cropId];
                  const stageKey = cropDef?.stages?.[stageNum - 1] ?? `vk/crop_${e.cropId}_s${stageNum}`;
                  const cropImg = getLoadedSprite(stageKey) ?? getLoadedSprite(`vk/crop_${e.cropId}_s4`);
                  if (cropImg) {
                    if (e.cropId.startsWith('mush_')) {
                      drawPlowedPlot(ctx, p.x, p.y, null, 'empty', 0, viewSeason, time);
                      const mScale = [0.52, 0.70, 0.86, 1.0][stageNum - 1];
                      const mSize = 54 * mScale;
                      const mh = (cropImg.naturalHeight / cropImg.naturalWidth) * mSize;
                      ctx.save();
                      if (e.cropId === 'mush_glow' && st.stage === 'ripe') {
                        const mg = ctx.createRadialGradient(p.x, p.y - 12, 4, p.x, p.y - 12, 36);
                        mg.addColorStop(0, 'rgba(69, 230, 184, 0.52)');
                        mg.addColorStop(1, 'rgba(69, 230, 184, 0)');
                        ctx.fillStyle = mg;
                        ctx.beginPath();
                        ctx.arc(p.x, p.y - 12, 36, 0, Math.PI * 2);
                        ctx.fill();
                      }
                      if (st.stage === 'withered') ctx.globalAlpha = 0.55;
                      ctx.drawImage(cropImg, p.x - mSize / 2, p.y - mh + 12, mSize, mh);
                      ctx.restore();
                    } else {
                      const sway = st.stage === 'ripe' ? Math.sin(time * 2.2 + e.x) * 1.1 : 0;
                      const dw = stageNum === 4 ? 86 : 80;
                      const dh = (cropImg.naturalHeight / cropImg.naturalWidth) * dw;
                      ctx.save();
                      if (inDanger) {
                        ctx.fillStyle = 'rgba(225, 30, 20, 0.22)';
                        ctx.beginPath();
                        ctx.ellipse(p.x, p.y + 2, TILE_W * 0.44, TILE_H * 0.44, 0, 0, Math.PI * 2);
                        ctx.fill();
                      }
                      if (st.stage === 'withered') {
                        ctx.globalAlpha = 0.62;
                        ctx.drawImage(cropImg, p.x - dw / 2 + sway * 0.4, p.y - dh + 22, dw, dh);
                        ctx.fillStyle = 'rgba(92, 62, 24, 0.48)';
                        ctx.beginPath();
                        ctx.ellipse(p.x, p.y - 6, dw * 0.36, dh * 0.34, 0, 0, Math.PI * 2);
                        ctx.fill();
                      } else {
                        ctx.drawImage(cropImg, p.x - dw / 2 + sway * 0.4, p.y - dh + 22, dw, dh);
                      }
                      ctx.restore();
                    }
                  } else {
                    drawPlowedPlot(ctx, p.x, p.y, e.cropId, st.stage, st.progress, viewSeason, time);
                  }
                }
                if (isHovered) {
                  ctx.strokeStyle = '#fff59d';
                  ctx.lineWidth = 2.4;
                  ctx.beginPath();
                  ctx.moveTo(p.x, p.y - TILE_H / 2);
                  ctx.lineTo(p.x + TILE_W / 2, p.y);
                  ctx.lineTo(p.x, p.y + TILE_H / 2);
                  ctx.lineTo(p.x - TILE_W / 2, p.y);
                  ctx.closePath();
                  ctx.stroke();
                }
                if (st.stage === 'ripe' && (e.cropId === 'flowers' || e.cropId === 'rose' || e.cropId === 'tulip')) {
                  const bf = getLoadedSprite(e.x % 2 === 0 ? 'butterfly_pink' : 'butterfly_red');
                  if (bf) {
                    const fx = p.x + Math.sin(time * 2 + e.x) * 18;
                    const fy = p.y - 34 + Math.cos(time * 3 + e.y) * 8;
                    ctx.drawImage(bf, fx - 14, fy - 10, 28, 20);
                  }
                }
                return;
              }

              ctx.save();
              if (inDanger && (e.type === 'obstacle' || e.type === 'animal' || e.type === 'tree')) {
                // Zero-cost danger highlight ring on ground (no shadowBlur!)
                ctx.fillStyle = 'rgba(225, 28, 18, 0.20)';
                ctx.strokeStyle = 'rgba(225, 28, 18, 0.68)';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.ellipse(p.x, p.y + 8, 28, 13, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              }
              if (e.flipped) {
                ctx.translate(p.x, 0); ctx.scale(-1, 1); ctx.translate(-p.x, 0);
              }
              const hoverCol = toolMode === 'sell' ? '#ff3b30' : '#ffd400';
              const drawWithHover = (img: HTMLImageElement, dx: number, dy: number, dw: number, dh: number, keyTag: string) => {
                if (isHovered) {
                  const outlined = getHoveredOutlineCanvas(img, hoverCol, keyTag);
                  if (outlined) {
                    const padX = (4 / img.naturalWidth) * dw;
                    const padY = (4 / img.naturalHeight) * dh;
                    ctx.drawImage(outlined, dx - padX, dy - padY, dw + padX * 2, dh + padY * 2);
                    return;
                  }
                }
                ctx.drawImage(img, dx, dy, dw, dh);
              };

              // === REAL ISOLATED VK BUILDINGS, SKINS & WOODEN SCAFFOLDING ===
              if (e.type === 'building') {
                const def = BUILDING_BY_ID[e.kind];
                if (!e.constructed) {
                  const scafImg = getLoadedSprite('vk/bldg_scaffolding');
                  if (scafImg) {
                    const targetW = e.sizeW === 3 ? 210 : 158;
                    const sc = targetW / scafImg.naturalWidth;
                    const dw = scafImg.naturalWidth * sc;
                    const dh = scafImg.naturalHeight * sc;
                    drawWithHover(scafImg, p.x - dw / 2, p.y - dh + (e.sizeW === 3 ? 58 : 44), dw, dh, 'bldg_scaf');
                  }
                } else {
                  const skinId = e.skinId ?? state.buildingSkins?.[e.kind];
                  const skinDef = skinId ? BUILDING_SKINS.find((s) => s.id === skinId) : undefined;
                  const spriteKey = skinDef && getLoadedSprite(skinDef.sprite) ? skinDef.sprite : (def?.sprite ?? e.kind);
                  const origImg = (skinDef ? getLoadedSprite(skinDef.sprite) : null) ?? (def ? getLoadedSprite(def.sprite) : null);
                  if (origImg) {
                    const spec = BUILDING_DRAW_SPECS[e.kind] ?? { width: e.sizeW === 3 ? 225 : 175, footY: e.sizeW === 3 ? 58 : 46 };
                    const targetW = spec.width ?? 175;
                    const sc = targetW / Math.max(origImg.naturalWidth, origImg.naturalHeight);
                    const dw = origImg.naturalWidth * sc;
                    const dh = origImg.naturalHeight * sc;
                    drawWithHover(origImg, p.x - dw / 2, p.y - dh + spec.footY, dw, dh, spriteKey);
                  }
                }
              // === REAL HARVESTABLE FRUIT TREES ===
              } else if (e.type === 'tree') {
                const tId = e.treeId ?? e.kind;
                const ready = now >= (e.readyAt ?? 0);
                // Ripe tree shows _s4 with fruit; harvested/regrowing tree shows _s3 (leafy, no fruit!)
                const treeKey = ready
                  ? `vk/tree_${tId}_s4`
                  : getLoadedSprite(`vk/tree_${tId}_s3`)
                    ? `vk/tree_${tId}_s3`
                    : getLoadedSprite(`vk/tree_${tId}_s2`)
                      ? `vk/tree_${tId}_s2`
                      : `vk/tree_${tId}_s1`;
                const treeImg = getLoadedSprite(treeKey) ?? getLoadedSprite(`vk/tree_${tId}_s4`);
                if (treeImg) {
                  const targetH = (TREE_HEIGHTS[tId] ?? 108) * (treeKey.endsWith('_s1') ? 0.56 : treeKey.endsWith('_s3') ? 0.96 : 1.0);
                  const sc = targetH / treeImg.naturalHeight;
                  const dw = treeImg.naturalWidth * sc;
                  const dh = treeImg.naturalHeight * sc;
                  ctx.fillStyle = 'rgba(20, 34, 10, 0.24)';
                  ctx.beginPath();
                  ctx.ellipse(p.x, p.y + 12, Math.max(18, dw * 0.26), 9, 0, 0, Math.PI * 2);
                  ctx.fill();
                  drawWithHover(treeImg, p.x - dw / 2, p.y - dh + 22, dw, dh, treeKey);
                }
              // === REAL WILD FRONTIER OBSTACLES ===
              } else if (e.type === 'obstacle') {
                const info = OBSTACLE_INFO[e.kind];
                const origKey = (e.kind === 'pine' || e.kind === 'oak') && viewSeason === 'winter'
                  ? 'vk/obs_wild_pine_snow'
                  : info?.sprite;
                const origImg = origKey ? getLoadedSprite(origKey) : null;
                if (origImg) {
                  const targetH = e.kind === 'oak' ? 114 : e.kind === 'pine' ? 108 : e.kind === 'mushroom' ? 32 : e.kind === 'flowers' || e.kind === 'berry' || e.kind === 'grass' ? 54 : 58;
                  const sc = targetH / origImg.naturalHeight;
                  const dw = origImg.naturalWidth * sc;
                  const dh = origImg.naturalHeight * sc;
                  drawWithHover(origImg, p.x - dw / 2, p.y - dh + 18, dw, dh, origKey ?? e.kind);
                }
              // === 4-STAGE REAL VK ANIMALS (GROUNDED — NO LEVITATION!) ===
              } else if (e.type === 'animal') {
                const def = ANIMAL_BY_ID[e.kind];
                if (def) {
                  const ratio = e.stage === 'adult' ? 1 : (e.fedCount ?? 0) / Math.max(1, def.feedsToAdult);
                  const sIdx = ratio >= 1 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.25 ? 2 : 1;
                  const aniKey = getLoadedSprite(`vk/ani_${e.kind}_s${sIdx}`) ? `vk/ani_${e.kind}_s${sIdx}` : def.sprite;
                  const aniImg = getLoadedSprite(`vk/ani_${e.kind}_s${sIdx}`) ?? getLoadedSprite(def.sprite);
                  if (aniImg) {
                    const baseH = ANIMAL_HEIGHTS[e.kind] ?? 54;
                    const stageMult = [0.70, 0.80, 0.90, 1.0][sIdx - 1];
                    const sc = (baseH * stageMult) / aniImg.naturalHeight;
                    const dw = aniImg.naturalWidth * sc;
                    const dh = aniImg.naturalHeight * sc;
                    // Grounded contact shadow so feet sit firmly on the grass
                    ctx.fillStyle = 'rgba(18, 30, 8, 0.30)';
                    ctx.beginPath();
                    ctx.ellipse(p.x, p.y + 12, Math.max(12, dw * 0.34), Math.max(5, dw * 0.13), 0, 0, Math.PI * 2);
                    ctx.fill();
                    drawWithHover(aniImg, p.x - dw / 2, p.y - dh + 18, dw, dh, aniKey);
                  }
                }
              // === DISTINCT ORIGINAL PREDATORS & CELLAR BANDITS (GROUNDED — NO LEVITATION!) ===
              } else if (e.type === 'predator') {
                if (e.kind === 'bandit_scout' || e.kind === 'bandit_boss') {
                  ctx.fillStyle = 'rgba(12, 10, 8, 0.42)';
                  ctx.beginPath();
                  ctx.ellipse(p.x, p.y + 15, 20, 8, 0, 0, Math.PI * 2);
                  ctx.fill();
                  drawAvatar(
                    ctx,
                    p.x,
                    p.y + 14,
                    e.kind === 'bandit_boss' ? 88 : 78,
                    e.kind === 'bandit_boss' ? BANDIT_BOSS_AVATAR : BANDIT_SCOUT_AVATAR,
                    { isBandit: true, facingLeft: (e.x + e.y) % 2 === 0 }
                  );
                } else {
                  const pDef = PREDATOR_BY_ID[e.kind];
                  const predKey = pDef?.sprite ?? 'pred_wolf';
                  const predImg = getLoadedSprite(predKey) ?? getLoadedSprite('pred_wolf');
                  if (predImg) {
                    const targetH = PREDATOR_HEIGHTS[e.kind] ?? 62;
                    const sc = targetH / predImg.naturalHeight;
                    const dw = predImg.naturalWidth * sc;
                    const dh = predImg.naturalHeight * sc;
                    ctx.fillStyle = 'rgba(18, 30, 8, 0.32)';
                    ctx.beginPath();
                    ctx.ellipse(p.x, p.y + 14, Math.max(14, dw * 0.34), Math.max(6, dw * 0.14), 0, 0, Math.PI * 2);
                    ctx.fill();
                    drawWithHover(predImg, p.x - dw / 2, p.y - dh + 20, dw, dh, predKey);
                  }
                }
              // === FLUTTERING BUTTERFLIES (Butterfly Valley!) ===
              } else if (e.type === 'butterfly') {
                const bfImg = getLoadedSprite(e.kind) ?? getLoadedSprite('butterfly_pink');
                if (bfImg) {
                  const fx = p.x + Math.sin(time * 2.6 + e.x * 1.7) * 14;
                  const fy = p.y - 26 + Math.cos(time * 3.4 + e.y * 1.3) * 7;
                  const wing = 0.72 + Math.abs(Math.sin(time * 12 + e.x)) * 0.28;
                  const bw = 34 * wing;
                  const bh = 26;
                  drawWithHover(bfImg, fx - bw / 2, fy - bh / 2, bw, bh, e.kind);
                }
              // === DECORATIONS & STATUES ===
              } else if (e.type === 'decoration') {
                if (e.kind === 'fence_wood' || e.kind === 'fence_brick') {
                  drawFence(
                    ctx, p.x, p.y, e.kind,
                    fenceMap.has(`${e.x},${e.y - 1}`),
                    fenceMap.has(`${e.x + 1},${e.y}`),
                    fenceMap.has(`${e.x},${e.y + 1}`),
                    fenceMap.has(`${e.x - 1},${e.y}`)
                  );
                } else {
                  const def = DECORATION_BY_ID[e.kind];
                  const origImg = def?.sprite ? getLoadedSprite(def.sprite) : null;
                  if (origImg) {
                    const targetH = e.kind.startsWith('statue_') ? 112 : e.kind === 'ice_fountain' ? 124 : e.kind.startsWith('ice_') ? 88 : e.kind === 'deco_arch' ? 118 : e.kind === 'flower_bed' ? 54 : 72;
                    const sc = targetH / origImg.naturalHeight;
                    const dw = origImg.naturalWidth * sc;
                    const dh = origImg.naturalHeight * sc;
                    drawWithHover(origImg, p.x - dw / 2, p.y - dh + 22, dw, dh, def?.sprite ?? e.kind);
                  }
                }
              }
              ctx.restore();

              // Floating status indicators
              if (e.type === 'building') {
                if (!e.constructed) {
                  const def = BUILDING_BY_ID[e.kind];
                  const pct = Math.min(100, Math.round(((e.hitsDone ?? 0) / (def?.hitsRequired ?? 4)) * 100));
                  drawBadge(ctx, p.x, p.y - 84 + Math.sin(time * 4) * 2.5, `🔨 ${pct}%`, '#ffd43b');
                } else if (getBuildingIncomeReady(e, state, now).ready && !isVisiting) {
                  const coinIcon = getLoadedSprite('drop_coins');
                  if (coinIcon) ctx.drawImage(coinIcon, p.x - 16, p.y - 114 + Math.sin(time * 4 + e.x) * 3.5, 32, 26);
                  else drawBadge(ctx, p.x, p.y - 108, '🪙', '#ffe066');
                }
              } else if (e.type === 'animal' && (e.needsFeed || now >= (e.readyAt ?? 0))) {
                const baseH = ANIMAL_HEIGHTS[e.kind] ?? 54;
                drawDownArrow(ctx, p.x, p.y - baseH - 2 + Math.sin(time * 4.5 + e.x) * 3.5);
              } else if (e.type === 'tree' && now >= (e.readyAt ?? 0) && !isVisiting) {
                drawDownArrow(ctx, p.x, p.y - (TREE_HEIGHTS[e.treeId ?? e.kind] ?? 108) - 2 + Math.sin(time * 3.8 + e.x) * 3);
              } else if (e.type === 'predator') {
                const def = PREDATOR_BY_ID[e.kind];
                if (def) {
                  const hp = e.hp ?? def.hp;
                  ctx.fillStyle = '#222';
                  ctx.fillRect(p.x - 24, p.y - 62, 48, 8);
                  ctx.fillStyle = '#e52521';
                  ctx.fillRect(p.x - 22, p.y - 60, 44 * Math.max(0, hp / (e.maxHp ?? def.hp)), 4);
                }
              }
            },
          });
        }

        // Layered Customizable Farmer Avatar (zero ctx.filter, grounded when idle!)
        if (!isVisiting) {
          items.push({
            depth: av.x + av.y - 0.1,
            draw: () => {
              const ap = isoToWorld(av.x - 0.5, av.y - 0.5);
              const moving = Math.hypot(av.tx - av.x, av.ty - av.y) > 0.08;
              const appearance = state.avatar ?? createDefaultAvatar(state.avatarGender);
              // Grounded contact shadow
              ctx.save();
              ctx.fillStyle = 'rgba(20, 32, 10, 0.34)';
              ctx.beginPath();
              ctx.ellipse(ap.x, ap.y + 16, 17, 7, 0, 0, Math.PI * 2);
              ctx.fill();
              drawAvatar(ctx, ap.x, ap.y + 16, 86, appearance, {
                walkPhase: moving ? time * 14 : 0,
                facingLeft: av.tx < av.x - 0.05,
              });
              ctx.restore();
              if (now < av.bubbleUntil && av.bubbleText) {
                ctx.font = '700 12px Nunito, sans-serif';
                const tw = ctx.measureText(av.bubbleText).width + 16;
                const bx = ap.x - tw / 2;
                const by = ap.y - 106;
                ctx.fillStyle = '#d3e9ff';
                ctx.strokeStyle = '#2a3a4a';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(bx, by, tw, 22, 4);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#141e26';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(av.bubbleText, ap.x, by + 11);
              }
            },
          });
        }

        items.sort((a, b) => a.depth - b.depth);
        for (const it of items) it.draw();

        // Action Queue Golden Target Rings
        for (let i = 0; i < actionQueue.length; i++) {
          const qItem = actionQueue[i];
          const qp = isoToWorld(qItem.tx - 0.5, qItem.ty - 0.5);
          ctx.save();
          ctx.strokeStyle = i === 0 ? '#ffe04d' : 'rgba(255, 224, 77, 0.65)';
          ctx.lineWidth = i === 0 ? 3 : 2;
          ctx.beginPath();
          ctx.ellipse(qp.x, qp.y + 4, 24 + Math.sin(time * 5 + i) * 3, 12, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (actionQueue.length > 1) {
            drawBadge(ctx, qp.x + 22, qp.y - 14, `${i + 1}`, '#ffe04d');
          }
          ctx.restore();
        }

        // Authentic Brown Horizontal Action Progress Bar (ui_help/014.jpg!)
        if (activeProgress) {
          const ent = viewEntities.find((e) => e.id === activeProgress.entityId);
          if (ent) {
            const ep = isoToWorld(ent.x + (ent.sizeW - 1) / 2, ent.y + (ent.sizeH - 1) / 2);
            const bw = 96;
            const bh = 13;
            const bx = ep.x - bw / 2;
            const by = ep.y - (ent.type === 'building' ? 116 : 86);
            ctx.save();
            ctx.fillStyle = '#2d1c08';
            ctx.strokeStyle = '#5e3d18';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#9c5e20';
            ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, Math.max(4, (bw - 4) * activeProgress.progress), bh - 4, 4); ctx.fill();
            ctx.restore();
          }
        }
        // Hold-click progress bar while charging Radial Quick Menu
        if (holdRef.current.entity && holdRef.current.startMs > 0 && !holdRef.current.triggered) {
          const hp = Math.min(1, (now - holdRef.current.startMs) / 700);
          const ent = holdRef.current.entity;
          const ep = isoToWorld(ent.x, ent.y);
          ctx.save();
          ctx.fillStyle = '#2d1c08';
          ctx.strokeStyle = '#ffe04d';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.roundRect(ep.x - 42, ep.y - 78, 84, 11, 5); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#b56e22';
          ctx.beginPath(); ctx.roundRect(ep.x - 40, ep.y - 76, Math.max(4, 80 * hp), 7, 4); ctx.fill();
          ctx.restore();
        }

        // Placement Ghost Preview with REAL semi-transparent sprite!
        if (placement && hoverRef.current.tx >= 0 && hoverRef.current.ty >= 0) {
          const tx = hoverRef.current.tx;
          const ty = hoverRef.current.ty;
          const valid = tx >= 0 && ty >= 0 && tx + placement.sizeW <= viewMapSize && ty + placement.sizeH <= viewMapSize;
          for (let dx2 = 0; dx2 < placement.sizeW; dx2++) {
            for (let dy2 = 0; dy2 < placement.sizeH; dy2++) {
              const p = isoToWorld(tx + dx2, ty + dy2);
              ctx.beginPath();
              ctx.moveTo(p.x, p.y - TILE_H / 2);
              ctx.lineTo(p.x + TILE_W / 2, p.y);
              ctx.lineTo(p.x, p.y + TILE_H / 2);
              ctx.lineTo(p.x - TILE_W / 2, p.y);
              ctx.closePath();
              ctx.fillStyle = valid ? 'rgba(64, 210, 80, 0.36)' : 'rgba(235, 50, 40, 0.42)';
              ctx.fill();
              ctx.strokeStyle = valid ? '#1f8a2e' : '#a81810';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }
          // Ghost sprite itself
          let ghostImg: HTMLImageElement | null = null;
          let ghostW = 86;
          if (placement.kind === 'crop') ghostImg = getLoadedSprite(CROP_BY_ID[placement.itemId]?.stages?.[3] ?? `vk/crop_${placement.itemId}_s4`);
          else if (placement.kind === 'tree') ghostImg = getLoadedSprite(`vk/tree_${placement.itemId}_s4`);
          else if (placement.entityType === 'animal') ghostImg = getLoadedSprite(`vk/ani_${placement.itemId}_s4`);
          else if (placement.entityType === 'building') {
            const bDef = BUILDING_BY_ID[placement.itemId];
            ghostImg = bDef ? getLoadedSprite(bDef.sprite) : null;
            ghostW = placement.sizeW === 3 ? 210 : 165;
          } else if (placement.entityType === 'decoration') {
            const dDef = DECORATION_BY_ID[placement.itemId];
            ghostImg = dDef?.sprite ? getLoadedSprite(dDef.sprite) : null;
          }
          if (ghostImg) {
            const gp = isoToWorld(tx + (placement.sizeW - 1) / 2, ty + (placement.sizeH - 1) / 2);
            const sc = ghostW / Math.max(ghostImg.naturalWidth, ghostImg.naturalHeight);
            const dw = ghostImg.naturalWidth * sc;
            const dh = ghostImg.naturalHeight * sc;
            ctx.save();
            ctx.globalAlpha = valid ? 0.72 : 0.42;
            ctx.drawImage(ghostImg, gp.x - dw / 2, gp.y - dh + (placement.sizeW === 3 ? 56 : 26), dw, dh);
            ctx.restore();
          }
        }

        // Physical Loot Drops
        const coinsDropImg = getLoadedSprite('drop_coins');
        for (const drop of lootDrops) {
          const age = (now - drop.spawnedAt) / 1000;
          if (age < 1.2) {
            drop.vz -= 9.5 * dt;
            drop.z += drop.vz * dt;
            if (drop.z > 0) { drop.wx += drop.vx * dt; drop.wy += drop.vy * dt; }
            else { drop.z = 0; drop.vz = Math.abs(drop.vz) > 1 ? -drop.vz * 0.42 : 0; }
          }
          const dp = isoToWorld(drop.wx, drop.wy);
          if (drop.kind === 'coin' && coinsDropImg) ctx.drawImage(coinsDropImg, dp.x - 18, dp.y - 14 - drop.z * 28, 36, 30);
          else drawLootOrb(ctx, dp.x, dp.y - drop.z * 28, drop.kind, time);
        }

        // Particles & Floating Texts
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const pt = particlesRef.current[i];
          pt.life -= dt;
          if (pt.life <= 0) { particlesRef.current.splice(i, 1); continue; }
          pt.wx += pt.vx * dt; pt.wy += pt.vy * dt; pt.z += pt.vz * dt; pt.vz -= 4.5 * dt;
          const pp = isoToWorld(pt.wx, pt.wy);
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath(); ctx.arc(pp.x, pp.y - pt.z * 22, pt.size, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        for (const ft of floatingTexts) {
          const age = (now - ft.createdAt) / 1000;
          if (age > 1.6) continue;
          const fp = isoToWorld(ft.wx, ft.wy);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
          ctx.font = '900 17px Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#2a180c';
          ctx.lineWidth = 4;
          ctx.strokeText(ft.text, fp.x, fp.y - 46 - age * 40);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, fp.x, fp.y - 46 - age * 40);
          ctx.restore();
        }

        ctx.restore();

        // Winter falling snow (only when animations enabled and not in underground cellar!)
        if (viewSeason === 'winter' && !isCellar) {
          for (const f of snowRef.current) {
            if (animOn) {
              f.x += f.vx * dt; f.y += f.vy * dt;
              if (f.y > ch + 10) { f.y = -10; f.x = Math.random() * cw; }
              if (f.x < -10) f.x = cw + 10; if (f.x > cw + 10) f.x = -10;
            }
            ctx.fillStyle = 'rgba(130, 180, 220, 0.35)';
            ctx.beginPath(); ctx.arc(f.x + 1, f.y + 1, f.r + 0.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
            ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Light-Blue Hover Tooltip
        const hEnt = hoverRef.current.entity;
        if (hEnt && !placement) {
          const lines = getHoverTooltipLines(hEnt, state, now, isVisiting);
          if (lines.length > 0) {
            ctx.save();
            ctx.font = '700 13px Nunito, sans-serif';
            const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
            const bw = maxW + 22;
            const bh = lines.length * 18 + 14;
            let bx = hoverRef.current.mx + 16;
            let by = hoverRef.current.my - bh - 8;
            if (bx + bw > cw - 12) bx = hoverRef.current.mx - bw - 12;
            if (by < 68) by = hoverRef.current.my + 20;

            ctx.fillStyle = '#e8f5ff';
            ctx.strokeStyle = '#243447';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#182430';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            lines.forEach((line, idx) => {
              ctx.font = idx === 0 ? '800 13px Nunito, sans-serif' : '600 12px Nunito, sans-serif';
              ctx.fillText(line, bx + 11, by + 7 + idx * 18);
            });
            ctx.restore();
          }
        }

        raf = requestAnimationFrame(draw);
      };

      raf = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(raf);
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className="iso-canvas"
        style={{ cursor: placement ? 'crosshair' : toolMode === 'sell' ? 'not-allowed' : toolMode === 'move' ? 'move' : 'pointer' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => { dragRef.current.active = false; hoverRef.current.entity = null; }}
        onContextMenu={(e) => e.preventDefault()}
      />
    );
  }
);

function drawBadge(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string) {
  ctx.save();
  ctx.font = '900 12px Nunito, sans-serif';
  const w = Math.max(24, ctx.measureText(text).width + 12);
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#2a180c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 12, w, 24, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a180c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function getHoverTooltipLines(e: WorldEntity, state: RanchState, now: number, isVisiting: boolean): string[] {
  if (e.type === 'butterfly') {
    return ['Бабочка Долины', 'Клик — поймать (+65🪙 +18⭐)'];
  }
  if (e.type === 'predator') {
    const def = PREDATOR_BY_ID[e.kind];
    if (!def) return [];
    return [`${def.name} (Прогнать)`, `Жизни: ${e.hp ?? def.hp}/${e.maxHp ?? def.hp}`];
  }
  if (isVisiting) return ['Клик — помочь соседу (+45🪙 +12⭐)'];
  if (e.type === 'obstacle') {
    const info = OBSTACLE_INFO[e.kind];
    if (!info) return [];
    const pred = getPredatorCovering(state, e);
    const extra = pred ? getPredatorExtraEnergy(state, pred) : 0;
    return [`${info.name} (${e.hp ?? info.hp}/${info.hp})`, `Энергия: ${1 + extra}⚡${extra > 0 ? ' (хищник!)' : ''}`];
  }
  if (e.type === 'plot') {
    const st = getPlotStatus(e, state, now, false);
    if (st.stage === 'empty') return ['Пустая грядка', 'Выбери семена в Магазине'];
    const crop = CROP_BY_ID[e.cropId ?? ''];
    if (st.stage === 'ripe') return [`${crop?.name ?? 'Урожай'} — Готово!`, 'Клик — собрать'];
    if (st.stage === 'withered') return ['Увядший урожай', 'Клик — очистить'];
    return [crop?.name ?? 'Посев', `Осталось: ${formatDuration(st.remainingSec)}`];
  }
  if (e.type === 'tree') {
    const tDef = TREE_BY_ID[e.treeId ?? e.kind];
    if (!tDef) return [];
    const ready = now >= (e.readyAt ?? 0);
    return [ready ? `${tDef.name} — Готово!` : tDef.name, ready ? `Клик — собрать (+${tDef.foodYield} еды)` : `Урожай через ${formatDuration(((e.readyAt ?? 0) - now) / 1000)}`];
  }
  if (e.type === 'animal') {
    const def = ANIMAL_BY_ID[e.kind];
    if (!def) return [];
    const ready = e.needsFeed || now >= (e.readyAt ?? 0);
    return [`${def.name} (${e.fedCount ?? 0}/${def.feedsToAdult})`, ready ? 'Готово к кормлению!' : `Через ${formatDuration(((e.readyAt ?? 0) - now) / 1000)}`];
  }
  if (e.type === 'building') {
    const def = BUILDING_BY_ID[e.kind];
    if (!def) return [];
    if (!e.constructed) return [`${def.name} (Стройка)`, `Клик — продолжить (${e.hitsDone ?? 0}/${def.hitsRequired})`];
    const inc = getBuildingIncomeReady(e, state, now);
    return [def.name, inc.ready ? 'Доход готов! Клик — собрать' : def.perkText];
  }
  if (e.type === 'decoration') {
    const def = DECORATION_BY_ID[e.kind];
    return def ? [def.name, `Опыт: +${def.xpBonus}`] : [];
  }
  return [];
}
