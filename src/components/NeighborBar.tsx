import React from 'react';
import { getTodayStr } from '../game/catalog';
import type { NeighborProfile, RanchState } from '../game/types';

interface NeighborBarProps {
  ranch: RanchState;
  neighbors: NeighborProfile[];
  visitingUid: string | null;
  onVisit: (uid: string) => void;
  onInvite: () => void;
}

export const NeighborBar: React.FC<NeighborBarProps> = ({
  ranch,
  neighbors,
  visitingUid,
  onVisit,
  onInvite,
}) => {
  const today = getTodayStr();
  return (
    <div className="neighbor-bar">
      {neighbors.map((n) => {
        const rec = ranch.neighborHelpToday[n.uid];
        const actionsLeft = rec && rec.date === today ? rec.actionsLeft : 5;
        const portrait =
          n.uid === 'npc_masha' && n.season === 'winter'
            ? '/assets/ui/portrait_masha_winter.png'
            : n.portrait || '/assets/ui/portrait_cowboy.png';

        return (
          <button
            key={n.uid}
            className={`neighbor-card ${visitingUid === n.uid ? 'active' : ''}`}
            onClick={() => onVisit(n.uid)}
            title={`Посетить ранчо: ${n.name} (${actionsLeft}/5 помощи)`}
          >
            <img src={portrait} alt={n.name} />
            <span className="neighbor-heart">❤️</span>
            <span className="neighbor-lvl">{n.level}</span>
            <span className="neighbor-name">{n.name}</span>
            {actionsLeft > 0 && (
              <span className="badge-dot" style={{ background: '#2f9b1a', top: 1, right: 1, minWidth: 16, height: 16, fontSize: 9 }}>
                {actionsLeft}
              </span>
            )}
          </button>
        );
      })}

      {/* EXACT Original «ДОБАВИТЬ СОСЕДА» Cards from Screenshots 6 & 8! */}
      {[1, 2, 3].map((idx) => (
        <button
          key={`add_${idx}`}
          className="neighbor-card"
          onClick={onInvite}
          title="Пригласить друга по ссылке или коду"
          style={{ padding: 0, flex: '0 0 58px' }}
        >
          <img
            src="/assets/ui/ui_add_neighbor.png"
            alt="Добавить соседа"
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }}
          />
        </button>
      ))}
    </div>
  );
};
