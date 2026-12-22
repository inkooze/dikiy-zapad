import React, { useState } from 'react';
import { EXPANSIONS, WORLD_LOCATIONS } from '../../../game/catalog';
import type { LocationId, RanchState } from '../../../game/types';

interface LandOfficeModalProps {
  ranch: RanchState;
  initialTab?: 'expand' | 'locations';
  onClose: () => void;
  onExpand: (tier: number) => void;
  onTravel: (loc: LocationId) => void;
}

export const LandOfficeModal: React.FC<LandOfficeModalProps> = ({
  ranch,
  initialTab = 'expand',
  onClose,
  onExpand,
  onTravel,
}) => {
  const [tab, setTab] = useState<'expand' | 'locations'>(initialTab);
  const activeLoc: LocationId = ranch.activeLocation ?? 'main';
  const mainMapSize = activeLoc === 'main' ? ranch.mapSize : (ranch.locations?.main?.mapSize ?? 18);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #4b6e34 0%, #324c21 100%)',
            borderBottom: '3px solid #223415',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Земельное управление
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-tabs" style={{ padding: '8px 14px 0', display: 'flex', gap: 6 }}>
          <button className={`sq-tab ${tab === 'expand' ? 'active' : ''}`} onClick={() => setTab('expand')}>
            Расширение участка ({mainMapSize}×{mainMapSize})
          </button>
          <button className={`sq-tab ${tab === 'locations' ? 'active' : ''}`} onClick={() => setTab('locations')}>
            Карта территорий ({WORLD_LOCATIONS.length})
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          {tab === 'expand' ? (
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#593616', textAlign: 'center' }}>
                Текущий размер основного ранчо: <strong>{mainMapSize}×{mainMapSize}</strong> клеток
              </div>
              {EXPANSIONS.map((ex) => {
                const owned = ranch.unlockedTier >= ex.tier;
                const isNext = ranch.unlockedTier + 1 === ex.tier;
                const canAfford =
                  ranch.resources.coins >= ex.coinCost &&
                  ranch.resources.wood >= ex.woodCost &&
                  ranch.resources.level >= ex.levelReq;
                return (
                  <div
                    key={ex.tier}
                    className="sq-card"
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      borderColor: owned ? '#2f9b1a' : isNext ? '#d49a2a' : '#9d7441',
                      opacity: !owned && !isNext ? 0.72 : 1,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 15, color: '#4d2b10' }}>
                        Уровень {ex.tier}: {ex.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#6b4722' }}>
                        Требуется уровень {ex.levelReq} • {ex.coinCost} монет • {ex.woodCost} дров
                      </div>
                    </div>
                    <button
                      className={owned ? 'btn-green' : isNext ? 'btn-gold' : 'btn-wood'}
                      disabled={owned || !isNext || !canAfford}
                      style={{ minWidth: 132, padding: '7px 14px' }}
                      onClick={() => onExpand(ex.tier)}
                    >
                      {owned ? 'Открыто ✓' : isNext ? 'Расширить' : 'Сначала пред.'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
              {WORLD_LOCATIONS.map((loc) => {
                const here = activeLoc === loc.id;
                return (
                  <div
                    key={loc.id}
                    className="sq-card"
                    style={{ borderColor: here ? '#2f9b1a' : '#9d7441', gap: 6, textAlign: 'center' }}
                  >
                    <img src={loc.preview} alt={loc.name} style={{ width: 64, height: 54, objectFit: 'contain' }} />
                    <div className="sq-card-title">{loc.name}</div>
                    <div className="sq-card-stats" style={{ minHeight: 34 }}>{loc.desc}</div>
                    <button
                      className={here ? 'btn-green' : 'btn-blue'}
                      disabled={here}
                      style={{ width: '100%', padding: '6px 10px', fontSize: 12.5 }}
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
          )}
        </div>
      </div>
    </div>
  );
};
