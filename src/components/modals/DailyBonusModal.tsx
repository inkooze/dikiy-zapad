import React from 'react';
import { DAILY_REWARDS, getTodayStr } from '../../game/catalog';
import type { RanchState } from '../../game/types';

interface DailyBonusModalProps {
  ranch: RanchState;
  onClose: () => void;
  onClaim: () => void;
}

export const DailyBonusModal: React.FC<DailyBonusModalProps> = ({
  ranch,
  onClose,
  onClaim,
}) => {
  const canClaim = ranch.dailyStreak.lastClaimDate !== getTodayStr();
  const curDay = ranch.dailyStreak.day;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>🎁 Ежедневный бонус (5 дней = Агробакс!)</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <p style={{ marginTop: 0, fontWeight: 700 }}>
            Заходи на ранчо каждый день подряд — на 5-й день получишь <strong>1 бесплатный Агробакс!</strong>
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, margin: '14px 0 18px' }}>
            {DAILY_REWARDS.map((r) => {
              const isToday = r.day === curDay;
              const isDone = r.day < curDay || (r.day === curDay && !canClaim);
              return (
                <div
                  key={r.day}
                  style={{
                    background: isDone ? '#eafae3' : isToday ? '#fff2b2' : '#fff9ea',
                    border: `3px solid ${isDone ? '#2f9b1a' : isToday ? '#e69a12' : '#b58c52'}`,
                    borderRadius: 12,
                    padding: '10px 6px',
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: 13 }}>День {r.day}</div>
                  <div style={{ fontSize: 30, margin: '6px 0' }}>
                    {r.bucks > 0 ? '💵' : r.day === 4 ? '🔩' : r.day === 3 ? '⚡' : r.day === 2 ? '🪵' : '🪙'}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 800 }}>{r.label}</div>
                  {isDone && <div style={{ color: '#2f9b1a', fontWeight: 900, marginTop: 4 }}>✓</div>}
                </div>
              );
            })}
          </div>
          <button className="btn-green" disabled={!canClaim} onClick={onClaim}>
            {canClaim ? 'Забрать сегодняшнюю награду!' : 'Сегодня уже получено — возвращайся завтра!'}
          </button>
        </div>
      </div>
    </div>
  );
};
