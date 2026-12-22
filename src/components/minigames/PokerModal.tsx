import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';

interface PokerModalProps {
  coins: number;
  hasSaloon: boolean;
  onClose: () => void;
  onFinishRound: (deltaCoins: number, won: boolean, xp: number, wonBuck: boolean) => void;
}

interface Card {
  suit: '♠' | '♥' | '♦' | '♣';
  rank: number; // 2..14 (14 = A)
}

const SUITS: Card['suit'][] = ['♠', '♥', '♦', '♣'];
const RANK_LABEL: Record<number, string> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

function makeDeck(): Card[] {
  const deck: Card[] = [];
  for (const s of SUITS) {
    for (let r = 2; r <= 14; r++) deck.push({ suit: s, rank: r });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function evaluateHand(hand: Card[]): { name: string; mult: number; buck?: boolean } {
  const ranks = hand.map((c) => c.rank).sort((a, b) => a - b);
  const suits = hand.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const freq = [...counts.values()].sort((a, b) => b - a);
  const isWheel = ranks.join(',') === '2,3,4,5,14';
  const isStraight = isWheel || ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1);

  if (isFlush && isStraight && ranks[0] === 10) return { name: 'ФЛЕШ-РОЯЛЬ!', mult: 50, buck: true };
  if (isFlush && isStraight) return { name: 'Стрит-флеш!', mult: 25, buck: true };
  if (freq[0] === 4) return { name: 'Каре!', mult: 14, buck: true };
  if (freq[0] === 3 && freq[1] === 2) return { name: 'Фулл-хаус!', mult: 9 };
  if (isFlush) return { name: 'Флеш!', mult: 6 };
  if (isStraight) return { name: 'Стрит!', mult: 5 };
  if (freq[0] === 3) return { name: 'Сет (тройка)!', mult: 3 };
  if (freq[0] === 2 && freq[1] === 2) return { name: 'Две пары!', mult: 2 };
  if (freq[0] === 2) {
    const pairRank = [...counts.entries()].find(([, v]) => v === 2)![0];
    if (pairRank >= 11) return { name: 'Пара валетов+', mult: 1 };
  }
  return { name: 'Нет комбинации', mult: 0 };
}

export const PokerModal: React.FC<PokerModalProps> = ({
  coins,
  hasSaloon,
  onClose,
  onFinishRound,
}) => {
  const stakes = hasSaloon ? [50, 200, 500, 1500] : [50, 200, 500];
  const [bet, setBet] = useState(50);
  const [deck, setDeck] = useState<Card[]>([]);
  const [hand, setHand] = useState<Card[]>([]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [phase, setPhase] = useState<'bet' | 'hold' | 'result'>('bet');
  const [resultText, setResultText] = useState('');

  const deal = () => {
    if (coins < bet) return;
    soundEngine.play('cardFlip');
    const d = makeDeck();
    setHand(d.slice(0, 5));
    setDeck(d.slice(5));
    setHeld([false, false, false, false, false]);
    setPhase('hold');
    setResultText('Выбери карты, которые хочешь оставить, и нажми «Обменять»!');
  };

  const draw = () => {
    soundEngine.play('cardFlip');
    let di = 0;
    const next = hand.map((c, idx) => (held[idx] ? c : deck[di++]));
    setHand(next);
    const ev = evaluateHand(next);
    setPhase('result');
    if (ev.mult > 0) {
      soundEngine.play('pokerWin');
      const net = bet * ev.mult - bet;
      const winTotal = bet * ev.mult;
      setResultText(`${ev.name} Выигрыш: +${winTotal} монет${ev.buck ? ' + 1 Агробакс!' : ''}`);
      onFinishRound(net, true, 18, Boolean(ev.buck));
    } else {
      setResultText('Не повезло в этот раз! Попробуй ещё!');
      onFinishRound(-bet, false, 6, false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>🃏 Дикий Покер {hasSaloon ? '(Салун: высокие ставки!)' : ''}</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="poker-table">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 800 }}>
              <span>Баланс: 🪙 {coins.toLocaleString('ru-RU')}</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span>Ставка:</span>
                {stakes.map((s) => (
                  <button
                    key={s}
                    className={bet === s ? 'btn-gold' : 'btn-wood'}
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    disabled={phase === 'hold'}
                    onClick={() => setBet(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="poker-cards">
              {hand.length === 0 ? (
                <div style={{ padding: '38px 0', fontWeight: 800, color: '#d7f3dc' }}>
                  Выбери ставку и нажми «Сдать карты»!
                </div>
              ) : (
                hand.map((c, idx) => {
                  const isRed = c.suit === '♥' || c.suit === '♦';
                  const lbl = RANK_LABEL[c.rank] ?? String(c.rank);
                  return (
                    <div
                      key={idx}
                      className={`playing-card ${isRed ? 'red' : 'black'} ${held[idx] ? 'held' : ''}`}
                      onClick={() => {
                        if (phase !== 'hold') return;
                        soundEngine.play('cardFlip');
                        setHeld((h) => h.map((v, i) => (i === idx ? !v : v)));
                      }}
                    >
                      {held[idx] && <span className="hold-tag">ОСТАВИТЬ</span>}
                      <div style={{ alignSelf: 'flex-start', fontSize: 18 }}>{lbl}{c.suit}</div>
                      <div style={{ fontSize: 34 }}>{c.suit}</div>
                      <div style={{ alignSelf: 'flex-end', fontSize: 18, transform: 'rotate(180deg)' }}>{lbl}{c.suit}</div>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ minHeight: 24, fontWeight: 900, color: '#ffe88a', marginBottom: 12 }}>
              {resultText}
            </div>

            {phase === 'hold' ? (
              <button className="btn-gold" style={{ fontSize: 16, padding: '9px 26px' }} onClick={draw}>
                🔄 Обменять карты
              </button>
            ) : (
              <button className="btn-green" style={{ fontSize: 16, padding: '9px 26px' }} disabled={coins < bet} onClick={deal}>
                🃏 Сдать карты (🪙 {bet})
              </button>
            )}

            <div style={{ marginTop: 14, fontSize: 11, color: '#d7f3dc', opacity: 0.9 }}>
              Валеты+ ×1 • Две пары ×2 • Сет ×3 • Стрит ×5 • Флеш ×6 • Фулл-хаус ×9 • Каре ×14 (+💵1) • Стрит-флеш ×25 (+💵1)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
