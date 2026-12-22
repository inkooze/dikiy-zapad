import React, { useRef, useState } from 'react';
import { SPEED_CONFIG } from '../../game/catalog';
import { isCloudConfigured } from '../../firebase/config';
import type { AvatarGender, RanchState, Season, SpeedMode } from '../../game/types';

interface SettingsModalProps {
  ranch: RanchState;
  cloudUserEmail: string | null;
  cloudStatus: string;
  onClose: () => void;
  onUpdate: (fn: (s: RanchState) => void) => void;
  onCloudAuth: (email: string, password: string, register: boolean) => Promise<void>;
  onResetRanch: () => void;
  onImportSave: (json: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  ranch,
  cloudUserEmail,
  cloudStatus,
  onClose,
  onUpdate,
  onCloudAuth,
  onResetRanch,
  onImportSave,
}) => {
  const [name, setName] = useState(ranch.rancherName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const exportSave = () => {
    const blob = new Blob([JSON.stringify(ranch, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dikiy-zapad-save-${ranch.rancherName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onImportSave(String(reader.result || ''));
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>⚙️ Настройки игры</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Speed mode */}
          <section style={{ background: '#fff9ea', border: '2px solid #b58c52', borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>⏱️ Темп игры</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(['accelerated', 'classic', 'relax'] as SpeedMode[]).map((m) => (
                <label
                  key={m}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 8,
                    background: ranch.speedMode === m ? '#ffe99e' : '#faf3e1',
                    border: `2px solid ${ranch.speedMode === m ? '#c87e0a' : '#d2bd92'}`,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="speedMode"
                    checked={ranch.speedMode === m}
                    onChange={() => onUpdate((s) => { s.speedMode = m; })}
                  />
                  <div>
                    <strong>{SPEED_CONFIG[m].label}</strong>
                    <div style={{ fontSize: 11.5, color: '#6b4924' }}>{SPEED_CONFIG[m].desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Season + Avatar */}
          <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ background: '#fff9ea', border: '2px solid #b58c52', borderRadius: 12, padding: 12 }}>
              <div style={{ fontWeight: 900, marginBottom: 6 }}>🌦️ Сезон</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['summer', 'winter'] as Season[]).map((se) => (
                  <button
                    key={se}
                    className={ranch.season === se ? 'btn-green' : 'btn-wood'}
                    onClick={() => onUpdate((s) => {
                      s.season = se;
                      if (se === 'winter') s.stats.winterToggled = (s.stats.winterToggled ?? 0) + 1;
                    })}
                  >
                    {se === 'summer' ? '☀️ Лето' : '❄️ Зима'}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ background: '#fff9ea', border: '2px solid #b58c52', borderRadius: 12, padding: 12 }}>
              <div style={{ fontWeight: 900, marginBottom: 6 }}>🤠 Персонаж</div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{ flex: 1, padding: '4px 8px', borderRadius: 6, border: '1.5px solid #8c5a2b', userSelect: 'text' }}
                  maxLength={24}
                />
                <button
                  className="btn-green"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => onUpdate((s) => { s.rancherName = name.trim() || 'Ковбой'; })}
                >
                  ОК
                </button>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['cowboy', 'cowgirl'] as AvatarGender[]).map((g) => (
                  <button
                    key={g}
                    className={ranch.avatarGender === g ? 'btn-gold' : 'btn-wood'}
                    style={{ flex: 1, fontSize: 11.5, padding: '4px 6px' }}
                    onClick={() => onUpdate((s) => { s.avatarGender = g; })}
                  >
                    {g === 'cowboy' ? 'Ковбой' : 'Ковбойша'}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Audio */}
          <section style={{ background: '#fff9ea', border: '2px solid #b58c52', borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>🔊 Звук и музыка</div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ fontSize: 12.5, fontWeight: 800 }}>
                Музыка: {Math.round(ranch.sound.musicVol * 100)}%
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={ranch.sound.musicVol}
                  onChange={(e) => onUpdate((s) => { s.sound.musicVol = Number(e.target.value); })}
                />
              </label>
              <label style={{ fontSize: 12.5, fontWeight: 800 }}>
                Эффекты: {Math.round(ranch.sound.sfxVol * 100)}%
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={ranch.sound.sfxVol}
                  onChange={(e) => onUpdate((s) => { s.sound.sfxVol = Number(e.target.value); })}
                />
              </label>
            </div>
          </section>

          {/* Cloud & Saves */}
          <section style={{ background: '#eef6ff', border: '2px solid #5e97c4', borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 900, marginBottom: 4 }}>☁️ Облако Firebase и резервные копии</div>
            <div style={{ fontSize: 12, marginBottom: 8 }}>{cloudStatus}</div>
            {isCloudConfigured && !cloudUserEmail && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                <input
                  type="email"
                  placeholder="Email (необязательно)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ padding: '5px 8px', borderRadius: 6, border: '1.5px solid #5e97c4', userSelect: 'text' }}
                />
                <input
                  type="password"
                  placeholder="Пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ padding: '5px 8px', borderRadius: 6, border: '1.5px solid #5e97c4', userSelect: 'text' }}
                />
                <button
                  className="btn-green"
                  style={{ fontSize: 12, padding: '4px 10px' }}
                  onClick={async () => {
                    try {
                      await onCloudAuth(email, password, true);
                      setAuthMsg('Аккаунт создан и привязан!');
                    } catch (err) {
                      setAuthMsg(String(err));
                    }
                  }}
                >
                  Создать
                </button>
                <button
                  className="btn-wood"
                  style={{ fontSize: 12, padding: '4px 10px' }}
                  onClick={async () => {
                    try {
                      await onCloudAuth(email, password, false);
                      setAuthMsg('Вход выполнен!');
                    } catch (err) {
                      setAuthMsg(String(err));
                    }
                  }}
                >
                  Войти
                </button>
                {authMsg && <div style={{ width: '100%', fontSize: 11.5, fontWeight: 700 }}>{authMsg}</div>}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn-wood" onClick={exportSave}>⬇️ Экспорт JSON</button>
              <button className="btn-wood" onClick={() => fileRef.current?.click()}>⬆️ Импорт JSON</button>
              <input ref={fileRef} type="file" accept=".json" hidden onChange={handleImport} />
              <button
                className="btn-red"
                style={{ marginLeft: 'auto' }}
                onClick={() => {
                  if (window.confirm('Точно сбросить всё ранчо и начать заново?')) onResetRanch();
                }}
              >
                Сброс ранчо
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
