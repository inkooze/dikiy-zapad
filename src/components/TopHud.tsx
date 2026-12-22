import React from 'react';
import { SPEED_CONFIG, formatDuration, xpForNextLevel } from '../game/catalog';
import type { RanchState } from '../game/types';

interface TopHudProps {
  ranch: RanchState;
  now: number;
  onEatFood: () => void;
  onOpenMarket: (tab?: string) => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  ranch,
  now,
  onEatFood,
  onOpenMarket,
}) => {
  const { resources, weather, speedMode, season } = ranch;
  const neededXp = xpForNextLevel(resources.level);
  const xpPct = Math.min(100, (resources.xp / neededXp) * 100);
  const energyPct = Math.min(100, (resources.energy / Math.max(1, resources.maxEnergy)) * 100);

  const regenSec = SPEED_CONFIG[speedMode].energyRegenSec;
  const energyWait =
    resources.energy < resources.maxEnergy
      ? Math.max(0, Math.ceil((regenSec * 1000 - (now - resources.lastEnergyTick)) / 1000))
      : 0;

  return (
    <div className="top-hud">
      <div className="hud-resources">
        {/* Stacked Bucks + Coins matching ui_help/008.jpg */}
        <div className="hud-stack">
          <div className="wood-bar" title="Агробаксы — за уровни, 15 коллекций/день, поезд и 5-й день входа">
            <img src="/assets/ui/hud_bucks.png" alt="Баксы" style={{ width: 26, height: 24, objectFit: 'contain' }} />
            <span>{resources.bucks}</span>
            <button className="hud-plus" onClick={() => onOpenMarket('extras')} title="Магазин бонусов">+</button>
          </div>
          <div className="wood-bar" title="Монеты">
            <img src="/assets/ui/hud_coins.png" alt="Монеты" style={{ width: 24, height: 22, objectFit: 'contain' }} />
            <span>{resources.coins.toLocaleString('ru-RU')}</span>
            <button className="hud-plus" onClick={() => onOpenMarket('crops')} title="Магазин">+</button>
          </div>
        </div>

        {/* Wood */}
        <div className="wood-bar" title="Дрова">
          <img src="/assets/ui/hud_wood.png" alt="Дрова" style={{ width: 24, height: 24, objectFit: 'contain' }} />
          <span>{resources.wood}</span>
        </div>

        {/* Food (pie slice, clickable to eat!) + Weather Forecast */}
        <div className="hud-stack">
          <div className="wood-bar food-btn" onClick={onEatFood} title="Нажми, чтобы съесть 5 еды (+5 энергии)!">
            <img src="/assets/ui/hud_food.png" alt="Еда" style={{ width: 24, height: 24, objectFit: 'contain' }} />
            <span>{resources.food}</span>
            <span style={{ fontSize: 10, color: '#ffe88a', marginLeft: 2 }}>+⚡</span>
          </div>
          <div className="weather-chip" title={weather.bonusText}>
            <span>{season === 'winter' ? '❄️' : weather.icon}</span>
            <span>{season === 'winter' ? 'Снежно' : weather.name}</span>
          </div>
        </div>

        {/* Energy bar */}
        <div className="hud-stack">
          <div className="wood-bar" style={{ minWidth: 146 }} title="Энергия (1 ед. восстанавливается автоматически)">
            <img src="/assets/ui/hud_energy.png" alt="Энергия" style={{ width: 20, height: 25, objectFit: 'contain' }} />
            <div className="hud-progress-wrap">
              <div className="hud-progress-fill energy" style={{ width: `${energyPct}%` }} />
              <span className="hud-progress-text">{resources.energy}/{resources.maxEnergy}</span>
            </div>
          </div>
          {energyWait > 0 && (
            <div className="weather-chip" style={{ alignSelf: 'center' }}>
              <span>+1⚡ через {formatDuration(energyWait)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right side: XP bar + Gold Star + Floppy Save indicator matching ui_help/008.jpg */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, pointerEvents: 'auto' }}>
        <div className="wood-bar" style={{ minWidth: 162, paddingRight: 4 }} title={`Опыт: ${resources.xp}/${neededXp}`}>
          <div className="hud-progress-wrap">
            <div className="hud-progress-fill xp" style={{ width: `${xpPct}%` }} />
            <span className="hud-progress-text">{resources.xp}/{neededXp}</span>
          </div>
          <div style={{ position: 'relative', width: 34, height: 34, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: 2 }}>
            <img src="/assets/ui/hud_star.png" alt="Ур." style={{ width: 34, height: 34, objectFit: 'contain' }} />
            <span style={{ position: 'absolute', fontWeight: 900, fontSize: 13, color: '#3b2000', textShadow: '0 1px 0 rgba(255,255,255,0.6)' }}>
              {resources.level}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="rancher-badge">{ranch.rancherName}</div>
          <div
            className="hud-mini-btn"
            style={{ width: 26, height: 26, fontSize: 13, background: '#e8ecef', borderColor: '#586776', cursor: 'default' }}
            title="Игра автоматически сохранена!"
          >
            💾
          </div>
        </div>
      </div>
    </div>
  );
};
