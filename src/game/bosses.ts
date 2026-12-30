import { ArenaId } from './arenas';
import { CharacterId, Vec3 } from './types';

export type BossId = 'hollow_titan' | 'ink_wraith' | 'iron_devourer';
export type BossDifficulty = 'normal' | 'hard' | 'nightmare';

export interface BossAbilitySummary {
  name: string;
  desc: string;
  tag: 'Attack' | 'Area' | 'Defense' | 'Summon' | 'Ultimate';
}

export interface BossRewardTier {
  currency: number;
  masteryXp: number;
  achievement?: string;
  cosmeticId?: string;
  cosmeticName?: string;
  title?: string;
}

export interface BossDifficultyTuning {
  hp: number;
  attackIntervalMult: number; // lower = faster attack cadence
  recoveryWindow: number; // seconds boss rests/exposes after heavy attack
  projectileSpeedMult: number;
  barrageCount: number;
  shockwaveSpeed: number;
  shockwaveCount: number; // waves in Cataclysm
  decoyCount: number;
  minionMax: number;
  minionHp: number;
  minionFireInterval: number;
  missileCount: number;
  overloadShots: number;
  componentHp: number;
  phaseThresholds: [number, number]; // HP ratios entering Phase 2 & Phase 3
}

export interface BossDef {
  id: BossId;
  name: string;
  role: string;
  arenaId: ArenaId;
  arenaName: string;
  description: string;
  specialMechanicTitle: string;
  specialMechanicDesc: string;
  characteristics: string[];
  abilities: BossAbilitySummary[];
  radius: number;
  moveSpeed: number;
  tuning: Record<BossDifficulty, BossDifficultyTuning>;
  rewards: Record<BossDifficulty, BossRewardTier>;
}

export const BOSS_DIFFICULTIES: BossDifficulty[] = ['normal', 'hard', 'nightmare'];

export const BOSSES: Record<BossId, BossDef> = {
  hollow_titan: {
    id: 'hollow_titan',
    name: 'The Hollow Titan',
    role: 'Defensive Heavy Boss',
    arenaId: 'courtyard',
    arenaName: 'Forgotten Courtyard',
    description:
      'A towering ancient stone colossus plated in cracked monolith armor. Slow, relentless, and sealed against careless strikes until its fissures open.',
    specialMechanicTitle: 'Stone Armor & Exposed Weak Point',
    specialMechanicDesc:
      'Protective plates cut damage by 60%. After Stone Barrage, Ground Rupture, or Cataclysm—or when armor cracks—its chest core opens for bonus damage (1.45×).',
    characteristics: ['Heavy stone projectiles', 'Jumpable shockwaves', 'Damaging armor phases'],
    abilities: [
      {
        name: 'Stone Barrage',
        desc: 'Launches heavy arcing stone boulders in a staggered spread.',
        tag: 'Attack',
      },
      {
        name: 'Ground Rupture',
        desc: 'Marks the ground before erupting an ink-stone shockwave.',
        tag: 'Area',
      },
      {
        name: 'Titan Guard',
        desc: 'Raises massive plates to reduce incoming damage temporarily.',
        tag: 'Defense',
      },
      {
        name: 'Cataclysm',
        desc: 'Slams the courtyard to unleash expanding jumpable shockwave rings.',
        tag: 'Ultimate',
      },
    ],
    radius: 1.55,
    moveSpeed: 3.1,
    tuning: {
      normal: {
        hp: 340,
        attackIntervalMult: 1.0,
        recoveryWindow: 2.8,
        projectileSpeedMult: 0.92,
        barrageCount: 3,
        shockwaveSpeed: 9.2,
        shockwaveCount: 1,
        decoyCount: 0,
        minionMax: 0,
        minionHp: 0,
        minionFireInterval: 0,
        missileCount: 0,
        overloadShots: 0,
        componentHp: 0,
        phaseThresholds: [0.68, 0.34],
      },
      hard: {
        hp: 430,
        attackIntervalMult: 0.82,
        recoveryWindow: 2.25,
        projectileSpeedMult: 1.06,
        barrageCount: 4,
        shockwaveSpeed: 11.4,
        shockwaveCount: 2,
        decoyCount: 0,
        minionMax: 0,
        minionHp: 0,
        minionFireInterval: 0,
        missileCount: 0,
        overloadShots: 0,
        componentHp: 0,
        phaseThresholds: [0.72, 0.38],
      },
      nightmare: {
        hp: 530,
        attackIntervalMult: 0.68,
        recoveryWindow: 1.85,
        projectileSpeedMult: 1.2,
        barrageCount: 5,
        shockwaveSpeed: 13.4,
        shockwaveCount: 3,
        decoyCount: 0,
        minionMax: 0,
        minionHp: 0,
        minionFireInterval: 0,
        missileCount: 0,
        overloadShots: 0,
        componentHp: 0,
        phaseThresholds: [0.75, 0.42],
      },
    },
    rewards: {
      normal: {
        currency: 80,
        masteryXp: 95,
        achievement: 'First Crack in the Stone',
      },
      hard: {
        currency: 140,
        masteryXp: 140,
        cosmeticId: 'boss_titan_plate',
        cosmeticName: 'Titan Pauldrons',
        title: 'Titan Breaker',
      },
      nightmare: {
        currency: 220,
        masteryXp: 210,
        cosmeticId: 'boss_crown_hollow',
        cosmeticName: 'Hollow Diadem',
        title: 'Hollow Sovereign',
      },
    },
  },

  ink_wraith: {
    id: 'ink_wraith',
    name: 'The Ink Wraith',
    role: 'Trickster & Illusion Boss',
    arenaId: 'inkfall_sanctuary',
    arenaName: 'Inkfall Sanctuary',
    description:
      'A drifting silhouette torn from forbidden calligraphy. It bends shots mid-flight, blinks across the sanctuary, and hides among fragile ink doubles.',
    specialMechanicTitle: 'True Form vs. Ink Decoys',
    specialMechanicDesc:
      'Only the real Wraith takes damage. Spot the real one by its solid inner core diamond, steady ink silhouette, and dark shadow—decoys flicker with dashed outlines.',
    characteristics: ['Direction-shifting shots', 'Fragile illusion decoys', 'Frequent teleports'],
    abilities: [
      {
        name: 'Phantom Shot',
        desc: 'Fires a curving ink orb that snaps direction mid-flight.',
        tag: 'Attack',
      },
      {
        name: 'Shadow Copies',
        desc: 'Summons flickering ink decoys that shatter in one hit.',
        tag: 'Summon',
      },
      {
        name: 'Vanish',
        desc: 'Fades out completely and blinks to a new sanctuary flank.',
        tag: 'Defense',
      },
      {
        name: 'Endless Reflection',
        desc: 'Surrounds the arena with illusions firing a coordinated volley.',
        tag: 'Ultimate',
      },
    ],
    radius: 1.15,
    moveSpeed: 5.4,
    tuning: {
      normal: {
        hp: 265,
        attackIntervalMult: 1.0,
        recoveryWindow: 2.35,
        projectileSpeedMult: 0.96,
        barrageCount: 2,
        shockwaveSpeed: 0,
        shockwaveCount: 0,
        decoyCount: 2,
        minionMax: 0,
        minionHp: 0,
        minionFireInterval: 0,
        missileCount: 0,
        overloadShots: 0,
        componentHp: 0,
        phaseThresholds: [0.66, 0.34],
      },
      hard: {
        hp: 340,
        attackIntervalMult: 0.84,
        recoveryWindow: 1.9,
        projectileSpeedMult: 1.1,
        barrageCount: 3,
        shockwaveSpeed: 0,
        shockwaveCount: 0,
        decoyCount: 3,
        minionMax: 0,
        minionHp: 0,
        minionFireInterval: 0,
        missileCount: 0,
        overloadShots: 0,
        componentHp: 0,
        phaseThresholds: [0.7, 0.38],
      },
      nightmare: {
        hp: 420,
        attackIntervalMult: 0.7,
        recoveryWindow: 1.55,
        projectileSpeedMult: 1.24,
        barrageCount: 4,
        shockwaveSpeed: 0,
        shockwaveCount: 0,
        decoyCount: 4,
        minionMax: 0,
        minionHp: 0,
        minionFireInterval: 0,
        missileCount: 0,
        overloadShots: 0,
        componentHp: 0,
        phaseThresholds: [0.74, 0.42],
      },
    },
    rewards: {
      normal: {
        currency: 85,
        masteryXp: 100,
        achievement: 'Piercer of Veils',
      },
      hard: {
        currency: 150,
        masteryXp: 145,
        cosmeticId: 'boss_wraith_veil',
        cosmeticName: 'Wraith Shroud',
        title: 'Wraith Bane',
      },
      nightmare: {
        currency: 230,
        masteryXp: 215,
        cosmeticId: 'boss_wings_wraith',
        cosmeticName: 'Phantom Pinions',
        title: 'Phantom Sovereign',
      },
    },
  },

  iron_devourer: {
    id: 'iron_devourer',
    name: 'The Iron Devourer',
    role: 'Aggressive Mechanical Boss',
    arenaId: 'abandoned_workshop',
    arenaName: 'Abandoned Workshop',
    description:
      'A furnace-driven siege engine lined with riveted plates, spinning gears, and twin weapon pods that bury reckless duelists under steel fire.',
    specialMechanicTitle: 'Destructible Turret Pods & Overload Break',
    specialMechanicDesc:
      'Two rotating weapon pods flank the Devourer. Destroying a pod weakens attacks and briefly staggers the engine for bonus damage (1.35×). Clear minions early.',
    characteristics: ['Rapid machine-gun fire', 'Tracking missiles', 'Destructible pods & drones'],
    abilities: [
      {
        name: 'Machine Gun',
        desc: 'Sweeps the workshop with a rapid burst of small steel slugs.',
        tag: 'Attack',
      },
      {
        name: 'Missile Sequence',
        desc: 'Launches homing rockets preceded by target warning reticles.',
        tag: 'Area',
      },
      {
        name: 'Deploy Minions',
        desc: 'Spawns destructible clockwork drones that flank and chip.',
        tag: 'Summon',
      },
      {
        name: 'Overload',
        desc: 'Charges its furnace core before unleashing a heavy barrage.',
        tag: 'Ultimate',
      },
    ],
    radius: 1.48,
    moveSpeed: 4.1,
    tuning: {
      normal: {
        hp: 315,
        attackIntervalMult: 1.0,
        recoveryWindow: 2.55,
        projectileSpeedMult: 0.94,
        barrageCount: 5,
        shockwaveSpeed: 0,
        shockwaveCount: 0,
        decoyCount: 0,
        minionMax: 2,
        minionHp: 22,
        minionFireInterval: 3.4,
        missileCount: 2,
        overloadShots: 6,
        componentHp: 46,
        phaseThresholds: [0.68, 0.34],
      },
      hard: {
        hp: 405,
        attackIntervalMult: 0.82,
        recoveryWindow: 2.05,
        projectileSpeedMult: 1.08,
        barrageCount: 7,
        shockwaveSpeed: 0,
        shockwaveCount: 0,
        decoyCount: 0,
        minionMax: 3,
        minionHp: 28,
        minionFireInterval: 2.65,
        missileCount: 3,
        overloadShots: 9,
        componentHp: 60,
        phaseThresholds: [0.72, 0.38],
      },
      nightmare: {
        hp: 500,
        attackIntervalMult: 0.68,
        recoveryWindow: 1.7,
        projectileSpeedMult: 1.22,
        barrageCount: 9,
        shockwaveSpeed: 0,
        shockwaveCount: 0,
        decoyCount: 0,
        minionMax: 4,
        minionHp: 34,
        minionFireInterval: 2.05,
        missileCount: 4,
        overloadShots: 12,
        componentHp: 74,
        phaseThresholds: [0.75, 0.42],
      },
    },
    rewards: {
      normal: {
        currency: 90,
        masteryXp: 105,
        achievement: 'Breaker of Engines',
      },
      hard: {
        currency: 160,
        masteryXp: 155,
        cosmeticId: 'boss_devourer_gear',
        cosmeticName: 'Foundry Cog',
        title: 'Foundry Slayer',
      },
      nightmare: {
        currency: 245,
        masteryXp: 225,
        cosmeticId: 'boss_halo_iron',
        cosmeticName: 'Overload Halo',
        title: 'Iron Sovereign',
      },
    },
  },
};

export const BOSS_LIST: BossDef[] = [
  BOSSES.hollow_titan,
  BOSSES.ink_wraith,
  BOSSES.iron_devourer,
];

export const BOSS_IDS: BossId[] = BOSS_LIST.map((b) => b.id);

export function getBossDef(id: BossId): BossDef {
  return BOSSES[id] ?? BOSSES.hollow_titan;
}

// ---------- Runtime Encounter State Entities ----------

export interface BossHazardEntity {
  id: number;
  kind: 'rupture' | 'cataclysm' | 'missile_mark' | 'overload_charge';
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  telegraphLeft: number;
  telegraphMax: number;
  activeTimer: number;
  maxActive: number;
  damage: number;
  detonated: boolean;
  hitPlayer: boolean;
  expandSpeed: number;
  innerRingRadius: number;
  waveIndex?: number;
}

export interface BossMinionEntity {
  id: number;
  pos: Vec3;
  vel: { x: number; z: number };
  hp: number;
  maxHp: number;
  fireCooldown: number;
  orbitAngle: number;
  hitFlashTimer: number;
  bobPhase: number;
}

export interface BossComponentEntity {
  id: number;
  slot: 'left' | 'right';
  label: string;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  angleOffset: number;
  hitFlashTimer: number;
  pos: Vec3;
  radius: number;
}

export interface BossDecoyEntity {
  id: number;
  pos: Vec3;
  orbitAngle: number;
  life: number;
  maxLife: number;
  jitterSeed: number;
  fireTimer: number;
}

export type BossActiveAction =
  | 'idle'
  | 'recover'
  | 'stagger'
  | 'windup_barrage'
  | 'windup_rupture'
  | 'windup_guard'
  | 'windup_cataclysm'
  | 'windup_phantom'
  | 'windup_copies'
  | 'windup_vanish'
  | 'windup_reflection'
  | 'windup_mg'
  | 'windup_missile'
  | 'windup_minions'
  | 'windup_overload'
  | 'firing_mg'
  | 'firing_overload';

export interface BossRuntimeState {
  bossId: BossId;
  difficulty: BossDifficulty;
  phase: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  action: BossActiveAction;
  actionTimer: number;
  actionCooldown: number;
  actionCounter: number; // shots left in burst / cataclysm waves
  patternStep: number;
  // Special mechanic flags
  armorActive: boolean;
  armorTimer: number;
  weakPointExposed: boolean;
  weakPointTimer: number;
  staggerTimer: number;
  vanished: boolean;
  vanishTimer: number;
  vanishTarget: { x: number; z: number } | null;
  gearAngle: number;
  animPhase: number;
  hitFlashTimer: number;
  calloutText: string;
  calloutTimer: number;
  phaseBannerTimer: number;
  // Entities owned exclusively by the boss encounter (cleaned on reset/returnToTitle)
  hazards: BossHazardEntity[];
  minions: BossMinionEntity[];
  components: BossComponentEntity[];
  decoys: BossDecoyEntity[];
}

export function createBossRuntimeState(
  bossId: BossId,
  difficulty: BossDifficulty,
  nextId: () => number,
  spawnPos: Vec3
): BossRuntimeState {
  const def = getBossDef(bossId);
  const tune = def.tuning[difficulty];
  const components: BossComponentEntity[] =
    bossId === 'iron_devourer'
      ? [
          {
            id: nextId(),
            slot: 'left',
            label: 'L-POD',
            hp: tune.componentHp,
            maxHp: tune.componentHp,
            destroyed: false,
            angleOffset: -1.15,
            hitFlashTimer: 0,
            pos: { x: spawnPos.x - 2.35, y: 1.5, z: spawnPos.z },
            radius: 0.72,
          },
          {
            id: nextId(),
            slot: 'right',
            label: 'R-POD',
            hp: tune.componentHp,
            maxHp: tune.componentHp,
            destroyed: false,
            angleOffset: 1.15,
            hitFlashTimer: 0,
            pos: { x: spawnPos.x + 2.35, y: 1.5, z: spawnPos.z },
            radius: 0.72,
          },
        ]
      : [];

  return {
    bossId,
    difficulty,
    phase: 1,
    hp: tune.hp,
    maxHp: tune.hp,
    action: 'idle',
    actionTimer: 0.85,
    actionCooldown: 1.35 * tune.attackIntervalMult,
    actionCounter: 0,
    patternStep: 0,
    armorActive: bossId === 'hollow_titan',
    armorTimer: 0,
    weakPointExposed: false,
    weakPointTimer: 0,
    staggerTimer: 0,
    vanished: false,
    vanishTimer: 0,
    vanishTarget: null,
    gearAngle: 0,
    animPhase: 0,
    hitFlashTimer: 0,
    calloutText: '',
    calloutTimer: 0,
    phaseBannerTimer: 0,
    hazards: [],
    minions: [],
    components,
    decoys: [],
  };
}

// ---------- Persistent Boss Progression Save Data ----------

export interface BossSaveData {
  version: 1;
  defeated: Record<BossId, Record<BossDifficulty, boolean>>;
  bestTimes: Partial<Record<string, number>>; // key: `${bossId}:${difficulty}`
  rewardedKeys: string[]; // key: `${bossId}:${difficulty}`
  currency: number;
  titles: string[];
  equippedTitle: string | null;
  unlockedCosmetics: string[];
  achievements: string[];
  lastHero: CharacterId | null;
}

export interface BossRewardGrant {
  currencyGained: number;
  masteryXpGained: number;
  unlockedCosmetics: string[];
  unlockedTitles: string[];
  achievementUnlocked: string | null;
  notes: string[];
  alreadyClaimed: boolean;
  isNewBestTime: boolean;
}

const BOSS_STORAGE_KEY = 'inkbound_boss_v1';
let memoryBossFallback: BossSaveData | null = null;

export function createDefaultBossSave(): BossSaveData {
  return {
    version: 1,
    defeated: {
      hollow_titan: { normal: false, hard: false, nightmare: false },
      ink_wraith: { normal: false, hard: false, nightmare: false },
      iron_devourer: { normal: false, hard: false, nightmare: false },
    },
    bestTimes: {},
    rewardedKeys: [],
    currency: 0,
    titles: [],
    equippedTitle: null,
    unlockedCosmetics: [],
    achievements: [],
    lastHero: null,
  };
}

function sanitizeBossSave(raw: unknown): BossSaveData {
  const def = createDefaultBossSave();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<BossSaveData>;
  if (r.version !== 1) return def;
  const out = createDefaultBossSave();
  for (const bid of BOSS_IDS) {
    const src = r.defeated?.[bid];
    if (src && typeof src === 'object') {
      out.defeated[bid] = {
        normal: Boolean(src.normal),
        hard: Boolean(src.hard),
        nightmare: Boolean(src.nightmare),
      };
    }
  }
  out.bestTimes = r.bestTimes && typeof r.bestTimes === 'object' ? { ...r.bestTimes } : {};
  out.rewardedKeys = Array.isArray(r.rewardedKeys)
    ? Array.from(new Set(r.rewardedKeys.filter((k): k is string => typeof k === 'string')))
    : [];
  out.currency = Number.isFinite(r.currency) ? Math.max(0, Math.floor(r.currency!)) : 0;
  out.titles = Array.isArray(r.titles)
    ? Array.from(new Set(r.titles.filter((t): t is string => typeof t === 'string')))
    : [];
  out.equippedTitle = typeof r.equippedTitle === 'string' ? r.equippedTitle : null;
  out.unlockedCosmetics = Array.isArray(r.unlockedCosmetics)
    ? Array.from(new Set(r.unlockedCosmetics.filter((c): c is string => typeof c === 'string')))
    : [];
  out.achievements = Array.isArray(r.achievements)
    ? Array.from(new Set(r.achievements.filter((a): a is string => typeof a === 'string')))
    : [];
  out.lastHero = typeof r.lastHero === 'string' ? (r.lastHero as CharacterId) : null;
  return out;
}

export function loadBossSave(): BossSaveData {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return memoryBossFallback
        ? JSON.parse(JSON.stringify(memoryBossFallback))
        : createDefaultBossSave();
    }
    const raw = window.localStorage.getItem(BOSS_STORAGE_KEY);
    if (!raw) return createDefaultBossSave();
    return sanitizeBossSave(JSON.parse(raw));
  } catch {
    return createDefaultBossSave();
  }
}

export function saveBossSave(data: BossSaveData): void {
  memoryBossFallback = JSON.parse(JSON.stringify(data));
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(BOSS_STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function recordBossVictory(
  save: BossSaveData,
  bossId: BossId,
  difficulty: BossDifficulty,
  durationSec: number
): { updatedSave: BossSaveData; rewardGrant: BossRewardGrant } {
  const next: BossSaveData = JSON.parse(JSON.stringify(save));
  const def = getBossDef(bossId);
  const tier = def.rewards[difficulty];
  const key = `${bossId}:${difficulty}`;
  const cleanDur = Math.max(1, Math.floor(durationSec));

  next.defeated[bossId][difficulty] = true;
  const prevBest = next.bestTimes[key];
  const isNewBestTime = prevBest === undefined || cleanDur < prevBest;
  if (isNewBestTime) {
    next.bestTimes[key] = cleanDur;
  }

  const alreadyClaimed = next.rewardedKeys.includes(key);
  const grant: BossRewardGrant = {
    currencyGained: 0,
    masteryXpGained: 0,
    unlockedCosmetics: [],
    unlockedTitles: [],
    achievementUnlocked: null,
    notes: [],
    alreadyClaimed,
    isNewBestTime,
  };

  if (alreadyClaimed) {
    grant.notes.push('Replay victory — first-clear rewards already claimed.');
    if (isNewBestTime) {
      grant.notes.push(`New Best Time: ${cleanDur}s`);
    }
  } else {
    next.rewardedKeys.push(key);
    next.currency += tier.currency;
    grant.currencyGained = tier.currency;
    grant.masteryXpGained = tier.masteryXp;
    grant.notes.push(`+${tier.currency} Ink Seals`);
    grant.notes.push(`+${tier.masteryXp} Mastery XP`);

    if (tier.achievement && !next.achievements.includes(tier.achievement)) {
      next.achievements.push(tier.achievement);
      grant.achievementUnlocked = tier.achievement;
      grant.notes.push(`Achievement: ${tier.achievement}`);
    }
    if (tier.cosmeticId && !next.unlockedCosmetics.includes(tier.cosmeticId)) {
      next.unlockedCosmetics.push(tier.cosmeticId);
      grant.unlockedCosmetics.push(tier.cosmeticId);
      grant.notes.push(`Cosmetic: ${tier.cosmeticName ?? tier.cosmeticId}`);
    }
    if (tier.title && !next.titles.includes(tier.title)) {
      next.titles.push(tier.title);
      grant.unlockedTitles.push(tier.title);
      if (!next.equippedTitle) next.equippedTitle = tier.title;
      grant.notes.push(`Title: ${tier.title}`);
    }
  }

  saveBossSave(next);
  return { updatedSave: next, rewardGrant: grant };
}

export function equipBossTitle(save: BossSaveData, title: string | null): BossSaveData {
  const next: BossSaveData = JSON.parse(JSON.stringify(save));
  if (title === null || next.titles.includes(title)) {
    next.equippedTitle = title;
  }
  saveBossSave(next);
  return next;
}

export function countBossDefeats(save: BossSaveData): { done: number; total: number } {
  let done = 0;
  for (const bid of BOSS_IDS) {
    for (const d of BOSS_DIFFICULTIES) {
      if (save.defeated[bid]?.[d]) done += 1;
    }
  }
  return { done, total: BOSS_IDS.length * BOSS_DIFFICULTIES.length };
}
