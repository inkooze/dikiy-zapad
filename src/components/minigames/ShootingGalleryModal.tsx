import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';

interface ShootingGalleryModalProps {
  onClose: () => void;
  onComplete: (score: number, coins: number, xp: number) => void;
}

interface Target {
  id: number;
  x: number;
  y: number;
  vx: number;
  r: number;
  kind: 'bullseye' | 'bottle' | 'bandit' | 'horseshoe';
  pts: number;
  alive: boolean;
}

export const ShootingGalleryModal: React.FC<ShootingGalleryModalProps> = ({
  onClose,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'intro' | 'playing' | 'done'>('intro');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [combo, setCombo] = useState(0);
  const targetsRef = useRef<Target[]>([]);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);

  useEffect(() => {
    if (phase !== 'playing') return;
    targetsRef.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    setScore(0);
    setCombo(0);
    setTimeLeft(25);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let nextId = 1;
    let raf = 0;
    let last = performance.now();

    const spawnTimer = window.setInterval(() => {
      const lanes = [82, 162, 242];
      const y = lanes[Math.floor(Math.random() * lanes.length)];
      const dir = Math.random() < 0.5 ? 1 : -1;
      const roll = Math.random();
      const kind: Target['kind'] = roll < 0.14 ? 'horseshoe' : roll < 0.36 ? 'bandit' : roll < 0.68 ? 'bullseye' : 'bottle';
      targetsRef.current.push({
        id: nextId++,
        x: dir === 1 ? -35 : 595,
        y,
        vx: dir * (kind === 'horseshoe' ? 165 : kind === 'bandit' ? 125 : 95 + Math.random() * 45),
        r: kind === 'bottle' ? 20 : 26,
        kind,
        pts: kind === 'horseshoe' ? 30 : kind === 'bandit' ? 20 : kind === 'bottle' ? 15 : 10,
        alive: true,
      });
    }, 680);

    const clock = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPhase('done');
          const s = scoreRef.current;
          onComplete(s, Math.max(40, s * 3), Math.max(12, Math.round(s / 4)));
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;

      // Wooden shooting gallery backdrop
      ctx.fillStyle = '#5c3618';
      ctx.fillRect(0, 0, 560, 310);
      ctx.fillStyle = '#8a572c';
      ctx.fillRect(0, 0, 560, 18);
      for (const sy of [106, 186, 266]) {
        ctx.fillStyle = '#a86e38';
        ctx.fillRect(0, sy, 560, 14);
        ctx.strokeStyle = '#3b210d';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, sy, 560, 14);
      }

      for (const t of targetsRef.current) {
        if (!t.alive) continue;
        t.x += t.vx * dt;
        if (t.kind === 'bullseye') {
          for (const [rr, col] of [[24, '#e52521'], [17, '#fff'], [10, '#e52521'], [4, '#fff']] as [number, string][]) {
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(t.x, t.y, rr, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t.kind === 'bottle') {
          ctx.fillStyle = '#40c057';
          ctx.strokeStyle = '#1b4d0e';
          ctx.lineWidth = 2;
          ctx.fillRect(t.x - 9, t.y - 14, 18, 36); ctx.strokeRect(t.x - 9, t.y - 14, 18, 36);
          ctx.fillRect(t.x - 4, t.y - 24, 8, 12); ctx.strokeRect(t.x - 4, t.y - 24, 8, 12);
        } else {
          ctx.font = '34px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(t.kind === 'horseshoe' ? '🧲' : '🤠', t.x, t.y);
        }
      }
      targetsRef.current = targetsRef.current.filter((t) => t.alive && t.x > -60 && t.x < 620);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(spawnTimer);
      clearInterval(clock);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const shoot = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing') return;
    soundEngine.play('gunshot');
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 560;
    const my = ((e.clientY - rect.top) / rect.height) * 310;
    let hit = false;
    for (const t of targetsRef.current) {
      if (!t.alive) continue;
      if (Math.hypot(t.x - mx, t.y - my) <= t.r + 12) {
        t.alive = false;
        hit = true;
        comboRef.current += 1;
        const gained = t.pts + Math.min(20, comboRef.current * 2);
        scoreRef.current += gained;
        setScore(scoreRef.current);
        setCombo(comboRef.current);
        soundEngine.play('targetHit');
        break;
      }
    }
    if (!hit) {
      comboRef.current = 0;
      setCombo(0);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>🎯 Ковбойский тир</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-around', fontWeight: 900, marginBottom: 8 }}>
            <span>⏱️ Время: {timeLeft} с</span>
            <span>🏆 Очки: {score}</span>
            <span>🔥 Комбо: ×{combo}</span>
          </div>

          {phase === 'intro' ? (
            <div style={{ padding: 28 }}>
              <div style={{ fontSize: 58 }}>🎯</div>
              <p style={{ fontWeight: 700 }}>
                Стреляй по мишеням, бутылкам, разбойникам и золотым подковам за 25 секунд!
              </p>
              <button className="btn-green" style={{ fontSize: 18 }} onClick={() => setPhase('playing')}>
                Начать стрельбу!
              </button>
            </div>
          ) : phase === 'playing' ? (
            <canvas
              ref={canvasRef}
              width={560}
              height={310}
              onClick={shoot}
              style={{
                width: '100%',
                maxWidth: 560,
                borderRadius: 12,
                border: '4px solid #4a2a12',
                cursor: 'crosshair',
              }}
            />
          ) : (
            <div style={{ padding: 24 }}>
              <div style={{ fontSize: 52 }}>🏅</div>
              <h3>Раунд окончен! Очки: {score}</h3>
              <p style={{ fontWeight: 800, color: '#2f9b1a' }}>
                Награда: +{Math.max(40, score * 3)} монет и шанс предмета коллекции «Меткий стрелок»!
              </p>
              <button className="btn-green" onClick={() => setPhase('playing')}>
                Сыграть ещё раз
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
