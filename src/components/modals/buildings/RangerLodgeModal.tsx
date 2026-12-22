import React from 'react';
import { formatDuration } from '../../../game/catalog';
import type { RanchState } from '../../../game/types';

interface RangerLodgeModalProps {
  ranch: RanchState;
  now: number;
  onClose: () => void;
  onSetTrap: (animalId: string, foodCost: number, woodCost: number, waitSec: number) => void;
  onClaimTrap: () => void;
}

const BAITS = [
  { id: 'fox', name: 'Рыжая лиса', foodCost: 8, woodCost: 2, waitSec: 30, rewardLabel: 'Гвозди ×2 + 120 монет', img: '/assets/vk/ani_rabbit_s4.png' },
  { id: 'boar_wild', name: 'Лесной кабан', foodCost: 14, woodCost: 4, waitSec: 45, rewardLabel: 'Доски ×2 + 180 монет', img: '/assets/vk/pred_boar.png' },
  { id: 'deer', name: 'Северный олень', foodCost: 20, woodCost: 5, waitSec: 60, rewardLabel: 'Черепица ×2 + 260 монет', img: '/assets/vk/ani_alpaca_s4.png' },
  { id: 'bison_wild', name: 'Степной зубр', foodCost: 26, woodCost: 6, waitSec: 75, rewardLabel: 'Кирпич ×2 + 1 бакс', img: '/assets/vk/pred_bison.png' },
];

export const RangerLodgeModal: React.FC<RangerLodgeModalProps> = ({
  ranch,
  now,
  onClose,
  onSetTrap,
  onClaimTrap,
}) => {
  const active = ranch.trapActive;
  const ready = Boolean(active && now >= active.readyAt);
  const remSec = active ? Math.max(0, Math.ceil((active.readyAt - now) / 1000)) : 0;
  const activeBait = active ? BAITS.find((b) => b.id === active.animalId) : null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #355e36 0%, #1f3b20 100%)',
            borderBottom: '3px solid #132614',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Дом лесничего и Ловушка
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, padding: '8px 12px', background: '#efe0bd', border: '2px solid #8a622e', borderRadius: 8 }}>
            <img src="/assets/vk/bldg_ranger.png" alt="" style={{ width: 64, height: 54, objectFit: 'contain' }} />
            <img src="/assets/vk/bldg_trap.png" alt="" style={{ width: 58, height: 50, objectFit: 'contain' }} />
            <div>
              <div style={{ fontWeight: 900, color: '#2b4d2c', fontSize: 15 }}>
                Выманивание лесных зверей (приручено: {ranch.trapTamedCount ?? 0})
              </div>
              <div style={{ fontSize: 12, color: '#593b1c' }}>
                Положите приманку в ловушку — когда зверь придёт, он принесёт редкие стройматериалы!
              </div>
            </div>
          </div>

          {active && activeBait ? (
            <div className="sq-card" style={{ padding: 18, alignItems: 'center', gap: 8, borderColor: ready ? '#2f9b1a' : '#d49a2a' }}>
              <img src={activeBait.img} alt={activeBait.name} style={{ width: 72, height: 64, objectFit: 'contain' }} />
              <div style={{ fontWeight: 900, fontSize: 16, color: '#3b2109' }}>
                {ready ? `Пришёл зверь: ${activeBait.name}!` : `В ловушке ждут: ${activeBait.name}`}
              </div>
              <div style={{ fontSize: 13, color: '#5c4628' }}>
                {ready ? `Награда: ${activeBait.rewardLabel}` : `Появится через: ${formatDuration(remSec)}`}
              </div>
              <button className="btn-green" disabled={!ready} style={{ padding: '8px 22px', fontSize: 14 }} onClick={onClaimTrap}>
                {ready ? 'Приручить и забрать награду!' : 'Ожидаем...'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 10 }}>
              {BAITS.map((b) => {
                const can = ranch.resources.food >= b.foodCost && ranch.resources.wood >= b.woodCost;
                return (
                  <div key={b.id} className="sq-card" style={{ gap: 6 }}>
                    <div className="sq-card-title">{b.name}</div>
                    <img src={b.img} alt={b.name} style={{ width: 58, height: 50, objectFit: 'contain' }} />
                    <div className="sq-card-stats">
                      Приманка: {b.foodCost} еды + {b.woodCost} дров
                      <br />
                      Награда: {b.rewardLabel}
                    </div>
                    <button
                      className="btn-green"
                      disabled={!can}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                      onClick={() => onSetTrap(b.id, b.foodCost, b.woodCost, b.waitSec)}
                    >
                      Поставить ({b.waitSec} с)
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
