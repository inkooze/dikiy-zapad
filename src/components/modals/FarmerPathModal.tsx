import React, { useState } from 'react';
import { FARMER_CHAPTERS } from '../../game/quests';
import type { RanchState } from '../../game/types';

interface FarmerPathModalProps {
  ranch: RanchState;
  onClose: () => void;
  onClaimChapter: (chapterNum: number) => void;
}

export const FarmerPathModal: React.FC<FarmerPathModalProps> = ({
  ranch,
  onClose,
  onClaimChapter,
}) => {
  const [selected, setSelected] = useState(ranch.activeFarmerChapter || 1);
  const ch = FARMER_CHAPTERS.find((c) => c.chapter === selected) ?? FARMER_CHAPTERS[0];
  const progressVal = ranch.stats[ch.statKey] ?? 0;
  const isDone = ranch.completedChapters.includes(ch.chapter);
  const canClaim = !isDone && progressVal >= ch.target;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>📖 Путь фермера</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 13.5, background: '#fff9ea', border: '2px solid #c89d58', borderRadius: 10, padding: '8px 14px', marginBottom: 12 }}>
            Настоящий фермер никогда не останавливается на достигнутом! Научитесь уходу за животными и культурами. Выполняйте задания, осваивайте новое, идите к успеху и получайте приятные подарки!
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 230px', gap: 12 }}>
            <div className="roadmap-grid">
              {FARMER_CHAPTERS.map((c) => {
                const done = ranch.completedChapters.includes(c.chapter);
                const cur = c.chapter === selected;
                const ready = !done && (ranch.stats[c.statKey] ?? 0) >= c.target;
                return (
                  <button
                    key={c.chapter}
                    className={`chapter-card ${done ? 'done' : ''} ${cur ? 'current' : ''}`}
                    onClick={() => setSelected(c.chapter)}
                  >
                    <div style={{ fontSize: 28 }}>{c.rewardIcon}</div>
                    <div style={{ fontWeight: 900, fontSize: 12 }}>{c.chapter}. {c.title}</div>
                    {done && (
                      <span className="badge-dot" style={{ background: '#2f9b1a' }}>✓</span>
                    )}
                    {ready && (
                      <span className="badge-dot" style={{ background: '#f59f00' }}>!</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ background: '#fffdf4', border: '3px solid #8c5a2b', borderRadius: 14, padding: 14, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 52 }}>{ch.rewardIcon}</div>
                <h3 style={{ margin: '4px 0' }}>Глава {ch.chapter}: {ch.title}</h3>
                <p style={{ fontSize: 12.5, color: '#6b4924', margin: '4px 0 10px' }}>{ch.desc}</p>
                <div style={{ background: '#f4e6c1', borderRadius: 8, padding: 8, fontSize: 12.5, fontWeight: 800 }}>
                  {ch.goalLabel}
                  <div style={{ fontSize: 16, color: progressVal >= ch.target ? '#2f9b1a' : '#8c3b14', marginTop: 2 }}>
                    {Math.min(progressVal, ch.target)} / {ch.target}
                  </div>
                </div>
                <div style={{ marginTop: 10, fontSize: 12, fontWeight: 800, color: '#4d2e12' }}>
                  Награда: {ch.rewardLabel}
                </div>
              </div>

              <div style={{ marginTop: 12 }}>
                {isDone ? (
                  <div style={{ color: '#2f9b1a', fontWeight: 900 }}>Пройдено ✓</div>
                ) : (
                  <button
                    className="btn-green"
                    style={{ width: '100%' }}
                    disabled={!canClaim}
                    onClick={() => onClaimChapter(ch.chapter)}
                  >
                    {canClaim ? 'Забрать награду!' : 'Приступить'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
