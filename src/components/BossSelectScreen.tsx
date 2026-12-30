import React from 'react';
import { ArrowLeft, Check, Crown, MapPin, Shield, Skull, Swords } from 'lucide-react';
import {
  BOSS_DIFFICULTIES,
  BOSS_LIST,
  BossDef,
  BossDifficulty,
  BossId,
  BossSaveData,
  countBossDefeats,
  getBossDef,
} from '../game/bosses';
import { CHARACTER_LIST, CHARACTERS } from '../game/characters';
import { SaveDataV1 } from '../game/progression';
import { CharacterId } from '../game/types';
import { HeroPortrait } from './HeroPortrait';

interface BossSelectScreenProps {
  bossSave: BossSaveData;
  progression: SaveDataV1;
  selectedBoss: BossId;
  onSelectBoss: (id: BossId) => void;
  selectedDifficulty: BossDifficulty;
  onSelectDifficulty: (diff: BossDifficulty) => void;
  selectedHero: CharacterId;
  onSelectHero: (id: CharacterId) => void;
  onEquipTitle: (title: string | null) => void;
  onStartBattle: () => void;
  onBack: () => void;
  onUiSound?: (kind: 'click' | 'select' | 'char') => void;
}

const BossArtwork: React.FC<{ bossId: BossId; className?: string }> = ({ bossId, className = '' }) => {
  if (bossId === 'hollow_titan') {
    return (
      <svg viewBox="0 0 160 120" className={className} aria-label="The Hollow Titan">
        {/* Monolith shoulders & torso */}
        <path d="M22 44 L44 30 L116 30 L138 44 L132 76 L114 82 L46 82 L28 76 Z" fill="#fff" stroke="#000" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Cracks & fissures */}
        <path d="M46 38 L60 54 L52 72 M112 36 L98 52 L106 74 M62 82 L72 98 M98 82 L88 98" fill="none" stroke="#000" strokeWidth="2" />
        {/* Pillar arms */}
        <rect x="16" y="48" width="22" height="54" fill="#e8e8e8" stroke="#000" strokeWidth="3" />
        <rect x="122" y="48" width="22" height="54" fill="#e8e8e8" stroke="#000" strokeWidth="3" />
        {/* Stone legs */}
        <rect x="50" y="82" width="22" height="30" fill="#fff" stroke="#000" strokeWidth="3" />
        <rect x="88" y="82" width="22" height="30" fill="#fff" stroke="#000" strokeWidth="3" />
        {/* Head */}
        <rect x="60" y="10" width="40" height="24" fill="#fff" stroke="#000" strokeWidth="3.5" />
        <rect x="67" y="19" width="26" height="6" fill="#000" />
        {/* Weak-point diamond core */}
        <polygon points="80,44 92,58 80,72 68,58" fill="#000" />
        <polygon points="80,50 86,58 80,66 74,58" fill="#fff" />
        {/* Floating guard plates */}
        <polygon points="8,62 15,44 21,62 15,80" fill="#fff" stroke="#000" strokeWidth="2" />
        <polygon points="152,62 145,44 139,62 145,80" fill="#fff" stroke="#000" strokeWidth="2" />
      </svg>
    );
  }
  if (bossId === 'ink_wraith') {
    return (
      <svg viewBox="0 0 160 120" className={className} aria-label="The Ink Wraith">
        {/* Background illusion decoys (dashed, faint) */}
        <path d="M26 24 L42 44 L44 82 L26 94 L12 80 L14 44 Z" fill="#000" fillOpacity="0.16" stroke="#000" strokeWidth="1.8" strokeDasharray="4 4" />
        <path d="M134 24 L148 44 L146 80 L132 94 L116 82 L118 44 Z" fill="#000" fillOpacity="0.16" stroke="#000" strokeWidth="1.8" strokeDasharray="4 4" />
        {/* Trailing ink wisps */}
        <path d="M62 84 Q56 100 66 112 M80 86 Q86 104 74 114 M98 84 Q106 98 94 110" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
        {/* True solid silhouette */}
        <path d="M80 12 L106 34 L116 68 L96 92 L82 78 L66 94 L44 66 L54 34 Z" fill="#000" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Eyes */}
        <rect x="68" y="34" width="8" height="4" fill="#fff" />
        <rect x="84" y="34" width="8" height="4" fill="#fff" />
        {/* True-form diamond core */}
        <polygon points="80,46 92,60 80,74 68,60" fill="#fff" />
        <circle cx="80" cy="60" r="3.6" fill="#000" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 120" className={className} aria-label="The Iron Devourer">
      {/* Rear rotating gears */}
      <circle cx="44" cy="36" r="18" fill="#fff" stroke="#000" strokeWidth="3.5" strokeDasharray="7 4" />
      <circle cx="44" cy="36" r="7" fill="#fff" stroke="#000" strokeWidth="2.5" />
      <circle cx="116" cy="38" r="15" fill="#e8e8e8" stroke="#000" strokeWidth="3" strokeDasharray="6 4" />
      <circle cx="116" cy="38" r="5" fill="#fff" stroke="#000" strokeWidth="2" />
      {/* Smokestacks */}
      <rect x="60" y="16" width="10" height="18" fill="#d8d8d8" stroke="#000" strokeWidth="2.5" />
      <rect x="90" y="16" width="10" height="18" fill="#d8d8d8" stroke="#000" strokeWidth="2.5" />
      {/* Main riveted hull */}
      <path d="M40 48 L54 34 L106 34 L120 48 L116 86 L44 86 Z" fill="#fff" stroke="#000" strokeWidth="3.5" strokeLinejoin="round" />
      {/* Furnace jaw slit */}
      <rect x="54" y="54" width="52" height="16" fill="#000" />
      <rect x="58" y="57" width="6" height="10" fill="#fff" />
      <rect x="70" y="57" width="6" height="10" fill="#fff" />
      <rect x="82" y="57" width="6" height="10" fill="#fff" />
      <rect x="94" y="57" width="6" height="10" fill="#fff" />
      {/* Rivets */}
      <circle cx="52" cy="46" r="2.2" fill="#000" />
      <circle cx="108" cy="46" r="2.2" fill="#000" />
      <circle cx="52" cy="78" r="2.2" fill="#000" />
      <circle cx="108" cy="78" r="2.2" fill="#000" />
      {/* Mechanical legs */}
      <rect x="52" y="86" width="16" height="26" fill="#fff" stroke="#000" strokeWidth="3" />
      <rect x="92" y="86" width="16" height="26" fill="#fff" stroke="#000" strokeWidth="3" />
      {/* Flanking turret pods */}
      <rect x="8" y="54" width="22" height="20" fill="#fff" stroke="#000" strokeWidth="2.8" />
      <circle cx="19" cy="64" r="5" fill="#000" />
      <rect x="130" y="54" width="22" height="20" fill="#fff" stroke="#000" strokeWidth="2.8" />
      <circle cx="141" cy="64" r="5" fill="#000" />
    </svg>
  );
};

export const BossSelectScreen: React.FC<BossSelectScreenProps> = ({
  bossSave,
  progression,
  selectedBoss,
  onSelectBoss,
  selectedDifficulty,
  onSelectDifficulty,
  selectedHero,
  onSelectHero,
  onEquipTitle,
  onStartBattle,
  onBack,
  onUiSound,
}) => {
  const activeBoss: BossDef = getBossDef(selectedBoss);
  const activeTuning = activeBoss.tuning[selectedDifficulty];
  const activeReward = activeBoss.rewards[selectedDifficulty];
  const activeKey = `${selectedBoss}:${selectedDifficulty}`;
  const isDefeated = bossSave.defeated[selectedBoss][selectedDifficulty];
  const isClaimed = bossSave.rewardedKeys.includes(activeKey);
  const bestTime = bossSave.bestTimes[activeKey];
  const progress = countBossDefeats(bossSave);
  const heroProg = progression.characters[selectedHero];
  const heroDef = CHARACTERS[selectedHero];

  return (
    <div className="fixed inset-0 z-30 bg-white flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b-2 border-black bg-white">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              onBack();
            }}
            className="ink-btn px-2.5 py-1 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
            style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-1.5 min-w-0">
            <Skull className="w-4 h-4 stroke-[2.5] shrink-0" />
            <h1 className="font-display text-lg sm:text-xl leading-none truncate">BOSS BATTLES</h1>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono-num text-[10px] sm:text-xs shrink-0">
          <span className="border border-black px-2 py-0.5 font-bold">
            {progress.done}/{progress.total} Cleared
          </span>
          <span className="bg-black text-white px-2 py-0.5 font-bold">
            {bossSave.currency} Seals
          </span>
        </div>
      </div>

      {/* Main split body (landscape-friendly) */}
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        {/* LEFT COLUMN: 3 Boss selector cards + Equippable titles */}
        <div className="w-[36%] max-w-[300px] border-r-2 border-black flex flex-col overflow-y-auto p-2.5 gap-2 bg-white">
          {BOSS_LIST.map((boss) => {
            const active = boss.id === selectedBoss;
            const dMap = bossSave.defeated[boss.id];
            const anyDef = dMap.normal || dMap.hard || dMap.nightmare;
            return (
              <button
                key={boss.id}
                type="button"
                onClick={() => {
                  onUiSound?.('select');
                  onSelectBoss(boss.id);
                }}
                className={`w-full text-left border-2 border-black p-2 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                  active ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                }`}
                style={{ boxShadow: active ? '2px 2px 0px #000000' : 'none' }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-sm leading-tight truncate">{boss.name}</span>
                  <span
                    className={`font-mono-num text-[8px] uppercase px-1 py-0.5 border shrink-0 leading-none ${
                      active ? 'border-white' : 'border-black'
                    }`}
                  >
                    {anyDef ? 'DEFEATED' : 'UNDEFEATED'}
                  </span>
                </div>
                <div className={`text-[9.5px] flex items-center justify-between ${active ? 'text-white/80' : 'text-black/70'}`}>
                  <span className="truncate">{boss.role}</span>
                  <span className="flex items-center gap-0.5 shrink-0 font-mono-num text-[8.5px]">
                    <MapPin className="w-2.5 h-2.5" />
                    {boss.arenaName.split(' ')[0]}
                  </span>
                </div>
                <div className="flex items-center gap-1 pt-0.5">
                  {BOSS_DIFFICULTIES.map((diff) => {
                    const cleared = dMap[diff];
                    return (
                      <span
                        key={diff}
                        className={`font-mono-num text-[8px] uppercase px-1 py-0.5 border flex items-center gap-0.5 leading-none ${
                          cleared
                            ? active
                              ? 'bg-white text-black border-white font-bold'
                              : 'bg-black text-white border-black font-bold'
                            : active
                            ? 'border-white/40 text-white/65'
                            : 'border-black/30 text-black/45'
                        }`}
                      >
                        {cleared && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        {diff[0]}
                      </span>
                    );
                  })}
                </div>
              </button>
            );
          })}

          {/* Equippable Boss Titles */}
          {bossSave.titles.length > 0 && (
            <div className="mt-1 border-t border-black/25 pt-2 flex flex-col gap-1">
              <div className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wide">
                <Crown className="w-3 h-3" />
                <span>Boss Titles</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {bossSave.titles.map((title) => {
                  const eq = bossSave.equippedTitle === title;
                  return (
                    <button
                      key={title}
                      type="button"
                      onClick={() => {
                        onUiSound?.('select');
                        onEquipTitle(eq ? null : title);
                      }}
                      className={`px-1.5 py-0.5 text-[9px] font-mono-num border border-black cursor-pointer ${
                        eq ? 'bg-black text-white font-bold' : 'bg-white text-black hover:bg-black/5'
                      }`}
                    >
                      {title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Boss Details, Difficulty, Rewards, Hero Picker, Start Battle */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white">
          <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-2.5">
            {/* Top Artwork + Meta */}
            <div className="flex items-stretch gap-3 border-2 border-black p-2.5 bg-white">
              <div className="w-28 sm:w-36 shrink-0 border border-black/30 bg-white flex items-center justify-center p-1">
                <BossArtwork bossId={activeBoss.id} className="w-full h-auto max-h-24" />
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-1">
                <div>
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <h2 className="font-display text-xl sm:text-2xl leading-none">{activeBoss.name}</h2>
                    <span className="font-mono-num text-[9.5px] border border-black px-1.5 py-0.5 font-bold uppercase">
                      {isDefeated ? `Defeated${bestTime ? ` · ${bestTime}s` : ''}` : 'Undefeated'}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono-num text-black/65 mt-0.5">
                    {activeBoss.role} · Arena: {activeBoss.arenaName}
                  </div>
                  <p className="text-[11px] text-black/85 leading-snug mt-1">
                    {activeBoss.description}
                  </p>
                </div>

                {/* Difficulty tabs */}
                <div className="grid grid-cols-3 border-2 border-black mt-1">
                  {BOSS_DIFFICULTIES.map((diff, idx) => {
                    const sel = diff === selectedDifficulty;
                    const cleared = bossSave.defeated[selectedBoss][diff];
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => {
                          onUiSound?.('select');
                          onSelectDifficulty(diff);
                        }}
                        className={`py-1 px-1.5 text-[10px] font-bold uppercase cursor-pointer flex items-center justify-center gap-1 ${
                          idx > 0 ? 'border-l-2 border-black' : ''
                        } ${sel ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                      >
                        {cleared && <Check className="w-3 h-3 stroke-[3]" />}
                        <span>{diff}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Attack Characteristics & Special Mechanic */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="border-2 border-black p-2 flex flex-col gap-1">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                  <span className="flex items-center gap-1">
                    <Swords className="w-3 h-3" /> Abilities & Traits
                  </span>
                  <span className="font-mono-num text-[9px]">{activeTuning.hp} HP</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {activeBoss.characteristics.map((c) => (
                    <span key={c} className="border border-black/40 px-1 py-0.5 text-[9px] font-mono-num">
                      {c}
                    </span>
                  ))}
                </div>
                <div className="flex flex-col gap-0.5 mt-0.5 text-[9.5px] leading-tight">
                  {activeBoss.abilities.map((ab) => (
                    <div key={ab.name}>
                      <span className="font-bold">{ab.name}</span>{' '}
                      <span className="font-mono-num text-[8px] uppercase opacity-60">[{ab.tag}]</span>:{' '}
                      <span className="text-black/80">{ab.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="border-2 border-black p-2 flex flex-col gap-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase">
                    <Shield className="w-3 h-3" />
                    <span>{activeBoss.specialMechanicTitle}</span>
                  </div>
                  <p className="text-[10px] text-black/80 leading-snug">
                    {activeBoss.specialMechanicDesc}
                  </p>
                </div>

                {/* Rewards preview */}
                <div className="border-2 border-black p-2 flex flex-col gap-1 bg-neutral-50">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                    <span>{selectedDifficulty} First-Clear Rewards</span>
                    <span className="font-mono-num text-[8.5px]">
                      {isClaimed ? 'CLAIMED' : 'AVAILABLE'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 text-[9.5px] font-mono-num">
                    <span className="border border-black/50 bg-white px-1.5 py-0.5">
                      +{activeReward.currency} Ink Seals
                    </span>
                    <span className="border border-black/50 bg-white px-1.5 py-0.5">
                      +{activeReward.masteryXp} Mastery XP
                    </span>
                    {activeReward.achievement && (
                      <span className="border border-black/50 bg-white px-1.5 py-0.5">
                        Badge: {activeReward.achievement}
                      </span>
                    )}
                    {activeReward.cosmeticName && (
                      <span className="bg-black text-white px-1.5 py-0.5">
                        Cosmetic: {activeReward.cosmeticName}
                      </span>
                    )}
                    {activeReward.title && (
                      <span className="bg-black text-white px-1.5 py-0.5">
                        Title: {activeReward.title}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Hero Picker (All 20 Heroes) */}
            <div className="border-2 border-black p-2 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold uppercase">
                  Choose Your Hero: {heroDef.name} ({heroDef.subtitle})
                </span>
                <span className="font-mono-num text-black/65">Lv.{heroProg.level}</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CHARACTER_LIST.map((ch) => {
                  const sel = ch.id === selectedHero;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        onUiSound?.('char');
                        onSelectHero(ch.id);
                      }}
                      title={`${ch.name} (${ch.subtitle})`}
                      className={`shrink-0 w-10 h-10 border-2 border-black flex items-center justify-center cursor-pointer transition-colors ${
                        sel ? 'bg-black' : 'bg-white hover:bg-black/5'
                      }`}
                    >
                      <HeroPortrait id={ch.id} inverted={sel} className="w-8 h-8" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sticky Footer Launch Bar */}
          <div className="shrink-0 border-t-2 border-black px-3 py-2 bg-white flex items-center justify-between gap-3">
            <div className="text-[10px] font-mono-num min-w-0 truncate">
              <strong>{heroDef.name}</strong> vs <strong>{activeBoss.name}</strong> ({selectedDifficulty.toUpperCase()})
            </div>
            <button
              type="button"
              onClick={() => {
                onUiSound?.('click');
                onStartBattle();
              }}
              className="ink-btn-solid px-5 py-2 font-display text-base tracking-wider cursor-pointer shrink-0 flex items-center gap-1.5"
              style={{ boxShadow: '3px 3px 0px #000000' }}
            >
              <Swords className="w-4 h-4 stroke-[2.5]" />
              <span>START BATTLE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
