import { Vec3 } from './types';

export type ObstacleKind =
  | 'rock'
  | 'crate'
  | 'wall'
  | 'pillar'
  | 'stone_cluster'
  | 'bamboo'
  | 'machinery'
  | 'monolith'
  | 'barricade';
export type ObstacleCategory = 'short' | 'medium' | 'tall';

export interface ArenaObstacle {
  id: string;
  kind: ObstacleKind;
  category: ObstacleCategory;
  shape: 'box' | 'circle';
  x: number;
  z: number;
  halfW: number; // for box X half-extent (or radius for circle)
  halfD: number; // for box Z half-extent (or radius for circle)
  radius: number; // used for circle or fast bounding sphere
  height: number;
  seed: number; // deterministic hand-drawn silhouette jitter
  rot?: number; // subtle visual twist for stacked crates
  canJumpOver?: boolean; // derived compatibility flag (true for short & medium)
  destructible?: boolean;
  maxHp?: number;
  hp?: number;
  destroyed?: boolean;
  hitFlashTimer?: number;
}

/**
 * Large continuous open battlefield (35 x 46 = ~1,610 sq units, ~3.8x larger than original).
 * Zero center dividing line, zero territories, wide open combat lanes (>= 5.5u gap between all obstacles).
 */
export const ARENA_OBSTACLES: ArenaObstacle[] = [
  // Ruined walls: tall flanking walls (solid barriers) + medium cover walls (jumpable over)
  {
    id: 'wall_left_low',
    kind: 'wall',
    category: 'tall',
    shape: 'box',
    x: -8.5,
    z: 18.0,
    halfW: 2.6,
    halfD: 0.65,
    radius: 2.75,
    height: 3.15,
    seed: 11,
  },
  {
    id: 'wall_right_mid',
    kind: 'wall',
    category: 'tall',
    shape: 'box',
    x: 8.8,
    z: 28.5,
    halfW: 2.7,
    halfD: 0.65,
    radius: 2.85,
    height: 3.25,
    seed: 23,
  },
  {
    id: 'wall_north_cover',
    kind: 'wall',
    category: 'medium',
    shape: 'box',
    x: -6.5,
    z: 36.5,
    halfW: 2.2,
    halfD: 0.6,
    radius: 2.3,
    height: 1.78,
    seed: 37,
    canJumpOver: true,
  },
  {
    id: 'wall_south_cover',
    kind: 'wall',
    category: 'medium',
    shape: 'box',
    x: 6.8,
    z: 12.2,
    halfW: 2.1,
    halfD: 0.6,
    radius: 2.2,
    height: 1.72,
    seed: 41,
    canJumpOver: true,
  },

  // Tall broken stone pillars (cannot be jumped over)
  {
    id: 'pillar_nw',
    kind: 'pillar',
    category: 'tall',
    shape: 'circle',
    x: -11.5,
    z: 30.0,
    halfW: 0.95,
    halfD: 0.95,
    radius: 0.95,
    height: 6.2,
    seed: 53,
  },
  {
    id: 'pillar_se',
    kind: 'pillar',
    category: 'tall',
    shape: 'circle',
    x: 11.8,
    z: 19.2,
    halfW: 0.95,
    halfD: 0.95,
    radius: 0.95,
    height: 5.5,
    seed: 61,
  },
  {
    id: 'pillar_far_east',
    kind: 'pillar',
    category: 'tall',
    shape: 'circle',
    x: 13.5,
    z: 39.0,
    halfW: 1.0,
    halfD: 1.0,
    radius: 1.0,
    height: 6.8,
    seed: 67,
  },
  {
    id: 'pillar_far_west',
    kind: 'pillar',
    category: 'tall',
    shape: 'circle',
    x: -13.2,
    z: 9.2,
    halfW: 1.0,
    halfD: 1.0,
    radius: 1.0,
    height: 5.9,
    seed: 71,
  },

  // Wooden crates: short (climbable & standable) and medium (jump over, destructible cover)
  {
    id: 'crate_left_pair',
    kind: 'crate',
    category: 'medium',
    shape: 'box',
    x: -12.8,
    z: 23.0,
    halfW: 1.15,
    halfD: 1.05,
    radius: 1.55,
    height: 1.75,
    seed: 79,
    canJumpOver: true,
    destructible: true,
    maxHp: 35,
    hp: 35,
    destroyed: false,
    hitFlashTimer: 0,
  },
  {
    id: 'crate_right_single',
    kind: 'crate',
    category: 'short',
    shape: 'box',
    x: 5.2,
    z: 22.8,
    halfW: 1.05,
    halfD: 1.05,
    radius: 1.48,
    height: 1.18,
    seed: 83,
    canJumpOver: true,
    destructible: true,
    maxHp: 30,
    hp: 30,
    destroyed: false,
    hitFlashTimer: 0,
  },
  {
    id: 'crate_north_east',
    kind: 'crate',
    category: 'medium',
    shape: 'box',
    x: 7.5,
    z: 40.5,
    halfW: 1.1,
    halfD: 1.0,
    radius: 1.5,
    height: 1.7,
    seed: 89,
    canJumpOver: true,
    destructible: true,
    maxHp: 35,
    hp: 35,
    destroyed: false,
    hitFlashTimer: 0,
  },
  {
    id: 'crate_south_west',
    kind: 'crate',
    category: 'short',
    shape: 'box',
    x: -5.4,
    z: 7.5,
    halfW: 1.05,
    halfD: 1.05,
    radius: 1.48,
    height: 1.15,
    seed: 97,
    canJumpOver: true,
    destructible: true,
    maxHp: 30,
    hp: 30,
    destroyed: false,
    hitFlashTimer: 0,
  },

  // Rocks / stone formations: short (climbable), medium (jump over), tall (impassable)
  {
    id: 'rock_mid_left',
    kind: 'rock',
    category: 'medium',
    shape: 'circle',
    x: -3.2,
    z: 26.8,
    halfW: 1.25,
    halfD: 1.25,
    radius: 1.25,
    height: 1.72,
    seed: 101,
    canJumpOver: true,
  },
  {
    id: 'rock_east_boulder',
    kind: 'rock',
    category: 'tall',
    shape: 'circle',
    x: 14.8,
    z: 22.4,
    halfW: 1.5,
    halfD: 1.5,
    radius: 1.5,
    height: 3.15,
    seed: 107,
  },
  {
    id: 'rock_west_small',
    kind: 'stone_cluster',
    category: 'short',
    shape: 'circle',
    x: -14.2,
    z: 15.5,
    halfW: 1.15,
    halfD: 1.15,
    radius: 1.15,
    height: 1.05,
    seed: 113,
    canJumpOver: true,
  },
  {
    id: 'rock_mid_low',
    kind: 'stone_cluster',
    category: 'short',
    shape: 'circle',
    x: 1.8,
    z: 16.5,
    halfW: 0.95,
    halfD: 0.95,
    radius: 0.95,
    height: 0.9,
    seed: 127,
    canJumpOver: true,
  },
  {
    id: 'rock_far_center',
    kind: 'rock',
    category: 'medium',
    shape: 'circle',
    x: 0.5,
    z: 43.2,
    halfW: 1.45,
    halfD: 1.45,
    radius: 1.45,
    height: 1.78,
    seed: 131,
    canJumpOver: true,
  },
];

/**
 * Replaces the live ARENA_OBSTACLES array in-place so every collision,
 * projectile, AI navigation, and renderer caller reads the active battleground.
 */
export function setActiveArenaObstacles(obstacles: ArenaObstacle[]): void {
  ARENA_OBSTACLES.length = 0;
  for (const obs of obstacles) {
    ARENA_OBSTACLES.push({
      ...obs,
      ...(obs.destructible && obs.maxHp !== undefined
        ? { hp: obs.maxHp, destroyed: false, hitFlashTimer: 0 }
        : {}),
    });
  }
}

/**
 * Restores all destructible obstacles at match start/rematch.
 */
export function resetObstacles(): void {
  for (const obs of ARENA_OBSTACLES) {
    if (obs.destructible && obs.maxHp !== undefined) {
      obs.hp = obs.maxHp;
      obs.destroyed = false;
      obs.hitFlashTimer = 0;
    }
  }
}

/**
 * Returns true if (x, z) is within the standable upper footprint of an obstacle.
 */
export function isOverObstacleTop(
  x: number,
  z: number,
  obs: ArenaObstacle,
  fighterRadius: number
): boolean {
  const margin = fighterRadius * 0.55;
  if (obs.shape === 'circle') {
    const dx = x - obs.x;
    const dz = z - obs.z;
    const r = obs.radius + margin;
    return dx * dx + dz * dz <= r * r;
  }
  const closestX = Math.max(obs.x - obs.halfW, Math.min(obs.x + obs.halfW, x));
  const closestZ = Math.max(obs.z - obs.halfD, Math.min(obs.z + obs.halfD, z));
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz <= margin * margin;
}

/**
 * Returns the highest valid standing surface (0 for ground, or top height of a climbable short obstacle)
 * beneath (x, z) that is reachable from vertical position refY.
 */
export function getGroundHeightAt(
  x: number,
  z: number,
  refY: number,
  fighterRadius: number
): number {
  let supportY = 0;
  for (const obs of ARENA_OBSTACLES) {
    if (obs.destroyed || obs.category !== 'short') continue;
    if (obs.height > refY + 0.22) continue;
    if (obs.height > supportY && isOverObstacleTop(x, z, obs, fighterRadius)) {
      supportY = obs.height;
    }
  }
  return supportY;
}

/**
 * Push a circular fighter body smoothly out of all overlapping solid obstacles.
 * - Short obstacles: standable/climbable; skip side push when at/above top surface.
 * - Medium obstacles: jumpable over; skip side push when sufficiently above top, never stand on top.
 * - Tall obstacles: always solid vertical barriers regardless of jump height.
 */
export function resolveFighterObstacleCollisions(
  pos: Vec3,
  fighterRadius: number
): void {
  for (let pass = 0; pass < 2; pass++) {
    for (const obs of ARENA_OBSTACLES) {
      if (obs.destroyed) continue;
      if (obs.category === 'short' && pos.y >= obs.height - 0.18) continue;
      if (obs.category === 'medium' && pos.y >= obs.height - 0.12) continue;

      if (obs.shape === 'circle') {
        const dx = pos.x - obs.x;
        const dz = pos.z - obs.z;
        const minDist = obs.radius + fighterRadius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          if (d < 1e-4) {
            pos.x += minDist;
          } else {
            const push = minDist - d;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
          }
        }
      } else {
        // Circle vs Axis-Aligned Box
        const closestX = Math.max(obs.x - obs.halfW, Math.min(obs.x + obs.halfW, pos.x));
        const closestZ = Math.max(obs.z - obs.halfD, Math.min(obs.z + obs.halfD, pos.z));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const dSq = dx * dx + dz * dz;

        if (dSq < fighterRadius * fighterRadius) {
          const d = Math.sqrt(dSq);
          if (d > 1e-4) {
            const push = fighterRadius - d;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
          } else {
            // Inside box center fallback: eject along shortest axis
            const penX = obs.halfW + fighterRadius - Math.abs(pos.x - obs.x);
            const penZ = obs.halfD + fighterRadius - Math.abs(pos.z - obs.z);
            if (penX < penZ) {
              pos.x += pos.x >= obs.x ? penX : -penX;
            } else {
              pos.z += pos.z >= obs.z ? penZ : -penZ;
            }
          }
        }
      }
    }
  }
}

/**
 * Exact 3D swept ray-segment vs obstacles check.
 * Returns the first hit obstacle and hit point along segment [a -> b], or null.
 * Tunneling-proof even at high projectile speeds!
 */
export function segmentHitObstacle(
  a: Vec3,
  b: Vec3,
  padding = 0.25
): { obstacle: ArenaObstacle; hitPoint: Vec3; t: number } | null {
  let bestT = 2;
  let bestObs: ArenaObstacle | null = null;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;

  for (const obs of ARENA_OBSTACLES) {
    if (obs.destroyed) continue;
    // Fast Y rejection: if projectile stays cleanly above the obstacle top, no hit
    const topY = obs.height + padding * 0.45;
    if (a.y > topY && b.y > topY) continue;

    if (obs.shape === 'circle') {
      const r = obs.radius + padding;
      const fx = a.x - obs.x;
      const fz = a.z - obs.z;
      const A = dx * dx + dz * dz;
      const B = 2 * (fx * dx + fz * dz);
      const C = fx * fx + fz * fz - r * r;

      let hitT = -1;
      if (C <= 0) {
        hitT = 0;
      } else if (A > 1e-6) {
        const disc = B * B - 4 * A * C;
        if (disc >= 0) {
          const t0 = (-B - Math.sqrt(disc)) / (2 * A);
          if (t0 >= 0 && t0 <= 1) hitT = t0;
        }
      }

      if (hitT >= 0 && hitT < bestT) {
        const hy = a.y + dy * hitT;
        if (hy <= topY && hy >= -0.2) {
          bestT = hitT;
          bestObs = obs;
        }
      }
    } else {
      // Slab intersection against expanded 3D AABB
      const minX = obs.x - obs.halfW - padding;
      const maxX = obs.x + obs.halfW + padding;
      const minZ = obs.z - obs.halfD - padding;
      const maxZ = obs.z + obs.halfD + padding;
      const minY = -0.2;
      const maxY = topY;

      let tmin = 0;
      let tmax = 1;

      const axes: Array<[number, number, number, number]> = [
        [a.x, dx, minX, maxX],
        [a.y, dy, minY, maxY],
        [a.z, dz, minZ, maxZ],
      ];

      let missed = false;
      for (const [orig, dir, mn, mx] of axes) {
        if (Math.abs(dir) < 1e-6) {
          if (orig < mn || orig > mx) {
            missed = true;
            break;
          }
        } else {
          let t1 = (mn - orig) / dir;
          let t2 = (mx - orig) / dir;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) {
            missed = true;
            break;
          }
        }
      }

      if (!missed && tmin >= 0 && tmin <= 1 && tmin < bestT) {
        bestT = tmin;
        bestObs = obs;
      }
    }
  }

  if (!bestObs) return null;
  return {
    obstacle: bestObs,
    hitPoint: {
      x: a.x + dx * bestT,
      y: a.y + dy * bestT,
      z: a.z + dz * bestT,
    },
    t: bestT,
  };
}

/**
 * Obstacle avoidance steering vector for AI navigation.
 * Strongly routes around tall & medium obstacles while leaving climbable short obstacles accessible.
 */
export function computeObstacleAvoidance(
  x: number,
  z: number,
  lookAhead = 2.6
): { x: number; z: number } {
  let ax = 0;
  let az = 0;
  for (const obs of ARENA_OBSTACLES) {
    if (obs.destroyed || obs.category === 'short') continue;
    const dx = x - obs.x;
    const dz = z - obs.z;
    const dist = Math.hypot(dx, dz);
    const influence = obs.radius + (obs.category === 'tall' ? lookAhead + 0.6 : lookAhead * 0.85);
    if (dist < influence && dist > 1e-4) {
      const weight = Math.pow(1 - dist / influence, 1.5);
      const strength = obs.category === 'tall' ? 2.5 : 1.75;
      ax += (dx / dist) * weight * strength;
      az += (dz / dist) * weight * strength;
    }
  }
  return { x: ax, z: az };
}

/**
 * Checks whether an AI fighter moving along (dirX, dirZ) has a short (climbable)
 * or medium (jump-over) obstacle directly ahead and should jump.
 * Never returns 'jump' for tall obstacles so AI routes around them instead.
 */
export function getAiObstacleJumpIntent(
  x: number,
  z: number,
  curY: number,
  dirX: number,
  dirZ: number,
  lookAhead = 2.1
): 'short' | 'medium' | null {
  const len = Math.hypot(dirX, dirZ);
  if (len < 0.15) return null;
  const nx = dirX / len;
  const nz = dirZ / len;
  const probeX = x + nx * lookAhead;
  const probeZ = z + nz * lookAhead;

  for (const obs of ARENA_OBSTACLES) {
    if (obs.destroyed || obs.category === 'tall') continue;
    if (obs.category === 'short' && curY >= obs.height - 0.1) continue;
    const pad = obs.category === 'short' ? 0.55 : 0.45;
    if (obs.shape === 'circle') {
      const dist = Math.hypot(probeX - obs.x, probeZ - obs.z);
      if (dist <= obs.radius + pad) return obs.category;
    } else {
      const cx = Math.max(obs.x - obs.halfW, Math.min(obs.x + obs.halfW, probeX));
      const cz = Math.max(obs.z - obs.halfD, Math.min(obs.z + obs.halfD, probeZ));
      if (Math.hypot(probeX - cx, probeZ - cz) <= pad + 0.35) return obs.category;
    }
  }
  return null;
}
