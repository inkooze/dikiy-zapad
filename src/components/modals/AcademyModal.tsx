import React from 'react';
import { ACADEMY_LESSONS } from '../../game/catalog';
import type { RanchState } from '../../game/types';

interface AcademyModalProps {
  ranch: RanchState;
  onClose: () => void;
  onUpgradeLesson: (lessonId: string) => void;
}

export const AcademyModal: React.FC<AcademyModalProps> = ({
  ranch,
  onClose,
  onUpgradeLesson,
}) => {
  const lessons = ranch.academyLessons ?? {};

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '7px 14px' }}>
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>Академия — 9 уроков мастерства</span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>
        <div className="modal-body sq-shop-scroll">
          <div className="item-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))' }}>
            {ACADEMY_LESSONS.map((l) => {
              const curLvl = lessons[l.id] ?? 0;
              const isMax = curLvl >= l.maxLevel;
              const cost = Math.round(l.baseCoinCost * (1 + curLvl * 0.65));
              return (
                <div key={l.id} className="sq-card" style={{ borderColor: isMax ? '#2f9b1a' : '#9d7441' }}>
                  <div className="sq-card-title">{l.name} ({curLvl}/{l.maxLevel})</div>
                  <div className="sq-card-icon" style={{ height: 58 }}>
                    <img src={l.icon} alt={l.name} />
                  </div>
                  <div className="sq-card-stats">{l.bonusText}</div>
                  <button
                    className={isMax ? 'btn-green' : 'btn-blue'}
                    style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                    disabled={isMax || ranch.resources.coins < cost}
                    onClick={() => onUpgradeLesson(l.id)}
                  >
                    {isMax ? 'Изучено ✓' : `Изучить (${cost} 🪙)`}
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
