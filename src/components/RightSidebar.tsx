import React, { useState } from 'react';
import { formatDuration } from '../game/catalog';
import type { RanchState, ToolMode } from '../game/types';

interface RightSidebarProps {
  ranch: RanchState;
  now: number;
  toolMode: ToolMode;
  onSetToolMode: (m: ToolMode) => void;
  onOpenMarket: () => void;
  onOpenStorage: (tab?: string) => void;
  onOpenSettings: () => void;
  onOpenMastery: () => void;
  onOpenTrading: () => void;
  onOpenPoker: () => void;
  onOpenTrain: () => void;
  onToggleSeason: () => void;
  onToggleMute: () => void;
  onToggleAnimations: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenter: () => void;
  onScreenshot: () => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  ranch,
  now,
  toolMode,
  onSetToolMode,
  onOpenMarket,
  onOpenStorage,
  onOpenSettings,
  onOpenMastery,
  onOpenTrading,
  onOpenPoker,
  onOpenTrain,
  onToggleSeason,
  onToggleMute,
  onToggleAnimations,
  onZoomIn,
  onZoomOut,
  onCenter,
  onScreenshot,
}) => {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const giftCount = ranch.pendingGifts.length;
  const trainReady = ranch.train.status === 'at_station';
  const trainSec = Math.max(0, Math.ceil((ranch.train.returnsAt - now) / 1000));
  const animOn = ranch.animationsEnabled !== false;

  const imgBtnStyle: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.45))',
    transition: 'transform 0.1s',
  };

  return (
    <div className="right-sidebar">
      <div className="right-shortcuts" style={{ alignItems: 'center' }}>
        <button style={imgBtnStyle} onClick={onOpenTrading} title="Торговый квартал">
          <img src="/assets/ui/ui_kvartal.png" alt="Квартал" style={{ width: 52, height: 52, objectFit: 'contain' }} />
        </button>

        <button style={imgBtnStyle} onClick={onOpenMastery} title="Трофеи и Золотые статуи">
          <img src="/assets/ui/ui_cup.png" alt="Статуи" style={{ width: 52, height: 46, objectFit: 'contain' }} />
        </button>

        <button style={imgBtnStyle} onClick={onOpenPoker} title="Дикий Покер">
          <img src="/assets/ui/ui_poker.png" alt="Покер" style={{ width: 54, height: 42, objectFit: 'contain' }} />
        </button>

        <button className="feature-pill" style={{ minWidth: 56, padding: '3px 6px' }} onClick={onOpenTrain} title="Железная дорога">
          <span style={{ fontSize: 18 }}>🚂</span>
          <span>{trainReady ? 'Поезд!' : formatDuration(trainSec)}</span>
          {trainReady && <span className="badge-dot" style={{ background: '#2f9b1a' }}>!</span>}
        </button>
      </div>

      {toolsOpen && (
        <div className="tool-popover">
          <button className="btn-wood" onClick={() => { onSetToolMode('move'); setToolsOpen(false); }}>✋ Переместить</button>
          <button className="btn-wood" onClick={() => { onSetToolMode('rotate'); setToolsOpen(false); }}>🔄 Повернуть</button>
          <button className="btn-wood" onClick={() => { onSetToolMode('store'); setToolsOpen(false); }}>📦 На склад</button>
          <button className="btn-red" onClick={() => { onSetToolMode('sell'); setToolsOpen(false); }}>💰 Продать</button>
        </div>
      )}

      {/* Authentic Expandable 2x4 Dark-Grey Settings Drawer matching ui_help/008.jpg! */}
      {drawerOpen && (
        <div className="settings-drawer">
          <button
            className={`drawer-btn ${ranch.sound.muted ? 'off' : ''}`}
            onClick={onToggleMute}
            title={ranch.sound.muted ? 'Включить музыку и звуки' : 'Выключить звук'}
          >
            {ranch.sound.muted ? '🔇' : '🎵'}
          </button>
          <button className="drawer-btn" onClick={onCenter} title="Камера в центр">🎯</button>
          <button className="drawer-btn" onClick={onZoomIn} title="Приблизить (+)">➕</button>
          <button className="drawer-btn" onClick={onZoomOut} title="Отдалить (−)">➖</button>
          <button className="drawer-btn" onClick={onScreenshot} title="Сделать снимок (PNG)">📷</button>
          <button
            className={`drawer-btn ${ranch.season === 'winter' ? 'active' : ''}`}
            onClick={onToggleSeason}
            title={ranch.season === 'winter' ? 'Переключить на Лето' : 'Переключить на Зиму'}
          >
            {ranch.season === 'winter' ? '☀️' : '❄️'}
          </button>
          <button
            className={`drawer-btn ${animOn ? 'active' : 'off'}`}
            onClick={onToggleAnimations}
            title={animOn ? 'Отключить анимации' : 'Включить анимации'}
          >
            🎞️
          </button>
          <button
            className="drawer-btn"
            onClick={() => { setDrawerOpen(false); onOpenSettings(); }}
            title="Скорость, сохранения и облако"
          >
            ☁️
          </button>
        </div>
      )}

      {/* Bottom-Right 2x2 Parchment Control Pad + Gear toggle */}
      <div className="control-pad-wrap">
        <button
          className="gear-btn"
          onClick={() => { setToolsOpen(false); setDrawerOpen((d) => !d); }}
          title="Меню настроек (звук, масштаб, анимации, зима, облако)"
          style={{ padding: 2 }}
        >
          <img src="/assets/ui/ui_gear.png" alt="Настройки" style={{ width: 24, height: 24, objectFit: 'contain' }} />
        </button>
        <div className="control-pad">
          <button
            className={`pad-btn ${toolMode === 'cursor' ? 'active' : ''}`}
            onClick={() => { onSetToolMode('cursor'); setToolsOpen(false); }}
            title="Действие (курсор)"
            style={{ padding: 2 }}
          >
            <img src="/assets/ui/ui_cursor.png" alt="Курсор" style={{ width: 38, height: 38, objectFit: 'contain' }} />
          </button>
          <button
            className={`pad-btn ${toolMode !== 'cursor' ? 'active' : ''}`}
            onClick={() => { setDrawerOpen(false); setToolsOpen((o) => !o); }}
            title="Инструменты (переместить, повернуть, склад, продать)"
            style={{ padding: 2 }}
          >
            <img src="/assets/ui/ui_cross.png" alt="Инструменты" style={{ width: 38, height: 38, objectFit: 'contain' }} />
          </button>
          <button className="pad-btn" onClick={onOpenMarket} title="Магазин" style={{ padding: 2 }}>
            <img src="/assets/ui/ui_shop.png" alt="Магазин" style={{ width: 38, height: 38, objectFit: 'contain' }} />
          </button>
          <button
            className="pad-btn"
            onClick={() => onOpenStorage(giftCount > 0 ? 'gifts' : 'collections')}
            title="Склад, Коллекции и Подарки"
            style={{ padding: 2 }}
          >
            <img src="/assets/ui/ui_storage.png" alt="Склад" style={{ width: 38, height: 38, objectFit: 'contain' }} />
            {giftCount > 0 && <span className="badge-dot">{giftCount}</span>}
          </button>
        </div>
      </div>
    </div>
  );
};
