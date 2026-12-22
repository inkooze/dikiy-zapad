import React from 'react';
import { BUILDING_BY_ID, CRAFT_RECIPES } from '../../game/catalog';
import type { CraftIngredient, CraftRecipeDef, RanchState } from '../../game/types';

interface WorkshopModalProps {
  ranch: RanchState;
  buildingId: string;
  onClose: () => void;
  onCraft: (recipeId: string) => void;
  onOpenPoker?: () => void;
  onToggleSeeder?: () => void;
}

export function getIngredientHave(ranch: RanchState, ing: CraftIngredient): number {
  if (ing.kind === 'resource') {
    if (ing.id === 'wood') return ranch.resources.wood;
    if (ing.id === 'food') return ranch.resources.food;
    if (ing.id === 'coins') return ranch.resources.coins;
    if (ing.id === 'energy') return ranch.resources.energy;
  }
  if (ing.kind === 'material') return ranch.materials[ing.id] ?? 0;
  if (ing.kind === 'crafted') return ranch.craftedItems?.[ing.id] ?? 0;
  if (ing.kind === 'inventory') return ranch.inventory[ing.id] ?? 0;
  return 0;
}

function getOutputHave(ranch: RanchState, r: CraftRecipeDef): number {
  if (r.outputKind === 'crafted') return ranch.craftedItems?.[r.outputId] ?? 0;
  if (r.outputKind === 'material') return ranch.materials[r.outputId] ?? 0;
  if (r.outputKind === 'meal') return ranch.meals?.[r.outputId] ?? 0;
  if (r.outputKind === 'potion') return ranch.boosts?.[r.outputId] ?? 0;
  if (r.outputKind === 'seeder') return ranch.seederOwned ? 1 : 0;
  return 0;
}

export const WorkshopModal: React.FC<WorkshopModalProps> = ({
  ranch,
  buildingId,
  onClose,
  onCraft,
  onOpenPoker,
  onToggleSeeder,
}) => {
  const bDef = BUILDING_BY_ID[buildingId];
  const recipes = CRAFT_RECIPES.filter((r) => r.buildingId === buildingId);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame sq-shop-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '7px 14px' }}>
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 19 }}>
            Мастерская — {bDef?.name ?? buildingId}
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        {/* Exact Wishlist Bar matching traps/009.jpg & ui_help/003.jpg */}
        <div className="sq-wishlist-bar">
          <span>Список желаний:</span>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="sq-wish-pent" />
          ))}
          {buildingId === 'taverna' && onOpenPoker && (
            <button className="btn-gold" style={{ marginLeft: 'auto', padding: '4px 12px', fontSize: 12 }} onClick={() => { onClose(); onOpenPoker(); }}>
              Дикий Покер 🃏
            </button>
          )}
          {buildingId === 'workshop' && ranch.seederOwned && onToggleSeeder && (
            <button
              className={ranch.seederActive ? 'btn-green' : 'btn-wood'}
              style={{ marginLeft: 'auto', padding: '4px 12px', fontSize: 12 }}
              onClick={onToggleSeeder}
            >
              Сеялка 2×2: {ranch.seederActive ? 'ВКЛ' : 'ВЫКЛ'}
            </button>
          )}
        </div>

        <div className="modal-body sq-workshop-body">
          {recipes.length === 0 ? (
            <div className="sq-card" style={{ padding: 20, fontWeight: 800 }}>
              В этом здании пока нет рецептов крафта.
            </div>
          ) : (
            recipes.map((r) => {
              const have1 = getIngredientHave(ranch, r.ing1);
              const have2 = getIngredientHave(ranch, r.ing2);
              const ok1 = have1 >= r.ing1.qty;
              const ok2 = have2 >= r.ing2.qty;
              const alreadySeeder = r.outputKind === 'seeder' && ranch.seederOwned;
              const canCraft = ok1 && ok2 && !alreadySeeder;
              const outHave = getOutputHave(ranch, r);

              return (
                <div key={r.id} className="sq-recipe-row">
                  <div className="sq-card">
                    <div className="sq-card-title">{r.ing1.name}</div>
                    <div className="sq-card-icon" style={{ height: 58 }}>
                      <img src={r.ing1.icon ?? '/assets/ui/ui_storage.png'} alt={r.ing1.name} />
                    </div>
                    <div style={{ fontWeight: 900, fontSize: 13, color: ok1 ? '#2f9b1a' : '#b8221c' }}>
                      {have1} / {r.ing1.qty}
                    </div>
                  </div>

                  <div className="sq-recipe-op">+</div>

                  <div className="sq-card">
                    <div className="sq-card-title">{r.ing2.name}</div>
                    <div className="sq-card-icon" style={{ height: 58 }}>
                      <img src={r.ing2.icon ?? '/assets/ui/ui_storage.png'} alt={r.ing2.name} />
                    </div>
                    <div style={{ fontWeight: 900, fontSize: 13, color: ok2 ? '#2f9b1a' : '#b8221c' }}>
                      {have2} / {r.ing2.qty}
                    </div>
                  </div>

                  <div className="sq-recipe-op">=</div>

                  <div className="sq-card" style={{ borderColor: canCraft ? '#2f9b1a' : '#9d7441' }}>
                    <div className="sq-card-title">{r.outputName}</div>
                    <div className="sq-card-icon" style={{ height: 58 }}>
                      <img src={r.outputIcon} alt={r.outputName} />
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 900, color: '#4f2f12' }}>
                      +{r.outputQty} (есть: ×{outHave})
                    </div>
                    <button
                      className="btn-green"
                      style={{ width: '100%', padding: '5px 8px', fontSize: 12.5 }}
                      disabled={!canCraft}
                      onClick={() => onCraft(r.id)}
                    >
                      {alreadySeeder ? 'Собрана ✓' : 'Создать'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
