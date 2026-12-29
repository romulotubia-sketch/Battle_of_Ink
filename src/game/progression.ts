import { CHARACTERS, CHARACTER_IDS } from './characters';
import {
  CharacterId,
  SkillId,
  SkillSlotId,
  UltimateId,
} from './types';

export type CosmeticId =
  | 'none'
  | 'shield_trim'
  | 'smoke_scarf'
  | 'ember_dots'
  | 'sigil_halo'
  | 'halo_crest'
  | 'crown_bastion'
  | 'twin_trails'
  | 'orbit_runes'
  | 'grand_orrery';

export type PassiveVariationId =
  | 'unbreakable'
  | 'stalwart_guard'
  | 'quick_reflexes'
  | 'momentum_flow'
  | 'elemental_mastery'
  | 'quick_channel'
  | 'efficient_casting'
  | 'spell_weaver'
  | `planned_passive_${CharacterId}`;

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
  name: string;
  desc: string;
  unlockSource: string;
}

export interface ChallengeDef {
  id: string;
  characterId: CharacterId;
  metric: 'blocks' | 'evades' | 'elemental_hits' | 'clashes_won' | 'decoys_used' | 'anchor_hits' | 'gravity_bends' | 'chain_hits' | 'wins';
  title: string;
  desc: string;
  target: number;
  xpReward: number;
  cosmeticReward?: CosmeticId;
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
  { level: 6, label: 'Crest Halo' },
  { level: 7, label: 'Alt Skill 3' },
  { level: 10, label: 'Master Cosmetic' },
];

export const COSMETICS: Record<CosmeticId, CosmeticDef> = {
  none: { id: 'none', name: 'Classic Ink', desc: 'Standard monochrome silhouette.', unlockSource: 'Default' },
  shield_trim: { id: 'shield_trim', name: 'Iron Trim', desc: 'Double-ink crest lines above shoulders.', unlockSource: 'Guardian Challenge' },
  smoke_scarf: { id: 'smoke_scarf', name: 'Ink Ribbon', desc: 'Long trailing ink ribbon behind head.', unlockSource: 'Assassin Challenge' },
  ember_dots: { id: 'ember_dots', name: 'Spark Motes', desc: 'Tiny black spark motes orbiting cloak.', unlockSource: 'Elementalist Challenge' },
  sigil_halo: { id: 'sigil_halo', name: 'Rune Ring', desc: 'Thin dashed drafting ring behind head.', unlockSource: 'Arcanist Challenge' },
  halo_crest: { id: 'halo_crest', name: 'Ink Crest', desc: 'Bold geometric halo marking Mastery Lv.6.', unlockSource: 'Mastery Lv.6' },
  crown_bastion: { id: 'crown_bastion', name: 'Bastion Crown', desc: 'Angular fortress crown around helm.', unlockSource: 'Guardian Lv.10' },
  twin_trails: { id: 'twin_trails', name: 'Twin Shadows', desc: 'Twin curved ink horns and double scarf.', unlockSource: 'Assassin Lv.10' },
  orbit_runes: { id: 'orbit_runes', name: 'Storm Halo', desc: 'Rotating elemental rune diamonds.', unlockSource: 'Elementalist Lv.10' },
  grand_orrery: { id: 'grand_orrery', name: 'Grand Orrery', desc: 'Counter-rotating celestial ink rings.', unlockSource: 'Arcanist Lv.10' },
};

export const MASTER_COSMETIC_BY_CHAR: Partial<Record<CharacterId, CosmeticId>> = {
  guardian: 'crown_bastion',
  assassin: 'twin_trails',
  elementalist: 'orbit_runes',
  arcanist: 'grand_orrery',
};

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
  sharpshooter: [
    {
      id: 'planned_passive_sharpshooter',
      name: 'Deadeye Sight',
      unlockLevel: 1,
      desc: 'Unobstructed shots gain up to +30% bonus damage at long range.',
      tradeoff: 'Requires clear sightline beyond 12u.',
    },
  ],
  illusionist: [
    {
      id: 'planned_passive_illusionist',
      name: 'False Tell',
      unlockLevel: 1,
      desc: 'Floating in-air previews subtly offset horizontally to mask launch angle.',
      tradeoff: 'Masks preview angle only, not release travel line.',
    },
  ],
  chronomancer: [
    {
      id: 'planned_passive_chronomancer',
      name: 'Borrowed Time',
      unlockLevel: 1,
      desc: 'Winning a projectile clash trims 1.2s from active skill cooldowns.',
      tradeoff: 'Triggers only on winning projectile clashes.',
    },
  ],
  summoner: [
    {
      id: 'planned_passive_summoner',
      name: 'Living Ink',
      unlockLevel: 1,
      desc: 'Ink constructs last +25% longer, have +20% HP, and scale with stroke weight.',
      tradeoff: 'Summons still die to focused heavy spells.',
    },
  ],
  windcaller: [
    {
      id: 'planned_passive_windcaller',
      name: 'Tailwind',
      unlockLevel: 1,
      desc: 'Moving continuously gradually improves movement speed (up to +28%).',
      tradeoff: 'Speed boost decays smoothly when you stop moving.',
    },
  ],
  vanguard: [
    {
      id: 'planned_passive_vanguard',
      name: 'Resolve',
      unlockLevel: 1,
      desc: 'Taking a hit briefly strengthens your next defensive action (4s).',
      tradeoff: 'Active only right after absorbing damage.',
    },
  ],
  resonator: [
    {
      id: 'planned_passive_resonator',
      name: 'Harmonics',
      unlockLevel: 1,
      desc: 'Repeated hits build stacks (up to 3) strengthening your next resonance skill.',
      tradeoff: 'Stacks reset after empowering a resonance skill.',
    },
  ],
  tactician: [
    {
      id: 'planned_passive_tactician',
      name: 'Battlefield Insight',
      unlockLevel: 1,
      desc: 'Reveals nearby enemy traps & constructs (+20% bonus damage against them).',
      tradeoff: 'Utility passive with no direct hero HP boost.',
    },
  ],
  spiritcaller: [
    {
      id: 'planned_passive_spiritcaller',
      name: 'Spirit Guard',
      unlockLevel: 1,
      desc: 'A small spirit periodically (6.5s) absorbs up to 10 incoming projectile power.',
      tradeoff: 'Recharges over time after blocking a hit.',
    },
  ],
  tideweaver: [
    {
      id: 'planned_passive_tideweaver',
      name: 'Flow State',
      unlockLevel: 1,
      desc: 'Consecutive movement without stopping empowers your next wave attack (+22%).',
      tradeoff: 'Charge decays smoothly when standing still.',
    },
  ],
  artificer: [
    {
      id: 'planned_passive_artificer',
      name: 'Craftsmanship',
      unlockLevel: 1,
      desc: 'Deployed mechanisms gain +35% durability (HP) and +20% active duration.',
      tradeoff: 'Applies only to deployed devices, not freehand shots.',
    },
  ],
  alchemist: [
    {
      id: 'planned_passive_alchemist',
      name: 'Reactive Ink',
      unlockLevel: 1,
      desc: 'Alternating between different attacks strengthens the next reaction effect (+18%).',
      tradeoff: 'Repeating the exact same spell gives no bonus.',
    },
  ],
  ...Object.fromEntries(
    CHARACTER_IDS.filter((cid) => CHARACTERS[cid].abilityStatus === 'planned').map((cid) => {
      const def = CHARACTERS[cid];
      return [
        cid,
        [
          {
            id: `planned_passive_${cid}` as PassiveVariationId,
            name: def.passiveName,
            unlockLevel: 1,
            desc: def.passiveDesc,
            tradeoff: 'Freehand ink combat & stat profile active; passive effect planned.',
            planned: true,
          },
        ],
      ];
    })
  ),
} as Record<CharacterId, PassiveVariationDef[]>;

export const SKILL_VARIATIONS: Record<CharacterId, Record<SkillSlotId, SkillVariationDef[]>> = {
  guardian: {
    skill1: [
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
    ],
    skill2: [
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
    ],
    skill3: [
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
    ],
  },
  assassin: {
    skill1: [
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
    ],
    skill2: [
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
    ],
    skill3: [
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
    ],
  },
  elementalist: {
    skill1: [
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
    ],
    skill2: [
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
    ],
    skill3: [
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
    ],
  },
  arcanist: {
    skill1: [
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
    ],
    skill2: [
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
    ],
    skill3: [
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
    ],
  },
  ...Object.fromEntries(
    (['sharpshooter', 'illusionist', 'chronomancer', 'summoner', 'windcaller', 'vanguard', 'resonator', 'tactician', 'spiritcaller', 'tideweaver', 'artificer', 'alchemist'] as CharacterId[]).map((cid) => {
      const def = CHARACTERS[cid];
      const mapSlot = (idx: 0 | 1 | 2): SkillVariationDef[] => {
        const sk = def.skills[idx];
        return [
          {
            id: sk.id,
            slot: sk.slot,
            name: sk.name,
            shortName: sk.shortName,
            unlockLevel: 1,
            minInk: sk.minInk,
            cooldown: sk.cooldown,
            desc: sk.desc,
            strength: sk.name + ' active combat kit.',
            weakness: sk.tradeoff,
          },
        ];
      };
      return [cid, { skill1: mapSlot(0), skill2: mapSlot(1), skill3: mapSlot(2) }];
    })
  ),
  ...Object.fromEntries(
    CHARACTER_IDS.filter((cid) => CHARACTERS[cid].abilityStatus === 'planned').map((cid) => {
      const def = CHARACTERS[cid];
      const mapSlot = (idx: 0 | 1 | 2): SkillVariationDef[] => {
        const sk = def.skills[idx];
        return [
          {
            id: sk.id,
            slot: sk.slot,
            name: sk.name,
            shortName: sk.shortName,
            unlockLevel: 1,
            minInk: sk.minInk,
            cooldown: sk.cooldown,
            desc: sk.desc,
            strength: 'Planned pattern-activated skill blueprint.',
            weakness: sk.tradeoff,
            planned: true,
          },
        ];
      };
      return [
        cid,
        {
          skill1: mapSlot(0),
          skill2: mapSlot(1),
          skill3: mapSlot(2),
        },
      ];
    })
  ),
} as Record<CharacterId, Record<SkillSlotId, SkillVariationDef[]>>;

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
    (['sharpshooter', 'illusionist', 'chronomancer', 'summoner', 'windcaller', 'vanguard', 'resonator', 'tactician', 'spiritcaller', 'tideweaver', 'artificer', 'alchemist'] as CharacterId[]).map((cid) => {
      const ult = CHARACTERS[cid].ultimate;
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
            strength: ult.name + ' signature ultimate.',
            weakness: ult.tradeoff,
          },
        ],
      ];
    })
  ),
  ...Object.fromEntries(
    CHARACTER_IDS.filter((cid) => CHARACTERS[cid].abilityStatus === 'planned').map((cid) => {
      const ult = CHARACTERS[cid].ultimate;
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
            strength: 'Planned ultimate blueprint.',
            weakness: ult.tradeoff,
            planned: true,
          },
        ],
      ];
    })
  ),
} as Record<CharacterId, UltimateVariationDef[]>;

export const CHALLENGES: ChallengeDef[] = [
  // Guardian
  { id: 'g_blocks', characterId: 'guardian', metric: 'blocks', title: 'Iron Bulwark', desc: 'Block 12 attacks with walls or Citadel', target: 12, xpReward: 90, cosmeticReward: 'shield_trim' },
  { id: 'g_anchor', characterId: 'guardian', metric: 'anchor_hits', title: 'Stand Firm', desc: 'Soak 8 hits while Ground Anchor/Brace is active', target: 8, xpReward: 110 },
  { id: 'g_wins', characterId: 'guardian', metric: 'wins', title: 'Unshakable', desc: 'Win 3 duels as Guardian', target: 3, xpReward: 140 },
  // Assassin
  { id: 'a_evades', characterId: 'assassin', metric: 'evades', title: 'Ghost Footwork', desc: 'Evade 15 incoming spells via Dash or Jump', target: 15, xpReward: 90, cosmeticReward: 'smoke_scarf' },
  { id: 'a_decoys', characterId: 'assassin', metric: 'decoys_used', title: 'Double Vision', desc: 'Deploy 5 Afterimage or Mirage decoys', target: 5, xpReward: 110 },
  { id: 'a_wins', characterId: 'assassin', metric: 'wins', title: 'Silent Blade', desc: 'Win 3 duels as Assassin', target: 3, xpReward: 140 },
  // Elementalist
  { id: 'e_hits', characterId: 'elementalist', metric: 'elemental_hits', title: 'Elemental Adept', desc: 'Land 15 elemental skill hits', target: 15, xpReward: 90, cosmeticReward: 'ember_dots' },
  { id: 'e_chains', characterId: 'elementalist', metric: 'chain_hits', title: 'Chain Reaction', desc: 'Trigger 6 lightning chains or frost ticks', target: 6, xpReward: 110 },
  { id: 'e_wins', characterId: 'elementalist', metric: 'wins', title: 'Storm Bringer', desc: 'Win 3 duels as Elementalist', target: 3, xpReward: 140 },
  // Arcanist
  { id: 'ar_clashes', characterId: 'arcanist', metric: 'clashes_won', title: 'Sigil Duelist', desc: 'Win 15 projectile clashes', target: 15, xpReward: 90, cosmeticReward: 'sigil_halo' },
  { id: 'ar_bends', characterId: 'arcanist', metric: 'gravity_bends', title: 'Gravity Shift', desc: 'Deflect or curve 10 projectiles with wells', target: 10, xpReward: 110 },
  { id: 'ar_wins', characterId: 'arcanist', metric: 'wins', title: 'Grand Archmage', desc: 'Win 3 duels as Arcanist', target: 3, xpReward: 140 },
];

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
    ? Array.from(new Set(['none', ...r.unlockedCosmetics.filter((c): c is CosmeticId => c in COSMETICS)]))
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
  const cosmeticValid =
    eq?.cosmetic && unlockedCosmetics.includes(eq.cosmetic) ? eq.cosmetic : 'none';

  return {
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
      cosmetic: cosmeticValid,
    },
    unlockedCosmetics,
    challengeProgress:
      r.challengeProgress && typeof r.challengeProgress === 'object' ? { ...r.challengeProgress } : {},
    completedChallenges: Array.isArray(r.completedChallenges)
      ? Array.from(new Set(r.completedChallenges.filter((id): id is string => typeof id === 'string')))
      : [],
  };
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

    // Record newly unlocked rewards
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
    if (prog.level === 6 && !prog.unlockedCosmetics.includes('halo_crest')) {
      prog.unlockedCosmetics.push('halo_crest');
      unlockedRewards.push(`Cosmetic: ${COSMETICS.halo_crest.name}`);
    }
    if (prog.level === 10) {
      const masterId = MASTER_COSMETIC_BY_CHAR[cid];
      if (masterId && !prog.unlockedCosmetics.includes(masterId)) {
        prog.unlockedCosmetics.push(masterId);
        unlockedRewards.push(`Cosmetic: ${COSMETICS[masterId].name}`);
      }
    }
  }
  if (prog.level >= MAX_MASTERY_LEVEL) {
    prog.xp = 0;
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

  // Update character-specific challenges
  const charChallenges = CHALLENGES.filter((c) => c.characterId === cid);
  for (const ch of charChallenges) {
    if (prog.completedChallenges.includes(ch.id)) continue;
    let delta = 0;
    if (ch.metric === 'blocks') delta = metrics.blocks;
    else if (ch.metric === 'evades') delta = metrics.evades;
    else if (ch.metric === 'elemental_hits') delta = metrics.elementalHits;
    else if (ch.metric === 'clashes_won') delta = metrics.clashesWon;
    else if (ch.metric === 'decoys_used') delta = metrics.decoysUsed;
    else if (ch.metric === 'anchor_hits') delta = metrics.anchorHits;
    else if (ch.metric === 'gravity_bends') delta = metrics.gravityBends;
    else if (ch.metric === 'chain_hits') delta = metrics.chainHits;
    else if (ch.metric === 'wins' && metrics.won && meaningfulCombat) delta = 1;

    if (delta > 0) {
      prog.challengeProgress[ch.id] = Math.min(ch.target, (prog.challengeProgress[ch.id] || 0) + delta);
      if (prog.challengeProgress[ch.id] >= ch.target) {
        prog.completedChallenges.push(ch.id);
        newlyCompleted.push(ch.title);
        xpGained += ch.xpReward;
        breakdown.push({ label: `Challenge: ${ch.title}`, xp: ch.xpReward });
        if (ch.cosmeticReward && !prog.unlockedCosmetics.includes(ch.cosmeticReward)) {
          prog.unlockedCosmetics.push(ch.cosmeticReward);
          unlockedRewards.push(`Cosmetic: ${COSMETICS[ch.cosmeticReward].name}`);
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
