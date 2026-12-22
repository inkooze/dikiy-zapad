import React, { useMemo, useState } from 'react';
import {
  ANIMAL_BY_ID,
  BUILDING_BY_ID,
  CRAFTED_META,
  CROP_BY_ID,
  DECORATION_BY_ID,
  MATERIALS,
  MEAL_ITEMS,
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
  onEatFoodAmount: (amount: number) => void;
  onUseMeal: (mealId: string, qty: number) => void;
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
  onEatFoodAmount,
  onUseMeal,
  onStartPlacement,
  onClaimGift,
  onClaimAllGifts,
}) => {
  const [tab, setTab] = useState(initialTab === 'materials' || initialTab === 'energy' ? 'storage' : initialTab);
  const [storageSub, setStorageSub] = useState<'all' | 'trees' | 'decor' | 'animals' | 'other' | 'energy'>(
    initialTab === 'energy' ? 'energy' : 'all'
  );
  const [query, setQuery] = useState('');
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});

  const getQty = (k: string, max: number) => Math.max(1, Math.min(max, qtyMap[k] ?? 1));
  const setQty = (k: string, v: number, max: number) =>
    setQtyMap((prev) => ({ ...prev, [k]: Math.max(1, Math.min(max, v)) }));

  const today = getTodayStr();
  const dailyCount = ranch.dailyCollectionsCount?.date === today ? ranch.dailyCollectionsCount.count : 0;
  const dailyTarget = ranch.dailyCollectionsCount?.date === today ? ranch.dailyCollectionsCount.nextBonusAt : 15;
  const dailyPct = Math.min(100, ((dailyCount % 15) / 15) * 100);

  const q = query.trim().toLowerCase();
  const filteredCols = useMemo(
    () =>
      COLLECTIONS.filter(
        (c) => !q || c.name.toLowerCase().includes(q) || c.items.some((i) => i.name.toLowerCase().includes(q))
      ),
    [q]
  );

  const invEntries = Object.entries(ranch.inventory).filter(([k, qty]) => {
    if (qty <= 0) return false;
    if (storageSub === 'trees') return k.startsWith('tree_');
    if (storageSub === 'decor') return k.startsWith('deco_') || k.startsWith('bldg_');
    if (storageSub === 'animals') return k.startsWith('ani_');
    if (storageSub === 'other') return !k.startsWith('tree_') && !k.startsWith('deco_') && !k.startsWith('bldg_') && !k.startsWith('ani_');
    return true;
  });

  const craftedEntries = Object.entries(ranch.craftedItems ?? {}).filter(([, qty]) => qty > 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide sq-shop-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '7px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/assets/ui/ui_storage.png" alt="" style={{ width: 28, height: 28 }} />
            <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 19 }}>
              {tab === 'collections' ? 'Коллекции' : tab === 'gifts' ? 'Подарки' : 'Склад'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <img src="/assets/ui/sq/icon_search.png" alt="" style={{ width: 18, height: 18, position: 'absolute', left: 6, pointerEvents: 'none' }} />
              <input
                type="text"
                className="sq-search"
                style={{ paddingLeft: 26 }}
                placeholder="Поиск..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button className="sq-close-x-btn" onClick={onClose}>
              <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
            </button>
          </div>
        </div>

        {/* Wishlist 5 pentagonal slots (matches ui_help/009, 010, 012 exactly!) */}
        <div className="sq-wishlist-bar">
          <span>Список желаний:</span>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="sq-wish-pent" title="Слот желаний для соседей" />
          ))}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            {[
              ['storage', 'Склад'],
              ['collections', 'Коллекции'],
              ['gifts', `Подарки (${ranch.pendingGifts.length})`],
            ].map(([id, label]) => (
              <button
                key={id}
                className={`sq-subtab-btn ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'storage' && (
          <div className="sq-subtab-row" style={{ justifyContent: 'center' }}>
            {([
              ['all', 'Всё'],
              ['trees', 'Деревья'],
              ['decor', 'Декор'],
              ['animals', 'Животные'],
              ['other', 'Прочее'],
              ['energy', 'Энергия'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                className={`sq-subtab-btn ${storageSub === id ? 'active' : ''}`}
                onClick={() => setStorageSub(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className={`modal-body ${tab === 'collections' ? 'sq-shop-scroll' : 'sq-crate-body'}`}>
          {tab === 'collections' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="sq-col-bar">
                <strong style={{ fontSize: 13 }}>Бонус дня за коллекции (+1 💵):</strong>
                <div className="sq-col-progress">
                  <div className="sq-col-progress-fill" style={{ width: `${dailyPct}%` }} />
                  <span>{dailyCount} / {dailyTarget}</span>
                </div>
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
                        Обменять (+{col.reward.coins} монет{col.reward.bucks ? ` +${col.reward.bucks} 💵` : ''})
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

          {tab === 'storage' && storageSub === 'energy' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
              {/* Direct raw food-to-energy conversion */}
              {(() => {
                const maxFoodSteps = Math.floor(ranch.resources.food / 5);
                const sel = getQty('_raw_food', Math.max(1, maxFoodSteps));
                return (
                  <div className="sq-card">
                    <div className="sq-card-title">Фрукты и еда</div>
                    <div className="sq-card-icon"><img src="/assets/ui/hud_food.png" alt="Еда" /></div>
                    <div className="sq-card-stats">Запас: {ranch.resources.food}<br />5 еды = +1⚡</div>
                    <div className="sq-qty-stepper">
                      <button onClick={() => setQty('_raw_food', sel - 1, Math.max(1, maxFoodSteps))}>◀</button>
                      <span>{sel}</span>
                      <button onClick={() => setQty('_raw_food', sel + 1, Math.max(1, maxFoodSteps))}>▶</button>
                    </div>
                    <button
                      className="btn-green"
                      style={{ width: '100%', fontSize: 12.5, padding: '6px 8px' }}
                      disabled={maxFoodSteps < 1}
                      onClick={() => onEatFoodAmount(sel * 5)}
                    >
                      Использовать (+{sel}⚡)
                    </button>
                  </div>
                );
              })()}

              {/* Authentic Breakfast / Lunch / Dinner / Snack / Cake meals (ui_help/009.jpg!) */}
              {MEAL_ITEMS.map((m) => {
                const stock = ranch.meals?.[m.id] ?? 0;
                const sel = getQty(`meal_${m.id}`, Math.max(1, stock));
                return (
                  <div key={m.id} className="sq-card">
                    <div className="sq-card-title">{m.name}</div>
                    <div className="sq-card-icon"><img src={m.icon} alt={m.name} /></div>
                    <div className="sq-card-stats">Есть: ×{stock}<br />+{m.energy}⚡ за шт.</div>
                    <div className="sq-qty-stepper">
                      <button onClick={() => setQty(`meal_${m.id}`, sel - 1, Math.max(1, stock))}>◀</button>
                      <span>{stock > 0 ? sel : 0}</span>
                      <button onClick={() => setQty(`meal_${m.id}`, sel + 1, Math.max(1, stock))}>▶</button>
                    </div>
                    <button
                      className="btn-green"
                      style={{ width: '100%', fontSize: 12.5, padding: '6px 8px' }}
                      disabled={stock < 1}
                      onClick={() => onUseMeal(m.id, sel)}
                    >
                      Использовать
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'storage' && storageSub !== 'energy' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {invEntries.length > 0 && (
                <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(144px, 1fr))' }}>
                  {invEntries.map(([key, qty]) => {
                    if (key.startsWith('ani_')) {
                      const id = key.slice(4); const def = ANIMAL_BY_ID[id];
                      return (
                        <div key={key} className="sq-card">
                          <div className="sq-card-title">{def?.name ?? id}</div>
                          <div className="sq-card-icon"><img src={def?.icon ?? `/assets/icons/ani_${id}.png`} alt={def?.name ?? id} /></div>
                          <div className="sq-card-stats">На складе: ×{qty}</div>
                          <button className="btn-green" style={{ width: '100%', fontSize: 12.5 }} onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'animal', itemId: id, sizeW: 1, sizeH: 1, source: 'storage' }); onClose(); }}>
                            Поставить
                          </button>
                        </div>
                      );
                    }
                    if (key.startsWith('tree_')) {
                      const id = key.slice(5); const def = TREE_BY_ID[id];
                      return (
                        <div key={key} className="sq-card">
                          <div className="sq-card-title">{def?.name ?? id}</div>
                          <div className="sq-card-icon"><img src={def?.icon ?? `/assets/icons/tree_${id}.png`} alt={def?.name ?? id} /></div>
                          <div className="sq-card-stats">На складе: ×{qty}</div>
                          <button className="btn-green" style={{ width: '100%', fontSize: 12.5 }} onClick={() => { onStartPlacement({ kind: 'tree', entityType: 'tree', itemId: id, sizeW: 1, sizeH: 1, source: 'storage' }); onClose(); }}>
                            Посадить
                          </button>
                        </div>
                      );
                    }
                    if (key.startsWith('deco_') || key.startsWith('bldg_')) {
                      const isBldg = key.startsWith('bldg_');
                      const id = key.slice(5);
                      const def = isBldg ? BUILDING_BY_ID[id] : DECORATION_BY_ID[id];
                      return (
                        <div key={key} className="sq-card">
                          <div className="sq-card-title">{def?.name ?? id}</div>
                          <div className="sq-card-icon">
                            {isBldg ? (
                              <img src={(def as any)?.icon ?? `/assets/icons/bldg_${id}.png`} alt={def?.name ?? id} />
                            ) : (def as any)?.sprite ? (
                              <img src={(def as any).sprite.startsWith('vk/') ? `/assets/${(def as any).sprite}.png` : `/assets/orig/${(def as any).sprite}.png`} alt={def?.name ?? id} />
                            ) : (
                              <img src="/assets/ui/sq/mat_plane.png" alt="" />
                            )}
                          </div>
                          <div className="sq-card-stats">На складе: ×{qty}</div>
                          <button className="btn-green" style={{ width: '100%', fontSize: 12.5 }} onClick={() => { onStartPlacement({ kind: 'entity', entityType: isBldg ? 'building' : 'decoration', itemId: id, sizeW: def?.sizeW ?? 1, sizeH: def?.sizeH ?? 1, source: 'storage' }); onClose(); }}>
                            Поставить
                          </button>
                        </div>
                      );
                    }
                    const cropId = key.startsWith('crop_') ? key.slice(5) : '';
                    const crop = CROP_BY_ID[cropId];
                    const unitPrice = crop ? Math.round(crop.coinYield * 0.65) : 35;
                    const sel = getQty(key, qty);
                    const title = crop?.name ?? ({
                      prod_egg: 'Яйца', prod_wool: 'Шерсть', prod_truffle: 'Трюфели', prod_cheese: 'Козий сыр',
                      prod_milk: 'Молоко', prod_horseshoe: 'Подкова удачи', prod_feather: 'Перья', prod_peacock: 'Перо павлина',
                      prod_down: 'Пух', prod_fur: 'Кроличий мех', prod_duckegg: 'Утиные яйца', prod_horn: 'Рог быка', prod_alpaca: 'Шерсть альпака',
                    } as Record<string, string>)[key] ?? key;

                    return (
                      <div key={key} className="sq-card">
                        <div className="sq-card-title">{title}</div>
                        <div className="sq-card-icon">{crop?.icon ? <img src={crop.icon} alt={title} /> : <img src="/assets/ui/ui_storage.png" alt="" />}</div>
                        <div className="sq-card-stats">Запас: ×{qty}</div>
                        <div className="sq-qty-stepper">
                          <button onClick={() => setQty(key, sel - 1, qty)}>◀</button>
                          <span>{sel}</span>
                          <button onClick={() => setQty(key, sel + 1, qty)}>▶</button>
                        </div>
                        <button className="btn-gold" style={{ width: '100%', fontSize: 11.5, padding: '5px 6px' }} onClick={() => onSellInventoryItem(key, sel, unitPrice)}>
                          Продать (+{sel * unitPrice})
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {(storageSub === 'all' || storageSub === 'other') && (
                <div>
                  <div style={{ fontWeight: 900, color: '#fff6dc', textShadow: '0 1px 2px #000', marginBottom: 8 }}>Стройматериалы</div>
                  <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(126px, 1fr))' }}>
                    {MATERIALS.map((m) => (
                      <div key={m.id} className="sq-card">
                        <div className="sq-card-title">{m.name}</div>
                        <div className="sq-card-icon" style={{ height: 56 }}>{m.img ? <img src={m.img} alt={m.name} /> : m.icon}</div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: '#5c3412' }}>×{ranch.materials[m.id] ?? 0}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {craftedEntries.length > 0 && (storageSub === 'all' || storageSub === 'other') && (
                <div>
                  <div style={{ fontWeight: 900, color: '#fff6dc', textShadow: '0 1px 2px #000', marginBottom: 8 }}>Изделия из мастерских</div>
                  <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(126px, 1fr))' }}>
                    {craftedEntries.map(([id, qty]) => {
                      const meta = CRAFTED_META[id];
                      return (
                        <div key={id} className="sq-card">
                          <div className="sq-card-title">{meta?.name ?? id}</div>
                          <div className="sq-card-icon" style={{ height: 56 }}><img src={meta?.icon ?? '/assets/ui/ui_storage.png'} alt="" /></div>
                          <div style={{ fontSize: 18, fontWeight: 900, color: '#5c3412' }}>×{qty}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'gifts' && (
            <div>
              {ranch.pendingGifts.length > 0 && (
                <div style={{ textAlign: 'right', marginBottom: 10 }}>
                  <button className="btn-green" onClick={onClaimAllGifts}>Принять все подарки ({ranch.pendingGifts.length})</button>
                </div>
              )}
              {ranch.pendingGifts.length === 0 ? (
                <div className="sq-card" style={{ padding: 20, fontWeight: 800 }}>Новых подарков нет. Заходи к соседям внизу экрана!</div>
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
