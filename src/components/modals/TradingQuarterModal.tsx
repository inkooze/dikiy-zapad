import React from 'react';
import { MATERIAL_BY_ID, MATERIALS } from '../../game/catalog';
import { hasConstructedBuilding } from '../../game/engine';
import type { RanchState } from '../../game/types';

interface TradingQuarterModalProps {
  ranch: RanchState;
  onClose: () => void;
  onFulfillOrder: (orderId: string) => void;
  onBuyMaterial: (matId: string) => void;
  onSellWoodOrFood: (kind: 'wood' | 'food', qty: number, coins: number) => void;
}

export const TradingQuarterModal: React.FC<TradingQuarterModalProps> = ({
  ranch,
  onClose,
  onFulfillOrder,
  onBuyMaterial,
  onSellWoodOrFood,
}) => {
  const marketBonus = hasConstructedBuilding(ranch, 'market') ? 1.15 : 1.0;

  const canFulfill = (itemId: string, qty: number) => {
    if (itemId === 'wood') return ranch.resources.wood >= qty;
    if (itemId === 'food') return ranch.resources.food >= qty;
    return (ranch.inventory[itemId] ?? 0) >= qty;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>⚖️ Торговый квартал</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {marketBonus > 1 && (
            <div style={{ background: '#e8f7df', border: '2px solid #2f9b1a', borderRadius: 10, padding: '6px 12px', marginBottom: 12, fontWeight: 800, color: '#1b5e0f' }}>
              Рыночная лавка построена: +15% к выплатам за заказы и продажу!
            </div>
          )}

          <h3 style={{ margin: '0 0 8px' }}>📜 Заказы торговцев на сегодня</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {ranch.tradingQuarter.orders.map((ord) => {
              const have =
                ord.itemId === 'wood'
                  ? ranch.resources.wood
                  : ord.itemId === 'food'
                  ? ranch.resources.food
                  : ranch.inventory[ord.itemId] ?? 0;
              const ok = canFulfill(ord.itemId, ord.qty);
              const payout = Math.round(ord.coinReward * marketBonus);
              const mat = ord.materialReward ? MATERIAL_BY_ID[ord.materialReward] : null;
              return (
                <div
                  key={ord.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: ord.completed ? '#eefbe8' : '#fff9ea',
                    border: `2.5px solid ${ord.completed ? '#2f9b1a' : '#b58c52'}`,
                    borderRadius: 12,
                    padding: '10px 14px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 900 }}>{ord.title}</div>
                    <div style={{ fontSize: 12.5, color: '#6b4924' }}>
                      Нужно: <strong>{ord.itemName} ×{ord.qty}</strong> (у вас: {have})
                      {' • '}Награда: 🪙{payout}, ⭐{ord.xpReward}{mat ? `, ${mat.icon} ${mat.name}` : ''}
                    </div>
                  </div>
                  <button
                    className="btn-green"
                    disabled={ord.completed || !ok}
                    onClick={() => onFulfillOrder(ord.id)}
                  >
                    {ord.completed ? 'Выполнен ✓' : 'Выполнить'}
                  </button>
                </div>
              );
            })}
          </div>

          <h3 style={{ margin: '0 0 8px' }}>💰 Быстрая продажа излишков</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <button
              className="btn-gold"
              disabled={ranch.resources.wood < 10}
              onClick={() => onSellWoodOrFood('wood', 10, Math.round(110 * marketBonus))}
            >
              Продать 10 🪵 → +{Math.round(110 * marketBonus)} 🪙
            </button>
            <button
              className="btn-gold"
              disabled={ranch.resources.food < 10}
              onClick={() => onSellWoodOrFood('food', 10, Math.round(95 * marketBonus))}
            >
              Продать 10 🥧 → +{Math.round(95 * marketBonus)} 🪙
            </button>
          </div>

          <h3 style={{ margin: '0 0 8px' }}>🔩 Лавка стройматериалов (за монеты)</h3>
          <div className="item-grid">
            {MATERIALS.map((m) => (
              <div key={m.id} className="shop-card">
                <div className="shop-card-icon">{m.icon}</div>
                <div className="shop-card-title">{m.name}</div>
                <div className="shop-card-meta">На складе: {ranch.materials[m.id] ?? 0}</div>
                <button
                  className="btn-green"
                  style={{ width: '100%', fontSize: 12.5 }}
                  disabled={ranch.resources.coins < m.coinPrice}
                  onClick={() => onBuyMaterial(m.id)}
                >
                  🪙 {m.coinPrice}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
