import React from 'react';
import { CROP_BY_ID, CROPS, SPEED_CONFIG, formatDuration } from '../../../game/catalog';
import type { RanchState } from '../../../game/types';

interface GreenhouseModalProps {
  ranch: RanchState;
  now: number;
  onClose: () => void;
  onUpgrade: () => void;
  onPlantSlot: (slotIdx: number, cropId: string) => void;
  onHarvestSlot: (slotIdx: number) => void;
}

export const GreenhouseModal: React.FC<GreenhouseModalProps> = ({
  ranch,
  now,
  onClose,
  onUpgrade,
  onPlantSlot,
  onHarvestSlot,
}) => {
  const lvl = ranch.greenhouseLevel ?? 1;
  const speedPct = lvl === 1 ? 15 : lvl === 2 ? 30 : 45;
  const speedMult = 1 - speedPct / 100;
  const slots = ranch.greenhouseSlots ?? [
    { cropId: null, plantedAt: 0 },
    { cropId: null, plantedAt: 0 },
    { cropId: null, plantedAt: 0 },
    { cropId: null, plantedAt: 0 },
  ];
  const upgradeCost = 650 * lvl;
  const pickCrops = CROPS.filter((c) => !c.id.startsWith('mush_')).slice(0, 6);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #3c8c78 0%, #245c4e 100%)',
            borderBottom: '3px solid #163b32',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Теплица (Оранжерея)
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          <div className="sq-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src="/assets/vk/bldg_greenhouse.png" alt="" style={{ width: 64, height: 52, objectFit: 'contain' }} />
              <div>
                <div style={{ fontWeight: 900, fontSize: 15, color: '#215246' }}>
                  Уровень теплицы: {lvl}/3 (рост +{speedPct}% быстрее!)
                </div>
                <div style={{ fontSize: 12, color: '#5c4628' }}>
                  Урожай внутри теплицы <strong>никогда не увядает</strong> и даёт двойную защиту от зимы.
                </div>
              </div>
            </div>
            <button
              className="btn-green"
              disabled={lvl >= 3 || ranch.resources.coins < upgradeCost}
              onClick={onUpgrade}
            >
              {lvl >= 3 ? 'Макс. уровень ✓' : `Улучшить (${upgradeCost} 🪙)`}
            </button>
          </div>

          <div style={{ fontWeight: 900, color: '#4d2b10', marginBottom: 8 }}>
            Защищённые грядки (4 слота):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 10 }}>
            {slots.slice(0, 4).map((slot, idx) => {
              const crop = slot.cropId ? CROP_BY_ID[slot.cropId] : null;
              const growMs = crop
                ? Math.max(8000, Math.round(crop.growSecClassic * SPEED_CONFIG[ranch.speedMode].timeMult * speedMult * 1000))
                : 0;
              const elapsed = slot.plantedAt ? now - slot.plantedAt : 0;
              const ready = Boolean(crop && elapsed >= growMs);
              const remSec = crop ? Math.max(0, Math.ceil((growMs - elapsed) / 1000)) : 0;

              return (
                <div key={idx} className="sq-card" style={{ borderColor: ready ? '#2f9b1a' : '#9d7441', gap: 6 }}>
                  <div className="sq-card-title">Слот #{idx + 1}</div>
                  {crop ? (
                    <>
                      <img src={crop.icon || `/assets/vk/crop_${crop.id}_s4.png`} alt={crop.name} style={{ width: 52, height: 52, objectFit: 'contain' }} />
                      <div style={{ fontWeight: 900, fontSize: 13, color: '#3b2109' }}>{crop.name}</div>
                      <div style={{ fontSize: 11.5, color: ready ? '#2f9b1a' : '#6e4720', fontWeight: 800 }}>
                        {ready ? 'Созрело! ✓' : `Осталось: ${formatDuration(remSec)}`}
                      </div>
                      <button
                        className="btn-green"
                        style={{ width: '100%', padding: '5px 8px', fontSize: 12 }}
                        disabled={!ready}
                        onClick={() => onHarvestSlot(idx)}
                      >
                        {ready ? 'Собрать' : 'Растёт...'}
                      </button>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: 11.5, color: '#7a542d' }}>Пустая грядка — посадите семена:</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, width: '100%' }}>
                        {pickCrops.map((c) => (
                          <button
                            key={c.id}
                            className="btn-wood"
                            title={`${c.name} (${c.seedCost}🪙)`}
                            disabled={ranch.resources.coins < c.seedCost}
                            onClick={() => onPlantSlot(idx, c.id)}
                            style={{ padding: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 9.5 }}
                          >
                            <img src={c.icon} alt={c.name} style={{ width: 22, height: 22, objectFit: 'contain' }} />
                            <span>{c.seedCost}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
