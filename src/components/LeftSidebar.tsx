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

const QUEST_ICON_MAP: Record<string, string> = {
  masha: '/assets/ui/portrait_masha_summer.png',
  sheriff: '/assets/icons/bldg_sheriff.png',
  trader: '/assets/icons/bldg_rynok.png',
  hunter: '/assets/ui/sq/mat_hook.png',
};

function getQuestMedallionImg(qId: string, giver: string): string {
  if (qId.includes('crop') || qId.includes('clover') || qId.includes('harvest')) return '/assets/icons/crop_clover.png';
  if (qId.includes('post') || qId.includes('pochta')) return '/assets/icons/bldg_pochta.png';
  if (qId.includes('wolf') || qId.includes('pred')) return '/assets/vk/pred_boar.png';
  if (qId.includes('tree') || qId.includes('wood')) return '/assets/icons/tree_apple.png';
  if (qId.includes('cow') || qId.includes('animal') || qId.includes('chicken')) return '/assets/icons/ani_chicken.png';
  if (qId.includes('build') || qId.includes('barn') || qId.includes('ambar')) return '/assets/icons/bldg_ambar.png';
  if (qId.includes('winter') || qId.includes('snow')) return '/assets/ui/portrait_masha_winter.png';
  return QUEST_ICON_MAP[giver] ?? '/assets/ui/portrait_masha_summer.png';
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
      {/* Real Original Red ? Book from Screenshot 6 */}
      <button
        onClick={onOpenFarmerPath}
        title="Путь фермера — главы и награды"
        className="sq-bare-img-btn"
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
            className={`quest-circle sq-quest-medallion ${ready ? 'ready' : ''}`}
            onClick={() => onOpenQuest(q.id)}
            title={q.title}
          >
            <img src={getQuestMedallionImg(q.id, q.giver)} alt={q.title} />
            {ready && <span className="badge-dot" style={{ background: '#2f9b1a' }}>✓</span>}
          </button>
        );
      })}

      {activeQuests.length > 4 && scrollIdx + 4 < activeQuests.length && (
        <button className="quest-arrow" onClick={() => setScrollIdx((s) => Math.min(activeQuests.length - 4, s + 1))}>▼</button>
      )}

      <button
        className={`quest-circle sq-quest-medallion ${canClaimDaily ? 'ready' : ''}`}
        onClick={onOpenDaily}
        title="Ежедневный бонус (5-й день = Агробакс!)"
        style={{ marginTop: 2 }}
      >
        <img src="/assets/ui/sq/tab_extra.png" alt="Подарок дня" />
        <span className="badge-dot" style={{ background: canClaimDaily ? '#e52521' : '#74441f' }}>
          д.{ranch.dailyStreak.day}
        </span>
      </button>

      <button
        className="quest-circle sq-quest-medallion"
        onClick={() => setShowPotions((p) => !p)}
        title="Зелья-усилители (Дом пчеловода)"
      >
        <img src="/assets/ui/potion_luck.png" alt="Зелья" />
        {totalPotions > 0 && <span className="badge-dot" style={{ background: '#7c3aed' }}>{totalPotions}</span>}
      </button>

      {showPotions && (
        <div className="sq-potions-popover">
          {POTIONS.map((p) => {
            const qty = ranch.boosts?.[p.id] ?? 0;
            return (
              <button
                key={p.id}
                disabled={qty < 1}
                onClick={() => { onUsePotion(p.id); setShowPotions(false); }}
                title={`${p.name}: ${p.desc}`}
                className="sq-potion-tile"
              >
                <img src={p.icon} alt={p.name} />
                <span>×{qty}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
