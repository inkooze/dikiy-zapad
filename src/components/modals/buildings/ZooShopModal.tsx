import React from 'react';
import { ANIMAL_BY_ID } from '../../../game/catalog';
import type { RanchState } from '../../../game/types';

interface ZooShopModalProps {
  ranch: RanchState;
  now: number;
  onClose: () => void;
  onFeedAll: () => void;
  onOpenAnimalShop: () => void;
}

export const ZooShopModal: React.FC<ZooShopModalProps> = ({
  ranch,
  now,
  onClose,
  onFeedAll,
  onOpenAnimalShop,
}) => {
  const animals = ranch.entities.filter((e) => e.type === 'animal');
  const hungry = animals.filter((e) => e.needsFeed || now >= (e.readyAt ?? 0));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #5d8f3c 0%, #3d6124 100%)',
            borderBottom: '3px solid #284216',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Зоомагазин
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src="/assets/vk/bldg_zooshop.png" alt="" style={{ width: 56, height: 48, objectFit: 'contain' }} />
              <div>
                <div style={{ fontWeight: 900, color: '#3b5c22', fontSize: 15 }}>
                  Животных на ранчо: {animals.length} (голодных: {hungry.length})
                </div>
                <div style={{ fontSize: 12, color: '#6b4722' }}>Бонус Зоомагазина: +20% монет со всех животных!</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-green" disabled={hungry.length === 0} onClick={onFeedAll}>
                Покормить всех ({hungry.length})
              </button>
              <button className="btn-blue" onClick={() => { onClose(); onOpenAnimalShop(); }}>
                Купить ещё
              </button>
            </div>
          </div>

          {animals.length === 0 ? (
            <div className="sq-card" style={{ padding: 20, textAlign: 'center', fontWeight: 800 }}>
              На этом участке пока нет животных. Купите их в магазине!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
              {animals.map((a) => {
                const def = ANIMAL_BY_ID[a.kind];
                if (!def) return null;
                const isReady = a.needsFeed || now >= (a.readyAt ?? 0);
                const fed = a.fedCount ?? 0;
                return (
                  <div key={a.id} className="sq-card" style={{ borderColor: isReady ? '#d48d1f' : '#9d7441' }}>
                    <div className="sq-card-title">{def.name}</div>
                    <img src={`/assets/${def.sprite}.png`} alt={def.name} style={{ width: 54, height: 48, objectFit: 'contain' }} />
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: a.stage === 'adult' ? '#2f9b1a' : '#7a542d' }}>
                      {a.stage === 'adult' ? 'Взрослое ✓' : `Рост: ${fed}/${def.feedsToAdult}`}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 900, color: isReady ? '#c25e0a' : '#5e4933' }}>
                      {isReady ? 'Ждёт кормления!' : 'Сыто ✓'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
