import React from 'react';
import { Maximize2, Minimize2, Play, Skull, Trophy, Users, Volume2, VolumeX } from 'lucide-react';
import { CHARACTER_LIST, CHARACTERS } from '../game/characters';
import {
  MAX_MASTERY_LEVEL,
  SaveDataV1,
  XP_TO_NEXT_LEVEL,
} from '../game/progression';
import { CharacterId, GameMode } from '../game/types';
import { HeroPortrait } from './HeroPortrait';

interface TitleScreenProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  selectedChar: CharacterId;
  progression: SaveDataV1;
  onOpenPlay: () => void;
  onOpenTournament: () => void;
  hasActiveTournament?: boolean;
  onOpenBosses: () => void;
  bossProgress?: { done: number; total: number };
  onOpenAllCharacters: () => void;
  onOpenAudioSettings: () => void;
  muted: boolean;
  onUiSound?: (kind: 'click' | 'select' | 'char') => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  mode,
  onModeChange,
  selectedChar,
  progression,
  onOpenPlay,
  onOpenTournament,
  hasActiveTournament = false,
  onOpenBosses,
  bossProgress,
  onOpenAllCharacters,
  onOpenAudioSettings,
  muted,
  onUiSound,
  isFullscreen,
  onToggleFullscreen,
}) => {
  const activeChar = CHARACTERS[selectedChar];
  const isPlanned = activeChar.abilityStatus === 'planned';
  const activeProg = progression.characters[selectedChar];
  const xpNeeded = XP_TO_NEXT_LEVEL[activeProg.level] || 0;
  const xpPct =
    activeProg.level >= MAX_MASTERY_LEVEL
      ? 100
      : Math.min(100, (activeProg.xp / Math.max(1, xpNeeded)) * 100);
  const readyCount = CHARACTER_LIST.filter((c) => c.abilityStatus === 'implemented').length;

  return (
    <div className="pointer-events-auto h-full w-full flex flex-col justify-between bg-white border-l-2 border-black p-3 sm:p-4 overflow-hidden">
      {/* Top: Brand wordmark lockup + audio/fullscreen buttons */}
      <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-black/15">
        <svg
          viewBox="0 0 280 52"
          className="w-full max-w-[176px] h-auto"
          aria-label="Inkbound"
        >
          <path
            d="M4 44 Q75 40 148 45 T274 41"
            fill="none"
            stroke="#000000"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <text
            x="4"
            y="36"
            fill="#000000"
            fontFamily="'Permanent Marker', sans-serif"
            fontSize="38"
            letterSpacing="2"
          >
            INKBOUND
          </text>
        </svg>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              onOpenAudioSettings();
            }}
            aria-label="Audio settings"
            className="ink-btn w-8 h-8 shrink-0 flex items-center justify-center cursor-pointer"
            style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 stroke-[2.5]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 stroke-[2.5]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleFullscreen();
              onUiSound?.('click');
            }}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="ink-btn w-8 h-8 shrink-0 flex items-center justify-center cursor-pointer"
            style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 stroke-[2.5]" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 stroke-[2.5]" />
            )}
          </button>
        </div>
      </div>

      {/* Middle: Clean Mode toggle + current hero summary */}
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 py-3 overflow-y-auto">
        <div className="shrink-0 grid grid-cols-2 border-2 border-black bg-white">
          <button
            type="button"
            onClick={() => {
              onUiSound?.('select');
              onModeChange('offline_ai');
            }}
            className={`py-1.5 px-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              mode === 'offline_ai' ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
            }`}
          >
            Offline AI
          </button>
          <button
            type="button"
            onClick={() => {
              onUiSound?.('select');
              onModeChange('online_1v1');
            }}
            className={`py-1.5 px-2 text-xs font-bold border-l-2 border-black whitespace-nowrap cursor-pointer transition-colors ${
              mode === 'online_1v1' ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
            }`}
          >
            Online 1v1
          </button>
        </div>

        {mode === 'online_1v1' ? (
          <div className="border-2 border-black border-dashed p-3 flex flex-col gap-2 bg-white">
            <div className="text-xs font-bold">Online 1v1 Multiplayer</div>
            <p className="text-[11px] text-black/75 leading-relaxed">
              Live networked 1v1 requires a dedicated real-time backend server. It is intentionally disabled in this offline build so no match is simulated.
            </p>
            <button
              type="button"
              onClick={() => onModeChange('offline_ai')}
              className="ink-btn py-1.5 px-3 text-xs font-bold self-start cursor-pointer"
              style={{ boxShadow: '2px 2px 0px #000000' }}
            >
              Switch to Offline AI
            </button>
          </div>
        ) : (
          <div className="border-2 border-black p-3 flex items-center gap-3 bg-white">
            <div className="w-12 h-12 border border-black flex items-center justify-center shrink-0 bg-white">
              <HeroPortrait id={activeChar.id} className="w-10 h-10" />
            </div>
            <div className="min-w-0 flex-1 flex flex-col gap-1">
              <div className="text-[10px] font-mono-num text-black/55">Selected Hero</div>
              <div className="font-display text-lg leading-none truncate">{activeChar.name}</div>
              <div className="flex items-center justify-between gap-2 text-[10px] text-black/70">
                <span className="truncate font-bold">{activeChar.subtitle}</span>
                <span className="font-mono-num shrink-0">
                  Lv.{activeProg.level} · {isPlanned ? 'Planned' : 'Ready'}
                </span>
              </div>
              <div className="w-full h-1.5 border border-black bg-white overflow-hidden">
                <div
                  className="h-full bg-black origin-left transition-transform duration-200"
                  style={{ transform: `scaleX(${xpPct / 100})` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom: Primary PLAY + ALL CHARACTERS navigation */}
      <div className="shrink-0 flex flex-col gap-2 pt-2 border-t border-black/15">
        <button
          type="button"
          onClick={() => {
            onUiSound?.('click');
            onOpenPlay();
          }}
          disabled={mode !== 'offline_ai'}
          className="ink-btn-solid w-full py-2.5 px-4 font-display text-lg tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ boxShadow: '3px 3px 0px #000000' }}
        >
          <Play className="w-4 h-4 fill-current" />
          <span>PLAY</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onUiSound?.('click');
            onOpenTournament();
          }}
          className="ink-btn w-full py-2 px-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          style={{ boxShadow: '2px 2px 0px #000000' }}
        >
          <Trophy className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Tournament</span>
          {hasActiveTournament && (
            <span className="font-mono-num text-[9px] uppercase bg-black text-white px-1 py-0.5 leading-none">
              Continue
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            onUiSound?.('click');
            onOpenBosses();
          }}
          className="ink-btn w-full py-2 px-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          style={{ boxShadow: '2px 2px 0px #000000' }}
        >
          <Skull className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Boss Battles</span>
          {bossProgress && (
            <span className="font-mono-num text-[10px] text-black/60">
              ({bossProgress.done}/{bossProgress.total})
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            onUiSound?.('click');
            onOpenAllCharacters();
          }}
          className="ink-btn w-full py-2 px-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          style={{ boxShadow: '2px 2px 0px #000000' }}
        >
          <Users className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>All Characters</span>
          <span className="font-mono-num text-[10px] text-black/60">
            ({CHARACTER_LIST.length} · {readyCount} ready)
          </span>
        </button>
      </div>
    </div>
  );
};
