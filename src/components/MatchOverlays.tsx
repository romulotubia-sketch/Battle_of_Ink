import React from 'react';
import { CHARACTER_LIST, CHARACTERS } from '../game/characters';
import { MatchRewardSummary } from '../game/progression';
import { HudSnapshot } from '../game/types';

export const PauseOverlay: React.FC<{
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  isTournament?: boolean;
  isBoss?: boolean;
}> = ({ onResume, onRestart, onMenu, isTournament = false, isBoss = false }) => (
  <div className="fixed inset-0 z-40 bg-white/85 flex items-center justify-center p-4">
    <div
      className="bg-white border-4 border-black p-6 w-full max-w-[320px] flex flex-col gap-4 text-center"
      style={{ boxShadow: '6px 6px 0px #000000' }}
    >
      <h2 className="font-display text-3xl tracking-wide">PAUSED</h2>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onResume}
          className="ink-btn-solid py-2.5 font-bold text-sm cursor-pointer"
        >
          Resume Match
        </button>
        {!isTournament && (
          <button
            type="button"
            onClick={onRestart}
            className="ink-btn py-2 font-bold text-sm cursor-pointer"
          >
            Restart
          </button>
        )}
        <button
          type="button"
          onClick={onMenu}
          className="ink-btn py-2 font-bold text-sm cursor-pointer"
        >
          {isTournament ? 'Exit to Bracket' : isBoss ? 'Exit to Bosses' : 'Main Menu'}
        </button>
      </div>
    </div>
  </div>
);

export interface MatchTournamentInfo {
  roundLabel: string;
  isReplay: boolean;
  status: 'active' | 'eliminated' | 'champion';
  notes: string[];
  currencyGained: number;
}

export interface MatchBossInfo {
  bossName: string;
  difficulty: string;
  phaseReached: 1 | 2 | 3;
  alreadyClaimed: boolean;
  notes: string[];
  currencyGained: number;
}

export const MatchResultOverlay: React.FC<{
  hud: HudSnapshot;
  rewardSummary?: MatchRewardSummary | null;
  tournamentInfo?: MatchTournamentInfo | null;
  bossInfo?: MatchBossInfo | null;
  onTournamentNext?: () => void;
  onTournamentBracket?: () => void;
  onBossRetry?: () => void;
  onBossSelect?: () => void;
  onRematch: () => void;
  onMenu: () => void;
}> = ({
  hud,
  rewardSummary,
  tournamentInfo,
  bossInfo,
  onTournamentNext,
  onTournamentBracket,
  onBossRetry,
  onBossSelect,
  onRematch,
  onMenu,
}) => {
  const victory = hud.phase === 'VICTORY';
  const playerChar = CHARACTERS[hud.player.characterId];
  const oppChar = CHARACTERS[hud.opponent.characterId];
  const secs = Math.floor(hud.stats.duration);

  return (
    <div className="fixed inset-0 z-40 bg-white/88 flex items-center justify-center p-3">
      <div
        className="bg-white border-4 border-black p-4 sm:p-5 w-full max-w-[440px] max-h-[94dvh] overflow-y-auto flex flex-col gap-3"
        style={{ boxShadow: '6px 6px 0px #000000' }}
      >
        <div className="text-center border-b-2 border-black pb-2">
          {tournamentInfo && (
            <div className="text-[10px] font-mono-num uppercase tracking-wider font-bold mb-1">
              Tournament · {tournamentInfo.roundLabel}
              {tournamentInfo.isReplay ? ' (Replay)' : ''}
            </div>
          )}
          {bossInfo && (
            <div className="text-[10px] font-mono-num uppercase tracking-wider font-bold mb-1">
              Boss Battle · {bossInfo.difficulty} · Phase {bossInfo.phaseReached}
            </div>
          )}
          <h2 className="font-display text-3xl sm:text-4xl tracking-wider leading-none">
            {tournamentInfo?.status === 'champion'
              ? 'CHAMPION!'
              : victory
              ? 'VICTORY'
              : 'DEFEAT'}
          </h2>
          <p className="text-xs font-mono-num text-black/70 mt-1">
            {bossInfo
              ? `${playerChar.name} vs ${bossInfo.bossName} · ${secs}s`
              : `${playerChar.name} (${playerChar.subtitle}) vs ${oppChar.name} (${oppChar.subtitle}) · ${secs}s`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] font-mono-num">
          <div className="flex justify-between border-b border-black/20 pb-0.5">
            <span className="text-black/65">Damage Dealt</span>
            <span className="font-bold">{hud.stats.damageDealt}</span>
          </div>
          <div className="flex justify-between border-b border-black/20 pb-0.5">
            <span className="text-black/65">Damage Taken</span>
            <span className="font-bold">{hud.stats.damageTaken}</span>
          </div>
          <div className="flex justify-between border-b border-black/20 pb-0.5">
            <span className="text-black/65">Spells Cast</span>
            <span className="font-bold">{hud.stats.playerSpellsCast}</span>
          </div>
          <div className="flex justify-between border-b border-black/20 pb-0.5">
            <span className="text-black/65">Specials Used</span>
            <span className="font-bold">{hud.stats.playerSpecialsUsed}</span>
          </div>
          <div className="flex justify-between border-b border-black/20 pb-0.5">
            <span className="text-black/65">Clashes Won</span>
            <span className="font-bold">{hud.stats.clashesWon}</span>
          </div>
          <div className="flex justify-between border-b border-black/20 pb-0.5">
            <span className="text-black/65">Clashes Lost</span>
            <span className="font-bold">{hud.stats.clashesLost}</span>
          </div>
        </div>

        {/* Mastery Progression & Unlocks Summary */}
        {rewardSummary && (
          <div className="border-2 border-black p-2.5 flex flex-col gap-1.5 bg-white">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold text-xs uppercase tracking-wide">
                Mastery Lv.{rewardSummary.newLevel}
                {rewardSummary.leveledUp && (
                  <span className="ml-1.5 bg-black text-white px-1.5 py-0.5 text-[9.5px] font-mono-num">
                    LEVEL UP!
                  </span>
                )}
              </span>
              <span className="font-mono-num text-xs font-bold">
                +{rewardSummary.xpGained} XP
              </span>
            </div>

            {rewardSummary.breakdown.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] font-mono-num text-black/80">
                {rewardSummary.breakdown.map((b, i) => (
                  <div key={i} className="flex justify-between gap-1">
                    <span className="truncate">{b.label}</span>
                    <span className="font-bold shrink-0">+{b.xp}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[10px] text-black/60 font-mono-num">
                Match too brief for mastery XP.
              </div>
            )}

            {rewardSummary.unlockedRewards.length > 0 && (
              <div className="border-t border-black/20 pt-1 flex flex-wrap gap-1">
                {rewardSummary.unlockedRewards.map((r, i) => (
                  <span
                    key={i}
                    className="bg-black text-white px-1.5 py-0.5 text-[9.5px] font-mono-num"
                  >
                    UNLOCKED: {r}
                  </span>
                ))}
              </div>
            )}

            {rewardSummary.completedChallenges.length > 0 && (
              <div className="text-[10px] font-mono-num text-black/85">
                Challenges cleared: {rewardSummary.completedChallenges.join(', ')}
              </div>
            )}
          </div>
        )}

        {tournamentInfo && tournamentInfo.notes.length > 0 && (
          <div className="border-2 border-black p-2.5 flex flex-col gap-1 bg-neutral-50">
            <div className="flex items-baseline justify-between text-[10.5px] font-mono-num font-bold uppercase">
              <span>Tournament Rewards</span>
              {tournamentInfo.currencyGained > 0 && (
                <span>+{tournamentInfo.currencyGained} Ink Seals</span>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {tournamentInfo.notes.map((n, i) => (
                <span
                  key={i}
                  className="border border-black/50 bg-white px-1.5 py-0.5 text-[9.5px] font-mono-num"
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
        )}

        {bossInfo && bossInfo.notes.length > 0 && (
          <div className="border-2 border-black p-2.5 flex flex-col gap-1 bg-neutral-50">
            <div className="flex items-baseline justify-between text-[10.5px] font-mono-num font-bold uppercase">
              <span>{bossInfo.alreadyClaimed ? 'Replay Clear' : 'Boss Rewards'}</span>
              {bossInfo.currencyGained > 0 && (
                <span>+{bossInfo.currencyGained} Ink Seals</span>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {bossInfo.notes.map((n, i) => (
                <span
                  key={i}
                  className="border border-black/50 bg-white px-1.5 py-0.5 text-[9.5px] font-mono-num"
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2.5 pt-0.5">
          {tournamentInfo ? (
            <>
              <button
                type="button"
                onClick={
                  tournamentInfo.status === 'active' && onTournamentNext
                    ? onTournamentNext
                    : onTournamentBracket || onMenu
                }
                className="ink-btn-solid flex-1 py-2 font-display text-base tracking-wide cursor-pointer"
              >
                {tournamentInfo.status === 'active' ? 'NEXT ROUND' : 'VIEW BRACKET'}
              </button>
              <button
                type="button"
                onClick={onTournamentBracket || onMenu}
                className="ink-btn px-4 py-2 font-bold text-sm cursor-pointer"
              >
                {tournamentInfo.status === 'active' ? 'Bracket' : 'Menu'}
              </button>
            </>
          ) : bossInfo ? (
            <>
              <button
                type="button"
                onClick={onBossRetry || onRematch}
                className="ink-btn-solid flex-1 py-2 font-display text-base tracking-wide cursor-pointer"
              >
                {victory ? 'REMATCH BOSS' : 'RETRY BOSS'}
              </button>
              <button
                type="button"
                onClick={onBossSelect || onMenu}
                className="ink-btn px-4 py-2 font-bold text-sm cursor-pointer"
              >
                Bosses
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onRematch}
                className="ink-btn-solid flex-1 py-2 font-display text-base tracking-wide cursor-pointer"
              >
                REMATCH
              </button>
              <button
                type="button"
                onClick={onMenu}
                className="ink-btn px-4 py-2 font-bold text-sm cursor-pointer"
              >
                Menu
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const SpecialGuideModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="fixed inset-0 z-50 bg-white/92 flex items-center justify-center p-3"
    onClick={onClose}
  >
    <div
      className="bg-white border-4 border-black p-4 w-full max-w-[680px] max-h-[92dvh] overflow-y-auto flex flex-col gap-3"
      style={{ boxShadow: '6px 6px 0px #000000' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b-2 border-black pb-2">
        <h3 className="font-display text-2xl">Skill & Pattern Guide</h3>
        <button
          type="button"
          onClick={onClose}
          className="ink-btn px-3 py-1 text-xs font-bold cursor-pointer"
        >
          Close
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {CHARACTER_LIST.filter((ch) => ch.abilityStatus === 'implemented').map((ch) => (
          <div key={ch.id} className="border-2 border-black p-2.5 flex flex-col gap-1.5 bg-white">
            <div className="flex items-baseline justify-between border-b border-black/25 pb-1">
              <span className="font-display text-base">
                {ch.name} · {ch.subtitle}
              </span>
              <span className="text-[9px] font-mono-num uppercase bg-black text-white px-1 py-0.5">
                FULL KIT
              </span>
            </div>
            <div className="text-[10px] leading-snug">
              <span className="font-bold">Passive ({ch.passiveName}):</span> {ch.passiveDesc}
            </div>
            <div className="flex flex-col gap-1.5 mt-0.5">
              {ch.skills.map((sk) => (
                <div key={sk.id} className="flex gap-2 items-start">
                  <svg viewBox="0 0 64 64" className="w-8 h-8 shrink-0 border border-black/30 p-0.5">
                    <path
                      d={sk.patternSvgPath}
                      fill="none"
                      stroke="#000000"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="text-[10px] leading-tight flex-1 min-w-0">
                    <div className="flex justify-between gap-1 font-bold">
                      <span>{sk.name}</span>
                      <span className="font-mono-num text-[9px] text-black/65">
                        {Math.round(sk.minInk * ch.skillInkMultiplier)}i · {sk.cooldown}s
                      </span>
                    </div>
                    <p className="text-black/80">{sk.desc}</p>
                    <p className="text-black/55 italic">{sk.tradeoff}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-black/25 pt-1 text-[10px] leading-tight">
              <div className="flex justify-between gap-1 font-bold">
                <span>ULT: {ch.ultimate.name}</span>
                <span className="font-mono-num text-[9px] text-black/65">
                  {Math.round(ch.ultimate.inkCost * ch.skillInkMultiplier)}i · {ch.ultimate.cooldown}s
                </span>
              </div>
              <p className="text-black/80">{ch.ultimate.desc}</p>
              <p className="text-black/55 italic">{ch.ultimate.tradeoff}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t-2 border-dashed border-black/40 pt-2">
        <div className="text-[10px] font-bold uppercase tracking-wider mb-1.5">
          Planned Roster Kits ({CHARACTER_LIST.filter((ch) => ch.abilityStatus === 'planned').length} Heroes — Playable Freehand Only)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[9.5px]">
          {CHARACTER_LIST.filter((ch) => ch.abilityStatus === 'planned').map((ch) => (
            <div key={ch.id} className="border border-dashed border-black/60 p-1.5 bg-white">
              <div className="font-bold truncate">
                {ch.name} — {ch.subtitle}
              </div>
              <div className="text-black/65 truncate">{ch.passiveName} · {ch.skills.map((s) => s.shortName).join('/')}</div>
            </div>
          ))}
        </div>
      </div>
      <p className="text-[10.5px] text-black/70 border-t border-black/20 pt-2">
        Ordinary freehand drawings remain unrestricted for all 20 heroes. Pattern-activated skills and Ultimates are active for Gabriel, Maya, Alon, and Isagani; the 16 new heroes play with their distinct stat profiles while their custom kits are staged next.
      </p>
    </div>
  </div>
);

export const PortraitGuard: React.FC = () => (
  <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center p-8 text-center gap-4">
    <svg viewBox="0 0 80 80" className="w-16 h-16" aria-hidden="true">
      <rect x="26" y="14" width="28" height="48" rx="4" fill="none" stroke="#000" strokeWidth="3" />
      <circle cx="40" cy="54" r="2.2" fill="#000" />
      <path d="M58 28 A22 22 0 0 1 54 58" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M50 54 L54 59 L60 55" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <h2 className="font-display text-2xl">Rotate to Landscape</h2>
    <p className="text-xs text-black/70 max-w-[260px]">
      Inkbound is designed for landscape play with the battlefield on the left and your drawing sheet on the right.
    </p>
  </div>
);

export const CountdownOverlay: React.FC<{
  label: '' | '3' | '2' | '1' | 'FIGHT!';
  seq: number;
}> = ({ label, seq }) => {
  if (!label) return null;
  const isFight = label === 'FIGHT!';
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden"
      aria-live="assertive"
    >
      <div
        key={`${seq}-${label}`}
        className={`font-display select-none leading-none tracking-wider ${
          isFight
            ? 'countdown-fight text-6xl sm:text-8xl px-4'
            : 'countdown-num text-8xl sm:text-[9rem]'
        }`}
      >
        {label}
      </div>
    </div>
  );
};

