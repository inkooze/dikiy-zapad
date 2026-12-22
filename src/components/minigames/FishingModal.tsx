import React, { useEffect, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';

interface FishingModalProps {
  onClose: () => void;
  onCatch: (fishName: string, coins: number, food: number, xp: number) => void;
}

const FISH_LIST = [
  { name: 'Карась', icon: '🐟', coins: 35, food: 8, xp: 10 },
  { name: 'Окунь', icon: '🐠', coins: 50, food: 10, xp: 14 },
  { name: 'Щука', icon: '🦈', coins: 85, food: 16, xp: 20 },
  { name: 'Сом', icon: '🐋', coins: 110, food: 22, xp: 26 },
  { name: 'Золотая форель', icon: '✨', coins: 160, food: 25, xp: 34 },
];

export const FishingModal: React.FC<FishingModalProps> = ({ onClose, onCatch }) => {
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'bite' | 'caught'>('idle');
  const [lastFish, setLastFish] = useState(FISH_LIST[0]);
  const [barPos, setBarPos] = useState(50);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (phase !== 'waiting') return;
    const ms = 1400 + Math.random() * 1800;
    const t = window.setTimeout(() => {
      soundEngine.play('splash');
      setPhase('bite');
      setBarPos(50);
      setProgress(25);
    }, ms);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'bite') return;
    const id = window.setInterval(() => {
      setBarPos((p) => (p + (Math.random() - 0.5) * 28 + 100) % 100);
    }, 180);
    return () => clearInterval(id);
  }, [phase]);

  const cast = () => {
    soundEngine.play('splash');
    setPhase('waiting');
  };

  const reel = () => {
    if (phase !== 'bite') return;
    const inZone = barPos >= 22 && barPos <= 78;
    const next = progress + (inZone ? 34 : 18);
    if (next >= 100) {
      const fish = FISH_LIST[Math.floor(Math.random() * FISH_LIST.length)];
      setLastFish(fish);
      setPhase('caught');
      soundEngine.play('fishCatch');
      onCatch(fish.name, fish.coins, fish.food, fish.xp);
    } else {
      soundEngine.play('click');
      setProgress(next);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame narrow" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>🎣 Рыбалка на пруду</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <div
            style={{
              background: 'radial-gradient(circle, #2a8fc9 0%, #144d80 100%)',
              border: '5px solid #6b3c17',
              borderRadius: 16,
              padding: 24,
              color: '#fff',
              minHeight: 200,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
            }}
          >
            {phase === 'idle' && (
              <>
                <div style={{ fontSize: 54 }}>🎣</div>
                <div style={{ fontWeight: 800 }}>Закинь удочку в тихий пруд!</div>
                <button className="btn-green" onClick={cast}>Забросить поплавок</button>
              </>
            )}

            {phase === 'waiting' && (
              <>
                <div style={{ fontSize: 50 }}>🔴〰️</div>
                <div style={{ fontWeight: 800 }}>Ждём клёва...</div>
              </>
            )}

            {phase === 'bite' && (
              <>
                <div style={{ fontSize: 38 }}>🌊 КЛЮЁТ! ЖМИ!</div>
                <div style={{ position: 'relative', width: '100%', height: 22, background: '#112c47', borderRadius: 11, border: '2px solid #fff', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', left: '22%', width: '56%', top: 0, bottom: 0, background: 'rgba(82,222,74,0.55)' }} />
                  <div style={{ position: 'absolute', left: `${barPos}%`, top: 0, bottom: 0, width: 10, marginLeft: -5, background: '#ffd449', borderRadius: 4 }} />
                </div>
                <div style={{ width: '100%', height: 12, background: '#112c47', borderRadius: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${progress}%`, height: '100%', background: '#6eff47' }} />
                </div>
                <button className="btn-gold" style={{ fontSize: 17 }} onClick={reel}>
                  🎣 Подсечь и тянуть!
                </button>
              </>
            )}

            {phase === 'caught' && (
              <>
                <div style={{ fontSize: 56 }}>{lastFish.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 900 }}>Поймано: {lastFish.name}!</div>
                <div style={{ fontWeight: 700, color: '#ffe88a' }}>
                  +🪙{lastFish.coins} • +🥧{lastFish.food} еды • +⭐{lastFish.xp} опыта
                </div>
                <button className="btn-green" onClick={cast}>Закинуть ещё раз</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
