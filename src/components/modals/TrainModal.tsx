import React, { useState } from 'react';
import { WORLD_LOCATIONS, formatDuration } from '../../game/catalog';
import type { LocationId, RanchState } from '../../game/types';

interface TrainModalProps {
  ranch: RanchState;
  now: number;
  onClose: () => void;
  onFillCrate: (crateId: string) => void;
  onSendTrain: () => void;
  onTravel?: (loc: LocationId) => void;
}

export const TrainModal: React.FC<TrainModalProps> = ({
  ranch,
  now,
  onClose,
  onFillCrate,
  onSendTrain,
  onTravel,
}) => {
  const [tab, setTab] = useState<'freight' | 'passenger'>('freight');
  const { train } = ranch;
  const allFilled = train.crates.every((c) => c.filled);
  const returnsSec = Math.max(0, Math.ceil((train.returnsAt - now) / 1000));
  const activeLoc: LocationId = ranch.activeLocation ?? 'main';

  const getStock = (itemId: string) => {
    if (itemId === 'wood') return ranch.resources.wood;
    if (itemId === 'food') return ranch.resources.food;
    return ranch.inventory[itemId] ?? 0;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #4b5563 0%, #262c33 100%)',
            borderBottom: '3px solid #161a1f',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Вокзал и Депо — Железная дорога
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-tabs" style={{ padding: '8px 14px 0', display: 'flex', gap: 6 }}>
          <button className={`sq-tab ${tab === 'freight' ? 'active' : ''}`} onClick={() => setTab('freight')}>
            Товарный поезд (Депо)
          </button>
          <button className={`sq-tab ${tab === 'passenger' ? 'active' : ''}`} onClick={() => setTab('passenger')}>
            Пассажирский экспресс (Вокзал)
          </button>
        </div>

        <div className="modal-body" style={{ textAlign: 'center' }}>
          {tab === 'passenger' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
              {WORLD_LOCATIONS.map((loc) => {
                const here = activeLoc === loc.id;
                return (
                  <div key={loc.id} className="sq-card" style={{ borderColor: here ? '#2f9b1a' : '#9d7441', gap: 6 }}>
                    <img src={loc.preview} alt={loc.name} style={{ width: 60, height: 50, objectFit: 'contain' }} />
                    <div className="sq-card-title">{loc.name}</div>
                    <div className="sq-card-stats" style={{ minHeight: 32 }}>{loc.desc}</div>
                    <button
                      className={here ? 'btn-green' : 'btn-blue'}
                      disabled={here || !onTravel}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                      onClick={() => { onTravel?.(loc.id); onClose(); }}
                    >
                      {here ? 'Вы на станции ✓' : 'Поехать на поезде'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : train.status === 'departed' ? (
            <div style={{ padding: 24 }}>
              <div style={{ fontSize: 64 }}>🚂💨</div>
              <h3>Поезд в пути!</h3>
              <p style={{ fontWeight: 800, color: '#6b4924' }}>
                Вернётся со стройматериалами через: <strong>{formatDuration(returnsSec)}</strong>
              </p>
              <div style={{ fontSize: 12.5 }}>Всего отправлено рейсов: {train.tripsCompleted}</div>
            </div>
          ) : (
            <>
              <p style={{ marginTop: 0, fontWeight: 700 }}>
                Загрузи все 3 вагона и отправь паровоз в столицу! За полный состав: <strong>+2 редких стройматериала</strong> и бонусные монеты!
              </p>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 16 }}>
                {train.crates.map((crate) => {
                  const stock = getStock(crate.itemId);
                  return (
                    <div
                      key={crate.id}
                      className="shop-card"
                      style={{ borderColor: crate.filled ? '#2f9b1a' : '#b58c52' }}
                    >
                      <div style={{ fontSize: 38 }}>
                        {crate.filled
                          ? '✅'
                          : ({
                              wood: '🪵',
                              food: '🥧',
                              crop_clover: '🍀',
                              crop_carrot: '🥕',
                              crop_wheat: '🌾',
                              crop_sunflower: '🌻',
                              prod_egg: '🥚',
                            } as Record<string, string>)[crate.itemId] ?? '📦'}
                      </div>
                      <div className="shop-card-title">{crate.name}</div>
                      <div className="shop-card-meta">
                        Нужно: ×{crate.required} (есть: {stock})
                        <br />
                        🪙 +{crate.coinReward} • ⭐ +{crate.xpReward}
                      </div>
                      <button
                        className="btn-green"
                        style={{ width: '100%', marginTop: 6 }}
                        disabled={crate.filled || stock < crate.required}
                        onClick={() => onFillCrate(crate.id)}
                      >
                        {crate.filled ? 'Загружено' : 'Загрузить'}
                      </button>
                    </div>
                  );
                })}
              </div>
              <button
                className="btn-gold"
                style={{ fontSize: 17, padding: '10px 28px' }}
                disabled={!allFilled}
                onClick={onSendTrain}
              >
                🚂 Отправить поезд!
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
