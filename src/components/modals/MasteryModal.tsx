import React from 'react';
import { MASTERIES } from '../../game/catalog';
import type { RanchState } from '../../game/types';

interface MasteryModalProps {
  ranch: RanchState;
  onClose: () => void;
  onClaimStatue: (masteryId: string) => void;
}

export const MasteryModal: React.FC<MasteryModalProps> = ({
  ranch,
  onClose,
  onClaimStatue,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>🏆 Трофеи и Золотые статуи мастерства</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {MASTERIES.map((m) => {
              const val = ranch.stats[m.statKey] ?? 0;
              const claimed = ranch.claimedStatues.includes(m.id);
              const tier =
                val >= m.gold ? 'Золото 🥇' : val >= m.silver ? 'Серебро 🥈' : val >= m.bronze ? 'Бронза 🥉' : 'В пути';
              const nextGoal = val < m.bronze ? m.bronze : val < m.silver ? m.silver : m.gold;
              const pct = Math.min(100, (val / nextGoal) * 100);
              const canClaim = !claimed && val >= m.bronze;

              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    background: '#fff9ea',
                    border: `2.5px solid ${claimed ? '#2f9b1a' : '#b58c52'}`,
                    borderRadius: 12,
                    padding: '10px 14px',
                  }}
                >
                  <div style={{ width: 46, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img
                      src={`/assets/orig/${m.statueDecoId}.png`}
                      alt={m.title}
                      style={{ maxHeight: 62, maxWidth: 46, objectFit: 'contain' }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900, fontSize: 15 }}>
                      {m.title} <span style={{ fontSize: 12, color: '#9c6208' }}>({tier})</span>
                    </div>
                    <div style={{ height: 10, background: '#dfd0ad', borderRadius: 6, overflow: 'hidden', margin: '5px 0' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg,#ffd449,#e69a12)' }} />
                    </div>
                    <div style={{ fontSize: 11.5, color: '#6b4924', fontWeight: 700 }}>
                      Прогресс: {val} (Бронза {m.bronze} / Серебро {m.silver} / Золото {m.gold})
                    </div>
                  </div>
                  <button
                    className="btn-gold"
                    disabled={!canClaim}
                    onClick={() => onClaimStatue(m.id)}
                  >
                    {claimed ? 'Получена ✓' : canClaim ? 'Забрать статую!' : `Нужно ${m.bronze}`}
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
