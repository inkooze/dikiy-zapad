import React, { useMemo, useState } from 'react';
import {
  ANIMALS,
  AVATAR_OUTFITS,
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
  onBuyOutfit: (outfitId: string) => void;
  onExpand: () => void;
}

const SHOP_TABS = [
  { id: 'new', icon: '/assets/ui/sq/tab_new.png', label: 'Новинки' },
  { id: 'extras', icon: '/assets/ui/sq/tab_extra.png', label: 'Экстра' },
  { id: 'crops', icon: '/assets/ui/sq/tab_crops.png', label: 'Культуры' },
  { id: 'trees', icon: '/assets/ui/sq/tab_trees.png', label: 'Деревья' },
  { id: 'buildings', icon: '/assets/ui/sq/tab_buildings.png', label: 'Строения' },
  { id: 'decor', icon: '/assets/ui/sq/tab_decor.png', label: 'Декор' },
  { id: 'clothes', icon: '/assets/ui/sq/tab_clothes.png', label: 'Одежда' },
  { id: 'animals', icon: '/assets/ui/sq/tab_animals.png', label: 'Животные' },
  { id: 'energy', icon: '/assets/ui/sq/tab_energy.png', label: 'Энергия и земли' },
];

export const MarketModal: React.FC<MarketModalProps> = ({
  ranch,
  initialTab = 'crops',
  onClose,
  onOpenStorage,
  onStartPlacement,
  onBuyMaterial,
  onBuyPotion,
  onBuyExtra,
  onBuyOutfit,
  onExpand,
}) => {
  const norm =
    initialTab === 'seeds' ? 'crops' : initialTab === 'materials' || initialTab === 'expansion' ? 'energy' : initialTab;
  const [tab, setTab] = useState(norm);
  const [bldgSub, setBldgSub] = useState<'all' | 'pens' | 'workshops' | 'other'>('all');
  const [query, setQuery] = useState('');
  const [hoverTip, setHoverTip] = useState('Наведи на карточку, чтобы увидеть подробности!');
  const lvl = ranch.resources.level;

  const q = query.trim().toLowerCase();
  const match = (name: string) => !q || name.toLowerCase().includes(q);
  const nextExpansion = EXPANSIONS.find((e) => e.tier === ranch.unlockedTier + 1);

  const filteredCrops = useMemo(() => CROPS.filter((c) => match(c.name)), [q]);
  const filteredTrees = useMemo(() => TREES.filter((t) => match(t.name)), [q]);
  const filteredAnimals = useMemo(() => ANIMALS.filter((a) => match(a.name)), [q]);
  const filteredBuildings = useMemo(() => {
    return BUILDINGS.filter((b) => {
      if (!match(b.name) && !match(b.shortDesc)) return false;
      if (bldgSub === 'pens') return ['sheepfarm', 'zooshop', 'pond'].includes(b.id);
      if (bldgSub === 'workshops') return ['povozka', 'ambar', 'pekarnya', 'taverna', 'magazin', 'lachuga', 'kuznitsa', 'beekeeper', 'workshop'].includes(b.id);
      if (bldgSub === 'other') return !['sheepfarm', 'zooshop', 'pond', 'povozka', 'ambar', 'pekarnya', 'taverna', 'magazin', 'lachuga', 'kuznitsa', 'beekeeper', 'workshop'].includes(b.id);
      return true;
    });
  }, [q, bldgSub]);
  const filteredDecor = useMemo(() => DECORATIONS.filter((d) => d.category !== 'statue' && match(d.name)), [q]);
  const unlockedOutfits = ranch.unlockedOutfits ?? ['cowboy_classic', 'cowgirl_classic'];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide sq-shop-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '7px 14px' }}>
          <div className="sq-shop-topbar">
            <img src="/assets/ui/ui_shop.png" alt="" style={{ width: 28, height: 28 }} />
            <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>Магазин</span>
            <span className="sq-hud-bar" style={{ minWidth: 88, height: 26, fontSize: 12.5 }}>
              <img src="/assets/ui/hud_coins.png" alt="" className="sq-hud-overflow-icon" style={{ width: 22, height: 22 }} />
              {ranch.resources.coins.toLocaleString('ru-RU')}
            </span>
            <button className="btn-wood" style={{ padding: '3px 10px', fontSize: 12 }} onClick={() => { onClose(); onOpenStorage(); }}>
              Склад
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <img src="/assets/ui/sq/icon_search.png" alt="" style={{ width: 20, height: 20, position: 'absolute', left: 6, pointerEvents: 'none' }} />
              <input
                type="text"
                className="sq-search"
                style={{ paddingLeft: 28 }}
                placeholder="Поиск..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button className="sq-close-x-btn" onClick={onClose} title="Закрыть">
              <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
            </button>
          </div>
        </div>

        {/* ALL 9 REAL ORIGINAL SQ SHOP ICON TABS (magazin/002.jpg!) */}
        <div className="sq-shop-icon-tabs">
          {SHOP_TABS.map((t) => (
            <button
              key={t.id}
              className={`sq-icon-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
              title={t.label}
            >
              <img src={t.icon} alt={t.label} />
            </button>
          ))}
        </div>

        {tab === 'buildings' && (
          <div className="sq-subtab-row">
            {([
              ['all', 'Все'],
              ['pens', 'Загоны'],
              ['workshops', 'Мастерские'],
              ['other', 'Другие'],
            ] as const).map(([id, lbl]) => (
              <button key={id} className={`sq-subtab-btn ${bldgSub === id ? 'active' : ''}`} onClick={() => setBldgSub(id)}>
                {lbl}
              </button>
            ))}
          </div>
        )}

        <div className="modal-body sq-plank-body">
          {tab === 'new' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))' }}>
              {BUILDINGS.filter((b) => ['workshop', 'ranger', 'pekarnya', 'atelier', 'academy', 'ranch'].includes(b.id)).map((b) => {
                const locked = lvl < b.levelReq;
                const canAfford = ranch.resources.coins >= b.coinCost && ranch.resources.wood >= b.woodCost;
                return (
                  <div key={b.id} className={`sq-card ${locked ? 'locked' : ''}`} onMouseEnter={() => setHoverTip(`${b.name}: ${b.shortDesc}`)}>
                    <div className="sq-card-title">{b.name}</div>
                    <div className="sq-card-icon"><img src={b.icon ?? `/assets/icons/bldg_${b.id}.png`} alt={b.name} /></div>
                    <div className="sq-card-stats">{b.perkText}</div>
                    <div className="sq-card-price">
                      <span><img src="/assets/ui/hud_coins.png" alt="" /> {b.coinCost}</span>
                      <span><img src="/assets/ui/hud_wood.png" alt="" /> {b.woodCost}</span>
                    </div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={locked || !canAfford} onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'building', itemId: b.id, sizeW: b.sizeW, sizeH: b.sizeH, source: 'shop' }); onClose(); }}>
                      {locked ? `С ${b.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'crops' && (
            <div>
              <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff9e6', border: '2px solid #8c5a2b', borderRadius: 10, padding: '6px 12px' }}>
                <span style={{ fontWeight: 800, fontSize: 12.5 }}>Вскопать пустую грядку (15 монет + 1⚡)</span>
                <button className="btn-blue" style={{ fontSize: 12, padding: '4px 12px' }} onClick={() => { onStartPlacement({ kind: 'plow', itemId: 'plot', sizeW: 1, sizeH: 1 }); onClose(); }}>
                  Вскопать
                </button>
              </div>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))' }}>
                {filteredCrops.map((c) => {
                  const locked = lvl < c.levelReq;
                  const canAfford = ranch.resources.coins >= c.seedCost;
                  const growSec = getEffectiveGrowSec(c.id, ranch.speedMode, ranch.weather);
                  return (
                    <div
                      key={c.id}
                      className={`sq-card ${locked ? 'locked' : ''}`}
                      onMouseEnter={() => setHoverTip(`${c.name}: при сборе +${c.xpYield} XP, +${c.foodYield} еды и +${c.coinYield} монет`)}
                    >
                      <div className="sq-card-title">{c.name}</div>
                      <div className="sq-card-icon"><img src={c.icon ?? `/assets/icons/crop_${c.id}.png`} alt={c.name} /></div>
                      <div className="sq-card-stats">
                        Урожай: {formatDuration(growSec)}<br />
                        Монеты: +{c.coinYield}<br />
                        Опыт: +{c.xpYield} • Еда: +{c.foodYield}
                      </div>
                      <div className="sq-card-price"><span><img src="/assets/ui/hud_coins.png" alt="" /> {c.seedCost}</span></div>
                      <button className="btn-blue" style={{ width: '100%' }} disabled={locked || !canAfford} onClick={() => { onStartPlacement({ kind: 'crop', itemId: c.id, sizeW: 1, sizeH: 1 }); onClose(); }}>
                        {locked ? `С ${c.levelReq} ур.` : 'Купить'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'trees' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))' }}>
              {filteredTrees.map((t) => {
                const locked = lvl < t.levelReq;
                const canAfford = ranch.resources.coins >= t.coinCost;
                const harvSec = getEffectiveTreeHarvestSec(t.id, ranch.speedMode);
                return (
                  <div
                    key={t.id}
                    className={`sq-card ${locked ? 'locked' : ''}`}
                    onMouseEnter={() => setHoverTip(`${t.name}: многоразовое плодовое дерево (+${t.foodYield} еды каждые ${formatDuration(harvSec)})`)}
                  >
                    <div className="sq-card-title">{t.name}</div>
                    <div className="sq-card-icon"><img src={t.icon} alt={t.name} /></div>
                    <div className="sq-card-stats">
                      Урожай: {formatDuration(harvSec)}<br />
                      Опыт: +{t.xpYield} • Еда: +{t.foodYield}<br />
                      Монеты: +{t.coinYield}
                    </div>
                    <div className="sq-card-price"><span><img src="/assets/ui/hud_coins.png" alt="" /> {t.coinCost}</span></div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={locked || !canAfford} onClick={() => { onStartPlacement({ kind: 'tree', entityType: 'tree', itemId: t.id, sizeW: 1, sizeH: 1, source: 'shop' }); onClose(); }}>
                      {locked ? `С ${t.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'animals' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))' }}>
              {filteredAnimals.map((a) => {
                const locked = lvl < a.levelReq;
                const canAfford = ranch.resources.coins >= a.coinCost;
                return (
                  <div
                    key={a.id}
                    className={`sq-card ${locked ? 'locked' : ''}`}
                    onMouseEnter={() => setHoverTip(`${a.name}: ${a.feedsToAdult} кормлений до взрослого. Приносит: ${a.productName}.`)}
                  >
                    <div className="sq-card-title">{a.name}</div>
                    <div className="sq-card-icon"><img src={a.icon ?? `/assets/icons/ani_${a.id}.png`} alt={a.name} /></div>
                    <div className="sq-card-stats">
                      {a.productName}<br />
                      Монеты: +{a.coinYield} • Опыт: +{a.xpYield}<br />
                      {a.feedsToAdult} кормлений
                    </div>
                    <div className="sq-card-price"><span><img src="/assets/ui/hud_coins.png" alt="" /> {a.coinCost}</span></div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={locked || !canAfford} onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'animal', itemId: a.id, sizeW: 1, sizeH: 1, source: 'shop' }); onClose(); }}>
                      {locked ? `С ${a.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'buildings' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))' }}>
              {filteredBuildings.map((b) => {
                const locked = lvl < b.levelReq;
                const canAfford = ranch.resources.coins >= b.coinCost && ranch.resources.wood >= b.woodCost;
                return (
                  <div
                    key={b.id}
                    className={`sq-card ${locked ? 'locked' : ''}`}
                    onMouseEnter={() => setHoverTip(`${b.name} (${b.sizeW}×${b.sizeH}): ${b.shortDesc}`)}
                  >
                    <div className="sq-card-title">{b.name}</div>
                    <div className="sq-card-icon"><img src={b.icon ?? `/assets/icons/bldg_${b.id}.png`} alt={b.name} /></div>
                    <div className="sq-card-stats" style={{ minHeight: 40 }}>{b.sizeW}×{b.sizeH} • Опыт: +{b.dailyIncome.xp}<br />{b.perkText}</div>
                    <div className="sq-card-price">
                      <span><img src="/assets/ui/hud_coins.png" alt="" /> {b.coinCost}</span>
                      <span><img src="/assets/ui/hud_wood.png" alt="" /> {b.woodCost}</span>
                    </div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={locked || !canAfford} onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'building', itemId: b.id, sizeW: b.sizeW, sizeH: b.sizeH, source: 'shop' }); onClose(); }}>
                      {locked ? `С ${b.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'decor' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(134px, 1fr))' }}>
              {filteredDecor.map((d) => {
                const locked = lvl < d.levelReq;
                const canAfford = ranch.resources.coins >= d.coinCost;
                return (
                  <div key={d.id} className={`sq-card ${locked ? 'locked' : ''}`} onMouseEnter={() => setHoverTip(`${d.name}: украшает ранчо и даёт +${d.xpBonus} XP`)}>
                    <div className="sq-card-title">{d.name}</div>
                    <div className="sq-card-icon">
                      {d.sprite ? (
                        <img src={d.sprite.startsWith('vk/') ? `/assets/${d.sprite}.png` : `/assets/orig/${d.sprite}.png`} alt={d.name} />
                      ) : d.isPath ? (
                        <img src="/assets/orig/tile_cobble.png" alt={d.name} />
                      ) : (
                        <img src="/assets/ui/sq/mat_plane.png" alt={d.name} />
                      )}
                    </div>
                    <div className="sq-card-stats">{d.seasonTag === 'winter' ? '❄️ Зима • ' : ''}Опыт: +{d.xpBonus}</div>
                    <div className="sq-card-price"><span><img src="/assets/ui/hud_coins.png" alt="" /> {d.coinCost}</span></div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={locked || !canAfford} onClick={() => { onStartPlacement({ kind: 'entity', entityType: 'decoration', itemId: d.id, sizeW: d.sizeW, sizeH: d.sizeH, source: 'shop' }); onClose(); }}>
                      {locked ? `С ${d.levelReq} ур.` : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'clothes' && (
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
              {AVATAR_OUTFITS.map((o) => {
                const owned = unlockedOutfits.includes(o.id);
                const equipped = (ranch.equippedOutfit ?? (ranch.avatarGender === 'cowgirl' ? 'cowgirl_classic' : 'cowboy_classic')) === o.id;
                return (
                  <div key={o.id} className="sq-card" onMouseEnter={() => setHoverTip(`${o.name}: ${o.desc}`)}>
                    <div className="sq-card-title">{o.name}</div>
                    <div className="sq-card-icon">
                      <img src={`/assets/${o.sprite}.png`} alt={o.name} style={{ filter: o.filter }} />
                    </div>
                    <div className="sq-card-stats">{o.gender === 'cowboy' ? 'Ковбой' : 'Ковгёрл'}</div>
                    <div className="sq-card-price">
                      {owned ? <span style={{ color: '#2f9b1a' }}>В гардеробе</span> : <span><img src="/assets/ui/hud_coins.png" alt="" /> {o.coinCost}</span>}
                    </div>
                    <button
                      className={equipped ? 'btn-green' : 'btn-blue'}
                      style={{ width: '100%' }}
                      disabled={equipped || (!owned && ranch.resources.coins < o.coinCost)}
                      onClick={() => onBuyOutfit(o.id)}
                    >
                      {equipped ? 'Надето ✓' : owned ? 'Надеть' : 'Купить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'extras' && (
            <div>
              <div style={{ fontWeight: 900, color: '#fff6dc', textShadow: '0 1px 2px #000', marginBottom: 8 }}>Зелья-усилители (Дом пчеловода)</div>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', marginBottom: 14 }}>
                {POTIONS.map((p) => (
                  <div key={p.id} className="sq-card" onMouseEnter={() => setHoverTip(`${p.name}: ${p.desc}`)}>
                    <div className="sq-card-title">{p.name}</div>
                    <div className="sq-card-icon"><img src={p.icon} alt={p.name} /></div>
                    <div className="sq-card-stats">Есть: ×{ranch.boosts?.[p.id] ?? 0}</div>
                    <div className="sq-card-price"><img src="/assets/ui/hud_coins.png" alt="" /> {p.coinPrice}</div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={ranch.resources.coins < p.coinPrice} onClick={() => onBuyPotion(p.id)}>
                      Купить
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ fontWeight: 900, color: '#fff6dc', textShadow: '0 1px 2px #000', marginBottom: 8 }}>Стройматериалы</div>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))' }}>
                {MATERIALS.map((m) => (
                  <div key={m.id} className="sq-card" onMouseEnter={() => setHoverTip(`${m.name}: ${m.sourceHint}`)}>
                    <div className="sq-card-title">{m.name}</div>
                    <div className="sq-card-icon">{m.img ? <img src={m.img} alt={m.name} /> : m.icon}</div>
                    <div className="sq-card-stats">На складе: ×{ranch.materials[m.id] ?? 0}</div>
                    <div className="sq-card-price"><img src="/assets/ui/hud_coins.png" alt="" /> {m.coinPrice}</div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={ranch.resources.coins < m.coinPrice} onClick={() => onBuyMaterial(m.id)}>
                      Купить
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'energy' && (
            <div>
              <div style={{ fontWeight: 900, color: '#fff6dc', textShadow: '0 1px 2px #000', marginBottom: 8 }}>Энергия и усиления</div>
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', marginBottom: 14 }}>
                {SHOP_EXTRAS.map((ex) => (
                  <div key={ex.id} className="sq-card" onMouseEnter={() => setHoverTip(`${ex.name}: ${ex.desc}`)}>
                    <div className="sq-card-title">{ex.name}</div>
                    <div className="sq-card-icon">
                      <img src={ex.id === 'energy_pack' ? '/assets/ui/sq/food_dinner.png' : ex.id === 'ham' ? '/assets/ui/hud_energy.png' : ex.id === 'revive' ? '/assets/ui/sq/tab_crops.png' : '/assets/ui/sq/tab_animals.png'} alt={ex.name} />
                    </div>
                    <div className="sq-card-stats">{ex.desc}</div>
                    <div className="sq-card-price"><img src="/assets/ui/hud_coins.png" alt="" /> {ex.coinPrice}</div>
                    <button className="btn-blue" style={{ width: '100%' }} disabled={ranch.resources.coins < ex.coinPrice} onClick={() => onBuyExtra(ex.id)}>
                      Купить
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ fontWeight: 900, color: '#fff6dc', textShadow: '0 1px 2px #000', marginBottom: 8 }}>
                Расширение ранчо (сейчас {ranch.mapSize}×{ranch.mapSize})
              </div>
              {nextExpansion ? (
                <div className="sq-card" style={{ maxWidth: 340, margin: '0 auto', padding: 14 }}>
                  <div className="sq-card-title" style={{ fontSize: 14 }}>{nextExpansion.name}</div>
                  <div className="sq-card-stats" style={{ minHeight: 0 }}>Требуется уровень: {nextExpansion.levelReq} (сейчас {lvl})</div>
                  <div className="sq-card-price" style={{ fontSize: 15, marginBottom: 6 }}>
                    <span><img src="/assets/ui/hud_coins.png" alt="" /> {nextExpansion.coinCost}</span>
                    <span><img src="/assets/ui/hud_wood.png" alt="" /> {nextExpansion.woodCost}</span>
                  </div>
                  <button
                    className="btn-blue"
                    style={{ width: '100%', padding: '8px 16px' }}
                    disabled={lvl < nextExpansion.levelReq || ranch.resources.coins < nextExpansion.coinCost || ranch.resources.wood < nextExpansion.woodCost}
                    onClick={onExpand}
                  >
                    Расширить территорию!
                  </button>
                </div>
              ) : (
                <div className="sq-card" style={{ color: '#2f9b1a', fontWeight: 900 }}>Все земли фронтира уже открыты!</div>
              )}
            </div>
          )}
        </div>

        {/* Authentic Light-Blue Speech Tooltip Footer */}
        <div className="sq-tooltip-footer">{hoverTip}</div>
      </div>
    </div>
  );
};
