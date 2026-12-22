import React, { useState } from 'react';
import { POTIONS, getTodayStr } from '../game/catalog';
import { QUESTS } from '../game/quests';
import type { RanchState } from '../game/types';

interface LeftSidebarProps {
  ranch: RanchState;
  onOpenFarmerPath: () => void;
  onOpenQuest: (questId: string) => void;
  onOpenDaily: () => void;
  onUsePotion: (potionId: string) => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  ranch,
  onOpenFarmerPath,
  onOpenQuest,
  onOpenDaily,
  onUsePotion,
}) => {
  const [scrollIdx, setScrollIdx] = useState(0);
  const [showPotions, setShowPotions] = useState(false);

  const activeQuests = QUESTS.filter((q) => {
    const qp = ranch.quests[q.id];
    return qp && !qp.claimed;
  });

  const visible = activeQuests.slice(scrollIdx, scrollIdx + 4);
  const canClaimDaily = ranch.dailyStreak.lastClaimDate !== getTodayStr();
  const totalPotions = Object.values(ranch.boosts ?? {}).reduce((a, b) => a + b, 0);

  return (
    <div className="left-sidebar">
      {/* Real Original Red ? Book from Screenshot 6! */}
      <button
        onClick={onOpenFarmerPath}
        title="Путь фермера — задания и награды"
        style={{
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))',
        }}
      >
        <img src="/assets/ui/ui_book.png" alt="Путь фермера" style={{ width: 52, height: 48, objectFit: 'contain' }} />
      </button>

      {activeQuests.length > 4 && scrollIdx > 0 && (
        <button className="quest-arrow" onClick={() => setScrollIdx((s) => Math.max(0, s - 1))}>▲</button>
      )}

      {visible.map((q) => {
        const qp = ranch.quests[q.id];
        const ready = Boolean(qp?.completed && !qp?.claimed);
        return (
          <button
            key={q.id}
            className={`quest-circle ${ready ? 'ready' : ''}`}
            onClick={() => onOpenQuest(q.id)}
            title={q.title}
          >
            {q.icon}
            {ready && <span className="badge-dot" style={{ background: '#2f9b1a' }}>✓</span>}
          </button>
        );
      })}

      {activeQuests.length > 4 && scrollIdx + 4 < activeQuests.length && (
        <button className="quest-arrow" onClick={() => setScrollIdx((s) => Math.min(activeQuests.length - 4, s + 1))}>▼</button>
      )}

      <button
        className={`quest-circle ${canClaimDaily ? 'ready' : ''}`}
        onClick={onOpenDaily}
        title="Ежедневный бонус (5-й день = Агробакс!)"
        style={{ marginTop: 2 }}
      >
        🎁
        <span className="badge-dot" style={{ background: canClaimDaily ? '#e52521' : '#8c5a2b' }}>
          д.{ranch.dailyStreak.day}
        </span>
      </button>

      {/* Authentic 6-Potion Boost Flask Button! */}
      <button
        className="quest-circle"
        onClick={() => setShowPotions((p) => !p)}
        title="Зелья-усилители (Дом пчеловода)"
        style={{ padding: 4 }}
      >
        <img src="/assets/ui/potion_luck.png" alt="Зелья" style={{ width: 34, height: 34, objectFit: 'contain' }} />
        {totalPotions > 0 && <span className="badge-dot" style={{ background: '#7c3aed' }}>{totalPotions}</span>}
      </button>

      {showPotions && (
        <div
          style={{
            position: 'absolute',
            left: 62,
            bottom: 0,
            background: '#faf2dc',
            border: '3px solid #6b3c17',
            borderRadius: 12,
            padding: 8,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 56px)',
            gap: 6,
            boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
          }}
        >
          {POTIONS.map((p) => {
            const qty = ranch.boosts?.[p.id] ?? 0;
            return (
              <button
                key={p.id}
                disabled={qty < 1}
                onClick={() => { onUsePotion(p.id); setShowPotions(false); }}
                title={`${p.name}: ${p.desc}`}
                style={{
                  position: 'relative',
                  background: '#fff9ea',
                  border: '2px solid #b58c52',
                  borderRadius: 8,
                  padding: 4,
                  cursor: qty > 0 ? 'pointer' : 'not-allowed',
                  opacity: qty > 0 ? 1 : 0.45,
                }}
              >
                <img src={p.icon} alt={p.name} style={{ width: 36, height: 42, objectFit: 'contain' }} />
                <div style={{ fontSize: 10, fontWeight: 900 }}>×{qty}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
