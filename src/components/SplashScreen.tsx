import React, { useState } from 'react';
import type { AvatarGender } from '../game/types';

interface SplashScreenProps {
  hasExistingSave: boolean;
  existingName?: string;
  onStart: (name: string, gender: AvatarGender) => void;
  onContinue: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  hasExistingSave,
  existingName,
  onStart,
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
        backgroundPosition: 'center 25%',
        alignItems: 'flex-end',
        paddingBottom: 22,
      }}
    >
      <div className="splash-card" style={{ width: 'min(460px, 92vw)', padding: '14px 20px 14px', borderWidth: 5 }}>
        <p style={{ margin: '0 0 6px', fontSize: 12.5, fontWeight: 800, color: '#4d2c12' }}>
          То самое ранчо из «Моего Мира» и ВК — оригинальная графика из альбомов!
        </p>

        {hasExistingSave && !showNew ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            <button
              className="btn-green"
              style={{ fontSize: 17, padding: '10px 28px', width: '100%' }}
              onClick={onContinue}
            >
              Продолжить на ранчо ({existingName || 'Фермер'})
            </button>
            <button className="btn-wood" style={{ fontSize: 12.5 }} onClick={() => setShowNew(true)}>
              Начать новое ранчо
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onStart(name.trim() || 'Ковбой', gender);
            }}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <input
                type="text"
                className="splash-input"
                style={{ margin: 0, padding: '7px 10px', fontSize: 15, flex: 1 }}
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Имя фермера"
              />
              <button
                type="button"
                className={`gender-btn ${gender === 'cowboy' ? 'active' : ''}`}
                onClick={() => setGender('cowboy')}
                style={{ flex: '0 0 auto', padding: '5px 10px', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <img src="/assets/ui/portrait_cowboy.png" alt="" style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }} />
                М
              </button>
              <button
                type="button"
                className={`gender-btn ${gender === 'cowgirl' ? 'active' : ''}`}
                onClick={() => setGender('cowgirl')}
                style={{ flex: '0 0 auto', padding: '5px 10px', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <img src="/assets/ui/portrait_masha_summer.png" alt="" style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }} />
                Ж
              </button>
            </div>
            <button type="submit" className="btn-green" style={{ fontSize: 17, padding: '9px 24px', width: '100%' }}>
              Играть!
            </button>
            {hasExistingSave && (
              <button type="button" className="btn-wood" style={{ marginTop: 6, width: '100%', padding: '5px 12px', fontSize: 12 }} onClick={() => setShowNew(false)}>
                Назад к сохранению
              </button>
            )}
          </form>
        )}

        <div style={{ marginTop: 6, fontSize: 10.5, fontWeight: 700, color: '#7a542d' }}>
          100% бесплатно • Без доната • Оригинальные спрайты «Дикий Запад» (2010–2019)
        </div>
      </div>
    </div>
  );
};
