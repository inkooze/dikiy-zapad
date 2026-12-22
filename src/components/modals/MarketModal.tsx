import React, { useMemo, useState } from 'react';
import {
  ANIMALS,
  BUILDINGS,
  CROPS,
  DECORATIONS,
  EXPANSIONS,
  MATERIALS,
  POTIONS,
  SHOP_EXTRAS,
  TREES,
  formatDuration,
  getEffectiveGrowSec,
  getEffectiveTreeHarvestSec,
} from '../../game/catalog';
import type { PlacementMode, RanchState } from '../../game/types';

interface MarketModalProps {
  ranch: RanchState;
  initialTab?: string;
  onClose: () => void;
  onOpenStorage: () => void;
  onStartPlacement: (p: PlacementMode) => void;
  onBuyMaterial: (matId: string) => void;
  onBuyPotion: (potionId: string) => void;
  onBuyExtra: (extraId: string) => void;
  onExpand: () => void;
}

export const MarketModal: React.FC<MarketModalProps> = ({
  ranch,
  initialTab = 'crops',
  onClose,
  onOpenStorage,
  onStartPlacement,
  onBuyMaterial,
  onBuyPotion,
  onBuyExtra,
  onExpand,
}) => {
  const normalizedInit =
    initialTab === 'seeds' ? 'crops' : initialTab === 'buildings' ? 'buildings' : initialTab;
  const [tab, setTab] = useState(normalizedInit);
  const [query, setQuery] = useState('');
  const lvl = ranch.resources.level;

  const tabs = [
    { id: 'crops', label: 'Культуры' },
    { id: 'trees', label: 'Деревья' },
    { id: 'animals', label: 'Животные' },
    { id: 'buildings', label: 'Строения' },
    { id: 'decor', label: 'Декор' },
    { id: 'extras', label: 'Экстра' },
    { id: 'materials', label: 'Материалы' },
    { id: 'expansion', label: 'Расширение' },
  ];

  const q = query.trim().toLowerCase();
  const match = (name: string) => !q || name.toLowerCase().includes(q);
  const nextExpansion = EXPANSIONS.find((e) => e.tier === ranch.unlockedTier + 1);

  const filteredCrops = useMemo(() => CROPS.filter((c) => match(c.name)), [q]);
  const filteredTrees = useMemo(() => TREES.filter((t) => match(t.name)), [q]);
  const filteredAnimals = useMemo(() => ANIMALS.filter((a) => match(a.name)), [q]);
  const filteredBuildings = useMemo(() => BUILDINGS.filter((b) => match(b.name) || match(b.shortDesc)), [q]);
  const filteredDecor = useMemo(
    () => DECORATIONS.filter((d) => d.category !== 'statue' && match(d.name)),
    [q]
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="sq-shop-topbar">
            <img src="/assets/ui/ui_shop.png" alt="" style={{ width: 28, height: 28 }} />
            <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>Магазин</span>
            <span className="wood-bar" style={{ minWidth: 80, height: 26, fontSize: 12.5 }}>
              <img src="/assets/ui/hud_coins.png" alt="" style={{ width: 18, height: 18 }} />
              {ranch.resources.coins.toLocaleString('ru-RU')}
            </span>
            <button className="btn-wood" style={{ padding: '3px 10px', fontSize: 12 }} onClick={() => { onClose(); onOpenStorage(); }}>
              Склад
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="text"
              className="sq-search"
              placeholder="Поиск..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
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
          {tab === 'crops' && (
            <div>
              <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff9e6', border: '2px solid #c59b52', borderRadius: 10, padding: '6px 12px' }}>
                <span style={{ fontWeight: 800, fontSize: 12.5 }}>🟫 Вскопать пустую грядку (15 монет + 1⚡)</span>
                <button className="btn-blue" style={{ fontSize: 12, padding: '4px 12px' }} onClick={() => { onStartPlacement({ kind: 'plow', itemId: 'plot', sizeW: 1, sizeH: 1 }); onClose(); }}>
                  Вскопать
                </button>
              </div>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))' }}>
                {filteredCrops.map((c) => {
                  const locked = lvl < c.levelReq;
                  const canAfford = ranch.resources.coins >= c.seedCost;
                  const growSec = getEffectiveGrowSec(c.id, ranch.speedMode, ranch.weather);
                  return (
                    <div key={c.id} className={`sq-card ${locked ? 'locked' : ''}`}>
                      <div className="sq-card-title">{c.name}</div>
                      <div className="sq-card-icon">
                        <img src={c.icon ?? `/assets/icons/crop_${c.id}.png`} alt={c.name} />
                      </div>
                      <div className="sq-card-stats">
                        Урожай: {formatDuration(growSec)}<br />
                        Монеты: +{c.coinYield}<br />
                        Опыт: +{c.xpYield} • Еда: +{c.foodYield}
                      </div>
                      <div className="sq-card-price">
                        <span><img src="/assets/ui/hud_coins.png" alt="" /> {c.seedCost}</span>
                      </div>
                      <button
                        className="btn-blue"
                        style={{ width: '100%' }}
                        disabled={locked || !canAfford}
                        onClick={() => { onStartPlacement({ kind: 'crop', itemId: c.id, sizeW: 1, sizeH: 1 }); onClose(); }}
                      >
                        {locked ? `С ${c.levelReq} ур.` : 'Купить'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'trees' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))' }}>
              {filteredTrees.map((t) => {
                const locked = lvl < t.levelReq;
                const canAfford = ranch.resources.coins >= t.coinCost;
                const harvSec = getEffectiveTreeHarvestSec(t.id, ranch.speedMode);
                return (
                  <div key={t.id} className={`sq-card ${locked ? 'locked' : ''}`}>
                    <div className="sq-card-title">{t.name}</div>
                    <div className="sq-card-icon">
                      <img src={t.icon} alt={t.name} />
                    </div>
                    <div className="sq-card-stats">
                      Урожай: {formatDuration(harvSec)}<br />
                      Опыт: +{t.xpYield} • Еда: +{t.foodYield}<br />
                      Монеты: +{t.coinYield}
                    </div>
                    <div className="sq-card-price">
                      <span><img src="/assets/ui/hud_coins.png" alt="" /> {t.coinCost}</span>
                    </div>
                    <button
                      className="btn-blue"
                      style={{ width: '100%' }}
                      disabled={locked || !canAfford}
                      onClick={() => { onStartPlacement({ kind: 'tree', entityType: 'tree', itemId: t.id, sizeW: 1, sizeH: 1, source: 'shop' }); onClose(); }}
                    >
                      {locked ? `С ${t.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'animals' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))' }}>
              {filteredAnimals.map((a) => {
                const locked = lvl < a.levelReq;
                const canAfford = ranch.resources.coins >= a.coinCost;
                return (
                  <div key={a.id} className={`sq-card ${locked ? 'locked' : ''}`}>
                    <div className="sq-card-title">{a.name}</div>
                    <div className="sq-card-icon">
                      <img src={a.icon ?? `/assets/icons/ani_${a.id}.png`} alt={a.name} />
                    </div>
                    <div className="sq-card-stats">
                      {a.productName}<br />
                      Монеты: +{a.coinYield} • Опыт: +{a.xpYield}<br />
                      {a.feedsToAdult} кормлений
                    </div>
                    <div className="sq-card-price">
                      <span><img src="/assets/ui/hud_coins.png" alt="" /> {a.coinCost}</span>
                    </div>
                    <button
                      className="btn-blue"
                      style={{ width: '100%' }}
                      disabled={locked || !canAfford}
                      onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'animal', itemId: a.id, sizeW: 1, sizeH: 1, source: 'shop' }); onClose(); }}
                    >
                      {locked ? `С ${a.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'buildings' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
              {filteredBuildings.map((b) => {
                const locked = lvl < b.levelReq;
                const canAfford = ranch.resources.coins >= b.coinCost && ranch.resources.wood >= b.woodCost;
                return (
                  <div key={b.id} className={`sq-card ${locked ? 'locked' : ''}`}>
                    <div className="sq-card-title">{b.name}</div>
                    <div className="sq-card-icon">
                      <img src={b.icon ?? `/assets/icons/bldg_${b.id}.png`} alt={b.name} />
                    </div>
                    <div className="sq-card-stats" style={{ minHeight: 40 }}>
                      {b.sizeW}×{b.sizeH} • Опыт: +{b.dailyIncome.xp}<br />
                      {b.perkText}
                    </div>
                    <div className="sq-card-price">
                      <span><img src="/assets/ui/hud_coins.png" alt="" /> {b.coinCost}</span>
                      <span><img src="/assets/ui/hud_wood.png" alt="" /> {b.woodCost}</span>
                    </div>
                    <button
                      className="btn-blue"
                      style={{ width: '100%' }}
                      disabled={locked || !canAfford}
                      onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'building', itemId: b.id, sizeW: b.sizeW, sizeH: b.sizeH, source: 'shop' }); onClose(); }}
                    >
                      {locked ? `С ${b.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'decor' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))' }}>
              {filteredDecor.map((d) => {
                const locked = lvl < d.levelReq;
                const canAfford = ranch.resources.coins >= d.coinCost;
                return (
                  <div key={d.id} className={`sq-card ${locked ? 'locked' : ''}`}>
                    <div className="sq-card-title">{d.name}</div>
                    <div className="sq-card-icon">
                      {d.sprite ? (
                        <img
                          src={d.sprite.startsWith('vk/') ? `/assets/${d.sprite}.png` : `/assets/orig/${d.sprite}.png`}
                          alt={d.name}
                        />
                      ) : d.isPath ? (
                        <img src="/assets/orig/tile_cobble.png" alt={d.name} />
                      ) : (
                        <span style={{ fontSize: 34 }}>🪵</span>
                      )}
                    </div>
                    <div className="sq-card-stats">
                      {d.seasonTag === 'winter' ? '❄️ Зима • ' : ''}Опыт: +{d.xpBonus}
                    </div>
                    <div className="sq-card-price">
                      <span><img src="/assets/ui/hud_coins.png" alt="" /> {d.coinCost}</span>
                    </div>
                    <button
                      className="btn-blue"
                      style={{ width: '100%' }}
                      disabled={locked || !canAfford}
                      onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'decoration', itemId: d.id, sizeW: d.sizeW, sizeH: d.sizeH, source: 'shop' }); onClose(); }}
                    >
                      {locked ? `С ${d.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'extras' && (
            <div>
              <h3 style={{ margin: '0 0 8px' }}>Зелья-усилители (Дом пчеловода)</h3>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', marginBottom: 14 }}>
                {POTIONS.map((p) => (
                  <div key={p.id} className="sq-card">
                    <div className="sq-card-title">{p.name}</div>
                    <div className="sq-card-icon"><img src={p.icon} alt={p.name} /></div>
                    <div className="sq-card-stats">{p.desc}<br />Есть: ×{ranch.boosts?.[p.id] ?? 0}</div>
                    <div className="sq-card-price"><img src="/assets/ui/hud_coins.png" alt="" /> {p.coinPrice}</div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={ranch.resources.coins < p.coinPrice} onClick={() => onBuyPotion(p.id)}>
                      Купить
                    </button>
                  </div>
                ))}
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Экстра-покупки</h3>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))' }}>
                {SHOP_EXTRAS.map((ex) => (
                  <div key={ex.id} className="sq-card">
                    <div className="sq-card-title">{ex.name}</div>
                    <div className="sq-card-icon" style={{ fontSize: 40 }}>{ex.icon}</div>
                    <div className="sq-card-stats">{ex.desc}</div>
                    <div className="sq-card-price"><img src="/assets/ui/hud_coins.png" alt="" /> {ex.coinPrice}</div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={ranch.resources.coins < ex.coinPrice} onClick={() => onBuyExtra(ex.id)}>
                      Купить
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'materials' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))' }}>
              {MATERIALS.map((m) => (
                <div key={m.id} className="sq-card">
                  <div className="sq-card-title">{m.name}</div>
                  <div className="sq-card-icon" style={{ fontSize: 40 }}>{m.icon}</div>
                  <div className="sq-card-stats">На складе: ×{ranch.materials[m.id] ?? 0}<br />{m.sourceHint}</div>
                  <div className="sq-card-price"><img src="/assets/ui/hud_coins.png" alt="" /> {m.coinPrice}</div>
                  <button className="btn-blue" style={{ width: '100%' }} disabled={ranch.resources.coins < m.coinPrice} onClick={() => onBuyMaterial(m.id)}>
                    Купить
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'expansion' && (
            <div style={{ textAlign: 'center', padding: 20 }}>
              <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 6 }}>
                Текущий размер ранчо: {ranch.mapSize}×{ranch.mapSize}
              </div>
              {nextExpansion ? (
                <div className="sq-card" style={{ maxWidth: 360, margin: '12px auto', padding: 16 }}>
                  <div className="sq-card-title" style={{ fontSize: 15 }}>{nextExpansion.name}</div>
                  <div className="sq-card-stats" style={{ minHeight: 0, margin: '8px 0' }}>
                    Требуется уровень: {nextExpansion.levelReq} (сейчас {lvl})
                  </div>
                  <div className="sq-card-price" style={{ fontSize: 15, marginBottom: 10 }}>
                    <span><img src="/assets/ui/hud_coins.png" alt="" /> {nextExpansion.coinCost}</span>
                    <span><img src="/assets/ui/hud_wood.png" alt="" /> {nextExpansion.woodCost}</span>
                  </div>
                  <button
                    className="btn-blue"
                    style={{ width: '100%', padding: '10px 18px', fontSize: 15 }}
                    disabled={lvl < nextExpansion.levelReq || ranch.resources.coins < nextExpansion.coinCost || ranch.resources.wood < nextExpansion.woodCost}
                    onClick={onExpand}
                  >
                    Расширить территорию!
                  </button>
                </div>
              ) : (
                <div style={{ fontWeight: 900, color: '#2f9b1a', fontSize: 16 }}>
                  Все земли фронтира уже открыты!
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
