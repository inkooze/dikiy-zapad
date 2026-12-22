import React from 'react';
import { BUILDING_BY_ID, MATERIAL_BY_ID } from '../../game/catalog';
import type { RanchState, WorldEntity } from '../../game/types';

interface ConstructionModalProps {
  ranch: RanchState;
  entity: WorldEntity;
  onClose: () => void;
  onHammer: () => void;
  onAddMaterial: (matId: string, buyWithCoins: boolean) => void;
  onFinishWithBucks: () => void;
}

export const ConstructionModal: React.FC<ConstructionModalProps> = ({
  ranch,
  entity,
  onClose,
  onHammer,
  onAddMaterial,
  onFinishWithBucks,
}) => {
  const def = BUILDING_BY_ID[entity.kind];
  if (!def) return null;

  const hitsDone = entity.hitsDone ?? 0;
  const hitsLeft = Math.max(0, def.hitsRequired - hitsDone);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '7px 14px' }}>
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 19 }}>{def.name}</span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        {/* Exact Wishlist Bar from pekarnya/005.jpg & taverna/005.jpg */}
        <div className="sq-wishlist-bar">
          <span>Список желаний:</span>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="sq-wish-pent" />
          ))}
        </div>

        <div className="modal-body sq-shop-scroll">
          <div className={`sq-quest-row ${hitsLeft <= 0 ? 'done' : ''}`} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={def.icon ?? `/assets/icons/bldg_${def.id}.png`} alt={def.name} style={{ width: 52, height: 52, objectFit: 'contain' }} />
              <div>
                <strong>Этап 1 — Каркас:</strong> ударов {hitsDone} из {def.hitsRequired}
                <div style={{ fontSize: 11.5, color: '#6b4924' }}>Каждый удар: 2 дрова + 1⚡ (можно бить прямо на карте!)</div>
              </div>
            </div>
            <button
              className="btn-green"
              disabled={hitsLeft <= 0 || ranch.resources.wood < 2 || ranch.resources.energy < 1}
              onClick={onHammer}
            >
              {hitsLeft <= 0 ? 'Готово ✓' : 'Стукнуть!'}
            </button>
          </div>

          <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
            {Object.entries(def.materialsRequired).map(([matId, req]) => {
              const mat = MATERIAL_BY_ID[matId];
              const added = entity.materialsAdded?.[matId] ?? 0;
              const stock = ranch.materials[matId] ?? 0;
              const done = added >= req;
              return (
                <div key={matId} className="sq-card" style={{ borderColor: done ? '#2f9b1a' : '#9d7441' }}>
                  <div className="sq-card-title">{mat?.name ?? matId}</div>
                  <div className="sq-card-icon" style={{ height: 66 }}>
                    {mat?.img ? <img src={mat.img} alt={mat.name} /> : <span style={{ fontSize: 36 }}>{mat?.icon ?? '📦'}</span>}
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 14, color: done ? '#2f9b1a' : '#2c1708' }}>
                    {added} из {req}
                  </div>
                  <div className="sq-card-stats" style={{ minHeight: 0 }}>На складе: {stock}</div>
                  {!done && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', marginTop: 4 }}>
                      <button className="btn-green" style={{ fontSize: 11.5, padding: '5px 6px' }} disabled={stock < 1} onClick={() => onAddMaterial(matId, false)}>
                        Добавить
                      </button>
                      <button className="btn-blue" style={{ fontSize: 11.5, padding: '5px 6px' }} disabled={ranch.resources.coins < (mat?.coinPrice ?? 120)} onClick={() => onAddMaterial(matId, true)}>
                        Купить ({mat?.coinPrice ?? 120} 🪙)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center' }}>
            <button className="btn-green" style={{ fontSize: 15, padding: '9px 24px' }} disabled={ranch.resources.bucks < 1} onClick={onFinishWithBucks}>
              Построить сразу за 1 💵
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
