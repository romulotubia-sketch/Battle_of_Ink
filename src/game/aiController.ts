import {
  ARENA_HALF_WIDTH,
  ARENA_Z_MAX,
  ARENA_Z_MIN,
  CHARACTERS,
  MAX_ULT_CHARGE,
} from './characters';
import { getEquippedSkillDefs, getSkillVariationDef, getUltimateVariationDef } from './progression';
import { computeObstacleAvoidance, getAiObstacleJumpIntent, segmentHitObstacle } from './obstacles';
import { recognizeCharacterSkill } from './patternRecognizer';
import {
  ArenaBarrier,
  DecoyEntity,
  Difficulty,
  DrawLaunchPayload,
  FighterState,
  InAirDrawingPreview,
  PlayerInputState,
  Projectile,
  SkillDef,
  SpecialPatternId,
  Vec2,
  Vec3,
} from './types';

interface PendingAiCast {
  rawPoints: Vec2[];
  inkCost: number;
  targetPos: Vec3;
  elapsed: number;
  duration: number;
}

interface AiConfig {
  thinkIntervalMin: number;
  thinkIntervalMax: number;
  interceptChance: number;
  dodgeChance: number;
  specialChance: number;
  ultChance: number;
  decoyFooledChance: number;
  strafeRate: number;
  aggression: number;
  inkReserveThreshold: number;
  preferredRangeMin: number;
  preferredRangeMax: number;
}

const AI_CONFIGS: Record<Difficulty, AiConfig> = {
  easy: {
    thinkIntervalMin: 0.72,
    thinkIntervalMax: 1.15,
    interceptChance: 0.34,
    dodgeChance: 0.28,
    specialChance: 0.22,
    ultChance: 0.35,
    decoyFooledChance: 0.78,
    strafeRate: 0.72,
    aggression: 0.48,
    inkReserveThreshold: 14,
    preferredRangeMin: 16,
    preferredRangeMax: 29,
  },
  normal: {
    thinkIntervalMin: 0.38,
    thinkIntervalMax: 0.64,
    interceptChance: 0.68,
    dodgeChance: 0.56,
    specialChance: 0.46,
    ultChance: 0.65,
    decoyFooledChance: 0.58,
    strafeRate: 1.0,
    aggression: 0.7,
    inkReserveThreshold: 22,
    preferredRangeMin: 14,
    preferredRangeMax: 26,
  },
  hard: {
    thinkIntervalMin: 0.18,
    thinkIntervalMax: 0.32,
    interceptChance: 0.9,
    dodgeChance: 0.8,
    specialChance: 0.68,
    ultChance: 0.88,
    decoyFooledChance: 0.36,
    strafeRate: 1.2,
    aggression: 0.84,
    inkReserveThreshold: 26,
    preferredRangeMin: 12,
    preferredRangeMax: 24,
  },
};

const CANVAS_REF = 260;

function wobble(v: number, amt: number): number {
  return v + (Math.random() - 0.5) * amt;
}

function generateSkillStroke(pattern: SpecialPatternId, scale: number): Vec2[] {
  const cx = CANVAS_REF * 0.5;
  const cy = CANVAS_REF * 0.5;
  const r = Math.max(40, Math.min(82, scale));
  const pts: Vec2[] = [];

  if (pattern === 'box') {
    const hw = r * 0.92;
    const hh = r * 0.78;
    const corners = [
      { x: cx - hw, y: cy - hh },
      { x: cx + hw, y: cy - hh },
      { x: cx + hw, y: cy + hh },
      { x: cx - hw, y: cy + hh },
      { x: cx - hw, y: cy - hh },
    ];
    for (let i = 0; i < 4; i++) {
      for (let s = 0; s < 10; s++) {
        const t = s / 10;
        pts.push({
          x: wobble(corners[i].x + (corners[i + 1].x - corners[i].x) * t, 1.5),
          y: wobble(corners[i].y + (corners[i + 1].y - corners[i].y) * t, 1.5),
        });
      }
    }
    pts.push({ ...corners[0] });
  } else if (pattern === 'diamond') {
    const corners = [
      { x: cx, y: cy - r * 0.95 },
      { x: cx + r * 0.92, y: cy },
      { x: cx, y: cy + r * 0.95 },
      { x: cx - r * 0.92, y: cy },
      { x: cx, y: cy - r * 0.95 },
    ];
    for (let i = 0; i < 4; i++) {
      for (let s = 0; s < 10; s++) {
        const t = s / 10;
        pts.push({
          x: wobble(corners[i].x + (corners[i + 1].x - corners[i].x) * t, 1.4),
          y: wobble(corners[i].y + (corners[i + 1].y - corners[i].y) * t, 1.4),
        });
      }
    }
    pts.push({ ...corners[0] });
  } else if (pattern === 'vshape') {
    const anchors = [
      { x: cx - r * 0.85, y: cy - r * 0.8 },
      { x: cx, y: cy + r * 0.85 },
      { x: cx + r * 0.85, y: cy - r * 0.8 },
    ];
    for (let i = 0; i < 2; i++) {
      for (let s = 0; s < 14; s++) {
        const t = s / 14;
        pts.push({
          x: wobble(anchors[i].x + (anchors[i + 1].x - anchors[i].x) * t, 1.2),
          y: wobble(anchors[i].y + (anchors[i + 1].y - anchors[i].y) * t, 1.2),
        });
      }
    }
    pts.push({ ...anchors[2] });
  } else if (pattern === 'caret') {
    const anchors = [
      { x: cx - r * 0.85, y: cy + r * 0.8 },
      { x: cx, y: cy - r * 0.85 },
      { x: cx + r * 0.85, y: cy + r * 0.8 },
    ];
    for (let i = 0; i < 2; i++) {
      for (let s = 0; s < 14; s++) {
        const t = s / 14;
        pts.push({
          x: wobble(anchors[i].x + (anchors[i + 1].x - anchors[i].x) * t, 1.2),
          y: wobble(anchors[i].y + (anchors[i + 1].y - anchors[i].y) * t, 1.2),
        });
      }
    }
    pts.push({ ...anchors[2] });
  } else if (pattern === 'triangle') {
    const corners = [
      { x: cx, y: cy - r * 0.95 },
      { x: cx + r * 0.92, y: cy + r * 0.75 },
      { x: cx - r * 0.92, y: cy + r * 0.75 },
      { x: cx, y: cy - r * 0.95 },
    ];
    for (let i = 0; i < 3; i++) {
      for (let s = 0; s < 12; s++) {
        const t = s / 12;
        pts.push({
          x: wobble(corners[i].x + (corners[i + 1].x - corners[i].x) * t, 1.4),
          y: wobble(corners[i].y + (corners[i + 1].y - corners[i].y) * t, 1.4),
        });
      }
    }
    pts.push({ ...corners[0] });
  } else if (pattern === 'circle') {
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      pts.push({
        x: wobble(cx + Math.cos(a) * r * 0.85, 1.3),
        y: wobble(cy + Math.sin(a) * r * 0.85, 1.3),
      });
    }
  } else if (pattern === 'spiral') {
    const steps = 54;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 4.2;
      const rr = (0.14 + 0.86 * t) * r * 0.92;
      pts.push({
        x: cx + Math.cos(a) * rr,
        y: cy + Math.sin(a) * rr,
      });
    }
  } else {
    const anchors = [
      { x: cx - r * 0.88, y: cy - r * 0.78 },
      { x: cx + r * 0.88, y: cy - r * 0.78 },
      { x: cx - r * 0.88, y: cy + r * 0.78 },
      { x: cx + r * 0.88, y: cy + r * 0.78 },
    ];
    for (let i = 0; i < 3; i++) {
      for (let s = 0; s < 10; s++) {
        const t = s / 10;
        pts.push({
          x: wobble(anchors[i].x + (anchors[i + 1].x - anchors[i].x) * t, 1.2),
          y: wobble(anchors[i].y + (anchors[i + 1].y - anchors[i].y) * t, 1.2),
        });
      }
    }
    pts.push({ ...anchors[3] });
  }
  return pts;
}

function generateFreehandStroke(
  targetInkCost: number,
  style: 'slash' | 'wave' | 'spear' | 'arc'
): Vec2[] {
  const cx = CANVAS_REF * 0.5;
  const cy = CANVAS_REF * 0.5;
  const size = Math.max(24, Math.min(92, targetInkCost * 1.65));
  const pts: Vec2[] = [];
  const steps = Math.max(10, Math.min(34, Math.round(targetInkCost * 0.65)));

  if (style === 'slash') {
    const angle = (Math.random() - 0.5) * 1.3;
    const dx = Math.cos(angle) * size;
    const dy = Math.sin(angle) * size;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps - 0.5;
      pts.push({
        x: wobble(cx + dx * t, 2.5),
        y: wobble(cy + dy * t + Math.sin(t * Math.PI * 2) * 8, 2.5),
      });
    }
  } else if (style === 'wave') {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push({
        x: wobble(cx + (t - 0.5) * size * 1.4, 2.2),
        y: wobble(cy + Math.sin(t * Math.PI * 2.5) * (size * 0.28), 2.2),
      });
    }
  } else if (style === 'spear') {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (t < 0.7) {
        const k = t / 0.7;
        pts.push({ x: wobble(cx + (k - 0.5) * size, 1.8), y: wobble(cy, 1.8) });
      } else {
        const k = (t - 0.7) / 0.3;
        pts.push({
          x: wobble(cx + 0.5 * size - k * size * 0.35, 1.8),
          y: wobble(cy + Math.sin(k * Math.PI) * size * 0.25, 1.8),
        });
      }
    }
  } else {
    const startA = -Math.PI * 0.7 + Math.random() * 0.5;
    const sweep = Math.PI * 1.1;
    for (let i = 0; i <= steps; i++) {
      const a = startA + (i / steps) * sweep;
      pts.push({
        x: wobble(cx + Math.cos(a) * size * 0.6, 2.0),
        y: wobble(cy + Math.sin(a) * size * 0.45, 2.0),
      });
    }
  }
  return pts;
}

export class AdaptiveAI {
  private difficulty: Difficulty = 'normal';
  private thinkTimer = 0.55;
  private strafeDir = 1;
  private strafeTimer = 1.6;
  private lastPos = { x: 0, z: 0 };
  private stuckTimer = 0;

  private playerShotCount = 0;
  private playerAvgInkSpent = 24;
  private playerDashLeftCount = 0;
  private playerDashRightCount = 0;

  private pendingCast: PendingAiCast | null = null;
  private visibleReactionCooldown = 0;

  public setDifficulty(diff: Difficulty): void {
    this.difficulty = diff;
  }

  public reset(): void {
    this.thinkTimer = 0.5;
    this.strafeDir = Math.random() > 0.5 ? 1 : -1;
    this.strafeTimer = 1.2 + Math.random() * 1.4;
    this.lastPos = { x: 0, z: 38 };
    this.stuckTimer = 0;
    this.playerShotCount = 0;
    this.playerAvgInkSpent = 24;
    this.playerDashLeftCount = 0;
    this.playerDashRightCount = 0;
    this.pendingCast = null;
    this.visibleReactionCooldown = 0;
  }

  public isDrawing(): boolean {
    return this.pendingCast !== null;
  }

  public cancelPendingCast(onPreviewClear?: () => void): void {
    if (this.pendingCast) {
      this.pendingCast = null;
      onPreviewClear?.();
    }
  }

  public observePlayerCast(inkCost: number): void {
    this.playerShotCount++;
    const alpha = Math.min(0.4, 1 / this.playerShotCount);
    this.playerAvgInkSpent = this.playerAvgInkSpent * (1 - alpha) + inkCost * alpha;
  }

  public observePlayerDash(dirX: number): void {
    if (dirX < -0.2) this.playerDashLeftCount++;
    else if (dirX > 0.2) this.playerDashRightCount++;
  }

  public update(
    dt: number,
    ai: FighterState,
    player: FighterState,
    projectiles: Projectile[],
    barriers: ArenaBarrier[],
    decoys: DecoyEntity[],
    launchSpell: (payload: DrawLaunchPayload, overrideTargetPos?: Vec3) => void,
    triggerUltimate: () => boolean,
    playerPreview: InAirDrawingPreview | null = null,
    onPreviewUpdate?: (rawPoints: Vec2[], canvasWidth: number, canvasHeight: number, progress: number) => void,
    onPreviewClear?: () => void
  ): PlayerInputState {
    const cfg = AI_CONFIGS[this.difficulty];
    const charDef = CHARACTERS[ai.characterId];
    const aiEquippedSkills = getEquippedSkillDefs(ai.characterId, ai.skillVariations);
    const playerEquippedSkills = getEquippedSkillDefs(player.characterId, player.skillVariations);
    this.visibleReactionCooldown = Math.max(0, this.visibleReactionCooldown - dt);

    // Advance any active progressive AI drawing telegraph
    if (this.pendingCast) {
      if (ai.attackLockTimer > 0 || ai.ink < 4) {
        this.pendingCast = null;
        onPreviewClear?.();
      } else {
        this.pendingCast.elapsed += dt;
        const progress = Math.min(1, this.pendingCast.elapsed / Math.max(0.12, this.pendingCast.duration));
        const visibleCount = Math.max(2, Math.round(this.pendingCast.rawPoints.length * progress));
        const partial = this.pendingCast.rawPoints.slice(0, visibleCount);
        onPreviewUpdate?.(partial, CANVAS_REF, CANVAS_REF, progress);

        if (progress >= 1) {
          const finished = this.pendingCast;
          this.pendingCast = null;
          launchSpell(
            {
              rawPoints: finished.rawPoints,
              canvasWidth: CANVAS_REF,
              canvasHeight: CANVAS_REF,
              inkCost: finished.inkCost,
            },
            finished.targetPos
          );
        }
      }
    }

    const startSketch = (
      rawPoints: Vec2[],
      inkCost: number,
      targetPos: Vec3,
      urgent = false
    ) => {
      // Scale drawing time naturally by stroke size and difficulty so opponent sees it form!
      const baseDur =
        this.difficulty === 'hard'
          ? 0.24
          : this.difficulty === 'normal'
          ? 0.36
          : 0.52;
      const lenBonus = Math.min(0.24, inkCost * 0.005);
      const duration = Math.max(0.18, (baseDur + lenBonus) * (urgent ? 0.72 : 1.0));
      this.pendingCast = {
        rawPoints,
        inkCost,
        targetPos: { ...targetPos },
        elapsed: 0.02,
        duration,
      };
      const initCount = Math.max(2, Math.round(rawPoints.length * (0.02 / duration)));
      onPreviewUpdate?.(rawPoints.slice(0, initCount), CANVAS_REF, CANVAS_REF, 0.02 / duration);
    };

    // Check if stuck on an obstacle corner and flip strafe
    const movedSince = Math.hypot(ai.pos.x - this.lastPos.x, ai.pos.z - this.lastPos.z);
    if (movedSince < dt * 1.1 && ai.citadelTimer <= 0) {
      this.stuckTimer += dt;
      if (this.stuckTimer > 0.45) {
        this.strafeDir = -this.strafeDir;
        this.strafeTimer = 1.1;
        this.stuckTimer = 0;
      }
    } else {
      this.stuckTimer = Math.max(0, this.stuckTimer - dt * 2);
    }
    this.lastPos = { x: ai.pos.x, z: ai.pos.z };

    // Choose target: player's Afterimage decoy can distract the AI!
    const playerDecoy = decoys.find((d) => d.owner === 'player');
    const aimTargetPos: Vec3 =
      playerDecoy && Math.random() < cfg.decoyFooledChance ? playerDecoy.pos : player.pos;

    const toPx = player.pos.x - ai.pos.x;
    const toPz = player.pos.z - ai.pos.z;
    const distToPlayer = Math.max(0.01, Math.hypot(toPx, toPz));
    const dirX = toPx / distToPlayer;
    const dirZ = toPz / distToPlayer;
    const perpX = -dirZ;
    const perpZ = dirX;

    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeTimer = 1.0 + Math.random() * 1.8;
      this.strafeDir = Math.random() > 0.5 ? 1 : -1;
    }

    const losBlocked =
      segmentHitObstacle(
        { x: ai.pos.x, y: ai.pos.y + 1.4, z: ai.pos.z },
        { x: player.pos.x, y: player.pos.y + 1.4, z: player.pos.z },
        0.18
      ) !== null;

    // Avoid wasting ordinary shots straight into own Aegis/Reflective Wall
    const ownWall = barriers.find(
      (b) => b.owner === 'opponent' && (b.kind === 'aegis_wall' || b.kind === 'reflective_wall')
    );
    let ownWallBlocking = false;
    if (ownWall) {
      const toW = (ownWall.x - ai.pos.x) * dirX + (ownWall.z - ai.pos.z) * dirZ;
      if (toW > 0.2 && toW < 6.5) ownWallBlocking = true;
    }

    let radial = 0;
    const minRange = player.ink > 65 ? cfg.preferredRangeMin + 5 : cfg.preferredRangeMin;
    const maxRange = player.ink < 22 ? cfg.preferredRangeMax - 5 : cfg.preferredRangeMax;
    if (distToPlayer > maxRange) radial = 0.85;
    else if (distToPlayer < minRange) radial = -0.82;
    else if (ai.ink < 22 && this.difficulty !== 'easy') radial = -0.5;

    const strafeBoost = losBlocked || ownWallBlocking ? 1.35 : 0.72;
    let moveX = dirX * radial + perpX * this.strafeDir * cfg.strafeRate * strafeBoost;
    let moveZ = dirZ * radial + perpZ * this.strafeDir * cfg.strafeRate * strafeBoost;

    const margin = 3.2;
    if (ai.pos.x > ARENA_HALF_WIDTH - margin) moveX -= 1.2;
    if (ai.pos.x < -ARENA_HALF_WIDTH + margin) moveX += 1.2;
    if (ai.pos.z > ARENA_Z_MAX - margin) moveZ -= 1.2;
    if (ai.pos.z < ARENA_Z_MIN + margin) moveZ += 1.2;

    const avoid = computeObstacleAvoidance(ai.pos.x, ai.pos.z, 2.8);
    moveX += avoid.x;
    moveZ += avoid.z;

    let dashJustPressed = false;
    let jumpJustPressed = false;

    // Detect incoming threats
    let urgentThreat: Projectile | null = null;
    let soonestTime = Infinity;
    for (const p of projectiles) {
      if (p.owner !== 'player') continue;
      const vSq = p.vel.x * p.vel.x + p.vel.z * p.vel.z;
      if (vSq < 1) continue;
      const tti = ((ai.pos.x - p.pos.x) * p.vel.x + (ai.pos.z - p.pos.z) * p.vel.z) / vSq;
      if (tti > 0 && tti < 1.15) {
        const missDist = Math.hypot(
          ai.pos.x - (p.pos.x + p.vel.x * tti),
          ai.pos.z - (p.pos.z + p.vel.z * tti)
        );
        if (missDist < p.hitRadius + 1.5 && tti < soonestTime) {
          soonestTime = tti;
          urgentThreat = p;
        }
      }
    }

    if (urgentThreat && soonestTime < 0.55) {
      const vLen = Math.max(0.01, Math.hypot(urgentThreat.vel.x, urgentThreat.vel.z));
      const pPerpX = -urgentThreat.vel.z / vLen;
      const pPerpZ = urgentThreat.vel.x / vLen;
      const side =
        (ai.pos.x - urgentThreat.pos.x) * pPerpX + (ai.pos.z - urgentThreat.pos.z) * pPerpZ;
      const dodgeSign = side >= 0 ? 1 : -1;
      moveX = pPerpX * dodgeSign * 1.4 + avoid.x * 0.5;
      moveZ = pPerpZ * dodgeSign * 1.4 + avoid.z * 0.5;

      if (Math.random() < cfg.dodgeChance * dt * 6.5) {
        if (urgentThreat.pos.y < 1.65 && ai.isGrounded && Math.random() < 0.36) {
          jumpJustPressed = true;
        } else if (ai.dashCooldown <= 0 && ai.anchorTimer <= 0 && ai.citadelTimer <= 0) {
          dashJustPressed = true;
        } else if (ai.isGrounded) {
          jumpJustPressed = true;
        }
      }
    }

    // Smart obstacle traversal: climb short obstacles or hop over medium ones along movement direction
    if (!jumpJustPressed && ai.isGrounded && ai.citadelTimer <= 0) {
      const obsIntent = getAiObstacleJumpIntent(ai.pos.x, ai.pos.z, ai.pos.y, moveX, moveZ, 2.05);
      if (obsIntent === 'short' && Math.random() < dt * 4.2) {
        jumpJustPressed = true;
      } else if (obsIntent === 'medium' && (losBlocked || this.stuckTimer > 0.15) && Math.random() < dt * 3.4) {
        jumpJustPressed = true;
      }
    }

    // Observe ONLY the player's visible unfinished in-air drawing (never hidden ink or cooldowns!)
    let visibleThreatBig = false;
    let visibleMatchedSkill: SkillDef | null = null;
    if (playerPreview && playerPreview.rawPoints.length >= 10) {
      let visLen = 0;
      const pts = playerPreview.rawPoints;
      for (let i = 1; i < pts.length; i++) {
        visLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      }
      const normLen = visLen / Math.max(120, Math.min(playerPreview.canvasWidth, playerPreview.canvasHeight));
      visibleThreatBig = normLen >= 0.65;

      // Pattern recognition only activates once enough of the stroke shape is visibly sketched
      if (pts.length >= 18) {
        visibleMatchedSkill = recognizeCharacterSkill(pts, playerEquippedSkills);
      }

      // Subtle preemptive strafing while opponent is clearly sketching a large/skill spell
      if ((visibleThreatBig || visibleMatchedSkill) && this.difficulty !== 'easy') {
        moveX += perpX * this.strafeDir * 0.42;
        moveZ += perpZ * this.strafeDir * 0.42;
      }
    }

    // Tactical casting decisions (AI obeys the same cooldowns, ink costs, and attack locks)
    this.thinkTimer -= dt;
    if (
      !this.pendingCast &&
      this.visibleReactionCooldown <= 0 &&
      (visibleThreatBig || visibleMatchedSkill) &&
      ai.attackLockTimer <= 0 &&
      !urgentThreat
    ) {
      const reactProb =
        this.difficulty === 'hard' ? 0.72 : this.difficulty === 'normal' ? 0.46 : 0.2;
      if (Math.random() < reactProb * dt * 3.5) {
        this.visibleReactionCooldown = this.difficulty === 'hard' ? 1.15 : 1.75;
        const inkMult = ai.passiveVariation === 'efficient_casting' ? 0.85 : 1.0;
        // Prefer a defensive barrier / decoy / deflection against a visible incoming heavy or skill cast
        const reactivePool = aiEquippedSkills.filter((sk) => {
          const eqId = ai.skillVariations[sk.slot];
          if (ai.skillCooldowns[sk.slot] > 0) return false;
          const eqDef = getSkillVariationDef(ai.characterId, sk.slot, eqId);
          if (ai.ink < Math.round(eqDef.minInk * inkMult)) return false;
          return (
            eqId === 'aegis_wall' ||
            eqId === 'reflective_wall' ||
            eqId === 'afterimage' ||
            eqId === 'mirror_mirage' ||
            eqId === 'gravity_well' ||
            eqId === 'repulse_field' ||
            eqId === 'ground_anchor' ||
            eqId === 'iron_brace' ||
            eqId === 'mirage_curtain' ||
            eqId === 'prism_veil' ||
            eqId === 'swap_veil' ||
            eqId === 'mirror_dash' ||
            eqId === 'stasis_seal' ||
            eqId === 'time_bubble' ||
            eqId === 'tripwire_shot' ||
            eqId === 'snare_mine_wire' ||
            eqId === 'gale_push' ||
            eqId === 'shear_gust' ||
            eqId === 'cyclone_ring' ||
            eqId === 'eye_vortex' ||
            eqId === 'shield_bash' ||
            eqId === 'iron_parry' ||
            eqId === 'war_cry' ||
            eqId === 'ram_vanguard' ||
            eqId === 'rally_stand' ||
            eqId === 'thorn_guard' ||
            eqId === 'sonic_pulse' ||
            eqId === 'bass_wave' ||
            eqId === 'harmonic_mute' ||
            eqId === 'dissonant_ring' ||
            eqId === 'flank_order' ||
            eqId === 'cross_wire' ||
            eqId === 'banner_mark' ||
            eqId === 'taunt_totem' ||
            eqId === 'phase_step' ||
            eqId === 'aegis_spirit' ||
            eqId === 'ancestral_ward' ||
            eqId === 'spirit_surge' ||
            eqId === 'riptide_pull' ||
            eqId === 'whirlpool_pull' ||
            eqId === 'splash_trail' ||
            eqId === 'tidal_barrier' ||
            eqId === 'spring_mine' ||
            eqId === 'cluster_mine' ||
            eqId === 'auto_shield' ||
            eqId === 'overclock_node' ||
            eqId === 'acid_vial' ||
            eqId === 'acid_stream' ||
            eqId === 'adhesive_gel' ||
            eqId === 'cluster_vial' ||
            eqId === 'dawn_ward' ||
            eqId === 'sun_pane' ||
            eqId === 'flash_flare' ||
            eqId === 'nova_flash' ||
            eqId === 'orbiting_mote' ||
            eqId === 'orbit_guard' ||
            eqId === 'constellation_link' ||
            eqId === 'bounce_bomb' ||
            eqId === 'snap_trap' ||
            eqId === 'twin_snap' ||
            eqId === 'blink_toss' ||
            eqId === 'lullaby_mist' ||
            eqId === 'sleep_wave' ||
            eqId === 'dream_snare'
          );
        });
        if (reactivePool.length > 0 && Math.random() < 0.6) {
          const pick = reactivePool[Math.floor(Math.random() * reactivePool.length)];
          const eqDef = getSkillVariationDef(ai.characterId, pick.slot, ai.skillVariations[pick.slot]);
          const req = Math.round(eqDef.minInk * inkMult);
          startSketch(
            generateSkillStroke(pick.pattern, 58),
            Math.max(req, Math.min(Math.floor(ai.ink), req + 4)),
            aimTargetPos,
            true
          );
          return {
            moveX: Math.max(-1, Math.min(1, moveX)),
            moveZ: Math.max(-1, Math.min(1, moveZ)),
            dashJustPressed,
            jumpJustPressed,
          };
        } else if (ai.ink >= 14 && Math.random() < cfg.interceptChance) {
          const cost = Math.max(12, Math.min(Math.floor(ai.ink), 22));
          startSketch(
            generateFreehandStroke(cost, Math.random() > 0.5 ? 'wave' : 'arc'),
            cost,
            aimTargetPos,
            true
          );
          return {
            moveX: Math.max(-1, Math.min(1, moveX)),
            moveZ: Math.max(-1, Math.min(1, moveZ)),
            dashJustPressed,
            jumpJustPressed,
          };
        }
      }
    }

    if (this.thinkTimer <= 0 && !this.pendingCast && ai.attackLockTimer <= 0) {
      this.thinkTimer =
        cfg.thinkIntervalMin + Math.random() * (cfg.thinkIntervalMax - cfg.thinkIntervalMin);

      const inkMult = ai.passiveVariation === 'efficient_casting' ? 0.85 : 1.0;

      // 1. Trigger Ultimate when charged & affordable
      const ultDef = getUltimateVariationDef(ai.characterId, ai.ultimateVariation);
      const ultCost = Math.round(ultDef.inkCost * inkMult);
      if (
        ai.ultimateCharge >= MAX_ULT_CHARGE &&
        ai.ultimateCooldown <= 0 &&
        ai.ink >= ultCost &&
        Math.random() < cfg.ultChance
      ) {
        const shouldUse =
          ai.characterId === 'guardian'
            ? ai.hp < 140 || urgentThreat !== null
            : ai.characterId === 'vanguard'
            ? ai.hp < 155 || urgentThreat !== null
            : ai.characterId === 'spiritcaller'
            ? ai.hp < 165 || urgentThreat !== null
            : ai.characterId === 'artificer'
            ? distToPlayer < 32
            : ai.characterId === 'chronomancer'
            ? ai.hp < 145 || ai.ink < 45
            : distToPlayer < 29;
        if (shouldUse && triggerUltimate()) {
          return {
            moveX: Math.max(-1, Math.min(1, moveX)),
            moveZ: Math.max(-1, Math.min(1, moveZ)),
            dashJustPressed,
            jumpJustPressed,
          };
        }
      }

      // 2. Defensive / reactive skill against incoming heavy projectile
      if (urgentThreat && soonestTime > 0.14) {
        const defensiveSkill = this.pickReactiveSkill(ai, aiEquippedSkills, urgentThreat, inkMult);
        if (defensiveSkill && Math.random() < cfg.specialChance + 0.22) {
          const eqDef = getSkillVariationDef(
            ai.characterId,
            defensiveSkill.slot,
            ai.skillVariations[defensiveSkill.slot]
          );
          const reqInk = Math.round(eqDef.minInk * inkMult);
          startSketch(
            generateSkillStroke(defensiveSkill.pattern, 58),
            Math.max(reqInk, Math.min(Math.floor(ai.ink), reqInk + 4)),
            aimTargetPos,
            true
          );
          return {
            moveX: Math.max(-1, Math.min(1, moveX)),
            moveZ: Math.max(-1, Math.min(1, moveZ)),
            dashJustPressed,
            jumpJustPressed,
          };
        }

        // Standard intercept fallback
        if (ai.ink >= 8 && Math.random() < cfg.interceptChance) {
          const cost = Math.max(8, Math.min(Math.floor(ai.ink), Math.ceil(urgentThreat.remainingPower + 2)));
          startSketch(
            generateFreehandStroke(cost, Math.random() > 0.5 ? 'wave' : 'arc'),
            cost,
            aimTargetPos,
            true
          );
          return {
            moveX: Math.max(-1, Math.min(1, moveX)),
            moveZ: Math.max(-1, Math.min(1, moveZ)),
            dashJustPressed,
            jumpJustPressed,
          };
        }
      }

      // 3. Offensive skill or ordinary freehand spell
      const canShoot = (!losBlocked && !ownWallBlocking) || Math.random() < 0.12;
      if (canShoot && ai.ink >= cfg.inkReserveThreshold && Math.random() < cfg.aggression) {
        const availableSkills = aiEquippedSkills.filter((sk) => {
          const eqId = ai.skillVariations[sk.slot];
          if (eqId === 'static_pulse' && distToPlayer > 7.5) return false;
          const eqDef = getSkillVariationDef(ai.characterId, sk.slot, eqId);
          const req = Math.round(eqDef.minInk * inkMult);
          return ai.skillCooldowns[sk.slot] <= 0 && ai.ink >= req;
        });

        // Pick a smart offensive skill
        const chosenSkill =
          availableSkills.length > 0 && Math.random() < cfg.specialChance
            ? availableSkills[Math.floor(Math.random() * availableSkills.length)]
            : null;

        if (chosenSkill) {
          const eqDef = getSkillVariationDef(
            ai.characterId,
            chosenSkill.slot,
            ai.skillVariations[chosenSkill.slot]
          );
          const req = Math.round(eqDef.minInk * inkMult);
          const cost = Math.max(req, Math.min(Math.floor(ai.ink), req + Math.floor(Math.random() * 14)));
          startSketch(generateSkillStroke(chosenSkill.pattern, 58), cost, aimTargetPos, false);
        } else {
          let targetCost = 18 + Math.random() * 20;
          if (this.difficulty !== 'easy' && this.playerShotCount >= 2) {
            if (this.playerAvgInkSpent < 18) targetCost = 26 + Math.random() * 22;
            else if (this.playerAvgInkSpent > 42) targetCost = 14 + Math.random() * 14;
          }
          const cost = Math.max(8, Math.min(Math.floor(ai.ink), Math.round(targetCost)));
          const styles: Array<'slash' | 'wave' | 'spear' | 'arc'> = ['slash', 'wave', 'spear', 'arc'];
          startSketch(
            generateFreehandStroke(cost, styles[Math.floor(Math.random() * styles.length)]),
            cost,
            aimTargetPos,
            false
          );
        }
      }
    }

    const mag = Math.hypot(moveX, moveZ);
    if (mag > 1) {
      moveX /= mag;
      moveZ /= mag;
    }

    return { moveX, moveZ, dashJustPressed, jumpJustPressed };
  }

  private pickReactiveSkill(
    ai: FighterState,
    skills: ReadonlyArray<SkillDef>,
    threat: Projectile,
    inkMult: number
  ): SkillDef | null {
    for (const sk of skills) {
      if (ai.skillCooldowns[sk.slot] > 0) continue;
      const eqId = ai.skillVariations[sk.slot];
      const eqDef = getSkillVariationDef(ai.characterId, sk.slot, eqId);
      const req = Math.round(eqDef.minInk * inkMult);
      if (ai.ink < req) continue;

      if ((eqId === 'aegis_wall' || eqId === 'sun_pane' || eqId === 'dawn_ward') && threat.remainingPower >= 14) return sk;
      if (eqId === 'reflective_wall' && threat.remainingPower >= 10 && threat.remainingPower <= 30) return sk;
      if ((eqId === 'ground_anchor' || eqId === 'iron_brace') && threat.remainingPower >= 24 && ai.hp < 150) return sk;
      if ((eqId === 'shadow_dash' || eqId === 'blink_step' || eqId === 'mirror_dash') && threat.remainingPower >= 16) return sk;
      if ((eqId === 'afterimage' || eqId === 'mirror_mirage') && ai.hp < 155) return sk;
      if ((eqId === 'gravity_well' || eqId === 'repulse_field') && threat.remainingPower >= 20) return sk;
      if ((eqId === 'stasis_seal' || eqId === 'time_bubble') && threat.remainingPower >= 14) return sk;
      if ((eqId === 'swap_veil' || eqId === 'blink_toss') && threat.remainingPower >= 16 && ai.hp < 165) return sk;
      if ((eqId === 'mirage_curtain' || eqId === 'prism_veil') && threat.remainingPower >= 14) return sk;
      if ((eqId === 'haste_pulse' || eqId === 'chrono_skip') && threat.remainingPower >= 16) return sk;
      if ((eqId === 'gale_push' || eqId === 'shear_gust') && threat.remainingPower >= 10) return sk;
      if ((eqId === 'cyclone_ring' || eqId === 'eye_vortex') && threat.remainingPower >= 14) return sk;
      if ((eqId === 'shield_bash' || eqId === 'iron_parry') && threat.remainingPower >= 12) return sk;
      if ((eqId === 'rally_stand' || eqId === 'thorn_guard') && threat.remainingPower >= 16) return sk;
      if ((eqId === 'war_cry' || eqId === 'ram_vanguard') && threat.remainingPower >= 12 && threat.remainingPower <= 26) return sk;
      if ((eqId === 'sonic_pulse' || eqId === 'bass_wave') && threat.remainingPower >= 10) return sk;
      if ((eqId === 'harmonic_mute' || eqId === 'dissonant_ring') && threat.remainingPower >= 14) return sk;
      if ((eqId === 'flank_order' || eqId === 'cross_wire') && threat.remainingPower >= 14 && ai.hp < 165) return sk;
      if ((eqId === 'banner_mark' || eqId === 'taunt_totem') && threat.remainingPower >= 14 && ai.hp < 175) return sk;
      if ((eqId === 'phase_step' || eqId === 'aegis_spirit') && threat.remainingPower >= 10) return sk;
      if ((eqId === 'ancestral_ward' || eqId === 'spirit_surge') && threat.remainingPower >= 16) return sk;
      if ((eqId === 'riptide_pull' || eqId === 'whirlpool_pull') && threat.remainingPower >= 10) return sk;
      if ((eqId === 'splash_trail' || eqId === 'tidal_barrier') && threat.remainingPower >= 12) return sk;
      if ((eqId === 'spring_mine' || eqId === 'cluster_mine') && threat.remainingPower >= 16) return sk;
      if ((eqId === 'auto_shield' || eqId === 'overclock_node') && threat.remainingPower >= 12) return sk;
      if ((eqId === 'acid_vial' || eqId === 'acid_stream') && threat.remainingPower >= 18) return sk;
      if ((eqId === 'adhesive_gel' || eqId === 'cluster_vial') && threat.remainingPower >= 18) return sk;
      if ((eqId === 'orbiting_mote' || eqId === 'orbit_guard' || eqId === 'constellation_link') && threat.remainingPower >= 10) return sk;
      if ((eqId === 'flash_flare' || eqId === 'nova_flash') && threat.remainingPower >= 14) return sk;
      if ((eqId === 'bounce_bomb' || eqId === 'lullaby_mist' || eqId === 'sleep_wave') && threat.remainingPower >= 12) return sk;
      if ((eqId === 'snap_trap' || eqId === 'twin_snap') && threat.remainingPower >= 16) return sk;
    }
    return null;
  }
}
