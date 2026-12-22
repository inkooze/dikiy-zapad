import React, { useState } from 'react';
import { formatDuration } from '../game/catalog';
import type { LocationId, RanchState, ToolMode } from '../game/types';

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
  onSwitchLocation: (loc: LocationId) => void;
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
  onSwitchLocation,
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
  const activeLoc = ranch.activeLocation ?? 'main';

  return (
    <div className="right-sidebar">
      <div className="right-shortcuts" style={{ alignItems: 'center' }}>
        <button className="sq-bare-img-btn" onClick={onOpenTrading} title="Торговый квартал">
          <img src="/assets/ui/ui_kvartal.png" alt="Квартал" style={{ width: 52, height: 52, objectFit: 'contain' }} />
        </button>

        {/* Authentic wooden-framed Cup from ui_help/008.jpg! */}
        <button className="sq-bare-img-btn" onClick={onOpenMastery} title="Трофеи и Золотые статуи">
          <img src="/assets/ui/sq/hud_cup_framed.png" alt="Трофеи" style={{ width: 52, height: 52, borderRadius: 8 }} />
        </button>

        <button className="sq-bare-img-btn" onClick={onOpenPoker} title="Дикий Покер">
          <img src="/assets/ui/ui_poker.png" alt="Покер" style={{ width: 54, height: 42, objectFit: 'contain' }} />
        </button>

        {/* Wooden-framed Train / Station button (replaces ugly beige emoji pill!) */}
        <button
          className="sq-framed-side-btn"
          onClick={onOpenTrain}
          title={trainReady ? 'Поезд на станции — загрузить вагоны!' : `Поезд вернётся через ${formatDuration(trainSec)}`}
        >
          <img src="/assets/icons/bldg_povozka.png" alt="Поезд" />
          <span className="sq-framed-side-label">{trainReady ? 'Поезд' : formatDuration(trainSec)}</span>
          {trainReady && <span className="badge-dot" style={{ background: '#2f9b1a' }}>!</span>}
        </button>

        {/* Multi-location switcher: Основное ранчо <-> Северные Земли */}
        <button
          className="sq-framed-side-btn"
          onClick={() => onSwitchLocation(activeLoc === 'main' ? 'north' : 'main')}
          title={activeLoc === 'main' ? 'Отправиться в Северные Земли (Зима)!' : 'Вернуться на основное ранчо'}
        >
          <img
            src={activeLoc === 'main' ? '/assets/orig/bldg_santahouse.png' : '/assets/icons/bldg_ambar.png'}
            alt="Локация"
          />
          <span className="sq-framed-side-label">{activeLoc === 'main' ? 'Север' : 'Ранчо'}</span>
        </button>
      </div>

      {/* Authentic wooden plank Tool Popover */}
      {toolsOpen && (
        <div className="sq-tool-popover">
          <button className="sq-ctx-btn" onClick={() => { onSetToolMode('move'); setToolsOpen(false); }}>
            <img src="/assets/ui/sq/ctx_move.png" alt="" /> Переместить
          </button>
          <button className="sq-ctx-btn" onClick={() => { onSetToolMode('rotate'); setToolsOpen(false); }}>
            <img src="/assets/ui/sq/ctx_rotate.png" alt="" /> Повернуть
          </button>
          <button className="sq-ctx-btn" onClick={() => { onSetToolMode('store'); setToolsOpen(false); }}>
            <img src="/assets/ui/sq/ctx_barn.png" alt="" /> В сарай
          </button>
          <button className="sq-ctx-btn danger" onClick={() => { onSetToolMode('sell'); setToolsOpen(false); }}>
            <img src="/assets/ui/hud_coins.png" alt="" /> Продать
          </button>
        </div>
      )}

      {/* AUTHENTIC 2x4 Dark-Grey Settings Drawer with ALL 8 REAL EXTRACTED METALLIC ICONS (ui_help/008.jpg)! */}
      {drawerOpen && (
        <div className="settings-drawer sq-settings-drawer">
          <button
            className={`sq-drawer-img-btn ${ranch.sound.muted ? 'off' : ''}`}
            onClick={onToggleMute}
            title={ranch.sound.muted ? 'Включить музыку' : 'Отключить музыку'}
          >
            <img src="/assets/ui/sq/set_music.png" alt="Музыка" />
          </button>
          <button
            className={`sq-drawer-img-btn ${ranch.sound.muted ? 'off' : ''}`}
            onClick={onToggleMute}
            title={ranch.sound.muted ? 'Включить звуки' : 'Отключить звуки'}
          >
            <img src="/assets/ui/sq/set_sfx.png" alt="Звуки" />
          </button>
          <button className="sq-drawer-img-btn" onClick={onZoomIn} title="Приблизить (+)">
            <img src="/assets/ui/sq/set_zoom_in.png" alt="+" />
          </button>
          <button className="sq-drawer-img-btn" onClick={onZoomOut} title="Отдалить (−)">
            <img src="/assets/ui/sq/set_zoom_out.png" alt="−" />
          </button>
          <button
            className="sq-drawer-img-btn"
            onClick={() => {
              if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
              else document.exitFullscreen?.().catch(() => {});
            }}
            title="Полный экран"
          >
            <img src="/assets/ui/sq/set_fullscreen.png" alt="Полный экран" />
          </button>
          <button
            className={`sq-drawer-img-btn ${ranch.season === 'winter' ? 'active' : ''}`}
            onClick={onToggleSeason}
            title={ranch.season === 'winter' ? 'Переключить на Лето' : 'Переключить на Зиму'}
          >
            <img src="/assets/ui/sq/set_quality.png" alt="Сезон" />
          </button>
          <button className="sq-drawer-img-btn" onClick={onScreenshot} title="Снимок фермы (PNG)">
            <img src="/assets/ui/sq/set_camera.png" alt="Фото" />
          </button>
          <button
            className={`sq-drawer-img-btn ${animOn ? '' : 'off'}`}
            onClick={onToggleAnimations}
            title={animOn ? 'Отключить анимации' : 'Включить анимации'}
          >
            <img src="/assets/ui/sq/set_anim.png" alt="Анимации" />
          </button>
          <button
            className="sq-drawer-wide-btn"
            onClick={() => { onCenter(); setDrawerOpen(false); }}
            title="Камера в центр"
          >
            Центр
          </button>
          <button
            className="sq-drawer-wide-btn"
            onClick={() => { setDrawerOpen(false); onOpenSettings(); }}
            title="Скорость, сохранения и облако"
          >
            Опции
          </button>
        </div>
      )}

      {/* Bottom-Right 2x2 Parchment Control Pad + Real Gear toggle */}
      <div className="control-pad-wrap">
        <button
          className="gear-btn"
          onClick={() => { setToolsOpen(false); setDrawerOpen((d) => !d); }}
          title="Меню настроек (звук, масштаб, полный экран, зима, фото, анимации)"
          style={{ padding: 0, overflow: 'hidden' }}
        >
          <img src="/assets/ui/sq/set_gear.png" alt="Настройки" style={{ width: 30, height: 30, objectFit: 'cover' }} />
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
            title="Инструменты (переместить, повернуть, в сарай, продать)"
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
