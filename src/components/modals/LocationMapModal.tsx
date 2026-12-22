import React from 'react';
import { WORLD_LOCATIONS } from '../../game/catalog';
import type { LocationId, RanchState } from '../../game/types';

interface LocationMapModalProps {
  ranch: RanchState;
  onClose: () => void;
  onTravel: (loc: LocationId) => void;
}

export const LocationMapModal: React.FC<LocationMapModalProps> = ({ ranch, onClose, onTravel }) => {
  const activeLoc: LocationId = ranch.activeLocation ?? 'main';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #5e4422 0%, #3d2a12 100%)',
            borderBottom: '3px solid #241708',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Карта локаций Дикого Запада
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
            {WORLD_LOCATIONS.map((loc) => {
              const here = activeLoc === loc.id;
              return (
                <div
                  key={loc.id}
                  className="sq-card"
                  style={{
                    borderColor: here ? '#2f9b1a' : '#9d7441',
                    background: here ? 'linear-gradient(180deg, #f3fae8 0%, #e4f2d0 100%)' : undefined,
                    padding: 12,
                    gap: 6,
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: '100%', height: 74, borderRadius: 6, background: loc.bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #9d7441' }}>
                    <img src={loc.preview} alt={loc.name} style={{ maxHeight: 62, maxWidth: 96, objectFit: 'contain' }} />
                  </div>
                  <div className="sq-card-title" style={{ fontSize: 15 }}>{loc.name}</div>
                  <div className="sq-card-stats" style={{ minHeight: 34 }}>{loc.desc}</div>
                  <button
                    className={here ? 'btn-green' : 'btn-blue'}
                    disabled={here}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13 }}
                    onClick={() => {
                      onTravel(loc.id);
                      onClose();
                    }}
                  >
                    {here ? 'Вы здесь ✓' : 'Переехать'}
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
