import React from 'react';
import type { RanchState } from '../../../game/types';

interface SheepFarmModalProps {
  ranch: RanchState;
  onClose: () => void;
  onUpgradePen: () => void;
  onShearAll: () => void;
}

const PEN_CAPACITY = [3, 7, 12];

export const SheepFarmModal: React.FC<SheepFarmModalProps> = ({
  ranch,
  onClose,
  onUpgradePen,
  onShearAll,
}) => {
  const lvl = ranch.sheepFarmLevel ?? 1;
  const capacity = PEN_CAPACITY[Math.min(2, lvl - 1)];
  const sheepCount = ranch.entities.filter((e) => e.type === 'animal' && e.kind === 'sheep').length;
  const upgradeCost = 550 * lvl;
  const shearCoins = Math.max(1, sheepCount) * 45 + lvl * 35;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #8c6a43 0%, #61472a 100%)',
            borderBottom: '3px solid #3d2c19',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Овцеферма
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-body sq-shop-scroll" style={{ textAlign: 'center' }}>
          <img src="/assets/vk/bldg_sheepfarm.png" alt="" style={{ width: 112, height: 88, objectFit: 'contain' }} />
          <div style={{ fontWeight: 900, fontSize: 16, color: '#4d2b10', marginTop: 4 }}>
            Овчарня уровня {lvl}/3 — вместимость {capacity} овец
          </div>
          <div style={{ fontSize: 12.5, color: '#6b4722', marginBottom: 14 }}>
            Овец на текущем участке: <strong>{sheepCount}</strong> (бонус: каждое улучшение повышает доход со стрижки!)
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            {Array.from({ length: capacity }).map((_, idx) => (
              <div
                key={idx}
                className="sq-card"
                style={{ width: 62, height: 62, justifyContent: 'center', alignItems: 'center', padding: 4, opacity: idx < sheepCount ? 1 : 0.35 }}
              >
                <img src="/assets/vk/ani_sheep_s4.png" alt="" style={{ width: 42, height: 42, objectFit: 'contain' }} />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              className="btn-green"
              style={{ padding: '8px 18px', fontSize: 14 }}
              disabled={ranch.resources.energy < 2}
              onClick={onShearAll}
            >
              Покормить и постричь (+{shearCoins} 🪙, -2⚡)
            </button>
            <button
              className="btn-gold"
              style={{ padding: '8px 18px', fontSize: 14 }}
              disabled={lvl >= 3 || ranch.resources.coins < upgradeCost}
              onClick={onUpgradePen}
            >
              {lvl >= 3 ? 'Макс. овчарня ✓' : `Расширить до ${PEN_CAPACITY[lvl]} (${upgradeCost} 🪙)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
