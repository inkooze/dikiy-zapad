import React from 'react';
import { ATELIER_ROLES, AVATAR_OUTFITS } from '../../game/catalog';
import type { RanchState } from '../../game/types';

interface AtelierModalProps {
  ranch: RanchState;
  onClose: () => void;
  onHireRole: (roleId: string) => void;
  onBuyOutfit: (outfitId: string) => void;
  onOpenCharacterCreator?: () => void;
}

export const AtelierModal: React.FC<AtelierModalProps> = ({
  ranch,
  onClose,
  onHireRole,
  onBuyOutfit,
  onOpenCharacterCreator,
}) => {
  const staff = ranch.atelierStaff ?? {};
  const unlocked = ranch.unlockedOutfits ?? ['cowboy_classic', 'cowgirl_classic'];
  const currentOutfit = ranch.equippedOutfit ?? (ranch.avatarGender === 'cowgirl' ? 'cowgirl_classic' : 'cowboy_classic');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '7px 14px' }}>
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>Ателье</span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>
        <div className="modal-body sq-shop-scroll">
          {onOpenCharacterCreator && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '8px 12px', background: '#f5e6c4', border: '2px solid #9d7441', borderRadius: 8 }}>
              <div>
                <div style={{ fontWeight: 900, color: '#4d2b10', fontSize: 14 }}>Редактор внешности персонажа</div>
                <div style={{ fontSize: 11.5, color: '#6b4722' }}>Причёска, шляпа, лицо, глаза, усы, борода, верх, низ и обувь</div>
              </div>
              <button className="btn-green" style={{ padding: '7px 14px', fontSize: 13 }} onClick={onOpenCharacterCreator}>
                Изменить внешность
              </button>
            </div>
          )}
          <div style={{ textAlign: 'center', fontWeight: 900, marginBottom: 10, color: '#4d2b10' }}>
            Наймите специалистов на должности (усиливают ферму навсегда!):
          </div>

          {/* Exact 5-slot Staff Hiring matching buildings/atelier/002.jpg! */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 18 }}>
            {ATELIER_ROLES.map((r) => {
              const hired = Boolean(staff[r.id]);
              return (
                <div key={r.id} className="sq-card" style={{ borderColor: hired ? '#2f9b1a' : '#9d7441' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: hired ? '#2f9b1a' : '#7a542d' }}>
                    {hired ? 'Нанято ✓' : 'Вакантно'}
                  </div>
                  <div className="sq-card-icon" style={{ height: 64 }}>
                    <img src={r.icon} alt={r.title} />
                  </div>
                  <div className="sq-card-title">{r.title}</div>
                  <div className="sq-card-stats" style={{ minHeight: 28 }}>{r.perk}</div>
                  <button
                    className={hired ? 'btn-green' : 'btn-blue'}
                    style={{ width: '100%', padding: '5px 8px', fontSize: 12 }}
                    disabled={hired || ranch.resources.coins < r.hireCoins}
                    onClick={() => onHireRole(r.id)}
                  >
                    {hired ? 'Работает' : `Нанять (${r.hireCoins} 🪙)`}
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ fontWeight: 900, marginBottom: 8, color: '#4d2b10' }}>Гардероб персонажа:</div>
          <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))' }}>
            {AVATAR_OUTFITS.map((o) => {
              const owned = unlocked.includes(o.id);
              const active = currentOutfit === o.id;
              return (
                <div key={o.id} className="sq-card">
                  <div className="sq-card-title">{o.name}</div>
                  <div className="sq-card-icon" style={{ height: 72 }}>
                    <img src={`/assets/${o.sprite}.png`} alt={o.name} style={{ filter: o.filter }} />
                  </div>
                  <button
                    className={active ? 'btn-green' : 'btn-blue'}
                    style={{ width: '100%', fontSize: 11.5, padding: '5px 6px' }}
                    disabled={active || (!owned && ranch.resources.coins < o.coinCost)}
                    onClick={() => onBuyOutfit(o.id)}
                  >
                    {active ? 'Надето ✓' : owned ? 'Надеть' : `Купить (${o.coinCost})`}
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
