import React from 'react';
import { BUILDING_BY_ID, BUILDING_SKINS, CROPS } from '../game/catalog';
import { getBuildingIncomeReady } from '../game/engine';
import type { RanchState, WorldEntity } from '../game/types';

interface BuildingContextMenuProps {
  ranch: RanchState;
  entity: WorldEntity;
  x: number;
  y: number;
  now: number;
  onClose: () => void;
  onCollectBonus: () => void;
  onEnter: () => void;
  onOpenStyle: () => void;
  onMove: () => void;
  onRotate: () => void;
  onStore: () => void;
}

export const BuildingContextMenu: React.FC<BuildingContextMenuProps> = ({
  ranch,
  entity,
  x,
  y,
  now,
  onClose,
  onCollectBonus,
  onEnter,
  onOpenStyle,
  onMove,
  onRotate,
  onStore,
}) => {
  const def = BUILDING_BY_ID[entity.kind];
  if (!def) return null;

  const ready = getBuildingIncomeReady(entity, ranch, now).ready;
  const hasSkins = BUILDING_SKINS.some((s) => s.buildingId === entity.kind);
  const clampedX = Math.max(12, Math.min(window.innerWidth - 196, x + 10));
  const clampedY = Math.max(66, Math.min(window.innerHeight - 250, y - 40));

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 119 }} onClick={onClose} />
      <div className="sq-ctx-menu" style={{ left: clampedX, top: clampedY }}>
        <div
          style={{
            background: '#e8f5ff',
            border: '2px solid #243447',
            borderRadius: 6,
            padding: '3px 8px',
            fontSize: 12,
            fontWeight: 900,
            color: '#182430',
            marginBottom: 2,
          }}
        >
          {def.name}
        </div>
        {ready && (
          <button className="sq-ctx-btn" onClick={() => { onCollectBonus(); onClose(); }}>
            <img src="/assets/ui/sq/ctx_bonus.png" alt="" /> Собрать бонус
          </button>
        )}
        {def.opensModal && (
          <button className="sq-ctx-btn" onClick={() => { onEnter(); onClose(); }}>
            <img src="/assets/ui/sq/ctx_enter.png" alt="" /> Войти
          </button>
        )}
        {hasSkins && (
          <button className="sq-ctx-btn" onClick={() => { onOpenStyle(); onClose(); }}>
            <img src="/assets/ui/sq/ctx_style.png" alt="" /> Настроить
          </button>
        )}
        <button className="sq-ctx-btn" onClick={() => { onMove(); onClose(); }}>
          <img src="/assets/ui/sq/ctx_move.png" alt="" /> Переместить
        </button>
        <button className="sq-ctx-btn" onClick={() => { onRotate(); onClose(); }}>
          <img src="/assets/ui/sq/ctx_rotate.png" alt="" /> Повернуть
        </button>
        <button className="sq-ctx-btn" onClick={() => { onStore(); onClose(); }}>
          <img src="/assets/ui/sq/ctx_barn.png" alt="" /> В сарай
        </button>
      </div>
    </>
  );
};

interface RadialHoldMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onOpenCollections: () => void;
  onOpenShop: () => void;
  onOpenStorage: () => void;
}

export const RadialHoldMenu: React.FC<RadialHoldMenuProps> = ({
  x,
  y,
  onClose,
  onOpenCollections,
  onOpenShop,
  onOpenStorage,
}) => (
  <>
    <div style={{ position: 'fixed', inset: 0, zIndex: 124 }} onClick={onClose} />
    <div className="sq-radial-menu" style={{ left: Math.max(90, Math.min(window.innerWidth - 90, x)), top: Math.max(110, y - 16) }}>
      <button className="sq-radial-btn" title="Коллекции" onClick={() => { onOpenCollections(); onClose(); }}>
        <img src="/assets/ui/sq/radial_col.png" alt="Коллекции" />
      </button>
      <button className="sq-radial-btn" title="Магазин" onClick={() => { onOpenShop(); onClose(); }}>
        <img src="/assets/ui/sq/radial_shop.png" alt="Магазин" />
      </button>
      <button className="sq-radial-btn" title="Склад" onClick={() => { onOpenStorage(); onClose(); }}>
        <img src="/assets/ui/sq/radial_storage.png" alt="Склад" />
      </button>
    </div>
  </>
);

interface QuickSeedBarProps {
  ranch: RanchState;
  onPlant: (cropId: string) => void;
  onOpenMarket: () => void;
  onClose: () => void;
}

export const QuickSeedBar: React.FC<QuickSeedBarProps> = ({
  ranch,
  onPlant,
  onOpenMarket,
  onClose,
}) => {
  const isCellar = (ranch.activeLocation ?? 'main') === 'cellar';
  const affordable = isCellar
    ? CROPS.filter((c) => c.id.startsWith('mush_') && ranch.resources.level >= c.levelReq)
    : CROPS.filter((c) => !c.id.startsWith('mush_') && ranch.resources.level >= c.levelReq).slice(0, 8);
  return (
    <div className="sq-quick-seed-bar">
      {affordable.map((c) => (
        <button
          key={c.id}
          className="sq-quick-seed-btn"
          disabled={ranch.resources.coins < c.seedCost}
          onClick={() => onPlant(c.id)}
          title={`Посадить ${c.name} (${c.seedCost} монет)`}
        >
          <img src={c.icon ?? `/assets/icons/crop_${c.id}.png`} alt={c.name} />
          <span>{c.name}</span>
          <span style={{ color: '#8a5400' }}>{c.seedCost}</span>
        </button>
      ))}
      <button className="btn-blue" style={{ padding: '6px 10px', fontSize: 11.5 }} onClick={onOpenMarket}>
        Ещё...
      </button>
      <button className="sq-close-x-btn" style={{ width: 26, height: 26 }} onClick={onClose}>
        <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
      </button>
    </div>
  );
};
