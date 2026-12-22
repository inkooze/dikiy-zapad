import React from 'react';
import type { Season } from '../../game/types';

interface MashaDialogModalProps {
  title: string;
  speaker?: 'masha' | 'sheriff' | 'trader' | 'hunter';
  season: Season;
  body: React.ReactNode;
  completed?: boolean;
  hint?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  onPrimary: () => void;
  onSecondary?: () => void;
  onClose: () => void;
}

export const MashaDialogModal: React.FC<MashaDialogModalProps> = ({
  title,
  speaker = 'masha',
  season,
  body,
  completed = false,
  hint,
  primaryLabel = 'OK',
  secondaryLabel,
  onPrimary,
  onSecondary,
  onClose,
}) => {
  const portrait =
    speaker === 'sheriff' || speaker === 'trader' || speaker === 'hunter'
      ? '/assets/ui/portrait_cowboy.png'
      : season === 'winter'
      ? '/assets/ui/portrait_masha_winter.png'
      : '/assets/ui/portrait_masha_summer.png';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 17 }}>{title}</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body sq-shop-scroll">
          {completed && (
            <div className="sq-complete-banner">⭐ ЗАВЕРШЕНО! ⭐</div>
          )}

          <div className="sq-quest-banner">
            <img src={portrait} alt={speaker} className="sq-quest-portrait" />
            <div className="sq-quest-speech">{body}</div>
          </div>

          {hint && (
            <div className="sq-hint-bar">
              <span className="sq-hint-bang">!</span>
              <span>{hint}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 14 }}>
            <button className="btn-green" style={{ minWidth: 132, fontSize: 16 }} onClick={onPrimary}>
              {primaryLabel}
            </button>
            {secondaryLabel && onSecondary && (
              <button className="btn-blue" style={{ minWidth: 118, fontSize: 15 }} onClick={onSecondary}>
                {secondaryLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
