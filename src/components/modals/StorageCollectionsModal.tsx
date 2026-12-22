import React, { useMemo, useState } from 'react';
import {
  ANIMAL_BY_ID,
  BUILDING_BY_ID,
  CROP_BY_ID,
  DECORATION_BY_ID,
  MATERIALS,
  TREE_BY_ID,
  getTodayStr,
} from '../../game/catalog';
import { COLLECTIONS } from '../../game/collections';
import type { PlacementMode, RanchState } from '../../game/types';

interface StorageCollectionsModalProps {
  ranch: RanchState;
  initialTab?: string;
  onClose: () => void;
  onTurnInCollection: (colId: string) => void;
  onSellInventoryItem: (key: string, qty: number, unitPrice: number) => void;
  onStartPlacement: (p: PlacementMode) => void;
  onClaimGift: (giftId: string) => void;
  onClaimAllGifts: () => void;
}

export const StorageCollectionsModal: React.FC<StorageCollectionsModalProps> = ({
  ranch,
  initialTab = 'collections',
  onClose,
  onTurnInCollection,
  onSellInventoryItem,
  onStartPlacement,
  onClaimGift,
  onClaimAllGifts,
}) => {
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState('');

  const tabs = [
    { id: 'collections', label: 'Коллекции' },
    { id: 'storage', label: 'Склад' },
    { id: 'materials', label: 'Материалы' },
    { id: 'gifts', label: `Подарки (${ranch.pendingGifts.length})` },
  ];

  const today = getTodayStr();
  const dailyCount = ranch.dailyCollectionsCount?.date === today ? ranch.dailyCollectionsCount.count : 0;
  const dailyTarget = ranch.dailyCollectionsCount?.date === today ? ranch.dailyCollectionsCount.nextBonusAt : 15;
  const dailyPct = Math.min(100, ((dailyCount % 15) / 15) * 100);

  const q = query.trim().toLowerCase();
  const filteredCols = useMemo(
    () =>
      COLLECTIONS.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.items.some((i) => i.name.toLowerCase().includes(q))
      ),
    [q]
  );

  const invEntries = Object.entries(ranch.inventory).filter(([, qty]) => qty > 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/assets/ui/ui_storage.png" alt="" style={{ width: 28, height: 28 }} />
            <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 19 }}>
              {tab === 'collections' ? 'Коллекции' : 'Склад'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {tab === 'collections' && (
              <input
                type="text"
                className="sq-search"
                placeholder="Поиск..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="modal-tabs">
          {tabs.map((t) => (
            <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="modal-body sq-shop-scroll">
          {tab === 'collections' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Authentic Daily X/15 Agrobuck Progress Bar */}
              <div className="sq-col-bar">
                <strong style={{ fontSize: 13 }}>Бонус дня за коллекции (+1 💵):</strong>
                <div className="sq-col-progress">
                  <div className="sq-col-progress-fill" style={{ width: `${dailyPct}%` }} />
                  <span>{dailyCount} / {dailyTarget}</span>
                </div>
                <span style={{ fontSize: 11.5, opacity: 0.9 }}>Список желаний: 5 слотов</span>
              </div>

              {filteredCols.map((col) => {
                const canExchange = col.items.every((i) => (ranch.collections[i.id] ?? 0) >= 1);
                const turnedIn = ranch.collectionsTurnedIn[col.id] ?? 0;
                return (
                  <div key={col.id} className={`sq-col-card ${canExchange ? 'ready' : ''}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ fontSize: 15, textShadow: '0 1px 2px rgba(0,0,0,0.45)' }}>
                          {col.icon} {col.name}
                        </strong>
                        <span style={{ fontSize: 11.5, opacity: 0.9, marginLeft: 8 }}>
                          ({col.sourceHint} • Сдано: {turnedIn})
                        </span>
                      </div>
                      <button
                        className="btn-green"
                        style={{ padding: '5px 14px', fontSize: 13 }}
                        disabled={!canExchange}
                        onClick={() => onTurnInCollection(col.id)}
                      >
                        Обменять (+{col.reward.coins} 🪙{col.reward.bucks ? ` +${col.reward.bucks} 💵` : ''})
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7 }}>
                      {col.items.map((item) => {
                        const qty = ranch.collections[item.id] ?? 0;
                        return (
                          <div key={item.id} className={`sq-col-slot ${qty > 0 ? '' : 'missing'}`}>
                            <div style={{ fontSize: 24 }}>{item.icon}</div>
                            <div style={{ fontSize: 10.5, fontWeight: 800, lineHeight: 1.15, minHeight: 24 }}>
                              {item.name}
                            </div>
                            <div className="sq-col-count">×{qty}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'storage' && (
            invEntries.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 28, fontWeight: 800, color: '#6b4924' }}>
                Склад пока пуст. Собери урожай или забери награды!
              </div>
            ) : (
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))' }}>
                {invEntries.map(([key, qty]) => {
                  if (key.startsWith('ani_')) {
                    const id = key.slice(4);
                    const def = ANIMAL_BY_ID[id];
                    return (
                      <div key={key} className="sq-card">
                        <div className="sq-card-title">{def?.name ?? id}</div>
                        <div className="sq-card-icon">
                          <img src={def?.icon ?? `/assets/icons/ani_${id}.png`} alt={def?.name ?? id} />
                        </div>
                        <div className="sq-card-stats">На складе: ×{qty}</div>
                        <button
                          className="btn-green"
                          style={{ width: '100%', fontSize: 12.5 }}
                          onClick={() => {
                            onStartPlacement({ kind: 'entity', entityType: 'animal', itemId: id, sizeW: 1, sizeH: 1, source: 'storage' });
                            onClose();
                          }}
                        >
                          Поставить
                        </button>
                      </div>
                    );
                  }
                  if (key.startsWith('tree_')) {
                    const id = key.slice(5);
                    const def = TREE_BY_ID[id];
                    return (
                      <div key={key} className="sq-card">
                        <div className="sq-card-title">{def?.name ?? id}</div>
                        <div className="sq-card-icon">
                          <img src={def?.icon ?? `/assets/icons/tree_${id}.png`} alt={def?.name ?? id} />
                        </div>
                        <div className="sq-card-stats">На складе: ×{qty}</div>
                        <button
                          className="btn-green"
                          style={{ width: '100%', fontSize: 12.5 }}
                          onClick={() => {
                            onStartPlacement({ kind: 'tree', entityType: 'tree', itemId: id, sizeW: 1, sizeH: 1, source: 'storage' });
                            onClose();
                          }}
                        >
                          Посадить
                        </button>
                      </div>
                    );
                  }
                  if (key.startsWith('deco_')) {
                    const id = key.slice(5);
                    const def = DECORATION_BY_ID[id];
                    return (
                      <div key={key} className="sq-card">
                        <div className="sq-card-title">{def?.name ?? id}</div>
                        <div className="sq-card-icon">
                          {def?.sprite ? <img src={`/assets/orig/${def.sprite}.png`} alt={def.name} /> : '✨'}
                        </div>
                        <div className="sq-card-stats">На складе: ×{qty}</div>
                        <button
                          className="btn-green"
                          style={{ width: '100%', fontSize: 12.5 }}
                          onClick={() => {
                            onStartPlacement({ kind: 'entity', entityType: 'decoration', itemId: id, sizeW: def?.sizeW ?? 1, sizeH: def?.sizeH ?? 1, source: 'storage' });
                            onClose();
                          }}
                        >
                          Поставить
                        </button>
                      </div>
                    );
                  }
                  if (key.startsWith('bldg_')) {
                    const id = key.slice(5);
                    const def = BUILDING_BY_ID[id];
                    return (
                      <div key={key} className="sq-card">
                        <div className="sq-card-title">{def?.name ?? id}</div>
                        <div className="sq-card-icon">
                          <img src={def?.icon ?? `/assets/icons/bldg_${id}.png`} alt={def?.name ?? id} />
                        </div>
                        <div className="sq-card-stats">На складе: ×{qty}</div>
                        <button
                          className="btn-green"
                          style={{ width: '100%', fontSize: 12.5 }}
                          onClick={() => {
                            onStartPlacement({ kind: 'entity', entityType: 'building', itemId: id, sizeW: def?.sizeW ?? 2, sizeH: def?.sizeH ?? 2, source: 'storage' });
                            onClose();
                          }}
                        >
                          Поставить
                        </button>
                      </div>
                    );
                  }
                  const cropId = key.startsWith('crop_') ? key.slice(5) : '';
                  const crop = CROP_BY_ID[cropId];
                  const unitPrice = crop ? Math.round(crop.coinYield * 0.65) : 35;
                  const title =
                    crop?.name ??
                    ({
                      prod_egg: 'Яйца',
                      prod_wool: 'Шерсть',
                      prod_truffle: 'Трюфели',
                      prod_cheese: 'Козий сыр',
                      prod_milk: 'Молоко',
                      prod_horseshoe: 'Подкова удачи',
                      prod_feather: 'Перья',
                      prod_peacock: 'Перо павлина',
                      prod_down: 'Пух',
                      prod_fur: 'Кроличий мех',
                      prod_duckegg: 'Утиные яйца',
                      prod_horn: 'Рог быка',
                      prod_alpaca: 'Шерсть альпака',
                    } as Record<string, string>)[key] ??
                    key;

                  return (
                    <div key={key} className="sq-card">
                      <div className="sq-card-title">{title}</div>
                      <div className="sq-card-icon">
                        {crop?.icon ? <img src={crop.icon} alt={title} /> : <span style={{ fontSize: 34 }}>🧺</span>}
                      </div>
                      <div className="sq-card-stats">Запас: ×{qty}<br />Цена: {unitPrice} 🪙</div>
                      <button
                        className="btn-gold"
                        style={{ width: '100%', fontSize: 12 }}
                        onClick={() => onSellInventoryItem(key, qty, unitPrice)}
                      >
                        Продать (+{qty * unitPrice})
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {tab === 'materials' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
              {MATERIALS.map((m) => (
                <div key={m.id} className="sq-card">
                  <div className="sq-card-title">{m.name}</div>
                  <div className="sq-card-icon" style={{ fontSize: 40 }}>{m.icon}</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#5c3412' }}>×{ranch.materials[m.id] ?? 0}</div>
                  <div className="sq-card-stats">{m.sourceHint}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'gifts' && (
            <div>
              {ranch.pendingGifts.length > 0 && (
                <div style={{ textAlign: 'right', marginBottom: 10 }}>
                  <button className="btn-green" onClick={onClaimAllGifts}>
                    Принять все подарки ({ranch.pendingGifts.length})
                  </button>
                </div>
              )}
              {ranch.pendingGifts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 26, fontWeight: 800, color: '#6b4924' }}>
                  Новых подарков нет. Заходи к соседям внизу экрана — они любят ответные гостинцы!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {ranch.pendingGifts.map((g) => (
                    <div key={g.id} className="sq-quest-row">
                      <div><strong>От {g.fromName}:</strong> {g.label}</div>
                      <button className="btn-green" onClick={() => onClaimGift(g.id)}>Забрать</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
