import React, { useState } from 'react';
import { MASTERIES } from '../../game/catalog';
import { QUESTS } from '../../game/quests';
import type { RanchState } from '../../game/types';

interface RanchHubModalProps {
  ranch: RanchState;
  now: number;
  onClose: () => void;
  onActivateManual: (mult: number, hours: number, buckCost: number) => void;
  onOpenQuest: (questId: string) => void;
  onOpenMastery: () => void;
}

export const RanchHubModal: React.FC<RanchHubModalProps> = ({
  ranch,
  now,
  onClose,
  onActivateManual,
  onOpenQuest,
  onOpenMastery,
}) => {
  const [tab, setTab] = useState<'manuals' | 'achievements' | 'quests'>('manuals');
  const activeBoost = ranch.manualMasteryBoost && ranch.manualMasteryBoost.until > now ? ranch.manualMasteryBoost : null;
  const activeQuests = QUESTS.filter((q) => ranch.quests[q.id] && !ranch.quests[q.id].claimed);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame sq-shop-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ background: 'linear-gradient(180deg, #b5241c 0%, #7d1510 100%)', padding: '8px 14px' }}>
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 22 }}>Ранчо</span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        {/* Exact 3-tab Ranch Hub matching buildings/ranch/001.jpg! */}
        <div className="sq-subtab-row" style={{ justifyContent: 'center', padding: 8, gap: 10 }}>
          <button className={`sq-subtab-btn ${tab === 'achievements' ? 'active' : ''}`} onClick={() => setTab('achievements')}>
            Достижения
          </button>
          <button className={`sq-subtab-btn ${tab === 'manuals' ? 'active' : ''}`} onClick={() => setTab('manuals')}>
            Справочники
          </button>
          <button className={`sq-subtab-btn ${tab === 'quests' ? 'active' : ''}`} onClick={() => setTab('quests')}>
            Задания ({activeQuests.length})
          </button>
        </div>

        <div className="modal-body sq-plank-body">
          {tab === 'manuals' && (
            <div>
              {activeBoost && (
                <div className="sq-col-bar" style={{ justifyContent: 'center' }}>
                  Активен справочник ×{activeBoost.mult} до {new Date(activeBoost.until).toLocaleTimeString('ru-RU')}!
                </div>
              )}
              <div className="item-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {[
                  { title: 'Справочник ×3', hours: 4, mult: 3, cost: 1 },
                  { title: 'Справочник ×2', hours: 12, mult: 2, cost: 1 },
                  { title: 'Справочник ×3', hours: 12, mult: 3, cost: 2 },
                ].map((m, idx) => (
                  <div key={idx} className="sq-card">
                    <div className="sq-card-title">{m.title}</div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#4f2f12' }}>⏳ {m.hours} ч</div>
                    <div className="sq-card-icon" style={{ height: 64 }}>
                      <img src="/assets/ui/ui_book.png" alt="" />
                    </div>
                    <div className="sq-card-stats">×{m.mult} очков мастерства и опыта за уход</div>
                    <button
                      className="btn-blue"
                      style={{ width: '100%' }}
                      disabled={ranch.resources.bucks < m.cost}
                      onClick={() => onActivateManual(m.mult, m.hours, m.cost)}
                    >
                      Купить ({m.cost} 💵)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'achievements' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {MASTERIES.map((m) => {
                const val = ranch.stats[m.statKey] ?? 0;
                return (
                  <div key={m.id} className="sq-quest-row">
                    <div>
                      <strong>{m.icon} {m.title}</strong>
                      <div style={{ fontSize: 12, color: '#6b4924' }}>Прогресс: {val} / {m.gold} (золото)</div>
                    </div>
                    <span className={`sq-ribbon ${val >= m.bronze ? 'done' : ''}`}>
                      {val >= m.gold ? 'Золото' : val >= m.silver ? 'Серебро' : val >= m.bronze ? 'Бронза' : `${val}/${m.bronze}`}
                    </span>
                  </div>
                );
              })}
              <button className="btn-gold" onClick={() => { onClose(); onOpenMastery(); }}>
                Открыть витрину статуй
              </button>
            </div>
          )}

          {tab === 'quests' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeQuests.length === 0 ? (
                <div className="sq-card" style={{ padding: 18, fontWeight: 800 }}>Все текущие задания выполнены!</div>
              ) : (
                activeQuests.map((q) => (
                  <div key={q.id} className={`sq-quest-row ${ranch.quests[q.id]?.completed ? 'done' : ''}`}>
                    <div>
                      <strong>{q.title}</strong>
                      <div style={{ fontSize: 12, color: '#6b4924' }}>{q.goals.map((g) => g.label).join(' • ')}</div>
                    </div>
                    <button className="btn-green" onClick={() => { onClose(); onOpenQuest(q.id); }}>Открыть</button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
