import React, { useState } from 'react';
import type { NeighborProfile, RanchState } from '../../../game/types';

interface PostOfficeModalProps {
  ranch: RanchState;
  neighbors: NeighborProfile[];
  onClose: () => void;
  onClaimGift: (giftId: string) => void;
  onClaimAllGifts: () => void;
  onSendGiftToMany: (uids: string[], itemKind: 'material' | 'energy' | 'food', itemId: string, label: string) => void;
  onRequestStamps: () => void;
}

const GIFT_CHOICES: Array<{ id: string; kind: 'material' | 'energy' | 'food'; label: string; icon: string }> = [
  { id: 'nails', kind: 'material', label: 'Гвозди', icon: '/assets/ui/sq/mat_nails.png' },
  { id: 'planks', kind: 'material', label: 'Доски', icon: '/assets/ui/sq/mat_plane.png' },
  { id: 'rope', kind: 'material', label: 'Верёвка', icon: '/assets/ui/sq/mat_rope.png' },
  { id: 'glass', kind: 'material', label: 'Стекло', icon: '/assets/ui/sq/mat_mirror.png' },
  { id: 'energy', kind: 'energy', label: 'Энергия +3', icon: '/assets/ui/hud_energy.png' },
  { id: 'food', kind: 'food', label: 'Пирог (+15 еды)', icon: '/assets/ui/hud_food.png' },
];

export const PostOfficeModal: React.FC<PostOfficeModalProps> = ({
  ranch,
  neighbors,
  onClose,
  onClaimGift,
  onClaimAllGifts,
  onSendGiftToMany,
  onRequestStamps,
}) => {
  const [tab, setTab] = useState<'inbox' | 'send'>(ranch.pendingGifts.length > 0 ? 'inbox' : 'send');
  const [selectedGift, setSelectedGift] = useState(GIFT_CHOICES[0]);
  const [checked, setChecked] = useState<string[]>(() => neighbors.slice(0, 3).map((n) => n.uid));

  const stamps = ranch.stamps ?? 4;

  const toggleNeighbor = (uid: string) => {
    setChecked((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #b84b2a 0%, #87321a 100%)',
            borderBottom: '3px solid #591e0d',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Почта Дикого Запада
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        {/* Terracotta Post Office stamp bar (matches pochta/008.jpg!) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '8px 14px',
            background: 'linear-gradient(180deg, #f3dfba 0%, #e5c792 100%)',
            borderBottom: '2px solid #9e733b',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/assets/vk/bldg_pochta.png" alt="" style={{ width: 48, height: 40, objectFit: 'contain' }} />
            <div>
              <div style={{ fontWeight: 900, color: '#4d2808', fontSize: 14 }}>
                Почтовые марки: <span style={{ color: '#b5281c' }}>{stamps} шт.</span>
              </div>
              <div style={{ fontSize: 11.5, color: '#6e4720' }}>Каждая посылка соседям тратит 1 марку (пополняется каждый день)</div>
            </div>
          </div>
          <button className="btn-blue" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={onRequestStamps}>
            Попросить марки (+3)
          </button>
        </div>

        <div className="modal-tabs" style={{ padding: '8px 14px 0', display: 'flex', gap: 6 }}>
          <button className={`sq-tab ${tab === 'inbox' ? 'active' : ''}`} onClick={() => setTab('inbox')}>
            Получить ({ranch.pendingGifts.length})
          </button>
          <button className={`sq-tab ${tab === 'send' ? 'active' : ''}`} onClick={() => setTab('send')}>
            Отправить посылку
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          {tab === 'inbox' ? (
            ranch.pendingGifts.length === 0 ? (
              <div className="sq-card" style={{ padding: 24, textAlign: 'center', fontWeight: 800 }}>
                Входящий ящик пуст. Помоги соседям или отправь посылку — они обязательно ответят!
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                  <button className="btn-green" style={{ padding: '6px 14px' }} onClick={onClaimAllGifts}>
                    Забрать всё ({ranch.pendingGifts.length})
                  </button>
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {ranch.pendingGifts.map((g) => (
                    <div key={g.id} className="sq-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px' }}>
                      <div>
                        <div style={{ fontWeight: 900, color: '#4d2b10' }}>{g.label}</div>
                        <div style={{ fontSize: 11.5, color: '#7a542d' }}>От: {g.fromName}</div>
                      </div>
                      <button className="btn-green" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => onClaimGift(g.id)}>
                        Принять
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )
          ) : (
            <div>
              <div style={{ fontWeight: 900, color: '#4d2b10', marginBottom: 8 }}>1. Выберите подарок:</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 8, marginBottom: 14 }}>
                {GIFT_CHOICES.map((g) => (
                  <button
                    key={g.id}
                    className="sq-card"
                    onClick={() => setSelectedGift(g)}
                    style={{
                      cursor: 'pointer',
                      borderColor: selectedGift.id === g.id ? '#2f9b1a' : '#9d7441',
                      background: selectedGift.id === g.id ? '#e9f7dd' : undefined,
                      padding: 8,
                    }}
                  >
                    <img src={g.icon} alt="" style={{ width: 34, height: 34, objectFit: 'contain' }} />
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#4d2b10' }}>{g.label}</div>
                  </button>
                ))}
              </div>

              <div style={{ fontWeight: 900, color: '#4d2b10', marginBottom: 8 }}>
                2. Кому отправить ({checked.length} выбрано):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 6, marginBottom: 14 }}>
                {neighbors.map((n) => {
                  const isOn = checked.includes(n.uid);
                  return (
                    <label
                      key={n.uid}
                      className="sq-card"
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        cursor: 'pointer',
                        borderColor: isOn ? '#2f9b1a' : '#9d7441',
                      }}
                    >
                      <input type="checkbox" checked={isOn} onChange={() => toggleNeighbor(n.uid)} />
                      <img
                        src={n.portrait || '/assets/ui/portrait_cowboy.png'}
                        alt=""
                        style={{ width: 28, height: 28, borderRadius: 4, objectFit: 'cover' }}
                      />
                      <span style={{ fontWeight: 800, fontSize: 12.5, color: '#4d2b10' }}>{n.name}</span>
                    </label>
                  );
                })}
              </div>

              <div style={{ textAlign: 'center' }}>
                <button
                  className="btn-green"
                  style={{ fontSize: 14.5, padding: '8px 22px' }}
                  disabled={checked.length === 0 || stamps < 1}
                  onClick={() => {
                    const count = Math.min(checked.length, stamps);
                    onSendGiftToMany(checked.slice(0, count), selectedGift.kind, selectedGift.id, selectedGift.label);
                  }}
                >
                  Отправить «{selectedGift.label}» ({Math.min(checked.length, stamps)} марок)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
