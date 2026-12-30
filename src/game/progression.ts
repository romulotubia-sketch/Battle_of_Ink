import { CHARACTERS, CHARACTER_IDS, PATTERN_META } from './characters';
import {
  ALL_HERO_CHALLENGES,
  ChallengeMetric,
  CosmeticRenderStyle,
  CosmeticSlotCategory,
  EXTRA_ALT_SKILLS,
  EXTRA_ALT_ULTIMATES,
  EXTRA_COSMETICS_BY_ID,
  EXTRA_MASTER_COSMETIC_BY_CHAR,
  EXTRA_PASSIVES,
  HERO_COSMETICS_LIST,
} from './heroCatalog';
import {
  CharacterId,
  SkillDef,
  SkillId,
  SkillSlotId,
  SpecialPatternId,
  UltimateId,
} from './types';

export type { ChallengeMetric, CosmeticRenderStyle, CosmeticSlotCategory };

export type CosmeticId = string;

export type PassiveVariationId = string;

export type SkillVariationId = SkillId;

export type UltimateVariationId = UltimateId;

export interface PassiveVariationDef {
  id: PassiveVariationId;
  name: string;
  unlockLevel: number;
  desc: string;
  tradeoff: string;
  planned?: boolean;
}

export interface SkillVariationDef {
  id: SkillVariationId;
  slot: SkillSlotId;
  name: string;
  shortName: string;
  unlockLevel: number;
  minInk: number;
  cooldown: number;
  desc: string;
  strength: string;
  weakness: string;
  pattern: SpecialPatternId;
  patternLabel: string;
  patternHint: string;
  patternSvgPath: string;
  planned?: boolean;
}

export interface UltimateVariationDef {
  id: UltimateVariationId;
  name: string;
  unlockLevel: number;
  inkCost: number;
  cooldown: number;
  desc: string;
  strength: string;
  weakness: string;
  planned?: boolean;
}

export interface CosmeticDef {
  id: CosmeticId;
  characterId?: CharacterId;
  category?: CosmeticSlotCategory;
  name: string;
  desc: string;
  unlockSource: string;
  unlockLevel?: number;
  renderStyle?: CosmeticRenderStyle;
}

export interface ChallengeDef {
  id: string;
  characterId: CharacterId;
  metric: ChallengeMetric;
  title: string;
  desc: string;
  target: number;
  xpReward: number;
  cosmeticReward?: CosmeticId;
  unlockLevel?: number;
}

export interface CharacterLoadout {
  passive: PassiveVariationId;
  skills: Record<SkillSlotId, SkillVariationId>;
  ultimate: UltimateVariationId;
  cosmetic: CosmeticId;
}

export interface CharacterProgress {
  level: number;
  xp: number;
  totalXp: number;
  equipped: CharacterLoadout;
  unlockedCosmetics: CosmeticId[];
  challengeProgress: Record<string, number>;
  completedChallenges: string[];
}

export interface SaveDataV1 {
  version: 1;
  characters: Record<CharacterId, CharacterProgress>;
}

export interface MatchRewardSummary {
  characterId: CharacterId;
  xpGained: number;
  breakdown: Array<{ label: string; xp: number }>;
  leveledUp: boolean;
  oldLevel: number;
  newLevel: number;
  unlockedRewards: string[];
  completedChallenges: string[];
}

export interface MatchProgressMetrics {
  duration: number;
  won: boolean;
  damageDealt: number;
  damageTaken: number;
  clashesWon: number;
  abilitiesUsed: number;
  blocks: number;
  evades: number;
  elementalHits: number;
  decoysUsed: number;
  anchorHits: number;
  gravityBends: number;
  chainHits: number;
  ultimatesUsed?: number;
  constructHits?: number;
  trapHits?: number;
  spiritBlocks?: number;
  spiritLinks?: number;
  windDisrupts?: number;
  soundDisrupts?: number;
  markHits?: number;
  stasisCatches?: number;
  alchemyReactions?: number;
  waveHits?: number;
  counterBlocks?: number;
  bouncesHit?: number;
  highInkHits?: number;
  aerialHits?: number;
  longRangeHits?: number;
}

export const MAX_MASTERY_LEVEL = 10;

/** XP required to advance FROM level L to L+1 */
export const XP_TO_NEXT_LEVEL: Record<number, number> = {
  1: 100,
  2: 140,
  3: 190,
  4: 250,
  5: 320,
  6: 400,
  7: 490,
  8: 590,
  9: 700,
  10: 0,
};

export const MASTERY_MILESTONE_LABELS: Array<{ level: number; label: string }> = [
  { level: 2, label: 'Alt Skill 1' },
  { level: 3, label: 'Alt Skill 2' },
  { level: 4, label: 'Alt Passive' },
  { level: 5, label: 'Alt Ultimate' },
  { level: 6, label: 'Ink Crest' },
  { level: 7, label: 'Alt Skill 3' },
  { level: 8, label: 'Hand Cosmetic' },
  { level: 10, label: 'Master Cosmetic' },
];

export const COSMETICS: Record<CosmeticId, CosmeticDef> = {
  none: {
    id: 'none',
    name: 'Classic Ink',
    desc: 'Standard monochrome silhouette.',
    unlockSource: 'Default',
  },
  halo_crest: {
    id: 'halo_crest',
    name: 'Ink Crest',
    desc: 'Bold geometric halo marking Mastery Lv.6.',
    unlockSource: 'Mastery Lv.6',
    unlockLevel: 6,
    renderStyle: 'halo',
  },
  tournament_laurel: {
    id: 'tournament_laurel',
    name: 'Ink Laurel',
    category: 'head',
    desc: 'Tournament-exclusive woven monochrome laurel wreath.',
    unlockSource: 'Tournament Semifinal Win',
    renderStyle: 'halo',
  },
  tournament_crown: {
    id: 'tournament_crown',
    name: "Champion's Crown",
    category: 'head',
    desc: 'Tournament-exclusive bold 3-peak champion crown.',
    unlockSource: 'Tournament Champion',
    renderStyle: 'crown',
  },
  tournament_banner: {
    id: 'tournament_banner',
    name: "Victor's Ribbon",
    category: 'back',
    desc: 'Tournament-exclusive flowing champion ribbon.',
    unlockSource: 'Win 2 Tournaments',
    renderStyle: 'banner',
  },
  boss_titan_plate: {
    id: 'boss_titan_plate',
    name: 'Titan Pauldrons',
    category: 'body',
    desc: 'Carved stone crest earned by defeating The Hollow Titan on Hard.',
    unlockSource: 'Hollow Titan (Hard)',
    renderStyle: 'armor',
  },
  boss_crown_hollow: {
    id: 'boss_crown_hollow',
    name: 'Hollow Diadem',
    category: 'head',
    desc: 'Rare cracked monolith crown from The Hollow Titan on Nightmare.',
    unlockSource: 'Hollow Titan (Nightmare)',
    renderStyle: 'crown',
  },
  boss_wraith_veil: {
    id: 'boss_wraith_veil',
    name: 'Wraith Shroud',
    category: 'back',
    desc: 'Fragmented ink cape earned by defeating The Ink Wraith on Hard.',
    unlockSource: 'Ink Wraith (Hard)',
    renderStyle: 'cloak',
  },
  boss_wings_wraith: {
    id: 'boss_wings_wraith',
    name: 'Phantom Pinions',
    category: 'back',
    desc: 'Rare spectral ink wings from The Ink Wraith on Nightmare.',
    unlockSource: 'Ink Wraith (Nightmare)',
    renderStyle: 'wings',
  },
  boss_devourer_gear: {
    id: 'boss_devourer_gear',
    name: 'Foundry Cog',
    category: 'back',
    desc: 'Heavy riveted emblem earned by defeating The Iron Devourer on Hard.',
    unlockSource: 'Iron Devourer (Hard)',
    renderStyle: 'gears',
  },
  boss_halo_iron: {
    id: 'boss_halo_iron',
    name: 'Overload Halo',
    category: 'head',
    desc: 'Rare spiked industrial halo from The Iron Devourer on Nightmare.',
    unlockSource: 'Iron Devourer (Nightmare)',
    renderStyle: 'halo',
  },
  ...EXTRA_COSMETICS_BY_ID,
};

export { HERO_COSMETICS_LIST };

export const MASTER_COSMETIC_BY_CHAR: Partial<Record<CharacterId, CosmeticId>> = {
  ...EXTRA_MASTER_COSMETIC_BY_CHAR,
};

export function getHeroCosmetics(cid: CharacterId, unlockedIds: CosmeticId[] = []): CosmeticDef[] {
  const heroList = HERO_COSMETICS_LIST[cid] || [];
  const out: CosmeticDef[] = [COSMETICS.none, COSMETICS.halo_crest, ...heroList];
  const seen = new Set(out.map((c) => c.id));
  const sharedExclusiveIds = [
    'tournament_laurel',
    'tournament_crown',
    'tournament_banner',
    'boss_titan_plate',
    'boss_crown_hollow',
    'boss_wraith_veil',
    'boss_wings_wraith',
    'boss_devourer_gear',
    'boss_halo_iron',
  ];
  for (const eId of sharedExclusiveIds) {
    if (unlockedIds.includes(eId) && COSMETICS[eId] && !seen.has(eId)) {
      out.push(COSMETICS[eId]);
      seen.add(eId);
    }
  }
  for (const id of unlockedIds) {
    if (!seen.has(id) && COSMETICS[id]) {
      out.push(COSMETICS[id]);
      seen.add(id);
    }
  }
  return out;
}

function withPatternMeta(
  base: Omit<SkillVariationDef, 'pattern' | 'patternLabel' | 'patternHint' | 'patternSvgPath'>,
  pattern: SpecialPatternId
): SkillVariationDef {
  const meta = PATTERN_META[pattern];
  return {
    ...base,
    pattern,
    patternLabel: meta.label,
    patternHint: meta.hint,
    patternSvgPath: meta.svg,
  };
}

export const PASSIVE_VARIATIONS: Record<CharacterId, PassiveVariationDef[]> = {
  guardian: [
    {
      id: 'unbreakable',
      name: 'Unbreakable',
      unlockLevel: 1,
      desc: 'Reduces incoming ordinary projectile damage by 18%.',
      tradeoff: 'Does not reduce special ability damage.',
    },
    {
      id: 'stalwart_guard',
      name: 'Stalwart Guard',
      unlockLevel: 4,
      desc: 'Reduces incoming special ability damage by 14%.',
      tradeoff: 'Ordinary projectiles deal full damage.',
    },
  ],
  assassin: [
    {
      id: 'quick_reflexes',
      name: 'Quick Reflexes',
      unlockLevel: 1,
      desc: 'Reduces Dash cooldown (2.1s vs 2.8s).',
      tradeoff: 'Standard 1.0s ink regen delay.',
    },
    {
      id: 'momentum_flow',
      name: 'Momentum Flow',
      unlockLevel: 4,
      desc: 'Faster ink regen delay (0.78s vs 1.0s).',
      tradeoff: 'Standard 2.6s Dash cooldown.',
    },
  ],
  elementalist: [
    {
      id: 'elemental_mastery',
      name: 'Elemental Mastery',
      unlockLevel: 1,
      desc: '+15% blast radius, slow duration, and chain range.',
      tradeoff: 'Standard skill cooldowns.',
    },
    {
      id: 'quick_channel',
      name: 'Quick Channel',
      unlockLevel: 4,
      desc: '12% faster normal skill cooldown recovery.',
      tradeoff: 'Standard base radius and slow durations.',
    },
  ],
  arcanist: [
    {
      id: 'efficient_casting',
      name: 'Efficient Casting',
      unlockLevel: 1,
      desc: '15% lower ink cost on special abilities.',
      tradeoff: 'Standard projectile speed.',
    },
    {
      id: 'spell_weaver',
      name: 'Spell Weaver',
      unlockLevel: 4,
      desc: '+12% projectile travel speed on all spells.',
      tradeoff: 'Full ink cost on special abilities.',
    },
  ],
  ...EXTRA_PASSIVES,
};

function buildExtraHeroSkills(
  cid: Exclude<CharacterId, 'guardian' | 'assassin' | 'elementalist' | 'arcanist'>
): Record<SkillSlotId, SkillVariationDef[]> {
  const def = CHARACTERS[cid];
  const alts = EXTRA_ALT_SKILLS[cid];
  const mapSlot = (idx: 0 | 1 | 2): SkillVariationDef[] => {
    const sk = def.skills[idx];
    const alt = alts[idx];
    return [
      withPatternMeta(
        {
          id: sk.id,
          slot: sk.slot,
          name: sk.name,
          shortName: sk.shortName,
          unlockLevel: 1,
          minInk: sk.minInk,
          cooldown: sk.cooldown,
          desc: sk.desc,
          strength: `Signature ${sk.shortName} playstyle.`,
          weakness: sk.tradeoff,
        },
        sk.pattern
      ),
      withPatternMeta(
        {
          id: alt.id,
          slot: alt.slot,
          name: alt.name,
          shortName: alt.shortName,
          unlockLevel: alt.unlockLevel,
          minInk: alt.minInk,
          cooldown: alt.cooldown,
          desc: alt.desc,
          strength: alt.strength,
          weakness: alt.weakness,
        },
        alt.pattern
      ),
    ];
  };
  return { skill1: mapSlot(0), skill2: mapSlot(1), skill3: mapSlot(2) };
}

export const SKILL_VARIATIONS: Record<CharacterId, Record<SkillSlotId, SkillVariationDef[]>> = {
  guardian: {
    skill1: [
      withPatternMeta(
        {
          id: 'aegis_wall',
          slot: 'skill1',
          name: 'Aegis Wall',
          shortName: 'Wall',
          unlockLevel: 1,
          minInk: 18,
          cooldown: 8.0,
          desc: 'Temporary shield wall (4.5s, 75 HP) blocking all projectiles.',
          strength: 'Longer duration and higher wall durability.',
          weakness: 'Blocks your own outgoing attacks.',
        },
        'box'
      ),
      withPatternMeta(
        {
          id: 'reflective_wall',
          slot: 'skill1',
          name: 'Reflective Wall',
          shortName: 'Reflect',
          unlockLevel: 2,
          minInk: 20,
          cooldown: 8.5,
          desc: 'Shorter barrier (2.9s, 50 HP) that reflects weaker shots (<=26 PWR).',
          strength: 'Bounces weak incoming spells straight back.',
          weakness: 'Shorter duration; heavy shots shatter it faster.',
        },
        'box'
      ),
    ],
    skill2: [
      withPatternMeta(
        {
          id: 'fortress_shot',
          slot: 'skill2',
          name: 'Fortress Shot',
          shortName: 'Fortress',
          unlockLevel: 1,
          minInk: 20,
          cooldown: 6.0,
          desc: 'Heavy high-clash projectile (1.85× clash power).',
          strength: 'Dominates head-on clashes and breaks crates.',
          weakness: 'Slow travel speed, easier to dodge.',
        },
        'diamond'
      ),
      withPatternMeta(
        {
          id: 'bastion_spike',
          slot: 'skill2',
          name: 'Bastion Spike',
          shortName: 'Spike',
          unlockLevel: 3,
          minInk: 20,
          cooldown: 6.2,
          desc: 'Faster armored lance that pierces 1 weaker spell.',
          strength: 'Reaches targets quicker and ignores weak intercepts.',
          weakness: 'Lower clash power (1.2×) and smaller hitbox.',
        },
        'diamond'
      ),
    ],
    skill3: [
      withPatternMeta(
        {
          id: 'ground_anchor',
          slot: 'skill3',
          name: 'Ground Anchor',
          shortName: 'Anchor',
          unlockLevel: 1,
          minInk: 16,
          cooldown: 9.0,
          desc: 'Reduces all incoming damage by 45% for 3.8s.',
          strength: 'Strongest damage mitigation.',
          weakness: '55% slower movement and disables dash.',
        },
        'vshape'
      ),
      withPatternMeta(
        {
          id: 'iron_brace',
          slot: 'skill3',
          name: 'Iron Brace',
          shortName: 'Brace',
          unlockLevel: 7,
          minInk: 16,
          cooldown: 8.0,
          desc: 'Mobile guard (2.4s, 32% dmg reduction) keeping dash enabled.',
          strength: 'Stay agile and dash while braced.',
          weakness: 'Shorter window and weaker mitigation.',
        },
        'vshape'
      ),
    ],
  },
  assassin: {
    skill1: [
      withPatternMeta(
        {
          id: 'shadow_dash',
          slot: 'skill1',
          name: 'Shadow Dash',
          shortName: 'Sh. Dash',
          unlockLevel: 1,
          minInk: 14,
          cooldown: 5.5,
          desc: 'Long rapid dash leaving dark afterimages.',
          strength: 'Covers maximum escape distance.',
          weakness: 'Prevents attacking during the dash.',
        },
        'zslash'
      ),
      withPatternMeta(
        {
          id: 'blink_step',
          slot: 'skill1',
          name: 'Blink Step',
          shortName: 'Blink',
          unlockLevel: 3,
          minInk: 14,
          cooldown: 4.2,
          desc: 'Quick compact hop-dash with faster cooldown.',
          strength: 'Available much more often for dodging.',
          weakness: 'Shorter burst distance; brief attack lock.',
        },
        'zslash'
      ),
    ],
    skill2: [
      withPatternMeta(
        {
          id: 'phantom_strike',
          slot: 'skill2',
          name: 'Phantom Strike',
          shortName: 'Phantom',
          unlockLevel: 1,
          minInk: 14,
          cooldown: 4.5,
          desc: 'Single ultra-fast razor projectile (1.85× speed).',
          strength: 'Highest single-shot speed and pressure.',
          weakness: 'Lower individual damage and clash power.',
        },
        'caret'
      ),
      withPatternMeta(
        {
          id: 'twin_phantom',
          slot: 'skill2',
          name: 'Twin Phantom',
          shortName: 'Twin',
          unlockLevel: 2,
          minInk: 16,
          cooldown: 5.0,
          desc: 'Fires two angled fast blades (0.58× power each).',
          strength: 'Harder to sidestep; breaks decoys and crates.',
          weakness: 'Slightly slower and weaker per projectile.',
        },
        'caret'
      ),
    ],
    skill3: [
      withPatternMeta(
        {
          id: 'afterimage',
          slot: 'skill3',
          name: 'Afterimage',
          shortName: 'Decoy',
          unlockLevel: 1,
          minInk: 18,
          cooldown: 10.0,
          desc: 'Spawns 1 decoy (5.0s) that distracts enemy targeting.',
          strength: 'Lasts longer to waste opponent ink.',
          weakness: 'Deals zero damage; breaks in 1 hit.',
        },
        'circle'
      ),
      withPatternMeta(
        {
          id: 'mirror_mirage',
          slot: 'skill3',
          name: 'Mirror Mirage',
          shortName: 'Mirage',
          unlockLevel: 7,
          minInk: 20,
          cooldown: 10.5,
          desc: 'Summons 2 brief flank decoys (3.2s each).',
          strength: 'Creates wider confusion on both flanks.',
          weakness: 'Shorter duration and slightly higher cost.',
        },
        'circle'
      ),
    ],
  },
  elementalist: {
    skill1: [
      withPatternMeta(
        {
          id: 'flame_burst',
          slot: 'skill1',
          name: 'Flame Burst',
          shortName: 'Flame',
          unlockLevel: 1,
          minInk: 20,
          cooldown: 6.5,
          desc: 'Single explosive orb creating a large blast on impact.',
          strength: 'Wide splash damage on hit or cover impact.',
          weakness: 'Can be intercepted before reaching target.',
        },
        'circle'
      ),
      withPatternMeta(
        {
          id: 'ember_volley',
          slot: 'skill1',
          name: 'Ember Volley',
          shortName: 'Embers',
          unlockLevel: 3,
          minInk: 22,
          cooldown: 7.0,
          desc: 'Launches 2 smaller explosive embers side by side.',
          strength: 'Harder to intercept both with one clash.',
          weakness: 'Smaller blast radius and power per ember.',
        },
        'circle'
      ),
    ],
    skill2: [
      withPatternMeta(
        {
          id: 'frost_bind',
          slot: 'skill2',
          name: 'Frost Bind',
          shortName: 'Frost',
          unlockLevel: 1,
          minInk: 16,
          cooldown: 7.5,
          desc: 'Crystal bolt that slows opponent on hit (2.8s).',
          strength: 'Fast targeted single-enemy control.',
          weakness: 'Low direct damage; single target only.',
        },
        'triangle'
      ),
      withPatternMeta(
        {
          id: 'frost_field',
          slot: 'skill2',
          name: 'Frost Field',
          shortName: 'Field',
          unlockLevel: 2,
          minInk: 20,
          cooldown: 8.5,
          desc: 'Creates a chilled ground area (4.2s) slowing enemies inside.',
          strength: 'Zone control that cannot be clashed mid-flight.',
          weakness: 'Enemies can dash out; minimal tick damage.',
        },
        'triangle'
      ),
    ],
    skill3: [
      withPatternMeta(
        {
          id: 'thunder_arc',
          slot: 'skill3',
          name: 'Thunder Arc',
          shortName: 'Thunder',
          unlockLevel: 1,
          minInk: 18,
          cooldown: 6.0,
          desc: 'Fast bolt chaining lightning to nearby targets/crates.',
          strength: 'Long-range instant threat and multi-target chain.',
          weakness: 'Damage drops off at long range.',
        },
        'zslash'
      ),
      withPatternMeta(
        {
          id: 'static_pulse',
          slot: 'skill3',
          name: 'Static Pulse',
          shortName: 'Pulse',
          unlockLevel: 7,
          minInk: 18,
          cooldown: 6.5,
          desc: 'Close-range electric ring (6.5u) hitting nearby foes & crates.',
          strength: 'Punishes close flanking; cannot be intercepted.',
          weakness: 'Limited range around caster.',
        },
        'zslash'
      ),
    ],
  },
  arcanist: {
    skill1: [
      withPatternMeta(
        {
          id: 'piercing_sigil',
          slot: 'skill1',
          name: 'Piercing Sigil',
          shortName: 'Pierce',
          unlockLevel: 1,
          minInk: 18,
          cooldown: 6.0,
          desc: 'Passes through up to 2 weaker opposing projectiles.',
          strength: 'Cuts straight through small spam attacks.',
          weakness: 'Reduced direct character damage (72%).',
        },
        'circle'
      ),
      withPatternMeta(
        {
          id: 'seeking_sigils',
          slot: 'skill1',
          name: 'Seeking Sigils',
          shortName: 'Seek',
          unlockLevel: 2,
          minInk: 20,
          cooldown: 6.5,
          desc: 'Launches 2 slow sigils that gradually curve toward target.',
          strength: 'Pressures strafing and evasive opponents.',
          weakness: 'Travels slowly; easy to block or clash.',
        },
        'circle'
      ),
    ],
    skill2: [
      withPatternMeta(
        {
          id: 'split_shot',
          slot: 'skill2',
          name: 'Split Shot',
          shortName: 'Split',
          unlockLevel: 1,
          minInk: 20,
          cooldown: 6.5,
          desc: 'Splits mid-flight into 3 wide fanned projectiles.',
          strength: 'Covers wide lateral escape lanes.',
          weakness: 'Each bolt has reduced power (46%).',
        },
        'triangle'
      ),
      withPatternMeta(
        {
          id: 'focus_prism',
          slot: 'skill2',
          name: 'Focus Prism',
          shortName: 'Prism',
          unlockLevel: 3,
          minInk: 20,
          cooldown: 6.8,
          desc: 'Splits into a tight fast 3-bolt lance (±6° spread).',
          strength: 'Higher speed and tighter focused pressure.',
          weakness: 'Narrow coverage; easier to dodge sideways.',
        },
        'triangle'
      ),
    ],
    skill3: [
      withPatternMeta(
        {
          id: 'gravity_well',
          slot: 'skill3',
          name: 'Gravity Well',
          shortName: 'Gravity',
          unlockLevel: 1,
          minInk: 22,
          cooldown: 9.5,
          desc: 'Vortex (3.8s) pulling nearby projectiles inward.',
          strength: 'Disrupts enemy aim and bends incoming arcs.',
          weakness: 'Deals zero direct damage.',
        },
        'spiral'
      ),
      withPatternMeta(
        {
          id: 'repulse_field',
          slot: 'skill3',
          name: 'Repulse Field',
          shortName: 'Repulse',
          unlockLevel: 7,
          minInk: 22,
          cooldown: 9.5,
          desc: 'Deflection field (3.2s) pushing enemy projectiles outward.',
          strength: 'Safely parts incoming shots away from you.',
          weakness: 'Zero damage; does not pull shots together.',
        },
        'spiral'
      ),
    ],
  },
  sharpshooter: buildExtraHeroSkills('sharpshooter'),
  illusionist: buildExtraHeroSkills('illusionist'),
  chronomancer: buildExtraHeroSkills('chronomancer'),
  summoner: buildExtraHeroSkills('summoner'),
  windcaller: buildExtraHeroSkills('windcaller'),
  vanguard: buildExtraHeroSkills('vanguard'),
  resonator: buildExtraHeroSkills('resonator'),
  tactician: buildExtraHeroSkills('tactician'),
  dreamweaver: buildExtraHeroSkills('dreamweaver'),
  radiant: buildExtraHeroSkills('radiant'),
  astralist: buildExtraHeroSkills('astralist'),
  trickster: buildExtraHeroSkills('trickster'),
  spiritcaller: buildExtraHeroSkills('spiritcaller'),
  tideweaver: buildExtraHeroSkills('tideweaver'),
  artificer: buildExtraHeroSkills('artificer'),
  alchemist: buildExtraHeroSkills('alchemist'),
};

export const ULTIMATE_VARIATIONS: Record<CharacterId, UltimateVariationDef[]> = {
  guardian: [
    {
      id: 'iron_citadel',
      name: 'Iron Citadel',
      unlockLevel: 1,
      inkCost: 24,
      cooldown: 14.0,
      desc: 'Large circular fortress (140 HP, 5.5s) absorbing enemy shots.',
      strength: 'Massive defensive durability.',
      weakness: 'Locks you in place while active.',
    },
    {
      id: 'aegis_dome',
      name: 'Aegis Dome',
      unlockLevel: 5,
      inkCost: 24,
      cooldown: 13.0,
      desc: 'Compact mobile shield aura (95 HP, 4.2s) allowing 65% move speed.',
      strength: 'Retain mobility while shielded.',
      weakness: 'Smaller radius, lower HP and duration.',
    },
  ],
  assassin: [
    {
      id: 'shadow_assault',
      name: 'Shadow Assault',
      unlockLevel: 1,
      inkCost: 34,
      cooldown: 13.0,
      desc: 'Fires 4 rapid phantom strikes from wide flanking angles.',
      strength: 'High total pressure from multiple sides.',
      weakness: 'High ink cost (34 ink).',
    },
    {
      id: 'eclipse_flurry',
      name: 'Eclipse Flurry',
      unlockLevel: 5,
      inkCost: 24,
      cooldown: 11.5,
      desc: 'Fires 3 tighter converging blades at reduced ink cost.',
      strength: 'Cheaper ink cost and shorter cooldown.',
      weakness: 'One fewer strike and narrower angles.',
    },
  ],
  elementalist: [
    {
      id: 'elemental_storm',
      name: 'Elemental Storm',
      unlockLevel: 1,
      inkCost: 36,
      cooldown: 16.0,
      desc: 'Large prolonged AoE storm combining flame, frost, and thunder.',
      strength: 'Huge area denial and sustained pulses.',
      weakness: 'High ink cost, long CD, clear telegraph.',
    },
    {
      id: 'tempest_ring',
      name: 'Tempest Ring',
      unlockLevel: 5,
      inkCost: 28,
      cooldown: 13.5,
      desc: 'Compact rapid-detonating storm ring (0.25s telegraph).',
      strength: 'Much harder to dash out before impact.',
      weakness: 'Smaller radius and fewer strike pulses.',
    },
  ],
  arcanist: [
    {
      id: 'arcane_cataclysm',
      name: 'Arcane Cataclysm',
      unlockLevel: 1,
      inkCost: 40,
      cooldown: 15.0,
      desc: 'Massive slow glyph orb (72 PWR, 1.75× clash power).',
      strength: 'Overwhelming clash and burst damage.',
      weakness: 'Slow speed and heavy ink cost.',
    },
    {
      id: 'void_singularity',
      name: 'Void Singularity',
      unlockLevel: 5,
      inkCost: 28,
      cooldown: 14.0,
      desc: 'Huge vortex (8.6u, 4.8s) pulling & chipping enemy projectiles.',
      strength: 'Total spell-space denial across the lane.',
      weakness: 'Zero direct impact burst damage.',
    },
  ],
  ...Object.fromEntries(
    (Object.keys(EXTRA_ALT_ULTIMATES) as Array<keyof typeof EXTRA_ALT_ULTIMATES>).map((cid) => {
      const ult = CHARACTERS[cid].ultimate;
      const alt = EXTRA_ALT_ULTIMATES[cid];
      return [
        cid,
        [
          {
            id: ult.id,
            name: ult.name,
            unlockLevel: 1,
            inkCost: ult.inkCost,
            cooldown: ult.cooldown,
            desc: ult.desc,
            strength: `Signature ${ult.name} ultimate.`,
            weakness: ult.tradeoff,
          },
          {
            id: alt.id,
            name: alt.name,
            unlockLevel: alt.unlockLevel,
            inkCost: alt.inkCost,
            cooldown: alt.cooldown,
            desc: alt.desc,
            strength: alt.strength,
            weakness: alt.weakness,
          },
        ],
      ];
    })
  ),
} as Record<CharacterId, UltimateVariationDef[]>;

export const CHALLENGES: ChallengeDef[] = ALL_HERO_CHALLENGES;

/**
 * Returns the 3 active SkillDef entries reflecting a fighter's currently equipped
 * skill variations (including any alternate drawing pattern assigned to them).
 */
export function getEquippedSkillDefs(
  cid: CharacterId,
  equippedSkills: Record<SkillSlotId, SkillVariationId>
): SkillDef[] {
  const slots: SkillSlotId[] = ['skill1', 'skill2', 'skill3'];
  return slots.map((slot, idx) => {
    const base = CHARACTERS[cid].skills[idx];
    const v = getSkillVariationDef(cid, slot, equippedSkills[slot]);
    return {
      id: v.id,
      slot,
      name: v.name,
      shortName: v.shortName,
      pattern: v.pattern,
      patternLabel: v.patternLabel,
      patternHint: v.patternHint,
      patternSvgPath: v.patternSvgPath,
      minInk: v.minInk,
      cooldown: v.cooldown,
      desc: v.desc,
      tradeoff: v.weakness || base.tradeoff,
    };
  });
}

export function getDefaultLoadout(cid: CharacterId): CharacterLoadout {
  return {
    passive: PASSIVE_VARIATIONS[cid][0].id,
    skills: {
      skill1: SKILL_VARIATIONS[cid].skill1[0].id,
      skill2: SKILL_VARIATIONS[cid].skill2[0].id,
      skill3: SKILL_VARIATIONS[cid].skill3[0].id,
    },
    ultimate: ULTIMATE_VARIATIONS[cid][0].id,
    cosmetic: 'none',
  };
}

export function getDefaultCharacterProgress(cid: CharacterId): CharacterProgress {
  return {
    level: 1,
    xp: 0,
    totalXp: 0,
    equipped: getDefaultLoadout(cid),
    unlockedCosmetics: ['none'],
    challengeProgress: {},
    completedChallenges: [],
  };
}

export function createDefaultSaveData(): SaveDataV1 {
  const characters = {} as Record<CharacterId, CharacterProgress>;
  for (const cid of CHARACTER_IDS) {
    characters[cid] = getDefaultCharacterProgress(cid);
  }
  return {
    version: 1,
    characters,
  };
}

const STORAGE_KEY = 'inkbound_progression_v1';
let memoryFallback: SaveDataV1 | null = null;

function grantLevelCosmetics(prog: CharacterProgress, cid: CharacterId, unlockedRewards?: string[]): void {
  if (prog.level >= 6 && !prog.unlockedCosmetics.includes('halo_crest')) {
    prog.unlockedCosmetics.push('halo_crest');
    unlockedRewards?.push(`Cosmetic: ${COSMETICS.halo_crest.name}`);
  }
  for (const cos of HERO_COSMETICS_LIST[cid] || []) {
    if (cos.unlockLevel && prog.level >= cos.unlockLevel && !prog.unlockedCosmetics.includes(cos.id)) {
      prog.unlockedCosmetics.push(cos.id);
      unlockedRewards?.push(`Cosmetic: ${cos.name}`);
    }
  }
}

function sanitizeCharacterProgress(cid: CharacterId, raw: unknown): CharacterProgress {
  const def = getDefaultCharacterProgress(cid);
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<CharacterProgress>;

  const level =
    typeof r.level === 'number' && Number.isFinite(r.level)
      ? Math.max(1, Math.min(MAX_MASTERY_LEVEL, Math.floor(r.level)))
      : 1;
  const xp = typeof r.xp === 'number' && Number.isFinite(r.xp) ? Math.max(0, Math.floor(r.xp)) : 0;
  const totalXp =
    typeof r.totalXp === 'number' && Number.isFinite(r.totalXp) ? Math.max(0, Math.floor(r.totalXp)) : xp;

  const unlockedCosmetics: CosmeticId[] = Array.isArray(r.unlockedCosmetics)
    ? Array.from(new Set(['none', ...r.unlockedCosmetics.filter((c): c is CosmeticId => typeof c === 'string' && c in COSMETICS)]))
    : ['none'];

  const eq = r.equipped as Partial<CharacterLoadout> | undefined;
  const passiveValid = PASSIVE_VARIATIONS[cid].find(
    (p) => p.id === eq?.passive && p.unlockLevel <= level
  );
  const s1Valid = SKILL_VARIATIONS[cid].skill1.find(
    (s) => s.id === eq?.skills?.skill1 && s.unlockLevel <= level
  );
  const s2Valid = SKILL_VARIATIONS[cid].skill2.find(
    (s) => s.id === eq?.skills?.skill2 && s.unlockLevel <= level
  );
  const s3Valid = SKILL_VARIATIONS[cid].skill3.find(
    (s) => s.id === eq?.skills?.skill3 && s.unlockLevel <= level
  );
  const ultValid = ULTIMATE_VARIATIONS[cid].find(
    (u) => u.id === eq?.ultimate && u.unlockLevel <= level
  );

  const prog: CharacterProgress = {
    level,
    xp,
    totalXp,
    equipped: {
      passive: passiveValid ? passiveValid.id : def.equipped.passive,
      skills: {
        skill1: s1Valid ? s1Valid.id : def.equipped.skills.skill1,
        skill2: s2Valid ? s2Valid.id : def.equipped.skills.skill2,
        skill3: s3Valid ? s3Valid.id : def.equipped.skills.skill3,
      },
      ultimate: ultValid ? ultValid.id : def.equipped.ultimate,
      cosmetic: 'none',
    },
    unlockedCosmetics,
    challengeProgress:
      r.challengeProgress && typeof r.challengeProgress === 'object' ? { ...r.challengeProgress } : {},
    completedChallenges: Array.isArray(r.completedChallenges)
      ? Array.from(new Set(r.completedChallenges.filter((id): id is string => typeof id === 'string')))
      : [],
  };

  // Backfill any newly added mastery-level cosmetics for players who already reached that level
  grantLevelCosmetics(prog, cid);
  // Preserve already-completed challenge cosmetic rewards
  for (const ch of CHALLENGES) {
    if (ch.characterId === cid && ch.cosmeticReward && prog.completedChallenges.includes(ch.id)) {
      if (!prog.unlockedCosmetics.includes(ch.cosmeticReward)) {
        prog.unlockedCosmetics.push(ch.cosmeticReward);
      }
    }
  }

  prog.equipped.cosmetic =
    eq?.cosmetic && prog.unlockedCosmetics.includes(eq.cosmetic) ? eq.cosmetic : 'none';

  return prog;
}

export function loadProgression(): SaveDataV1 {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return memoryFallback ? JSON.parse(JSON.stringify(memoryFallback)) : createDefaultSaveData();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    if (!parsed || parsed.version !== 1 || !parsed.characters) {
      return createDefaultSaveData();
    }
    const characters = {} as Record<CharacterId, CharacterProgress>;
    for (const cid of CHARACTER_IDS) {
      characters[cid] = sanitizeCharacterProgress(cid, parsed.characters[cid]);
    }
    return {
      version: 1,
      characters,
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function saveProgression(data: SaveDataV1): void {
  memoryFallback = JSON.parse(JSON.stringify(data));
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getSkillVariationDef(
  cid: CharacterId,
  slot: SkillSlotId,
  id: SkillVariationId
): SkillVariationDef {
  return SKILL_VARIATIONS[cid][slot].find((v) => v.id === id) || SKILL_VARIATIONS[cid][slot][0];
}

export function getPassiveVariationDef(
  cid: CharacterId,
  id: PassiveVariationId
): PassiveVariationDef {
  return PASSIVE_VARIATIONS[cid].find((p) => p.id === id) || PASSIVE_VARIATIONS[cid][0];
}

export function getUltimateVariationDef(
  cid: CharacterId,
  id: UltimateVariationId
): UltimateVariationDef {
  return ULTIMATE_VARIATIONS[cid].find((u) => u.id === id) || ULTIMATE_VARIATIONS[cid][0];
}

export function getNextMasteryUnlock(cid: CharacterId, level: number): { level: number; label: string } | null {
  if (level >= MAX_MASTERY_LEVEL) return null;
  for (let lv = level + 1; lv <= MAX_MASTERY_LEVEL; lv++) {
    for (const slot of ['skill1', 'skill2', 'skill3'] as SkillSlotId[]) {
      const sv = SKILL_VARIATIONS[cid][slot].find((s) => s.unlockLevel === lv);
      if (sv) return { level: lv, label: sv.name };
    }
    const pv = PASSIVE_VARIATIONS[cid].find((p) => p.unlockLevel === lv);
    if (pv) return { level: lv, label: pv.name };
    const uv = ULTIMATE_VARIATIONS[cid].find((u) => u.unlockLevel === lv);
    if (uv) return { level: lv, label: uv.name };
    const cos = (HERO_COSMETICS_LIST[cid] || []).find((c) => c.unlockLevel === lv);
    if (cos) return { level: lv, label: cos.name };
    if (lv === 6) return { level: 6, label: COSMETICS.halo_crest.name };
  }
  return null;
}

export function applyXpAndMilestones(
  prog: CharacterProgress,
  cid: CharacterId,
  xpToAdd: number,
  unlockedRewards: string[]
): void {
  if (xpToAdd <= 0) return;
  prog.totalXp += xpToAdd;
  prog.xp += xpToAdd;

  while (prog.level < MAX_MASTERY_LEVEL) {
    const needed = XP_TO_NEXT_LEVEL[prog.level] || 9999;
    if (prog.xp < needed) break;
    prog.xp -= needed;
    prog.level++;

    for (const slot of ['skill1', 'skill2', 'skill3'] as SkillSlotId[]) {
      for (const sv of SKILL_VARIATIONS[cid][slot]) {
        if (sv.unlockLevel === prog.level) unlockedRewards.push(`Skill: ${sv.name}`);
      }
    }
    for (const pv of PASSIVE_VARIATIONS[cid]) {
      if (pv.unlockLevel === prog.level) unlockedRewards.push(`Passive: ${pv.name}`);
    }
    for (const uv of ULTIMATE_VARIATIONS[cid]) {
      if (uv.unlockLevel === prog.level) unlockedRewards.push(`Ult: ${uv.name}`);
    }
    grantLevelCosmetics(prog, cid, unlockedRewards);
  }
  if (prog.level >= MAX_MASTERY_LEVEL) {
    prog.xp = 0;
  }
}

function getChallengeDelta(ch: ChallengeDef, metrics: MatchProgressMetrics, meaningfulCombat: boolean): number {
  switch (ch.metric) {
    case 'blocks': return metrics.blocks;
    case 'evades': return metrics.evades;
    case 'elemental_hits': return metrics.elementalHits;
    case 'clashes_won': return metrics.clashesWon;
    case 'decoys_used': return metrics.decoysUsed;
    case 'anchor_hits': return metrics.anchorHits;
    case 'gravity_bends': return metrics.gravityBends;
    case 'chain_hits': return metrics.chainHits;
    case 'wins': return metrics.won && meaningfulCombat ? 1 : 0;
    case 'flawless_wins': return metrics.won && meaningfulCombat && metrics.damageTaken < 90 ? 1 : 0;
    case 'abilities_used': return metrics.abilitiesUsed;
    case 'damage_dealt': return Math.floor(metrics.damageDealt);
    case 'ultimates_used': return metrics.ultimatesUsed ?? 0;
    case 'construct_hits': return metrics.constructHits ?? 0;
    case 'trap_hits': return metrics.trapHits ?? 0;
    case 'spirit_blocks': return metrics.spiritBlocks ?? 0;
    case 'spirit_links': return metrics.spiritLinks ?? 0;
    case 'wind_disrupts': return metrics.windDisrupts ?? 0;
    case 'sound_disrupts': return metrics.soundDisrupts ?? 0;
    case 'mark_hits': return metrics.markHits ?? 0;
    case 'stasis_catches': return metrics.stasisCatches ?? 0;
    case 'alchemy_reactions': return metrics.alchemyReactions ?? 0;
    case 'wave_hits': return metrics.waveHits ?? 0;
    case 'counter_blocks': return metrics.counterBlocks ?? 0;
    case 'bounces_hit': return metrics.bouncesHit ?? 0;
    case 'high_ink_hits': return metrics.highInkHits ?? 0;
    case 'aerial_hits': return metrics.aerialHits ?? 0;
    case 'long_range_hits': return metrics.longRangeHits ?? 0;
    default: return 0;
  }
}

/**
 * Evaluates match rewards with strict anti-exploit caps so repetitive quick forfeits
 * or idle matches cannot farm mastery XP.
 */
export function recordMatchProgression(
  data: SaveDataV1,
  cid: CharacterId,
  metrics: MatchProgressMetrics
): { updated: SaveDataV1; summary: MatchRewardSummary } {
  const next: SaveDataV1 = JSON.parse(JSON.stringify(data));
  const prog = next.characters[cid];
  const oldLevel = prog.level;
  const breakdown: Array<{ label: string; xp: number }> = [];
  const unlockedRewards: string[] = [];
  const newlyCompleted: string[] = [];

  const meaningfulCombat = metrics.duration >= 15 || metrics.damageDealt + metrics.damageTaken >= 30;

  if (meaningfulCombat) {
    breakdown.push({ label: 'Match Completed', xp: 45 });
  }
  if (metrics.won && (metrics.duration >= 12 || metrics.damageDealt >= 180)) {
    breakdown.push({ label: 'Victory Bonus', xp: 55 });
  }

  const clashXp = Math.min(6, metrics.clashesWon) * 8;
  if (clashXp > 0) breakdown.push({ label: 'Projectiles Intercepted', xp: clashXp });

  const abilityXp = Math.min(8, metrics.abilitiesUsed + metrics.blocks + metrics.elementalHits) * 6;
  if (abilityXp > 0) breakdown.push({ label: 'Skill Mastery', xp: abilityXp });

  let xpGained = breakdown.reduce((s, b) => s + b.xp, 0);

  // Update unlocked character-specific challenges
  const charChallenges = CHALLENGES.filter((c) => c.characterId === cid);
  for (const ch of charChallenges) {
    if (prog.completedChallenges.includes(ch.id)) continue;
    if ((ch.unlockLevel ?? 1) > prog.level) continue;
    const delta = getChallengeDelta(ch, metrics, meaningfulCombat);

    if (delta > 0) {
      prog.challengeProgress[ch.id] = Math.min(ch.target, (prog.challengeProgress[ch.id] || 0) + delta);
      if (prog.challengeProgress[ch.id] >= ch.target) {
        prog.completedChallenges.push(ch.id);
        newlyCompleted.push(ch.title);
        xpGained += ch.xpReward;
        breakdown.push({ label: `Challenge: ${ch.title}`, xp: ch.xpReward });
        if (ch.cosmeticReward && !prog.unlockedCosmetics.includes(ch.cosmeticReward)) {
          prog.unlockedCosmetics.push(ch.cosmeticReward);
          const cDef = COSMETICS[ch.cosmeticReward];
          if (cDef) unlockedRewards.push(`Cosmetic: ${cDef.name}`);
        }
      }
    }
  }

  applyXpAndMilestones(prog, cid, xpGained, unlockedRewards);
  saveProgression(next);

  return {
    updated: next,
    summary: {
      characterId: cid,
      xpGained,
      breakdown,
      leveledUp: prog.level > oldLevel,
      oldLevel,
      newLevel: prog.level,
      unlockedRewards,
      completedChallenges: newlyCompleted,
    },
  };
}

export function equipCharacterItem(
  data: SaveDataV1,
  cid: CharacterId,
  update: {
    passive?: PassiveVariationId;
    slot?: SkillSlotId;
    skillId?: SkillVariationId;
    ultimate?: UltimateVariationId;
    cosmetic?: CosmeticId;
  }
): SaveDataV1 {
  const next: SaveDataV1 = JSON.parse(JSON.stringify(data));
  const prog = next.characters[cid];

  if (update.passive) {
    const def = PASSIVE_VARIATIONS[cid].find((p) => p.id === update.passive);
    if (def && def.unlockLevel <= prog.level) {
      prog.equipped.passive = def.id;
    }
  }
  if (update.slot && update.skillId) {
    const def = SKILL_VARIATIONS[cid][update.slot].find((s) => s.id === update.skillId);
    if (def && def.unlockLevel <= prog.level) {
      prog.equipped.skills[update.slot] = def.id;
    }
  }
  if (update.ultimate) {
    const def = ULTIMATE_VARIATIONS[cid].find((u) => u.id === update.ultimate);
    if (def && def.unlockLevel <= prog.level) {
      prog.equipped.ultimate = def.id;
    }
  }
  if (update.cosmetic && prog.unlockedCosmetics.includes(update.cosmetic)) {
    prog.equipped.cosmetic = update.cosmetic;
  }

  saveProgression(next);
  return next;
}

/**
 * Grants bonus Mastery XP (to the active hero) and exclusive tournament cosmetics
 * across all heroes without resetting any existing mastery or challenges.
 */
export function grantTournamentRewardsToProgression(
  data: SaveDataV1,
  cid: CharacterId,
  bonusXp: number,
  cosmeticIds: CosmeticId[]
): { updated: SaveDataV1; unlockedRewards: string[]; leveledUp: boolean; newLevel: number } {
  const next: SaveDataV1 = JSON.parse(JSON.stringify(data));
  const prog = next.characters[cid];
  const oldLevel = prog.level;
  const unlockedRewards: string[] = [];

  for (const cosId of cosmeticIds) {
    if (!(cosId in COSMETICS)) continue;
    for (const heroId of CHARACTER_IDS) {
      if (!next.characters[heroId].unlockedCosmetics.includes(cosId)) {
        next.characters[heroId].unlockedCosmetics.push(cosId);
      }
    }
    unlockedRewards.push(`Cosmetic: ${COSMETICS[cosId].name}`);
  }

  if (bonusXp > 0) {
    applyXpAndMilestones(prog, cid, bonusXp, unlockedRewards);
  }

  saveProgression(next);
  return {
    updated: next,
    unlockedRewards,
    leveledUp: prog.level > oldLevel,
    newLevel: prog.level,
  };
}

