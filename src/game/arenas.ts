import { ArenaObstacle } from './obstacles';

export type ArenaId =
  | 'courtyard'
  | 'bamboo_wilds'
  | 'ruined_fortress'
  | 'inkfall_sanctuary'
  | 'abandoned_workshop';

export interface ArenaHazardConfig {
  id: string;
  name: string;
  interval: number;
  telegraph: number;
  radius: number;
  damage: number;
  spots: Array<{ x: number; z: number }>;
}

export interface ArenaDef {
  id: ArenaId;
  name: string;
  subtitle: string;
  description: string;
  atmosphere: string;
  unlocked: boolean;
  unlockRequirement?: string;
  theme: {
    backdrop: 'mountains' | 'bamboo' | 'fortress' | 'sanctuary' | 'workshop';
    groundPattern: 'cracks' | 'bamboo_leaves' | 'rubble' | 'ink_rings' | 'gears';
    borderStyle: 'posts' | 'bamboo_fence' | 'battlement' | 'lanterns' | 'rails';
  };
  obstacles: ArenaObstacle[];
  hazard?: ArenaHazardConfig;
}

function makeCrate(
  id: string,
  category: 'short' | 'medium',
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  height: number,
  seed: number,
  hp = 32
): ArenaObstacle {
  return {
    id,
    kind: 'crate',
    category,
    shape: 'box',
    x,
    z,
    halfW,
    halfD,
    radius: Math.hypot(halfW, halfD),
    height,
    seed,
    canJumpOver: true,
    destructible: true,
    maxHp: hp,
    hp,
    destroyed: false,
    hitFlashTimer: 0,
  };
}

function makeBox(
  id: string,
  kind: ArenaObstacle['kind'],
  category: ArenaObstacle['category'],
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  height: number,
  seed: number,
  destructible = false,
  hp = 40
): ArenaObstacle {
  return {
    id,
    kind,
    category,
    shape: 'box',
    x,
    z,
    halfW,
    halfD,
    radius: Math.hypot(halfW, halfD),
    height,
    seed,
    canJumpOver: category !== 'tall',
    ...(destructible
      ? {
          destructible: true,
          maxHp: hp,
          hp,
          destroyed: false,
          hitFlashTimer: 0,
        }
      : {}),
  };
}

function makeCircle(
  id: string,
  kind: ArenaObstacle['kind'],
  category: ArenaObstacle['category'],
  x: number,
  z: number,
  radius: number,
  height: number,
  seed: number
): ArenaObstacle {
  return {
    id,
    kind,
    category,
    shape: 'circle',
    x,
    z,
    halfW: radius,
    halfD: radius,
    radius,
    height,
    seed,
    canJumpOver: category !== 'tall',
  };
}

/**
 * Five distinct monochrome battlegrounds.
 * Arena bounds: X in [-17.5, +17.5], Z in [2.0, 48.0].
 * Player spawn: (-1.5, 0, 10.5) · Opponent spawn: (1.5, 0, 37.5).
 * Every layout keeps wide open central combat space and guaranteed clear spawn lanes.
 */
export const ARENAS: Record<ArenaId, ArenaDef> = {
  courtyard: {
    id: 'courtyard',
    name: 'Forgotten Courtyard',
    subtitle: 'Ancient Ruins',
    description:
      'Cracked flagstones surrounded by broken stone pillars and scattered blocks with a wide open central fighting space.',
    atmosphere: 'Quiet stone ruins & weathered pillars',
    unlocked: true,
    theme: {
      backdrop: 'mountains',
      groundPattern: 'cracks',
      borderStyle: 'posts',
    },
    obstacles: [
      makeBox('cy_wall_l', 'wall', 'tall', -8.8, 18.2, 2.5, 0.65, 3.15, 11),
      makeBox('cy_wall_r', 'wall', 'tall', 8.8, 29.8, 2.6, 0.65, 3.25, 23),
      makeBox('cy_wall_n', 'wall', 'medium', -7.2, 36.6, 2.15, 0.6, 1.76, 37),
      makeBox('cy_wall_s', 'wall', 'medium', 7.2, 12.2, 2.05, 0.6, 1.7, 41),
      makeCircle('cy_pillar_nw', 'pillar', 'tall', -11.8, 30.2, 0.95, 6.2, 53),
      makeCircle('cy_pillar_se', 'pillar', 'tall', 11.8, 19.0, 0.95, 5.5, 61),
      makeCircle('cy_pillar_fe', 'pillar', 'tall', 13.5, 39.2, 1.0, 6.8, 67),
      makeCircle('cy_pillar_fw', 'pillar', 'tall', -13.2, 9.2, 1.0, 5.9, 71),
      makeCrate('cy_crate_fl', 'medium', -12.8, 23.0, 1.15, 1.05, 1.75, 79, 35),
      makeCrate('cy_crate_c', 'short', 5.8, 23.2, 1.05, 1.05, 1.12, 83, 30),
      makeCrate('cy_crate_ne', 'medium', 7.8, 41.0, 1.1, 1.0, 1.7, 89, 35),
      makeCrate('cy_crate_sw', 'short', -7.8, 7.6, 1.05, 1.05, 1.1, 97, 30),
      makeCircle('cy_rock_mid', 'rock', 'medium', -4.2, 26.8, 1.2, 1.72, 101),
      makeCircle('cy_rock_e', 'rock', 'tall', 14.8, 22.4, 1.45, 3.15, 107),
      makeCircle('cy_stone_w', 'stone_cluster', 'short', -14.2, 15.5, 1.15, 1.02, 113),
      makeCircle('cy_stone_low', 'stone_cluster', 'short', 2.4, 16.8, 0.92, 0.88, 127),
      makeCircle('cy_rock_far', 'rock', 'medium', 0.5, 43.8, 1.4, 1.76, 131),
    ],
  },

  bamboo_wilds: {
    id: 'bamboo_wilds',
    name: 'Bamboo Wilds',
    subtitle: 'Overgrown Clearing',
    description:
      'A dense forest clearing framed by tall bamboo groves, jumpable fallen stalks, and weathered mossy boulders with sweeping paths.',
    atmosphere: 'Towering stalks & curving forest lanes',
    unlocked: true,
    theme: {
      backdrop: 'bamboo',
      groundPattern: 'bamboo_leaves',
      borderStyle: 'bamboo_fence',
    },
    obstacles: [
      // Fallen bamboo trunks (short standable & medium jumpable)
      makeBox('bw_log_w1', 'bamboo', 'short', -7.4, 21.8, 2.8, 0.55, 0.94, 201),
      makeBox('bw_log_e1', 'bamboo', 'medium', 8.0, 26.2, 2.9, 0.58, 1.62, 211),
      makeBox('bw_log_nw', 'bamboo', 'short', -10.8, 34.4, 2.3, 0.55, 0.92, 223),
      makeBox('bw_log_se', 'bamboo', 'medium', 10.6, 14.2, 2.3, 0.56, 1.6, 229),
      // Bamboo stalk clusters (tall natural cover pillars)
      makeCircle('bw_cl_nw', 'bamboo', 'tall', -13.2, 28.0, 1.05, 7.6, 233),
      makeCircle('bw_cl_ne', 'bamboo', 'tall', 13.6, 33.8, 1.1, 7.9, 239),
      makeCircle('bw_cl_sw', 'bamboo', 'tall', -13.0, 15.2, 1.05, 7.2, 241),
      makeCircle('bw_cl_se', 'bamboo', 'tall', 13.8, 19.6, 1.05, 7.5, 251),
      makeCircle('bw_cl_n', 'bamboo', 'tall', -5.4, 42.6, 0.95, 7.4, 257),
      makeCircle('bw_cl_s', 'bamboo', 'tall', 6.8, 6.4, 0.95, 7.1, 263),
      // Large weathered rocks anchoring clear curving paths
      makeCircle('bw_rock_w', 'rock', 'tall', -14.2, 39.2, 1.45, 3.0, 269),
      makeCircle('bw_rock_e', 'rock', 'medium', 5.2, 19.4, 1.25, 1.68, 271),
      makeCircle('bw_rock_c', 'stone_cluster', 'short', -1.8, 29.5, 1.05, 0.95, 277),
      makeCircle('bw_rock_fe', 'rock', 'tall', 14.8, 9.2, 1.35, 2.9, 281),
      makeCircle('bw_rock_fw', 'stone_cluster', 'short', -6.8, 9.0, 1.0, 0.92, 283),
      makeCircle('bw_rock_mid_n', 'rock', 'medium', 7.2, 39.8, 1.28, 1.72, 293),
    ],
  },

  ruined_fortress: {
    id: 'ruined_fortress',
    name: 'Ruined Fortress',
    subtitle: 'Breached Ramparts',
    description:
      'Shattered rampart walls, flanking stone barricades, and fallen rubble carve three tactical routes across the breached citadel.',
    atmosphere: 'Broken bastions & crossfire lanes',
    unlocked: true,
    theme: {
      backdrop: 'fortress',
      groundPattern: 'rubble',
      borderStyle: 'battlement',
    },
    obstacles: [
      // Outer flanking rampart walls (tall solid cover)
      makeBox('rf_wall_wl', 'wall', 'tall', -11.4, 24.5, 0.85, 3.2, 3.85, 307),
      makeBox('rf_wall_er', 'wall', 'tall', 11.4, 24.5, 0.85, 3.2, 3.85, 311),
      // Breached gate walls flanking north and south lanes (tall, wide central opening)
      makeBox('rf_gate_nw', 'wall', 'tall', -8.8, 33.4, 2.9, 0.72, 3.3, 313),
      makeBox('rf_gate_ne', 'wall', 'tall', 9.2, 33.4, 2.6, 0.72, 3.3, 317),
      makeBox('rf_gate_sw', 'wall', 'tall', -9.2, 15.8, 2.6, 0.72, 3.2, 331),
      makeBox('rf_gate_se', 'wall', 'tall', 8.8, 15.8, 2.9, 0.72, 3.2, 337),
      // Low jumpable barricades guarding flank approaches (destructible!)
      makeBox('rf_bar_c1', 'barricade', 'medium', -4.2, 21.8, 1.85, 0.55, 1.65, 347, true, 40),
      makeBox('rf_bar_c2', 'barricade', 'medium', 4.2, 27.6, 1.85, 0.55, 1.65, 349, true, 40),
      makeBox('rf_bar_s', 'barricade', 'short', 0.2, 18.2, 1.55, 0.52, 0.98, 353, true, 35),
      makeBox('rf_bar_n', 'barricade', 'short', -0.2, 31.2, 1.55, 0.52, 0.98, 359, true, 35),
      // Corner rubble & collapsed tower debris
      makeCircle('rf_rub_nw', 'stone_cluster', 'short', -13.8, 41.2, 1.25, 1.04, 367),
      makeCircle('rf_rub_ne', 'rock', 'tall', 14.0, 41.0, 1.45, 3.4, 373),
      makeCircle('rf_rub_sw', 'rock', 'tall', -14.0, 8.2, 1.45, 3.3, 379),
      makeCircle('rf_rub_se', 'stone_cluster', 'short', 13.8, 8.6, 1.2, 1.02, 383),
      makeCrate('rf_crate_w', 'medium', -5.4, 41.4, 1.05, 1.05, 1.68, 389, 34),
      makeCrate('rf_crate_e', 'medium', 5.8, 7.6, 1.05, 1.05, 1.68, 397, 34),
    ],
  },

  inkfall_sanctuary: {
    id: 'inkfall_sanctuary',
    name: 'Inkfall Sanctuary',
    subtitle: 'Ritual Grounds',
    description:
      'A mystic hall of tall carved monoliths, runic ink floor circles, and stepped platforms. Periodic telegraphed Ink Surges ripple along the outer flanks.',
    atmosphere: 'Runic monoliths & drifting ink seals',
    unlocked: true,
    theme: {
      backdrop: 'sanctuary',
      groundPattern: 'ink_rings',
      borderStyle: 'lanterns',
    },
    hazard: {
      id: 'ink_surge',
      name: 'Ink Surge',
      interval: 12.5,
      telegraph: 2.3,
      radius: 3.1,
      damage: 10,
      spots: [
        { x: -7.5, z: 24.5 },
        { x: 7.5, z: 24.5 },
      ],
    },
    obstacles: [
      // Four grand ritual monoliths framing a clean central diamond court
      makeCircle('is_mono_nw', 'monolith', 'tall', -10.8, 32.8, 1.08, 6.8, 401),
      makeCircle('is_mono_ne', 'monolith', 'tall', 10.8, 32.8, 1.08, 6.8, 409),
      makeCircle('is_mono_sw', 'monolith', 'tall', -10.8, 16.4, 1.08, 6.5, 419),
      makeCircle('is_mono_se', 'monolith', 'tall', 10.8, 16.4, 1.08, 6.5, 421),
      // Climbable stepped altar platforms on west/east edges and near mid-lines
      makeBox('is_plat_w', 'stone_cluster', 'short', -13.2, 24.5, 1.85, 1.85, 0.96, 431),
      makeBox('is_plat_e', 'stone_cluster', 'short', 13.2, 24.5, 1.85, 1.85, 0.96, 433),
      makeBox('is_plat_n', 'wall', 'short', 0.0, 29.8, 2.0, 0.85, 0.92, 439),
      makeBox('is_plat_s', 'wall', 'short', 0.0, 19.2, 2.0, 0.85, 0.92, 443),
      // Jumpable outer sanctum barrier stones
      makeBox('is_ward_nw', 'monolith', 'medium', -6.8, 39.2, 1.65, 0.62, 1.72, 449),
      makeBox('is_ward_ne', 'monolith', 'medium', 7.2, 39.2, 1.65, 0.62, 1.72, 457),
      makeBox('is_ward_sw', 'monolith', 'medium', -7.2, 9.6, 1.65, 0.62, 1.72, 461),
      makeBox('is_ward_se', 'monolith', 'medium', 6.8, 9.6, 1.65, 0.62, 1.72, 463),
      // Tall outer sanctum spires
      makeCircle('is_spire_fe', 'pillar', 'tall', 14.8, 39.6, 0.92, 7.2, 467),
      makeCircle('is_spire_fw', 'pillar', 'tall', -14.8, 9.4, 0.92, 7.2, 479),
    ],
  },

  abandoned_workshop: {
    id: 'abandoned_workshop',
    name: 'Abandoned Workshop',
    subtitle: 'Forgotten Foundry',
    description:
      'Stalled ink-press machinery, riveted steel beams, destructible supply crates, and wide assembly lanes built for aggressive angles.',
    atmosphere: 'Rusted gearwork & destructible cover',
    unlocked: true,
    theme: {
      backdrop: 'workshop',
      groundPattern: 'gears',
      borderStyle: 'rails',
    },
    obstacles: [
      // Heavy stalled machinery blocks (tall solid cover)
      makeBox('aw_mach_wl', 'machinery', 'tall', -10.5, 22.8, 2.1, 1.5, 3.2, 503),
      makeBox('aw_mach_er', 'machinery', 'tall', 10.5, 26.8, 2.1, 1.5, 3.2, 509),
      makeBox('aw_mach_ne', 'machinery', 'tall', 11.8, 38.2, 1.9, 1.35, 3.1, 521),
      makeBox('aw_mach_sw', 'machinery', 'tall', -11.8, 10.6, 1.9, 1.35, 3.1, 523),
      // Medium mechanical consoles (jumpable over)
      makeBox('aw_cons_n', 'machinery', 'medium', -6.8, 32.8, 1.95, 0.72, 1.66, 541),
      makeBox('aw_cons_s', 'machinery', 'medium', 6.8, 16.2, 1.95, 0.72, 1.66, 547),
      // Destructible wooden supply crates scattered across open lanes
      makeCrate('aw_crate_c1', 'short', -3.6, 20.6, 1.05, 1.05, 1.1, 557, 28),
      makeCrate('aw_crate_c2', 'short', 3.6, 28.4, 1.05, 1.05, 1.1, 563, 28),
      makeCrate('aw_crate_w', 'medium', -13.2, 32.4, 1.12, 1.05, 1.72, 569, 34),
      makeCrate('aw_crate_e', 'medium', 13.2, 16.4, 1.12, 1.05, 1.72, 571, 34),
      makeCrate('aw_crate_fn', 'short', 5.2, 41.6, 1.08, 1.05, 1.14, 577, 30),
      makeCrate('aw_crate_fs', 'short', -6.2, 7.6, 1.08, 1.05, 1.14, 587, 30),
      // Riveted iron support pillars
      makeCircle('aw_pil_nw', 'pillar', 'tall', -14.2, 39.8, 0.88, 6.8, 593),
      makeCircle('aw_pil_se', 'pillar', 'tall', 14.2, 9.2, 0.88, 6.8, 599),
      // Low floor gears / debris platforms (climbable)
      makeCircle('aw_gear_mid', 'stone_cluster', 'short', 0.2, 24.5, 1.18, 0.84, 601),
    ],
  },
};

export const ARENA_LIST: ArenaDef[] = [
  ARENAS.courtyard,
  ARENAS.bamboo_wilds,
  ARENAS.ruined_fortress,
  ARENAS.inkfall_sanctuary,
  ARENAS.abandoned_workshop,
];

export const ARENA_IDS: ArenaId[] = ARENA_LIST.map((a) => a.id);

export function getArenaDef(id: ArenaId): ArenaDef {
  return ARENAS[id] ?? ARENAS.courtyard;
}

export function cloneArenaObstacles(id: ArenaId): ArenaObstacle[] {
  const def = getArenaDef(id);
  return def.obstacles.map((o) => ({
    ...o,
    ...(o.destructible && o.maxHp !== undefined
      ? { hp: o.maxHp, destroyed: false, hitFlashTimer: 0 }
      : {}),
  }));
}

export function buildArenaRotation(count: number, startArena?: ArenaId): ArenaId[] {
  const pool = [...ARENA_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (startArena && pool.includes(startArena)) {
    const rest = pool.filter((id) => id !== startArena);
    return [startArena, ...rest].slice(0, count);
  }
  const out: ArenaId[] = [];
  for (let i = 0; i < count; i++) {
    out.push(pool[i % pool.length]);
  }
  return out;
}
