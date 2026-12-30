import {
  ARENA_HALF_WIDTH,
  ARENA_Z_MAX,
  ARENA_Z_MIN,
} from './characters';
import { ArenaDef, getArenaDef } from './arenas';
import {
  BossComponentEntity,
  BossDecoyEntity,
  BossHazardEntity,
  BossMinionEntity,
  BossRuntimeState,
} from './bosses';
import { GameEngine } from './engine';
import { ARENA_OBSTACLES, ArenaObstacle, getGroundHeightAt } from './obstacles';
import { COSMETICS } from './progression';
import {
  AlchemyZoneEntity,
  ArenaBarrier,
  BlinkTrailEntity,
  ChaosMarkerEntity,
  ConstructEntity,
  ControlZoneEntity,
  DecoyEntity,
  DecoyMarkerEntity,
  EchoReplayEntity,
  ElementalStormEntity,
  FalseGroundEntity,
  FalseIndicatorEntity,
  FighterState,
  FlashBurstEntity,
  FrostFieldEntity,
  GravityWellEntity,
  InAirDrawingPreview,
  InkParticle,
  InkSplat,
  LightningArcFX,
  MechanismEntity,
  MirageCurtainEntity,
  OrbitStarEntity,
  Projectile,
  RewindTelegraphEntity,
  SolarBreakEntity,
  SoundWaveEntity,
  SpiritEntity,
  StarfallBeamEntity,
  StarfallMarkEntity,
  StasisSealEntity,
  SwapMarkEntity,
  TripwireEntity,
  Vec3,
  WaveEntity,
  WindZoneEntity,
} from './types';

interface ProjectedPoint {
  x: number;
  y: number;
  z: number; // Camera-space depth
  scale: number;
}

interface CameraBasis {
  pos: Vec3;
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  focal: number;
  cx: number;
  cy: number;
}

function norm3(v: Vec3): Vec3 {
  const l = Math.max(1e-6, Math.hypot(v.x, v.y, v.z));
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Correct right-handed screen basis:
 *   right = normalize(worldUp × forward)  => +X projects to SCREEN-RIGHT when looking along +Z!
 *   up    = forward × right               => +Y projects to SCREEN-UP!
 */
function buildCameraBasis(engine: GameEngine, width: number, height: number): CameraBasis {
  const shakeX = (Math.random() - 0.5) * engine.shakeIntensity * 0.75;
  const shakeY = (Math.random() - 0.5) * engine.shakeIntensity * 0.55;
  const pos: Vec3 = {
    x: engine.camPos.x + shakeX,
    y: engine.camPos.y + shakeY,
    z: engine.camPos.z,
  };
  const forward = norm3({
    x: engine.camTarget.x - pos.x,
    y: engine.camTarget.y - pos.y,
    z: engine.camTarget.z - pos.z,
  });
  const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
  const right = norm3(cross3(worldUp, forward));
  const up = cross3(forward, right);
  // Balanced focal length for crisp third-person perspective & accurate fighter proportions
  const focal = Math.min(width * 0.88, height * 1.18);

  return {
    pos,
    right,
    up,
    forward,
    focal,
    cx: width * 0.5,
    cy: height * 0.5,
  };
}

function project(cam: CameraBasis, p: Vec3): ProjectedPoint | null {
  const dx = p.x - cam.pos.x;
  const dy = p.y - cam.pos.y;
  const dz = p.z - cam.pos.z;
  const zCam = dx * cam.forward.x + dy * cam.forward.y + dz * cam.forward.z;
  if (zCam <= 0.45) return null;
  const xCam = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const yCam = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  const scale = cam.focal / zCam;
  return {
    x: cam.cx + xCam * scale,
    y: cam.cy - yCam * scale,
    z: zCam,
    scale,
  };
}

function drawLine3D(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  a: Vec3,
  b: Vec3
): void {
  const pa = project(cam, a);
  const pb = project(cam, b);
  if (!pa || !pb) return;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();
}

function drawQuad3D(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  v0: Vec3,
  v1: Vec3,
  v2: Vec3,
  v3: Vec3,
  fill: string,
  stroke = '#000000',
  lineWidth = 1.6
): ProjectedPoint[] | null {
  const p0 = project(cam, v0);
  const p1 = project(cam, v1);
  const p2 = project(cam, v2);
  const p3 = project(cam, v3);
  if (!p0 || !p1 || !p2 || !p3) return null;

  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  return [p0, p1, p2, p3];
}

function drawShadowEllipse(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  x: number,
  z: number,
  worldRadius: number,
  height: number,
  groundY = 0
): void {
  const center = project(cam, { x, y: groundY + 0.02, z });
  if (!center) return;
  const atten = Math.max(0.42, 1 - Math.max(0, height) * 0.14);
  const rx = Math.max(3.5, worldRadius * center.scale * atten);
  const ry = Math.max(1.8, rx * 0.32);

  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Simple monochrome hatch lines inside contact shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const stripes = 3;
  for (let i = -stripes; i <= stripes; i++) {
    const ox = (i / (stripes + 1)) * rx * 0.72;
    const spanY = Math.sqrt(Math.max(0, 1 - (ox / rx) ** 2)) * ry * 0.8;
    ctx.moveTo(center.x + ox - 1.5, center.y + spanY);
    ctx.lineTo(center.x + ox + 1.5, center.y - spanY);
  }
  ctx.stroke();
  ctx.restore();
}

// Deterministic decorative sketchbook grass tufts & small stones scattered across the open ground
const GROUND_MARKS: Array<{ x: number; z: number; kind: 'grass' | 'pebble' | 'crack'; s: number }> = (() => {
  const arr: Array<{ x: number; z: number; kind: 'grass' | 'pebble' | 'crack'; s: number }> = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 65; i++) {
    const x = (rand() * 2 - 1) * (ARENA_HALF_WIDTH - 1.2);
    const z = ARENA_Z_MIN + 1.5 + rand() * (ARENA_Z_MAX - ARENA_Z_MIN - 3.0);
    const r = rand();
    arr.push({
      x,
      z,
      kind: r < 0.48 ? 'grass' : r < 0.78 ? 'pebble' : 'crack',
      s: 0.65 + rand() * 0.65,
    });
  }
  return arr;
})();

function drawEnvironment(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  width: number,
  height: number,
  arena: ArenaDef
): void {
  const horizonPt = project(cam, {
    x: cam.pos.x + cam.forward.x * 260,
    y: 0,
    z: cam.pos.z + cam.forward.z * 260,
  });
  const horizonY = horizonPt ? horizonPt.y : height * 0.28;

  ctx.save();
  // Horizon line
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width, horizonY);
  ctx.stroke();

  const backdrop = arena.theme.backdrop;
  if (backdrop === 'bamboo') {
    // Tall bamboo grove silhouette ringing the outer horizon
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const dist = 56 + (i % 3) * 8;
      const wx = Math.cos(a) * dist;
      const wz = 25 + Math.sin(a) * dist;
      const bBot = project(cam, { x: wx, y: 0, z: wz });
      const bTop = project(cam, { x: wx + Math.sin(i * 1.9) * 1.4, y: 18 + (i % 4) * 4, z: wz });
      if (!bBot || !bTop || bBot.x < -30 || bBot.x > width + 30) continue;
      ctx.lineWidth = Math.max(1.4, Math.min(4.2, bBot.scale * 0.16));
      ctx.beginPath();
      ctx.moveTo(bBot.x, bBot.y);
      ctx.lineTo(bTop.x, bTop.y);
      ctx.stroke();
      // Subtle leaf ticks
      ctx.lineWidth = 1;
      for (let k = 1; k <= 2; k++) {
        const lx = bBot.x + (bTop.x - bBot.x) * (k * 0.32);
        const ly = bBot.y + (bTop.y - bBot.y) * (k * 0.32);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + (i % 2 === 0 ? 7 : -7), ly - 3);
        ctx.stroke();
      }
    }
  } else if (backdrop === 'fortress') {
    // Distant crenellated citadel ramparts
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const dist = 96;
      const merlon = i % 2 === 0 ? 11.5 : 7.5;
      const breach = Math.sin(a * 4) > 0.72 ? 2.5 : merlon;
      const pp = project(cam, { x: Math.cos(a) * dist, y: breach, z: 25 + Math.sin(a) * dist });
      if (!pp || pp.x < -60 || pp.x > width + 60) { started = false; continue; }
      if (!started) { ctx.moveTo(pp.x, pp.y); started = true; } else { ctx.lineTo(pp.x, pp.y); }
    }
    ctx.stroke();
  } else if (backdrop === 'sanctuary') {
    // Floating concentric mystic ink seals high behind the sanctuary
    const sealCenter = project(cam, { x: 0, y: 15, z: 95 });
    if (sealCenter) {
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(sealCenter.x, sealCenter.y, Math.max(26, sealCenter.scale * 11), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(sealCenter.x, sealCenter.y, Math.max(16, sealCenter.scale * 6.5), 0, Math.PI * 2);
      ctx.stroke();
    }
    // Distant tall sanctuary spires
    ctx.strokeStyle = 'rgba(0,0,0,0.38)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const wx = Math.cos(a) * 86;
      const wz = 25 + Math.sin(a) * 86;
      const p0 = project(cam, { x: wx, y: 0, z: wz });
      const p1 = project(cam, { x: wx, y: 15 + (i % 2) * 5, z: wz });
      if (!p0 || !p1) continue;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  } else if (backdrop === 'workshop') {
    // Distant giant stalled gears & industrial foundry skyline
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 1.5;
    for (const gx of [-32, 0, 34]) {
      const gc = project(cam, { x: gx, y: gx === 0 ? 14 : 9, z: 98 });
      if (!gc) continue;
      const gr = Math.max(18, gc.scale * (gx === 0 ? 10 : 7));
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(gc.x, gc.y, gr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(gc.x, gc.y, gr * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Forgotten Courtyard: panoramic mountain ridge line-art
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const dist = 115;
      const h =
        Math.max(
          0,
          Math.sin(a * 5 + 0.6) * 7.5 + Math.cos(a * 9 - 1.1) * 4.5 + Math.sin(a * 3) * 3 + 6.5
        );
      const wx = 0 + Math.cos(a) * dist;
      const wz = 25 + Math.sin(a) * dist;
      const pp = project(cam, { x: wx, y: h, z: wz });
      if (!pp || pp.x < -80 || pp.x > width + 80) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(pp.x, pp.y);
        started = true;
      } else {
        ctx.lineTo(pp.x, pp.y);
      }
    }
    ctx.stroke();
  }

  // Arena outer boundary border (ZERO center dividing line, ZERO territory lines!)
  const hw = ARENA_HALF_WIDTH;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.0;
  drawLine3D(ctx, cam, { x: -hw, y: 0, z: ARENA_Z_MIN }, { x: hw, y: 0, z: ARENA_Z_MIN });
  drawLine3D(ctx, cam, { x: -hw, y: 0, z: ARENA_Z_MAX }, { x: hw, y: 0, z: ARENA_Z_MAX });
  drawLine3D(ctx, cam, { x: -hw, y: 0, z: ARENA_Z_MIN }, { x: -hw, y: 0, z: ARENA_Z_MAX });
  drawLine3D(ctx, cam, { x: hw, y: 0, z: ARENA_Z_MIN }, { x: hw, y: 0, z: ARENA_Z_MAX });

  // Perimeter posts themed per battleground
  const postH =
    arena.theme.borderStyle === 'bamboo_fence'
      ? 1.55
      : arena.theme.borderStyle === 'battlement'
      ? 1.4
      : arena.theme.borderStyle === 'lanterns'
      ? 1.7
      : 1.05;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = arena.theme.borderStyle === 'battlement' ? 2.1 : 1.4;
  for (let x = -hw; x <= hw; x += 7) {
    drawLine3D(ctx, cam, { x, y: 0, z: ARENA_Z_MIN }, { x, y: postH, z: ARENA_Z_MIN });
    drawLine3D(ctx, cam, { x, y: 0, z: ARENA_Z_MAX }, { x, y: postH, z: ARENA_Z_MAX });
  }
  for (let z = ARENA_Z_MIN; z <= ARENA_Z_MAX; z += 7.5) {
    drawLine3D(ctx, cam, { x: -hw, y: 0, z }, { x: -hw, y: postH, z });
    drawLine3D(ctx, cam, { x: hw, y: 0, z }, { x: hw, y: postH, z });
  }

  // Subtle decorative non-blocking ground patterns unique to each battleground
  if (arena.theme.groundPattern === 'ink_rings') {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([7, 6]);
    for (const rr of [5.5, 11.2]) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const p = project(cam, { x: Math.cos(a) * rr, y: 0.03, z: 24.5 + Math.sin(a) * rr });
        if (!p) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else { ctx.lineTo(p.x, p.y); }
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  } else if (arena.theme.groundPattern === 'gears') {
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1.1;
    drawLine3D(ctx, cam, { x: -hw + 2, y: 0.02, z: 13.5 }, { x: hw - 2, y: 0.02, z: 13.5 });
    drawLine3D(ctx, cam, { x: -hw + 2, y: 0.02, z: 35.5 }, { x: hw - 2, y: 0.02, z: 35.5 });
  }

  // Minimal hand-drawn ground marks themed per battleground
  for (const gm of GROUND_MARKS) {
    const p = project(cam, { x: gm.x, y: 0, z: gm.z });
    if (!p || p.z > 65 || p.x < -20 || p.x > width + 20 || p.y < -20 || p.y > height + 20) continue;
    const sz = Math.max(2, Math.min(11, gm.s * p.scale * 0.19));

    if (arena.theme.groundPattern === 'bamboo_leaves' || gm.kind === 'grass') {
      ctx.strokeStyle = 'rgba(0,0,0,0.32)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - sz * 0.7, p.y - sz * 0.9);
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + sz * 0.2, p.y - sz * 1.15);
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + sz * 0.7, p.y - sz * 0.7);
      ctx.stroke();
    } else if (gm.kind === 'pebble' || arena.theme.groundPattern === 'rubble') {
      ctx.strokeStyle = 'rgba(0,0,0,0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, sz * 0.55, sz * 0.25, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x - sz, p.y);
      ctx.lineTo(p.x - sz * 0.2, p.y + sz * 0.22);
      ctx.lineTo(p.x + sz * 0.85, p.y - sz * 0.1);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawInkSplat(ctx: CanvasRenderingContext2D, cam: CameraBasis, sp: InkSplat): void {
  const p = project(cam, sp.pos);
  if (!p) return;
  const alpha = Math.max(0, 1 - Math.pow(sp.life / sp.maxLife, 1.8)) * 0.55;
  if (alpha <= 0.02) return;

  const r = Math.max(3, sp.radius * p.scale);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.1;

  // Irregular hand-inked splatter ring
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const jitter = 0.72 + Math.sin(a * 3 + sp.seed) * 0.24 + Math.cos(a * 5 - sp.seed) * 0.14;
    const rx = p.x + Math.cos(a) * r * jitter;
    const ry = p.y + Math.sin(a) * r * (sp.kind === 'ground' ? 0.34 : 0.82) * jitter;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBoxObstacle(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  obs: ArenaObstacle
): void {
  const { x, z, halfW, halfD, height, kind } = obs;
  const c000 = { x: x - halfW, y: 0, z: z - halfD };
  const c100 = { x: x + halfW, y: 0, z: z - halfD };
  const c101 = { x: x + halfW, y: 0, z: z + halfD };
  const c001 = { x: x - halfW, y: 0, z: z + halfD };

  const c010 = { x: x - halfW, y: height, z: z - halfD };
  const c110 = { x: x + halfW, y: height, z: z - halfD };
  const c111 = { x: x + halfW, y: height, z: z + halfD };
  const c011 = { x: x - halfW, y: height, z: z + halfD };

  // Build visible faces sorted back-to-front by distance to camera
  const faces: Array<{
    pts: [Vec3, Vec3, Vec3, Vec3];
    shade: 'top' | 'light' | 'hatch';
    depth: number;
  }> = [
    { pts: [c000, c100, c110, c010], shade: 'light', depth: 0 }, // South (-Z)
    { pts: [c101, c001, c011, c111], shade: 'light', depth: 0 }, // North (+Z)
    { pts: [c001, c000, c010, c011], shade: 'hatch', depth: 0 }, // West (-X)
    { pts: [c100, c101, c111, c110], shade: 'hatch', depth: 0 }, // East (+X)
    { pts: [c010, c110, c111, c011], shade: 'top', depth: 0 },   // Top (+Y)
  ];

  for (const f of faces) {
    const mid = {
      x: (f.pts[0].x + f.pts[2].x) * 0.5 - cam.pos.x,
      y: (f.pts[0].y + f.pts[2].y) * 0.5 - cam.pos.y,
      z: (f.pts[0].z + f.pts[2].z) * 0.5 - cam.pos.z,
    };
    f.depth = mid.x * mid.x + mid.y * mid.y + mid.z * mid.z;
  }
  faces.sort((a, b) => b.depth - a.depth);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const flashInvert = obs.hitFlashTimer !== undefined && obs.hitFlashTimer > 0 && Math.floor(obs.hitFlashTimer * 35) % 2 === 0;
  const dmgRatio =
    obs.destructible && obs.maxHp && obs.hp !== undefined ? 1 - obs.hp / obs.maxHp : 0;

  for (const f of faces) {
    const baseFill = f.shade === 'top' ? '#f7f7f7' : f.shade === 'light' ? '#ffffff' : '#f2f2f2';
    const fill = flashInvert ? '#000000' : baseFill;
    const stroke = flashInvert ? '#ffffff' : '#000000';
    const screenPts = drawQuad3D(ctx, cam, f.pts[0], f.pts[1], f.pts[2], f.pts[3], fill, stroke, 1.8);
    if (!screenPts) continue;

    if (kind === 'crate' && f.shade !== 'top') {
      // Iconic wooden crate diagonal cross-bracing & frame lines
      ctx.strokeStyle = flashInvert ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(screenPts[0].x, screenPts[0].y);
      ctx.lineTo(screenPts[2].x, screenPts[2].y);
      ctx.moveTo(screenPts[1].x, screenPts[1].y);
      ctx.lineTo(screenPts[3].x, screenPts[3].y);
      ctx.stroke();

      // Progressive crack marks show remaining durability clearly
      if (dmgRatio > 0.05) {
        const cx = (screenPts[0].x + screenPts[2].x) * 0.5;
        const cy = (screenPts[0].y + screenPts[2].y) * 0.5;
        const wx = (screenPts[1].x - screenPts[0].x) * 0.28;
        const wy = (screenPts[3].y - screenPts[0].y) * 0.28;
        ctx.strokeStyle = flashInvert ? '#ffffff' : '#000000';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - wx * 0.85, cy + wy * 0.45);
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + wx * 0.65, cy - wy * 0.72);
        if (dmgRatio >= 0.45) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + wx * 0.9, cy + wy * 0.85);
          ctx.moveTo(cx - wx * 0.4, cy + wy * 0.2);
          ctx.lineTo(cx - wx * 0.65, cy - wy * 0.78);
        }
        ctx.stroke();
      }
    } else if (kind === 'wall' && f.shade !== 'top') {
      // Simple stone block masonry lines & subtle vertical hatching
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      const mL = { x: (screenPts[0].x + screenPts[3].x) * 0.5, y: (screenPts[0].y + screenPts[3].y) * 0.5 };
      const mR = { x: (screenPts[1].x + screenPts[2].x) * 0.5, y: (screenPts[1].y + screenPts[2].y) * 0.5 };
      ctx.beginPath();
      ctx.moveTo(mL.x, mL.y);
      ctx.lineTo(mR.x, mR.y);
      const tTop = { x: (screenPts[3].x + screenPts[2].x) * 0.5, y: (screenPts[3].y + screenPts[2].y) * 0.5 };
      const tMid = { x: (mL.x + mR.x) * 0.5, y: (mL.y + mR.y) * 0.5 };
      ctx.moveTo(tTop.x, tTop.y);
      ctx.lineTo(tMid.x, tMid.y);
      ctx.stroke();
    }

    // Subtle ink diagonal shading hatch on darker side face
    if (f.shade === 'hatch') {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const u = i / 5;
        const aX = screenPts[0].x + (screenPts[1].x - screenPts[0].x) * u;
        const aY = screenPts[0].y + (screenPts[1].y - screenPts[0].y) * u;
        const bX = screenPts[3].x + (screenPts[2].x - screenPts[3].x) * u;
        const bY = screenPts[3].y + (screenPts[2].y - screenPts[3].y) * u;
        ctx.beginPath();
        ctx.moveTo(aX, aY);
        ctx.lineTo(bX, bY);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawRockObstacle(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  obs: ArenaObstacle
): void {
  const base = project(cam, { x: obs.x, y: 0, z: obs.z });
  if (!base) return;
  const rx = obs.radius * base.scale;
  const rh = obs.height * base.scale;
  if (rx < 2) return;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Deterministic faceted boulder silhouette
  const pts: Array<{ x: number; y: number }> = [];
  const count = obs.kind === 'stone_cluster' ? 7 : 8;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1); // 0 = left base, 1 = right base
    const ang = Math.PI - t * Math.PI;
    const j = 0.85 + Math.sin(obs.seed + i * 2.7) * 0.16;
    const hMod = obs.kind === 'stone_cluster' ? 0.65 + (i % 2) * 0.35 : 0.92 + Math.cos(obs.seed + i * 1.9) * 0.14;
    pts.push({
      x: base.x + Math.cos(ang) * rx * 1.08 * j,
      y: base.y - Math.sin(ang) * rh * hMod - (i === 0 || i === count - 1 ? 0 : rh * 0.08),
    });
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = '#fafafa';
  ctx.fill();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(1.5, Math.min(2.6, base.scale * 0.055));
  ctx.stroke();

  // Internal rock facet ridge & side hatch strokes
  const peak = pts[Math.floor(pts.length * 0.45)];
  ctx.strokeStyle = 'rgba(0,0,0,0.58)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(peak.x, peak.y);
  ctx.lineTo(base.x + rx * 0.12, base.y - rh * 0.38);
  ctx.lineTo(base.x + rx * 0.42, base.y - 1);
  ctx.moveTo(base.x + rx * 0.12, base.y - rh * 0.38);
  ctx.lineTo(base.x - rx * 0.32, base.y - rh * 0.25);
  ctx.stroke();

  // Right-side hatch marks for monochrome depth
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 1;
  for (let k = 0; k < 4; k++) {
    const f = 0.22 + k * 0.18;
    ctx.beginPath();
    ctx.moveTo(base.x + rx * (0.28 + f * 0.5), base.y - rh * (0.1 + k * 0.14));
    ctx.lineTo(base.x + rx * (0.45 + f * 0.5), base.y - rh * (0.04 + k * 0.12));
    ctx.stroke();
  }

  ctx.restore();
}

function drawPillarObstacle(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  obs: ArenaObstacle
): void {
  const base = project(cam, { x: obs.x, y: 0, z: obs.z });
  const top = project(cam, { x: obs.x, y: obs.height, z: obs.z });
  if (!base || !top) return;
  const rBot = obs.radius * base.scale * 0.92;
  const rTop = obs.radius * top.scale * 0.86;
  if (rBot < 2) return;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Broken notched obelisk shaft
  const jagL = top.y + Math.sin(obs.seed) * rTop * 0.45;
  const jagM = top.y - rTop * 0.55;
  const jagR = top.y + Math.cos(obs.seed) * rTop * 0.5;

  ctx.beginPath();
  ctx.moveTo(base.x - rBot, base.y);
  ctx.lineTo(top.x - rTop, jagL);
  ctx.lineTo(top.x - rTop * 0.15, jagM);
  ctx.lineTo(top.x + rTop * 0.35, top.y + rTop * 0.15);
  ctx.lineTo(top.x + rTop, jagR);
  ctx.lineTo(base.x + rBot, base.y);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(1.6, Math.min(2.8, base.scale * 0.055));
  ctx.stroke();

  // Vertical column flutes
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(base.x - rBot * 0.35, base.y);
  ctx.lineTo(top.x - rTop * 0.35, jagL + (jagM - jagL) * 0.4);
  ctx.moveTo(base.x + rBot * 0.32, base.y);
  ctx.lineTo(top.x + rTop * 0.32, jagR);
  ctx.stroke();

  // Pedestal base collar
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, rBot * 1.12, Math.max(2, rBot * 0.25), 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f5f5f5';
  ctx.fill();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Right-edge shade hatch
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1;
  const steps = 6;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const lx = base.x + rBot * 0.42 + (top.x - base.x) * t;
    const rx = base.x + rBot * 0.9 + (top.x - base.x) * t;
    const y = base.y + (top.y - base.y) * t;
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(rx, y + 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  obs: ArenaObstacle
): void {
  if (obs.kind === 'crate' || obs.kind === 'wall' || obs.kind === 'barricade' || obs.kind === 'machinery') {
    drawBoxObstacle(ctx, cam, obs);
    if (obs.kind === 'machinery') {
      const top = project(cam, { x: obs.x, y: obs.height * 0.55, z: obs.z - obs.halfD - 0.05 });
      if (top) {
        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.3;
        const r = Math.max(4, Math.min(13, top.scale * 0.42));
        ctx.beginPath();
        ctx.arc(top.x, top.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([2.5, 2.5]);
        ctx.beginPath();
        ctx.arc(top.x, top.y, r * 1.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    } else if (obs.kind === 'barricade') {
      const left = project(cam, { x: obs.x - obs.halfW * 0.8, y: 0.15, z: obs.z - obs.halfD });
      const right = project(cam, { x: obs.x + obs.halfW * 0.8, y: obs.height * 0.9, z: obs.z - obs.halfD });
      if (left && right) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(left.x, left.y);
        ctx.lineTo(right.x, right.y);
        ctx.moveTo(left.x, right.y);
        ctx.lineTo(right.x, left.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (obs.kind === 'bamboo' && obs.shape === 'box') {
    drawBoxObstacle(ctx, cam, obs);
    // Bamboo segment rings along fallen log
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.4;
    for (let u = -0.6; u <= 0.65; u += 0.4) {
      drawLine3D(
        ctx,
        cam,
        { x: obs.x + u * obs.halfW, y: obs.height, z: obs.z - obs.halfD },
        { x: obs.x + u * obs.halfW, y: obs.height, z: obs.z + obs.halfD }
      );
    }
    ctx.restore();
  } else if (obs.kind === 'bamboo' && obs.shape === 'circle') {
    // Tall bamboo stalk cluster
    const offsets = [
      { ox: -0.35, oz: -0.25, h: 1.0 },
      { ox: 0.32, oz: 0.18, h: 0.88 },
      { ox: -0.05, oz: 0.32, h: 0.95 },
    ];
    ctx.save();
    for (const off of offsets) {
      const b0 = project(cam, { x: obs.x + off.ox * obs.radius, y: 0, z: obs.z + off.oz * obs.radius });
      const b1 = project(cam, { x: obs.x + off.ox * obs.radius + 0.25, y: obs.height * off.h, z: obs.z + off.oz * obs.radius });
      if (!b0 || !b1) continue;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(3, Math.min(9, b0.scale * 0.24));
      ctx.beginPath();
      ctx.moveTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();
      // White node joints
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      for (let k = 1; k <= 4; k++) {
        const t = k * 0.2;
        const nx = b0.x + (b1.x - b0.x) * t;
        const ny = b0.y + (b1.y - b0.y) * t;
        ctx.beginPath();
        ctx.moveTo(nx - 4, ny);
        ctx.lineTo(nx + 4, ny);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (obs.kind === 'monolith') {
    if (obs.shape === 'box') {
      drawBoxObstacle(ctx, cam, obs);
    } else {
      const base = project(cam, { x: obs.x, y: 0, z: obs.z });
      const top = project(cam, { x: obs.x, y: obs.height, z: obs.z });
      if (base && top) {
        const rB = Math.max(5, obs.radius * base.scale * 0.85);
        const rT = Math.max(3, obs.radius * top.scale * 0.62);
        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(base.x - rB, base.y);
        ctx.lineTo(top.x - rT, top.y + rT * 0.4);
        ctx.lineTo(top.x, top.y - rT * 0.8);
        ctx.lineTo(top.x + rT, top.y + rT * 0.4);
        ctx.lineTo(base.x + rB, base.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Crisp white vertical runic inscription
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y + rT * 0.9);
        ctx.lineTo(base.x, base.y - rB * 0.6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
  } else if (obs.kind === 'pillar') {
    drawPillarObstacle(ctx, cam, obs);
  } else {
    drawRockObstacle(ctx, cam, obs);
  }
}

function drawStickFighter(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  f: FighterState,
  alpha = 1,
  overridePos?: Vec3,
  targetPos?: Vec3
): void {
  const pos = overridePos || f.pos;
  const root = project(cam, pos);
  if (!root) return;

  const isPlayer = f.team === 'player';
  const s = root.scale;
  const sx = f.scaleX;
  const sy = f.scaleY;

  const moving = Math.hypot(f.vel.x, f.vel.z) > 0.45 && alpha === 1 && f.defeatProgress <= 0;
  const hpRatio = alpha === 1 && f.maxHp > 0 ? Math.max(0, Math.min(1, f.hp / f.maxHp)) : 1;
  const isLowHp = alpha === 1 && hpRatio > 0 && hpRatio <= 0.45;
  const isCriticalHp = alpha === 1 && hpRatio > 0 && hpRatio <= 0.25;
  const isDefeated = alpha === 1 && f.defeatProgress > 0;
  const dp = Math.max(0, Math.min(1, f.defeatProgress));

  const stride = moving ? Math.sin(f.movePhase) * 0.28 : 0;
  const breathRate = isCriticalHp ? 2.4 : isLowHp ? 1.8 : 1.1;
  const breathAmp = isCriticalHp ? 0.085 : isLowHp ? 0.07 : 0.05;
  const idleBob = f.isGrounded && !isDefeated ? Math.sin(f.secondaryPhase * breathRate) * breathAmp : 0;
  const castReach = f.castAnimTimer > 0 ? Math.sin((f.castAnimTimer / 0.28) * Math.PI) : 0;

  // Hit reaction recoil projected cleanly onto camera right/forward axes
  const hitFrac = f.hitReactTimer > 0 ? Math.min(1, f.hitReactTimer / Math.max(0.08, f.hitReactMax)) : 0;
  const hitCurve = Math.sin(hitFrac * Math.PI);
  const hitRightDot = f.hitReactDir.x * cam.right.x + f.hitReactDir.y * cam.right.z;
  const hitFwdDot = f.hitReactDir.x * cam.forward.x + f.hitReactDir.y * cam.forward.z;
  const hitAmp = f.hitReactHeavy ? 0.44 : 0.26;
  const hitShake = f.hitFlashTimer > 0 ? Math.sin(f.hitFlashTimer * 44) * 0.08 : 0;
  const recoilRight = hitRightDot * hitCurve * hitAmp + hitShake;
  const recoilFwd = hitFwdDot * hitCurve * hitAmp * 0.85;

  const isBracing = alpha === 1 && f.braceTimer > 0 && !isDefeated;
  const braceFrac = isBracing ? Math.min(1, f.braceTimer / 0.28) : 0;
  const crouchDrop = (isLowHp ? 0.1 : 0) + (isCriticalHp ? 0.08 : 0) + (isBracing ? 0.12 * braceFrac : 0) + hitCurve * (f.hitReactHeavy ? 0.12 : 0.05);

  const leanX = (f.dashTimer > 0 ? 0.34 : 0) + recoilRight + (isLowHp ? 0.06 : 0);

  let hipY = (f.isGrounded ? 0.96 : 1.08) + idleBob - crouchDrop * 0.65;
  let shoulderY = (f.isGrounded ? 1.88 : 1.94) + idleBob * 1.1 - crouchDrop * 1.1;
  let headY = (f.isGrounded ? 2.34 : 2.38) + idleBob * 1.2 - crouchDrop * 1.25;

  // Smooth defeat collapse: phase 1 kneels (0..0.45), phase 2 topples flat backward (0.45..1)
  const fallSide = isPlayer ? -1 : 1;
  let hipFwdOff = recoilFwd * 0.3;
  let shFwdOff = recoilFwd * 0.8;
  let headFwdOff = recoilFwd * 1.05;
  let hipRightOff = leanX * 0.3;
  let shRightOff = leanX;
  let headRightOff = leanX * 1.2;

  if (isDefeated) {
    const kneel = Math.min(1, dp / 0.45);
    const flat = dp > 0.45 ? (dp - 0.45) / 0.55 : 0;
    const flatEase = flat * flat * (3 - 2 * flat);
    hipY = 0.96 * (1 - kneel * 0.48) * (1 - flatEase * 0.82) + 0.12 * flatEase;
    shoulderY = 1.88 * (1 - kneel * 0.42) * (1 - flatEase * 0.86) + 0.16 * flatEase;
    headY = 2.34 * (1 - kneel * 0.4) * (1 - flatEase * 0.88) + 0.22 * flatEase;
    hipRightOff = fallSide * 0.15 * flatEase;
    shRightOff = fallSide * (0.25 * kneel + 0.72 * flatEase);
    headRightOff = fallSide * (0.35 * kneel + 1.12 * flatEase);
    hipFwdOff = 0;
    shFwdOff = -fallSide * 0.18 * flatEase;
    headFwdOff = -fallSide * 0.24 * flatEase;
  }

  // Project offsets along camera-aligned horizontal right vector so limb proportions
  // stay consistent from ANY viewing angle in the open arena!
  const toScreen = (rxOff: number, ly: number, fwdOff = 0): { x: number; y: number } => {
    const p = project(cam, {
      x: pos.x + cam.right.x * rxOff * sx + cam.forward.x * fwdOff,
      y: pos.y + ly * sy,
      z: pos.z + cam.right.z * rxOff * sx + cam.forward.z * fwdOff,
    });
    return p ? { x: p.x, y: p.y } : { x: root.x, y: root.y };
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const inkWidth = Math.max(1.8, Math.min(4.8, s * 0.088));
  const strokeColor =
    f.hitFlashTimer > 0 && Math.floor(f.hitFlashTimer * 28) % 2 === 0 ? '#ffffff' : '#000000';
  const outlineHalo = f.hitFlashTimer > 0 && strokeColor === '#ffffff';

  const hip = toScreen(hipRightOff, hipY, hipFwdOff);
  const shoulder = toScreen(shRightOff, shoulderY, shFwdOff);
  const head = toScreen(headRightOff, headY, headFwdOff);
  const headR = Math.max(4.5, 0.28 * s * ((sx + sy) * 0.5));

  const stanceSpread = isBracing ? 0.41 : 0.27;
  const footLX = -stanceSpread + (moving ? stride * 0.5 : 0);
  const footRX = stanceSpread - (moving ? stride * 0.5 : 0);
  const footLY = isDefeated ? 0.06 : f.isGrounded ? Math.max(0, Math.sin(f.movePhase) * 0.25) : 0.42;
  const footRY = isDefeated ? 0.06 : f.isGrounded ? Math.max(0, -Math.sin(f.movePhase) * 0.25) : 0.32;
  const footLF = isDefeated ? 0.1 : isPlayer ? -stride * 0.2 : stride * 0.2;
  const footRF = isDefeated ? -0.1 : isPlayer ? stride * 0.2 : -stride * 0.2;

  const kneeL = isDefeated
    ? toScreen(hipRightOff - fallSide * 0.36, Math.max(0.1, hipY * 0.55), footLF * 0.5)
    : toScreen(footLX * 0.72, hipY * 0.52 + footLY * 0.45, footLF * 0.4);
  const kneeR = isDefeated
    ? toScreen(hipRightOff - fallSide * 0.22, Math.max(0.1, hipY * 0.48), footRF * 0.5)
    : toScreen(footRX * 0.72, hipY * 0.52 + footRY * 0.45, footRF * 0.4);
  const footL = isDefeated
    ? toScreen(hipRightOff - fallSide * 0.72, 0.06, 0.15)
    : toScreen(footLX, footLY, footLF);
  const footR = isDefeated
    ? toScreen(hipRightOff - fallSide * 0.62, 0.08, -0.18)
    : toScreen(footRX, footRY, footRF);

  const handFwd = isPlayer ? 0.45 + castReach * 0.85 : -0.45 - castReach * 0.85;
  const braceThrust = isBracing ? (isPlayer ? 0.46 : -0.46) * braceFrac : 0;
  const armFlinch = hitCurve * (f.hitReactHeavy ? 0.34 : 0.18);

  let armL = toScreen(
    shRightOff - 0.54 - castReach * 0.08 - armFlinch * 0.5,
    shoulderY - 0.32 + castReach * 0.35 + armFlinch * 0.6 + (isBracing ? 0.18 * braceFrac : 0),
    shFwdOff + handFwd * 0.25 + braceThrust
  );
  let elbowL = toScreen(
    shRightOff - 0.36 - armFlinch * 0.2,
    shoulderY - 0.24 + (isBracing ? 0.1 * braceFrac : 0),
    shFwdOff + handFwd * 0.1 + braceThrust * 0.55
  );

  let armR = toScreen(
    shRightOff + 0.56 + castReach * 0.12 + armFlinch * 0.5,
    shoulderY - 0.22 + castReach * 0.42 + armFlinch * 0.75 + (isBracing ? 0.2 * braceFrac : 0),
    shFwdOff + handFwd + braceThrust * 0.8
  );
  let elbowR = toScreen(
    shRightOff + 0.38 + armFlinch * 0.2,
    shoulderY - 0.18 + castReach * 0.14 + (isBracing ? 0.12 * braceFrac : 0),
    shFwdOff + handFwd * 0.45 + braceThrust * 0.5
  );
  if (isDefeated) {
    armL = toScreen(shRightOff + fallSide * 0.15, Math.max(0.08, shoulderY - 0.18), shFwdOff + 0.42);
    elbowL = toScreen(shRightOff + fallSide * 0.05, Math.max(0.1, shoulderY - 0.08), shFwdOff + 0.22);
    armR = toScreen(shRightOff + fallSide * 0.32, Math.max(0.08, shoulderY - 0.14), shFwdOff - 0.38);
    elbowR = toScreen(shRightOff + fallSide * 0.18, Math.max(0.1, shoulderY - 0.06), shFwdOff - 0.2);
  }
  let drawTipDot: { x: number; y: number } | null = null;

  // World-space facing basis for physical in-air drawing, release push & cancel lowering
  const hasDrawAnim =
    !isDefeated &&
    alpha === 1 &&
    targetPos &&
    (f.drawHandRaise > 0.02 || f.drawReleaseTimer > 0 || f.drawCancelTimer > 0);
  if (hasDrawAnim && targetPos) {
    const fdx = targetPos.x - pos.x;
    const fdz = targetPos.z - pos.z;
    const flen = Math.max(1e-4, Math.hypot(fdx, fdz));
    const fx = fdx / flen;
    const fz = fdz / flen;
    const rx = fz;
    const rz = -fx;

    const restRight = {
      x: pos.x + rx * (0.56 + leanX) + fx * 0.32,
      y: pos.y + (shoulderY - 0.24),
      z: pos.z + rz * (0.56 + leanX) + fz * 0.32,
    };

    // Active drawing target physically tracks the live stroke tip at hand level
    const drawTarget = {
      x: pos.x + rx * (0.55 + Math.max(-0.35, Math.min(0.65, f.drawHandTip.x * 0.45))) + fx * 0.96,
      y: pos.y + Math.max(1.18, Math.min(2.22, 1.62 + f.drawHandTip.y * 0.42)),
      z: pos.z + rz * (0.55 + Math.max(-0.35, Math.min(0.65, f.drawHandTip.x * 0.45))) + fz * 0.96,
    };

    const blend = Math.max(0, Math.min(1, f.drawHandRaise));
    let handW = {
      x: restRight.x + (drawTarget.x - restRight.x) * blend,
      y: restRight.y + (drawTarget.y - restRight.y) * blend,
      z: restRight.z + (drawTarget.z - restRight.z) * blend,
    };

    // Release animation: brisk forward push toward the opponent as the floating drawing launches
    if (f.drawReleaseTimer > 0) {
      const t = f.drawReleaseTimer / 0.24; // 1 -> 0
      const push = Math.sin(t * Math.PI);
      handW.x += fx * push * 0.88;
      handW.z += fz * push * 0.88;
      handW.y += push * 0.14;
    }

    // Cancel animation: gentle dip/lower back to normal relaxed stance
    if (f.drawCancelTimer > 0 && blend < 0.85) {
      const c = f.drawCancelTimer / 0.32;
      const lower = Math.sin(c * Math.PI);
      handW.y -= lower * 0.28;
      handW.x -= fx * lower * 0.15;
      handW.z -= fz * lower * 0.15;
    }

    const shoulderW = {
      x: pos.x + rx * (0.14 + leanX * 0.5),
      y: pos.y + shoulderY,
      z: pos.z + rz * (0.14 + leanX * 0.5),
    };
    const elbowW = {
      x: (shoulderW.x + handW.x) * 0.5 + rx * 0.18 + fx * 0.08,
      y: (shoulderW.y + handW.y) * 0.5 - 0.14,
      z: (shoulderW.z + handW.z) * 0.5 + rz * 0.18 + fz * 0.08,
    };

    const pHand = project(cam, handW);
    const pElbow = project(cam, elbowW);
    if (pHand && pElbow) {
      armR = { x: pHand.x, y: pHand.y };
      elbowR = { x: pElbow.x, y: pElbow.y };
      if (blend > 0.35 && f.drawReleaseTimer <= 0) {
        drawTipDot = { x: pHand.x, y: pHand.y };
      }
    }
  }

  if (alpha === 1) {
    ctx.strokeStyle = outlineHalo ? '#000000' : '#ffffff';
    ctx.lineWidth = inkWidth + 3.2;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y); ctx.lineTo(kneeL.x, kneeL.y); ctx.lineTo(footL.x, footL.y);
    ctx.moveTo(hip.x, hip.y); ctx.lineTo(kneeR.x, kneeR.y); ctx.lineTo(footR.x, footR.y);
    ctx.moveTo(hip.x, hip.y); ctx.lineTo(shoulder.x, shoulder.y);
    ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(elbowL.x, elbowL.y); ctx.lineTo(armL.x, armL.y);
    ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(elbowR.x, elbowR.y); ctx.lineTo(armR.x, armR.y);
    ctx.stroke();
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = inkWidth;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y); ctx.lineTo(kneeL.x, kneeL.y); ctx.lineTo(footL.x, footL.y);
  ctx.moveTo(hip.x, hip.y); ctx.lineTo(kneeR.x, kneeR.y); ctx.lineTo(footR.x, footR.y);
  ctx.moveTo(hip.x, hip.y); ctx.lineTo(shoulder.x, shoulder.y);
  ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(elbowL.x, elbowL.y); ctx.lineTo(armL.x, armL.y);
  ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(elbowR.x, elbowR.y); ctx.lineTo(armR.x, armR.y);
  ctx.stroke();

  // Tiny crisp casting nib dot on raised hand while actively drawing in mid-air
  if (drawTipDot) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(drawTipDot.x, drawTipDot.y, Math.max(3, inkWidth * 0.95), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(drawTipDot.x, drawTipDot.y, Math.max(2, inkWidth * 0.58), 0, Math.PI * 2);
    ctx.fill();
  }

  // Brief jagged double-sketch outline when taking a hit
  if (alpha === 1 && f.hitReactTimer > 0 && !isDefeated) {
    const jx = (Math.sin(f.hitReactTimer * 65) > 0 ? 1 : -1) * (f.hitReactHeavy ? 3.4 : 2.1);
    const jy = (Math.cos(f.hitReactTimer * 52) > 0 ? 1 : -1) * 1.4;
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.globalAlpha = Math.min(0.68, hitFrac * 0.85);
    ctx.lineWidth = Math.max(1.1, inkWidth * 0.48);
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(hip.x + jx, hip.y + jy); ctx.lineTo(shoulder.x + jx, shoulder.y + jy);
    ctx.moveTo(shoulder.x + jx, shoulder.y + jy); ctx.lineTo(elbowL.x + jx, elbowL.y + jy); ctx.lineTo(armL.x + jx, armL.y + jy);
    ctx.moveTo(shoulder.x + jx, shoulder.y + jy); ctx.lineTo(elbowR.x + jx, elbowR.y + jy); ctx.lineTo(armR.x + jx, armR.y + jy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Head
  ctx.fillStyle = outlineHalo ? '#000000' : '#ffffff';
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = inkWidth;
  ctx.beginPath();
  ctx.arc(head.x, head.y, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Defeated X eyes for unmistakable knockout silhouette
  if (isDefeated && dp > 0.25) {
    const er = headR * 0.22;
    ctx.lineWidth = Math.max(1.3, inkWidth * 0.55);
    ctx.strokeStyle = '#000000';
    for (const side of [-1, 1]) {
      const ex = head.x + side * headR * 0.34;
      const ey = head.y - headR * 0.05;
      ctx.beginPath();
      ctx.moveTo(ex - er, ey - er); ctx.lineTo(ex + er, ey + er);
      ctx.moveTo(ex + er, ey - er); ctx.lineTo(ex - er, ey + er);
      ctx.stroke();
    }
  } else if (!isPlayer && alpha === 1) {
    // Eyes for opponent
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(head.x - headR * 0.3, head.y - headR * 0.05, Math.max(1.2, headR * 0.14), 0, Math.PI * 2);
    ctx.arc(head.x + headR * 0.3, head.y - headR * 0.05, Math.max(1.2, headR * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle low-HP monochrome damage indicators (light scratch marks + tremble ticks)
  if (isCriticalHp && !isDefeated) {
    const wob = Math.sin(f.secondaryPhase * 12) * 1.4;
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(1, inkWidth * 0.42);
    ctx.globalAlpha = 0.65;
    // Small torso cross-scratches
    const mx = (hip.x + shoulder.x) * 0.5;
    const my = (hip.y + shoulder.y) * 0.5;
    ctx.beginPath();
    ctx.moveTo(mx - headR * 0.55, my - headR * 0.25);
    ctx.lineTo(mx + headR * 0.45, my + headR * 0.2);
    // Faint tremble ticks near shoulders
    ctx.moveTo(shoulder.x - headR * 1.55 + wob, shoulder.y - headR * 0.45);
    ctx.lineTo(shoulder.x - headR * 1.85 + wob, shoulder.y - headR * 0.2);
    ctx.moveTo(shoulder.x + headR * 1.55 - wob, shoulder.y - headR * 0.45);
    ctx.lineTo(shoulder.x + headR * 1.85 - wob, shoulder.y - headR * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle monochrome defensive brace arc lines when blocking / intercepting
  if (isBracing) {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.globalAlpha = Math.min(0.85, braceFrac * 0.9);
    ctx.lineWidth = Math.max(1.6, inkWidth * 0.72);
    const guardR = headR * (f.characterId === 'guardian' ? 2.45 : 2.05);
    const gx = shoulder.x + (f.characterId === 'guardian' ? (armL.x - shoulder.x) * 0.55 : 0);
    const gy = shoulder.y;
    ctx.beginPath();
    ctx.arc(gx, gy, guardR, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, gy, guardR + 4.5, -Math.PI * 0.64, -Math.PI * 0.36);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle monochrome dodge speed lines while evading an incoming attack
  if (alpha === 1 && f.dodgeTrailTimer > 0 && !isDefeated) {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.globalAlpha = Math.min(0.55, (f.dodgeTrailTimer / 0.36) * 0.55);
    ctx.lineWidth = Math.max(1.1, inkWidth * 0.46);
    ctx.setLineDash([5, 4]);
    const backX = f.facingX >= 0 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const ly = shoulder.y + (i - 1) * headR * 0.95;
      const sx0 = shoulder.x + backX * headR * (1.2 + i * 0.2);
      ctx.beginPath();
      ctx.moveTo(sx0, ly);
      ctx.lineTo(sx0 + backX * headR * 2.2, ly + 1.5);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  const cid = f.characterId;
  if (cid === 'guardian') {
    const pL = toScreen(leanX - 0.38, shoulderY + 0.08);
    const pR = toScreen(leanX + 0.38, shoulderY + 0.08);
    ctx.lineWidth = inkWidth * 1.15;
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y);
    ctx.lineTo(pR.x, pR.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(head.x - headR * 0.85, head.y - headR * 0.45);
    ctx.lineTo(head.x - headR * 1.25, head.y - headR * 1.25);
    ctx.moveTo(head.x + headR * 0.85, head.y - headR * 0.45);
    ctx.lineTo(head.x + headR * 1.25, head.y - headR * 1.25);
    ctx.moveTo(head.x, head.y - headR);
    ctx.lineTo(head.x, head.y - headR * 1.5);
    ctx.stroke();

    const sw = headR * 1.12;
    const sh = headR * 1.56;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(armL.x - sw * 0.6, armL.y - sh * 0.48);
    ctx.lineTo(armL.x + sw * 0.6, armL.y - sh * 0.48);
    ctx.lineTo(armL.x + sw * 0.55, armL.y + sh * 0.15);
    ctx.lineTo(armL.x, armL.y + sh * 0.58);
    ctx.lineTo(armL.x - sw * 0.55, armL.y + sh * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, inkWidth * 0.55);
    ctx.beginPath();
    ctx.moveTo(armL.x, armL.y - sh * 0.38);
    ctx.lineTo(armL.x, armL.y + sh * 0.42);
    ctx.moveTo(armL.x - sw * 0.42, armL.y - sh * 0.12);
    ctx.lineTo(armL.x + sw * 0.42, armL.y - sh * 0.12);
    ctx.stroke();
  } else if (cid === 'assassin') {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 1.05, head.y + headR * 0.15);
    ctx.lineTo(head.x, head.y - headR * 1.55);
    ctx.lineTo(head.x + headR * 1.05, head.y + headR * 0.15);
    ctx.lineTo(head.x, head.y - headR * 0.45);
    ctx.closePath();
    ctx.fill();

    const windR = Math.sin(f.secondaryPhase * 2.2) * 0.28;
    const sc1 = toScreen(leanX - 0.18 + windR * 0.7, shoulderY - 0.18, isPlayer ? -0.35 : 0.35);
    const sc2 = toScreen(leanX - 0.55 + windR * 1.4, shoulderY - 0.55 + Math.cos(f.secondaryPhase * 2.4) * 0.12, isPlayer ? -0.78 : 0.78);
    ctx.lineWidth = Math.max(1.6, inkWidth * 0.85);
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.quadraticCurveTo(sc1.x, sc1.y, sc2.x, sc2.y);
    ctx.stroke();

    ctx.lineWidth = Math.max(1.5, inkWidth * 0.8);
    ctx.beginPath();
    ctx.moveTo(armR.x, armR.y);
    ctx.lineTo(armR.x + headR * 0.95, armR.y - headR * 0.75);
    ctx.stroke();
  } else if (cid === 'elementalist') {
    const cloakL = toScreen(leanX - 0.52, hipY * 0.45);
    const cloakR = toScreen(leanX + 0.52, hipY * 0.45);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(cloakL.x, cloakL.y);
    ctx.lineTo(cloakR.x, cloakR.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(head.x - headR * 1.65, head.y - headR * 0.55);
    ctx.lineTo(head.x + headR * 1.65, head.y - headR * 0.55);
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 0.95, head.y - headR * 0.55);
    ctx.lineTo(head.x + headR * 0.25, head.y - headR * 2.25);
    ctx.lineTo(head.x + headR * 0.95, head.y - headR * 0.55);
    ctx.closePath();
    ctx.fill();

    if (alpha === 1) {
      const hr = headR * 1.8;
      const rot = f.secondaryPhase * 0.9;
      ctx.lineWidth = Math.max(1.2, inkWidth * 0.55);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = rot + (i / 3) * Math.PI * 2;
        const px = shoulder.x + Math.cos(a) * hr;
        const py = shoulder.y + Math.sin(a) * hr * 0.65;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else if (cid === 'arcanist') {
    const stTop = toScreen(leanX + 0.78, shoulderY + 0.95 + Math.sin(f.secondaryPhase) * 0.08);
    const stBot = toScreen(leanX + 0.78, 0.2);
    ctx.lineWidth = Math.max(1.6, inkWidth * 0.85);
    ctx.beginPath();
    ctx.moveTo(stBot.x, stBot.y);
    ctx.lineTo(stTop.x, stTop.y);
    ctx.stroke();

    const nr = headR * 0.62;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(stTop.x, stTop.y - nr * 1.5);
    ctx.lineTo(stTop.x + nr * 0.7, stTop.y);
    ctx.lineTo(stTop.x, stTop.y + nr * 0.65);
    ctx.lineTo(stTop.x - nr * 0.7, stTop.y);
    ctx.closePath();
    ctx.fill();

    if (alpha === 1) {
      ctx.lineWidth = Math.max(1.2, inkWidth * 0.55);
      ctx.beginPath();
      ctx.arc(head.x, head.y - headR * 1.75, headR * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 2; i++) {
        const a = f.secondaryPhase * 1.7 + i * Math.PI;
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(
          head.x + Math.cos(a) * headR * 1.45,
          head.y - headR * 1.75 + Math.sin(a) * headR * 0.42,
          Math.max(1.8, headR * 0.2),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  } else if (cid === 'sharpshooter') {
    // Tala: sleek crosshair reticle halo + long angled bow/rifle line
    ctx.lineWidth = Math.max(1.3, inkWidth * 0.6);
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR * 1.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.7, inkWidth * 0.85);
    ctx.beginPath();
    ctx.moveTo(armR.x - headR * 0.5, armR.y + headR * 0.3);
    ctx.lineTo(armR.x + headR * 2.1, armR.y - headR * 0.9);
    ctx.stroke();
  } else if (cid === 'illusionist') {
    // Nico: half-filled duality mask & floating phantom twin arc
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, inkWidth * 0.55);
    ctx.beginPath();
    ctx.setLineDash([4, 3]);
    ctx.arc(head.x - headR * 0.85, head.y - headR * 0.3, headR * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (cid === 'chronomancer') {
    // Sabel: hovering clock halo above head with moving hand
    const cy = head.y - headR * 1.85;
    const cr = headR * 0.78;
    ctx.lineWidth = Math.max(1.4, inkWidth * 0.65);
    ctx.beginPath();
    ctx.arc(head.x, cy, cr, 0, Math.PI * 2);
    ctx.stroke();
    const ang = f.secondaryPhase * 2.1;
    ctx.beginPath();
    ctx.moveTo(head.x, cy);
    ctx.lineTo(head.x + Math.cos(ang) * cr * 0.75, cy + Math.sin(ang) * cr * 0.75);
    ctx.stroke();
  } else if (cid === 'summoner') {
    // Ramon: curved horns + twin orbiting ink wisps
    ctx.lineWidth = Math.max(1.6, inkWidth * 0.8);
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 0.7, head.y - headR * 0.6);
    ctx.quadraticCurveTo(head.x - headR * 1.4, head.y - headR * 1.7, head.x - headR * 0.5, head.y - headR * 2.0);
    ctx.moveTo(head.x + headR * 0.7, head.y - headR * 0.6);
    ctx.quadraticCurveTo(head.x + headR * 1.4, head.y - headR * 1.7, head.x + headR * 0.5, head.y - headR * 2.0);
    ctx.stroke();
    for (let i = 0; i < 2; i++) {
      const a = f.secondaryPhase * 1.9 + i * Math.PI;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(shoulder.x + Math.cos(a) * headR * 1.95, shoulder.y + Math.sin(a) * headR * 0.8, Math.max(2, headR * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cid === 'windcaller') {
    // Amihan: flowing twin wind ribbons trailing behind shoulders
    const wave = Math.sin(f.secondaryPhase * 3.0) * headR * 0.45;
    ctx.lineWidth = Math.max(1.4, inkWidth * 0.7);
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y - headR * 0.2);
    ctx.quadraticCurveTo(shoulder.x - headR * 1.4, shoulder.y - headR * 0.8 + wave, shoulder.x - headR * 2.6, shoulder.y - headR * 0.2 - wave);
    ctx.moveTo(shoulder.x, shoulder.y + headR * 0.2);
    ctx.quadraticCurveTo(shoulder.x + headR * 1.3, shoulder.y - headR * 0.6 - wave, shoulder.x + headR * 2.4, shoulder.y + headR * 0.1 + wave);
    ctx.stroke();
  } else if (cid === 'vanguard') {
    // Bayani: bold shoulder pauldrons & tall spear chevron crest
    const pL = toScreen(leanX - 0.44, shoulderY + 0.1);
    const pR = toScreen(leanX + 0.44, shoulderY + 0.1);
    ctx.lineWidth = inkWidth * 1.25;
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y);
    ctx.lineTo(pR.x, pR.y);
    ctx.moveTo(head.x, head.y - headR);
    ctx.lineTo(head.x, head.y - headR * 2.05);
    ctx.lineTo(head.x - headR * 0.45, head.y - headR * 1.55);
    ctx.moveTo(head.x, head.y - headR * 2.05);
    ctx.lineTo(head.x + headR * 0.45, head.y - headR * 1.55);
    ctx.stroke();
  } else if (cid === 'resonator') {
    // Lira: tuning fork prongs + concentric sound arcs
    ctx.lineWidth = Math.max(1.4, inkWidth * 0.68);
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 0.55, head.y - headR * 0.85);
    ctx.lineTo(head.x - headR * 0.55, head.y - headR * 1.85);
    ctx.moveTo(head.x + headR * 0.55, head.y - headR * 0.85);
    ctx.lineTo(head.x + headR * 0.55, head.y - headR * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR * 1.65, -0.8, 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR * 1.65, Math.PI - 0.8, Math.PI + 0.8);
    ctx.stroke();
  } else if (cid === 'tactician') {
    // Datu: wide conical salakot hat & pennant banner
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 1.85, head.y - headR * 0.45);
    ctx.lineTo(head.x, head.y - headR * 1.9);
    ctx.lineTo(head.x + headR * 1.85, head.y - headR * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const poleBot = toScreen(leanX - 0.72, 0.35);
    const poleTop = toScreen(leanX - 0.72, shoulderY + 1.05);
    ctx.beginPath();
    ctx.moveTo(poleBot.x, poleBot.y);
    ctx.lineTo(poleTop.x, poleTop.y);
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(poleTop.x, poleTop.y);
    ctx.lineTo(poleTop.x + headR * 0.9, poleTop.y + headR * 0.35);
    ctx.lineTo(poleTop.x, poleTop.y + headR * 0.75);
    ctx.closePath();
    ctx.fill();
  } else if (cid === 'dreamweaver') {
    // Hiraya: floating crescent moon above head & airy cape
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(head.x, head.y - headR * 1.9, headR * 0.72, 0.3, Math.PI * 1.7);
    ctx.arc(head.x + headR * 0.28, head.y - headR * 1.95, headR * 0.56, Math.PI * 1.65, 0.35, true);
    ctx.closePath();
    ctx.fill();
    const capeL = toScreen(leanX - 0.48, hipY * 0.55);
    ctx.lineWidth = Math.max(1.2, inkWidth * 0.55);
    ctx.beginPath();
    ctx.setLineDash([4, 3]);
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(capeL.x, capeL.y);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (cid === 'radiant') {
    // Sinag: sharp sunburst rays around head
    ctx.lineWidth = Math.max(1.3, inkWidth * 0.62);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + f.secondaryPhase * 0.35;
      ctx.moveTo(head.x + Math.cos(a) * headR * 1.15, head.y + Math.sin(a) * headR * 1.15);
      ctx.lineTo(head.x + Math.cos(a) * headR * 1.78, head.y + Math.sin(a) * headR * 1.78);
    }
    ctx.stroke();
  } else if (cid === 'astralist') {
    // Bituin: tilted planetary ring + 4-point star above head
    ctx.lineWidth = Math.max(1.3, inkWidth * 0.6);
    ctx.save();
    ctx.translate(head.x, head.y - headR * 1.75);
    ctx.rotate(-0.25);
    ctx.beginPath();
    ctx.ellipse(0, 0, headR * 1.45, headR * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(0, -headR * 0.65);
    ctx.lineTo(headR * 0.22, -headR * 0.22);
    ctx.lineTo(headR * 0.65, 0);
    ctx.lineTo(headR * 0.22, headR * 0.22);
    ctx.lineTo(0, headR * 0.65);
    ctx.lineTo(-headR * 0.22, headR * 0.22);
    ctx.lineTo(-headR * 0.65, 0);
    ctx.lineTo(-headR * 0.22, -headR * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (cid === 'trickster') {
    // Kislap: tilted twin jester peaks
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 0.6, head.y - headR * 0.55);
    ctx.lineTo(head.x - headR * 1.6, head.y - headR * 1.85);
    ctx.lineTo(head.x - headR * 0.05, head.y - headR * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(head.x + headR * 0.6, head.y - headR * 0.55);
    ctx.lineTo(head.x + headR * 1.6, head.y - headR * 1.85);
    ctx.lineTo(head.x + headR * 0.05, head.y - headR * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cid === 'spiritcaller') {
    // Diwa: forked spirit antlers + hovering wisp flame
    ctx.lineWidth = Math.max(1.4, inkWidth * 0.65);
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 0.65, head.y - headR * 0.65);
    ctx.lineTo(head.x - headR * 1.35, head.y - headR * 1.8);
    ctx.moveTo(head.x - headR * 1.0, head.y - headR * 1.25);
    ctx.lineTo(head.x - headR * 1.65, head.y - headR * 1.3);
    ctx.moveTo(head.x + headR * 0.65, head.y - headR * 0.65);
    ctx.lineTo(head.x + headR * 1.35, head.y - headR * 1.8);
    ctx.moveTo(head.x + headR * 1.0, head.y - headR * 1.25);
    ctx.lineTo(head.x + headR * 1.65, head.y - headR * 1.3);
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(head.x, head.y - headR * 1.75 + Math.sin(f.secondaryPhase * 3) * 2, headR * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'tideweaver') {
    // Agos: cresting ink wave sash curving behind shoulder
    const w = Math.sin(f.secondaryPhase * 2.5) * headR * 0.35;
    ctx.lineWidth = Math.max(1.7, inkWidth * 0.85);
    ctx.beginPath();
    ctx.moveTo(head.x - headR * 1.5, head.y - headR * 0.9);
    ctx.quadraticCurveTo(head.x, head.y - headR * 2.0 + w, head.x + headR * 1.5, head.y - headR * 0.85);
    ctx.stroke();
  } else if (cid === 'artificer') {
    // Lakan: gear cog halo behind shoulders
    const gx = shoulder.x;
    const gy = head.y - headR * 1.25;
    const gr = headR * 0.95;
    ctx.lineWidth = Math.max(1.3, inkWidth * 0.6);
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    for (let i = 0; i < 6; i++) {
      const a = f.secondaryPhase * 0.9 + (i / 6) * Math.PI * 2;
      ctx.moveTo(gx + Math.cos(a) * gr, gy + Math.sin(a) * gr);
      ctx.lineTo(gx + Math.cos(a) * gr * 1.45, gy + Math.sin(a) * gr * 1.45);
    }
    ctx.stroke();
  } else {
    // Talaia (Alchemist): flask held on hip + rising ink bubbles
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(armR.x + headR * 0.4, armR.y + headR * 0.1, headR * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#000000';
    for (let i = 0; i < 2; i++) {
      const lift = ((f.secondaryPhase * 0.9 + i * 0.5) % 1) * headR * 1.6;
      ctx.beginPath();
      ctx.arc(armR.x + headR * (0.3 + i * 0.3), armR.y - headR * 0.4 - lift, Math.max(1.5, headR * 0.17), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Mastery & challenge monochrome cosmetics (strictly black & white linework)
  if (alpha === 1 && f.cosmetic && f.cosmetic !== 'none') {
    const c = f.cosmetic;
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;

    if (c === 'shield_trim') {
      const l1 = toScreen(leanX - 0.45, shoulderY + 0.24);
      const r1 = toScreen(leanX + 0.45, shoulderY + 0.24);
      ctx.lineWidth = Math.max(1.2, inkWidth * 0.65);
      ctx.beginPath();
      ctx.moveTo(l1.x, l1.y);
      ctx.lineTo(l1.x - headR * 0.55, l1.y - headR * 0.55);
      ctx.moveTo(r1.x, r1.y);
      ctx.lineTo(r1.x + headR * 0.55, r1.y - headR * 0.55);
      ctx.stroke();
    } else if (c === 'smoke_scarf') {
      const wave = Math.sin(f.secondaryPhase * 3.1) * 0.22;
      const t1 = toScreen(leanX - 0.35 + wave, headY - 0.12, isPlayer ? -0.4 : 0.4);
      const t2 = toScreen(leanX - 0.85 + wave * 1.6, headY - 0.36, isPlayer ? -0.95 : 0.95);
      ctx.lineWidth = Math.max(1.8, inkWidth * 0.9);
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(head.x, head.y + headR * 0.55);
      ctx.quadraticCurveTo(t1.x, t1.y, t2.x, t2.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (c === 'ember_dots') {
      for (let i = 0; i < 4; i++) {
        const a = f.secondaryPhase * 2.1 + (i * Math.PI) / 2;
        const dx = Math.cos(a) * headR * 1.85;
        const dy = Math.sin(a) * headR * 0.72;
        ctx.beginPath();
        ctx.arc(shoulder.x + dx, shoulder.y + dy + headR * 0.3, Math.max(1.6, headR * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (c === 'sigil_halo') {
      ctx.lineWidth = Math.max(1.1, inkWidth * 0.48);
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(head.x, head.y - headR * 0.1, headR * 1.55, f.secondaryPhase * 0.8, f.secondaryPhase * 0.8 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (c === 'halo_crest') {
      ctx.lineWidth = Math.max(1.4, inkWidth * 0.65);
      ctx.beginPath();
      ctx.ellipse(head.x, head.y - headR * 1.38, headR * 1.25, headR * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.0, inkWidth * 0.4);
      ctx.beginPath();
      ctx.ellipse(head.x, head.y - headR * 1.38, headR * 1.62, headR * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (c === 'crown_bastion') {
      ctx.lineWidth = Math.max(1.6, inkWidth * 0.78);
      ctx.beginPath();
      ctx.moveTo(head.x - headR * 1.15, head.y - headR * 0.88);
      ctx.lineTo(head.x - headR * 0.9, head.y - headR * 1.85);
      ctx.lineTo(head.x - headR * 0.35, head.y - headR * 1.32);
      ctx.lineTo(head.x, head.y - headR * 2.15);
      ctx.lineTo(head.x + headR * 0.35, head.y - headR * 1.32);
      ctx.lineTo(head.x + headR * 0.9, head.y - headR * 1.85);
      ctx.lineTo(head.x + headR * 1.15, head.y - headR * 0.88);
      ctx.stroke();
    } else if (c === 'twin_trails') {
      const wave = Math.sin(f.secondaryPhase * 2.8) * 0.25;
      ctx.lineWidth = Math.max(1.5, inkWidth * 0.75);
      ctx.beginPath();
      ctx.moveTo(head.x - headR * 0.55, head.y - headR * 0.8);
      ctx.quadraticCurveTo(head.x - headR * 1.5, head.y - headR * 1.65, head.x - headR * 0.95, head.y - headR * 2.25);
      ctx.moveTo(head.x + headR * 0.55, head.y - headR * 0.8);
      ctx.quadraticCurveTo(head.x + headR * 1.5, head.y - headR * 1.65, head.x + headR * 0.95, head.y - headR * 2.25);
      ctx.stroke();
      const dt1 = toScreen(leanX + 0.28 + wave, shoulderY - 0.16, isPlayer ? -0.45 : 0.45);
      const dt2 = toScreen(leanX + 0.7 + wave * 1.5, shoulderY - 0.62, isPlayer ? -0.95 : 0.95);
      ctx.beginPath();
      ctx.moveTo(shoulder.x, shoulder.y);
      ctx.quadraticCurveTo(dt1.x, dt1.y, dt2.x, dt2.y);
      ctx.stroke();
    } else if (c === 'orbit_runes') {
      ctx.lineWidth = Math.max(1.1, inkWidth * 0.5);
      for (let i = 0; i < 4; i++) {
        const a = f.secondaryPhase * 1.65 + (i * Math.PI) / 2;
        const rx = shoulder.x + Math.cos(a) * headR * 2.15;
        const ry = shoulder.y + Math.sin(a) * headR * 0.75;
        const sz = Math.max(2.6, headR * 0.34);
        ctx.beginPath();
        ctx.moveTo(rx, ry - sz);
        ctx.lineTo(rx + sz * 0.65, ry);
        ctx.lineTo(rx, ry + sz);
        ctx.lineTo(rx - sz * 0.65, ry);
        ctx.closePath();
        ctx.fill();
      }
    } else if (c === 'grand_orrery') {
      const cy = head.y - headR * 1.75;
      ctx.lineWidth = Math.max(1.2, inkWidth * 0.5);
      ctx.beginPath();
      ctx.ellipse(head.x, cy, headR * 1.85, headR * 0.45, Math.sin(f.secondaryPhase * 0.6) * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(head.x, cy, headR * 1.35, headR * 0.85, -Math.sin(f.secondaryPhase * 0.6) * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const style = COSMETICS[c]?.renderStyle;
      const wave = Math.sin(f.secondaryPhase * 2.4);
      ctx.lineWidth = Math.max(1.3, inkWidth * 0.62);
      switch (style) {
        case 'crown':
          ctx.beginPath();
          ctx.moveTo(head.x - headR * 1.05, head.y - headR * 0.85);
          ctx.lineTo(head.x - headR * 0.78, head.y - headR * 1.78);
          ctx.lineTo(head.x - headR * 0.28, head.y - headR * 1.25);
          ctx.lineTo(head.x, head.y - headR * 2.0);
          ctx.lineTo(head.x + headR * 0.28, head.y - headR * 1.25);
          ctx.lineTo(head.x + headR * 0.78, head.y - headR * 1.78);
          ctx.lineTo(head.x + headR * 1.05, head.y - headR * 0.85);
          ctx.stroke();
          break;
        case 'horns':
          ctx.beginPath();
          ctx.moveTo(head.x - headR * 0.7, head.y - headR * 0.7);
          ctx.quadraticCurveTo(head.x - headR * 1.55, head.y - headR * 1.45, head.x - headR * 1.1, head.y - headR * 2.05);
          ctx.moveTo(head.x + headR * 0.7, head.y - headR * 0.7);
          ctx.quadraticCurveTo(head.x + headR * 1.55, head.y - headR * 1.45, head.x + headR * 1.1, head.y - headR * 2.05);
          ctx.stroke();
          break;
        case 'plume':
          ctx.beginPath();
          ctx.moveTo(head.x, head.y - headR * 0.95);
          ctx.quadraticCurveTo(head.x + headR * (0.9 + wave * 0.2), head.y - headR * 1.95, head.x - headR * (0.55 - wave * 0.25), head.y - headR * 2.25);
          ctx.quadraticCurveTo(head.x - headR * 0.15, head.y - headR * 1.55, head.x, head.y - headR * 0.95);
          ctx.stroke();
          break;
        case 'visor':
          ctx.lineWidth = Math.max(1.8, inkWidth * 0.82);
          ctx.beginPath();
          ctx.moveTo(head.x - headR * 0.9, head.y - headR * 0.12);
          ctx.lineTo(head.x + headR * 0.9, head.y - headR * 0.12);
          ctx.stroke();
          break;
        case 'mask':
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(head.x - headR * 0.82, head.y - headR * 0.2);
          ctx.lineTo(head.x + headR * 0.82, head.y - headR * 0.2);
          ctx.lineTo(head.x + headR * 0.56, head.y + headR * 0.65);
          ctx.lineTo(head.x, head.y + headR * 0.92);
          ctx.lineTo(head.x - headR * 0.56, head.y + headR * 0.65);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = strokeColor;
          break;
        case 'cloak': {
          const swing = wave * headR * 0.26;
          ctx.beginPath();
          ctx.moveTo(shoulder.x - headR * 0.9, shoulder.y);
          ctx.quadraticCurveTo(shoulder.x - headR * 1.65 + swing, shoulder.y + headR * 2.1, shoulder.x - headR * 1.1 + swing, shoulder.y + headR * 3.15);
          ctx.moveTo(shoulder.x + headR * 0.9, shoulder.y);
          ctx.quadraticCurveTo(shoulder.x + headR * 1.65 + swing, shoulder.y + headR * 2.1, shoulder.x + headR * 1.1 + swing, shoulder.y + headR * 3.15);
          ctx.stroke();
          break;
        }
        case 'armor':
          ctx.beginPath();
          ctx.moveTo(shoulder.x - headR * 0.95, shoulder.y + headR * 0.15);
          ctx.lineTo(shoulder.x + headR * 0.95, shoulder.y + headR * 0.15);
          ctx.lineTo(shoulder.x + headR * 0.72, shoulder.y + headR * 1.35);
          ctx.lineTo(shoulder.x, shoulder.y + headR * 1.65);
          ctx.lineTo(shoulder.x - headR * 0.72, shoulder.y + headR * 1.35);
          ctx.closePath();
          ctx.stroke();
          break;
        case 'scarf': {
          const t1 = toScreen(leanX - 0.35 + wave * 0.2, headY - 0.14, isPlayer ? -0.4 : 0.4);
          const t2 = toScreen(leanX - 0.88 + wave * 0.32, headY - 0.4, isPlayer ? -0.95 : 0.95);
          ctx.lineWidth = Math.max(1.8, inkWidth * 0.85);
          ctx.beginPath();
          ctx.moveTo(head.x, head.y + headR * 0.55);
          ctx.quadraticCurveTo(t1.x, t1.y, t2.x, t2.y);
          ctx.stroke();
          break;
        }
        case 'wings': {
          const flap = wave * headR * 0.28;
          ctx.beginPath();
          ctx.moveTo(shoulder.x - headR * 0.55, shoulder.y + headR * 0.3);
          ctx.quadraticCurveTo(shoulder.x - headR * 2.4, shoulder.y - headR * 0.95 + flap, shoulder.x - headR * 2.0, shoulder.y + headR * 1.25 + flap);
          ctx.moveTo(shoulder.x + headR * 0.55, shoulder.y + headR * 0.3);
          ctx.quadraticCurveTo(shoulder.x + headR * 2.4, shoulder.y - headR * 0.95 + flap, shoulder.x + headR * 2.0, shoulder.y + headR * 1.25 + flap);
          ctx.stroke();
          break;
        }
        case 'banner': {
          const bx = shoulder.x + (isPlayer ? -headR * 1.25 : headR * 1.25);
          ctx.beginPath();
          ctx.moveTo(bx, shoulder.y + headR * 1.1);
          ctx.lineTo(bx, head.y - headR * 2.2);
          ctx.lineTo(bx + (isPlayer ? -headR * 1.25 : headR * 1.25), head.y - headR * 1.75 + wave * headR * 0.22);
          ctx.lineTo(bx, head.y - headR * 1.25);
          ctx.stroke();
          break;
        }
        case 'pauldron':
          ctx.beginPath();
          ctx.arc(shoulder.x - headR * 0.95, shoulder.y + headR * 0.15, headR * 0.55, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(shoulder.x + headR * 0.95, shoulder.y + headR * 0.15, headR * 0.55, Math.PI, Math.PI * 2);
          ctx.stroke();
          break;
        case 'gauntlet':
          ctx.lineWidth = Math.max(2.1, inkWidth * 0.92);
          ctx.beginPath();
          ctx.arc(armL.x, armL.y, Math.max(2.6, headR * 0.35), 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(armR.x, armR.y, Math.max(2.6, headR * 0.35), 0, Math.PI * 2);
          ctx.stroke();
          break;
        case 'orb':
          for (let i = 0; i < 2; i++) {
            const a = f.secondaryPhase * 1.9 + i * Math.PI;
            const ox = shoulder.x + Math.cos(a) * headR * 2.05;
            const oy = shoulder.y + Math.sin(a) * headR * 0.65;
            ctx.beginPath();
            ctx.arc(ox, oy, Math.max(2.2, headR * 0.28), 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        case 'halo':
          ctx.beginPath();
          ctx.ellipse(head.x, head.y - headR * 1.45, headR * 1.35, headR * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        case 'sigil':
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(head.x, head.y - headR * 0.05, headR * 1.65, f.secondaryPhase * 0.9, f.secondaryPhase * 0.9 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          break;
        case 'orrery': {
          const cy = head.y - headR * 1.65;
          ctx.beginPath();
          ctx.ellipse(head.x, cy, headR * 1.75, headR * 0.42, wave * 0.3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.ellipse(head.x, cy, headR * 1.25, headR * 0.8, -wave * 0.45, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          break;
        }
        case 'feathers':
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(shoulder.x + side * headR * 0.8, shoulder.y + headR * 0.25);
            ctx.quadraticCurveTo(
              shoulder.x + side * headR * 1.9,
              shoulder.y - headR * 0.65 + wave * headR * 0.25,
              shoulder.x + side * headR * 2.25,
              shoulder.y + headR * 0.65 + wave * headR * 0.25
            );
            ctx.stroke();
          }
          break;
        case 'waves':
          ctx.beginPath();
          ctx.arc(shoulder.x, shoulder.y + headR * 0.7, headR * 1.75, f.secondaryPhase * 1.6, f.secondaryPhase * 1.6 + Math.PI * 1.2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(shoulder.x, shoulder.y + headR * 0.7, headR * 2.15, f.secondaryPhase * 1.6 + Math.PI, f.secondaryPhase * 1.6 + Math.PI * 2.1);
          ctx.stroke();
          break;
        case 'gears': {
          const gx = shoulder.x + headR * 1.8;
          const gy = shoulder.y - headR * 0.25;
          const gr = Math.max(3.5, headR * 0.5);
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 6; i++) {
            const a = f.secondaryPhase * 1.5 + (i * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(gx + Math.cos(a) * gr, gy + Math.sin(a) * gr);
            ctx.lineTo(gx + Math.cos(a) * (gr + 2.5), gy + Math.sin(a) * (gr + 2.5));
            ctx.stroke();
          }
          break;
        }
        case 'flasks':
          for (let i = 0; i < 2; i++) {
            const fx = shoulder.x + (i === 0 ? -headR * 1.35 : headR * 1.35);
            const fy = shoulder.y + headR * 0.9;
            ctx.beginPath();
            ctx.arc(fx, fy, Math.max(2.4, headR * 0.34), 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(fx, fy - headR * 0.34);
            ctx.lineTo(fx, fy - headR * 0.68);
            ctx.stroke();
          }
          break;
        case 'spirit': {
          const sa = f.secondaryPhase * 1.8;
          const sx = head.x + Math.cos(sa) * headR * 1.95;
          const sy = head.y - headR * 0.95 + Math.sin(sa * 2) * headR * 0.32;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(2.8, headR * 0.38), 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(sx, sy + headR * 0.38);
          ctx.quadraticCurveTo(sx - headR * 0.25, sy + headR * 0.9, sx + headR * 0.1, sy + headR * 1.2);
          ctx.stroke();
          break;
        }
        case 'stars':
          for (let i = 0; i < 3; i++) {
            const a = f.secondaryPhase * 1.4 + (i * Math.PI * 2) / 3;
            const stx = head.x + Math.cos(a) * headR * 1.9;
            const sty = head.y - headR * 0.8 + Math.sin(a) * headR * 0.6;
            const sz = Math.max(2.4, headR * 0.32);
            ctx.beginPath();
            ctx.moveTo(stx, sty - sz);
            ctx.lineTo(stx + sz * 0.35, sty - sz * 0.35);
            ctx.lineTo(stx + sz, sty);
            ctx.lineTo(stx + sz * 0.35, sty + sz * 0.35);
            ctx.lineTo(stx, sty + sz);
            ctx.lineTo(stx - sz * 0.35, sty + sz * 0.35);
            ctx.lineTo(stx - sz, sty);
            ctx.lineTo(stx - sz * 0.35, sty - sz * 0.35);
            ctx.closePath();
            ctx.fill();
          }
          break;
        default:
          break;
      }
    }
    ctx.restore();
  }

  // Hiraya Dream Veil: rippling distortion arcs obscuring exact silhouette
  if (alpha === 1 && f.dreamVeilTimer > 0 && !isDefeated) {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(1.2, inkWidth * 0.48);
    ctx.globalAlpha = Math.min(0.62, 0.28 + Math.sin(f.secondaryPhase * 8) * 0.14);
    ctx.setLineDash([6, 5]);
    const vr = headR * 2.55;
    for (let i = 0; i < 3; i++) {
      const a0 = f.secondaryPhase * (1.8 + i * 0.45) + i * 2.1;
      const offX = Math.sin(f.secondaryPhase * 5 + i) * headR * 0.28;
      ctx.beginPath();
      ctx.arc(shoulder.x + offX, shoulder.y + (i - 1) * headR * 0.35, vr + i * 5, a0, a0 + Math.PI * 1.15);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, cam: CameraBasis, p: Projectile): void {
  const center = project(cam, p.pos);
  if (!center) return;

  // Crisp lightweight motion trail lines
  if (p.trail.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < p.trail.length; i++) {
      const a = project(cam, p.trail[i - 1]);
      const b = project(cam, p.trail[i]);
      if (!a || !b) continue;
      const frac = i / p.trail.length;
      ctx.strokeStyle = `rgba(0,0,0,${(frac * (p.specialType === 'zslash' ? 0.55 : 0.26)).toFixed(2)})`;
      ctx.lineWidth = Math.max(1, frac * 2.8);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  const pts = p.stroke.points;
  if (pts.length < 2) return;

  const powerRatio = Math.max(
    0.45,
    Math.min(1.15, Math.sqrt(p.remainingPower / Math.max(1, p.originalPower)))
  );
  const scale = center.scale * powerRatio;
  const isStrong = p.remainingPower >= 32;
  const strokeW = Math.max(
    2.2,
    Math.min(9.5, (2.2 + p.remainingPower * 0.08) * (center.scale / 46))
  );

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const screenPts = pts.map((pt) => ({
    x: center.x + pt.x * scale,
    y: center.y - pt.y * scale,
  }));

  // Crisp white halo keeps exact drawing ultra-visible over rocks, crates, walls, and sky
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = strokeW + 4.4;
  ctx.beginPath();
  ctx.moveTo(screenPts[0].x, screenPts[0].y);
  for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
  ctx.stroke();

  // Stronger projectiles show a distinct double-ink outer echo frame
  if (isStrong) {
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = strokeW + 2.8;
    ctx.beginPath();
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = strokeW + 1.2;
    ctx.beginPath();
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
    ctx.stroke();
  }

  // Exact user drawing rendered in pure black ink!
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = strokeW;
  ctx.beginPath();
  ctx.moveTo(screenPts[0].x, screenPts[0].y);
  for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
  ctx.stroke();

  // Character-specific special flourishes (ordinary freehand projectiles remain completely untouched!)
  const rScreen = Math.max(10, p.hitRadius * center.scale * powerRatio);
  if (p.isCataclysm) {
    // Massive Arcane Cataclysm triple glyph sphere
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center.x, center.y, rScreen * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(2, strokeW * 0.65);
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, rScreen * 1.15, p.rotationAngle, p.rotationAngle + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, rScreen * 1.42, -p.rotationAngle * 1.3, -p.rotationAngle * 1.3 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.specialType === 'diamond') {
    // Heavy Fortress Shot outer rhombus frame
    const hw = Math.max(12, rScreen * 1.08);
    ctx.lineWidth = Math.max(2.0, strokeW * 0.65);
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - hw);
    ctx.lineTo(center.x + hw, center.y);
    ctx.lineTo(center.x, center.y + hw);
    ctx.lineTo(center.x - hw, center.y);
    ctx.closePath();
    ctx.stroke();
  } else if (p.specialType === 'box') {
    const hw = Math.max(10, p.stroke.halfWidth * scale * 1.12);
    const hh = Math.max(10, p.stroke.halfHeight * scale * 1.12);
    ctx.lineWidth = Math.max(1.5, strokeW * 0.55);
    ctx.strokeRect(center.x - hw, center.y - hh, hw * 2, hh * 2);
  } else if (p.specialType === 'circle') {
    ctx.lineWidth = Math.max(1.3, strokeW * 0.45);
    ctx.setLineDash(p.isExplosive ? [3, 4] : [6, 5]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, rScreen * (p.isExplosive ? 1.24 + Math.sin(p.age * 16) * 0.08 : 1.18), p.rotationAngle, p.rotationAngle + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const tickCount = p.isExplosive ? 6 : 4;
    for (let k = 0; k < tickCount; k++) {
      const a = p.rotationAngle + (k * Math.PI * 2) / tickCount;
      ctx.beginPath();
      ctx.moveTo(center.x + Math.cos(a) * rScreen * 1.02, center.y + Math.sin(a) * rScreen * 1.02);
      ctx.lineTo(center.x + Math.cos(a) * rScreen * 1.36, center.y + Math.sin(a) * rScreen * 1.36);
      ctx.stroke();
    }
  } else if (p.specialType === 'zslash') {
    ctx.lineWidth = Math.max(1.4, strokeW * 0.48);
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath();
      ctx.moveTo(center.x + k * rScreen * 0.72, center.y - rScreen * 0.55);
      ctx.lineTo(center.x + k * rScreen * 1.12, center.y);
      ctx.lineTo(center.x + k * rScreen * 0.72, center.y + rScreen * 0.55);
      ctx.stroke();
    }
  } else if (p.specialType === 'caret') {
    ctx.lineWidth = Math.max(1.2, strokeW * 0.45);
    ctx.beginPath();
    ctx.moveTo(center.x - rScreen * 1.15, center.y);
    ctx.lineTo(center.x + rScreen * 1.15, center.y);
    ctx.stroke();
  } else if (p.specialType === 'triangle') {
    ctx.fillStyle = '#000000';
    for (let k = 0; k < 3; k++) {
      const a = p.age * (p.isFrost ? 3.2 : 5.2) + (k * Math.PI * 2) / 3;
      const sx = center.x + Math.cos(a) * rScreen * 1.08;
      const sy = center.y + Math.sin(a) * rScreen * 1.08;
      if (p.isFrost) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx + 3.5, sy);
        ctx.lineTo(sx, sy + 4);
        ctx.lineTo(sx - 3.5, sy);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, strokeW * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Seeking Sigil indicator: rotating reticle tick so curved homing shots read unmistakably
  if (p.isSeeking) {
    const rot = p.age * 5.2;
    ctx.lineWidth = Math.max(1.2, strokeW * 0.44);
    ctx.strokeStyle = '#000000';
    for (let k = 0; k < 2; k++) {
      const a = rot + k * Math.PI;
      const sx = center.x + Math.cos(a) * rScreen * 1.28;
      const sy = center.y + Math.sin(a) * rScreen * 1.28;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 3.5);
      ctx.lineTo(sx + 3.5, sy);
      ctx.lineTo(sx, sy + 3.5);
      ctx.lineTo(sx - 3.5, sy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Pinpoint Bolt: crisp high-velocity needle crosshair
  if (p.isPinpoint) {
    const rP = Math.max(9, rScreen * 0.92);
    ctx.lineWidth = Math.max(1.2, strokeW * 0.42);
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(center.x - rP * 1.35, center.y);
    ctx.lineTo(center.x - rP * 0.55, center.y);
    ctx.moveTo(center.x + rP * 0.55, center.y);
    ctx.lineTo(center.x + rP * 1.35, center.y);
    ctx.moveTo(center.x, center.y - rP * 1.35);
    ctx.lineTo(center.x, center.y - rP * 0.55);
    ctx.moveTo(center.x, center.y + rP * 0.55);
    ctx.lineTo(center.x, center.y + rP * 1.35);
    ctx.stroke();
  }

  // Ricochet Mark: angled bank chevron indicator while bounces remain
  if (p.bouncesLeft && p.bouncesLeft > 0) {
    const rB = Math.max(8, rScreen * 1.08);
    ctx.lineWidth = Math.max(1.3, strokeW * 0.44);
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(center.x - rB * 0.5, center.y - rB);
    ctx.lineTo(center.x + rB * 0.5, center.y - rB * 0.72);
    ctx.lineTo(center.x - rB * 0.1, center.y - rB * 0.4);
    ctx.stroke();
  }

  // Wind Cutter: slim curved crescent blade flourish
  if (p.isWindCutter) {
    const rW = Math.max(11, rScreen * 1.18);
    const dir = p.curveDir ?? 1;
    ctx.lineWidth = Math.max(1.5, strokeW * 0.48);
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.arc(center.x - dir * rW * 0.25, center.y, rW, -0.75 + p.age * 4 * dir, 0.95 + p.age * 4 * dir);
    ctx.stroke();
  }

  // Echo Shot: concentric dashed resonance arc
  if (p.isEchoChord) {
    const rE = Math.max(10, rScreen * 1.24);
    ctx.lineWidth = Math.max(1.2, strokeW * 0.4);
    ctx.strokeStyle = '#000000';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, rE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Counterforce Return Shot: sharp double chevron shield glint
  if (p.isCounterShot) {
    const rC = Math.max(9, rScreen * 1.02);
    ctx.lineWidth = Math.max(1.6, strokeW * 0.5);
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(center.x - rC * 0.85, center.y - rC * 0.45);
    ctx.lineTo(center.x, center.y - rC * 1.05);
    ctx.lineTo(center.x + rC * 0.85, center.y - rC * 0.45);
    ctx.stroke();
  }

  // Sinag Light Lance / Prism Split beam: crisp double-line radiant needle
  if (p.isLightLance || p.isPrismBeam) {
    const len = Math.max(14, rScreen * (p.isLightLance ? 2.15 : 1.55));
    const dir = p.vel.x !== 0 || p.vel.z !== 0 ? Math.atan2(p.vel.z, p.vel.x) : 0;
    const vx = p.vel.x;
    const vz = p.vel.z;
    const vLen = Math.max(1e-3, Math.hypot(vx, vz));
    const tailPt = project(cam, {
      x: p.pos.x - (vx / vLen) * (p.isLightLance ? 2.2 : 1.35),
      y: p.pos.y,
      z: p.pos.z - (vz / vLen) * (p.isLightLance ? 2.2 : 1.35),
    });
    if (tailPt) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = strokeW + 3.2;
      ctx.beginPath();
      ctx.moveTo(tailPt.x, tailPt.y);
      ctx.lineTo(center.x, center.y);
      ctx.stroke();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(1.8, strokeW * (p.isLightLance ? 0.8 : 0.58));
      ctx.beginPath();
      ctx.moveTo(tailPt.x, tailPt.y);
      ctx.lineTo(center.x, center.y);
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(1.2, strokeW * 0.4);
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(center.x - len * 0.35, center.y);
    ctx.lineTo(center.x + len * 0.35, center.y);
    ctx.moveTo(center.x, center.y - Math.max(6, rScreen * 0.68));
    ctx.lineTo(center.x, center.y + Math.max(6, rScreen * 0.68));
    ctx.stroke();
    void dir;
  }

  // Bituin Star Shot: crisp 4-point astral star silhouette
  if (p.isStarShot) {
    const sr = Math.max(8, rScreen * 1.15);
    const rot = p.age * 3.8;
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = rot + (k * Math.PI) / 4;
      const rr = k % 2 === 0 ? sr : sr * 0.34;
      const px = center.x + Math.cos(a) * rr;
      const py = center.y + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Hiraya Wandering Ink: dashed drift ring while turn is armed
  if (p.wanderingTurnLeft && p.wanderingTurnLeft > 0) {
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, rScreen * 1.25, p.age * 4, p.age * 4 + Math.PI * 1.45);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Kislap Zigzag Shot: sharp erratic zig tick mark while turns remain
  if (p.zigzagTurnsLeft && p.zigzagTurnsLeft > 0) {
    const zr = Math.max(7, rScreen * 0.92);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(center.x - zr, center.y - zr * 0.5);
    ctx.lineTo(center.x - zr * 0.35, center.y - zr * 0.95);
    ctx.lineTo(center.x + zr * 0.35, center.y - zr * 0.35);
    ctx.lineTo(center.x + zr, center.y - zr * 0.85);
    ctx.stroke();
  }

  // Water Arc: sweeping monochrome crescent wave
  if (p.isWaterArc) {
    const rW = Math.max(12, rScreen * 1.32);
    const dir = p.curveDir ?? 1;
    ctx.lineWidth = Math.max(2.0, strokeW * 0.58);
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.arc(center.x - dir * rW * 0.22, center.y, rW, -0.95, 0.95);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(center.x - dir * rW * 0.08, center.y, rW * 0.72, -0.75, 0.75);
    ctx.stroke();
  }

  // Bubbling Ink: cluster of small hollow/filled ink bubbles
  if (p.isBubbling) {
    const rB = Math.max(7, rScreen * 0.85);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#000000';
    for (let i = 0; i < 4; i++) {
      const a = p.age * 4.5 + (i * Math.PI * 2) / 4;
      const bx = center.x + Math.cos(a) * rB * 0.95;
      const by = center.y + Math.sin(a) * rB * 0.78;
      const rad = i % 2 === 0 ? 3.2 : 2.3;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Droplet: compact ink teardrop outline
  if (p.isDroplet) {
    const rD = Math.max(5.5, rScreen * 0.72);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(center.x, center.y, rD * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Spirit Bolt: tiny diamond spirit wisp aura
  if (p.isSpiritBolt) {
    const rS = Math.max(7, rScreen * 1.1);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - rS);
    ctx.lineTo(center.x + rS * 0.72, center.y);
    ctx.lineTo(center.x, center.y + rS);
    ctx.lineTo(center.x - rS * 0.72, center.y);
    ctx.closePath();
    ctx.stroke();
  }

  // Mech Bolt: crisp gear/bolt crosshair tick
  if (p.isMechBolt) {
    const rM = Math.max(6.5, rScreen * 0.95);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(center.x - rM * 0.55, center.y - rM * 0.55, rM * 1.1, rM * 1.1);
  }

  // Stasis Seal: hovering clock-stop diamond & ticks while frozen
  if (p.frozenTimer && p.frozenTimer > 0) {
    const rF = Math.max(14, rScreen * 1.35);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#000000';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, rF, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - rF * 1.18);
    ctx.lineTo(center.x + rF * 1.18, center.y);
    ctx.lineTo(center.x, center.y + rF * 1.18);
    ctx.lineTo(center.x - rF * 1.18, center.y);
    ctx.closePath();
    ctx.stroke();
  }

  // Remaining-power readout tucked beneath projectile
  if (p.damageMultiplier >= 0 && center.scale > 12) {
    const label = String(Math.max(1, Math.round(p.remainingPower)));
    ctx.font = `700 ${Math.max(9, Math.min(14, center.scale * 0.3))}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const ty = center.y + rScreen * 0.85 + 3;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.strokeText(label, center.x, ty);
    ctx.fillStyle = '#000000';
    ctx.fillText(label, center.x, ty);
  }

  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, cam: CameraBasis, pt: InkParticle): void {
  const p = project(cam, pt.pos);
  if (!p) return;
  const frac = 1 - pt.life / pt.maxLife;
  if (frac <= 0) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, frac);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  if (pt.kind === 'drop') {
    const r = Math.max(1.2, pt.size * frac * (p.scale / 52));
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (pt.kind === 'spark') {
    const end = project(cam, {
      x: pt.pos.x + pt.vel.x * 0.05,
      y: pt.pos.y + pt.vel.y * 0.05,
      z: pt.pos.z + pt.vel.z * 0.05,
    });
    if (end) {
      ctx.lineWidth = Math.max(1.2, 2.8 * frac);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
  } else if (pt.kind === 'line') {
    const dx = Math.cos(pt.angle) * pt.length * p.scale * 0.7;
    const dy = Math.sin(pt.angle) * pt.length * p.scale * 0.3;
    ctx.lineWidth = Math.max(1, 2.2 * frac);
    ctx.beginPath();
    ctx.moveTo(p.x - dx, p.y - dy);
    ctx.lineTo(p.x + dx, p.y + dy);
    ctx.stroke();
  } else if (pt.kind === 'ring') {
    const r = Math.max(4, pt.size * p.scale);
    ctx.lineWidth = Math.max(1.2, 3.4 * frac);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (pt.kind === 'starburst') {
    // Distinct jagged monochrome comic impact burst for direct character hits
    const outerR = Math.max(8, pt.size * p.scale * 1.15);
    const innerR = outerR * 0.42;
    const spikes = 9;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = pt.angle + (i * Math.PI) / spikes;
      const r = i % 2 === 0 ? outerR : innerR;
      const vx = p.x + Math.cos(a) * r;
      const vy = p.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, 3.2 * frac);
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  } else if (pt.kind === 'splinter') {
    // Tumbling hand-drawn wooden crate plank shard
    const half = Math.max(3, pt.length * p.scale * 0.42);
    const dx = Math.cos(pt.angle) * half;
    const dy = Math.sin(pt.angle) * half;
    ctx.lineWidth = Math.max(2, pt.size * 1.15);
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(p.x - dx, p.y - dy);
    ctx.lineTo(p.x + dx, p.y + dy);
    ctx.stroke();
  } else if (pt.kind === 'shard') {
    // Crisp frost diamond shard
    const sz = Math.max(3, pt.length * p.scale * 0.34);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(pt.angle);
    ctx.beginPath();
    ctx.moveTo(0, -sz);
    ctx.lineTo(sz * 0.55, 0);
    ctx.lineTo(0, sz);
    ctx.lineTo(-sz * 0.55, 0);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  } else if (pt.kind === 'vortex') {
    const r = Math.max(3, pt.size * (p.scale / 45));
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, pt.angle, pt.angle + Math.PI * 1.3);
    ctx.stroke();
  } else if (pt.kind === 'pencil_shard') {
    // Fragment-like pencil stroke scattering outward when a projectile is destroyed
    const half = Math.max(3, pt.length * p.scale * 0.44);
    const dx = Math.cos(pt.angle) * half;
    const dy = Math.sin(pt.angle) * half;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, pt.size * frac);
    ctx.beginPath();
    ctx.moveTo(p.x - dx, p.y - dy);
    ctx.lineTo(p.x + dx, p.y + dy);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.8, pt.size * 0.45 * frac);
    ctx.beginPath();
    ctx.moveTo(p.x - dx * 0.7 + 1.5, p.y - dy * 0.7 + 1.2);
    ctx.lineTo(p.x + dx * 0.7 + 1.5, p.y + dy * 0.7 + 1.2);
    ctx.stroke();
  } else if (pt.kind === 'reflect_arc') {
    // Distinct concentric monochrome reflection wave chevron
    const r = Math.max(10, pt.size * p.scale * 0.52);
    const dirX = Math.cos(pt.angle) * cam.right.x + Math.sin(pt.angle) * cam.right.z;
    const facingScreen = dirX >= 0 ? 0 : Math.PI;
    ctx.lineWidth = Math.max(1.8, 3.6 * frac);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, facingScreen - 0.85, facingScreen + 0.85);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, 2.2 * frac);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.68, facingScreen - 0.7, facingScreen + 0.7);
    ctx.stroke();
  } else if (pt.kind === 'cancel_x') {
    // Bold crossed X sketch burst for equal-power projectile cancellations
    const r = Math.max(10, pt.size * p.scale * 0.58);
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.2, 5.2 * frac);
    ctx.beginPath();
    ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r);
    ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r);
    ctx.stroke();
  } else if (pt.kind === 'clash_win') {
    // Directional winner ink chevron pointing along the surviving projectile's path
    const r = Math.max(10, pt.size * p.scale * 0.5);
    const dirRx = Math.cos(pt.angle) * cam.right.x + Math.sin(pt.angle) * cam.right.z;
    const dirRy = -(Math.cos(pt.angle) * cam.forward.x + Math.sin(pt.angle) * cam.forward.z) * 0.55;
    const scrAngle = Math.atan2(dirRy, dirRx);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(scrAngle);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2.2, 4.4 * frac);
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.72);
    ctx.lineTo(r * 0.55, 0);
    ctx.lineTo(-r * 0.5, r * 0.72);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawBarrier(ctx: CanvasRenderingContext2D, cam: CameraBasis, b: ArenaBarrier): void {
  const flashInvert = b.hitFlashTimer > 0 && Math.floor(b.hitFlashTimer * 35) % 2 === 0;
  const dmgRatio = 1 - b.hp / Math.max(1, b.maxHp);

  ctx.save();
  if (b.kind === 'aegis_wall' || b.kind === 'reflective_wall') {
    const isReflect = b.kind === 'reflective_wall';
    const tx = -b.nz;
    const tz = b.nx;
    const v0 = { x: b.x - tx * b.halfWidth, y: 0, z: b.z - tz * b.halfWidth };
    const v1 = { x: b.x + tx * b.halfWidth, y: 0, z: b.z + tz * b.halfWidth };
    const v2 = { x: b.x + tx * b.halfWidth, y: b.height, z: b.z + tz * b.halfWidth };
    const v3 = { x: b.x - tx * b.halfWidth, y: b.height, z: b.z - tz * b.halfWidth };

    const pts = drawQuad3D(
      ctx,
      cam,
      v0,
      v1,
      v2,
      v3,
      flashInvert ? '#000000' : isReflect ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.9)',
      flashInvert ? '#ffffff' : '#000000',
      isReflect ? 3.0 : 2.6
    );
    if (pts) {
      if (isReflect) {
        // Mirror double-bevel inner border + crisp diagonal sheen lines
        ctx.strokeStyle = flashInvert ? 'rgba(255,255,255,0.85)' : '#000000';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let s = 1; s <= 3; s++) {
          const u = s / 4;
          const bx = pts[0].x + (pts[1].x - pts[0].x) * (u - 0.12);
          const by = pts[0].y + (pts[1].y - pts[0].y) * (u - 0.12);
          const txP = pts[3].x + (pts[2].x - pts[3].x) * (u + 0.12);
          const tyP = pts[3].y + (pts[2].y - pts[3].y) * (u + 0.12);
          ctx.moveTo(bx, by);
          ctx.lineTo(txP, tyP);
        }
        ctx.stroke();
        // Centered mirror diamond glyph
        const cx = (pts[0].x + pts[2].x) * 0.5;
        const cy = (pts[0].y + pts[2].y) * 0.5;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11);
        ctx.lineTo(cx + 9, cy);
        ctx.lineTo(cx, cy + 11);
        ctx.lineTo(cx - 9, cy);
        ctx.closePath();
        ctx.stroke();
      } else {
        // Shield vertical slat hatching
        ctx.strokeStyle = flashInvert ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.42)';
        ctx.lineWidth = 1.25;
        for (let i = 1; i <= 4; i++) {
          const u = i / 5;
          ctx.beginPath();
          ctx.moveTo(pts[0].x + (pts[1].x - pts[0].x) * u, pts[0].y + (pts[1].y - pts[0].y) * u);
          ctx.lineTo(pts[3].x + (pts[2].x - pts[3].x) * u, pts[3].y + (pts[2].y - pts[3].y) * u);
          ctx.stroke();
        }
      }
      if (dmgRatio > 0.25) {
        const cx = (pts[0].x + pts[2].x) * 0.5;
        const cy = (pts[0].y + pts[2].y) * 0.5;
        ctx.strokeStyle = flashInvert ? '#ffffff' : '#000000';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 12);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + 12, cy + 8);
        ctx.stroke();
      }
    }
  } else {
    // Iron Citadel circular fortress dome OR mobile Aegis Dome
    const isDome = b.kind === 'aegis_dome';
    const base = project(cam, { x: b.x, y: 0.08, z: b.z });
    const mid = project(cam, { x: b.x, y: b.height * 0.52, z: b.z });
    if (base && mid) {
      const r = b.radius * base.scale;
      ctx.strokeStyle = flashInvert ? '#ffffff' : '#000000';
      ctx.fillStyle = flashInvert ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = isDome ? 2.4 : 3.2;
      if (isDome) ctx.setLineDash([9, 4]);
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.setLineDash(isDome ? [5, 4] : [7, 5]);
      ctx.lineWidth = isDome ? 1.8 : 2.2;
      ctx.beginPath();
      ctx.ellipse(mid.x, mid.y, r * 0.92, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const ribCount = isDome ? 6 : 8;
      for (let i = 0; i < ribCount; i++) {
        const a = (i / ribCount) * Math.PI * 2;
        drawLine3D(
          ctx,
          cam,
          { x: b.x + Math.cos(a) * b.radius, y: 0, z: b.z + Math.sin(a) * b.radius },
          { x: b.x + Math.cos(a) * b.radius * 0.82, y: b.height, z: b.z + Math.sin(a) * b.radius * 0.82 }
        );
      }
    }
  }
  ctx.restore();
}

function drawGravityWell(ctx: CanvasRenderingContext2D, cam: CameraBasis, gw: GravityWellEntity): void {
  const c = project(cam, gw.pos);
  if (!c) return;
  const r = Math.max(12, gw.radius * c.scale);
  ctx.save();
  ctx.strokeStyle = '#000000';
  const dir = gw.isRepulse ? -1 : 1;
  for (let i = 0; i < 3; i++) {
    const rr = r * (0.28 + i * 0.34);
    ctx.lineWidth = (gw.chipPower ? 2.9 : 2.4) - i * 0.5;
    ctx.setLineDash(gw.isRepulse ? [4, 6] : [10 - i * 2, 7]);
    ctx.beginPath();
    ctx.arc(c.x, c.y, rr, dir * gw.spinAngle + i * 1.1, dir * gw.spinAngle + i * 1.1 + Math.PI * 1.65);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  if (gw.isRepulse) {
    // Outward deflection chevrons
    ctx.lineWidth = 1.9;
    for (let k = 0; k < 4; k++) {
      const a = -gw.spinAngle * 0.6 + (k * Math.PI) / 2;
      const mx = c.x + Math.cos(a) * r * 0.72;
      const my = c.y + Math.sin(a) * r * 0.72;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a - 0.55) * -7, my + Math.sin(a - 0.55) * -7);
      ctx.lineTo(mx + Math.cos(a) * 6, my + Math.sin(a) * 6);
      ctx.lineTo(mx + Math.cos(a + 0.55) * -7, my + Math.sin(a + 0.55) * -7);
      ctx.stroke();
    }
  } else if (gw.isGravityStar) {
    // Bituin Gravity Star: 4-point astral core + inward pull chevrons
    const sr = Math.max(7, r * 0.24);
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = gw.spinAngle * 0.7 + (k * Math.PI) / 4;
      const rr = k % 2 === 0 ? sr : sr * 0.34;
      const px = c.x + Math.cos(a) * rr;
      const py = c.y + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 4; k++) {
      const a = gw.spinAngle * 0.45 + (k * Math.PI) / 2;
      const mx = c.x + Math.cos(a) * r * 0.78;
      const my = c.y + Math.sin(a) * r * 0.78;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a - 0.5) * 6, my + Math.sin(a - 0.5) * 6);
      ctx.lineTo(mx - Math.cos(a) * 5, my - Math.sin(a) * 5);
      ctx.lineTo(mx + Math.cos(a + 0.5) * 6, my + Math.sin(a + 0.5) * 6);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(4, r * (gw.chipPower ? 0.14 : 0.08)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFrostField(ctx: CanvasRenderingContext2D, cam: CameraBasis, ff: FrostFieldEntity): void {
  const base = project(cam, { x: ff.pos.x, y: 0.05, z: ff.pos.z });
  if (!base) return;
  const r = Math.max(16, ff.radius * base.scale);
  const fade = Math.min(1, ff.life / 0.6);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 2.0;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp inner ice crystal spikes
  const rot = ff.life * 0.55;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    const a = rot + (i / 6) * Math.PI * 2;
    const ix = base.x + Math.cos(a) * r * 0.58;
    const iy = base.y + Math.sin(a) * r * 0.18;
    ctx.beginPath();
    ctx.moveTo(ix, iy - 5);
    ctx.lineTo(ix + 4, iy);
    ctx.lineTo(ix, iy + 5);
    ctx.lineTo(ix - 4, iy);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawElementalStorm(ctx: CanvasRenderingContext2D, cam: CameraBasis, st: ElementalStormEntity): void {
  const base = project(cam, { x: st.pos.x, y: 0.06, z: st.pos.z });
  if (!base) return;
  const r = Math.max(18, st.radius * base.scale);
  const telegraphing = st.life < st.telegraphDuration;
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = telegraphing ? 2.2 : 3.0;
  ctx.setLineDash(telegraphing ? [8, 6] : []);
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (!telegraphing) {
    // Swirling storm rings rising into sky
    for (let h = 1; h <= 3; h++) {
      const top = project(cam, { x: st.pos.x, y: h * 2.2, z: st.pos.z });
      if (!top) continue;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.ellipse(
        top.x,
        top.y,
        r * (0.85 - h * 0.14),
        r * (0.28 - h * 0.05),
        0,
        st.spinAngle + h,
        st.spinAngle + h + Math.PI * 1.5
      );
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawLightningArc(ctx: CanvasRenderingContext2D, cam: CameraBasis, arc: LightningArcFX): void {
  if (arc.points.length < 2) return;
  const alpha = Math.max(0, 1 - arc.life / arc.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const screenPts = arc.points.map((pt) => project(cam, pt));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  let started = false;
  for (const sp of screenPts) {
    if (!sp) continue;
    if (!started) { ctx.moveTo(sp.x, sp.y); started = true; }
    else ctx.lineTo(sp.x, sp.y);
  }
  ctx.stroke();

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();
}

function drawFighterStatusRings(ctx: CanvasRenderingContext2D, cam: CameraBasis, f: FighterState): void {
  const base = project(cam, { x: f.pos.x, y: 0.08, z: f.pos.z });
  if (!base) return;
  ctx.save();
  ctx.strokeStyle = '#000000';

  if (f.anchorTimer > 0) {
    // Iron anchor stakes planted around feet
    const r = Math.max(12, 1.35 * base.scale);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const sx = base.x + Math.cos(a) * r;
      const sy = base.y + Math.sin(a) * r * 0.34;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - Math.max(6, 0.45 * base.scale));
      ctx.stroke();
    }
  }

  if (f.slowTimer > 0) {
    // Frost Bind orbiting crystal ticks
    const r = Math.max(10, 1.05 * base.scale);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.3, 0, f.secondaryPhase, f.secondaryPhase + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (f.markedTimer > 0) {
    // Tala Ricochet Mark crosshair reticle ring around target torso
    const torso = project(cam, { x: f.pos.x, y: f.pos.y + 1.35, z: f.pos.z });
    if (torso) {
      const mr = Math.max(12, 0.92 * torso.scale);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(torso.x, torso.y, mr, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(torso.x + Math.cos(a) * (mr - 4), torso.y + Math.sin(a) * (mr - 4));
        ctx.lineTo(torso.x + Math.cos(a) * (mr + 5), torso.y + Math.sin(a) * (mr + 5));
        ctx.stroke();
      }
    }
  }

  if (f.hasteTimer > 0) {
    // Sabel Haste Pulse twin angled speed rings at feet
    const r = Math.max(12, 1.25 * base.scale);
    ctx.lineWidth = 2.0;
    ctx.setLineDash([9, 5]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.32, 0, -f.secondaryPhase * 2, -f.secondaryPhase * 2 + Math.PI * 1.6);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (f.masqueradeCharges > 0 && f.masqueradeTimer > 0) {
    // Nico Grand Masquerade orbiting diamond pips
    const head = project(cam, { x: f.pos.x, y: f.pos.y + 2.55, z: f.pos.z });
    if (head) {
      for (let i = 0; i < f.masqueradeCharges; i++) {
        const a = f.secondaryPhase * 1.8 + (i * Math.PI * 2) / Math.max(1, f.masqueradeCharges);
        const px = head.x + Math.cos(a) * Math.max(10, 0.55 * head.scale);
        const py = head.y + Math.sin(a) * Math.max(4, 0.16 * head.scale);
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.moveTo(px, py - 3.5);
        ctx.lineTo(px + 3, py);
        ctx.lineTo(px, py + 3.5);
        ctx.lineTo(px - 3, py);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Amihan Tailwind: sweeping slipstream arcs when momentum is built
  if (f.tailwindCharge >= 0.45) {
    const r = Math.max(12, (1.1 + f.tailwindCharge * 0.35) * base.scale);
    ctx.lineWidth = 1.4 + f.tailwindCharge * 0.8;
    ctx.setLineDash([12, 7]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.3, 0, -f.secondaryPhase * 2.4, -f.secondaryPhase * 2.4 + Math.PI * 1.45);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Bayani Resolve: subtle ground ring signaling empowered next defense
  if (f.resolveTimer > 0) {
    const r = Math.max(11, 1.18 * base.scale);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.32, 0, f.secondaryPhase, f.secondaryPhase + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Bayani Counterforce: crisp front-arc absorption shield
  if (f.counterforceTimer > 0) {
    const torso = project(cam, { x: f.pos.x, y: f.pos.y + 1.25, z: f.pos.z });
    if (torso) {
      const r = Math.max(16, 1.15 * torso.scale);
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(torso.x, torso.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(torso.x, torso.y, r * 1.18, f.secondaryPhase * 1.5, f.secondaryPhase * 1.5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Bayani Charge Line: bold wedge wave ahead of feet
  if (f.chargeLineTimer > 0) {
    const r = Math.max(18, 1.5 * base.scale);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(base.x - r * 0.85, base.y - r * 0.35);
    ctx.lineTo(base.x, base.y + r * 0.25);
    ctx.lineTo(base.x + r * 0.85, base.y - r * 0.35);
    ctx.stroke();
  }

  // Bayani Retaliation: coiled diamond brace storing incoming power
  if (f.retaliationTimer > 0) {
    const torso = project(cam, { x: f.pos.x, y: f.pos.y + 1.2, z: f.pos.z });
    if (torso) {
      const r = Math.max(13, (0.85 + Math.min(0.45, f.retaliationStored * 0.015)) * torso.scale);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(torso.x, torso.y - r);
      ctx.lineTo(torso.x + r * 0.72, torso.y);
      ctx.lineTo(torso.x, torso.y + r);
      ctx.lineTo(torso.x - r * 0.72, torso.y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Bayani Last Stand: double fortress octagon ring
  if (f.lastStandTimer > 0) {
    const r = Math.max(18, 1.65 * base.scale);
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * 1.22, r * 0.46, 0, f.secondaryPhase * 1.2, f.secondaryPhase * 1.2 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Lira Harmonics: orbiting resonance notes around chest/head
  if (f.harmonicStacks > 0) {
    const head = project(cam, { x: f.pos.x, y: f.pos.y + 2.35, z: f.pos.z });
    if (head) {
      for (let i = 0; i < f.harmonicStacks; i++) {
        const a = f.secondaryPhase * 2.1 + (i * Math.PI * 2) / 3;
        const px = head.x + Math.cos(a) * Math.max(11, 0.62 * head.scale);
        const py = head.y + Math.sin(a) * Math.max(4, 0.18 * head.scale);
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.strokeStyle = '#000000';
      }
    }
  }

  // Diwa Spirit Guard: small orbiting hollow diamond guard icon when ready
  if (f.characterId === 'spiritcaller' && f.spiritGuardCooldown <= 0) {
    const torso = project(cam, { x: f.pos.x, y: f.pos.y + 1.35, z: f.pos.z });
    if (torso) {
      const a = f.secondaryPhase * 2.4;
      const sx = torso.x + Math.cos(a) * Math.max(14, 0.92 * torso.scale);
      const sy = torso.y + Math.sin(a) * Math.max(5, 0.25 * torso.scale);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5.5);
      ctx.lineTo(sx + 4.2, sy);
      ctx.lineTo(sx, sy + 5.5);
      ctx.lineTo(sx - 4.2, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Diwa Spirit Link: tethered dashed halo around torso
  if (f.spiritLinkTimer > 0) {
    const torso = project(cam, { x: f.pos.x, y: f.pos.y + 1.25, z: f.pos.z });
    if (torso) {
      const r = Math.max(15, 1.08 * torso.scale);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(torso.x, torso.y, r, r * 0.48, -0.25, f.secondaryPhase * 1.4, f.secondaryPhase * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Agos Flow State: rippling wave ellipse beneath feet when charged
  if (f.flowStateCharge >= 0.45) {
    const r = Math.max(14, (1.18 + Math.sin(f.secondaryPhase * 4.5) * 0.14) * base.scale);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = f.flowStateCharge >= 0.95 ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Talaia Reactive Ink: alternating bubbling dot ring when empowered
  if (f.reactiveReady) {
    const torso = project(cam, { x: f.pos.x, y: f.pos.y + 1.15, z: f.pos.z });
    if (torso) {
      const r = Math.max(14, 0.98 * torso.scale);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#000000';
      for (let i = 0; i < 6; i++) {
        const a = f.secondaryPhase * 2.6 + (i * Math.PI * 2) / 6;
        const bx = torso.x + Math.cos(a) * r;
        const by = torso.y + Math.sin(a) * r * 0.42;
        ctx.fillStyle = i % 2 === 0 ? '#000000' : '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, i % 2 === 0 ? 3.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawTripwire(ctx: CanvasRenderingContext2D, cam: CameraBasis, tw: TripwireEntity): void {
  const a = project(cam, { x: tw.x1, y: 0.45, z: tw.z1 });
  const b = project(cam, { x: tw.x2, y: 0.45, z: tw.z2 });
  const ga = project(cam, { x: tw.x1, y: 0.02, z: tw.z1 });
  const gb = project(cam, { x: tw.x2, y: 0.02, z: tw.z2 });
  if (!a || !b || !ga || !gb) return;
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  // Ground stakes
  ctx.lineWidth = tw.isTripline ? 3.2 : 2.6;
  ctx.beginPath();
  ctx.moveTo(ga.x, ga.y);
  ctx.lineTo(a.x, a.y - (tw.isTripline ? 8 : 4));
  ctx.moveTo(gb.x, gb.y);
  ctx.lineTo(b.x, b.y - (tw.isTripline ? 8 : 4));
  ctx.stroke();
  if (tw.isTripline) {
    // Tactician tripline pennant triangles on stakes
    for (const st of [a, b]) {
      ctx.beginPath();
      ctx.moveTo(st.x, st.y - 10);
      ctx.lineTo(st.x + 6, st.y - 6);
      ctx.lineTo(st.x, st.y - 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Taut dashed wire line
  ctx.lineWidth = tw.isTripline ? 2.1 : 1.65;
  ctx.setLineDash(tw.isTripline ? [8, 4] : [6, 4]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Small center tension node
  const mx = (a.x + b.x) * 0.5;
  const my = (a.y + b.y) * 0.5;
  if (tw.isTripline) {
    ctx.beginPath();
    ctx.moveTo(mx, my - 4.5);
    ctx.lineTo(mx + 4.5, my);
    ctx.lineTo(mx, my + 4.5);
    ctx.lineTo(mx - 4.5, my);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(mx, my, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMirageCurtain(ctx: CanvasRenderingContext2D, cam: CameraBasis, mc: MirageCurtainEntity): void {
  const tx = -mc.nz;
  const tz = mc.nx;
  const bl = project(cam, { x: mc.x - tx * mc.halfWidth, y: 0.05, z: mc.z - tz * mc.halfWidth });
  const br = project(cam, { x: mc.x + tx * mc.halfWidth, y: 0.05, z: mc.z + tz * mc.halfWidth });
  const tr = project(cam, { x: mc.x + tx * mc.halfWidth, y: mc.height, z: mc.z + tz * mc.halfWidth });
  const tl = project(cam, { x: mc.x - tx * mc.halfWidth, y: mc.height, z: mc.z - tz * mc.halfWidth });
  if (!bl || !br || !tr || !tl) return;
  const fade = Math.min(1, (mc.maxLife - mc.life) / 0.55);
  ctx.save();
  ctx.globalAlpha = 0.88 * fade;
  ctx.fillStyle = '#0f0f0f';
  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(tl.x, tl.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.25;
  ctx.globalAlpha = 0.45 * fade;
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const x0 = bl.x + (br.x - bl.x) * t;
    const y0 = bl.y + (br.y - bl.y) * t;
    const x1 = tl.x + (tr.x - tl.x) * t;
    const y1 = tl.y + (tr.y - tl.y) * t;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.globalAlpha = fade;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  ctx.lineTo(tl.x, tl.y);
  ctx.moveTo(br.x, br.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.stroke();
  ctx.restore();
}

function drawStasisSeal(ctx: CanvasRenderingContext2D, cam: CameraBasis, s: StasisSealEntity): void {
  const c = project(cam, s.pos);
  if (!c) return;
  const r = Math.max(18, s.radius * 0.48 * c.scale);
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = s.caughtProjectileId !== null ? 3.0 : 2.0;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Clock tick marks around rim
  for (let i = 0; i < 12; i++) {
    const a = s.spinAngle * 0.25 + (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c.x + Math.cos(a) * (r * 0.8), c.y + Math.sin(a) * (r * 0.8));
    ctx.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
    ctx.stroke();
  }
  // Sweeping clock hand
  const handA = s.caughtProjectileId !== null ? (s.holdTimer / 1.25) * Math.PI * 2 - Math.PI / 2 : s.spinAngle;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x + Math.cos(handA) * (r * 0.68), c.y + Math.sin(handA) * (r * 0.68));
  ctx.stroke();
  ctx.restore();
}

function drawConstruct(ctx: CanvasRenderingContext2D, cam: CameraBasis, c: ConstructEntity): void {
  const base = project(cam, { x: c.pos.x, y: c.pos.y, z: c.pos.z });
  if (!base) return;
  const sc = Math.max(0.28, base.scale / 36) * c.strokeScale;
  const isFlash = c.hitFlashTimer > 0;
  ctx.save();
  ctx.strokeStyle = isFlash ? '#ffffff' : '#000000';
  ctx.fillStyle = isFlash ? '#000000' : '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (c.kind === 'hound') {
    const bob = Math.abs(Math.sin(c.animPhase)) * 5 * sc;
    const x = base.x;
    const y = base.y - 12 * sc - bob;
    // Angular bounding ink hound
    ctx.fillStyle = isFlash ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.moveTo(x - 16 * sc, y + 3 * sc);
    ctx.lineTo(x + 12 * sc, y - 4 * sc);
    ctx.lineTo(x + 21 * sc, y - 10 * sc);
    ctx.lineTo(x + 16 * sc, y + 4 * sc);
    ctx.lineTo(x - 12 * sc, y + 7 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = Math.max(2, 3 * sc);
    const stride = Math.sin(c.animPhase) * 9 * sc;
    ctx.beginPath();
    ctx.moveTo(x - 10 * sc, y + 5 * sc);
    ctx.lineTo(x - 13 * sc - stride, base.y);
    ctx.moveTo(x + 8 * sc, y + 3 * sc);
    ctx.lineTo(x + 11 * sc + stride, base.y);
    ctx.stroke();
    // Sharp white eye glint
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 13 * sc, y - 6 * sc, 3 * sc, 2.2 * sc);
  } else if (c.kind === 'turret') {
    const x = base.x;
    const y = base.y;
    ctx.lineWidth = Math.max(2, 2.6 * sc);
    // Pedestal base
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.rect(x - 12 * sc, y - 26 * sc, 24 * sc, 26 * sc);
    ctx.fill();
    ctx.stroke();
    // Crossed glyph runes
    ctx.beginPath();
    ctx.moveTo(x - 8 * sc, y - 13 * sc);
    ctx.lineTo(x + 8 * sc, y - 13 * sc);
    ctx.moveTo(x, y - 21 * sc);
    ctx.lineTo(x, y - 5 * sc);
    ctx.stroke();
    // Floating diamond eye turret head
    const hy = y - 38 * sc + Math.sin(c.animPhase) * 3.5 * sc;
    ctx.fillStyle = isFlash ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.moveTo(x, hy - 9 * sc);
    ctx.lineTo(x + 9 * sc, hy);
    ctx.lineTo(x, hy + 9 * sc);
    ctx.lineTo(x - 9 * sc, hy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, hy, 2.5 * sc, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'wisp') {
    const x = base.x;
    const y = base.y;
    ctx.fillStyle = isFlash ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.arc(x, y, 8 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, y - 4 * sc);
    ctx.lineTo(x + 3.5 * sc, y);
    ctx.lineTo(x, y + 4 * sc);
    ctx.lineTo(x - 3.5 * sc, y);
    ctx.closePath();
    ctx.fill();
    // Orbiting trailing ink ribbon
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(1.2, 2 * sc);
    ctx.beginPath();
    ctx.arc(x, y, 12 * sc, c.animPhase, c.animPhase + Math.PI * 1.15);
    ctx.stroke();
  } else if (c.kind === 'titan') {
    const x = base.x;
    const y = base.y;
    const stomp = Math.sin(c.animPhase) * 6 * sc;
    ctx.fillStyle = isFlash ? '#ffffff' : '#0d0d0d';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(2.2, 3.2 * sc);
    // Heavy legs
    ctx.fillRect(x - 20 * sc, y - 34 * sc + Math.max(0, stomp), 14 * sc, 34 * sc - Math.max(0, stomp));
    ctx.fillRect(x + 6 * sc, y - 34 * sc + Math.max(0, -stomp), 14 * sc, 34 * sc - Math.max(0, -stomp));
    // Massive monolith torso
    ctx.beginPath();
    ctx.moveTo(x - 32 * sc, y - 82 * sc);
    ctx.lineTo(x + 32 * sc, y - 82 * sc);
    ctx.lineTo(x + 24 * sc, y - 32 * sc);
    ctx.lineTo(x - 24 * sc, y - 32 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Stark shoulder horns
    ctx.beginPath();
    ctx.moveTo(x - 30 * sc, y - 82 * sc);
    ctx.lineTo(x - 42 * sc, y - 96 * sc);
    ctx.moveTo(x + 30 * sc, y - 82 * sc);
    ctx.lineTo(x + 42 * sc, y - 96 * sc);
    ctx.stroke();
    // Head + glowing white eye slits
    ctx.fillRect(x - 14 * sc, y - 98 * sc, 28 * sc, 16 * sc);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 9 * sc, y - 92 * sc, 6 * sc, 3 * sc);
    ctx.fillRect(x + 3 * sc, y - 92 * sc, 6 * sc, 3 * sc);
    // Compact monochrome HP bar above titan
    const bw = 44 * sc;
    const bh = 4.5;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.4;
    ctx.fillRect(x - bw * 0.5, y - 110 * sc, bw, bh);
    ctx.strokeRect(x - bw * 0.5, y - 110 * sc, bw, bh);
    ctx.fillStyle = '#000000';
    ctx.fillRect(x - bw * 0.5, y - 110 * sc, bw * Math.max(0, c.hp / c.maxHp), bh);
  }

  // Tiny HP pips for fragile constructs (hound/turret)
  if (c.kind === 'hound' || c.kind === 'turret') {
    const bw = 24 * sc;
    const hy = c.kind === 'hound' ? base.y - 28 * sc : base.y - 54 * sc;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.fillRect(base.x - bw * 0.5, hy, bw, 3.2);
    ctx.strokeRect(base.x - bw * 0.5, hy, bw, 3.2);
    ctx.fillStyle = '#000000';
    ctx.fillRect(base.x - bw * 0.5, hy, bw * Math.max(0, c.hp / c.maxHp), 3.2);
  }

  ctx.restore();
}

function drawStarfallBeam(ctx: CanvasRenderingContext2D, cam: CameraBasis, b: StarfallBeamEntity): void {
  const start = project(cam, b.origin);
  const len = b.fired ? b.actualLength : b.maxLength;
  const end = project(cam, {
    x: b.origin.x + b.dirX * len,
    y: b.origin.y,
    z: b.origin.z + b.dirZ * len,
  });
  if (!start || !end) return;
  ctx.save();
  if (!b.fired) {
    // Crisp dashed sniper lock telegraph
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.04);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.6 + pulse * 1.4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    const a = Math.max(0, b.activeTimer / b.activeMax);
    ctx.globalAlpha = a;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 22 * a + 4;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10 * a + 2;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEchoReplay(ctx: CanvasRenderingContext2D, cam: CameraBasis, er: EchoReplayEntity): void {
  const p = project(cam, er.originPos);
  if (!p) return;
  const t = 1 - Math.max(0, er.delay / er.maxDelay);
  const r = Math.max(12, (1.1 - t * 0.3) * p.scale);
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.0;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - r * 0.65);
  ctx.lineTo(p.x + r * 0.65, p.y);
  ctx.lineTo(p.x, p.y + r * 0.65);
  ctx.lineTo(p.x - r * 0.65, p.y);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawRewindTelegraph(ctx: CanvasRenderingContext2D, cam: CameraBasis, rw: RewindTelegraphEntity): void {
  const p = project(cam, { x: rw.targetPos.x, y: rw.targetPos.y + 0.12, z: rw.targetPos.z });
  if (!p) return;
  const t = 1 - Math.max(0, rw.timer / rw.maxTimer);
  const r = Math.max(18, 1.55 * p.scale);
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.38, 0, 0, Math.PI * 2);
  ctx.stroke();
  const handA = -t * Math.PI * 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(handA) * r * 0.8, p.y + Math.sin(handA) * r * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawWindZone(ctx: CanvasRenderingContext2D, cam: CameraBasis, wz: WindZoneEntity): void {
  const base = project(cam, { x: wz.pos.x, y: 0.08, z: wz.pos.z });
  if (!base) return;
  const fade = Math.min(1, (wz.maxLife - wz.life) / 0.65) * Math.min(1, wz.life / 0.2);
  const r = Math.max(18, wz.radius * base.scale);
  const isTempest = wz.kind === 'tempest';
  ctx.save();
  ctx.globalAlpha = (isTempest ? 0.85 : 0.72) * fade;
  ctx.strokeStyle = '#000000';

  // Ground vortex spiral rings
  const ringCount = isTempest ? 4 : 3;
  for (let i = 0; i < ringCount; i++) {
    const f = 0.35 + (i / ringCount) * 0.68;
    const start = wz.spinAngle * (isTempest ? 1.5 : 1.1) + i * 1.4;
    ctx.lineWidth = isTempest ? 2.4 : 1.8;
    ctx.setLineDash(i % 2 === 0 ? [12, 8] : [6, 9]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * f, r * f * 0.34, 0, start, start + Math.PI * 1.65);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Rising helical wind ribbons
  const ribbons = isTempest ? 4 : 2;
  const height = isTempest ? 4.4 : 2.9;
  for (let k = 0; k < ribbons; k++) {
    ctx.lineWidth = isTempest ? 2.1 : 1.5;
    ctx.beginPath();
    let started = false;
    for (let s = 0; s <= 16; s++) {
      const t = s / 16;
      const a = wz.spinAngle * 2.2 + k * ((Math.PI * 2) / ribbons) + t * Math.PI * 2.2;
      const rr = wz.radius * (0.28 + t * 0.72);
      const pt = project(cam, {
        x: wz.pos.x + Math.cos(a) * rr,
        y: 0.1 + t * height,
        z: wz.pos.z + Math.sin(a) * rr,
      });
      if (!pt) continue;
      if (!started) {
        ctx.moveTo(pt.x, pt.y);
        started = true;
      } else {
        ctx.lineTo(pt.x, pt.y);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSoundWave(ctx: CanvasRenderingContext2D, cam: CameraBasis, sw: SoundWaveEntity): void {
  const center = project(cam, { x: sw.pos.x, y: sw.kind === 'pulse' ? Math.max(0.8, sw.pos.y) : 0.14, z: sw.pos.z });
  if (!center) return;
  const progress = Math.min(1, sw.life / Math.max(0.01, sw.maxLife));
  const fade = Math.max(0, 1 - progress * progress);
  const r = Math.max(10, sw.radius * center.scale);
  ctx.save();
  ctx.globalAlpha = 0.9 * fade;
  ctx.strokeStyle = '#000000';
  if (sw.kind === 'pulse') {
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    const ry = r * 0.36;
    ctx.lineWidth = sw.kind === 'crescendo' ? 3.8 : 2.8;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, r, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, r * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawControlZone(ctx: CanvasRenderingContext2D, cam: CameraBasis, cz: ControlZoneEntity): void {
  const center = project(cam, { x: cz.pos.x, y: 0.06, z: cz.pos.z });
  if (!center) return;
  const fade = Math.min(1, (cz.maxLife - cz.life) / 0.65) * Math.min(1, cz.life / 0.25);
  const r = Math.max(18, cz.radius * center.scale);
  const ry = r * 0.35;
  ctx.save();
  ctx.globalAlpha = 0.78 * fade;
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = cz.owner === 'player' ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, r, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = cz.kind === 'checkmate' ? 2.4 : 2.0;
  ctx.setLineDash(cz.kind === 'checkmate' ? [10, 5] : [6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp tactical crosshairs / corner markers
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const x0 = center.x + Math.cos(a) * r * 0.72;
    const y0 = center.y + Math.sin(a) * ry * 0.72;
    const x1 = center.x + Math.cos(a) * r * 1.05;
    const y1 = center.y + Math.sin(a) * ry * 1.05;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  // Center tactical diamond
  const d = cz.kind === 'checkmate' ? 7 : 5;
  ctx.fillStyle = cz.owner === 'player' ? '#ffffff' : '#000000';
  ctx.beginPath();
  ctx.moveTo(center.x, center.y - d * 0.7);
  ctx.lineTo(center.x + d, center.y);
  ctx.lineTo(center.x, center.y + d * 0.7);
  ctx.lineTo(center.x - d, center.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDecoyMarker(ctx: CanvasRenderingContext2D, cam: CameraBasis, dm: DecoyMarkerEntity): void {
  const base = project(cam, { x: dm.pos.x, y: 0.05, z: dm.pos.z });
  const top = project(cam, { x: dm.pos.x, y: 1.9, z: dm.pos.z });
  if (!base || !top) return;
  const fade = Math.min(1, (dm.maxLife - dm.life) / 0.45);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = dm.hitFlashTimer > 0 ? '#ffffff' : '#000000';

  // Expanding lure pulse ring on ground
  const pulse = (dm.pulsePhase % (Math.PI * 2)) / (Math.PI * 2);
  const pr = Math.max(10, (0.6 + pulse * 1.4) * base.scale);
  ctx.globalAlpha = fade * (1 - pulse) * 0.65;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, pr, pr * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Pylon post & diamond beacon
  ctx.globalAlpha = fade;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.stroke();

  const bSize = Math.max(7, 0.28 * top.scale);
  ctx.beginPath();
  ctx.moveTo(top.x, top.y - bSize);
  ctx.lineTo(top.x + bSize, top.y);
  ctx.lineTo(top.x, top.y + bSize);
  ctx.lineTo(top.x - bSize, top.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Compact HP bar
  const bw = 28;
  const bh = 3.5;
  const bx = top.x - bw * 0.5;
  const by = top.y - bSize - 9;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#000000';
  ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, dm.hp / Math.max(1, dm.maxHp))), bh);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.restore();
}

function drawInsightBracket(ctx: CanvasRenderingContext2D, sx: number, sy: number, r: number): void {
  const c = Math.max(4, r * 0.45);
  ctx.beginPath();
  ctx.moveTo(sx - r, sy - r + c); ctx.lineTo(sx - r, sy - r); ctx.lineTo(sx - r + c, sy - r);
  ctx.moveTo(sx + r - c, sy - r); ctx.lineTo(sx + r, sy - r); ctx.lineTo(sx + r, sy - r + c);
  ctx.moveTo(sx + r, sy + r - c); ctx.lineTo(sx + r, sy + r); ctx.lineTo(sx + r - c, sy + r);
  ctx.moveTo(sx - r + c, sy + r); ctx.lineTo(sx - r, sy + r); ctx.lineTo(sx - r, sy + r - c);
  ctx.stroke();
}

function drawBattlefieldInsight(ctx: CanvasRenderingContext2D, cam: CameraBasis, engine: GameEngine): void {
  if (engine.player.characterId !== 'tactician') return;
  const px = engine.player.pos.x;
  const pz = engine.player.pos.z;
  const range = 28;
  const pScreen = project(cam, { x: px, y: 0.25, z: pz });
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.4;

  const reveal = (wx: number, wy: number, wz: number, radius: number) => {
    if (Math.hypot(wx - px, wz - pz) > range) return;
    const sp = project(cam, { x: wx, y: wy, z: wz });
    if (!sp) return;
    drawInsightBracket(ctx, sp.x, sp.y, radius);
    if (pScreen) {
      ctx.save();
      ctx.globalAlpha = 0.26;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(pScreen.x, pScreen.y);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  };

  for (const tw of engine.tripwires) {
    if (tw.owner !== 'player') reveal((tw.x1 + tw.x2) * 0.5, 0.45, (tw.z1 + tw.z2) * 0.5, 14);
  }
  for (const c of engine.constructs) {
    if (c.owner !== 'player') reveal(c.pos.x, c.pos.y + c.height * 0.5, c.pos.z, 18);
  }
  for (const dm of engine.decoyMarkers) {
    if (dm.owner !== 'player') reveal(dm.pos.x, 1.0, dm.pos.z, 16);
  }
  for (const s of engine.stasisSeals) {
    if (s.owner !== 'player') reveal(s.pos.x, 0.3, s.pos.z, 16);
  }
  for (const m of engine.mechanisms) {
    if (m.owner !== 'player') reveal(m.pos.x, m.pos.y + 0.9, m.pos.z, 16);
  }
  ctx.restore();
}

function drawSpirit(ctx: CanvasRenderingContext2D, cam: CameraBasis, s: SpiritEntity): void {
  const sp = project(cam, { x: s.pos.x, y: s.pos.y + Math.sin(s.life * 4.2 + s.orbitAngle) * 0.18, z: s.pos.z });
  const gp = project(cam, { x: s.pos.x, y: 0.04, z: s.pos.z });
  if (!sp) return;
  const r = Math.max(10, (s.kind === 'guardian' ? 0.68 : 0.46) * sp.scale);
  ctx.save();
  if (gp) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(gp.x, gp.y, r * 0.72, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#000000';
  if (s.kind === 'guardian') {
    // Shielded protective spirit ring + hollow core
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y - r * 0.62);
    ctx.lineTo(sp.x + r * 0.5, sp.y - r * 0.2);
    ctx.lineTo(sp.x + r * 0.32, sp.y + r * 0.52);
    ctx.lineTo(sp.x, sp.y + r * 0.72);
    ctx.lineTo(sp.x - r * 0.32, sp.y + r * 0.52);
    ctx.lineTo(sp.x - r * 0.5, sp.y - r * 0.2);
    ctx.closePath();
    ctx.stroke();
  } else {
    // Floating spirit wisp diamond with bright core and tail wisps
    ctx.fillStyle = '#000000';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y - r * 1.15);
    ctx.lineTo(sp.x + r * 0.8, sp.y);
    ctx.lineTo(sp.x, sp.y + r * 1.1);
    ctx.lineTo(sp.x - r * 0.8, sp.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sp.x, sp.y - r * 0.08, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sp.x - r * 0.35, sp.y + r * 0.8);
    ctx.lineTo(sp.x, sp.y + r * 1.55 + Math.sin(s.life * 9) * 3);
    ctx.lineTo(sp.x + r * 0.35, sp.y + r * 0.8);
    ctx.stroke();
  }
  // Tiny HP bar when damaged
  if (s.hp < s.maxHp) {
    const bw = Math.max(18, r * 1.6);
    const ratio = Math.max(0, Math.min(1, s.hp / s.maxHp));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sp.x - bw * 0.5, sp.y - r * 1.45 - 5, bw, 3.5);
    ctx.fillStyle = '#000000';
    ctx.fillRect(sp.x - bw * 0.5, sp.y - r * 1.45 - 5, bw * ratio, 3.5);
    ctx.strokeRect(sp.x - bw * 0.5, sp.y - r * 1.45 - 5, bw, 3.5);
  }
  ctx.restore();
}

function drawWave(ctx: CanvasRenderingContext2D, cam: CameraBasis, w: WaveEntity): void {
  const c = project(cam, { x: w.pos.x, y: 0.06, z: w.pos.z });
  if (!c) return;
  ctx.save();
  ctx.strokeStyle = '#000000';

  if (w.kind === 'undertow') {
    // Ground swirling spiral current pool
    const r = Math.max(22, w.radius * c.scale);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * 0.34, 0, w.phase * 2.2, w.phase * 2.2 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const a = w.phase * 3.8 + t * Math.PI * 3.6;
      const rr = r * (0.14 + t * 0.72);
      const px = c.x + Math.cos(a) * rr;
      const py = c.y + Math.sin(a) * rr * 0.34;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Advancing wall wave: surge_wall or tidal_collapse
  const isCollapse = w.kind === 'tidal_collapse';
  const dirLen = Math.hypot(w.dirX, w.dirZ) || 1;
  const dirX = w.dirX / dirLen;
  const dirZ = w.dirZ / dirLen;
  const perpX = -dirZ;
  const perpZ = dirX;
  const halfW = w.halfWidth;
  const h = isCollapse ? 3.2 : 2.15;

  const bl = project(cam, { x: w.pos.x - perpX * halfW, y: 0.04, z: w.pos.z - perpZ * halfW });
  const br = project(cam, { x: w.pos.x + perpX * halfW, y: 0.04, z: w.pos.z + perpZ * halfW });
  const tl = project(cam, { x: w.pos.x - perpX * halfW + dirX * 0.45, y: h, z: w.pos.z - perpZ * halfW + dirZ * 0.45 });
  const tr = project(cam, { x: w.pos.x + perpX * halfW + dirX * 0.45, y: h, z: w.pos.z + perpZ * halfW + dirZ * 0.45 });
  const midT = project(cam, { x: w.pos.x + dirX * (isCollapse ? 1.15 : 0.7), y: h * (isCollapse ? 1.18 : 1.08), z: w.pos.z + dirZ * (isCollapse ? 1.15 : 0.7) });
  if (!bl || !br || !tl || !tr || !midT) {
    ctx.restore();
    return;
  }

  // Body fill with clean sketchbook contrast
  ctx.fillStyle = isCollapse ? 'rgba(0,0,0,0.84)' : 'rgba(255,255,255,0.78)';
  ctx.lineWidth = isCollapse ? 3.2 : 2.3;
  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  ctx.lineTo(tl.x, tl.y);
  ctx.quadraticCurveTo(midT.x, midT.y, tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal wave crest lines
  ctx.strokeStyle = isCollapse ? '#ffffff' : '#000000';
  ctx.lineWidth = isCollapse ? 2.0 : 1.5;
  for (let row = 1; row <= (isCollapse ? 3 : 2); row++) {
    const f = row / (isCollapse ? 4 : 3);
    const lx = bl.x + (tl.x - bl.x) * f;
    const ly = bl.y + (tl.y - bl.y) * f;
    const rx = br.x + (tr.x - br.x) * f;
    const ry = br.y + (tr.y - br.y) * f;
    const mx = (lx + rx) * 0.5;
    const my = (ly + ry) * 0.5 - Math.sin(w.phase * 8 + row) * 4;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo(mx, my, rx, ry);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMechanism(ctx: CanvasRenderingContext2D, cam: CameraBasis, m: MechanismEntity): void {
  const base = project(cam, { x: m.pos.x, y: 0.04, z: m.pos.z });
  if (!base) return;
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#ffffff';

  if (m.kind === 'mine') {
    const r = Math.max(11, 0.88 * base.scale);
    const armed = m.armTimer <= 0;
    // Outer arming / trigger ring
    ctx.lineWidth = armed ? 1.8 : 1.2;
    ctx.setLineDash(armed ? [5, 4] : [3, 6]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * 1.9, r * 0.64, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Spiked disc body
    ctx.fillStyle = armed ? '#000000' : '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - 2, r, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Center dot
    ctx.fillStyle = armed ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.arc(base.x, base.y - 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.kind === 'repeater') {
    const top = project(cam, { x: m.pos.x, y: 1.45, z: m.pos.z });
    if (!top) {
      ctx.restore();
      return;
    }
    const r = Math.max(11, 0.68 * base.scale);
    // Tripod base
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * 1.1, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Central post + turret box
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    const bw = Math.max(14, 0.72 * top.scale);
    ctx.fillStyle = '#000000';
    ctx.fillRect(top.x - bw * 0.5, top.y - bw * 0.4, bw, bw * 0.72);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(top.x, top.y - bw * 0.04, bw * 0.2, 0, Math.PI * 2);
    ctx.fill();
    // HP bar
    const ratio = Math.max(0, Math.min(1, m.hp / m.maxHp));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(top.x - bw * 0.7, top.y - bw * 0.85, bw * 1.4, 3.5);
    ctx.fillStyle = '#000000';
    ctx.fillRect(top.x - bw * 0.7, top.y - bw * 0.85, bw * 1.4 * ratio, 3.5);
    ctx.strokeRect(top.x - bw * 0.7, top.y - bw * 0.85, bw * 1.4, 3.5);
  } else if (m.kind === 'barrier_node') {
    const top = project(cam, { x: m.pos.x, y: 1.85, z: m.pos.z });
    if (!top) {
      ctx.restore();
      return;
    }
    const r = Math.max(10, 0.58 * base.scale);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - 8);
    ctx.lineTo(top.x + 8, top.y);
    ctx.lineTo(top.x, top.y + 8);
    ctx.lineTo(top.x - 8, top.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const ratio = Math.max(0, Math.min(1, m.hp / m.maxHp));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(top.x - 14, top.y - 16, 28, 3.5);
    ctx.fillStyle = '#000000';
    ctx.fillRect(top.x - 14, top.y - 16, 28 * ratio, 3.5);
    ctx.strokeRect(top.x - 14, top.y - 16, 28, 3.5);
  } else {
    // War Machine: large heavy tracked automaton with twin cannons & support aura
    const top = project(cam, { x: m.pos.x, y: 2.35, z: m.pos.z });
    if (!top) {
      ctx.restore();
      return;
    }
    const r = Math.max(20, 1.35 * base.scale);
    // Support aura ring
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * 2.1, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Heavy chassis
    const cw = Math.max(28, 1.65 * top.scale);
    const ch = Math.max(24, 1.45 * top.scale);
    ctx.fillStyle = '#000000';
    ctx.fillRect(base.x - cw * 0.56, base.y - ch * 0.92, cw * 1.12, ch * 0.84);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.strokeRect(base.x - cw * 0.42, base.y - ch * 0.78, cw * 0.84, ch * 0.56);
    // Core eye & twin barrels
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(base.x, base.y - ch * 0.5, cw * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(base.x - cw * 0.56, base.y - ch * 0.55);
    ctx.lineTo(base.x - cw * 0.82, base.y - ch * 0.55);
    ctx.moveTo(base.x + cw * 0.56, base.y - ch * 0.55);
    ctx.lineTo(base.x + cw * 0.82, base.y - ch * 0.55);
    ctx.stroke();
    // HP bar
    const ratio = Math.max(0, Math.min(1, m.hp / m.maxHp));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(top.x - cw * 0.55, top.y - 10, cw * 1.1, 4.5);
    ctx.fillStyle = '#000000';
    ctx.fillRect(top.x - cw * 0.55, top.y - 10, cw * 1.1 * ratio, 4.5);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(top.x - cw * 0.55, top.y - 10, cw * 1.1, 4.5);
  }
  ctx.restore();
}

function drawAlchemyZone(ctx: CanvasRenderingContext2D, cam: CameraBasis, z: AlchemyZoneEntity): void {
  const c = project(cam, { x: z.pos.x, y: 0.04, z: z.pos.z });
  if (!c) return;
  const r = Math.max(18, z.radius * c.scale);
  ctx.save();
  ctx.strokeStyle = '#000000';

  if (z.kind === 'corrosive') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Rising ink bubbles
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + z.phase * 1.2;
      const bx = c.x + Math.cos(a) * r * 0.48;
      const by = c.y + Math.sin(a) * r * 0.16 - ((z.phase * 18 + i * 7) % 16);
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // volatile or grand_reaction: pulsing countdown detonation reticle
    const isGrand = z.kind === 'grand_reaction';
    const maxDelay = isGrand ? 1.15 : 0.95;
    const progress = Math.max(0, Math.min(1, 1 - z.telegraphTimer / maxDelay));
    ctx.fillStyle = isGrand ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.09)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = isGrand ? 2.4 : 1.8;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!z.detonated) {
      // Shrinking inner telegraph ring
      const ir = r * Math.max(0.12, 1 - progress * 0.88);
      ctx.lineWidth = isGrand ? 2.6 : 2.0;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, ir, ir * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Crosshair tick
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(c.x - 7, c.y);
      ctx.lineTo(c.x + 7, c.y);
      ctx.moveTo(c.x, c.y - 4);
      ctx.lineTo(c.x, c.y + 4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDecoy(ctx: CanvasRenderingContext2D, cam: CameraBasis, d: DecoyEntity): void {
  const fakeFighter: FighterState = {
    team: d.owner,
    characterId: d.characterId,
    pos: d.pos,
    vel: { x: 0, y: 0, z: 0 },
    facingX: 0,
    hp: 1,
    maxHp: 1,
    ink: 0,
    maxInk: 100,
    inkRegenTimer: 0,
    dashCooldown: 0,
    dashCooldownMax: 1,
    dashTimer: 0,
    dashDir: { x: 1, y: 0 },
    jumpCooldown: 0,
    jumpCooldownMax: 1,
    isGrounded: true,
    hitFlashTimer: 0,
    castAnimTimer: 0,
    movePhase: d.movePhase,
    afterimages: [],
    specialCalloutTimer: 0,
    specialCalloutText: '',
    secondaryPhase: d.secondaryPhase,
    scaleX: 1,
    scaleY: 1,
    skillCooldowns: { skill1: 0, skill2: 0, skill3: 0 },
    ultimateCharge: 0,
    ultimateCooldown: 0,
    anchorTimer: 0,
    anchorReduction: 0,
    anchorSlowMult: 1,
    anchorAllowDash: true,
    slowTimer: 0,
    attackLockTimer: 0,
    citadelTimer: 0,
    citadelMobile: false,
    shadowDashActive: false,
    passiveVariation: 'quick_reflexes',
    skillVariations: { skill1: 'shadow_dash', skill2: 'phantom_strike', skill3: 'afterimage' },
    ultimateVariation: 'shadow_assault',
    cosmetic: 'none',
    drawHandRaise: 0,
    drawHandTip: { x: 0, y: 0 },
    drawReleaseTimer: 0,
    drawCancelTimer: 0,
    hitReactTimer: 0,
    hitReactMax: 0.24,
    hitReactDir: { x: 0, y: 1 },
    hitReactHeavy: false,
    knockbackVel: { x: 0, y: 0 },
    knockbackRecoveryTimer: 0,
    knockbackImmunityTimer: 0,
    braceTimer: 0,
    dodgeTrailTimer: 0,
    defeatProgress: 0,
    markedTimer: 0,
    hasteTimer: 0,
    swapVulnerableTimer: 0,
    masqueradeCharges: 0,
    masqueradeTimer: 0,
    rewindInvulnTimer: 0,
    lastStrokeWeight: 1.0,
    lastFreehandCast: null,
    timeHistory: [],
    tailwindCharge: 0,
    resolveTimer: 0,
    counterforceTimer: 0,
    chargeLineTimer: 0,
    chargeLineDir: { x: 0, y: 1 },
    chargeLineHitDone: false,
    retaliationTimer: 0,
    retaliationStored: 0,
    lastStandTimer: 0,
    harmonicStacks: 0,
    spiritGuardCooldown: 0,
    spiritLinkTimer: 0,
    flowStateCharge: 0,
    lastAlchemySkill: '',
    reactiveReady: false,
    reverieTimer: 0,
    dreamVeilTimer: 0,
    dreamscapeTimer: 0,
    radiantFocusStacks: 0,
    radiantFocusDecayTimer: 0,
    orbitStarCooldown: 0,
    chaosCircuitTimer: 0,
    chaosCircuitStepTimer: 0,
    chaosCircuitHopsLeft: 0,
  };
  const flicker = 0.48 + Math.sin(d.life * 18) * 0.14;
  ctx.save();
  ctx.setLineDash([4, 3]);
  drawStickFighter(ctx, cam, fakeFighter, flicker, d.pos);
  ctx.setLineDash([]);
  ctx.restore();
}

export function getInAirDrawingAnchor(
  caster: FighterState,
  target: FighterState
): { center: Vec3; rightX: number; rightZ: number; fwdX: number; fwdZ: number } {
  const dx = target.pos.x - caster.pos.x;
  const dz = target.pos.z - caster.pos.z;
  const len = Math.max(1e-4, Math.hypot(dx, dz));
  const fwdX = dx / len;
  const fwdZ = dz / len;
  // Right-handed basis matching camera: worldUp × fwd => +X projects right when looking toward target
  const rightX = fwdZ;
  const rightZ = -fwdX;
  const fwdDist = 2.08;
  // Slightly to casting-hand side at hand level so the drawing floats clearly outside the body without blocking faces
  // Nico's False Tell passive subtly offsets his visible preview horizontally to mask exact launch angle
  const falseTellOffset = caster.characterId === 'illusionist' ? 0.68 * Math.sin(caster.secondaryPhase * 1.15) : 0;
  const sideDist = 1.12 + falseTellOffset;
  return {
    center: {
      x: caster.pos.x + fwdX * fwdDist + rightX * sideDist,
      y: Math.max(1.42, caster.pos.y + 1.62),
      z: caster.pos.z + fwdZ * fwdDist + rightZ * sideDist,
    },
    rightX,
    rightZ,
    fwdX,
    fwdZ,
  };
}

function drawInAirDrawing(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  caster: FighterState,
  target: FighterState,
  preview: InAirDrawingPreview
): void {
  const pts = preview.worldPoints;
  if (pts.length === 0) return;

  const isFading = preview.fadeTimer !== undefined && preview.maxFade !== undefined && preview.maxFade > 0;
  const fadeAlpha = isFading ? Math.max(0, Math.min(1, preview.fadeTimer! / preview.maxFade!)) : 1;
  const driftDown = isFading ? (1 - fadeAlpha) * 0.42 : 0;

  const anchor = getInAirDrawingAnchor(caster, target);
  const { rightX, rightZ } = anchor;
  const center: Vec3 = {
    x: anchor.center.x,
    y: anchor.center.y - driftDown,
    z: anchor.center.z,
  };

  const cProj = project(cam, center);
  if (!cProj) return;

  // Map every local plane point directly onto the vertical world-space plane facing target
  const screenPts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < pts.length; i++) {
    const wp: Vec3 = {
      x: center.x + rightX * pts[i].x,
      y: center.y + pts[i].y,
      z: center.z + rightZ * pts[i].x,
    };
    const sp = project(cam, wp);
    if (sp) screenPts.push({ x: sp.x, y: sp.y });
  }
  if (screenPts.length === 0) return;

  const isOpp = preview.owner === 'opponent';
  const strokeW = Math.max(
    isOpp ? 2.1 : 2.3,
    Math.min(6.4, (cProj.scale / 36) * (preview.isSkillMatch ? 3.8 : 3.0))
  );

  ctx.save();
  ctx.globalAlpha = fadeAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle corner framing ticks (strictly monochrome hairline, never obscures battlefield)
  const hw = 1.24;
  const hh = 1.24;
  const tick = 0.24;
  const corners: Array<[number, number, number, number]> = [
    [-hw, hh, 1, -1],
    [hw, hh, -1, -1],
    [-hw, -hh, 1, 1],
    [hw, -hh, -1, 1],
  ];
  ctx.strokeStyle = isOpp ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.15;
  for (const [cx, cy, sx, sy] of corners) {
    const pCorner = project(cam, {
      x: center.x + rightX * cx,
      y: center.y + cy,
      z: center.z + rightZ * cx,
    });
    const pX = project(cam, {
      x: center.x + rightX * (cx + sx * tick),
      y: center.y + cy,
      z: center.z + rightZ * (cx + sx * tick),
    });
    const pY = project(cam, {
      x: center.x + rightX * cx,
      y: center.y + cy + sy * tick,
      z: center.z + rightZ * cx,
    });
    if (pCorner && pX && pY) {
      ctx.beginPath();
      ctx.moveTo(pX.x, pX.y);
      ctx.lineTo(pCorner.x, pCorner.y);
      ctx.lineTo(pY.x, pY.y);
      ctx.stroke();
    }
  }

  // Faint dotted ink tether linking caster's actual raised drawing hand to the live stroke nib
  const nibPt = screenPts[screenPts.length - 1];
  const handProj = !isFading
    ? project(cam, {
        x:
          caster.pos.x +
          rightX * (0.55 + Math.max(-0.35, Math.min(0.65, caster.drawHandTip.x * 0.45))) +
          anchor.fwdX * 0.96,
        y: caster.pos.y + Math.max(1.18, Math.min(2.22, 1.62 + caster.drawHandTip.y * 0.42)),
        z:
          caster.pos.z +
          rightZ * (0.55 + Math.max(-0.35, Math.min(0.65, caster.drawHandTip.x * 0.45))) +
          anchor.fwdZ * 0.96,
      })
    : null;
  if (handProj) {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(handProj.x, handProj.y);
    ctx.lineTo(nibPt.x, nibPt.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Single tap dot preview
  if (screenPts.length === 1) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(nibPt.x, nibPt.y, strokeW + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(nibPt.x, nibPt.y, Math.max(2.2, strokeW * 0.65), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length; i++) {
      ctx.lineTo(screenPts[i].x, screenPts[i].y);
    }
  };

  // White halo keeps unfinished ink clearly readable over rocks, walls, crates, and horizon
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = strokeW + 4.2;
  tracePath();
  ctx.stroke();

  // Subtle double-ink echo when the visible stroke matches a skill silhouette
  if (preview.isSkillMatch) {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = strokeW + 6.4;
    tracePath();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = strokeW + 2.4;
    tracePath();
    ctx.stroke();
  }

  // Pure black ink stroke preserving exact shape, proportions, and direction
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = strokeW;
  tracePath();
  ctx.stroke();

  // Crisp active pen-tip nib dot at the live drawing endpoint
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(nibPt.x, nibPt.y, Math.max(3, strokeW * 0.85), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(nibPt.x, nibPt.y, Math.max(2, strokeW * 0.52), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawOffscreenOpponentArrow(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  engine: GameEngine,
  width: number,
  height: number
): void {
  const op = project(cam, {
    x: engine.opponent.pos.x,
    y: engine.opponent.pos.y + 1.4,
    z: engine.opponent.pos.z,
  });
  const margin = 24;
  if (op && op.x > margin && op.x < width - margin && op.y > margin && op.y < height - margin) {
    return;
  }

  const dx = engine.opponent.pos.x - cam.pos.x;
  const dz = engine.opponent.pos.z - cam.pos.z;
  const rightDot = dx * cam.right.x + dz * cam.right.z;
  const fwdDot = dx * cam.forward.x + dz * cam.forward.z;
  const ang = Math.atan2(-fwdDot, rightDot);
  const rx = width * 0.5 + Math.cos(ang) * (width * 0.5 - 30);
  const ry = height * 0.5 + Math.sin(ang) * (height * 0.5 - 48);
  const ex = Math.max(30, Math.min(width - 30, rx));
  const ey = Math.max(66, Math.min(height - 34, ry));

  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  fill: string,
  stroke: string,
  lineWidth = 1.5
): void {
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = rot + (k * Math.PI) / 4;
    const rr = k % 2 === 0 ? r : r * 0.34;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawFalseGround(ctx: CanvasRenderingContext2D, cam: CameraBasis, fg: FalseGroundEntity): void {
  const base = project(cam, { x: fg.pos.x, y: 0.04, z: fg.pos.z });
  if (!base) return;
  const r = Math.max(14, fg.radius * base.scale);
  const fade = Math.min(1, (fg.maxLife - fg.life) / 0.65);
  ctx.save();
  ctx.globalAlpha = fade * (0.62 + Math.sin(fg.life * 9) * 0.14);
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  // Illusionary fracture cross-lines resembling a trap floor
  ctx.lineWidth = 1.25;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.35;
    ctx.beginPath();
    ctx.moveTo(base.x + Math.cos(a) * r * 0.18, base.y + Math.sin(a) * r * 0.06);
    ctx.lineTo(base.x + Math.cos(a + 0.14) * r * 0.56, base.y + Math.sin(a + 0.14) * r * 0.18);
    ctx.lineTo(base.x + Math.cos(a - 0.08) * r * 0.88, base.y + Math.sin(a - 0.08) * r * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFalseIndicator(ctx: CanvasRenderingContext2D, cam: CameraBasis, fi: FalseIndicatorEntity): void {
  const fade = Math.min(1, (fi.maxLife - fi.life) / 0.35);
  ctx.save();
  ctx.globalAlpha = fade * 0.72;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 4]);
  if (fi.kind === 'circle') {
    const c = project(cam, { x: fi.pos.x, y: 0.06, z: fi.pos.z });
    if (c) {
      const r = Math.max(12, fi.radius * c.scale);
      const pulse = 0.82 + 0.18 * (fi.life / Math.max(0.1, fi.maxLife));
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, r * pulse, r * 0.32 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(c.x - r * 0.45, c.y);
      ctx.lineTo(c.x + r * 0.45, c.y);
      ctx.moveTo(c.x, c.y - r * 0.15);
      ctx.lineTo(c.x, c.y + r * 0.15);
      ctx.stroke();
    }
  } else {
    const a = project(cam, { x: fi.pos.x, y: 0.06, z: fi.pos.z });
    const b = project(cam, { x: fi.pos.x + fi.dirX * fi.radius * 3.2, y: 0.06, z: fi.pos.z + fi.dirZ * fi.radius * 3.2 });
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawFlashBurst(ctx: CanvasRenderingContext2D, cam: CameraBasis, fb: FlashBurstEntity): void {
  const c = project(cam, fb.pos);
  if (!c) return;
  const t = Math.min(1, fb.life / Math.max(0.05, fb.maxLife));
  const r = Math.max(14, fb.radius * c.scale * (0.45 + t * 0.72));
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t);
  // Stark monochrome flash disc + radial starburst spikes
  ctx.fillStyle = t < 0.32 ? '#ffffff' : 'rgba(255,255,255,0.6)';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(1.4, 3.8 * (1 - t));
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.4;
    const inner = r * (i % 2 === 0 ? 0.48 : 0.65);
    const outer = r * (i % 2 === 0 ? 1.25 : 0.98);
    ctx.beginPath();
    ctx.moveTo(c.x + Math.cos(a) * inner, c.y + Math.sin(a) * inner);
    ctx.lineTo(c.x + Math.cos(a) * outer, c.y + Math.sin(a) * outer);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSolarBreak(ctx: CanvasRenderingContext2D, cam: CameraBasis, sb: SolarBreakEntity): void {
  const base = project(cam, { x: sb.pos.x, y: 0.05, z: sb.pos.z });
  if (!base) return;
  const r = Math.max(18, sb.radius * base.scale);
  ctx.save();
  if (!sb.detonated) {
    const prog = 1 - Math.max(0, sb.telegraphTimer / Math.max(0.05, sb.telegraphMax));
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * prog, r * 0.32 * prog, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Converging sun rays
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + prog * 1.4;
      ctx.beginPath();
      ctx.moveTo(base.x + Math.cos(a) * r, base.y + Math.sin(a) * r * 0.32);
      ctx.lineTo(base.x + Math.cos(a) * r * 0.45, base.y + Math.sin(a) * r * 0.14);
      ctx.stroke();
    }
  } else {
    const fade = Math.max(0, sb.activeTimer / Math.max(0.05, sb.activeMax));
    const top = project(cam, { x: sb.pos.x, y: 15, z: sb.pos.z });
    ctx.globalAlpha = fade;
    if (top) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.moveTo(base.x - r * 0.72, base.y);
      ctx.lineTo(top.x - r * 0.56, top.y);
      ctx.lineTo(top.x + r * 0.56, top.y);
      ctx.lineTo(base.x + r * 0.72, base.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(base.x - r * 0.32, base.y);
      ctx.lineTo(top.x - r * 0.24, top.y);
      ctx.lineTo(top.x + r * 0.24, top.y);
      ctx.lineTo(base.x + r * 0.32, base.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * (1.05 + (1 - fade) * 0.32), r * 0.34 * (1.05 + (1 - fade) * 0.32), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrbitStar(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  os: OrbitStarEntity,
  owner: FighterState
): void {
  const worldPos: Vec3 = {
    x: owner.pos.x + Math.cos(os.angle) * os.orbitRadius,
    y: owner.pos.y + os.orbitHeight,
    z: owner.pos.z + Math.sin(os.angle) * os.orbitRadius,
  };
  const c = project(cam, worldPos);
  if (!c) return;
  const r = Math.max(6, (os.kind === 'passive' ? 0.36 : os.kind === 'formation' ? 0.42 : 0.34) * c.scale);
  ctx.save();
  const flash = os.hitFlashTimer > 0 && Math.floor(os.hitFlashTimer * 30) % 2 === 0;
  drawFourPointStar(
    ctx,
    c.x,
    c.y,
    r,
    os.life * 2.4,
    flash ? '#ffffff' : '#000000',
    flash ? '#000000' : '#ffffff',
    1.8
  );
  if (os.kind === 'formation' && os.launchTimer > 0 && os.launchTimer < 0.35) {
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * 1.55, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarfallMark(ctx: CanvasRenderingContext2D, cam: CameraBasis, sm: StarfallMarkEntity): void {
  const base = project(cam, { x: sm.pos.x, y: 0.05, z: sm.pos.z });
  if (!base) return;
  const r = Math.max(12, sm.radius * base.scale);
  ctx.save();
  if (!sm.dropped) {
    const prog = 1 - Math.max(0, sm.delayTimer / Math.max(0.05, sm.delayMax));
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * prog, r * 0.32 * prog, 0, 0, Math.PI * 2);
    ctx.stroke();
    const dropY = 10 * (1 - prog);
    const starPt = project(cam, { x: sm.pos.x, y: Math.max(0.2, dropY), z: sm.pos.z });
    if (starPt) {
      drawFourPointStar(ctx, starPt.x, starPt.y, Math.max(6, 0.38 * starPt.scale), sm.life * 6, '#000000', '#ffffff', 1.4);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(starPt.x, starPt.y);
      ctx.lineTo(base.x, base.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else {
    const fade = Math.max(0, 1 - sm.life / Math.max(0.05, sm.maxLife));
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, r * (1.1 + (1 - fade) * 0.35), r * 0.34 * (1.1 + (1 - fade) * 0.35), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlinkTrail(ctx: CanvasRenderingContext2D, cam: CameraBasis, bt: BlinkTrailEntity, ref: FighterState): void {
  const fade = Math.max(0, 1 - bt.life / Math.max(0.05, bt.maxLife));
  drawStickFighter(ctx, cam, ref, fade * 0.42, bt.pos);
}

function drawSwapMark(ctx: CanvasRenderingContext2D, cam: CameraBasis, sm: SwapMarkEntity, owner: FighterState): void {
  const base = project(cam, { x: sm.pos.x, y: 0.06, z: sm.pos.z });
  const center = project(cam, { x: sm.pos.x, y: sm.pos.y + 1.05, z: sm.pos.z });
  const ownerPt = project(cam, { x: owner.pos.x, y: owner.pos.y + 1.1, z: owner.pos.z });
  if (!base || !center) return;
  const fade = Math.min(1, (sm.maxLife - sm.life) / 0.5);
  const r = Math.max(9, 0.52 * center.scale);
  ctx.save();
  ctx.globalAlpha = fade;
  // Subtle dashed tether to owner showing swap link is armed
  if (ownerPt) {
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(ownerPt.x, ownerPt.y);
    ctx.lineTo(center.x, center.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, r * 1.1, r * 0.35, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Spinning diamond beacon
  ctx.translate(center.x, center.y);
  ctx.rotate(sm.spinAngle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.68, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.68, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, r * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChaosMarker(ctx: CanvasRenderingContext2D, cam: CameraBasis, cm: ChaosMarkerEntity): void {
  const c = project(cam, { x: cm.pos.x, y: cm.pos.y + 0.9, z: cm.pos.z });
  const base = project(cam, { x: cm.pos.x, y: 0.05, z: cm.pos.z });
  if (!c) return;
  const fade = Math.min(1, (cm.maxLife - cm.life) / 0.4);
  const r = Math.max(8, 0.46 * c.scale);
  ctx.save();
  ctx.globalAlpha = fade;
  if (base) {
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - r);
  ctx.lineTo(c.x + r, c.y);
  ctx.lineTo(c.x, c.y + r);
  ctx.lineTo(c.x - r, c.y);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x, c.y, Math.max(2.6, r * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderBattlefield(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  width: number,
  height: number
): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  const cam = buildCameraBasis(engine, width, height);

  const activeArena = getArenaDef(engine.currentArenaId);
  // 1. Monochrome battleground environment (zero center line or territory markings!)
  drawEnvironment(ctx, cam, width, height, activeArena);

  // 1b. Telegraphed Inkfall Sanctuary Ink Surge hazard
  if (engine.activeArenaHazard) {
    const hz = engine.activeArenaHazard;
    for (const sp of hz.spots) {
      const bp = project(cam, { x: sp.x, y: 0.05, z: sp.z });
      if (!bp) continue;
      const r = Math.max(14, hz.radius * bp.scale);
      ctx.save();
      if (!hz.detonated) {
        const prog = 1 - Math.max(0, hz.telegraphLeft / Math.max(0.05, hz.telegraphMax));
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.ellipse(bp.x, bp.y, r, r * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.beginPath();
        ctx.ellipse(bp.x, bp.y, r * prog, r * 0.32 * prog, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const fade = Math.max(0, hz.burstTimer / 0.48);
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(bp.x, bp.y, r * (1.05 + (1 - fade) * 0.3), r * 0.33 * (1.05 + (1 - fade) * 0.3), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 2. Ground ink splats fading from recent impacts
  for (const sp of engine.splats) {
    drawInkSplat(ctx, cam, sp);
  }

  // 3. Contact shadows for active obstacles, fighters, and flying spells
  for (const obs of ARENA_OBSTACLES) {
    if (obs.destroyed) continue;
    drawShadowEllipse(ctx, cam, obs.x, obs.z, Math.max(obs.halfW, obs.halfD) * 1.05, 0);
  }
  const pSupport = getGroundHeightAt(engine.player.pos.x, engine.player.pos.z, engine.player.pos.y, 0.65);
  const oSupport = getGroundHeightAt(engine.opponent.pos.x, engine.opponent.pos.z, engine.opponent.pos.y, 0.65);
  drawShadowEllipse(ctx, cam, engine.player.pos.x, engine.player.pos.z, 0.82, engine.player.pos.y - pSupport, pSupport);
  if (engine.activeBoss) {
    if (!engine.activeBoss.vanished) {
      const bRad =
        engine.activeBoss.bossId === 'hollow_titan'
          ? 1.75
          : engine.activeBoss.bossId === 'iron_devourer'
          ? 1.68
          : 1.05;
      drawShadowEllipse(
        ctx,
        cam,
        engine.opponent.pos.x,
        engine.opponent.pos.z,
        bRad,
        engine.opponent.pos.y - oSupport,
        oSupport
      );
    }
    for (const m of engine.activeBoss.minions) {
      drawShadowEllipse(ctx, cam, m.pos.x, m.pos.z, 0.48, m.pos.y);
    }
    for (const c of engine.activeBoss.components) {
      if (c.destroyed) continue;
      drawShadowEllipse(ctx, cam, c.pos.x, c.pos.z, 0.56, c.pos.y);
    }
    // Intentionally NO dark ground shadow under Ink Wraith decoys (clear visual tell!)
  } else {
    drawShadowEllipse(ctx, cam, engine.opponent.pos.x, engine.opponent.pos.z, 0.82, engine.opponent.pos.y - oSupport, oSupport);
  }
  for (const p of engine.projectiles) {
    drawShadowEllipse(ctx, cam, p.pos.x, p.pos.z, Math.min(1.85, p.hitRadius * 0.72), p.pos.y);
  }

  // 4. Depth-sorted scene queue (active obstacles + fighters + afterimages + projectiles + particles)
  const items: Array<{ depth: number; draw: () => void }> = [];

  for (const obs of ARENA_OBSTACLES) {
    if (obs.destroyed) continue;
    const d = dot3({ x: obs.x - cam.pos.x, y: -cam.pos.y, z: obs.z - cam.pos.z }, cam.forward);
    if (d > -2.5) {
      items.push({ depth: d, draw: () => drawObstacle(ctx, cam, obs) });
    }
  }

  for (const img of engine.player.afterimages) {
    const d = dot3({ x: img.pos.x - cam.pos.x, y: img.pos.y - cam.pos.y, z: img.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: d, draw: () => drawStickFighter(ctx, cam, engine.player, img.alpha * 0.45, img.pos) });
  }
  for (const img of engine.opponent.afterimages) {
    const d = dot3({ x: img.pos.x - cam.pos.x, y: img.pos.y - cam.pos.y, z: img.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: d, draw: () => drawStickFighter(ctx, cam, engine.opponent, img.alpha * 0.45, img.pos) });
  }

  for (const ff of engine.frostFields) {
    drawFrostField(ctx, cam, ff);
  }
  for (const st of engine.storms) {
    drawElementalStorm(ctx, cam, st);
  }
  for (const gw of engine.gravityWells) {
    drawGravityWell(ctx, cam, gw);
  }
  for (const tw of engine.tripwires) {
    drawTripwire(ctx, cam, tw);
  }
  for (const s of engine.stasisSeals) {
    drawStasisSeal(ctx, cam, s);
  }
  for (const er of engine.echoReplays) {
    drawEchoReplay(ctx, cam, er);
  }
  for (const rw of engine.rewindTelegraphs) {
    drawRewindTelegraph(ctx, cam, rw);
  }
  for (const cz of engine.controlZones) {
    drawControlZone(ctx, cam, cz);
  }
  // Connect Checkmate control zones with crisp tactical lattice lines
  const checkmateGroups = new Map<number, ControlZoneEntity[]>();
  for (const cz of engine.controlZones) {
    if (cz.kind === 'checkmate' && cz.groupId !== undefined) {
      const list = checkmateGroups.get(cz.groupId) ?? [];
      list.push(cz);
      checkmateGroups.set(cz.groupId, list);
    }
  }
  checkmateGroups.forEach((group) => {
    if (group.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.38)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 6]);
    for (let i = 0; i < group.length; i++) {
      const a = project(cam, { x: group[i].pos.x, y: 0.08, z: group[i].pos.z });
      const b = project(cam, { x: group[(i + 1) % group.length].pos.x, y: 0.08, z: group[(i + 1) % group.length].pos.z });
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  });
  for (const sw of engine.soundWaves) {
    drawSoundWave(ctx, cam, sw);
  }
  for (const wz of engine.windZones) {
    drawWindZone(ctx, cam, wz);
  }
  for (const az of engine.alchemyZones) {
    drawAlchemyZone(ctx, cam, az);
  }
  for (const fg of engine.falseGrounds) {
    drawFalseGround(ctx, cam, fg);
  }
  if (engine.activeBoss) {
    drawBossHazards(ctx, cam, engine.activeBoss.hazards, engine.matchTime);
  }
  for (const fi of engine.falseIndicators) {
    drawFalseIndicator(ctx, cam, fi);
  }
  for (const sm of engine.starfallMarks) {
    drawStarfallMark(ctx, cam, sm);
  }
  // Connect Kislap Chaos Circuit markers with dashed ink circuit lines
  if (engine.chaosMarkers.length >= 2) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    for (let i = 0; i < engine.chaosMarkers.length; i++) {
      const a = project(cam, {
        x: engine.chaosMarkers[i].pos.x,
        y: engine.chaosMarkers[i].pos.y + 0.9,
        z: engine.chaosMarkers[i].pos.z,
      });
      const b = project(cam, {
        x: engine.chaosMarkers[(i + 1) % engine.chaosMarkers.length].pos.x,
        y: engine.chaosMarkers[(i + 1) % engine.chaosMarkers.length].pos.y + 0.9,
        z: engine.chaosMarkers[(i + 1) % engine.chaosMarkers.length].pos.z,
      });
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
  // Connect Bituin Celestial Formation orbit stars with constellation lines
  const formationGroups = new Map<number, OrbitStarEntity[]>();
  for (const os of engine.orbitStars) {
    if (os.kind === 'formation' && os.groupId !== undefined) {
      const list = formationGroups.get(os.groupId) ?? [];
      list.push(os);
      formationGroups.set(os.groupId, list);
    }
  }
  formationGroups.forEach((group) => {
    if (group.length < 2) return;
    const owner = group[0].owner === 'player' ? engine.player : engine.opponent;
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.38)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    for (let i = 0; i < group.length; i++) {
      const sa = group[i];
      const sb = group[(i + 1) % group.length];
      const pa = project(cam, {
        x: owner.pos.x + Math.cos(sa.angle) * sa.orbitRadius,
        y: owner.pos.y + sa.orbitHeight,
        z: owner.pos.z + Math.sin(sa.angle) * sa.orbitRadius,
      });
      const pb = project(cam, {
        x: owner.pos.x + Math.cos(sb.angle) * sb.orbitRadius,
        y: owner.pos.y + sb.orbitHeight,
        z: owner.pos.z + Math.sin(sb.angle) * sb.orbitRadius,
      });
      if (!pa || !pb) continue;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  });
  for (const w of engine.waves) {
    if (w.kind === 'undertow') drawWave(ctx, cam, w);
  }
  drawBattlefieldInsight(ctx, cam, engine);
  drawFighterStatusRings(ctx, cam, engine.player);
  drawFighterStatusRings(ctx, cam, engine.opponent);

  for (const dm of engine.decoyMarkers) {
    const dmd = dot3({ x: dm.pos.x - cam.pos.x, y: dm.pos.y - cam.pos.y, z: dm.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: dmd, draw: () => drawDecoyMarker(ctx, cam, dm) });
  }

  for (const mc of engine.mirageCurtains) {
    const md = dot3({ x: mc.x - cam.pos.x, y: -cam.pos.y, z: mc.z - cam.pos.z }, cam.forward);
    items.push({ depth: md, draw: () => drawMirageCurtain(ctx, cam, mc) });
  }

  for (const c of engine.constructs) {
    const cd = dot3({ x: c.pos.x - cam.pos.x, y: c.pos.y - cam.pos.y, z: c.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: cd, draw: () => drawConstruct(ctx, cam, c) });
  }

  for (const s of engine.spirits) {
    const sd = dot3({ x: s.pos.x - cam.pos.x, y: s.pos.y - cam.pos.y, z: s.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: sd, draw: () => drawSpirit(ctx, cam, s) });
  }

  for (const m of engine.mechanisms) {
    const md = dot3({ x: m.pos.x - cam.pos.x, y: m.pos.y - cam.pos.y, z: m.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: md, draw: () => drawMechanism(ctx, cam, m) });
  }

  for (const w of engine.waves) {
    if (w.kind === 'undertow') continue;
    const wd = dot3({ x: w.pos.x - cam.pos.x, y: w.pos.y - cam.pos.y, z: w.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: wd, draw: () => drawWave(ctx, cam, w) });
  }

  for (const d of engine.decoys) {
    const dd = dot3({ x: d.pos.x - cam.pos.x, y: d.pos.y - cam.pos.y, z: d.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: dd, draw: () => drawDecoy(ctx, cam, d) });
  }

  for (const b of engine.barriers) {
    const bd = dot3({ x: b.x - cam.pos.x, y: -cam.pos.y, z: b.z - cam.pos.z }, cam.forward);
    items.push({ depth: bd, draw: () => drawBarrier(ctx, cam, b) });
  }

  const pDepth = dot3(
    { x: engine.player.pos.x - cam.pos.x, y: engine.player.pos.y - cam.pos.y, z: engine.player.pos.z - cam.pos.z },
    cam.forward
  );
  items.push({ depth: pDepth, draw: () => drawStickFighter(ctx, cam, engine.player, 1, undefined, engine.opponent.pos) });

  if (engine.activeBoss) {
    const activeBoss = engine.activeBoss;
    for (const dec of activeBoss.decoys) {
      const dd = dot3(
        { x: dec.pos.x - cam.pos.x, y: dec.pos.y - cam.pos.y, z: dec.pos.z - cam.pos.z },
        cam.forward
      );
      items.push({ depth: dd, draw: () => drawBossDecoy(ctx, cam, dec, engine.matchTime) });
    }
    for (const comp of activeBoss.components) {
      if (comp.destroyed) continue;
      const cd = dot3(
        { x: comp.pos.x - cam.pos.x, y: comp.pos.y - cam.pos.y, z: comp.pos.z - cam.pos.z },
        cam.forward
      );
      items.push({ depth: cd, draw: () => drawBossComponent(ctx, cam, comp, engine.matchTime) });
    }
    for (const mn of activeBoss.minions) {
      const md = dot3(
        { x: mn.pos.x - cam.pos.x, y: mn.pos.y - cam.pos.y, z: mn.pos.z - cam.pos.z },
        cam.forward
      );
      items.push({ depth: md, draw: () => drawBossMinion(ctx, cam, mn, engine.matchTime) });
    }
    const oDepth = dot3(
      { x: engine.opponent.pos.x - cam.pos.x, y: engine.opponent.pos.y - cam.pos.y, z: engine.opponent.pos.z - cam.pos.z },
      cam.forward
    );
    items.push({
      depth: oDepth,
      draw: () =>
        drawBossEntity(ctx, cam, activeBoss, engine.opponent, engine.player.pos, engine.matchTime),
    });
  } else {
    const oDepth = dot3(
      { x: engine.opponent.pos.x - cam.pos.x, y: engine.opponent.pos.y - cam.pos.y, z: engine.opponent.pos.z - cam.pos.z },
      cam.forward
    );
    items.push({ depth: oDepth, draw: () => drawStickFighter(ctx, cam, engine.opponent, 1, undefined, engine.player.pos) });
  }

  if (engine.playerDrawingPreview) {
    const a = getInAirDrawingAnchor(engine.player, engine.opponent);
    const pd = dot3(
      { x: a.center.x - cam.pos.x, y: a.center.y - cam.pos.y, z: a.center.z - cam.pos.z },
      cam.forward
    );
    items.push({
      depth: pd,
      draw: () =>
        engine.playerDrawingPreview &&
        drawInAirDrawing(ctx, cam, engine.player, engine.opponent, engine.playerDrawingPreview),
    });
  }

  const oppVeiled = engine.mirageCurtains.some((mc) => mc.owner === 'opponent');
  if (engine.opponentDrawingPreview && !oppVeiled) {
    const a = getInAirDrawingAnchor(engine.opponent, engine.player);
    const od = dot3(
      { x: a.center.x - cam.pos.x, y: a.center.y - cam.pos.y, z: a.center.z - cam.pos.z },
      cam.forward
    );
    items.push({
      depth: od,
      draw: () =>
        engine.opponentDrawingPreview &&
        drawInAirDrawing(ctx, cam, engine.opponent, engine.player, engine.opponentDrawingPreview),
    });
  }

  for (const fp of engine.fadingDrawingPreviews) {
    const caster = fp.owner === 'player' ? engine.player : engine.opponent;
    const tgt = fp.owner === 'player' ? engine.opponent : engine.player;
    const a = getInAirDrawingAnchor(caster, tgt);
    const fd = dot3(
      { x: a.center.x - cam.pos.x, y: a.center.y - cam.pos.y, z: a.center.z - cam.pos.z },
      cam.forward
    );
    items.push({
      depth: fd,
      draw: () => drawInAirDrawing(ctx, cam, caster, tgt, fp),
    });
  }

  for (const bt of engine.blinkTrails) {
    const ref = bt.owner === 'player' ? engine.player : engine.opponent;
    const btd = dot3({ x: bt.pos.x - cam.pos.x, y: bt.pos.y - cam.pos.y, z: bt.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: btd, draw: () => drawBlinkTrail(ctx, cam, bt, ref) });
  }

  for (const sm of engine.swapMarks) {
    const owner = sm.owner === 'player' ? engine.player : engine.opponent;
    const smd = dot3({ x: sm.pos.x - cam.pos.x, y: sm.pos.y - cam.pos.y, z: sm.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: smd, draw: () => drawSwapMark(ctx, cam, sm, owner) });
  }

  for (const cm of engine.chaosMarkers) {
    const cmd = dot3({ x: cm.pos.x - cam.pos.x, y: cm.pos.y - cam.pos.y, z: cm.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: cmd, draw: () => drawChaosMarker(ctx, cam, cm) });
  }

  for (const os of engine.orbitStars) {
    const owner = os.owner === 'player' ? engine.player : engine.opponent;
    const ox = owner.pos.x + Math.cos(os.angle) * os.orbitRadius;
    const oy = owner.pos.y + os.orbitHeight;
    const oz = owner.pos.z + Math.sin(os.angle) * os.orbitRadius;
    const osd = dot3({ x: ox - cam.pos.x, y: oy - cam.pos.y, z: oz - cam.pos.z }, cam.forward);
    items.push({ depth: osd, draw: () => drawOrbitStar(ctx, cam, os, owner) });
  }

  const playerDreamDistorted = engine.player.dreamscapeTimer > 0;
  for (const pr of engine.projectiles) {
    const d = dot3({ x: pr.pos.x - cam.pos.x, y: pr.pos.y - cam.pos.y, z: pr.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: d, draw: () => drawProjectile(ctx, cam, pr) });
    // Hiraya Dreamscape: distort opponent's view of incoming projectiles with monochrome ghost offsets
    if (playerDreamDistorted && pr.owner === 'opponent') {
      const shiftX = Math.sin(engine.matchTime * 9 + pr.id * 2.1) * 1.65;
      const shiftY = Math.cos(engine.matchTime * 7 + pr.id * 1.7) * 0.45;
      const ghost: Projectile = {
        ...pr,
        pos: { x: pr.pos.x + shiftX, y: pr.pos.y + shiftY, z: pr.pos.z + 0.3 },
        trail: [],
      };
      items.push({
        depth: d + 0.1,
        draw: () => {
          ctx.save();
          ctx.globalAlpha = 0.42;
          drawProjectile(ctx, cam, ghost);
          ctx.restore();
        },
      });
    }
  }

  for (const pt of engine.particles) {
    const d = dot3({ x: pt.pos.x - cam.pos.x, y: pt.pos.y - cam.pos.y, z: pt.pos.z - cam.pos.z }, cam.forward);
    items.push({ depth: d, draw: () => drawParticle(ctx, cam, pt) });
  }

  items.sort((a, b) => b.depth - a.depth);
  for (const it of items) it.draw();

  for (const arc of engine.lightningArcs) {
    drawLightningArc(ctx, cam, arc);
  }
  for (const beam of engine.starfallBeams) {
    drawStarfallBeam(ctx, cam, beam);
  }
  for (const sb of engine.solarBreaks) {
    drawSolarBreak(ctx, cam, sb);
  }
  for (const fb of engine.flashBursts) {
    drawFlashBurst(ctx, cam, fb);
  }

  // 5. Floating combat callouts
  for (const ft of engine.floatingTexts) {
    const pt = project(cam, ft.pos);
    if (!pt) continue;
    const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    const fontSize = Math.round(Math.max(12, Math.min(26, 17 * ft.scale)));
    ctx.font = `${ft.isBold ? '700' : '600'} ${fontSize}px ${ft.isBold ? '"Permanent Marker", sans-serif' : '"Space Mono", monospace'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, pt.x, pt.y);
    ctx.fillStyle = '#000000';
    ctx.fillText(ft.text, pt.x, pt.y);
    ctx.restore();
  }

  // 6. Subtle offscreen opponent chevron if flanked out of frame
  if (engine.phase === 'PLAYING') {
    drawOffscreenOpponentArrow(ctx, cam, engine, width, height);
  }

  // 7. Crisp inner sketchbook border + brief monochrome frame pulse when player takes damage
  if (engine.playerDamageFlashTimer > 0) {
    const intensity = Math.min(1, engine.playerDamageFlashTimer / 0.26);
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(2, 10 * intensity);
    ctx.globalAlpha = 0.75 * intensity;
    ctx.strokeRect(4, 4, width - 8, height - 8);
    ctx.restore();
  }
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.strokeRect(5.5, 5.5, width - 11, height - 11);
}

// =========================================================================
// BOSS BATTLE MONOCHROME SKETCHBOOK RENDERERS
// =========================================================================

function drawGroundRing3D(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  cx: number,
  cz: number,
  radius: number,
  yOffset: number,
  segments = 32
): void {
  let started = false;
  ctx.beginPath();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const p = project(cam, { x: cx + Math.cos(a) * radius, y: yOffset, z: cz + Math.sin(a) * radius });
    if (!p) continue;
    if (!started) {
      ctx.moveTo(p.x, p.y);
      started = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  if (started) ctx.stroke();
}

function drawBossHazards(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  hazards: BossHazardEntity[],
  time: number
): void {
  for (const h of hazards) {
    ctx.save();
    if (h.kind === 'rupture') {
      if (!h.detonated) {
        const prog =
          h.telegraphMax > 0 ? Math.max(0, Math.min(1, 1 - h.telegraphLeft / h.telegraphMax)) : 1;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 2.1;
        ctx.setLineDash([7, 5]);
        drawGroundRing3D(ctx, cam, h.x, h.z, h.maxRadius, 0.06, 28);
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = 1.6;
        drawGroundRing3D(ctx, cam, h.x, h.z, Math.max(0.25, h.maxRadius * prog), 0.07, 24);

        const c = project(cam, { x: h.x, y: 0.09, z: h.z });
        if (c) {
          const tick = Math.max(6, c.scale * 0.45);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(c.x - tick, c.y);
          ctx.lineTo(c.x + tick, c.y);
          ctx.moveTo(c.x, c.y - tick * 0.55);
          ctx.lineTo(c.x, c.y + tick * 0.55);
          ctx.stroke();
        }
      } else {
        const fade = Math.max(0, h.activeTimer / Math.max(0.01, h.maxActive));
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4.2;
        drawGroundRing3D(ctx, cam, h.x, h.z, h.maxRadius, 0.14, 28);
        ctx.lineWidth = 1.8;
        drawGroundRing3D(ctx, cam, h.x, h.z, h.maxRadius * 0.65, 0.2, 20);
        const spikeCount = 8;
        for (let i = 0; i < spikeCount; i++) {
          const a = (i / spikeCount) * Math.PI * 2 + 0.25;
          const r = h.maxRadius * (0.35 + (i % 2) * 0.32);
          const baseX = h.x + Math.cos(a) * r;
          const baseZ = h.z + Math.sin(a) * r;
          const tipH = (1.6 + (i % 3) * 0.55) * fade;
          const p0 = project(cam, { x: baseX - 0.26, y: 0.04, z: baseZ });
          const p1 = project(cam, { x: baseX + 0.26, y: 0.04, z: baseZ });
          const pt = project(cam, { x: baseX + Math.cos(a) * 0.18, y: tipH, z: baseZ + Math.sin(a) * 0.18 });
          if (p0 && p1 && pt) {
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.closePath();
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = '#000000';
            ctx.stroke();
          }
        }
      }
    } else if (h.kind === 'cataclysm') {
      if (!h.detonated) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        drawGroundRing3D(ctx, cam, h.x, h.z, 2.5 + Math.sin(time * 24) * 0.22, 0.1, 32);
        ctx.setLineDash([]);
      } else {
        const fade = Math.max(0.22, 1 - h.radius / Math.max(1, h.maxRadius));
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5.5;
        drawGroundRing3D(ctx, cam, h.x, h.z, h.radius, 0.24, 42);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        drawGroundRing3D(ctx, cam, h.x, h.z, h.radius, 0.28, 42);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.6;
        drawGroundRing3D(ctx, cam, h.x, h.z, Math.max(0.3, h.radius - 0.55), 0.1, 36);
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + (h.waveIndex ?? 0) * 0.2;
          drawLine3D(
            ctx,
            cam,
            { x: h.x + Math.cos(a) * Math.max(0.2, h.radius - 0.7), y: 0.08, z: h.z + Math.sin(a) * Math.max(0.2, h.radius - 0.7) },
            { x: h.x + Math.cos(a) * (h.radius + 0.1), y: 0.42, z: h.z + Math.sin(a) * (h.radius + 0.1) }
          );
        }
      }
    } else if (h.kind === 'missile_mark') {
      const prog =
        h.telegraphMax > 0 ? Math.max(0, Math.min(1, 1 - h.telegraphLeft / h.telegraphMax)) : 1;
      const r = h.maxRadius * (1.35 - prog * 0.45);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      drawGroundRing3D(ctx, cam, h.x, h.z, r, 0.08, 22);
      ctx.setLineDash([]);
      const c = project(cam, { x: h.x, y: 0.1, z: h.z });
      if (c) {
        const s = Math.max(7, r * c.scale * 0.65);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(c.x - s, c.y);
        ctx.lineTo(c.x - s * 0.35, c.y);
        ctx.moveTo(c.x + s * 0.35, c.y);
        ctx.lineTo(c.x + s, c.y);
        ctx.moveTo(c.x, c.y - s * 0.5);
        ctx.lineTo(c.x, c.y + s * 0.5);
        ctx.stroke();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (h.kind === 'overload_charge') {
      const spin = time * 5.2;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([9, 5]);
      drawGroundRing3D(ctx, cam, h.x, h.z, 2.8 + Math.sin(time * 16) * 0.35, 0.14, 30);
      ctx.setLineDash([]);
      ctx.lineWidth = 1.5;
      drawGroundRing3D(ctx, cam, h.x, h.z, 4.1 - (spin % 1.8), 0.12, 26);
    }
    ctx.restore();
  }
}

function drawBossDecoy(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  dec: BossDecoyEntity,
  time: number
): void {
  const wobbleX = Math.sin(time * 18 + dec.jitterSeed * 7) * 0.09;
  const hoverY = 0.35 + Math.sin(time * 4.5 + dec.jitterSeed * 5) * 0.14;
  const base = project(cam, { x: dec.pos.x + wobbleX, y: hoverY, z: dec.pos.z });
  const head = project(cam, { x: dec.pos.x + wobbleX, y: hoverY + 2.45, z: dec.pos.z });
  if (!base || !head) return;

  const h = Math.max(18, base.y - head.y);
  const w = h * 0.44;
  const fade = Math.max(0.28, Math.min(0.62, (dec.life / Math.max(0.1, dec.maxLife)) * 0.65));

  ctx.save();
  // Translucent dashed outline & NO solid inner diamond = clear decoy visual clue
  ctx.globalAlpha = fade;
  ctx.translate(base.x, base.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(1.2, h * 0.025);
  ctx.setLineDash([4, 4]);

  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w * 0.68, -h * 0.66);
  ctx.lineTo(w * 0.85, -h * 0.18);
  ctx.lineTo(w * 0.4, 0);
  ctx.lineTo(0, -h * 0.16);
  ctx.lineTo(-w * 0.42, 0);
  ctx.lineTo(-w * 0.85, -h * 0.22);
  ctx.lineTo(-w * 0.65, -h * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.8, w * 0.34, h * 0.16, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#000000';
  ctx.stroke();

  ctx.restore();
}

function drawBossMinion(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  mn: BossMinionEntity,
  time: number
): void {
  const bob = Math.sin(time * 6 + mn.bobPhase) * 0.1;
  const center = project(cam, { x: mn.pos.x, y: mn.pos.y + bob, z: mn.pos.z });
  if (!center) return;
  const r = Math.max(7, 0.44 * center.scale);

  ctx.save();
  ctx.translate(center.x, center.y);
  const flash = mn.hitFlashTimer > 0;

  const vane = Math.cos(time * 16 + mn.id) * r * 1.15;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(1.4, r * 0.14);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.9);
  ctx.lineTo(0, -r * 1.45);
  ctx.moveTo(-vane, -r * 1.45);
  ctx.lineTo(vane, -r * 1.45);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const vx = Math.cos(a) * r;
    const vy = Math.sin(a) * r * 0.84;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fillStyle = flash ? '#000000' : '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(1.6, r * 0.16);
  ctx.strokeStyle = '#000000';
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : '#000000';
  ctx.fillRect(-r * 0.45, -r * 0.16, r * 0.9, Math.max(2, r * 0.3));

  if (mn.hp < mn.maxHp) {
    const bw = Math.max(18, r * 2.1);
    const pct = Math.max(0, mn.hp / Math.max(1, mn.maxHp));
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.fillRect(-bw / 2, -r * 2.05, bw, 4);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-bw / 2, -r * 2.05, bw * pct, 4);
    ctx.strokeRect(-bw / 2, -r * 2.05, bw, 4);
  }
  ctx.restore();
}

function drawBossComponent(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  comp: BossComponentEntity,
  time: number
): void {
  const bob = Math.sin(time * 3.8 + comp.angleOffset) * 0.08;
  const pt = project(cam, { x: comp.pos.x, y: comp.pos.y + bob, z: comp.pos.z });
  if (!pt) return;
  const r = Math.max(9, comp.radius * pt.scale * 0.92);
  const flash = comp.hitFlashTimer > 0;

  ctx.save();
  ctx.translate(pt.x, pt.y);

  ctx.fillStyle = flash ? '#000000' : '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(1.8, r * 0.14);
  ctx.beginPath();
  ctx.rect(-r * 0.85, -r * 0.72, r * 1.7, r * 1.44);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : '#000000';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#000000' : '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fill();

  const bw = Math.max(24, r * 2.2);
  const pct = Math.max(0, comp.hp / Math.max(1, comp.maxHp));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-bw / 2, -r * 1.38, bw, 4.5);
  ctx.fillStyle = '#000000';
  ctx.fillRect(-bw / 2, -r * 1.38, bw * pct, 4.5);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.strokeRect(-bw / 2, -r * 1.38, bw, 4.5);

  ctx.font = '700 8px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000000';
  ctx.fillText(comp.label, 0, -r * 1.62);

  ctx.restore();
}

function drawGearOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  teeth: number,
  angle: number,
  fill: string
): void {
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = angle + (i / (teeth * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const vx = x + Math.cos(a) * rad;
    const vy = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#000000';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, innerR * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
}

function drawBossEntity(
  ctx: CanvasRenderingContext2D,
  cam: CameraBasis,
  boss: BossRuntimeState,
  fighter: FighterState,
  playerPos: Vec3,
  time: number
): void {
  const flash = boss.hitFlashTimer > 0 || fighter.hitFlashTimer > 0;
  const facingSign = playerPos.x >= fighter.pos.x ? 1 : -1;

  // --- BOSS 1: THE HOLLOW TITAN ---
  if (boss.bossId === 'hollow_titan') {
    const base = project(cam, { x: fighter.pos.x, y: fighter.pos.y, z: fighter.pos.z });
    const top = project(cam, { x: fighter.pos.x, y: fighter.pos.y + 3.75, z: fighter.pos.z });
    if (!base || !top) return;

    const h = Math.max(38, base.y - top.y);
    const w = h * 0.72;
    const stomp = Math.sin(boss.animPhase * 4.5) * h * 0.028;
    const staggerTilt = boss.staggerTimer > 0 ? Math.sin(time * 22) * 0.06 : 0;

    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.rotate(staggerTilt);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const lw = Math.max(2, h * 0.032);
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#000000';

    const legW = w * 0.28;
    const legH = h * 0.34;
    ctx.fillStyle = flash ? '#000000' : '#ffffff';
    ctx.fillRect(-w * 0.34, -legH + Math.max(0, stomp), legW, legH - Math.max(0, stomp));
    ctx.strokeRect(-w * 0.34, -legH + Math.max(0, stomp), legW, legH - Math.max(0, stomp));
    ctx.fillRect(w * 0.06, -legH + Math.max(0, -stomp), legW, legH - Math.max(0, -stomp));
    ctx.strokeRect(w * 0.06, -legH + Math.max(0, -stomp), legW, legH - Math.max(0, -stomp));

    const torsoTop = -h * 0.82;
    const torsoH = h * 0.52;
    const chestOpen = boss.weakPointExposed || boss.staggerTimer > 0 ? w * 0.09 : 0;
    ctx.fillStyle = flash ? '#000000' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-w * 0.44 - chestOpen, torsoTop);
    ctx.lineTo(-w * 0.08, torsoTop - h * 0.04);
    ctx.lineTo(w * 0.08, torsoTop - h * 0.04);
    ctx.lineTo(w * 0.44 + chestOpen, torsoTop);
    ctx.lineTo(w * 0.38, torsoTop + torsoH);
    ctx.lineTo(-w * 0.38, torsoTop + torsoH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      ctx.lineWidth = Math.max(1.2, lw * 0.6);
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, torsoTop + torsoH * 0.2);
      ctx.lineTo(-w * 0.14, torsoTop + torsoH * 0.46);
      ctx.lineTo(-w * 0.22, torsoTop + torsoH * 0.72);
      ctx.moveTo(w * 0.28, torsoTop + torsoH * 0.26);
      ctx.lineTo(w * 0.12, torsoTop + torsoH * 0.52);
      ctx.lineTo(w * 0.24, torsoTop + torsoH * 0.78);
      ctx.stroke();
      ctx.lineWidth = lw;
    }

    for (const side of [-1, 1]) {
      const px = side * (w * 0.5 + chestOpen * 0.6);
      const py = torsoTop + h * 0.02;
      ctx.fillStyle = flash ? '#000000' : '#e8e8e8';
      ctx.beginPath();
      ctx.moveTo(px - side * w * 0.12, py - h * 0.08);
      ctx.lineTo(px + side * w * 0.16, py - h * 0.02);
      ctx.lineTo(px + side * w * 0.2, py + h * 0.18);
      ctx.lineTo(px - side * w * 0.08, py + h * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const armSwing = Math.sin(boss.animPhase * 4.5 + (side === 1 ? Math.PI : 0)) * h * 0.03;
      ctx.fillStyle = flash ? '#000000' : '#ffffff';
      ctx.fillRect(px - w * 0.09, py + h * 0.15 + armSwing, w * 0.19, h * 0.36);
      ctx.strokeRect(px - w * 0.09, py + h * 0.15 + armSwing, w * 0.19, h * 0.36);
    }

    const headY = torsoTop - h * 0.17;
    ctx.fillStyle = flash ? '#000000' : '#ffffff';
    ctx.fillRect(-w * 0.17, headY, w * 0.34, h * 0.17);
    ctx.strokeRect(-w * 0.17, headY, w * 0.34, h * 0.17);
    ctx.fillStyle = flash ? '#ffffff' : '#000000';
    ctx.fillRect(-w * 0.11, headY + h * 0.06, w * 0.22, h * 0.045);

    const coreY = torsoTop + torsoH * 0.45;
    if (boss.weakPointExposed || boss.staggerTimer > 0) {
      const pulse = 1 + Math.sin(time * 18) * 0.18;
      const cr = w * 0.14 * pulse;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.moveTo(0, coreY - cr * 1.25);
      ctx.lineTo(cr, coreY);
      ctx.lineTo(0, coreY + cr * 1.25);
      ctx.lineTo(-cr, coreY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, coreY - cr * 0.65);
      ctx.lineTo(cr * 0.52, coreY);
      ctx.lineTo(0, coreY + cr * 0.65);
      ctx.lineTo(-cr * 0.52, coreY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.6;
      const tOut = cr * 1.85;
      const tIn = cr * 1.3;
      ctx.beginPath();
      ctx.moveTo(-tOut, coreY);
      ctx.lineTo(-tIn, coreY);
      ctx.moveTo(tIn, coreY);
      ctx.lineTo(tOut, coreY);
      ctx.moveTo(0, coreY - tOut * 1.1);
      ctx.lineTo(0, coreY - tIn * 1.1);
      ctx.moveTo(0, coreY + tIn * 1.1);
      ctx.lineTo(0, coreY + tOut * 1.1);
      ctx.stroke();
    } else if (boss.armorActive) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(1.8, lw * 0.8);
      for (const side of [-1, 1]) {
        const ax = side * w * 0.68;
        const ay = coreY + Math.sin(time * 3 + side) * 4;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(ax, ay - h * 0.19);
        ctx.lineTo(ax + side * w * 0.12, ay);
        ctx.lineTo(ax, ay + h * 0.19);
        ctx.lineTo(ax - side * w * 0.08, ay);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
    return;
  }

  // --- BOSS 2: THE INK WRAITH ---
  if (boss.bossId === 'ink_wraith') {
    if (boss.vanished) {
      const p = project(cam, { x: fighter.pos.x, y: 0.25, z: fighter.pos.z });
      if (p) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 5]);
        drawGroundRing3D(ctx, cam, fighter.pos.x, fighter.pos.z, 1.05 + Math.sin(time * 12) * 0.15, 0.16, 20);
        ctx.setLineDash([]);
        ctx.restore();
      }
      return;
    }

    const hoverY = 0.42 + Math.sin(time * 3.8) * 0.18;
    const base = project(cam, { x: fighter.pos.x, y: hoverY, z: fighter.pos.z });
    const top = project(cam, { x: fighter.pos.x, y: hoverY + 2.85, z: fighter.pos.z });
    if (!base || !top) return;

    const h = Math.max(26, base.y - top.y);
    const w = h * 0.56;

    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = Math.max(1.2, h * 0.02);
    for (let i = -2; i <= 2; i++) {
      const wx = i * w * 0.18;
      const sway = Math.sin(time * 5.2 + i * 1.3) * w * 0.16;
      ctx.beginPath();
      ctx.moveTo(wx, -h * 0.18);
      ctx.quadraticCurveTo(wx + sway, h * 0.04, wx - sway * 0.8, h * 0.2);
      ctx.stroke();
    }

    // Main jagged shadow silhouette (solid & sharp vs dashed translucent decoys!)
    ctx.fillStyle = flash ? '#ffffff' : '#000000';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(2, h * 0.032);
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(w * 0.52, -h * 0.72);
    ctx.lineTo(w * 0.7, -h * 0.26);
    ctx.lineTo(w * 0.36, -h * 0.02);
    ctx.lineTo(w * 0.12, -h * 0.18);
    ctx.lineTo(-w * 0.14, 0);
    ctx.lineTo(-w * 0.42, -h * 0.04);
    ctx.lineTo(-w * 0.72, -h * 0.3);
    ctx.lineTo(-w * 0.5, -h * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? '#000000' : '#ffffff';
    ctx.fillRect(-w * 0.22, -h * 0.82, w * 0.14, h * 0.04);
    ctx.fillRect(w * 0.08, -h * 0.82, w * 0.14, h * 0.04);

    // SIGNATURE TELL: Solid crisp white inner core diamond (MISSING on all decoys!)
    const cr = w * 0.19;
    ctx.fillStyle = flash ? '#000000' : '#ffffff';
    ctx.strokeStyle = flash ? '#000000' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.52 - cr * 1.25);
    ctx.lineTo(cr, -h * 0.52);
    ctx.lineTo(0, -h * 0.52 + cr * 1.25);
    ctx.lineTo(-cr, -h * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.arc(0, -h * 0.52, cr * 0.34, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      const hx = side * w * 0.88;
      const hy = -h * 0.44 + Math.sin(time * 6 + side) * h * 0.05;
      ctx.fillStyle = flash ? '#ffffff' : '#000000';
      ctx.beginPath();
      ctx.arc(hx, hy, w * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // --- BOSS 3: THE IRON DEVOURER ---
  const base = project(cam, { x: fighter.pos.x, y: fighter.pos.y, z: fighter.pos.z });
  const top = project(cam, { x: fighter.pos.x, y: fighter.pos.y + 3.2, z: fighter.pos.z });
  if (!base || !top) return;

  const h = Math.max(32, base.y - top.y);
  const w = h * 0.86;
  const chug = Math.abs(Math.sin(boss.animPhase * 6)) * h * 0.025;
  const staggerTilt = boss.staggerTimer > 0 ? Math.sin(time * 24) * 0.07 : 0;

  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.rotate(staggerTilt);
  ctx.lineWidth = Math.max(1.9, h * 0.028);
  ctx.strokeStyle = '#000000';
  ctx.lineJoin = 'round';

  drawGearOutline(ctx, -w * 0.36, -h * 0.78 - chug, w * 0.21, w * 0.15, 8, boss.gearAngle, '#ffffff');
  drawGearOutline(ctx, w * 0.38, -h * 0.72 - chug, w * 0.17, w * 0.12, 7, -boss.gearAngle * 1.25, '#e8e8e8');

  for (const side of [-1, 1]) {
    const lx = side * w * 0.28;
    const lift = Math.max(0, Math.sin(boss.animPhase * 6 + (side === 1 ? Math.PI : 0)) * h * 0.04);
    ctx.fillStyle = flash ? '#000000' : '#ffffff';
    ctx.fillRect(lx - w * 0.1, -h * 0.32 - lift, w * 0.2, h * 0.32 + lift);
    ctx.strokeRect(lx - w * 0.1, -h * 0.32 - lift, w * 0.2, h * 0.32 + lift);
    ctx.beginPath();
    ctx.arc(lx, -h * 0.32 - lift, w * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = '#000000';
    ctx.fill();
  }

  const hullY = -h * 0.8 - chug;
  const hullH = h * 0.52;
  ctx.fillStyle = flash ? '#000000' : '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-w * 0.48, hullY + hullH * 0.2);
  ctx.lineTo(-w * 0.34, hullY);
  ctx.lineTo(w * 0.34, hullY);
  ctx.lineTo(w * 0.48, hullY + hullH * 0.2);
  ctx.lineTo(w * 0.44, hullY + hullH);
  ctx.lineTo(-w * 0.44, hullY + hullH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const overload = boss.action === 'windup_overload' || boss.action === 'firing_overload';
  const slitH = overload ? hullH * 0.36 : hullH * 0.2;
  const slitY = hullY + hullH * 0.36;
  ctx.fillStyle = flash ? '#ffffff' : '#000000';
  ctx.fillRect(-w * 0.32, slitY, w * 0.64, slitH);
  ctx.fillStyle = flash ? '#000000' : '#ffffff';
  const bars = 5;
  for (let i = 0; i < bars; i++) {
    const bx = -w * 0.27 + (i / (bars - 1)) * w * 0.54;
    ctx.fillRect(bx - w * 0.028, slitY + 2, w * 0.056, Math.max(3, slitH - 4));
  }

  ctx.fillStyle = flash ? '#000000' : '#d8d8d8';
  ctx.fillRect(-w * 0.24, hullY - h * 0.16, w * 0.12, h * 0.16);
  ctx.strokeRect(-w * 0.24, hullY - h * 0.16, w * 0.12, h * 0.16);
  ctx.fillRect(w * 0.12, hullY - h * 0.16, w * 0.12, h * 0.16);
  ctx.strokeRect(w * 0.12, hullY - h * 0.16, w * 0.12, h * 0.16);

  ctx.fillStyle = flash ? '#ffffff' : '#000000';
  for (const rx of [-w * 0.38, w * 0.38]) {
    for (const ry of [hullY + hullH * 0.16, hullY + hullH * 0.84]) {
      ctx.beginPath();
      ctx.arc(rx, ry, Math.max(1.6, w * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (boss.staggerTimer > 0) {
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = time * 10 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * w * 0.58 * facingSign;
      const sy = hullY + hullH * 0.25 + Math.sin(a * 1.3) * h * 0.16;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy - 4);
      ctx.lineTo(sx + 5, sy + 4);
      ctx.stroke();
    }
  }

  ctx.restore();
}
