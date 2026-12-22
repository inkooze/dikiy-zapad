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
        <div className="modal-header">
          <span style={{ fontFamily: 'Merriweather, Georgia, serif' }}>Строительство: {def.name}</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body sq-shop-scroll">
          <div className="sq-quest-banner" style={{ marginBottom: 12 }}>
            <div style={{ width: 82, height: 82, background: '#fffaf0', borderRadius: 12, border: '2.5px solid #ffd449', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
              <img src={def.icon ?? `/assets/icons/bldg_${def.id}.png`} alt={def.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            </div>
            <div className="sq-quest-speech">
              <strong>{def.name}</strong><br />
              {def.shortDesc}
            </div>
          </div>

          <div className={`sq-quest-row ${hitsLeft <= 0 ? 'done' : ''}`} style={{ marginBottom: 12 }}>
            <div>
              <strong>Этап 1 — Каркас:</strong> ударов {hitsDone} из {def.hitsRequired}
              <div style={{ fontSize: 11.5, color: '#6b4924' }}>Каждый удар: 2 дрова + 1⚡</div>
            </div>
            <button
              className="btn-green"
              disabled={hitsLeft <= 0 || ranch.resources.wood < 2 || ranch.resources.energy < 1}
              onClick={onHammer}
            >
              {hitsLeft <= 0 ? 'Готово ✓' : '🔨 Стукнуть!'}
            </button>
          </div>

          <div style={{ fontWeight: 900, marginBottom: 8 }}>Этап 2 — Стройматериалы:</div>
          <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))' }}>
            {Object.entries(def.materialsRequired).map(([matId, req]) => {
              const mat = MATERIAL_BY_ID[matId];
              const added = entity.materialsAdded?.[matId] ?? 0;
              const stock = ranch.materials[matId] ?? 0;
              const done = added >= req;
              return (
                <div key={matId} className="sq-card" style={{ borderColor: done ? '#2f9b1a' : '#9d7441' }}>
                  <div className="sq-card-title">{mat?.name ?? matId}</div>
                  <div className="sq-card-icon" style={{ fontSize: 36, height: 52 }}>{mat?.icon ?? '📦'}</div>
                  <div className={`sq-ribbon ${done ? 'done' : ''}`}>{added} из {req}</div>
                  <div className="sq-card-stats" style={{ minHeight: 0 }}>На складе: {stock}</div>
                  {!done && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', marginTop: 4 }}>
                      <button className="btn-green" style={{ fontSize: 11.5, padding: '4px 6px' }} disabled={stock < 1} onClick={() => onAddMaterial(matId, false)}>
                        Добавить
                      </button>
                      <button className="btn-blue" style={{ fontSize: 11.5, padding: '4px 6px' }} disabled={ranch.resources.coins < (mat?.coinPrice ?? 120)} onClick={() => onAddMaterial(matId, true)}>
                        Купить ({mat?.coinPrice ?? 120} 🪙)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center' }}>
            <button className="btn-wood" disabled={ranch.resources.bucks < 1} onClick={onFinishWithBucks}>
              Достроить сразу за 1 💵
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
