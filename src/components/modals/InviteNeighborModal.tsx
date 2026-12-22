import React, { useState } from 'react';
import { isCloudConfigured } from '../../firebase/config';

interface InviteNeighborModalProps {
  myUid: string;
  onClose: () => void;
  onAddFriend: (uid: string) => void;
}

export const InviteNeighborModal: React.FC<InviteNeighborModalProps> = ({
  myUid,
  onClose,
  onAddFriend,
}) => {
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);

  const inviteUrl = `${window.location.origin}${window.location.pathname}?neighbor=${encodeURIComponent(myUid)}`;

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame narrow" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>👥 Добавить соседа</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <p style={{ marginTop: 0, fontWeight: 700, fontSize: 13.5 }}>
            Отправь эту ссылку родителям или друзьям — они появятся у тебя в нижней панели соседей, и вы сможете ходить друг к другу в гости!
          </p>
          <div style={{ background: '#fff9ea', border: '2px solid #b58c52', borderRadius: 10, padding: 10, marginBottom: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#6b4924' }}>Твой код ранчо:</div>
            <div style={{ fontWeight: 900, fontSize: 14, userSelect: 'text', wordBreak: 'break-all', margin: '4px 0' }}>{myUid}</div>
            <button className="btn-green" onClick={() => copy(inviteUrl)}>
              {copied ? 'Скопировано! ✓' : '📋 Скопировать ссылку-приглашение'}
            </button>
          </div>

          <div style={{ background: '#fff9ea', border: '2px solid #b58c52', borderRadius: 10, padding: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>Добавить друга по коду:</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Вставь код ранчо..."
                style={{ flex: 1, padding: '6px 10px', borderRadius: 8, border: '2px solid #8c5a2b', userSelect: 'text' }}
              />
              <button
                className="btn-gold"
                disabled={!code.trim()}
                onClick={() => {
                  onAddFriend(code.trim());
                  setCode('');
                }}
              >
                Добавить
              </button>
            </div>
          </div>

          {!isCloudConfigured && (
            <p style={{ fontSize: 11.5, color: '#8a5018', marginTop: 10 }}>
              Сейчас игра работает в локальном режиме — для живых посещений между разными компьютерами нужно подключить бесплатный проект Firebase. NPC-соседи (Маша, Шериф, Боб, Том) работают прямо сейчас!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
