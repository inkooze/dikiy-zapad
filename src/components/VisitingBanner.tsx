import React from 'react';
import type { NeighborProfile } from '../game/types';

interface VisitingBannerProps {
  neighbor: NeighborProfile;
  actionsLeft: number;
  giftedToday: boolean;
  onSendGift: () => void;
  onGoHome: () => void;
}

export const VisitingBanner: React.FC<VisitingBannerProps> = ({
  neighbor,
  actionsLeft,
  giftedToday,
  onSendGift,
  onGoHome,
}) => {
  return (
    <div className="visiting-banner">
      <span>🏡 В гостях у: <strong>{neighbor.name}</strong> (Ур. {neighbor.level})</span>
      <span style={{ color: '#9dff70' }}>Помощь: {actionsLeft}/5</span>
      <button className="btn-gold" disabled={giftedToday} onClick={onSendGift}>
        {giftedToday ? 'Подарок отправлен ✓' : '🎁 Подарок'}
      </button>
      <button className="btn-green" onClick={onGoHome}>
        🏠 Домой
      </button>
    </div>
  );
};
