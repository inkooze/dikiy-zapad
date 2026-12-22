import React from 'react';
import { MATERIALS } from '../../../game/catalog';
import type { RanchState } from '../../../game/types';

interface ShedModalProps {
  ranch: RanchState;
  title?: string;
  onClose: () => void;
  onCraftMaterial: (matId: string, woodCost: number, coinCost: number) => void;
  onOpenStorage: () => void;
}

export const ShedModal: React.FC<ShedModalProps> = ({
  ranch,
  title = 'Сарай и верстак',
  onClose,
  onCraftMaterial,
  onOpenStorage,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #755331 0%, #4d351d 100%)',
            borderBottom: '3px solid #2e1f10',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            {title}
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src="/assets/vk/bldg_saray.png" alt="" style={{ width: 54, height: 48, objectFit: 'contain' }} />
              <div>
                <div style={{ fontWeight: 900, color: '#4d2b10', fontSize: 15 }}>
                  Изготовление стройматериалов на верстаке
                </div>
                <div style={{ fontSize: 12, color: '#6b4722' }}>
                  В наличии: <strong>{ranch.resources.wood} дров</strong> и <strong>{ranch.resources.coins} монет</strong>
                </div>
              </div>
            </div>
            <button className="btn-blue" onClick={() => { onClose(); onOpenStorage(); }}>
              Открыть склад
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))', gap: 8 }}>
            {MATERIALS.map((mat) => {
              const have = ranch.materials[mat.id] ?? 0;
              const woodCost = 3;
              const coinCost = Math.max(40, Math.round(mat.coinPrice * 0.6));
              const can = ranch.resources.wood >= woodCost && ranch.resources.coins >= coinCost;
              return (
                <div key={mat.id} className="sq-card" style={{ gap: 4 }}>
                  <div className="sq-card-title">{mat.name}</div>
                  {mat.img ? (
                    <img src={mat.img} alt={mat.name} style={{ width: 42, height: 42, objectFit: 'contain' }} />
                  ) : (
                    <span style={{ fontSize: 28 }}>{mat.icon}</span>
                  )}
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#593616' }}>На складе: ×{have}</div>
                  <div style={{ fontSize: 11, color: '#6b4722' }}>Цена: {woodCost} дров + {coinCost} 🪙</div>
                  <button
                    className="btn-green"
                    disabled={!can}
                    style={{ width: '100%', padding: '5px 6px', fontSize: 11.5 }}
                    onClick={() => onCraftMaterial(mat.id, woodCost, coinCost)}
                  >
                    Смастерить
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
