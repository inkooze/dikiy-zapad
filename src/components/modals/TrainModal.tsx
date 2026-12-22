import React from 'react';
import { formatDuration } from '../../game/catalog';
import type { RanchState } from '../../game/types';

interface TrainModalProps {
  ranch: RanchState;
  now: number;
  onClose: () => void;
  onFillCrate: (crateId: string) => void;
  onSendTrain: () => void;
}

export const TrainModal: React.FC<TrainModalProps> = ({
  ranch,
  now,
  onClose,
  onFillCrate,
  onSendTrain,
}) => {
  const { train } = ranch;
  const allFilled = train.crates.every((c) => c.filled);
  const returnsSec = Math.max(0, Math.ceil((train.returnsAt - now) / 1000));

  const getStock = (itemId: string) => {
    if (itemId === 'wood') return ranch.resources.wood;
    if (itemId === 'food') return ranch.resources.food;
    return ranch.inventory[itemId] ?? 0;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>🚂 Железная дорога</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          {train.status === 'departed' ? (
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
