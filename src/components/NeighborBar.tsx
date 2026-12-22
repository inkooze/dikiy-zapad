import React, { useMemo, useRef, useState } from 'react';
import { getTodayStr } from '../game/catalog';
import type { NeighborProfile, RanchState } from '../game/types';

interface NeighborBarProps {
  ranch: RanchState;
  neighbors: NeighborProfile[];
  visitingUid: string | null;
  onVisit: (uid: string) => void;
  onInvite: () => void;
  onOpenCharacterCreator?: () => void;
}

export const NeighborBar: React.FC<NeighborBarProps> = ({
  ranch,
  neighbors,
  visitingUid,
  onVisit,
  onInvite,
  onOpenCharacterCreator,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const rowRef = useRef<HTMLDivElement | null>(null);
  const today = getTodayStr();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return neighbors;
    return neighbors.filter((n) => n.name.toLowerCase().includes(q));
  }, [neighbors, search]);

  const scrollRow = (dir: number) => {
    rowRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  return (
    <div className={`sq-neighbor-dock ${collapsed ? 'collapsed' : ''}`}>
      {/* Top wooden rail matching ui_help/008.jpg exactly! */}
      <div className="sq-neighbor-rail">
        <div
          className="sq-weather-badge"
          title={`Погода: ${ranch.season === 'winter' ? 'Снежная зима' : ranch.weather.name} — ${ranch.weather.bonusText}`}
        >
          <img src="/assets/ui/sq/weather_icon.png" alt="Погода" />
        </div>
        <span
          className="sq-rancher-rail-name"
          onClick={onOpenCharacterCreator}
          title="Настроить своего персонажа"
          style={{ cursor: onOpenCharacterCreator ? 'pointer' : 'default' }}
        >
          {ranch.rancherName}
        </span>
        <div className="sq-rail-search-wrap">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск соседа..."
          />
          {search && (
            <button onClick={() => setSearch('')} aria-label="Очистить">×</button>
          )}
        </div>
        <button
          className="sq-collapse-tab"
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Развернуть соседей' : 'Свернуть соседей'}
        >
          <span style={{ transform: collapsed ? 'rotate(180deg)' : 'none', display: 'inline-block' }}>▼</span>
        </button>
      </div>

      {/* Wooden card tray */}
      {!collapsed && (
        <div className="sq-neighbor-tray">
          <button className="sq-rail-arrow" onClick={() => scrollRow(-1)} title="Назад">◀</button>
          <div className="sq-neighbor-cards" ref={rowRef}>
            {filtered.map((n) => {
              const rec = ranch.neighborHelpToday[n.uid];
              const actionsLeft = rec && rec.date === today ? rec.actionsLeft : 5;
              const portrait =
                n.uid === 'npc_masha' && n.season === 'winter'
                  ? '/assets/ui/portrait_masha_winter.png'
                  : n.portrait || '/assets/ui/portrait_cowboy.png';

              return (
                <button
                  key={n.uid}
                  className={`neighbor-card sq-neighbor-card ${visitingUid === n.uid ? 'active' : ''}`}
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

            {[1, 2, 3].map((idx) => (
              <button
                key={`add_${idx}`}
                className="neighbor-card sq-neighbor-card"
                onClick={onInvite}
                title="Пригласить друга по ссылке или коду"
                style={{ padding: 0, flex: '0 0 60px' }}
              >
                <img
                  src="/assets/ui/ui_add_neighbor.png"
                  alt="Добавить соседа"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 5 }}
                />
              </button>
            ))}
          </div>
          <button className="sq-rail-arrow" onClick={() => scrollRow(1)} title="Вперёд">▶</button>
        </div>
      )}
    </div>
  );
};
