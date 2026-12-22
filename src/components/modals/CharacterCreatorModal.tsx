import React, { useEffect, useRef, useState } from 'react';
import {
  BOTTOM_OPTIONS,
  BROW_OPTIONS,
  CLOTH_COLORS,
  COSTUME_PRESETS,
  EAR_OPTIONS,
  EYE_COLORS,
  EYE_OPTIONS,
  FACIAL_HAIR_OPTIONS,
  HAIR_COLORS,
  HAIR_OPTIONS,
  HAT_OPTIONS,
  MOUTH_OPTIONS,
  NOSE_OPTIONS,
  SHOE_OPTIONS,
  SKIN_TONES,
  TOP_OPTIONS,
  createDefaultAvatar,
  randomizeAvatar,
} from '../../game/avatarCatalog';
import { drawAvatar } from '../../engine/avatarRenderer';
import type { AvatarAppearance, AvatarGender } from '../../game/types';

type TabId =
  | 'costumes'
  | 'hair'
  | 'hat'
  | 'face'
  | 'eyes'
  | 'mouth'
  | 'nose'
  | 'brows'
  | 'ears'
  | 'beard'
  | 'top'
  | 'bottom';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'costumes', label: 'Костюмы' },
  { id: 'hair', label: 'Волосы' },
  { id: 'hat', label: 'Шляпы' },
  { id: 'face', label: 'Лицо' },
  { id: 'eyes', label: 'Глаза' },
  { id: 'mouth', label: 'Рот' },
  { id: 'nose', label: 'Нос' },
  { id: 'brows', label: 'Брови' },
  { id: 'ears', label: 'Уши' },
  { id: 'beard', label: 'Усы и борода' },
  { id: 'top', label: 'Верх' },
  { id: 'bottom', label: 'Низ и обувь' },
];

interface MiniPreviewProps {
  appearance: AvatarAppearance;
  size?: number;
  zoomFace?: boolean;
}

const MiniPreview: React.FC<MiniPreviewProps> = ({ appearance, size = 76, zoomFace = false }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (zoomFace) {
      drawAvatar(ctx, c.width / 2, c.height + 38, 128, appearance);
    } else {
      drawAvatar(ctx, c.width / 2, c.height - 4, size * 0.9, appearance);
    }
  }, [appearance, size, zoomFace]);
  return <canvas ref={ref} width={size} height={size} style={{ display: 'block', margin: '0 auto' }} />;
};

interface CharacterCreatorModalProps {
  initialName: string;
  initialAvatar: AvatarAppearance;
  confirmLabel?: string;
  onSave: (name: string, avatar: AvatarAppearance) => void;
  onClose?: () => void;
}

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  initialName,
  initialAvatar,
  confirmLabel = 'Сохранить образ',
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState<AvatarAppearance>({ ...initialAvatar });
  const [tab, setTab] = useState<TabId>('costumes');
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = mainCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    // Ground oval shadow
    ctx.fillStyle = 'rgba(80, 65, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(c.width / 2, c.height - 26, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    drawAvatar(ctx, c.width / 2, c.height - 26, 226, avatar);
  }, [avatar]);

  const setGender = (g: AvatarGender) => {
    setAvatar((prev) => ({
      ...createDefaultAvatar(g),
      skinTone: prev.skinTone,
      eyeColor: prev.eyeColor,
      hairColor: prev.hairColor,
    }));
  };

  const renderSwatchRow = (
    items: readonly { id: string; name: string; color: string }[],
    current: string,
    onPick: (color: string) => void
  ) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginBottom: 10 }}>
      {items.map((it) => (
        <button
          key={it.id}
          title={it.name}
          onClick={() => onPick(it.color)}
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: it.color,
            border: current === it.color ? '3px solid #2b1607' : '2px solid #997648',
            boxShadow: current === it.color ? '0 0 0 2px #ffd449' : 'none',
            cursor: 'pointer',
            padding: 0,
          }}
        />
      ))}
    </div>
  );

  const renderOptionGrid = (
    options: Array<{ id: string; name: string; preview: AvatarAppearance; active: boolean; apply: () => void; zoomFace?: boolean }>
  ) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 10,
        maxHeight: 280,
        overflowY: 'auto',
        padding: 4,
      }}
    >
      {options.map((opt) => (
        <button
          key={opt.id}
          onClick={opt.apply}
          style={{
            background: opt.active ? '#fff3c4' : '#fbf4e0',
            border: opt.active ? '3px solid #c97f0a' : '2px solid #a88652',
            borderRadius: 8,
            padding: '6px 4px 5px',
            cursor: 'pointer',
            boxShadow: opt.active ? '0 0 0 2px #ffd449 inset' : 'inset 0 1px 0 #fff',
          }}
        >
          <MiniPreview appearance={opt.preview} size={74} zoomFace={opt.zoomFace} />
          <div style={{ fontSize: 11, fontWeight: 800, color: '#3b2109', marginTop: 3, lineHeight: 1.1 }}>
            {opt.name}
          </div>
        </button>
      ))}
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'stretch',
          maxWidth: 820,
          width: '96vw',
          position: 'relative',
        }}
      >
        {/* LEFT PARCHMENT SCROLL (matches ui_help_full/017.jpg!) */}
        <div
          style={{
            flex: '0 0 278px',
            background: 'linear-gradient(180deg, #f7ecd0 0%, #ebd6a7 100%)',
            border: '5px solid #593312',
            borderRadius: 12,
            padding: '14px 14px 16px',
            boxShadow: '0 14px 36px rgba(0,0,0,0.58), inset 0 0 0 2px #c89d58',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 900, color: '#4d2808', textShadow: '0 1px 0 #fff7e0', textAlign: 'center' }}>
            Подберите себе образ
          </div>
          <input
            type="text"
            value={name}
            maxLength={22}
            onChange={(e) => setName(e.target.value)}
            placeholder="Имя фермера..."
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 7,
              border: '2px solid #8a622e',
              background: '#fff9ec',
              textAlign: 'center',
              fontSize: 15,
              fontWeight: 800,
              color: '#3b2109',
            }}
          />
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: 256,
              background: '#fbf5e4',
              border: '3px solid #a8844c',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <canvas ref={mainCanvasRef} width={220} height={248} />
            {/* Pink ♀ & Blue ♂ toggles right on preview edge matching 017.jpg */}
            <div style={{ position: 'absolute', right: 8, bottom: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                onClick={() => setGender('cowgirl')}
                title="Девушка"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: avatar.gender === 'cowgirl' ? '#f472b6' : '#f9d6e6',
                  border: '2.5px solid #9d174d',
                  color: '#fff',
                  fontSize: 18,
                  fontWeight: 900,
                  cursor: 'pointer',
                  boxShadow: avatar.gender === 'cowgirl' ? '0 0 0 2px #fff' : 'none',
                }}
              >
                ♀
              </button>
              <button
                onClick={() => setGender('cowboy')}
                title="Парень"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: avatar.gender === 'cowboy' ? '#38bdf8' : '#d0eaf9',
                  border: '2.5px solid #0369a1',
                  color: '#fff',
                  fontSize: 18,
                  fontWeight: 900,
                  cursor: 'pointer',
                  boxShadow: avatar.gender === 'cowboy' ? '0 0 0 2px #fff' : 'none',
                }}
              >
                ♂
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, width: '100%' }}>
            <button
              className="btn-blue"
              style={{ flex: 1, padding: '8px 6px', fontSize: 13 }}
              onClick={() => setAvatar(randomizeAvatar(avatar.gender))}
            >
              Случайно
            </button>
            {onClose && (
              <button className="btn-wood" style={{ padding: '8px 12px', fontSize: 13 }} onClick={onClose}>
                Отмена
              </button>
            )}
          </div>
          <button
            className="btn-green"
            style={{ width: '100%', padding: '10px', fontSize: 16 }}
            onClick={() => onSave(name.trim() || 'Ковбой', avatar)}
          >
            {confirmLabel}
          </button>
        </div>

        {/* RIGHT PARCHMENT TABS + 3x2 GRID */}
        <div
          style={{
            flex: 1,
            background: 'linear-gradient(180deg, #f7ecd0 0%, #ebd6a7 100%)',
            border: '5px solid #593312',
            borderRadius: 12,
            padding: '14px 16px',
            boxShadow: '0 14px 36px rgba(0,0,0,0.58), inset 0 0 0 2px #c89d58',
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
          }}
        >
          {onClose && (
            <button
              className="sq-close-x-btn"
              onClick={onClose}
              style={{ position: 'absolute', top: -10, right: -10, zIndex: 5 }}
              title="Закрыть"
            >
              <img src="/assets/ui/sq/btn_close_x.png" alt="×" style={{ width: 34, height: 34 }} />
            </button>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 10 }}>
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  padding: '6px 4px',
                  borderRadius: 7,
                  border: tab === t.id ? '2px solid #593312' : '2px solid #7d5329',
                  background:
                    tab === t.id
                      ? 'linear-gradient(180deg, #fff8e4 0%, #f2d99b 100%)'
                      : 'linear-gradient(180deg, #c99d66 0%, #9b6c39 100%)',
                  color: tab === t.id ? '#3b2109' : '#fff8e8',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            style={{
              background: '#fff8e6',
              border: '2px solid #a8844c',
              borderRadius: 8,
              padding: '6px 8px',
              textAlign: 'center',
              fontSize: 12,
              fontWeight: 800,
              color: '#5a3918',
              marginBottom: 8,
            }}
          >
            Выберите один из пунктов для предпросмотра на персонаже
          </div>

          {tab === 'costumes' &&
            renderOptionGrid(
              COSTUME_PRESETS.map((p) => ({
                id: p.id,
                name: p.name,
                preview: { ...avatar, ...p.patch, gender: p.gender },
                active: avatar.top === p.patch.top && avatar.hat === p.patch.hat,
                apply: () => setAvatar((prev) => ({ ...prev, ...p.patch, gender: p.gender })),
              }))
            )}

          {tab === 'hair' && (
            <>
              {renderSwatchRow(HAIR_COLORS, avatar.hairColor, (c) => setAvatar((p) => ({ ...p, hairColor: c })))}
              {renderOptionGrid(
                HAIR_OPTIONS.map((h) => ({
                  id: h.id,
                  name: h.name,
                  preview: { ...avatar, hairStyle: h.id, hat: 'none' },
                  active: avatar.hairStyle === h.id,
                  apply: () => setAvatar((p) => ({ ...p, hairStyle: h.id })),
                  zoomFace: true,
                }))
              )}
            </>
          )}

          {tab === 'hat' &&
            renderOptionGrid(
              HAT_OPTIONS.map((h) => ({
                id: h.id,
                name: h.name,
                preview: { ...avatar, hat: h.id },
                active: avatar.hat === h.id,
                apply: () => setAvatar((p) => ({ ...p, hat: h.id })),
                zoomFace: true,
              }))
            )}

          {tab === 'face' && (
            <>
              {renderSwatchRow(SKIN_TONES, avatar.skinTone, (c) => setAvatar((p) => ({ ...p, skinTone: c })))}
              {renderOptionGrid(
                (['round', 'oval', 'square'] as const).map((fs) => ({
                  id: fs,
                  name: fs === 'round' ? 'Круглое' : fs === 'oval' ? 'Овальное' : 'Волевое',
                  preview: { ...avatar, faceShape: fs },
                  active: avatar.faceShape === fs,
                  apply: () => setAvatar((p) => ({ ...p, faceShape: fs })),
                  zoomFace: true,
                }))
              )}
            </>
          )}

          {tab === 'eyes' && (
            <>
              {renderSwatchRow(EYE_COLORS, avatar.eyeColor, (c) => setAvatar((p) => ({ ...p, eyeColor: c })))}
              {renderOptionGrid(
                EYE_OPTIONS.map((e) => ({
                  id: e.id,
                  name: e.name,
                  preview: { ...avatar, eyes: e.id },
                  active: avatar.eyes === e.id,
                  apply: () => setAvatar((p) => ({ ...p, eyes: e.id })),
                  zoomFace: true,
                }))
              )}
            </>
          )}

          {tab === 'mouth' &&
            renderOptionGrid(
              MOUTH_OPTIONS.map((m) => ({
                id: m.id,
                name: m.name,
                preview: { ...avatar, mouth: m.id },
                active: avatar.mouth === m.id,
                apply: () => setAvatar((p) => ({ ...p, mouth: m.id })),
                zoomFace: true,
              }))
            )}

          {tab === 'nose' &&
            renderOptionGrid(
              NOSE_OPTIONS.map((n) => ({
                id: n.id,
                name: n.name,
                preview: { ...avatar, nose: n.id },
                active: avatar.nose === n.id,
                apply: () => setAvatar((p) => ({ ...p, nose: n.id })),
                zoomFace: true,
              }))
            )}

          {tab === 'brows' &&
            renderOptionGrid(
              BROW_OPTIONS.map((b) => ({
                id: b.id,
                name: b.name,
                preview: { ...avatar, brows: b.id },
                active: avatar.brows === b.id,
                apply: () => setAvatar((p) => ({ ...p, brows: b.id })),
                zoomFace: true,
              }))
            )}

          {tab === 'ears' &&
            renderOptionGrid(
              EAR_OPTIONS.map((e) => ({
                id: e.id,
                name: e.name,
                preview: { ...avatar, ears: e.id, hat: 'none' },
                active: avatar.ears === e.id,
                apply: () => setAvatar((p) => ({ ...p, ears: e.id })),
                zoomFace: true,
              }))
            )}

          {tab === 'beard' && (
            <>
              {renderSwatchRow(HAIR_COLORS, avatar.hairColor, (c) => setAvatar((p) => ({ ...p, hairColor: c })))}
              {renderOptionGrid(
                FACIAL_HAIR_OPTIONS.map((f) => ({
                  id: f.id,
                  name: f.name,
                  preview: { ...avatar, facialHair: f.id },
                  active: avatar.facialHair === f.id,
                  apply: () => setAvatar((p) => ({ ...p, facialHair: f.id })),
                  zoomFace: true,
                }))
              )}
            </>
          )}

          {tab === 'top' && (
            <>
              {renderSwatchRow(CLOTH_COLORS, avatar.topColor, (c) => setAvatar((p) => ({ ...p, topColor: c })))}
              {renderOptionGrid(
                TOP_OPTIONS.map((t) => ({
                  id: t.id,
                  name: t.name,
                  preview: { ...avatar, top: t.id },
                  active: avatar.top === t.id,
                  apply: () => setAvatar((p) => ({ ...p, top: t.id })),
                }))
              )}
            </>
          )}

          {tab === 'bottom' && (
            <>
              {renderSwatchRow(CLOTH_COLORS, avatar.bottomColor, (c) => setAvatar((p) => ({ ...p, bottomColor: c })))}
              {renderOptionGrid([
                ...BOTTOM_OPTIONS.map((b) => ({
                  id: `b_${b.id}`,
                  name: b.name,
                  preview: { ...avatar, bottom: b.id },
                  active: avatar.bottom === b.id,
                  apply: () => setAvatar((p) => ({ ...p, bottom: b.id })),
                })),
                ...SHOE_OPTIONS.map((sh) => ({
                  id: `s_${sh.id}`,
                  name: sh.name,
                  preview: { ...avatar, shoes: sh.id },
                  active: avatar.shoes === sh.id,
                  apply: () => setAvatar((p) => ({ ...p, shoes: sh.id })),
                })),
              ])}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
