import React, { useState } from 'react';
import { ArrowLeft, MapPin, Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { CHARACTER_LIST } from '../game/characters';
import {
  CosmeticId,
  PassiveVariationId,
  SaveDataV1,
  SkillVariationId,
  UltimateVariationId,
} from '../game/progression';
import { CharacterId, Difficulty, SkillSlotId } from '../game/types';
import { CharacterLoadoutPanel, CharacterPanelTab } from './CharacterLoadoutPanel';
import { HeroPortrait } from './HeroPortrait';

type RosterFilter = 'all' | 'implemented' | 'planned';

interface RosterPageProps {
  variant: 'browse' | 'choose';
  selectedChar: CharacterId;
  onSelectChar: (id: CharacterId) => void;
  difficulty: Difficulty;
  onDifficultyChange: (d: Difficulty) => void;
  progression: SaveDataV1;
  onEquip: (
    cid: CharacterId,
    update: {
      passive?: PassiveVariationId;
      slot?: SkillSlotId;
      skillId?: SkillVariationId;
      ultimate?: UltimateVariationId;
      cosmetic?: CosmeticId;
    }
  ) => void;
  onBack: () => void;
  onStartMatch?: () => void;
  selectedArenaName?: string;
  onOpenArenaSelect?: () => void;
  onOpenAudioSettings: () => void;
  muted: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onUiSound?: (kind: 'click' | 'select' | 'char') => void;
}

export const RosterPage: React.FC<RosterPageProps> = ({
  variant,
  selectedChar,
  onSelectChar,
  difficulty,
  onDifficultyChange,
  progression,
  onEquip,
  onBack,
  onStartMatch,
  selectedArenaName,
  onOpenArenaSelect,
  onOpenAudioSettings,
  muted,
  isFullscreen,
  onToggleFullscreen,
  onUiSound,
}) => {
  const isChoose = variant === 'choose';
  const [filter, setFilter] = useState<RosterFilter>('all');
  const [inspectedChar, setInspectedChar] = useState<CharacterId>(selectedChar);
  const [activeTab, setActiveTab] = useState<CharacterPanelTab>(isChoose ? 'loadout' : 'info');

  const readyCount = CHARACTER_LIST.filter((c) => c.abilityStatus === 'implemented').length;
  const plannedCount = CHARACTER_LIST.filter((c) => c.abilityStatus === 'planned').length;
  const visibleHeroes =
    filter === 'all'
      ? CHARACTER_LIST
      : CHARACTER_LIST.filter((ch) => ch.abilityStatus === filter);

  const displayedCharId = isChoose ? selectedChar : inspectedChar;

  const handleHeroTileClick = (id: CharacterId) => {
    onUiSound?.('char');
    if (isChoose) {
      onSelectChar(id);
    } else {
      setInspectedChar(id);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-white text-black flex flex-col overflow-hidden select-none">
      {/* Top Bar */}
      <header className="shrink-0 flex items-center justify-between gap-3 px-3 sm:px-5 py-2 border-b-2 border-black bg-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              onBack();
            }}
            className="ink-btn px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            style={{ boxShadow: '2px 2px 0px #000000' }}
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Back</span>
          </button>
          <div className="min-w-0 flex items-baseline gap-2.5">
            <h1 className="font-display text-lg sm:text-xl leading-none tracking-wide whitespace-nowrap shrink-0">
              {isChoose ? 'Choose Character' : 'All Characters'}
            </h1>
            <span className="hidden md:inline text-[11px] font-mono-num text-black/60 whitespace-nowrap">
              {plannedCount === 0
                ? `${CHARACTER_LIST.length} heroes · all ready`
                : `${CHARACTER_LIST.length} heroes · ${readyCount} ready · ${plannedCount} planned`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isChoose ? (
            <>
              {onOpenArenaSelect && (
                <button
                  type="button"
                  onClick={() => {
                    onUiSound?.('click');
                    onOpenArenaSelect();
                  }}
                  title="Select Battleground"
                  className="ink-btn px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 max-w-[148px]"
                  style={{ boxShadow: '2px 2px 0px #000000' }}
                >
                  <MapPin className="w-3 h-3 stroke-[2.5] shrink-0" />
                  <span className="truncate">{selectedArenaName || 'Arena'}</span>
                </button>
              )}
              <div className="flex border-2 border-black bg-white text-[11px] font-bold shrink-0">
                {(['easy', 'normal', 'hard'] as Difficulty[]).map((d, idx) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      onUiSound?.('select');
                      onDifficultyChange(d);
                    }}
                    className={`px-2.5 py-1 capitalize cursor-pointer whitespace-nowrap transition-colors ${
                      idx > 0 ? 'border-l-2 border-black' : ''
                    } ${
                      difficulty === d ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('click');
                  onStartMatch?.();
                }}
                className="ink-btn-solid px-4 py-1.5 font-display text-sm tracking-wider cursor-pointer whitespace-nowrap shrink-0"
                style={{ boxShadow: '2px 2px 0px #000000' }}
              >
                Start Match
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
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </header>

      {/* Main Split Workspace: Roster Grid (left) + Character Details & Loadout (right) */}
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        {/* Left: All 20 heroes grid */}
        <aside className="w-[42%] sm:w-[40%] lg:w-[38%] h-full min-h-0 flex flex-col border-r-2 border-black bg-white overflow-hidden">
          <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b border-black/15">
            <span className="text-[11px] font-bold text-black/65 whitespace-nowrap">
              Roster ({visibleHeroes.length})
            </span>
            {plannedCount > 0 && (
              <div className="flex border border-black bg-white text-[10px] font-mono-num font-bold shrink-0">
                {(
                  [
                    { id: 'all', label: `All ${CHARACTER_LIST.length}` },
                    { id: 'implemented', label: `Ready ${readyCount}` },
                    { id: 'planned', label: `Planned ${plannedCount}` },
                  ] as const
                ).map((tab, i) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      onUiSound?.('select');
                      setFilter(tab.id);
                    }}
                    className={`px-2 py-0.5 cursor-pointer whitespace-nowrap transition-colors ${
                      i > 0 ? 'border-l border-black' : ''
                    } ${filter === tab.id ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {visibleHeroes.map((ch) => {
                const isViewing = ch.id === displayedCharId;
                const p = progression.characters[ch.id];
                const planned = ch.abilityStatus === 'planned';
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleHeroTileClick(ch.id)}
                    title={`${ch.name} — ${ch.subtitle}${planned ? ' (Planned)' : ' (Ready)'}`}
                    className={`relative p-2 border text-center flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      isViewing
                        ? 'bg-black text-white border-2 border-black'
                        : planned
                        ? 'bg-white text-black border border-dashed border-black/70 hover:bg-black/5'
                        : 'bg-white text-black border-2 border-black hover:bg-black/5'
                    }`}
                  >
                    <span
                      className={`absolute top-1 right-1 font-mono-num text-[8.5px] leading-none font-bold ${
                        isViewing ? 'text-white/80' : 'text-black/55'
                      }`}
                    >
                      Lv.{p.level}
                    </span>
                    <HeroPortrait id={ch.id} inverted={isViewing} className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
                    <div className="w-full min-w-0 leading-tight">
                      <div className="text-[11px] font-bold truncate">{ch.name}</div>
                      <div
                        className={`text-[9px] truncate mt-0.5 ${
                          isViewing ? 'text-white/75' : 'text-black/60'
                        }`}
                      >
                        {ch.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right: Selected / Inspected Character Info + Loadout */}
        <main className="flex-1 min-w-0 h-full min-h-0 overflow-hidden">
          <CharacterLoadoutPanel
            characterId={displayedCharId}
            progression={progression}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onEquip={onEquip}
            onUiSound={onUiSound}
            headerAction={
              isChoose ? (
                <span className="font-mono-num text-[10.5px] text-black/65 whitespace-nowrap">
                  Selected for duel
                </span>
              ) : undefined
            }
          />
        </main>
      </div>
    </div>
  );
};
