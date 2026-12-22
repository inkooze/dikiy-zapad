import React, { useState } from 'react';
import { BUILDING_BY_ID, BUILDING_SKINS } from '../../game/catalog';
import type { RanchState, WorldEntity } from '../../game/types';

interface BuildingStyleModalProps {
  ranch: RanchState;
  entity: WorldEntity;
  onClose: () => void;
  onApplySkin: (skinId: string) => void;
}

export const BuildingStyleModal: React.FC<BuildingStyleModalProps> = ({
  ranch,
  entity,
  onClose,
  onApplySkin,
}) => {
  const [tab, setTab] = useState<'walls' | 'view' | 'roof'>('view');
  const def = BUILDING_BY_ID[entity.kind];
  const skins = BUILDING_SKINS.filter((s) => s.buildingId === entity.kind);
  const current = entity.skinId ?? ranch.buildingSkins?.[entity.kind] ?? skins[0]?.id;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '7px 14px' }}>
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 19 }}>
            Настройка облика: {def?.name ?? entity.kind}
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        {/* Exact 3-tab building customization matching building_skins/002.jpg! */}
        <div className="sq-subtab-row" style={{ justifyContent: 'center', gap: 10 }}>
          {([
            ['walls', 'Стены'],
            ['view', 'Вид'],
            ['roof', 'Крыша'],
          ] as const).map(([id, lbl]) => (
            <button key={id} className={`sq-subtab-btn ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
              {lbl}
            </button>
          ))}
        </div>

        <div className="modal-body sq-shop-scroll">
          <div style={{ textAlign: 'center', fontSize: 12.5, fontWeight: 800, color: '#6b4924', marginBottom: 10 }}>
            Выберите готовый оригинальный образ для вашего здания:
          </div>
          <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))' }}>
            {skins.map((sk) => {
              const active = current === sk.id;
              return (
                <div key={sk.id} className="sq-card" style={{ borderColor: active ? '#2f9b1a' : '#9d7441' }}>
                  <div className="sq-card-title">{sk.name}</div>
                  <div className="sq-card-icon" style={{ height: 104, width: 120 }}>
                    <img src={`/assets/${sk.sprite}.png`} alt={sk.name} />
                  </div>
                  <button
                    className={active ? 'btn-green' : 'btn-blue'}
                    style={{ width: '100%' }}
                    disabled={active || (sk.coinCost > 0 && ranch.resources.coins < sk.coinCost)}
                    onClick={() => onApplySkin(sk.id)}
                  >
                    {active ? 'Применено ✓' : sk.coinCost > 0 ? `Купить (${sk.coinCost} 🪙)` : 'Применить'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
