import React from 'react';
import { PREDATOR_BY_ID } from '../../../game/catalog';
import type { RanchState } from '../../../game/types';

interface SheriffModalProps {
  ranch: RanchState;
  onClose: () => void;
  onUpgradePatrol: () => void;
  onClaimBounty: (bountyId: string, target: number, coins: number, bucks: number) => void;
}

const BOUNTIES = [
  { id: 'bounty_3', target: 3, title: 'Гроза волков', coins: 250, bucks: 1 },
  { id: 'bounty_10', target: 10, title: 'Защитник ранчо', coins: 650, bucks: 2 },
  { id: 'bounty_25', target: 25, title: 'Легендарный шериф', coins: 1500, bucks: 4 },
];

export const SheriffModal: React.FC<SheriffModalProps> = ({
  ranch,
  onClose,
  onUpgradePatrol,
  onClaimBounty,
}) => {
  const predators = ranch.entities.filter((e) => e.type === 'predator');
  const chased = (ranch.stats.predatorsChased ?? 0) + (ranch.banditsDefeated ?? 0);
  const lvl = ranch.sheriffLevel ?? 1;
  const claimed = ranch.claimedBounties ?? [];
  const upgradeCost = 400 * lvl;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-frame wide" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(180deg, #3c5478 0%, #24354d 100%)',
            borderBottom: '3px solid #162130',
            padding: '8px 14px',
          }}
        >
          <span style={{ fontFamily: 'Merriweather, Georgia, serif', fontSize: 20 }}>
            Дом шерифа
          </span>
          <button className="sq-close-x-btn" onClick={onClose}>
            <img src="/assets/ui/sq/btn_close_x.png" alt="✕" />
          </button>
        </div>

        <div className="modal-body sq-shop-scroll">
          {/* Patrol upgrade */}
          <div className="sq-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src="/assets/vk/bldg_sheriff.png" alt="" style={{ width: 58, height: 50, objectFit: 'contain' }} />
              <div>
                <div style={{ fontWeight: 900, fontSize: 15, color: '#2b3e5a' }}>
                  Патруль шерифа (Ур. {lvl}/3)
                </div>
                <div style={{ fontSize: 12, color: '#5c4628' }}>
                  Снижает штраф энергии от хищников и разбойников на {lvl}⚡
                </div>
              </div>
            </div>
            <button
              className="btn-blue"
              disabled={lvl >= 3 || ranch.resources.coins < upgradeCost}
              onClick={onUpgradePatrol}
            >
              {lvl >= 3 ? 'Макс. уровень ✓' : `Улучшить (${upgradeCost} 🪙)`}
            </button>
          </div>

          {/* Radar */}
          <div style={{ fontWeight: 900, color: '#4d2b10', marginBottom: 6 }}>
            Радар угроз на текущей локации ({predators.length}):
          </div>
          {predators.length === 0 ? (
            <div className="sq-card" style={{ padding: 12, marginBottom: 14, color: '#2f9b1a', fontWeight: 800 }}>
              На этой территории спокойно — хищников и бандитов нет!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8, marginBottom: 14 }}>
              {predators.map((p) => {
                const def = PREDATOR_BY_ID[p.kind];
                return (
                  <div key={p.id} className="sq-card" style={{ padding: 8, borderColor: '#b83227' }}>
                    <div style={{ fontWeight: 900, color: '#9c1c13' }}>{def?.name ?? p.kind}</div>
                    <div style={{ fontSize: 11.5, color: '#5c3c24' }}>
                      Координаты: ({p.x}, {p.y}) • HP: {p.hp ?? def?.hp ?? 4}/{p.maxHp ?? def?.hp ?? 4}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bounties */}
          <div style={{ fontWeight: 900, color: '#4d2b10', marginBottom: 6 }}>
            Доска объявлений «Разыскивается» (прогнано: {chased}):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 8 }}>
            {BOUNTIES.map((b) => {
              const done = chased >= b.target;
              const got = claimed.includes(b.id);
              return (
                <div key={b.id} className="sq-card" style={{ borderColor: got ? '#2f9b1a' : done ? '#e6a825' : '#9d7441' }}>
                  <div className="sq-card-title">{b.title}</div>
                  <div className="sq-card-stats">
                    Прогнать {b.target} врагов ({Math.min(chased, b.target)}/{b.target})
                    <br />
                    Награда: +{b.coins} монет, +{b.bucks} баксов
                  </div>
                  <button
                    className={got ? 'btn-green' : 'btn-gold'}
                    disabled={!done || got}
                    style={{ width: '100%', padding: '5px 8px', fontSize: 12 }}
                    onClick={() => onClaimBounty(b.id, b.target, b.coins, b.bucks)}
                  >
                    {got ? 'Получено ✓' : done ? 'Забрать награду' : 'В процессе'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
