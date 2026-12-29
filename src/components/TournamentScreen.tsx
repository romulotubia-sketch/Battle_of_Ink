import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  MapPin,
  Play,
  RefreshCw,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { ArenaId, getArenaDef } from '../game/arenas';
import { CHARACTER_LIST, CHARACTERS } from '../game/characters';
import { COSMETICS, SaveDataV1 } from '../game/progression';
import {
  TOURNAMENT_REWARD_CATALOG,
  TournamentCompetitor,
  TournamentMatch,
  TournamentRun,
  TournamentSaveData,
  getCompetitorById,
  getPlayerCurrentMatch,
  getPlayerOpponent,
  getRoundLabel,
} from '../game/tournament';
import { CharacterId } from '../game/types';
import { HeroPortrait } from './HeroPortrait';

interface TournamentScreenProps {
  tournamentSave: TournamentSaveData;
  progression: SaveDataV1;
  selectedHero: CharacterId;
  onSelectHero: (id: CharacterId) => void;
  selectedArena: ArenaId;
  onOpenArenaSelect: () => void;
  randomRotation: boolean;
  onRandomRotationChange: (val: boolean) => void;
  onStartNewTournament: (heroId: CharacterId, arenaId: ArenaId, randomRotation: boolean) => void;
  onContinueMatch: () => void;
  onReplayTournament: () => void;
  onEquipTitle: (title: string | null) => void;
  onBack: () => void;
  onUiSound?: (kind: 'click' | 'select' | 'char') => void;
}

type TournamentTab = 'bracket' | 'setup' | 'rewards';

export const TournamentScreen: React.FC<TournamentScreenProps> = ({
  tournamentSave,
  progression,
  selectedHero,
  onSelectHero,
  selectedArena,
  onOpenArenaSelect,
  randomRotation,
  onRandomRotationChange,
  onStartNewTournament,
  onContinueMatch,
  onReplayTournament,
  onEquipTitle,
  onBack,
  onUiSound,
}) => {
  const run = tournamentSave.currentRun;
  const [tab, setTab] = useState<TournamentTab>(run ? 'bracket' : 'setup');
  const [inspectedCompId, setInspectedCompId] = useState<string | null>(null);

  const profile = tournamentSave.profile;
  const activeMatch = run ? getPlayerCurrentMatch(run) : null;
  const nextOpp = run ? getPlayerOpponent(run) : null;

  const inspectedComp: TournamentCompetitor | null = run
    ? getCompetitorById(run, inspectedCompId) ?? nextOpp ?? getCompetitorById(run, 'player')
    : null;

  const renderMatchCard = (m: TournamentMatch, compact = false) => {
    if (!run) return null;
    const cA = getCompetitorById(run, m.competitorA);
    const cB = getCompetitorById(run, m.competitorB);
    const isPlayerMatch = m.competitorA === 'player' || m.competitorB === 'player';
    const isCurrentNext = activeMatch?.id === m.id;

    const renderRow = (c: TournamentCompetitor | null, isWinner: boolean) => {
      if (!c) {
        return (
          <div className={`px-1.5 py-1 flex items-center gap-1.5 text-[9.5px] font-mono-num text-black/40 ${compact ? 'h-6' : 'h-7'}`}>
            <span className="truncate">TBD</span>
          </div>
        );
      }
      const ch = CHARACTERS[c.heroId];
      const isSelected = inspectedComp?.id === c.id;
      const isElim = m.completed && !isWinner;
      return (
        <button
          type="button"
          onClick={() => {
            onUiSound?.('select');
            setInspectedCompId(c.id);
          }}
          className={`w-full px-1.5 py-0.5 flex items-center justify-between gap-1 text-left cursor-pointer transition-colors ${
            compact ? 'h-6' : 'h-7'
          } ${
            c.isPlayer
              ? 'bg-black text-white'
              : isSelected
              ? 'bg-black/15 text-black'
              : isElim
              ? 'bg-white text-black/40 line-through'
              : 'bg-white text-black hover:bg-black/5'
          }`}
        >
          <div className="flex items-center gap-1 min-w-0">
            <span className={`font-mono-num text-[8px] shrink-0 ${c.isPlayer ? 'text-white/75' : 'text-black/50'}`}>
              #{c.seed}
            </span>
            <HeroPortrait id={c.heroId} inverted={c.isPlayer} className="w-4 h-4 shrink-0" />
            <span className="text-[10px] font-bold truncate leading-none">{ch.name}</span>
          </div>
          {c.isPlayer ? (
            <span className="text-[7.5px] font-mono-num font-bold shrink-0 px-1 border border-white/70">
              YOU
            </span>
          ) : isCurrentNext ? (
            <span className="text-[7.5px] font-mono-num font-bold shrink-0 px-1 bg-black text-white">
              NEXT
            </span>
          ) : isWinner ? (
            <span className="text-[8px] font-mono-num font-bold shrink-0">W</span>
          ) : null}
        </button>
      );
    };

    return (
      <div
        key={m.id}
        className={`border-2 border-black bg-white overflow-hidden ${
          isCurrentNext ? 'ring-2 ring-black ring-offset-1' : ''
        } ${isPlayerMatch ? 'border-black' : 'border-black/75'}`}
        style={isCurrentNext ? { boxShadow: '2px 2px 0px #000000' } : undefined}
      >
        <div className="px-1.5 py-0.5 border-b border-black/25 bg-neutral-100 flex items-center justify-between text-[8px] font-mono-num">
          <span className="uppercase font-bold">{m.round === 'quarterfinal' ? `QF ${m.slotIndex + 1}` : m.round === 'semifinal' ? `SF ${m.slotIndex + 1}` : 'FINAL'}</span>
          <span className="truncate text-black/65">
            {m.completed ? m.scoreLabel ?? 'DONE' : m.difficulty.toUpperCase()}
          </span>
        </div>
        {renderRow(cA, m.winnerId !== null && m.winnerId === m.competitorA)}
        <div className="border-t border-black/25" />
        {renderRow(cB, m.winnerId !== null && m.winnerId === m.competitorB)}
      </div>
    );
  };

  const renderBracketView = (activeRun: TournamentRun) => {
    const qfs = activeRun.matches.filter((m) => m.round === 'quarterfinal');
    const sfs = activeRun.matches.filter((m) => m.round === 'semifinal');
    const fin = activeRun.matches.find((m) => m.round === 'final')!;
    const champion = fin.winnerId ? getCompetitorById(activeRun, fin.winnerId) : null;

    return (
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        {/* Left: Interactive Horizontal Bracket */}
        <div className="flex-1 min-w-0 h-full overflow-x-auto overflow-y-auto p-2.5 sm:p-3 flex flex-col gap-2">
          {/* Status Banner */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-2 border-black px-2.5 py-1.5 bg-white">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-sm tracking-wide">
                {activeRun.status === 'champion'
                  ? 'TOURNAMENT CHAMPION!'
                  : activeRun.status === 'eliminated'
                  ? 'ELIMINATED'
                  : `ROUND: ${getRoundLabel(activeRun.currentRound).toUpperCase()}`}
              </span>
              {activeRun.isReplay && (
                <span className="text-[9px] font-mono-num uppercase px-1.5 py-0.5 border border-black border-dashed">
                  Replay (No Farm Rewards)
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono-num text-black/70">
              Arena: {getArenaDef(activeRun.roundArenas[activeRun.currentRound]).name}
              {activeRun.randomArenaRotation ? ' (Rotating)' : ''}
            </span>
          </div>

          {/* 3-Round Single Elimination Grid */}
          <div className="flex-1 min-h-[220px] grid grid-cols-[1.15fr_0.95fr_0.95fr_0.65fr] gap-2 sm:gap-3 items-center min-w-[540px]">
            {/* Quarterfinals */}
            <div className="flex flex-col justify-between gap-2 h-full">
              <div className="text-[9.5px] font-mono-num font-bold uppercase text-center border-b border-black/30 pb-0.5">
                Quarterfinals
              </div>
              <div className="flex-1 flex flex-col justify-around gap-1.5">
                {qfs.map((m) => renderMatchCard(m, true))}
              </div>
            </div>

            {/* Semifinals */}
            <div className="flex flex-col justify-between gap-2 h-full">
              <div className="text-[9.5px] font-mono-num font-bold uppercase text-center border-b border-black/30 pb-0.5">
                Semifinals
              </div>
              <div className="flex-1 flex flex-col justify-around gap-4">
                {sfs.map((m) => renderMatchCard(m))}
              </div>
            </div>

            {/* Final */}
            <div className="flex flex-col justify-between gap-2 h-full">
              <div className="text-[9.5px] font-mono-num font-bold uppercase text-center border-b border-black/30 pb-0.5">
                Final
              </div>
              <div className="flex-1 flex flex-col justify-center">
                {renderMatchCard(fin)}
              </div>
            </div>

            {/* Champion Box */}
            <div className="flex flex-col justify-center items-center gap-1.5 h-full">
              <div className="w-full border-2 border-black p-2 flex flex-col items-center text-center gap-1 bg-white" style={champion ? { boxShadow: '3px 3px 0px #000000' } : undefined}>
                <Trophy className={`w-5 h-5 ${champion ? 'fill-black text-black' : 'text-black/35'}`} />
                <div className="text-[9px] font-mono-num uppercase font-bold">Champion</div>
                {champion ? (
                  <>
                    <HeroPortrait id={champion.heroId} className="w-9 h-9" />
                    <div className="font-display text-xs leading-tight">
                      {CHARACTERS[champion.heroId].name}
                    </div>
                  </>
                ) : (
                  <div className="text-[9px] font-mono-num text-black/45">TBD</div>
                )}
              </div>
            </div>
          </div>

          {/* Last Round Reward Notes */}
          {activeRun.lastRewardNotes.length > 0 && (
            <div className="shrink-0 border border-black bg-neutral-50 px-2.5 py-1 flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num">
              <span className="font-bold">Latest:</span>
              {activeRun.lastRewardNotes.map((n, i) => (
                <span key={i} className="border border-black/40 px-1.5 py-0.5 bg-white">
                  {n}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right: Competitor / Match Inspector & Primary CTA */}
        <aside className="w-[30%] max-w-[260px] min-w-[190px] h-full border-l-2 border-black p-3 flex flex-col justify-between gap-2 overflow-y-auto bg-white">
          <div className="flex flex-col gap-2">
            <div className="text-[10px] font-mono-num font-bold uppercase tracking-wider border-b border-black/25 pb-1">
              {inspectedComp?.isPlayer ? 'Your Competitor' : 'Opponent Info'}
            </div>
            {inspectedComp && (() => {
              const ch = CHARACTERS[inspectedComp.heroId];
              return (
                <div className="border-2 border-black p-2.5 flex flex-col gap-2 bg-white">
                  <div className="flex items-center gap-2">
                    <div className="w-11 h-11 border border-black flex items-center justify-center shrink-0">
                      <HeroPortrait id={ch.id} className="w-9 h-9" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-base leading-none truncate">{ch.name}</div>
                      <div className="text-[10px] font-bold text-black/70 truncate mt-0.5">
                        {ch.subtitle}
                      </div>
                      <div className="text-[9.5px] font-mono-num text-black/60">
                        Seed #{inspectedComp.seed} · Power {inspectedComp.rating}
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] leading-snug border-t border-black/20 pt-1.5">
                    <strong>Passive:</strong> {ch.passiveName}
                  </div>
                  <div className="text-[10px] leading-snug text-black/75">
                    <strong>Skills:</strong> {ch.skills.map((s) => s.shortName).join(' · ')}
                  </div>
                  <div className="text-[10px] font-mono-num">
                    Status:{' '}
                    <span className="font-bold">
                      {inspectedComp.eliminated ? 'Eliminated' : activeRun.status === 'champion' && fin.winnerId === inspectedComp.id ? 'Champion' : 'Active'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {activeMatch && (
              <div className="border border-black border-dashed p-2 text-[10px] font-mono-num flex flex-col gap-0.5">
                <div className="font-bold uppercase">Next Match</div>
                <div>Round: {getRoundLabel(activeMatch.round)}</div>
                <div>Difficulty: {activeMatch.difficulty.toUpperCase()}</div>
                <div>Arena: {getArenaDef(activeMatch.arenaId).name}</div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 pt-2 border-t border-black/20">
            {activeRun.status === 'active' ? (
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('click');
                  onContinueMatch();
                }}
                className="ink-btn-solid w-full py-2.5 font-display text-sm tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ boxShadow: '2px 2px 0px #000000' }}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Continue Tournament</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('click');
                  onReplayTournament();
                }}
                className="ink-btn-solid w-full py-2 font-display text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ boxShadow: '2px 2px 0px #000000' }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replay Bracket</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onUiSound?.('select');
                setTab('setup');
              }}
              className="ink-btn w-full py-1.5 text-[11px] font-bold cursor-pointer"
            >
              New Tournament
            </button>
          </div>
        </aside>
      </div>
    );
  };

  const renderSetupView = () => {
    const heroProg = progression.characters[selectedHero];
    const arenaDef = getArenaDef(selectedArena);
    return (
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        {/* Left: Choose Hero */}
        <div className="flex-1 min-w-0 h-full border-r-2 border-black p-3 flex flex-col gap-2 overflow-hidden">
          <div className="shrink-0 flex items-baseline justify-between">
            <h2 className="font-display text-base">Select Your Fighter</h2>
            <span className="text-[10px] font-mono-num text-black/60">
              7 unique AI rivals drawn from the remaining 19 heroes
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-1.5 pr-1">
            {CHARACTER_LIST.map((ch) => {
              const active = ch.id === selectedHero;
              const p = progression.characters[ch.id];
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    onUiSound?.('char');
                    onSelectHero(ch.id);
                  }}
                  className={`p-1.5 border text-center flex flex-col items-center gap-0.5 cursor-pointer ${
                    active
                      ? 'bg-black text-white border-2 border-black'
                      : 'bg-white text-black border border-black/80 hover:bg-black/5'
                  }`}
                >
                  <HeroPortrait id={ch.id} inverted={active} className="w-8 h-8 shrink-0" />
                  <span className="text-[10px] font-bold truncate w-full leading-tight">
                    {ch.name}
                  </span>
                  <span className={`text-[8.5px] font-mono-num ${active ? 'text-white/75' : 'text-black/55'}`}>
                    Lv.{p.level}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Arena + Format Summary */}
        <aside className="w-[36%] max-w-[300px] h-full p-3 flex flex-col justify-between gap-2 overflow-y-auto bg-white">
          <div className="flex flex-col gap-2.5">
            <div className="border-2 border-black p-2.5 flex items-center gap-2.5">
              <div className="w-11 h-11 border border-black flex items-center justify-center shrink-0">
                <HeroPortrait id={selectedHero} className="w-9 h-9" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-base leading-none">{CHARACTERS[selectedHero].name}</div>
                <div className="text-[10px] font-bold text-black/65">
                  {CHARACTERS[selectedHero].subtitle} · Mastery Lv.{heroProg.level}
                </div>
              </div>
            </div>

            <div className="border-2 border-black p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono-num font-bold uppercase">
                <span>Battleground</span>
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <div className="font-display text-sm leading-tight">
                {randomRotation ? 'Random Rotation (3 Arenas)' : arenaDef.name}
              </div>
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('click');
                  onOpenArenaSelect();
                }}
                className="ink-btn w-full py-1.5 text-[11px] font-bold cursor-pointer"
              >
                Choose Battleground
              </button>
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('select');
                  onRandomRotationChange(!randomRotation);
                }}
                className={`w-full py-1.5 px-2 text-[10.5px] font-bold border-2 border-black flex items-center justify-center gap-1.5 cursor-pointer ${
                  randomRotation ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{randomRotation ? 'Random Rotation ON' : 'Random Rotation OFF'}</span>
              </button>
            </div>

            <div className="border border-black border-dashed p-2 text-[10px] leading-relaxed font-mono-num">
              <div className="font-bold uppercase mb-0.5">Format</div>
              <div>• 8-Competitor Single Elimination</div>
              <div>• QF (Easy) → SF (Normal) → Final (Hard)</div>
              <div>• Strongest AI waits in the Final</div>
              <div>• Keeps all mastery & unlocks intact</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              onStartNewTournament(selectedHero, selectedArena, randomRotation);
              setTab('bracket');
            }}
            className="ink-btn-solid w-full py-2.5 font-display text-sm tracking-wider cursor-pointer"
            style={{ boxShadow: '3px 3px 0px #000000' }}
          >
            Start New Tournament
          </button>
        </aside>
      </div>
    );
  };

  const renderRewardsView = () => (
    <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <div className="border-2 border-black p-2 bg-white">
          <div className="text-[9.5px] font-mono-num uppercase text-black/60">Ink Seals</div>
          <div className="font-display text-xl leading-tight">{profile.currency}</div>
        </div>
        <div className="border-2 border-black p-2 bg-white">
          <div className="text-[9.5px] font-mono-num uppercase text-black/60">Played</div>
          <div className="font-display text-xl leading-tight">{profile.tournamentsPlayed}</div>
        </div>
        <div className="border-2 border-black p-2 bg-white">
          <div className="text-[9.5px] font-mono-num uppercase text-black/60">Titles Won</div>
          <div className="font-display text-xl leading-tight">{profile.tournamentsWon}</div>
        </div>
        <div className="border-2 border-black p-2 bg-white">
          <div className="text-[9.5px] font-mono-num uppercase text-black/60">Best Stage</div>
          <div className="font-display text-sm leading-tight uppercase mt-1">{profile.bestStage}</div>
        </div>
      </div>

      {/* Equipped Title Bar */}
      <div className="border-2 border-black p-2.5 flex flex-wrap items-center justify-between gap-2 bg-white">
        <div className="text-xs font-bold">
          Equipped Title:{' '}
          <span className="font-mono-num bg-black text-white px-2 py-0.5 ml-1">
            {profile.equippedTitle || 'None'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onEquipTitle(null)}
            className={`px-2 py-1 text-[10px] font-bold border border-black cursor-pointer ${
              profile.equippedTitle === null ? 'bg-black text-white' : 'bg-white text-black'
            }`}
          >
            None
          </button>
          {profile.titles.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                onUiSound?.('select');
                onEquipTitle(t);
              }}
              className={`px-2 py-1 text-[10px] font-bold border border-black cursor-pointer ${
                profile.equippedTitle === t ? 'bg-black text-white' : 'bg-white text-black'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Exclusive Reward Collection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {TOURNAMENT_REWARD_CATALOG.map((item) => {
          const unlocked =
            item.kind === 'cosmetic' && item.cosmeticId
              ? profile.unlockedCosmetics.includes(item.cosmeticId)
              : item.kind === 'title' && item.titleText
              ? profile.titles.includes(item.titleText)
              : profile.tournamentsPlayed > 0 || (run && run.rewardsClaimedTiers.length > 0);
          return (
            <div
              key={item.id}
              className={`border-2 border-black p-2.5 flex flex-col gap-1 bg-white ${
                unlocked ? '' : 'border-dashed opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-xs flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.name}</span>
                </span>
                <span
                  className={`text-[8.5px] font-mono-num uppercase px-1.5 py-0.5 shrink-0 ${
                    unlocked ? 'bg-black text-white' : 'border border-black text-black'
                  }`}
                >
                  {unlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
              <p className="text-[10.5px] text-black/80 leading-snug">{item.desc}</p>
              <div className="text-[9.5px] font-mono-num text-black/55 mt-auto pt-1 border-t border-black/15">
                {item.unlockRequirement}
                {item.cosmeticId && COSMETICS[item.cosmeticId] && ' · Equippable on all heroes'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Tournament History */}
      {tournamentSave.history.length > 0 && (
        <div className="border-2 border-black p-2.5 bg-white">
          <div className="text-[10px] font-mono-num font-bold uppercase mb-1.5">
            Past Results ({tournamentSave.history.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px] font-mono-num">
            {tournamentSave.history.slice(0, 6).map((h) => (
              <div key={h.id} className="border border-black/30 px-2 py-1 flex items-center justify-between gap-2">
                <span className="truncate font-bold">{CHARACTERS[h.playerHero].name}</span>
                <span className="truncate text-black/65">{getArenaDef(h.arenaId).name}</span>
                <span className={h.status === 'champion' ? 'bg-black text-white px-1' : 'text-black/65'}>
                  {h.status === 'champion' ? 'CHAMPION' : `OUT: ${h.reachedRound.toUpperCase()}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 bg-white text-black flex flex-col overflow-hidden select-none">
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 py-2 border-b-2 border-black bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              onBack();
            }}
            className="ink-btn px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            style={{ boxShadow: '2px 2px 0px #000000' }}
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Menu</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl leading-none tracking-wide flex items-center gap-1.5">
              <Trophy className="w-4 h-4 shrink-0" />
              <span className="truncate">Grand Ink Tournament</span>
            </h1>
            <p className="hidden md:block text-[10px] font-mono-num text-black/60">
              8-Competitor Single Elimination · {profile.currency} Ink Seals
              {profile.equippedTitle ? ` · ${profile.equippedTitle}` : ''}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-2 border-black bg-white text-[11px] font-bold shrink-0">
          {(
            [
              { id: 'bracket', label: 'Bracket', disabled: !run },
              { id: 'setup', label: 'New', disabled: false },
              { id: 'rewards', label: 'Rewards', disabled: false },
            ] as const
          ).map((t, i) => (
            <button
              key={t.id}
              type="button"
              disabled={t.disabled}
              onClick={() => {
                onUiSound?.('select');
                setTab(t.id);
              }}
              className={`px-2.5 sm:px-3 py-1 cursor-pointer whitespace-nowrap disabled:opacity-35 disabled:cursor-not-allowed ${
                i > 0 ? 'border-l-2 border-black' : ''
              } ${tab === t.id ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Active Tab Content */}
      {tab === 'bracket' && run ? renderBracketView(run) : tab === 'rewards' ? renderRewardsView() : renderSetupView()}
    </div>
  );
};
