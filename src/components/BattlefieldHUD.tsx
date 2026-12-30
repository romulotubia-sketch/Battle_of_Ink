import React, { useEffect, useState } from 'react';
import { HelpCircle, Maximize2, Minimize2, Pause, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import { HudSnapshot } from '../game/types';

interface BattlefieldHUDProps {
  hud: HudSnapshot;
  isFullscreen: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onOpenAudioSettings: () => void;
  onOpenGuide: () => void;
  onToggleFullscreen: () => void;
}

const MeterBar: React.FC<{
  value: number;
  max: number;
  heightClass: string;
  hatched?: boolean;
  trailValue?: number;
  lowWarning?: boolean;
}> = ({ value, max, heightClass, hatched = false, trailValue, lowWarning = false }) => {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  const trailPct =
    trailValue !== undefined
      ? Math.max(pct, Math.min(100, (trailValue / Math.max(1, max)) * 100))
      : pct;

  return (
    <div
      className={`w-full ${heightClass} ${
        lowWarning ? 'border-2 border-dashed border-black' : 'border-2 border-black'
      } bg-white relative overflow-hidden`}
    >
      {/* Trailing hatched bar makes health loss immediately visible in pure black & white */}
      {trailValue !== undefined && trailPct > pct && (
        <div
          className="absolute inset-0 ink-hatch-light origin-left"
          style={{ transform: `scaleX(${trailPct / 100})` }}
        />
      )}
      <div
        className={`relative h-full transition-transform duration-100 origin-left ${
          hatched || lowWarning ? 'ink-hatch' : 'bg-black'
        }`}
        style={{ transform: `scaleX(${pct / 100})` }}
      />
    </div>
  );
};

export const BattlefieldHUD: React.FC<BattlefieldHUDProps> = ({
  hud,
  isFullscreen,
  onPause,
  onToggleMute,
  onOpenAudioSettings,
  onOpenGuide,
  onToggleFullscreen,
}) => {
  const playerChar = CHARACTERS[hud.player.characterId];
  const oppChar = CHARACTERS[hud.opponent.characterId];

  const boss = hud.boss ?? null;
  const oppHpVal = boss ? boss.hp : hud.opponent.hp;
  const oppHpMax = boss ? boss.maxHp : hud.opponent.maxHp;
  const [playerTrail, setPlayerTrail] = useState(hud.player.hp);
  const [oppTrail, setOppTrail] = useState(oppHpVal);
  const [playerHurt, setPlayerHurt] = useState(false);
  const [oppHurt, setOppHurt] = useState(false);
  const playerLow = hud.player.hp > 0 && hud.player.hp / Math.max(1, hud.player.maxHp) <= 0.3;
  const oppLow = oppHpVal > 0 && oppHpVal / Math.max(1, oppHpMax) <= 0.3;

  useEffect(() => {
    if (hud.player.hp > playerTrail) {
      setPlayerTrail(hud.player.hp);
      return;
    }
    if (hud.player.hp < playerTrail) {
      setPlayerHurt(true);
      const tFlash = setTimeout(() => setPlayerHurt(false), 180);
      const tTrail = setTimeout(() => setPlayerTrail(hud.player.hp), 340);
      return () => {
        clearTimeout(tFlash);
        clearTimeout(tTrail);
      };
    }
  }, [hud.player.hp, playerTrail]);

  useEffect(() => {
    if (oppHpVal > oppTrail) {
      setOppTrail(oppHpVal);
      return;
    }
    if (oppHpVal < oppTrail) {
      setOppHurt(true);
      const tFlash = setTimeout(() => setOppHurt(false), 180);
      const tTrail = setTimeout(() => setOppTrail(oppHpVal), 340);
      return () => {
        clearTimeout(tFlash);
        clearTimeout(tTrail);
      };
    }
  }, [oppHpVal, oppTrail]);

  return (
    <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 p-2 sm:p-3 flex items-start justify-between gap-1.5 sm:gap-2">
      {/* Player HP & Ink cluster (top-left) */}
      <div
        className={`flex-1 min-w-0 max-w-[215px] px-1.5 sm:px-2 py-1 sm:py-1.5 border-2 border-black transition-transform ${
          playerHurt ? 'bg-black text-white animate-ink-shake' : 'bg-white/92 text-black'
        }`}
        style={{ boxShadow: playerLow && !playerHurt ? '3px 3px 0px #000000' : '2px 2px 0px #000000' }}
      >
        <div className="flex items-baseline justify-between gap-1 mb-0.5">
          <span className="text-[10px] sm:text-[11px] font-bold tracking-tight truncate">
            YOU · {playerChar.name}
            <span className="font-normal opacity-65"> ({playerChar.subtitle})</span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {playerLow && (
              <span className="px-1 border border-black bg-black text-white font-mono-num text-[8px] font-bold leading-tight animate-pulse">
                LOW
              </span>
            )}
            <span className="font-mono-num text-[10px] sm:text-[11px] font-bold">
              {hud.player.hp}/{hud.player.maxHp}
            </span>
          </div>
        </div>
        <MeterBar
          value={hud.player.hp}
          max={hud.player.maxHp}
          trailValue={playerTrail}
          lowWarning={playerLow}
          heightClass="h-2.5 sm:h-3"
        />
        <div className="flex items-center justify-between gap-1.5 mt-1">
          <div className="flex-1 min-w-0">
            <MeterBar value={hud.player.ink} max={hud.player.maxInk} heightClass="h-1.5" hatched />
          </div>
          <span className="font-mono-num text-[9px] sm:text-[10px] leading-none shrink-0">
            {Math.floor(hud.player.ink)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1.5 mt-0.5">
          <div className="flex-1 min-w-0">
            <div className="w-full h-1 border border-black bg-white overflow-hidden">
              <div
                className="h-full bg-black origin-left transition-transform duration-100"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.player.ultimateCharge / 100))})` }}
              />
            </div>
          </div>
          <span className="font-mono-num text-[8px] sm:text-[9px] leading-none shrink-0">
            ULT {hud.player.ultimateCharge}%
          </span>
        </div>
        {hud.player.activeStatuses.length > 0 && (
          <div className="flex gap-1 mt-1 flex-wrap">
            {hud.player.activeStatuses.map((st) => (
              <span key={st} className="bg-black text-white px-1 text-[8px] font-mono-num font-bold leading-tight">
                {st}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Center utility icon buttons */}
      <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onPause}
          aria-label="Pause match"
          className="ink-btn w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer"
          style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
        >
          <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          className="ink-btn w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer"
          style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
        >
          {hud.muted ? (
            <VolumeX className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
          ) : (
            <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenAudioSettings}
          aria-label="Audio settings"
          className="ink-btn w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer"
          style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
        >
          <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={onOpenGuide}
          aria-label="Special pattern guide"
          className="ink-btn w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer"
          style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
        >
          <HelpCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className="ink-btn w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer"
          style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
        >
          {isFullscreen ? (
            <Minimize2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
          ) : (
            <Maximize2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
          )}
        </button>
      </div>

      {/* Opponent HP & Ink cluster OR Dedicated Boss Health Bar (top-right) */}
      {boss ? (
        <div
          className={`flex-1 min-w-0 max-w-[265px] px-2 py-1.5 border-2 border-black transition-transform ${
            oppHurt ? 'bg-black text-white animate-ink-shake' : 'bg-white/94 text-black'
          }`}
          style={{ boxShadow: boss.warningActive ? '3px 3px 0px #000000' : '2px 2px 0px #000000' }}
        >
          <div className="flex items-baseline justify-between gap-1.5 mb-0.5">
            <span className="font-mono-num text-[9.5px] font-bold shrink-0">
              {Math.ceil(boss.hp)}/{boss.maxHp}
            </span>
            <span className="text-[10.5px] sm:text-[11px] font-bold tracking-tight truncate">
              {boss.name}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1 text-[8px] font-mono-num uppercase mb-1 opacity-80">
            <span className="font-bold">
              Phase {boss.phase === 1 ? 'I' : boss.phase === 2 ? 'II' : 'III'}
            </span>
            <span className={`px-1 border ${oppHurt ? 'border-white' : 'border-black'} leading-tight`}>
              {boss.difficulty}
            </span>
          </div>
          {/* Boss HP bar with phase threshold notch ticks */}
          <div className="relative w-full h-3 sm:h-3.5 border-2 border-black bg-white overflow-hidden">
            {oppTrail > boss.hp && (
              <div
                className="absolute inset-0 ink-hatch-light origin-left"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, oppTrail / Math.max(1, boss.maxHp)))})` }}
              />
            )}
            <div
              className={`relative h-full origin-left transition-transform duration-100 ${
                oppLow ? 'ink-hatch' : 'bg-black'
              }`}
              style={{ transform: `scaleX(${Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)))})` }}
            />
            {boss.phaseThresholds.map((th, i) => (
              <div
                key={i}
                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-white border-x border-black"
                style={{ left: `${Math.round(th * 100)}%` }}
              />
            ))}
          </div>
          <div className="flex justify-end gap-1 mt-1 flex-wrap">
            {boss.armorActive && (
              <span className="border border-black bg-white text-black px-1 text-[8px] font-mono-num font-bold leading-tight">
                ARMORED
              </span>
            )}
            {boss.weakPointExposed && (
              <span className="bg-black text-white px-1 text-[8px] font-mono-num font-bold leading-tight animate-pulse">
                WEAK POINT!
              </span>
            )}
            {boss.staggered && (
              <span className="bg-black text-white px-1 text-[8px] font-mono-num font-bold leading-tight">
                STAGGERED
              </span>
            )}
            {boss.vanished && (
              <span className="border border-dashed border-black bg-white text-black px-1 text-[8px] font-mono-num font-bold leading-tight">
                VANISHED
              </span>
            )}
            {boss.totalComponents > 0 && (
              <span className="border border-black/70 bg-white text-black px-1 text-[8px] font-mono-num leading-tight">
                PODS {boss.activeComponents}/{boss.totalComponents}
              </span>
            )}
            {boss.activeMinions > 0 && (
              <span className="border border-black/70 bg-white text-black px-1 text-[8px] font-mono-num leading-tight">
                DRONES {boss.activeMinions}
              </span>
            )}
            {boss.activeDecoys > 0 && (
              <span className="border border-black/70 bg-white text-black px-1 text-[8px] font-mono-num leading-tight">
                DECOYS {boss.activeDecoys}
              </span>
            )}
          </div>
          {(boss.calloutActive || boss.phaseBannerActive) && (
            <div
              className={`mt-1 px-1.5 py-0.5 text-center font-mono-num text-[9px] font-bold uppercase tracking-wide ${
                boss.warningActive || boss.phaseBannerActive
                  ? 'bg-black text-white'
                  : 'border border-black bg-white text-black'
              }`}
            >
              {boss.phaseBannerActive ? `PHASE ${boss.phase} UNLEASHED` : boss.callout}
            </div>
          )}
        </div>
      ) : (
        <div
          className={`flex-1 min-w-0 max-w-[215px] px-1.5 sm:px-2 py-1 sm:py-1.5 border-2 border-black transition-transform ${
            oppHurt ? 'bg-black text-white animate-ink-shake' : 'bg-white/92 text-black'
          }`}
          style={{ boxShadow: oppLow && !oppHurt ? '3px 3px 0px #000000' : '2px 2px 0px #000000' }}
        >
          <div className="flex items-baseline justify-between gap-1 mb-0.5">
            <div className="flex items-center gap-1 shrink-0">
              <span className="font-mono-num text-[10px] sm:text-[11px] font-bold">
                {hud.opponent.hp}/{hud.opponent.maxHp}
              </span>
              {oppLow && (
                <span className="px-1 border border-black bg-black text-white font-mono-num text-[8px] font-bold leading-tight animate-pulse">
                  LOW
                </span>
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold tracking-tight truncate">
              {oppChar.name}
              <span className="font-normal opacity-65"> ({oppChar.subtitle})</span> · AI
            </span>
          </div>
          <MeterBar
            value={hud.opponent.hp}
            max={hud.opponent.maxHp}
            trailValue={oppTrail}
            lowWarning={oppLow}
            heightClass="h-2.5 sm:h-3"
          />
          <div className="flex items-center justify-between gap-1.5 mt-1">
            <span className="font-mono-num text-[9px] sm:text-[10px] leading-none shrink-0">
              {Math.floor(hud.opponent.ink)}
            </span>
            <div className="flex-1 min-w-0">
              <MeterBar value={hud.opponent.ink} max={hud.opponent.maxInk} heightClass="h-1.5" hatched />
            </div>
          </div>
          <div className="flex items-center justify-between gap-1.5 mt-0.5">
            <span className="font-mono-num text-[8px] sm:text-[9px] leading-none shrink-0">
              {hud.opponent.ultimateCharge}% ULT
            </span>
            <div className="flex-1 min-w-0">
              <div className="w-full h-1 border border-black bg-white overflow-hidden">
                <div
                  className="h-full bg-black origin-left transition-transform duration-100"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.opponent.ultimateCharge / 100))})` }}
                />
              </div>
            </div>
          </div>
          {hud.opponent.activeStatuses.length > 0 && (
            <div className="flex justify-end gap-1 mt-1 flex-wrap">
              {hud.opponent.activeStatuses.map((st) => (
                <span key={st} className="bg-black text-white px-1 text-[8px] font-mono-num font-bold leading-tight">
                  {st}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
