import React from 'react';
import type { RanchState } from '../../../game/types';

interface SantaHouseModalProps {
  ranch: RanchState;
  onClose: () => void;
  onHangStocking: () => void;
  onCraftWinterGift: (giftId: string, foodCost: number, coinCost: number, rewardLabel: string) => void;
}

const WINTER_CRAFTS = [
  { id: 'reindeer_feed', name: 'Корм для оленя', foodCost: 12, coinCost: 120, reward: '+2⚡ энергии и +35 XP', icon: '/assets/vk/ice_bear_cub.png' },
  { id: 'xmas_gift', name: 'Новогодний подарок', foodCost: 20, coinCost: 220, reward: '+2 стройматериала и +60 XP', icon: '/assets/vk/ice_heart.png' },
  { id: 'magic_snowball', name: 'Волшебный снежок', foodCost: 15, coinCost: 180, reward: '+1 бакс раз в 2 раза и +45 XP', icon: '/assets/vk/ice_snowman.png' },
];

export const SantaHouseModal: React.FC<SantaHouseModalProps> = ({
  ranch,
  onClose,
  onHangStocking,
  onCraftWinterGift,
}) => {
  const stockings = ranch.santaStockings ?? 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #b82936 0%, #7d1822 100%)',
            borderBottom: '3px solid #f7d972',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Дом Деда Мороза — Лапландия
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div
          className="modal-body sq-shop-scroll"
          style={{ background: 'linear-gradient(180deg, #eef6fc 0%, #d8e9f5 100%)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14, padding: 10, background: 'rgba(255,255,255,0.72)', borderRadius: 10, border: '2px solid #7aa6c9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img src="/assets/vk/bldg_santahouse.png" alt="" style={{ width: 82, height: 68, objectFit: 'contain' }} />
              <div>
                <div style={{ fontWeight: 900, fontSize: 16, color: '#7d1822' }}>
                  Новогодние носочки: {stockings}/5
                </div>
                <div style={{ fontSize: 12, color: '#2b4d6e' }}>
                  Повесьте все 5 праздничных носочков, чтобы получить <strong>+2 агробакса</strong> и гору монет!
                </div>
              </div>
            </div>
            <button
              className="btn-gold"
              disabled={ranch.resources.coins < 150}
              onClick={onHangStocking}
            >
              Повесить носочек (150 🪙)
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 14 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                style={{
                  width: 48,
                  height: 54,
                  borderRadius: 10,
                  border: '2px solid #7d1822',
                  background: i < stockings ? '#d6303d' : 'rgba(255,255,255,0.6)',
                  color: i < stockings ? '#ffe899' : '#9aaab8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  fontWeight: 900,
                }}
              >
                {i < stockings ? '🧦' : '○'}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 10 }}>
            {WINTER_CRAFTS.map((c) => {
              const can = ranch.resources.food >= c.foodCost && ranch.resources.coins >= c.coinCost;
              return (
                <div key={c.id} className="sq-card" style={{ borderColor: '#6ca0cc', background: '#fff' }}>
                  <div className="sq-card-title" style={{ color: '#1d4d78' }}>{c.name}</div>
                  <img src={c.icon} alt={c.name} style={{ width: 56, height: 50, objectFit: 'contain' }} />
                  <div className="sq-card-stats">
                    {c.foodCost} еды + {c.coinCost} монет
                    <br />
                    {c.reward}
                  </div>
                  <button
                    className="btn-blue"
                    disabled={!can}
                    style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                    onClick={() => onCraftWinterGift(c.id, c.foodCost, c.coinCost, c.reward)}
                  >
                    Создать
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
