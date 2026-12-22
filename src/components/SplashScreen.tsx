import React, { useState } from 'react';
import type { AvatarGender } from '../game/types';

interface SplashScreenProps {
  hasExistingSave: boolean;
  existingName?: string;
  onStart: (name: string, gender: AvatarGender) => void;
  onCustomize?: (name: string, gender: AvatarGender) => void;
  onContinue: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  hasExistingSave,
  existingName,
  onStart,
  onCustomize,
  onContinue,
}) => {
  const [name, setName] = useState(existingName || 'Роман');
  const [gender, setGender] = useState<AvatarGender>('cowboy');
  const [showNew, setShowNew] = useState(!hasExistingSave);

  return (
    <div
      className="splash-overlay"
      style={{
        backgroundImage: 'url(/assets/ui/splash_hd.jpg)',
        backgroundPosition: 'center 28%',
        alignItems: 'flex-end',
        paddingBottom: 6,
      }}
    >
      <div className="sq-splash-ribbon">
        {hasExistingSave && !showNew ? (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              className="btn-green"
              style={{ fontSize: 16, padding: '9px 26px' }}
              onClick={onContinue}
            >
              Продолжить ({existingName || 'Фермер'})
            </button>
            <button className="btn-wood" style={{ fontSize: 12.5, padding: '8px 14px' }} onClick={() => setShowNew(true)}>
              Новое ранчо
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onStart(name.trim() || 'Ковбой', gender);
            }}
            style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}
          >
            <input
              type="text"
              className="splash-input"
              style={{ margin: 0, padding: '6px 10px', fontSize: 14.5, width: 170 }}
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Имя фермера"
            />
            <button
              type="button"
              className={`gender-btn ${gender === 'cowboy' ? 'active' : ''}`}
              onClick={() => setGender('cowboy')}
              style={{ flex: '0 0 auto', padding: '5px 10px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <img src="/assets/vk/avatar_cowboy_clean.png" alt="" style={{ width: 20, height: 26, objectFit: 'contain' }} />
              Ковбой
            </button>
            <button
              type="button"
              className={`gender-btn ${gender === 'cowgirl' ? 'active' : ''}`}
              onClick={() => setGender('cowgirl')}
              style={{ flex: '0 0 auto', padding: '5px 10px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <img src="/assets/vk/avatar_cowgirl_vk.png" alt="" style={{ width: 20, height: 26, objectFit: 'contain' }} />
              Ковгёрл
            </button>
            <button type="submit" className="btn-green" style={{ fontSize: 16, padding: '8px 24px' }}>
              Играть!
            </button>
            {onCustomize && (
              <button
                type="button"
                className="btn-blue"
                style={{ fontSize: 13, padding: '7px 12px' }}
                onClick={() => onCustomize(name.trim() || 'Ковбой', gender)}
              >
                Настроить образ
              </button>
            )}
            {hasExistingSave && (
              <button type="button" className="btn-wood" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => setShowNew(false)}>
                Назад
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
