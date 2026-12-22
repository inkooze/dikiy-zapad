import React from 'react';
import { SPEED_CONFIG, formatDuration, xpForNextLevel } from '../game/catalog';
import type { RanchState } from '../game/types';

interface TopHudProps {
  ranch: RanchState;
  now: number;
  onOpenEnergyStorage: () => void;
  onOpenMarket: (tab?: string) => void;
  onOpenSettings: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  ranch,
  now,
  onOpenEnergyStorage,
  onOpenMarket,
  onOpenSettings,
}) => {
  const { resources, speedMode, activeBoosts } = ranch;
  const neededXp = xpForNextLevel(resources.level);
  const xpPct = Math.min(100, (resources.xp / neededXp) * 100);
  const energyPct = Math.min(100, (resources.energy / Math.max(1, resources.maxEnergy)) * 100);

  const regenSec = SPEED_CONFIG[speedMode].energyRegenSec;
  const energyWait =
    resources.energy < resources.maxEnergy
      ? Math.max(0, Math.ceil((regenSec * 1000 - (now - resources.lastEnergyTick)) / 1000))
      : 0;

  const hasActiveBoost =
    (activeBoosts?.luckUntil ?? 0) > now ||
    (activeBoosts?.honeyCharges ?? 0) > 0 ||
    (activeBoosts?.bearCharges ?? 0) > 0 ||
    (activeBoosts?.fireCharges ?? 0) > 0 ||
    (activeBoosts?.bullCharges ?? 0) > 0 ||
    (activeBoosts?.lightCharges ?? 0) > 0;

  return (
    <div className="top-hud sq-top-hud">
      <div className="hud-resources">
        {/* Stacked Bucks + Coins matching ui_help/008.jpg exactly */}
        <div className="hud-stack">
          <div className="sq-hud-bar" title="Агробаксы — за уровни, 15 коллекций/день, поезд и 5-й день входа">
            <img src="/assets/ui/hud_bucks.png" alt="Баксы" className="sq-hud-overflow-icon" />
            <span className="sq-hud-val">{resources.bucks}</span>
            <button className="sq-hud-plus-btn" onClick={() => onOpenMarket('extras')} title="Магазин бонусов">
              <img src="/assets/ui/sq/hud_plus.png" alt="+" />
            </button>
          </div>
          <div className="sq-hud-bar" title="Монеты">
            <img src="/assets/ui/hud_coins.png" alt="Монеты" className="sq-hud-overflow-icon" style={{ width: 28, height: 26 }} />
            <span className="sq-hud-val">{resources.coins.toLocaleString('ru-RU')}</span>
            <button className="sq-hud-plus-btn" onClick={() => onOpenMarket('crops')} title="Магазин">
              <img src="/assets/ui/sq/hud_plus.png" alt="+" />
            </button>
          </div>
        </div>

        {/* Wood plank */}
        <div className="sq-hud-bar" title="Дрова (рубка леса и постройка)">
          <img src="/assets/ui/hud_wood.png" alt="Дрова" className="sq-hud-overflow-icon" />
          <span className="sq-hud-val">{resources.wood}</span>
        </div>

        {/* Food plank (clickable -> opens Warehouse Energy tab!) + optional active potion shelf */}
        <div className="hud-stack">
          <div
            className="sq-hud-bar food-btn"
            onClick={onOpenEnergyStorage}
            title="Нажми, чтобы открыть Склад → Энергия (обменять еду/обеды на энергию!)"
          >
            <img src="/assets/ui/hud_food.png" alt="Еда" className="sq-hud-overflow-icon" />
            <span className="sq-hud-val">{resources.food}</span>
          </div>
          {hasActiveBoost && (
            <div className="sq-boost-shelf" title="Активные зелья-усилители">
              {(activeBoosts?.luckUntil ?? 0) > now && <img src="/assets/ui/potion_luck.png" alt="Удача" />}
              {(activeBoosts?.honeyCharges ?? 0) > 0 && <img src="/assets/ui/potion_honey.png" alt="Опыт ×2" />}
              {(activeBoosts?.bearCharges ?? 0) > 0 && <img src="/assets/ui/potion_bear.png" alt="Сила" />}
              {(activeBoosts?.fireCharges ?? 0) > 0 && <img src="/assets/ui/potion_firewater.png" alt="0 энергии" />}
              {(activeBoosts?.bullCharges ?? 0) > 0 && <img src="/assets/ui/potion_bull.png" alt="Бык" />}
              {(activeBoosts?.lightCharges ?? 0) > 0 && <img src="/assets/ui/potion_lightning.png" alt="Молния" />}
            </div>
          )}
        </div>

        {/* Cyan glass Energy capsule bar (exact ui_help/008.jpg style, regen time in tooltip!) */}
        <div
          className="sq-hud-bar sq-hud-bar-wide"
          title={
            energyWait > 0
              ? `Энергия: ${resources.energy}/${resources.maxEnergy} (+1 через ${formatDuration(energyWait)})`
              : `Энергия полная: ${resources.energy}/${resources.maxEnergy}`
          }
        >
          <img src="/assets/ui/hud_energy.png" alt="Энергия" className="sq-hud-overflow-icon" style={{ width: 24, height: 30 }} />
          <div className="sq-capsule-wrap">
            <div className="sq-capsule-fill energy" style={{ width: `${energyPct}%` }} />
            <span className="sq-capsule-text">
              {resources.energy}/{resources.maxEnergy}
            </span>
          </div>
        </div>
      </div>

      {/* Right side: Gold XP capsule + big 3D gold star + REAL floppy save icon right underneath! */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, pointerEvents: 'auto' }}>
        <div className="sq-hud-bar sq-hud-bar-xp" title={`Опыт: ${resources.xp} / ${neededXp}`}>
          <div className="sq-capsule-wrap">
            <div className="sq-capsule-fill xp" style={{ width: `${xpPct}%` }} />
            <span className="sq-capsule-text">{resources.xp}/{neededXp}</span>
          </div>
          <div className="sq-star-wrap">
            <img src="/assets/ui/hud_star.png" alt="Уровень" />
            <span>{resources.level}</span>
          </div>
        </div>
        <button
          className="sq-floppy-btn"
          onClick={onOpenSettings}
          title="Игра сохранена автоматически! Нажми для настроек и облака"
        >
          <img src="/assets/ui/sq/hud_floppy.png" alt="Сохранить" />
        </button>
      </div>
    </div>
  );
};
