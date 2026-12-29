import React, { useEffect, useState } from 'react';
import { Check, Lock, Maximize2, X } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import {
  CHALLENGES,
  COSMETICS,
  CosmeticId,
  MASTERY_MILESTONE_LABELS,
  MAX_MASTERY_LEVEL,
  PASSIVE_VARIATIONS,
  PassiveVariationId,
  SKILL_VARIATIONS,
  SaveDataV1,
  SkillVariationId,
  ULTIMATE_VARIATIONS,
  UltimateVariationId,
  XP_TO_NEXT_LEVEL,
  getHeroCosmetics,
  getNextMasteryUnlock,
  getPassiveVariationDef,
  getSkillVariationDef,
  getUltimateVariationDef,
} from '../game/progression';
import { CharacterId, SkillSlotId } from '../game/types';
import { HeroPortrait } from './HeroPortrait';

export type CharacterPanelTab = 'info' | 'loadout' | 'challenges' | 'cosmetics';

interface CharacterLoadoutPanelProps {
  characterId: CharacterId;
  progression: SaveDataV1;
  activeTab: CharacterPanelTab;
  onTabChange: (tab: CharacterPanelTab) => void;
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
  onUiSound?: (kind: 'click' | 'select' | 'char') => void;
  headerAction?: React.ReactNode;
}

const SLOTS: SkillSlotId[] = ['skill1', 'skill2', 'skill3'];

const SkillEffectPreview: React.FC<{ id: string }> = ({ id }) => {
  if (id === 'reflective_wall') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <line x1="34" y1="3" x2="34" y2="25" stroke="#000" strokeWidth="3" />
        <line x1="37" y1="6" x2="37" y2="22" stroke="#000" strokeWidth="1" />
        <path d="M8 18 L31 12 L14 6" fill="none" stroke="#000" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 4 L13 6 L16 10" fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === 'aegis_wall') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <rect x="33" y="3" width="6" height="22" fill="#fff" stroke="#000" strokeWidth="2" />
        <line x1="8" y1="14" x2="29" y2="14" stroke="#000" strokeWidth="2" strokeLinecap="round" />
        <circle cx="29" cy="14" r="2.2" fill="#000" />
      </svg>
    );
  }
  if (id === 'twin_phantom') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <path d="M10 14 L52 7 M10 14 L52 21" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" />
        <circle cx="52" cy="7" r="2" fill="#000" />
        <circle cx="52" cy="21" r="2" fill="#000" />
      </svg>
    );
  }
  if (id === 'frost_field') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <ellipse cx="32" cy="15" rx="22" ry="9" fill="rgba(0,0,0,0.08)" stroke="#000" strokeWidth="1.8" strokeDasharray="4 3" />
        <polygon points="24,11 27,15 24,19 21,15" fill="none" stroke="#000" strokeWidth="1.3" />
        <polygon points="40,11 43,15 40,19 37,15" fill="none" stroke="#000" strokeWidth="1.3" />
      </svg>
    );
  }
  if (id === 'seeking_sigils') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <path d="M8 22 Q28 24 52 10" fill="none" stroke="#000" strokeWidth="1.8" strokeDasharray="3 2" />
        <path d="M8 6 Q28 4 52 18" fill="none" stroke="#000" strokeWidth="1.8" />
        <circle cx="53" cy="14" r="3" fill="none" stroke="#000" strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'repulse_field' || id === 'gravity_well') {
    const out = id === 'repulse_field';
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <circle cx="32" cy="14" r="9" fill="none" stroke="#000" strokeWidth="1.6" strokeDasharray="3 2" />
        <circle cx="32" cy="14" r="2.2" fill="#000" />
        <path
          d={out ? 'M22 14 L12 14 M42 14 L52 14' : 'M12 14 L22 14 M52 14 L42 14'}
          fill="none"
          stroke="#000"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (id === 'mirror_mirage' || id === 'afterimage') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <circle cx="32" cy="8" r="3.5" fill="#fff" stroke="#000" strokeWidth="1.6" />
        <line x1="32" y1="11.5" x2="32" y2="23" stroke="#000" strokeWidth="1.8" />
        <circle cx="18" cy="10" r="3" fill="none" stroke="#000" strokeWidth="1.3" strokeDasharray="2 2" />
        {id === 'mirror_mirage' && (
          <circle cx="46" cy="10" r="3" fill="none" stroke="#000" strokeWidth="1.3" strokeDasharray="2 2" />
        )}
      </svg>
    );
  }
  if (id === 'focus_prism' || id === 'split_shot') {
    const tight = id === 'focus_prism';
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <path
          d={
            tight
              ? 'M8 14 L26 14 L54 10 M26 14 L54 14 M26 14 L54 18'
              : 'M8 14 L26 14 L54 4 M26 14 L54 14 M26 14 L54 24'
          }
          fill="none"
          stroke="#000"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (id === 'ember_volley' || id === 'flame_burst') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        {id === 'ember_volley' ? (
          <>
            <circle cx="24" cy="14" r="6" fill="none" stroke="#000" strokeWidth="1.6" strokeDasharray="3 2" />
            <circle cx="42" cy="14" r="6" fill="none" stroke="#000" strokeWidth="1.6" strokeDasharray="3 2" />
          </>
        ) : (
          <circle cx="32" cy="14" r="9.5" fill="none" stroke="#000" strokeWidth="2" strokeDasharray="4 2" />
        )}
      </svg>
    );
  }
  if (id === 'static_pulse' || id === 'thunder_arc') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        {id === 'static_pulse' ? (
          <>
            <circle cx="32" cy="14" r="10" fill="none" stroke="#000" strokeWidth="1.6" strokeDasharray="3 2" />
            <path d="M29 10 L34 13 L30 16 L35 19" fill="none" stroke="#000" strokeWidth="1.6" />
          </>
        ) : (
          <path d="M10 14 L22 10 L29 17 L41 9 L53 15" fill="none" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
        )}
      </svg>
    );
  }
  if (id === 'iron_brace' || id === 'ground_anchor') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <path d="M32 5 L42 9 L40 18 L32 23 L24 18 L22 9 Z" fill="#fff" stroke="#000" strokeWidth="1.8" />
        {id === 'iron_brace' ? (
          <path d="M46 14 L56 14 M52 10 L56 14 L52 18" fill="none" stroke="#000" strokeWidth="1.6" />
        ) : (
          <line x1="18" y1="23" x2="46" y2="23" stroke="#000" strokeWidth="2.4" />
        )}
      </svg>
    );
  }
  if (id === 'blink_step' || id === 'shadow_dash') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <line x1="10" y1="14" x2={id === 'blink_step' ? '36' : '50'} y2="14" stroke="#000" strokeWidth="2" strokeDasharray="4 3" />
        <circle cx={id === 'blink_step' ? '40' : '53'} cy="14" r="3.5" fill="#000" />
      </svg>
    );
  }
  if (id === 'bastion_spike' || id === 'fortress_shot') {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        {id === 'bastion_spike' ? (
          <polygon points="10,14 52,14 40,8 56,14 40,20" fill="#000" />
        ) : (
          <polygon points="32,4 46,14 32,24 18,14" fill="none" stroke="#000" strokeWidth="2.2" />
        )}
      </svg>
    );
  }
  if (/wall|pane|shield|guard|node|barrier|bastion|brace/.test(id)) {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <rect x="31" y="3" width="6" height="22" fill="#fff" stroke="#000" strokeWidth="2" />
        <line x1="10" y1="14" x2="27" y2="14" stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M22 10 L28 14 L22 18" fill="none" stroke="#000" strokeWidth="1.5" />
      </svg>
    );
  }
  if (/trap|mine|wire|snare|tripline/.test(id)) {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <line x1="8" y1="18" x2="56" y2="18" stroke="#000" strokeWidth="1.6" strokeDasharray="4 2" />
        <circle cx="32" cy="14" r="6" fill="none" stroke="#000" strokeWidth="1.8" />
        <circle cx="32" cy="14" r="2" fill="#000" />
      </svg>
    );
  }
  if (/hound|wisp|turret|spirit|mote|repeater|pack|orbit|decoy|echo/.test(id)) {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <circle cx="20" cy="14" r="5" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <circle cx="42" cy="10" r="3.5" fill="#000" />
        <circle cx="46" cy="18" r="3.5" fill="none" stroke="#000" strokeWidth="1.6" />
        <path d="M26 13 L37 10 M26 15 L41 18" stroke="#000" strokeWidth="1.2" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (/wave|surge|tide|gale|gust|cyclone|mist|pulse|chord|ring|flask|acid|foam|undertow/.test(id)) {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <path d="M8 14 Q18 4 28 14 T48 14 T58 14" fill="none" stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M12 20 Q22 12 32 20 T52 20" fill="none" stroke="#000" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (/twin|split|multi|burst|volley|fan|spread/.test(id)) {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <path d="M10 14 L52 6 M10 14 L54 14 M10 14 L52 22" fill="none" stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (/pierce|rail|lance|beam|arrow|snipe|needle|ray|flare|dash|blink|step/.test(id)) {
    return (
      <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
        <line x1="8" y1="14" x2="54" y2="14" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="46,9 56,14 46,19" fill="#000" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0 border border-black/25 bg-white">
      <line x1="12" y1="14" x2="52" y2="14" stroke="#000" strokeWidth="2" strokeLinecap="round" />
      <circle cx="32" cy="14" r="5" fill="none" stroke="#000" strokeWidth="1.6" />
    </svg>
  );
};

const FighterCosmeticPreview: React.FC<{
  characterId: CharacterId;
  cosmetic: CosmeticId;
  className?: string;
}> = ({
  characterId,
  cosmetic,
  className = 'w-24 h-28',
}) => (
  <svg viewBox="0 0 80 96" className={`${className} border-2 border-black bg-white shrink-0`}>
    <ellipse cx="40" cy="84" rx="18" ry="4" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.2" />
    <line x1="40" y1="36" x2="40" y2="62" stroke="#000" strokeWidth="3" strokeLinecap="round" />
    <line x1="40" y1="62" x2="31" y2="82" stroke="#000" strokeWidth="3" strokeLinecap="round" />
    <line x1="40" y1="62" x2="49" y2="82" stroke="#000" strokeWidth="3" strokeLinecap="round" />
    <line x1="40" y1="42" x2="25" y2="54" stroke="#000" strokeWidth="3" strokeLinecap="round" />
    <line x1="40" y1="42" x2="55" y2="52" stroke="#000" strokeWidth="3" strokeLinecap="round" />
    {characterId === 'guardian' && (
      <path d="M18 44 L31 44 L30 57 L24.5 62 L19 57 Z" fill="#fff" stroke="#000" strokeWidth="2" />
    )}
    {characterId === 'assassin' && (
      <path d="M31 28 L40 12 L49 28 L40 23 Z" fill="#000" />
    )}
    {characterId === 'elementalist' && (
      <>
        <line x1="25" y1="24" x2="55" y2="24" stroke="#000" strokeWidth="2.5" />
        <polygon points="31,24 43,8 49,24" fill="#000" />
      </>
    )}
    {characterId === 'arcanist' && (
      <>
        <line x1="60" y1="80" x2="60" y2="24" stroke="#000" strokeWidth="2.5" />
        <polygon points="60,16 65,24 60,30 55,24" fill="#000" />
      </>
    )}
    {characterId !== 'guardian' &&
      characterId !== 'assassin' &&
      characterId !== 'elementalist' &&
      characterId !== 'arcanist' && (
        <foreignObject x="16" y="6" width="48" height="48">
          <HeroPortrait id={characterId} className="w-12 h-12" />
        </foreignObject>
      )}
    {(characterId === 'guardian' ||
      characterId === 'assassin' ||
      characterId === 'elementalist' ||
      characterId === 'arcanist') && (
      <circle cx="40" cy="29" r="8" fill="#fff" stroke="#000" strokeWidth="2.8" />
    )}
    {cosmetic === 'shield_trim' && (
      <>
        <line x1="28" y1="40" x2="20" y2="33" stroke="#000" strokeWidth="2" />
        <line x1="52" y1="40" x2="60" y2="33" stroke="#000" strokeWidth="2" />
      </>
    )}
    {cosmetic === 'smoke_scarf' && (
      <path d="M34 34 Q22 38 12 31" fill="none" stroke="#000" strokeWidth="2.4" strokeDasharray="4 2" />
    )}
    {cosmetic === 'ember_dots' && (
      <>
        <circle cx="24" cy="42" r="2.2" fill="#000" />
        <circle cx="56" cy="40" r="2.2" fill="#000" />
        <circle cx="30" cy="54" r="2" fill="#000" />
        <circle cx="52" cy="55" r="2" fill="#000" />
      </>
    )}
    {cosmetic === 'sigil_halo' && (
      <circle cx="40" cy="29" r="14" fill="none" stroke="#000" strokeWidth="1.4" strokeDasharray="3 3" />
    )}
    {cosmetic === 'halo_crest' && (
      <>
        <ellipse cx="40" cy="14" rx="11" ry="3" fill="none" stroke="#000" strokeWidth="1.8" />
        <ellipse cx="40" cy="14" rx="15" ry="4.5" fill="none" stroke="#000" strokeWidth="1.2" />
      </>
    )}
    {cosmetic === 'crown_bastion' && (
      <path d="M30 22 L32 11 L36 17 L40 7 L44 17 L48 11 L50 22" fill="none" stroke="#000" strokeWidth="2" />
    )}
    {cosmetic === 'twin_trails' && (
      <>
        <path d="M35 22 Q24 14 29 7 M45 22 Q56 14 51 7" fill="none" stroke="#000" strokeWidth="2" />
        <path d="M44 37 Q58 43 68 35" fill="none" stroke="#000" strokeWidth="2" />
      </>
    )}
    {cosmetic === 'orbit_runes' && (
      <>
        <polygon points="18,46 21,50 18,54 15,50" fill="#000" />
        <polygon points="62,46 65,50 62,54 59,50" fill="#000" />
        <polygon points="40,10 43,14 40,18 37,14" fill="#000" />
      </>
    )}
    {cosmetic === 'grand_orrery' && (
      <>
        <ellipse cx="40" cy="14" rx="16" ry="4" fill="none" stroke="#000" strokeWidth="1.5" />
        <ellipse cx="40" cy="14" rx="11" ry="7" fill="none" stroke="#000" strokeWidth="1.2" strokeDasharray="3 2" />
      </>
    )}
    {(() => {
      const legacy = new Set([
        'none',
        'shield_trim',
        'smoke_scarf',
        'ember_dots',
        'sigil_halo',
        'halo_crest',
        'crown_bastion',
        'twin_trails',
        'orbit_runes',
        'grand_orrery',
      ]);
      if (legacy.has(cosmetic)) return null;
      const style = COSMETICS[cosmetic]?.renderStyle;
      switch (style) {
        case 'crown':
          return <path d="M30 20 L32 10 L36 16 L40 6 L44 16 L48 10 L50 20" fill="none" stroke="#000" strokeWidth="2" />;
        case 'horns':
          return <path d="M33 21 Q22 14 27 6 M47 21 Q58 14 53 6" fill="none" stroke="#000" strokeWidth="2.2" />;
        case 'plume':
          return <path d="M40 19 Q52 10 38 4 Q34 12 40 19" fill="none" stroke="#000" strokeWidth="2" />;
        case 'visor':
          return <line x1="30" y1="27" x2="50" y2="27" stroke="#000" strokeWidth="3" />;
        case 'mask':
          return <path d="M32 26 L48 26 L46 35 L40 39 L34 35 Z" fill="#fff" stroke="#000" strokeWidth="2" />;
        case 'cloak':
          return <path d="M31 40 Q18 58 22 76 M49 40 Q62 58 58 76" fill="none" stroke="#000" strokeWidth="2.2" />;
        case 'armor':
          return <path d="M31 42 L49 42 L47 56 L40 60 L33 56 Z" fill="none" stroke="#000" strokeWidth="2" />;
        case 'scarf':
          return <path d="M35 35 Q20 40 10 32" fill="none" stroke="#000" strokeWidth="2.6" strokeLinecap="round" />;
        case 'wings':
          return <path d="M33 44 Q14 28 16 54 M47 44 Q66 28 64 54" fill="none" stroke="#000" strokeWidth="2" />;
        case 'banner':
          return (
            <>
              <line x1="20" y1="60" x2="20" y2="12" stroke="#000" strokeWidth="2" />
              <polygon points="20,12 6,19 20,26" fill="none" stroke="#000" strokeWidth="1.8" />
            </>
          );
        case 'pauldron':
          return (
            <>
              <path d="M23 45 A7 7 0 0 1 37 45" fill="none" stroke="#000" strokeWidth="2.4" />
              <path d="M43 45 A7 7 0 0 1 57 45" fill="none" stroke="#000" strokeWidth="2.4" />
            </>
          );
        case 'gauntlet':
          return (
            <>
              <circle cx="25" cy="54" r="4.5" fill="none" stroke="#000" strokeWidth="2.2" />
              <circle cx="55" cy="52" r="4.5" fill="none" stroke="#000" strokeWidth="2.2" />
            </>
          );
        case 'orb':
          return (
            <>
              <circle cx="17" cy="40" r="3.6" fill="#000" />
              <circle cx="63" cy="44" r="3.6" fill="#000" />
            </>
          );
        case 'halo':
          return <ellipse cx="40" cy="14" rx="14" ry="3.5" fill="none" stroke="#000" strokeWidth="2" />;
        case 'sigil':
          return <circle cx="40" cy="29" r="15" fill="none" stroke="#000" strokeWidth="1.6" strokeDasharray="3 3" />;
        case 'orrery':
          return (
            <>
              <ellipse cx="40" cy="14" rx="16" ry="4" fill="none" stroke="#000" strokeWidth="1.5" />
              <ellipse cx="40" cy="14" rx="10" ry="7" fill="none" stroke="#000" strokeWidth="1.2" strokeDasharray="3 2" />
            </>
          );
        case 'feathers':
          return <path d="M30 42 Q14 34 12 48 M50 42 Q66 34 68 48" fill="none" stroke="#000" strokeWidth="2" />;
        case 'waves':
          return (
            <>
              <path d="M16 56 Q26 46 36 56" fill="none" stroke="#000" strokeWidth="1.8" />
              <path d="M44 50 Q54 40 64 50" fill="none" stroke="#000" strokeWidth="1.8" />
            </>
          );
        case 'gears':
          return (
            <>
              <circle cx="61" cy="36" r="5" fill="none" stroke="#000" strokeWidth="1.8" />
              <line x1="61" y1="28" x2="61" y2="44" stroke="#000" strokeWidth="1.4" />
              <line x1="53" y1="36" x2="69" y2="36" stroke="#000" strokeWidth="1.4" />
            </>
          );
        case 'flasks':
          return (
            <>
              <circle cx="20" cy="60" r="4" fill="none" stroke="#000" strokeWidth="1.8" />
              <line x1="20" y1="53" x2="20" y2="56" stroke="#000" strokeWidth="1.8" />
              <circle cx="60" cy="60" r="4" fill="none" stroke="#000" strokeWidth="1.8" />
              <line x1="60" y1="53" x2="60" y2="56" stroke="#000" strokeWidth="1.8" />
            </>
          );
        case 'spirit':
          return (
            <>
              <circle cx="61" cy="24" r="4.5" fill="#fff" stroke="#000" strokeWidth="1.8" />
              <path d="M61 28 Q57 35 63 39" fill="none" stroke="#000" strokeWidth="1.6" />
            </>
          );
        case 'stars':
          return (
            <>
              <polygon points="18,22 20,26 24,27 20,29 18,33 16,29 12,27 16,26" fill="#000" />
              <polygon points="62,20 64,24 68,25 64,27 62,31 60,27 56,25 60,24" fill="#000" />
            </>
          );
        default:
          return null;
      }
    })()}
  </svg>
);

export const CharacterLoadoutPanel: React.FC<CharacterLoadoutPanelProps> = ({
  characterId,
  progression,
  activeTab,
  onTabChange,
  onEquip,
  onUiSound,
  headerAction,
}) => {
  const charDef = CHARACTERS[characterId];
  const prog = progression.characters[characterId];
  const [previewExpanded, setPreviewExpanded] = useState(false);

  useEffect(() => {
    if (!previewExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPreviewExpanded(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [previewExpanded]);
  const xpNeeded = XP_TO_NEXT_LEVEL[prog.level] || 0;
  const xpPct =
    prog.level >= MAX_MASTERY_LEVEL
      ? 100
      : Math.min(100, (prog.xp / Math.max(1, xpNeeded)) * 100);
  const inkMult = prog.equipped.passive === 'efficient_casting' ? 0.85 : 1.0;

  const equippedPassive = getPassiveVariationDef(characterId, prog.equipped.passive);
  const equippedUlt = getUltimateVariationDef(characterId, prog.equipped.ultimate);
  const nextUnlock = getNextMasteryUnlock(characterId, prog.level);

  const charChallenges = CHALLENGES.filter((c) => c.characterId === characterId);
  const allCosmetics = getHeroCosmetics(characterId, prog.unlockedCosmetics);

  const tabs: Array<{ id: CharacterPanelTab; label: string }> = [
    { id: 'info', label: 'Info' },
    { id: 'loadout', label: 'Loadout' },
    { id: 'challenges', label: 'Challenges' },
    { id: 'cosmetics', label: 'Cosmetics' },
  ];

  return (
    <div className="h-full min-h-0 flex flex-col bg-white overflow-hidden">
      {/* Character Header */}
      <div className="shrink-0 border-b border-black/20 px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 border-2 border-black flex items-center justify-center shrink-0 bg-white">
              <HeroPortrait id={charDef.id} className="w-10 h-10 sm:w-12 sm:h-12" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl leading-none truncate">
                {charDef.name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-black/70">
                <span className="font-bold text-black">{charDef.subtitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  Lv.{prog.level}/{MAX_MASTERY_LEVEL}
                </span>
                <span aria-hidden="true">·</span>
                <span>Full Kit Ready</span>
              </div>
            </div>
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>

        {/* Stat line + Mastery bar */}
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num text-black/70">
            <span>
              HP 200 · Ink 100 · Speed {charDef.moveSpeed} · Shot {charDef.projectileSpeedMultiplier}× · Clash {charDef.clashPowerMultiplier}×
            </span>
            <span>
              {prog.level >= MAX_MASTERY_LEVEL
                ? `Max · ${prog.totalXp} XP`
                : `${prog.xp}/${xpNeeded} XP${nextUnlock ? ` · Next: Lv.${nextUnlock.level} ${nextUnlock.label}` : ''}`}
            </span>
          </div>
          <div className="w-full h-1.5 border border-black bg-white overflow-hidden">
            <div
              className="h-full bg-black transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${xpPct / 100})` }}
            />
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="shrink-0 grid grid-cols-4 border-b-2 border-black text-[11px] sm:text-xs font-bold">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              onUiSound?.('select');
              onTabChange(t.id);
            }}
            className={`py-2 px-2 cursor-pointer whitespace-nowrap transition-colors ${
              i > 0 ? 'border-l border-black/25' : ''
            } ${activeTab === t.id ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-4">
        {activeTab === 'info' && (
          <>
            {/* Passive */}
            <section className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 border-b border-black/15 pb-1">
                <span className="text-[11px] font-bold text-black/65">Passive Ability</span>
                <span className="text-[10px] font-mono-num text-black/60">Active</span>
              </div>
              <div className="pt-1">
                <div className="text-sm font-bold">{equippedPassive.name}</div>
                <p className="text-xs text-black/80 leading-relaxed mt-0.5">{equippedPassive.desc}</p>
                {equippedPassive.tradeoff && (
                  <p className="text-[11px] text-black/60 mt-0.5">{equippedPassive.tradeoff}</p>
                )}
              </div>
            </section>

            {/* Pattern Skills */}
            <section className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2 border-b border-black/15 pb-1">
                <span className="text-[11px] font-bold text-black/65">Drawing Pattern Skills</span>
                <span className="text-[10px] font-mono-num text-black/60">Draw shape to cast</span>
              </div>
              <div className="flex flex-col divide-y divide-black/10">
                {charDef.skills.map((sk) => {
                  const eqVar = getSkillVariationDef(
                    characterId,
                    sk.slot,
                    prog.equipped.skills[sk.slot]
                  );
                  const effInk = Math.round(eqVar.minInk * inkMult);
                  return (
                    <div key={sk.slot} className="py-2.5 flex items-start gap-3">
                      <div
                        className="w-10 h-10 shrink-0 border border-black flex items-center justify-center bg-white"
                        title={`Pattern: ${eqVar.patternLabel}`}
                      >
                        <svg viewBox="0 0 64 64" className="w-7 h-7" aria-hidden="true">
                          <path
                            d={eqVar.patternSvgPath}
                            fill="none"
                            stroke="#000"
                            strokeWidth="5.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                          <span className="text-sm font-bold">{eqVar.name}</span>
                          <span className="font-mono-num text-[10.5px] text-black/65">
                            {eqVar.patternLabel} · {effInk} ink · {eqVar.cooldown}s CD
                          </span>
                        </div>
                        <p className="text-xs text-black/80 leading-relaxed mt-0.5">{eqVar.desc}</p>
                        <p className="text-[11px] text-black/60 mt-0.5">
                          + {eqVar.strength} <span aria-hidden="true">·</span> − {eqVar.weakness}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Ultimate */}
            <section className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 border-b border-black/15 pb-1">
                <span className="text-[11px] font-bold text-black/65">Ultimate Ability</span>
                <span className="text-[10px] font-mono-num text-black/60">
                  {Math.round(equippedUlt.inkCost * inkMult)} ink · {equippedUlt.cooldown}s CD
                </span>
              </div>
              <div className="pt-1">
                <div className="text-sm font-bold">{equippedUlt.name}</div>
                <p className="text-xs text-black/80 leading-relaxed mt-0.5">{equippedUlt.desc}</p>
                <p className="text-[11px] text-black/60 mt-0.5">
                  + {equippedUlt.strength} <span aria-hidden="true">·</span> − {equippedUlt.weakness}
                </p>
              </div>
            </section>

            {/* Mastery milestones strip */}
            <section className="flex flex-col gap-1.5 border-t border-black/15 pt-3">
              <div className="text-[11px] font-bold text-black/65">Mastery Milestones</div>
              <div className="flex flex-wrap gap-1.5">
                {MASTERY_MILESTONE_LABELS.map((m) => {
                  const reached = prog.level >= m.level;
                  return (
                    <span
                      key={m.level}
                      className={`px-2 py-0.5 border border-black text-[10px] font-mono-num whitespace-nowrap ${
                        reached ? 'bg-black text-white' : 'bg-white text-black/55'
                      }`}
                    >
                      Lv.{m.level} {m.label}
                    </span>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {activeTab === 'loadout' && (
          <>

            {/* Passive Row */}
            <div>
              <div className="text-[11px] font-bold text-black/65 mb-1.5">Passive (Choose 1)</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {PASSIVE_VARIATIONS[characterId].map((pv) => {
                  const unlocked = prog.level >= pv.unlockLevel;
                  const equipped = prog.equipped.passive === pv.id;
                  return (
                    <button
                      key={pv.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onEquip(characterId, { passive: pv.id })}
                      className={`p-2.5 border-2 border-black text-left flex flex-col gap-0.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-colors ${
                        equipped ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs">{pv.name}</span>
                        {pv.planned ? (
                          <span className="text-[9.5px] font-mono-num opacity-75">Planned</span>
                        ) : !unlocked ? (
                          <span className="flex items-center gap-0.5 font-mono-num text-[9.5px]">
                            <Lock className="w-3 h-3" /> Lv.{pv.unlockLevel}
                          </span>
                        ) : equipped ? (
                          <span className="flex items-center gap-0.5 font-mono-num text-[9.5px]">
                            <Check className="w-3 h-3" /> Equipped
                          </span>
                        ) : (
                          <span className="font-mono-num text-[9.5px] opacity-70">Equip</span>
                        )}
                      </div>
                      <p className={`text-[10.5px] leading-snug ${equipped ? 'text-white/90' : 'text-black/80'}`}>
                        {pv.desc}
                      </p>
                      <p className={`text-[9.5px] italic ${equipped ? 'text-white/70' : 'text-black/55'}`}>
                        {pv.tradeoff}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Skills 1, 2, 3 */}
            {SLOTS.map((slot, idx) => {
              const baseSkill = charDef.skills[idx];
              const vars = SKILL_VARIATIONS[characterId][slot];
              return (
                <div key={slot}>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-black/65 mb-1.5">
                    <span>Skill {idx + 1} (Choose 1 · each uses its own drawing pattern)</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {vars.map((sv) => {
                      const unlocked = prog.level >= sv.unlockLevel;
                      const equipped = prog.equipped.skills[slot] === sv.id;
                      const effInk = Math.round(sv.minInk * inkMult);
                      return (
                        <button
                          key={sv.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onEquip(characterId, { slot, skillId: sv.id })}
                          className={`p-2.5 border-2 border-black text-left flex flex-col gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-colors ${
                            equipped ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <svg
                                viewBox="0 0 64 64"
                                className={`w-4 h-4 shrink-0 border p-0.5 ${
                                  equipped ? 'border-white/50 bg-black' : 'border-black/40 bg-white'
                                }`}
                                aria-hidden="true"
                              >
                                <path
                                  d={sv.patternSvgPath}
                                  fill="none"
                                  stroke={equipped ? '#fff' : '#000'}
                                  strokeWidth="6"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              <div className="min-w-0 truncate">
                                <span className="font-bold text-xs">{sv.name}</span>
                                <span
                                  className={`ml-1.5 font-mono-num text-[9.5px] ${
                                    equipped ? 'text-white/75' : 'text-black/60'
                                  }`}
                                >
                                  {sv.patternLabel} · {effInk} ink · {sv.cooldown}s
                                </span>
                              </div>
                            </div>
                            {!unlocked ? (
                              <span className="flex items-center gap-0.5 font-mono-num text-[9.5px] shrink-0">
                                <Lock className="w-3 h-3" /> Lv.{sv.unlockLevel}
                              </span>
                            ) : equipped ? (
                              <span className="flex items-center gap-0.5 font-mono-num text-[9.5px] shrink-0">
                                <Check className="w-3 h-3" /> On
                              </span>
                            ) : (
                              <span className="font-mono-num text-[9.5px] opacity-70 shrink-0">Equip</span>
                            )}
                          </div>
                          <div className="flex items-start gap-2">
                            <SkillEffectPreview id={sv.id} />
                            <div className="text-[10px] leading-snug min-w-0 flex-1">
                              <div className={equipped ? 'text-white/95' : 'text-black/85'}>{sv.desc}</div>
                              <div className={`mt-0.5 ${equipped ? 'text-white/80' : 'text-black/65'}`}>
                                + {sv.strength}
                              </div>
                              <div className={`italic ${equipped ? 'text-white/65' : 'text-black/55'}`}>
                                − {sv.weakness}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Ultimate Row */}
            <div>
              <div className="text-[11px] font-bold text-black/65 mb-1.5">Ultimate (Choose 1)</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {ULTIMATE_VARIATIONS[characterId].map((uv) => {
                  const unlocked = prog.level >= uv.unlockLevel;
                  const equipped = prog.equipped.ultimate === uv.id;
                  const effInk = Math.round(uv.inkCost * inkMult);
                  return (
                    <button
                      key={uv.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onEquip(characterId, { ultimate: uv.id })}
                      className={`p-2.5 border-2 border-black text-left flex flex-col gap-0.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-colors ${
                        equipped ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-xs">{uv.name}</span>
                          <span
                            className={`ml-1.5 font-mono-num text-[9.5px] ${
                              equipped ? 'text-white/75' : 'text-black/60'
                            }`}
                          >
                            {effInk} ink · {uv.cooldown}s
                          </span>
                        </div>
                        {uv.planned ? (
                          <span className="text-[9.5px] font-mono-num opacity-75">Planned</span>
                        ) : !unlocked ? (
                          <span className="flex items-center gap-0.5 font-mono-num text-[9.5px]">
                            <Lock className="w-3 h-3" /> Lv.{uv.unlockLevel}
                          </span>
                        ) : equipped ? (
                          <span className="flex items-center gap-0.5 font-mono-num text-[9.5px]">
                            <Check className="w-3 h-3" /> Equipped
                          </span>
                        ) : (
                          <span className="font-mono-num text-[9.5px] opacity-70">Equip</span>
                        )}
                      </div>
                      <p className={`text-[10.5px] leading-snug ${equipped ? 'text-white/90' : 'text-black/80'}`}>
                        {uv.desc}
                      </p>
                      <p className={`text-[9.5px] ${equipped ? 'text-white/80' : 'text-black/65'}`}>
                        + {uv.strength}
                      </p>
                      <p className={`text-[9.5px] italic ${equipped ? 'text-white/65' : 'text-black/55'}`}>
                        − {uv.weakness}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-[10px] text-black/60 border-t border-black/15 pt-2">
              Mastery unlocks alternative playstyles only. Base HP (200), Ink (100), and spell power remain balanced across all levels.
            </p>
          </>
        )}

        {activeTab === 'challenges' && (
          <div className="flex flex-col gap-2">
            {charChallenges.map((ch) => {
              const reqLevel = ch.unlockLevel ?? 1;
              const locked = prog.level < reqLevel;
              const done = prog.completedChallenges.includes(ch.id);
              const cur = done ? ch.target : Math.min(ch.target, prog.challengeProgress[ch.id] || 0);
              const pct = Math.min(100, (cur / ch.target) * 100);
              return (
                <div
                  key={ch.id}
                  className={`border-2 border-black p-2.5 flex flex-col gap-1.5 ${
                    done
                      ? 'bg-black text-white'
                      : locked
                      ? 'bg-white text-black opacity-60 border-dashed'
                      : 'bg-white text-black'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-xs flex items-center gap-1.5">
                      {locked && <Lock className="w-3 h-3 shrink-0" />}
                      <span>{ch.title}</span>
                      {done && <span className="font-mono-num text-[9.5px]">· Completed</span>}
                      {locked && <span className="font-mono-num text-[9.5px]">· Locked (Lv.{reqLevel})</span>}
                    </span>
                    <span className="font-mono-num text-[10px] shrink-0">
                      +{ch.xpReward} XP
                      {ch.cosmeticReward && COSMETICS[ch.cosmeticReward]
                        ? ` · ${COSMETICS[ch.cosmeticReward].name}`
                        : ''}
                    </span>
                  </div>
                  <p className={`text-[10.5px] ${done ? 'text-white/85' : 'text-black/75'}`}>{ch.desc}</p>
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex-1 h-2 border ${
                        done ? 'border-white bg-white/20' : 'border-black bg-white'
                      }`}
                    >
                      <div
                        className={`h-full ${done ? 'bg-white' : 'bg-black'}`}
                        style={{ width: `${locked ? 0 : pct}%` }}
                      />
                    </div>
                    <span className="font-mono-num text-[10px] shrink-0">
                      {locked ? `Lv.${reqLevel}` : `${cur}/${ch.target}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'cosmetics' && (
          <div className="flex flex-col sm:flex-row gap-3 items-start">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('click');
                  setPreviewExpanded(true);
                }}
                title="View fullscreen cosmetic preview"
                className="relative group cursor-pointer"
              >
                <FighterCosmeticPreview characterId={characterId} cosmetic={prog.equipped.cosmetic} />
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 w-5 h-5 bg-white border border-black flex items-center justify-center group-hover:bg-black group-hover:text-white transition-colors"
                >
                  <Maximize2 className="w-3 h-3 stroke-[2.5]" />
                </span>
              </button>
              <div className="text-[10px] font-mono-num font-bold text-center">
                {COSMETICS[prog.equipped.cosmetic].name}
              </div>
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('click');
                  setPreviewExpanded(true);
                }}
                className="ink-btn px-2 py-0.5 text-[9.5px] font-mono-num flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 className="w-2.5 h-2.5" />
                <span>Full Preview</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 flex-1 w-full">
              {allCosmetics.map((cos) => {
                const unlocked = prog.unlockedCosmetics.includes(cos.id);
                const equipped = prog.equipped.cosmetic === cos.id;
                return (
                  <button
                    key={cos.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onEquip(characterId, { cosmetic: cos.id })}
                    className={`p-2.5 border-2 border-black text-left flex flex-col gap-0.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                      equipped ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate">
                        {cos.name}
                        {cos.category && (
                          <span
                            className={`ml-1.5 font-mono-num text-[9px] uppercase font-normal ${
                              equipped ? 'text-white/65' : 'text-black/50'
                            }`}
                          >
                            {cos.category}
                          </span>
                        )}
                      </span>
                      {!unlocked ? (
                        <Lock className="w-3 h-3 shrink-0" />
                      ) : equipped ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : null}
                    </div>
                    <p className={`text-[10.5px] ${equipped ? 'text-white/85' : 'text-black/75'}`}>{cos.desc}</p>
                    <span
                      className={`font-mono-num text-[9.5px] ${
                        equipped ? 'text-white/70' : 'text-black/55'
                      }`}
                    >
                      {unlocked ? (equipped ? 'Equipped' : 'Click to equip') : `Unlock: ${cos.unlockSource}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {previewExpanded && (
        <div
          className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center p-4 gap-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${charDef.name} fullscreen cosmetic preview`}
        >
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              setPreviewExpanded(false);
            }}
            aria-label="Close fullscreen preview"
            className="ink-btn fixed top-3 right-3 px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{ boxShadow: '2px 2px 0px #000000' }}
          >
            <X className="w-4 h-4 stroke-[2.5]" />
            <span>Close</span>
          </button>
          <div className="text-center">
            <div className="font-display text-2xl sm:text-3xl leading-none">{charDef.name}</div>
            <div className="mt-1 text-xs font-mono-num text-black/70">
              {charDef.subtitle} · {COSMETICS[prog.equipped.cosmetic].name}
              {COSMETICS[prog.equipped.cosmetic].category
                ? ` (${COSMETICS[prog.equipped.cosmetic].category})`
                : ''}
            </div>
          </div>
          <FighterCosmeticPreview
            characterId={characterId}
            cosmetic={prog.equipped.cosmetic}
            className="w-[min(62vw,280px)] h-[min(56dvh,336px)]"
          />
          <p className="max-w-md text-center text-xs text-black/75 leading-relaxed">
            {COSMETICS[prog.equipped.cosmetic].desc}
          </p>
        </div>
      )}
    </div>
  );
};
