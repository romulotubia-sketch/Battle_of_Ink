import { AdaptiveAI } from './aiController';
import { InkAudio } from './audio';
import {
  ARENA_HALF_WIDTH,
  ARENA_Z_MAX,
  ARENA_Z_MIN,
  BASE_INK_REGEN_DELAY,
  BASE_PROJECTILE_SPEED,
  CHARACTERS,
  DAMAGE_PER_POWER,
  FIGHTER_RADIUS,
  GRAVITY,
  INK_REGEN_RATE,
  MAX_HP,
  MAX_INK,
  MAX_ULT_CHARGE,
} from './characters';
import { ArenaId, cloneArenaObstacles, getArenaDef } from './arenas';
import {
  BossDifficulty,
  BossHazardEntity,
  BossId,
  BossRuntimeState,
  createBossRuntimeState,
  getBossDef,
} from './bosses';
import {
  ARENA_OBSTACLES,
  getGroundHeightAt,
  resetObstacles,
  resolveFighterObstacleCollisions,
  segmentHitObstacle,
  setActiveArenaObstacles,
} from './obstacles';
import { recognizeCharacterSkill } from './patternRecognizer';
import {
  CharacterLoadout,
  MatchProgressMetrics,
  getDefaultLoadout,
  getEquippedSkillDefs,
  getSkillVariationDef,
  getUltimateVariationDef,
} from './progression';
import {
  AlchemyZoneEntity,
  ArenaBarrier,
  BlinkTrailEntity,
  ChaosMarkerEntity,
  CharacterId,
  ConstructEntity,
  ControlZoneEntity,
  DecoyEntity,
  DecoyMarkerEntity,
  Difficulty,
  DrawLaunchPayload,
  EchoReplayEntity,
  ElementalStormEntity,
  FalseGroundEntity,
  FalseIndicatorEntity,
  FighterState,
  FighterTeam,
  FlashBurstEntity,
  FloatingText,
  FrostFieldEntity,
  GamePhase,
  GravityWellEntity,
  HudSnapshot,
  InAirDrawingPreview,
  InkParticle,
  InkSplat,
  LightningArcFX,
  MatchStats,
  MechanismEntity,
  MirageCurtainEntity,
  NormalizedStroke,
  OrbitStarEntity,
  PlayerInputState,
  Projectile,
  RewindTelegraphEntity,
  ScheduledStrike,
  ScheduledWave,
  SolarBreakEntity,
  StarfallMarkEntity,
  SwapMarkEntity,
  SkillDef,
  SkillSlotId,
  SoundWaveEntity,
  SpecialPatternId,
  SpiritEntity,
  StarfallBeamEntity,
  StasisSealEntity,
  TripwireEntity,
  Vec2,
  Vec3,
  WaveEntity,
  WindZoneEntity,
} from './types';

export function buildPreviewWorldPoints(
  rawPoints: Vec2[],
  canvasWidth: number,
  canvasHeight: number
): Vec2[] {
  const cx = canvasWidth * 0.5;
  const cy = canvasHeight * 0.5;
  const span = Math.max(120, Math.min(canvasWidth, canvasHeight));
  // Fixed uniform world-space size so strokes keep exact shape & proportions at all camera distances
  const worldSpan = 2.48;
  const scale = worldSpan / span;

  // Preserve exact canvas stroke points without simplifying typical drawings
  let pts = rawPoints;
  if (rawPoints.length > 600) {
    const step = (rawPoints.length - 1) / 599;
    pts = [];
    for (let i = 0; i < 599; i++) pts.push(rawPoints[Math.floor(i * step)]);
    pts.push(rawPoints[rawPoints.length - 1]);
  }
  return pts.map((p) => ({
    x: (p.x - cx) * scale,
    y: -(p.y - cy) * scale,
  }));
}

function createFighter(
  team: FighterTeam,
  characterId: CharacterId,
  loadout?: CharacterLoadout
): FighterState {
  const def = CHARACTERS[characterId];
  const eq = loadout || getDefaultLoadout(characterId);
  const dashCd =
    characterId === 'assassin'
      ? eq.passive === 'quick_reflexes'
        ? 2.1
        : 2.6
      : def.dashCooldown;

  return {
    team,
    characterId,
    pos: {
      x: team === 'player' ? -1.5 : 1.5,
      y: 0,
      z: team === 'player' ? 10.5 : 37.5,
    },
    vel: { x: 0, y: 0, z: 0 },
    facingX: 0,
    hp: MAX_HP,
    maxHp: MAX_HP,
    ink: MAX_INK,
    maxInk: MAX_INK,
    inkRegenTimer: 0,
    dashCooldown: 0,
    dashCooldownMax: dashCd,
    dashTimer: 0,
    dashDir: { x: 1, y: 0 },
    jumpCooldown: 0,
    jumpCooldownMax: 0,
    isGrounded: true,
    hitFlashTimer: 0,
    castAnimTimer: 0,
    movePhase: 0,
    afterimages: [],
    specialCalloutTimer: 0,
    specialCalloutText: '',
    secondaryPhase: 0,
    scaleX: 1,
    scaleY: 1,
    skillCooldowns: { skill1: 0, skill2: 0, skill3: 0 },
    ultimateCharge: 0,
    ultimateCooldown: 0,
    anchorTimer: 0,
    anchorReduction: 0.45,
    anchorSlowMult: 0.45,
    anchorAllowDash: false,
    slowTimer: 0,
    attackLockTimer: 0,
    citadelTimer: 0,
    citadelMobile: false,
    shadowDashActive: false,
    passiveVariation: eq.passive,
    skillVariations: {
      skill1: eq.skills.skill1,
      skill2: eq.skills.skill2,
      skill3: eq.skills.skill3,
    },
    ultimateVariation: eq.ultimate,
    cosmetic: eq.cosmetic,
    drawHandRaise: 0,
    drawHandTip: { x: 0, y: 0 },
    drawReleaseTimer: 0,
    drawCancelTimer: 0,
    hitReactTimer: 0,
    hitReactMax: 0.24,
    hitReactDir: { x: 0, y: team === 'player' ? -1 : 1 },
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
    chargeLineDir: { x: 0, y: team === 'player' ? -1 : 1 },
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
}

function emptyStats(): MatchStats {
  return {
    duration: 0,
    playerSpellsCast: 0,
    opponentSpellsCast: 0,
    playerSpecialsUsed: 0,
    clashesWon: 0,
    clashesLost: 0,
    clashesTied: 0,
    damageDealt: 0,
    damageTaken: 0,
  };
}

function emptyProgressMetrics(): MatchProgressMetrics {
  return {
    duration: 0,
    won: false,
    damageDealt: 0,
    damageTaken: 0,
    clashesWon: 0,
    abilitiesUsed: 0,
    blocks: 0,
    evades: 0,
    elementalHits: 0,
    decoysUsed: 0,
    anchorHits: 0,
    gravityBends: 0,
    chainHits: 0,
    ultimatesUsed: 0,
    constructHits: 0,
    trapHits: 0,
    spiritBlocks: 0,
    spiritLinks: 0,
    windDisrupts: 0,
    soundDisrupts: 0,
    markHits: 0,
    stasisCatches: 0,
    alchemyReactions: 0,
    waveHits: 0,
    counterBlocks: 0,
    bouncesHit: 0,
    highInkHits: 0,
    aerialHits: 0,
    longRangeHits: 0,
  };
}

function minDistSqMovingSegments(
  a0: Vec3,
  a1: Vec3,
  b0: Vec3,
  b1: Vec3
): { distSq: number; t: number } {
  const px = a0.x - b0.x;
  const py = a0.y - b0.y;
  const pz = a0.z - b0.z;
  const vx = a1.x - a0.x - (b1.x - b0.x);
  const vy = a1.y - a0.y - (b1.y - b0.y);
  const vz = a1.z - a0.z - (b1.z - b0.z);

  const vSq = vx * vx + vy * vy + vz * vz;
  let t = 0;
  if (vSq > 1e-8) {
    t = Math.max(0, Math.min(1, -(px * vx + py * vy + pz * vz) / vSq));
  }
  const dx = px + vx * t;
  const dy = py + vy * t;
  const dz = pz + vz * t;
  return { distSq: dx * dx + dy * dy + dz * dz, t };
}

export function normalizeStrokeForWorld(
  rawPoints: Vec2[],
  canvasWidth: number,
  canvasHeight: number,
  inkCost: number,
  specialType: SpecialPatternId | null
): NormalizedStroke {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of rawPoints) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const w = Math.max(4, maxX - minX);
  const h = Math.max(4, maxY - minY);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const canvasSpan = Math.max(120, Math.min(canvasWidth, canvasHeight));

  const spanRatio = Math.max(w, h) / canvasSpan;
  let targetWorldSpan = Math.max(1.1, Math.min(3.8, 1.05 + spanRatio * 2.25 + inkCost * 0.015));
  if (specialType === 'diamond') targetWorldSpan *= 1.35;
  else if (specialType === 'box') targetWorldSpan *= 1.2;
  else if (specialType === 'circle') targetWorldSpan *= 1.12;

  const scale = targetWorldSpan / Math.max(w, h);

  let pts = rawPoints;
  if (rawPoints.length > 90) {
    const step = rawPoints.length / 90;
    pts = [];
    for (let i = 0; i < 90; i++) pts.push(rawPoints[Math.floor(i * step)]);
    pts.push(rawPoints[rawPoints.length - 1]);
  }

  const worldPoints: Vec2[] = pts.map((p) => ({
    x: (p.x - cx) * scale,
    y: -(p.y - cy) * scale,
  }));

  const halfWidth = Math.max(0.36, w * scale * 0.5);
  const halfHeight = Math.max(0.36, h * scale * 0.5);
  const baseRadius = Math.max(0.7, Math.min(2.8, Math.max(halfWidth, halfHeight) * 0.9 + 0.2));

  return {
    points: worldPoints,
    halfWidth,
    halfHeight,
    hitRadius: baseRadius,
    canonicalLength: inkCost,
  };
}

function buildGlyphPoints(kind: 'blade' | 'cataclysm'): Vec2[] {
  const pts: Vec2[] = [];
  if (kind === 'blade') {
    pts.push({ x: -1.1, y: -0.6 }, { x: 0, y: 0.9 }, { x: 1.1, y: -0.6 });
  } else {
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push({ x: Math.cos(a) * 1.9, y: Math.sin(a) * 1.9 });
    }
  }
  return pts;
}

export class GameEngine {
  public phase: GamePhase = 'TITLE';
  public player: FighterState;
  public opponent: FighterState;
  public projectiles: Projectile[] = [];
  public barriers: ArenaBarrier[] = [];
  public decoys: DecoyEntity[] = [];
  public gravityWells: GravityWellEntity[] = [];
  public frostFields: FrostFieldEntity[] = [];
  public storms: ElementalStormEntity[] = [];
  public lightningArcs: LightningArcFX[] = [];
  public tripwires: TripwireEntity[] = [];
  public mirageCurtains: MirageCurtainEntity[] = [];
  public stasisSeals: StasisSealEntity[] = [];
  public constructs: ConstructEntity[] = [];
  public starfallBeams: StarfallBeamEntity[] = [];
  public echoReplays: EchoReplayEntity[] = [];
  public rewindTelegraphs: RewindTelegraphEntity[] = [];
  public windZones: WindZoneEntity[] = [];
  public soundWaves: SoundWaveEntity[] = [];
  private scheduledWaves: ScheduledWave[] = [];
  public controlZones: ControlZoneEntity[] = [];
  public decoyMarkers: DecoyMarkerEntity[] = [];
  public spirits: SpiritEntity[] = [];
  public waves: WaveEntity[] = [];
  public mechanisms: MechanismEntity[] = [];
  public alchemyZones: AlchemyZoneEntity[] = [];
  public falseGrounds: FalseGroundEntity[] = [];
  public falseIndicators: FalseIndicatorEntity[] = [];
  public flashBursts: FlashBurstEntity[] = [];
  public solarBreaks: SolarBreakEntity[] = [];
  public orbitStars: OrbitStarEntity[] = [];
  public starfallMarks: StarfallMarkEntity[] = [];
  public blinkTrails: BlinkTrailEntity[] = [];
  public swapMarks: SwapMarkEntity[] = [];
  public chaosMarkers: ChaosMarkerEntity[] = [];
  private scheduledStrikes: ScheduledStrike[] = [];

  public particles: InkParticle[] = [];
  public splats: InkSplat[] = [];
  public floatingTexts: FloatingText[] = [];
  public playerDrawingPreview: InAirDrawingPreview | null = null;
  public opponentDrawingPreview: InAirDrawingPreview | null = null;
  public fadingDrawingPreviews: InAirDrawingPreview[] = [];
  public stats: MatchStats = emptyStats();
  public progressMetrics: MatchProgressMetrics = emptyProgressMetrics();
  public currentArenaId: ArenaId = 'courtyard';
  public arenaHazardTimer = 0;
  public activeArenaHazard: {
    telegraphLeft: number;
    telegraphMax: number;
    burstTimer: number;
    detonated: boolean;
    spots: Array<{ x: number; z: number }>;
    radius: number;
    damage: number;
  } | null = null;
  public activeBoss: BossRuntimeState | null = null;
  public matchTime = 0;
  public lastEvent = '';

  public camPos: Vec3 = { x: -1.5, y: 6.2, z: 0.8 };
  public camTarget: Vec3 = { x: 0.5, y: 1.5, z: 32 };
  public shakeIntensity = 0;
  public hitstopTimer = 0;
  public playerDamageFlashTimer = 0;
  public defeatAnimTimer = 0;
  public showResultOverlay = true;
  public countdownLabel: '' | '3' | '2' | '1' | 'FIGHT!' = '';
  public countdownSeq = 0;
  private defeatDustSpawned = false;
  private countdownStepIndex = -1;
  private countdownTimer = 0;
  private fightBannerTimer = 0;
  private pausedFromPhase: 'COUNTDOWN' | 'PLAYING' = 'PLAYING';

  private camYaw = 0;
  private demoTimer = 0.8;
  private nextEntityId = 1;
  private ai = new AdaptiveAI();
  public audio = new InkAudio();
  private bentProjectileIds = new Set<number>();
  private evadedProjectileIds = new Set<number>();
  private oppEvadedProjectileIds = new Set<number>();

  private playerInput: PlayerInputState = {
    moveX: 0,
    moveZ: 0,
    dashJustPressed: false,
    jumpJustPressed: false,
  };
  private bufferedDash = 0;
  private jumpPressPending = false;

  private hudEmitAccum = 0;
  private onHudUpdate: ((snapshot: HudSnapshot) => void) | null = null;
  private onMatchComplete: ((metrics: MatchProgressMetrics, playerChar: CharacterId) => void) | null = null;
  private difficulty: Difficulty = 'normal';
  private playerCharacter: CharacterId = 'guardian';
  private opponentCharacter: CharacterId = 'elementalist';
  private playerLoadout: CharacterLoadout = getDefaultLoadout('guardian');
  private opponentLoadout: CharacterLoadout = getDefaultLoadout('elementalist');

  constructor(onHudUpdate?: (snapshot: HudSnapshot) => void) {
    this.onHudUpdate = onHudUpdate || null;
    this.player = createFighter('player', this.playerCharacter, this.playerLoadout);
    this.opponent = createFighter('opponent', this.opponentCharacter, this.opponentLoadout);
  }

  public setHudListener(cb: (snapshot: HudSnapshot) => void): void {
    this.onHudUpdate = cb;
    this.emitHud();
  }

  public setMatchCompleteListener(
    cb: (metrics: MatchProgressMetrics, playerChar: CharacterId) => void
  ): void {
    this.onMatchComplete = cb;
  }

  public setConfig(
    playerChar: CharacterId,
    opponentChar: CharacterId,
    diff: Difficulty,
    playerLoadout?: CharacterLoadout
  ): void {
    this.playerCharacter = playerChar;
    this.opponentCharacter = opponentChar;
    this.difficulty = diff;
    if (playerLoadout) this.playerLoadout = playerLoadout;
    this.ai.setDifficulty(diff);
    if (this.phase === 'TITLE') {
      this.player = createFighter('player', playerChar, this.playerLoadout);
      this.opponent = createFighter('opponent', opponentChar, getDefaultLoadout(opponentChar));
      this.emitHud();
    }
  }

  public setArena(arenaId: ArenaId): void {
    this.currentArenaId = arenaId;
    setActiveArenaObstacles(cloneArenaObstacles(arenaId));
    this.arenaHazardTimer = 0;
    this.activeArenaHazard = null;
  }

  public startMatch(
    playerChar?: CharacterId,
    opponentChar?: CharacterId,
    diff?: Difficulty,
    playerLoadout?: CharacterLoadout,
    opponentLoadout?: CharacterLoadout,
    arenaId?: ArenaId
  ): void {
    // Prevent duplicate countdown/match starts from rapid clicks or repeated inputs
    if (this.phase === 'COUNTDOWN') return;

    if (arenaId) {
      this.setArena(arenaId);
    } else {
      setActiveArenaObstacles(cloneArenaObstacles(this.currentArenaId));
    }

    if (playerChar) this.playerCharacter = playerChar;
    if (opponentChar) this.opponentCharacter = opponentChar;
    if (diff) this.difficulty = diff;
    this.playerLoadout = playerLoadout || getDefaultLoadout(this.playerCharacter);
    this.opponentLoadout = opponentLoadout || getDefaultLoadout(this.opponentCharacter);

    this.ai.setDifficulty(this.difficulty);
    this.ai.reset();

    this.player = createFighter('player', this.playerCharacter, this.playerLoadout);
    this.opponent = createFighter('opponent', this.opponentCharacter, this.opponentLoadout);
    resetObstacles();
    this.activeBoss = null;
    this.arenaHazardTimer = 0;
    this.activeArenaHazard = null;
    this.projectiles = [];
    this.barriers = [];
    this.decoys = [];
    this.gravityWells = [];
    this.frostFields = [];
    this.storms = [];
    this.lightningArcs = [];
    this.tripwires = [];
    this.mirageCurtains = [];
    this.stasisSeals = [];
    this.constructs = [];
    this.starfallBeams = [];
    this.echoReplays = [];
    this.rewindTelegraphs = [];
    this.windZones = [];
    this.soundWaves = [];
    this.scheduledWaves = [];
    this.controlZones = [];
    this.decoyMarkers = [];
    this.spirits = [];
    this.waves = [];
    this.mechanisms = [];
    this.alchemyZones = [];
    this.falseGrounds = [];
    this.falseIndicators = [];
    this.flashBursts = [];
    this.solarBreaks = [];
    this.orbitStars = [];
    this.starfallMarks = [];
    this.blinkTrails = [];
    this.swapMarks = [];
    this.chaosMarkers = [];
    this.scheduledStrikes = [];
    this.bentProjectileIds.clear();
    this.evadedProjectileIds.clear();
    this.oppEvadedProjectileIds.clear();
    this.particles = [];
    this.splats = [];
    this.floatingTexts = [];
    this.playerDrawingPreview = null;
    this.opponentDrawingPreview = null;
    this.fadingDrawingPreviews = [];
    this.stats = emptyStats();
    this.progressMetrics = emptyProgressMetrics();
    this.matchTime = 0;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.playerDamageFlashTimer = 0;
    this.defeatAnimTimer = 0;
    this.showResultOverlay = true;
    this.defeatDustSpawned = false;
    this.lastEvent = '';
    this.bufferedDash = 0;
    this.jumpPressPending = false;
    this.playerInput.moveX = 0;
    this.playerInput.moveZ = 0;

    const toOx = this.opponent.pos.x - this.player.pos.x;
    const toOz = this.opponent.pos.z - this.player.pos.z;
    this.camYaw = Math.atan2(toOx, toOz);
    this.camPos = {
      x: this.player.pos.x - Math.sin(this.camYaw) * 9.8,
      y: 6.1,
      z: this.player.pos.z - Math.cos(this.camYaw) * 9.8,
    };
    this.camTarget = {
      x: this.player.pos.x + toOx * 0.6,
      y: 1.5,
      z: this.player.pos.z + toOz * 0.6,
    };

    this.phase = 'COUNTDOWN';
    this.pausedFromPhase = 'COUNTDOWN';
    this.countdownStepIndex = 0;
    this.countdownTimer = 0.85;
    this.fightBannerTimer = 0;
    this.countdownLabel = '3';
    this.countdownSeq += 1;
    this.audio.unlock();
    this.audio.playCountdown(false);
    this.emitHud();
  }

  public startBossMatch(
    playerChar: CharacterId,
    bossId: BossId,
    bossDifficulty: BossDifficulty,
    playerLoadout?: CharacterLoadout
  ): void {
    if (this.phase === 'COUNTDOWN') return;
    const def = getBossDef(bossId);
    // Delegate arena, countdown, entity cleanup, and player spawn to startMatch
    this.startMatch(
      playerChar,
      bossId === 'hollow_titan' ? 'guardian' : bossId === 'ink_wraith' ? 'illusionist' : 'artificer',
      bossDifficulty === 'nightmare' ? 'hard' : bossDifficulty === 'hard' ? 'normal' : 'easy',
      playerLoadout,
      undefined,
      def.arenaId
    );
    const tune = def.tuning[bossDifficulty];
    this.opponent.pos = { x: 0, y: 0, z: 36.5 };
    this.opponent.maxHp = tune.hp;
    this.opponent.hp = tune.hp;
    this.opponent.vel = { x: 0, y: 0, z: 0 };
    this.activeBoss = createBossRuntimeState(
      bossId,
      bossDifficulty,
      () => this.nextEntityId++,
      this.opponent.pos
    );
    // Re-orient camera toward the boss spawn
    const toOx = this.opponent.pos.x - this.player.pos.x;
    const toOz = this.opponent.pos.z - this.player.pos.z;
    this.camYaw = Math.atan2(toOx, toOz);
    this.camPos = {
      x: this.player.pos.x - Math.sin(this.camYaw) * 10.6,
      y: 6.4,
      z: this.player.pos.z - Math.cos(this.camYaw) * 10.6,
    };
    this.camTarget = {
      x: this.player.pos.x + toOx * 0.65,
      y: 1.85,
      z: this.player.pos.z + toOz * 0.65,
    };
    this.audio.playBossWarning();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING' || this.phase === 'COUNTDOWN') {
      this.pausedFromPhase = this.phase;
      this.phase = 'PAUSED';
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = this.pausedFromPhase;
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.phase = 'TITLE';
    this.projectiles = [];
    this.barriers = [];
    this.decoys = [];
    this.gravityWells = [];
    this.frostFields = [];
    this.storms = [];
    this.lightningArcs = [];
    this.tripwires = [];
    this.mirageCurtains = [];
    this.stasisSeals = [];
    this.constructs = [];
    this.starfallBeams = [];
    this.echoReplays = [];
    this.rewindTelegraphs = [];
    this.windZones = [];
    this.soundWaves = [];
    this.scheduledWaves = [];
    this.controlZones = [];
    this.decoyMarkers = [];
    this.spirits = [];
    this.waves = [];
    this.mechanisms = [];
    this.alchemyZones = [];
    this.falseGrounds = [];
    this.falseIndicators = [];
    this.flashBursts = [];
    this.solarBreaks = [];
    this.orbitStars = [];
    this.starfallMarks = [];
    this.blinkTrails = [];
    this.swapMarks = [];
    this.chaosMarkers = [];
    this.scheduledStrikes = [];
    this.particles = [];
    this.splats = [];
    this.floatingTexts = [];
    this.playerDrawingPreview = null;
    this.opponentDrawingPreview = null;
    this.fadingDrawingPreviews = [];
    this.player = createFighter('player', this.playerCharacter, this.playerLoadout);
    this.opponent = createFighter('opponent', this.opponentCharacter, this.opponentLoadout);
    resetObstacles();
    this.activeBoss = null;
    this.arenaHazardTimer = 0;
    this.activeArenaHazard = null;
    this.playerDamageFlashTimer = 0;
    this.defeatAnimTimer = 0;
    this.showResultOverlay = true;
    this.defeatDustSpawned = false;
    this.countdownLabel = '';
    this.countdownStepIndex = -1;
    this.countdownTimer = 0;
    this.fightBannerTimer = 0;
    this.pausedFromPhase = 'PLAYING';
    this.emitHud();
  }

  public toggleMute(): boolean {
    this.audio.muted = !this.audio.muted;
    this.emitHud();
    return this.audio.muted;
  }

  public setPlayerMove(moveX: number, moveZ: number): void {
    this.playerInput.moveX = moveX;
    this.playerInput.moveZ = moveZ;
  }

  public triggerPlayerDash(): void {
    if (this.phase !== 'PLAYING') return;
    this.audio.unlock();
    this.bufferedDash = 0.14;
  }

  public triggerPlayerJump(): void {
    this.audio.unlock();
    // Fresh press only: accepted only when grounded so held/airborne presses never queue phantom jumps
    if (this.player.isGrounded && this.phase === 'PLAYING') {
      this.jumpPressPending = true;
    }
  }

  public triggerPlayerUltimate(): boolean {
    if (this.phase !== 'PLAYING') return false;
    this.audio.unlock();
    return this.executeUltimate('player');
  }

  public getPlayerInk(): number {
    return this.player.ink;
  }

  public getPlayerInkCostMultiplier(): number {
    return CHARACTERS[this.player.characterId].inkCostMultiplier;
  }

  public getFighterSkillInkCost(f: FighterState, baseInk: number): number {
    let mult = 1.0;
    if (f.characterId === 'arcanist' && f.passiveVariation === 'efficient_casting') mult = 0.85;
    else if (f.characterId === 'tactician' && f.passiveVariation === 'supply_discipline') mult = 0.86;
    else if (f.characterId === 'dreamweaver' && f.passiveVariation === 'rem_focus') mult = 0.88;
    return Math.max(8, Math.round(baseInk * mult));
  }

  public getFighterUltInkCost(f: FighterState): number {
    const ult = getUltimateVariationDef(f.characterId, f.ultimateVariation);
    let mult = 1.0;
    if (f.characterId === 'arcanist' && f.passiveVariation === 'efficient_casting') mult = 0.85;
    else if (f.characterId === 'tactician' && f.passiveVariation === 'supply_discipline') mult = 0.86;
    else if (f.characterId === 'dreamweaver' && f.passiveVariation === 'rem_focus') mult = 0.88;
    return Math.max(12, Math.round(ult.inkCost * mult));
  }

  public getFighterInkRegenDelay(f: FighterState): number {
    if (f.characterId === 'assassin' && f.passiveVariation === 'momentum_flow') return 0.78;
    if (f.characterId === 'chronomancer' && f.passiveVariation === 'second_hand') return 0.64;
    if (f.characterId === 'dreamweaver' && f.passiveVariation === 'rem_focus') return 0.7;
    return CHARACTERS[f.characterId].inkRegenDelay || BASE_INK_REGEN_DELAY;
  }

  public getFighterEffectBonus(f: FighterState): number {
    if (f.characterId === 'elementalist' && f.passiveVariation === 'elemental_mastery') return 1.15;
    if (f.characterId === 'alchemist' && f.passiveVariation === 'volatile_catalyst') return 1.18;
    return 1.0;
  }

  public getFighterCooldownMult(f: FighterState): number {
    if (f.characterId === 'elementalist' && f.passiveVariation === 'quick_channel') return 0.88;
    if (f.characterId === 'resonator' && f.passiveVariation === 'overtone') return 0.86;
    if (f.characterId === 'artificer' && f.passiveVariation === 'overclocked_gears') return 0.85;
    if (f.characterId === 'astralist' && f.passiveVariation === 'celestial_drift') return 0.9;
    return 1.0;
  }

  public getFighterSpeedMult(f: FighterState): number {
    let base = CHARACTERS[f.characterId].projectileSpeedMultiplier;
    if (f.characterId === 'arcanist' && f.passiveVariation === 'spell_weaver') base *= 1.12;
    if (f.characterId === 'sharpshooter' && f.passiveVariation === 'eagle_draw') base *= 1.14;
    if (f.characterId === 'dreamweaver' && f.passiveVariation === 'lucid_drift' && !f.isGrounded) base *= 1.15;
    if (f.characterId === 'trickster' && f.passiveVariation === 'loaded_dice') base *= 1.08;
    return base;
  }

  public updatePlayerDrawingPreview(
    rawPoints: Vec2[],
    canvasWidth: number,
    canvasHeight: number
  ): void {
    if (this.phase !== 'PLAYING' || this.player.attackLockTimer > 0 || rawPoints.length === 0) {
      this.playerDrawingPreview = null;
      return;
    }
    this.setDrawingPreview('player', rawPoints, canvasWidth, canvasHeight, 1);
  }

  public clearPlayerDrawingPreview(): void {
    this.clearDrawingPreview('player', true);
  }

  public setDrawingPreview(
    team: FighterTeam,
    rawPoints: Vec2[],
    canvasWidth: number,
    canvasHeight: number,
    progress = 1
  ): void {
    const fighter = team === 'player' ? this.player : this.opponent;
    if (rawPoints.length === 0) {
      this.clearDrawingPreview(team, true);
      return;
    }
    const existing = team === 'player' ? this.playerDrawingPreview : this.opponentDrawingPreview;
    const equippedSkillDefs = getEquippedSkillDefs(fighter.characterId, fighter.skillVariations);
    const isSkillMatch =
      CHARACTERS[fighter.characterId].abilityStatus === 'implemented' &&
      rawPoints.length >= 7 &&
      recognizeCharacterSkill(rawPoints, equippedSkillDefs) !== null;

    const worldPoints = buildPreviewWorldPoints(rawPoints, canvasWidth, canvasHeight);
    const preview: InAirDrawingPreview = {
      owner: team,
      rawPoints,
      canvasWidth,
      canvasHeight,
      worldPoints,
      progress,
      isSkillMatch,
      age: existing ? existing.age : 0,
    };

    // Snap initial hand tip cleanly on the very first point of a brand-new stroke
    if (!existing && worldPoints.length > 0) {
      fighter.drawHandTip = { ...worldPoints[0] };
    }
    fighter.drawCancelTimer = 0;

    if (team === 'player') this.playerDrawingPreview = preview;
    else this.opponentDrawingPreview = preview;
  }

  public clearDrawingPreview(team: FighterTeam, animateCancel = false): void {
    const existing = team === 'player' ? this.playerDrawingPreview : this.opponentDrawingPreview;
    const fighter = team === 'player' ? this.player : this.opponent;
    if (team === 'player') this.playerDrawingPreview = null;
    else this.opponentDrawingPreview = null;

    if (animateCancel && existing && existing.worldPoints.length > 0) {
      this.fadingDrawingPreviews.push({
        ...existing,
        fadeTimer: 0.34,
        maxFade: 0.34,
      });
      fighter.drawCancelTimer = 0.32;
      if (team === 'player') this.audio.playDrawCancel();
    }
  }

  public launchPlayerDrawing(payload: DrawLaunchPayload): void {
    this.clearDrawingPreview('player', false);
    if (this.phase !== 'PLAYING') return;
    this.audio.unlock();
    this.player.drawReleaseTimer = 0.24;
    this.player.drawCancelTimer = 0;
    this.launchDrawing('player', payload);
  }

  private getCameraHorizontalBasis(): { fwdX: number; fwdZ: number; rightX: number; rightZ: number } {
    const fx = this.camTarget.x - this.camPos.x;
    const fz = this.camTarget.z - this.camPos.z;
    const fl = Math.max(1e-4, Math.hypot(fx, fz));
    const fwdX = fx / fl;
    const fwdZ = fz / fl;
    return { fwdX, fwdZ, rightX: fwdZ, rightZ: -fwdX };
  }

  private addUltCharge(f: FighterState, amount: number): void {
    f.ultimateCharge = Math.min(MAX_ULT_CHARGE, f.ultimateCharge + amount);
  }

  private announceSkill(caster: FighterState, text: string): void {
    caster.specialCalloutText = text;
    caster.specialCalloutTimer = 1.45;
    if (caster.team === 'player') this.lastEvent = text;
    this.spawnFloatingText(
      { x: caster.pos.x, y: caster.pos.y + 3.05, z: caster.pos.z },
      text,
      true,
      1.18
    );
  }

  private launchDrawing(
    team: FighterTeam,
    payload: DrawLaunchPayload,
    overrideTargetPos?: Vec3
  ): void {
    const caster = team === 'player' ? this.player : this.opponent;
    const target = team === 'player' ? this.opponent : this.player;
    const def = CHARACTERS[caster.characterId];

    if (caster.attackLockTimer > 0 || payload.rawPoints.length < 2) return;

    const drawnCost = Math.max(4, Math.min(Math.floor(caster.ink), Math.round(payload.inkCost)));
    if (caster.ink < 4) return;

    const isImplemented = def.abilityStatus === 'implemented';
    const equippedSkillDefs = getEquippedSkillDefs(caster.characterId, caster.skillVariations);
    const matchedPattern: SkillDef | null = isImplemented
      ? recognizeCharacterSkill(payload.rawPoints, equippedSkillDefs)
      : null;
    let equippedVar = null as ReturnType<typeof getSkillVariationDef> | null;
    let finalCost = drawnCost;

    if (matchedPattern) {
      const slot = matchedPattern.slot;
      const varDef = getSkillVariationDef(caster.characterId, slot, caster.skillVariations[slot]);
      const cdLeft = caster.skillCooldowns[slot];
      const reqInk = this.getFighterSkillInkCost(caster, varDef.minInk);

      if (cdLeft <= 0 && caster.ink >= reqInk) {
        equippedVar = varDef;
        const skillMult =
          caster.characterId === 'arcanist' && caster.passiveVariation === 'efficient_casting'
            ? 0.85
            : 1.0;
        finalCost = Math.max(
          reqInk,
          Math.min(Math.floor(caster.ink), Math.round(drawnCost * skillMult))
        );
      } else if (cdLeft > 0) {
        this.spawnFloatingText(
          { x: caster.pos.x, y: caster.pos.y + 2.8, z: caster.pos.z },
          `${varDef.shortName.toUpperCase()} CD`,
          false,
          0.92
        );
      } else {
        this.spawnFloatingText(
          { x: caster.pos.x, y: caster.pos.y + 2.8, z: caster.pos.z },
          `NEED ${reqInk} INK`,
          false,
          0.92
        );
      }
    }

    if (finalCost > caster.ink + 0.01) return;

    const preCastInk = caster.ink;
    caster.ink = Math.max(0, caster.ink - finalCost);
    caster.inkRegenTimer = this.getFighterInkRegenDelay(caster);
    caster.castAnimTimer = 0.28;
    caster.scaleX = 1.14;
    caster.scaleY = 0.88;

    if (team === 'player') {
      this.stats.playerSpellsCast++;
      this.ai.observePlayerCast(finalCost);
      if (equippedVar) {
        this.stats.playerSpecialsUsed++;
        this.progressMetrics.abilitiesUsed++;
      }
    } else {
      this.stats.opponentSpellsCast++;
    }

    const aimTarget: Vec3 = overrideTargetPos
      ? { x: overrideTargetPos.x, y: overrideTargetPos.y + 1.2, z: overrideTargetPos.z }
      : { x: target.pos.x, y: target.pos.y + 1.35, z: target.pos.z };
    const rawDx = aimTarget.x - caster.pos.x;
    const rawDz = aimTarget.z - caster.pos.z;
    const rawHoriz = Math.max(1e-4, Math.hypot(rawDx, rawDz));
    const hDirX = rawDx / rawHoriz;
    const hDirZ = rawDz / rawHoriz;

    if (equippedVar) {
      caster.skillCooldowns[equippedVar.slot] =
        equippedVar.cooldown * this.getFighterCooldownMult(caster);
      this.addUltCharge(caster, 8);
      this.announceSkill(caster, `${equippedVar.name.toUpperCase()}!`);

      const id = equippedVar.id;
      if (id === 'aegis_wall' || id === 'reflective_wall') {
        this.spawnWall(caster, hDirX, hDirZ, id === 'reflective_wall');
        this.emitHud();
        return;
      }
      if (id === 'ground_anchor' || id === 'iron_brace') {
        const isBrace = id === 'iron_brace';
        caster.anchorTimer = isBrace ? 2.4 : 3.8;
        caster.anchorReduction = isBrace ? 0.32 : 0.45;
        caster.anchorSlowMult = isBrace ? 0.8 : 0.45;
        caster.anchorAllowDash = isBrace;
        this.spawnBurst(caster.pos, 10, 'line');
        this.particles.push({
          pos: { x: caster.pos.x, y: 0.15, z: caster.pos.z },
          vel: { x: 0, y: 0, z: 0 },
          life: 0,
          maxLife: 0.42,
          size: isBrace ? 0.95 : 1.15,
          kind: 'ring',
          angle: 0,
          length: 0,
        });
        this.audio.playGuardianAnchor();
        this.emitHud();
        return;
      }
      if (id === 'shadow_dash' || id === 'blink_step') {
        this.performShadowDash(caster, hDirX, hDirZ, id === 'blink_step');
        this.emitHud();
        return;
      }
      if (id === 'afterimage' || id === 'mirror_mirage') {
        this.spawnDecoy(caster, hDirX, hDirZ, id === 'mirror_mirage');
        if (team === 'player') this.progressMetrics.decoysUsed += id === 'mirror_mirage' ? 2 : 1;
        this.emitHud();
        return;
      }
      if (id === 'frost_field') {
        this.spawnFrostField(caster, aimTarget);
        this.emitHud();
        return;
      }
      if (id === 'static_pulse') {
        this.triggerStaticPulse(caster);
        this.emitHud();
        return;
      }
      if (id === 'gravity_well' || id === 'repulse_field') {
        this.spawnGravityWell(caster, aimTarget, hDirX, hDirZ, id === 'repulse_field');
        this.emitHud();
        return;
      }
      // ===== TALA (SHARPSHOOTER) =====
      if (id === 'tripwire_shot') {
        this.spawnTripwire(caster, aimTarget, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      // ===== NICO (ILLUSIONIST) =====
      if (id === 'swap_veil') {
        this.performSwapVeil(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'mirage_curtain') {
        this.spawnMirageCurtain(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      // ===== SABEL (CHRONOMANCER) =====
      if (id === 'haste_pulse') {
        this.triggerHastePulse(caster);
        this.emitHud();
        return;
      }
      if (id === 'stasis_seal') {
        this.spawnStasisSeal(caster, aimTarget, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'temporal_echo') {
        this.spawnTemporalEcho(caster, aimTarget);
        this.emitHud();
        return;
      }
      // ===== RAMON (SUMMONER) =====
      if (id === 'ink_hound') {
        this.spawnInkHound(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'turret_glyph') {
        this.spawnTurretGlyph(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'pack_call') {
        this.spawnPackWisps(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      // ===== AMIHAN (WINDCALLER) =====
      if (id === 'gale_push') {
        this.triggerGust(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'cyclone_ring') {
        this.spawnWindZone(caster, 'cyclone', aimTarget, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      // ===== BAYANI (VANGUARD) =====
      if (id === 'shield_bash') {
        this.triggerCounterforce(caster);
        this.emitHud();
        return;
      }
      if (id === 'war_cry') {
        this.triggerChargeLine(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'rally_stand') {
        this.triggerRetaliation(caster);
        this.emitHud();
        return;
      }
      // ===== LIRA (RESONATOR) =====
      if (id === 'sonic_pulse') {
        this.spawnPulseNote(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'echo_chord') {
        this.spawnEchoShot(caster, aimTarget, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'harmonic_mute') {
        this.spawnResonanceRing(caster);
        this.emitHud();
        return;
      }
      // ===== DATU (TACTICIAN) =====
      if (id === 'supply_crate') {
        this.spawnCommandZone(caster);
        this.emitHud();
        return;
      }
      if (id === 'flank_order') {
        this.spawnTripline(caster, aimTarget, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'banner_mark') {
        this.spawnDecoyMarker(caster, aimTarget, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      // ===== DIWA (SPIRITCALLER) =====
      if (id === 'wisp_tether') {
        this.spawnSpirit(caster, 'wisp', 0);
        this.announceSkill(caster, 'WISP!');
        this.audio.playFrost();
        this.emitHud();
        return;
      }
      if (id === 'phase_step') {
        this.spawnSpirit(caster, 'guardian', 0);
        this.announceSkill(caster, 'GUARDIAN SPIRIT!');
        this.audio.playBarrier();
        this.emitHud();
        return;
      }
      if (id === 'ancestral_ward') {
        caster.spiritLinkTimer = 6.0;
        this.announceSkill(caster, 'SPIRIT LINK!');
        this.spawnBurst({ x: caster.pos.x, y: caster.pos.y + 1.4, z: caster.pos.z }, 8, 'spark');
        this.audio.playArcanistGravity();
        this.emitHud();
        return;
      }
      // ===== AGOS (TIDEWEAVER) =====
      if (id === 'riptide_pull') {
        this.spawnUndertow(caster, aimTarget);
        this.emitHud();
        return;
      }
      if (id === 'splash_trail') {
        this.spawnSurgeWall(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      // ===== LAKAN (ARTIFICER) =====
      if (id === 'spring_mine') {
        this.spawnInkMine(caster, aimTarget, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'gear_saw') {
        this.spawnRepeater(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'auto_shield') {
        this.spawnBarrierNode(caster, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      // ===== TALAIA (ALCHEMIST) =====
      if (id === 'acid_vial') {
        this.spawnAlchemyZone(caster, 'corrosive', aimTarget);
        this.emitHud();
        return;
      }
      if (id === 'adhesive_gel') {
        this.spawnAlchemyZone(caster, 'volatile', aimTarget);
        if (team === 'player') this.progressMetrics.alchemyReactions = (this.progressMetrics.alchemyReactions ?? 0) + 1;
        this.emitHud();
        return;
      }
      // ===== ALT SKILLS FOR IMPLEMENTED 12 HEROES =====
      if (id === 'snare_mine_wire') {
        this.spawnTripwire(caster, { x: aimTarget.x - hDirZ * 2.2, y: 0, z: aimTarget.z + hDirX * 2.2 }, hDirX, hDirZ);
        this.spawnTripwire(caster, { x: aimTarget.x + hDirZ * 2.2, y: 0, z: aimTarget.z - hDirX * 2.2 }, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'mirror_dash') {
        this.performShadowDash(caster, hDirX, hDirZ, true);
        this.spawnDecoy(caster, hDirX, hDirZ, true);
        if (team === 'player') this.progressMetrics.decoysUsed += 2;
        this.emitHud();
        return;
      }
      if (id === 'prism_veil') {
        this.spawnMirageCurtain(caster, hDirX, hDirZ);
        this.spawnWall(caster, hDirX, hDirZ, true);
        this.emitHud();
        return;
      }
      if (id === 'chrono_skip') {
        this.triggerHastePulse(caster);
        caster.skillCooldowns.skill2 = Math.max(0, caster.skillCooldowns.skill2 - 1.5);
        caster.skillCooldowns.skill3 = Math.max(0, caster.skillCooldowns.skill3 - 1.5);
        this.emitHud();
        return;
      }
      if (id === 'time_bubble') {
        this.spawnStasisSeal(caster, aimTarget, hDirX, hDirZ);
        const lastSeal = this.stasisSeals[this.stasisSeals.length - 1];
        if (lastSeal) lastSeal.radius *= 1.45;
        this.emitHud();
        return;
      }
      if (id === 'alpha_hound') {
        this.spawnInkHound(caster, hDirX, hDirZ);
        const hound = this.constructs[this.constructs.length - 1];
        if (hound) {
          hound.hp = Math.round(hound.hp * 1.45);
          hound.maxHp = hound.hp;
          hound.damage = Math.round(hound.damage * 1.3);
          hound.radius *= 1.25;
        }
        this.emitHud();
        return;
      }
      if (id === 'mortar_glyph') {
        this.spawnTurretGlyph(caster, hDirX, hDirZ);
        this.spawnAlchemyZone(caster, 'volatile', aimTarget);
        this.emitHud();
        return;
      }
      if (id === 'sentinel_swarm') {
        this.spawnPackWisps(caster, hDirX, hDirZ);
        this.spawnSpirit(caster, 'wisp', 1.5, 4.5);
        this.emitHud();
        return;
      }
      if (id === 'shear_gust') {
        this.triggerGust(caster, hDirX, hDirZ);
        this.spawnPulseNote(caster, hDirX, hDirZ);
        if (team === 'player') this.progressMetrics.windDisrupts = (this.progressMetrics.windDisrupts ?? 0) + 1;
        this.emitHud();
        return;
      }
      if (id === 'eye_vortex') {
        this.spawnWindZone(caster, 'cyclone', aimTarget, hDirX, hDirZ);
        const wz = this.windZones[this.windZones.length - 1];
        if (wz) wz.radius *= 1.3;
        this.emitHud();
        return;
      }
      if (id === 'iron_parry') {
        this.triggerCounterforce(caster);
        caster.retaliationStored = Math.min(32, caster.retaliationStored + 6);
        this.emitHud();
        return;
      }
      if (id === 'ram_vanguard') {
        this.triggerChargeLine(caster, hDirX, hDirZ);
        caster.chargeLineTimer *= 1.25;
        this.emitHud();
        return;
      }
      if (id === 'thorn_guard') {
        this.triggerRetaliation(caster);
        this.spawnResonanceRing(caster);
        this.emitHud();
        return;
      }
      if (id === 'bass_wave') {
        this.spawnPulseNote(caster, hDirX, hDirZ);
        const sw = this.soundWaves[this.soundWaves.length - 1];
        if (sw) {
          sw.maxRadius *= 1.25;
          sw.damage *= 1.25;
          sw.pushStrength *= 1.3;
        }
        this.emitHud();
        return;
      }
      if (id === 'twin_chord') {
        this.spawnEchoShot(caster, { x: aimTarget.x - hDirZ * 1.8, y: aimTarget.y, z: aimTarget.z + hDirX * 1.8 }, hDirX, hDirZ);
        this.spawnEchoShot(caster, { x: aimTarget.x + hDirZ * 1.8, y: aimTarget.y, z: aimTarget.z - hDirX * 1.8 }, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'dissonant_ring') {
        this.spawnResonanceRing(caster);
        if (Math.hypot(target.pos.x - caster.pos.x, target.pos.z - caster.pos.z) < 9.5) {
          target.slowTimer = Math.max(target.slowTimer, 1.8);
        }
        this.emitHud();
        return;
      }
      if (id === 'war_zone') {
        this.spawnCommandZone(caster);
        const cz = this.controlZones[this.controlZones.length - 1];
        if (cz) cz.radius *= 1.3;
        this.emitHud();
        return;
      }
      if (id === 'cross_wire') {
        this.spawnTripline(caster, { x: aimTarget.x - 2.2, y: 0, z: aimTarget.z }, hDirX, hDirZ);
        this.spawnTripline(caster, { x: aimTarget.x + 2.2, y: 0, z: aimTarget.z }, -hDirZ, hDirX);
        this.emitHud();
        return;
      }
      if (id === 'taunt_totem') {
        this.spawnDecoyMarker(caster, aimTarget, hDirX, hDirZ);
        const mk = this.decoyMarkers[this.decoyMarkers.length - 1];
        if (mk) {
          mk.hp = 70;
          mk.maxHp = 70;
        }
        this.emitHud();
        return;
      }
      if (id === 'twin_wisps') {
        this.spawnSpirit(caster, 'wisp', -0.9, 5.2);
        this.spawnSpirit(caster, 'wisp', 0.9, 5.2);
        this.audio.playFrost();
        this.emitHud();
        return;
      }
      if (id === 'aegis_spirit') {
        this.spawnSpirit(caster, 'guardian', 0, 6.2);
        const sp = this.spirits[this.spirits.length - 1];
        if (sp) {
          sp.hp = 58;
          sp.maxHp = 58;
        }
        this.audio.playBarrier();
        this.emitHud();
        return;
      }
      if (id === 'spirit_surge') {
        caster.spiritLinkTimer = 4.6;
        this.spawnSpirit(caster, 'guardian', 0, 4.0);
        this.spawnBurst({ x: caster.pos.x, y: caster.pos.y + 1.4, z: caster.pos.z }, 10, 'spark');
        this.audio.playArcanistGravity();
        this.emitHud();
        return;
      }
      if (id === 'whirlpool_pull') {
        this.spawnUndertow(caster, aimTarget);
        this.spawnGravityWell(caster, aimTarget, hDirX, hDirZ, false);
        this.emitHud();
        return;
      }
      if (id === 'tidal_barrier') {
        this.spawnSurgeWall(caster, hDirX, hDirZ);
        const w = this.waves[this.waves.length - 1];
        if (w) {
          w.halfWidth *= 1.35;
          w.hp = Math.round(w.hp * 1.4);
          w.maxHp = w.hp;
        }
        this.emitHud();
        return;
      }
      if (id === 'cluster_mine') {
        this.spawnInkMine(caster, { x: aimTarget.x - hDirZ * 2.4, y: 0, z: aimTarget.z + hDirX * 2.4 }, hDirX, hDirZ);
        this.spawnInkMine(caster, { x: aimTarget.x + hDirZ * 2.4, y: 0, z: aimTarget.z - hDirX * 2.4 }, hDirX, hDirZ);
        this.emitHud();
        return;
      }
      if (id === 'rapid_repeater') {
        this.spawnRepeater(caster, hDirX, hDirZ);
        const rep = this.mechanisms[this.mechanisms.length - 1];
        if (rep) rep.attackTimer = 0.65;
        this.emitHud();
        return;
      }
      if (id === 'overclock_node') {
        this.spawnBarrierNode(caster, hDirX, hDirZ);
        this.spawnWall(caster, hDirX, hDirZ, true);
        this.emitHud();
        return;
      }
      if (id === 'acid_stream') {
        this.spawnAlchemyZone(caster, 'corrosive', aimTarget);
        const az = this.alchemyZones[this.alchemyZones.length - 1];
        if (az) {
          az.radius *= 1.32;
          az.maxLife *= 1.25;
        }
        if (team === 'player') this.progressMetrics.alchemyReactions = (this.progressMetrics.alchemyReactions ?? 0) + 1;
        this.emitHud();
        return;
      }
      if (id === 'cluster_vial') {
        this.spawnAlchemyZone(caster, 'volatile', { x: aimTarget.x - hDirZ * 2.0, y: 0, z: aimTarget.z + hDirX * 2.0 });
        this.spawnAlchemyZone(caster, 'volatile', { x: aimTarget.x + hDirZ * 2.0, y: 0, z: aimTarget.z - hDirX * 2.0 });
        if (team === 'player') this.progressMetrics.alchemyReactions = (this.progressMetrics.alchemyReactions ?? 0) + 1;
        this.emitHud();
        return;
      }
      // ===== DREAMWEAVER (HIRAYA) =====
      if (id === 'lullaby_mist') {
        // Dream Veil: visual distortion around Hiraya + disrupts enemy homing & brief slow aura
        const emp = caster.reverieTimer > 0 && caster.passiveVariation === 'lucid_drift';
        if (emp) caster.reverieTimer = 0;
        caster.dreamVeilTimer = emp ? 5.0 : 3.6;
        if (Math.hypot(target.pos.x - caster.pos.x, target.pos.z - caster.pos.z) <= (emp ? 7.5 : 5.8)) {
          target.slowTimer = Math.max(target.slowTimer, emp ? 2.2 : 1.4);
        }
        this.spawnBurst(caster.pos, emp ? 14 : 10, 'vortex');
        this.spawnFloatingText(
          { x: caster.pos.x, y: caster.pos.y + 2.6, z: caster.pos.z },
          emp ? 'REVERIE VEIL!' : 'DREAM VEIL',
          emp,
          0.95
        );
        this.audio.playFrost();
        this.emitHud();
        return;
      }
      if (id === 'sleep_wave') {
        this.spawnFrostField(caster, aimTarget);
        this.spawnPulseNote(caster, hDirX, hDirZ);
        if (Math.hypot(target.pos.x - aimTarget.x, target.pos.z - aimTarget.z) < 5.5) {
          target.slowTimer = Math.max(target.slowTimer, 2.4);
        }
        this.audio.playFrost();
        this.emitHud();
        return;
      }
      if (id === 'nightmare_flicker') {
        // False Ground: convincing temporary floor illusion that does NOT block movement
        const emp = caster.reverieTimer > 0 && caster.passiveVariation === 'lucid_drift';
        if (emp) caster.reverieTimer = 0;
        this.spawnFalseGround(caster, aimTarget, emp);
        if (emp) {
          this.spawnFalseGround(
            caster,
            { x: aimTarget.x - hDirZ * 3.4, y: 0, z: aimTarget.z + hDirX * 3.4 },
            true
          );
        }
        this.audio.playAssassinDecoy();
        this.emitHud();
        return;
      }
      // ===== RADIANT (SINAG) =====
      if (id === 'flash_flare' || id === 'nova_flash') {
        // Flash Burst: brief high-contrast monochrome flash around impact/target point
        const big = id === 'nova_flash';
        const burstPos: Vec3 = big ? { ...caster.pos } : { x: target.pos.x, y: 0.2, z: target.pos.z };
        const radius = big ? 6.2 : 4.4;
        this.flashBursts.push({
          id: this.nextEntityId++,
          owner: team,
          pos: burstPos,
          radius,
          life: 0,
          maxLife: big ? 0.55 : 0.42,
        });
        for (const p of this.projectiles) {
          if (p.owner !== team && !p.isCataclysm && p.remainingPower <= (big ? 20 : 14)) {
            if (Math.hypot(p.pos.x - burstPos.x, p.pos.z - burstPos.z) <= radius) {
              p.remainingPower = 0;
              this.spawnBurst(p.pos, 5, 'spark');
              if (team === 'player') this.progressMetrics.blocks++;
            }
          }
        }
        if (Math.hypot(target.pos.x - burstPos.x, target.pos.z - burstPos.z) <= radius + FIGHTER_RADIUS) {
          this.clearDrawingPreview(target.team, true);
          this.applyDamage(target, big ? 12 : 9, false, big ? 'NOVA!' : 'FLASH!', {
            dirX: hDirX,
            dirZ: hDirZ,
            point: target.pos,
            heavy: big,
            knockbackMult: big ? 1.4 : 0.8,
          });
        }
        this.spawnBurst(burstPos, 14, 'spark');
        this.audio.playThunder();
        this.emitHud();
        return;
      }
      if (id === 'sun_pane') {
        this.spawnWall(caster, hDirX, hDirZ, true);
        this.emitHud();
        return;
      }
      // ===== ASTRALIST (BITUIN) =====
      if (id === 'meteor_arc') {
        // Starfall: mark 3 positions around the rival and drop small star projectiles sequentially
        this.spawnStarfall(caster, target.pos);
        this.audio.playCast(18, true);
        this.emitHud();
        return;
      }
      if (id === 'orbiting_mote' || id === 'orbit_guard') {
        // Orbiting Stars: 3 rotating star projectiles that guard & launch toward the enemy
        const isGuard = id === 'orbit_guard';
        const count = isGuard ? 2 : 3;
        for (let i = 0; i < count; i++) {
          this.orbitStars.push({
            id: this.nextEntityId++,
            owner: team,
            kind: isGuard ? 'passive' : 'active',
            angle: (i * Math.PI * 2) / count,
            orbitRadius: 2.0,
            orbitHeight: 1.55,
            launchTimer: isGuard ? -1 : 0.65 + i * 0.65,
            life: 0,
            maxLife: isGuard ? 6.5 : 5.0,
            hp: isGuard ? 16 : 12,
            hitFlashTimer: 0,
          });
        }
        this.spawnBurst(caster.pos, 10, 'spark');
        this.audio.playBarrier();
        this.emitHud();
        return;
      }
      if (id === 'constellation_link') {
        // Gravity Star: compact field pulling nearby enemy projectiles inward
        this.gravityWells = this.gravityWells.filter((g) => !(g.owner === team && g.isGravityStar));
        const gx = Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, caster.pos.x + hDirX * Math.min(8.5, Math.hypot(target.pos.x - caster.pos.x, target.pos.z - caster.pos.z) * 0.45)));
        const gz = Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, caster.pos.z + hDirZ * Math.min(8.5, Math.hypot(target.pos.x - caster.pos.x, target.pos.z - caster.pos.z) * 0.45)));
        this.gravityWells.push({
          id: this.nextEntityId++,
          owner: team,
          pos: { x: gx, y: 1.35, z: gz },
          radius: 6.2,
          pullStrength: 58.0,
          life: 0,
          maxLife: 4.5,
          spinAngle: 0,
          isRepulse: false,
          isGravityStar: true,
        });
        this.spawnBurst({ x: gx, y: 1.35, z: gz }, 12, 'vortex');
        this.audio.playArcanistGravity();
        this.emitHud();
        return;
      }
      // ===== TRICKSTER (KISLAP) =====
      if (id === 'bounce_bomb') {
        // Blink Trail: rapid dash leaving a temporary misleading ink afterimage trail
        this.performBlinkTrail(caster, hDirX, hDirZ, target.pos);
        if (team === 'player') this.progressMetrics.decoysUsed++;
        this.emitHud();
        return;
      }
      if (id === 'blink_toss') {
        this.performShadowDash(caster, -hDirZ, hDirX, true);
        this.spawnDecoy(caster, hDirX, hDirZ, false);
        if (team === 'player') this.progressMetrics.decoysUsed++;
        this.emitHud();
        return;
      }
      if (id === 'snap_trap') {
        // Swap Mark: place a beacon marker; cast again while active to swap positions with it!
        const existing = this.swapMarks.find((m) => m.owner === team && m.life < m.maxLife);
        if (existing) {
          const oldPos = { ...caster.pos };
          this.spawnBurst(oldPos, 10, 'spark');
          caster.pos = { x: existing.pos.x, y: 0, z: existing.pos.z };
          resolveFighterObstacleCollisions(caster.pos, FIGHTER_RADIUS);
          caster.vel = { x: 0, y: 0, z: 0 };
          caster.rewindInvulnTimer = 0.25;
          caster.dodgeTrailTimer = 0.4;
          existing.life = existing.maxLife;
          this.swapMarks = this.swapMarks.filter((m) => m.id !== existing.id);
          this.spawnBurst(caster.pos, 12, 'spark');
          this.spawnFloatingText(
            { x: caster.pos.x, y: caster.pos.y + 2.6, z: caster.pos.z },
            'SWAP!',
            true,
            1.0
          );
          if (team === 'player') this.progressMetrics.decoysUsed++;
          this.audio.playDash();
        } else {
          this.swapMarks = this.swapMarks.filter((m) => m.owner !== team);
          this.swapMarks.push({
            id: this.nextEntityId++,
            owner: team,
            pos: { x: caster.pos.x, y: 0.08, z: caster.pos.z },
            life: 0,
            maxLife: 7.0,
            spinAngle: 0,
          });
          // Allow instant recast for the swap while marker is active!
          caster.skillCooldowns[equippedVar.slot] = 0.45;
          this.spawnBurst(caster.pos, 8, 'spark');
          this.spawnFloatingText(
            { x: caster.pos.x, y: caster.pos.y + 2.5, z: caster.pos.z },
            'MARK SET',
            true,
            0.9
          );
          this.audio.playButtonSelect();
        }
        this.emitHud();
        return;
      }
      if (id === 'twin_snap') {
        this.spawnInkMine(caster, { x: aimTarget.x - hDirZ * 2.3, y: 0, z: aimTarget.z + hDirX * 2.3 }, hDirX, hDirZ);
        this.spawnInkMine(caster, { x: aimTarget.x + hDirZ * 2.3, y: 0, z: aimTarget.z - hDirX * 2.3 }, hDirX, hDirZ);
        this.emitHud();
        return;
      }
    }

    // Projectile Skill or Ordinary Freehand Stroke
    let power = finalCost;
    if (finalCost >= 25) power *= def.highPowerBonusMultiplier;
    // Sinag Bright Focus passive: consecutive accurate hits boost projectile strength up to +24%
    if (caster.characterId === 'radiant' && caster.passiveVariation === 'sunburst' && caster.radiantFocusStacks > 0) {
      power *= 1 + caster.radiantFocusStacks * 0.06;
    }

    let speed = BASE_PROJECTILE_SPEED * this.getFighterSpeedMult(caster);
    let damageMult = 1.0;
    let clashMult = def.clashPowerMultiplier;
    if (caster.characterId === 'radiant' && caster.passiveVariation === 'prism_edge' && finalCost >= 25) {
      clashMult *= 1.12;
      speed *= 1.12;
    }
    const isOrdinary = equippedVar === null;
    let piercesLeft = 0;
    let isExplosive = false;
    let explosiveRadius = 0;
    let isFrost = false;
    let frostDuration = 0;
    let isThunder = false;
    let chainRange = 0;
    let isSeeking = false;
    let seekTurnRate = 0;
    let splitPending = false;
    let splitSpread = 0.24;
    let hitRadiusScale = 1.0;
    let multiCount = 1;
    let multiSpread = 0;
    let bouncesLeft = 0;
    let isHallucination = false;
    let isPinpoint = false;
    let appliesMark = false;
    let isWindCutter = false;
    let curveDir = 0;
    let curveRate = 0;
    let isWaterArc = false;
    let isBubbling = false;
    let bubbleTimer = 0;
    let bubbleCount = 0;
    let wanderingTurnLeft = 0;
    let wanderingTurnTimer = 0;
    let zigzagTurnsLeft = 0;
    let zigzagTimer = 0;
    let zigzagDir = 0;
    let isLightLance = false;
    let isPrismBeam = false;
    let isStarShot = false;

    if (equippedVar) {
      const fxBonus = this.getFighterEffectBonus(caster);
      switch (equippedVar.id) {
        case 'fortress_shot':
          speed *= 0.56;
          clashMult *= 1.85;
          damageMult *= 1.05;
          hitRadiusScale = 1.28;
          break;
        case 'bastion_spike':
          speed *= 1.08;
          clashMult *= 1.2;
          damageMult *= 0.94;
          piercesLeft = 1;
          hitRadiusScale = 0.95;
          break;
        case 'phantom_strike':
          speed *= 1.85;
          damageMult *= 0.78;
          clashMult *= 0.85;
          break;
        case 'twin_phantom':
          speed *= 1.65;
          power *= 0.58;
          damageMult *= 0.8;
          clashMult *= 0.8;
          multiCount = 2;
          multiSpread = 0.1;
          break;
        case 'flame_burst':
          speed *= 0.86;
          damageMult *= 0.92;
          isExplosive = true;
          explosiveRadius = 3.6 * fxBonus;
          break;
        case 'ember_volley':
          speed *= 0.96;
          power *= 0.56;
          damageMult *= 0.9;
          isExplosive = true;
          explosiveRadius = 2.4 * fxBonus;
          multiCount = 2;
          multiSpread = 0.12;
          break;
        case 'frost_bind':
          speed *= 1.05;
          damageMult *= 0.45;
          isFrost = true;
          frostDuration = 2.8 * fxBonus;
          this.audio.playFrost();
          break;
        case 'thunder_arc':
          speed *= 1.92;
          damageMult *= 0.88;
          isThunder = true;
          chainRange = 9.5 * fxBonus;
          this.audio.playThunder();
          break;
        case 'piercing_sigil':
          speed *= 1.08;
          damageMult *= 0.72;
          piercesLeft = 2;
          break;
        case 'seeking_sigils':
          speed *= 0.56;
          power *= 0.58;
          damageMult *= 0.85;
          isSeeking = true;
          seekTurnRate = 2.35;
          multiCount = 2;
          multiSpread = 0.28;
          break;
        case 'split_shot':
          speed *= 1.02;
          splitPending = true;
          splitSpread = 0.24;
          break;
        case 'focus_prism':
          speed *= 1.24;
          splitPending = true;
          splitSpread = 0.1;
          break;
        case 'pinpoint_bolt':
          speed *= 2.1;
          damageMult *= 1.18;
          clashMult *= 1.1;
          hitRadiusScale = 0.58;
          isPinpoint = true;
          break;
        case 'ricochet_mark':
          speed *= 1.38;
          damageMult *= 0.82;
          clashMult *= 0.95;
          bouncesLeft = 1;
          appliesMark = true;
          break;
        case 'hallucination':
          speed *= 1.28;
          damageMult = 0;
          clashMult *= 0.65;
          isHallucination = true;
          break;
        case 'updraft': {
          // Amihan's Wind Cutter: fast curved wind-blade projectile
          speed *= 1.65;
          damageMult *= 1.08;
          clashMult *= 0.88;
          isWindCutter = true;
          const lateral = caster.facingX >= 0 ? 1 : -1;
          curveDir = lateral;
          curveRate = 1.45;
          break;
        }
        case 'tidal_wave': {
          // Agos Water Arc: sweeping curved projectile boosted by Flow State
          const empowered = this.consumeFlowState(caster);
          speed *= empowered ? 1.45 : 1.28;
          power *= empowered ? 1.22 : 1.0;
          damageMult *= empowered ? 1.18 : 1.06;
          clashMult *= 1.08;
          hitRadiusScale = empowered ? 1.32 : 1.16;
          isWaterArc = true;
          curveDir = caster.facingX >= 0 ? -1 : 1;
          curveRate = 1.22;
          if (empowered) this.announceSkill(caster, 'FLOW ARC!');
          this.audio.playFrost();
          break;
        }
        case 'smoke_flask': {
          // Talaia Bubbling Ink: bursts mid-flight into 4 smaller droplets
          const reactive = this.consumeReactiveInk(caster, 'smoke_flask');
          speed *= 1.12;
          power *= reactive ? 1.18 : 1.0;
          damageMult *= reactive ? 1.08 : 0.96;
          isBubbling = true;
          bubbleTimer = 0.24;
          bubbleCount = 4;
          if (reactive) {
            this.announceSkill(caster, 'REACTIVE!');
            if (team === 'player') this.progressMetrics.alchemyReactions = (this.progressMetrics.alchemyReactions ?? 0) + 1;
          }
          this.audio.playCast(power, true);
          break;
        }
        case 'foam_burst': {
          const reactive = this.consumeReactiveInk(caster, 'foam_burst');
          speed *= 1.18;
          power *= reactive ? 1.18 : 0.96;
          damageMult *= reactive ? 1.04 : 0.88;
          isBubbling = true;
          bubbleTimer = 0.2;
          bubbleCount = 5;
          if (reactive && team === 'player') this.progressMetrics.alchemyReactions = (this.progressMetrics.alchemyReactions ?? 0) + 1;
          break;
        }
        case 'rail_lance':
          speed *= 2.0;
          damageMult *= 1.14;
          clashMult *= 1.25;
          piercesLeft = 1;
          hitRadiusScale = 0.7;
          isPinpoint = true;
          break;
        case 'split_ricochet':
          speed *= 1.32;
          power *= 0.62;
          damageMult *= 0.85;
          bouncesLeft = 1;
          appliesMark = true;
          multiCount = 2;
          multiSpread = 0.18;
          break;
        case 'twin_feint':
          speed *= 1.32;
          damageMult = 0;
          clashMult *= 0.65;
          isHallucination = true;
          multiCount = 2;
          multiSpread = 0.2;
          break;
        case 'rewind_bolt':
          speed *= 1.36;
          power *= 0.72;
          damageMult *= 0.92;
          multiCount = 2;
          multiSpread = 0.08;
          break;
        case 'razor_gale':
          speed *= 1.6;
          power *= 0.62;
          damageMult *= 0.92;
          isWindCutter = true;
          curveDir = caster.facingX >= 0 ? 1 : -1;
          curveRate = 1.3;
          multiCount = 2;
          multiSpread = 0.22;
          break;
        case 'twin_current': {
          const empowered = this.consumeFlowState(caster);
          speed *= empowered ? 1.42 : 1.24;
          power *= empowered ? 0.72 : 0.6;
          damageMult *= empowered ? 1.12 : 0.95;
          isWaterArc = true;
          curveDir = caster.facingX >= 0 ? -1 : 1;
          curveRate = 1.15;
          multiCount = 2;
          multiSpread = 0.24;
          break;
        }
        // Dreamweaver projectile skills
        case 'dream_snare': {
          // Wandering Ink: drifts cleanly then sharply changes direction ONCE toward rival
          const emp = caster.reverieTimer > 0 && caster.passiveVariation === 'lucid_drift';
          if (emp) caster.reverieTimer = 0;
          speed *= emp ? 1.18 : 0.96;
          wanderingTurnLeft = 1;
          wanderingTurnTimer = 0.36;
          isFrost = emp;
          frostDuration = 1.8;
          hitRadiusScale = emp ? 1.25 : 1.1;
          damageMult *= emp ? 1.18 : 0.95;
          break;
        }
        case 'lucid_orb':
          speed *= 0.74;
          isSeeking = true;
          seekTurnRate = 2.6;
          isFrost = true;
          frostDuration = 2.2;
          damageMult *= 0.85;
          break;
        case 'phantom_flutter':
          speed *= 1.5;
          power *= 0.6;
          isWindCutter = true;
          curveDir = 1;
          curveRate = 1.4;
          multiCount = 2;
          multiSpread = 0.18;
          break;
        // Radiant projectile skills
        case 'prism_beam':
          // Light Lance: concentrated narrow beam-like projectile piercing 1 weak shot
          speed *= 2.25;
          damageMult *= 1.12;
          clashMult *= 1.18;
          hitRadiusScale = 0.72;
          piercesLeft = 1;
          isPinpoint = true;
          isLightLance = true;
          break;
        case 'dawn_ward':
          // Prism Split: splits mid-flight into 3 weaker angled radiant beams
          speed *= 1.45;
          damageMult *= 0.98;
          splitPending = true;
          splitSpread = 0.28;
          isPrismBeam = true;
          break;
        case 'solar_lance':
          speed *= 1.85;
          damageMult *= 1.05;
          piercesLeft = 2;
          hitRadiusScale = 0.82;
          isLightLance = true;
          break;
        // Astralist projectile skills
        case 'twin_meteor':
          speed *= 0.96;
          power *= 0.58;
          isExplosive = true;
          explosiveRadius = 2.5;
          multiCount = 2;
          multiSpread = 0.18;
          isStarShot = true;
          break;
        case 'star_weave':
          speed *= 1.05;
          power *= 0.48;
          isSeeking = true;
          seekTurnRate = 2.5;
          multiCount = 3;
          multiSpread = 0.22;
          isStarShot = true;
          break;
        // Trickster projectile skills
        case 'cluster_bomb':
          speed *= 1.16;
          bouncesLeft = 1;
          isBubbling = true;
          bubbleTimer = 0.28;
          bubbleCount = 3;
          break;
        case 'decoy_toss':
          // Zigzag Shot: sharply changes direction 4 times mid-flight!
          speed *= 1.18;
          damageMult *= caster.passiveVariation === 'loaded_dice' ? 1.14 : 0.94;
          clashMult *= 0.88;
          zigzagTurnsLeft = 4;
          zigzagTimer = 0.18;
          zigzagDir = Math.random() > 0.5 ? 1 : -1;
          break;
      }
    }

    // Talaia Reactive Ink bonus on ordinary freehand alternating attacks
    if (isOrdinary && caster.characterId === 'alchemist') {
      const reactive = this.consumeReactiveInk(caster, 'freehand');
      if (reactive) {
        power *= 1.12;
        this.spawnFloatingText(
          { x: caster.pos.x, y: caster.pos.y + 2.5, z: caster.pos.z },
          'REACTIVE',
          false,
          0.78
        );
      }
    }

    // Bayani's Retaliation: consume stored projectile damage on next attack shot
    if (caster.retaliationStored > 0 && !isHallucination) {
      const bonusPower = caster.retaliationStored / DAMAGE_PER_POWER;
      power += bonusPower;
      caster.retaliationStored = 0;
      caster.retaliationTimer = 0;
      this.announceSkill(caster, 'RETALIATE!');
      this.spawnBurst(caster.pos, 10, 'spark');
    }

    // Track last freehand stroke for Sabel's Temporal Echo & Ramon's Living Ink stroke weight
    if (isOrdinary) {
      caster.lastStrokeWeight = Math.max(0.88, Math.min(1.28, 0.85 + finalCost * 0.01));
      caster.lastFreehandCast = {
        rawPoints: payload.rawPoints.slice(0, 120).map((pt) => ({ x: pt.x, y: pt.y })),
        canvasWidth: payload.canvasWidth,
        canvasHeight: payload.canvasHeight,
        inkCost: finalCost,
        originPos: { x: caster.pos.x, y: caster.pos.y + 1.5, z: caster.pos.z },
        targetPos: { ...aimTarget },
      };
    }

    const fromUnobstructed =
      segmentHitObstacle(
        { x: caster.pos.x, y: caster.pos.y + 1.4, z: caster.pos.z },
        { x: aimTarget.x, y: aimTarget.y, z: aimTarget.z },
        0.18
      ) === null;

    const patternType = matchedPattern ? matchedPattern.pattern : null;
    const stroke = normalizeStrokeForWorld(
      payload.rawPoints,
      payload.canvasWidth,
      payload.canvasHeight,
      finalCost,
      equippedVar ? patternType : null
    );

    const spawnPos: Vec3 = {
      x: caster.pos.x + hDirX * 1.15,
      y: caster.pos.y + 1.5,
      z: caster.pos.z + hDirZ * 1.15,
    };

    const dx = aimTarget.x - spawnPos.x;
    const dy = aimTarget.y - spawnPos.y;
    const dz = aimTarget.z - spawnPos.z;
    const len = Math.max(1e-4, Math.hypot(dx, dy, dz));
    const baseAng = Math.atan2(dx / len, dz / len);
    const dirY = dy / len;
    const horizComp = Math.sqrt(Math.max(0.05, 1 - dirY * dirY));
    const hitRadius = stroke.hitRadius * def.clashRadiusMultiplier * hitRadiusScale;

    for (let m = 0; m < multiCount; m++) {
      const angOffset = multiCount === 1 ? 0 : (m === 0 ? -multiSpread : multiSpread);
      const ang = baseAng + angOffset;
      const vx = Math.sin(ang) * horizComp * speed;
      const vz = Math.cos(ang) * horizComp * speed;
      const s = multiCount > 1 ? 0.8 : 1.0;

      const projStroke: NormalizedStroke =
        multiCount === 1
          ? stroke
          : {
              points: stroke.points.map((pt) => ({ x: pt.x * s, y: pt.y * s })),
              halfWidth: stroke.halfWidth * s,
              halfHeight: stroke.halfHeight * s,
              hitRadius: Math.max(0.55, stroke.hitRadius * s),
              canonicalLength: power,
            };

      this.projectiles.push({
        id: this.nextEntityId++,
        owner: team,
        characterId: caster.characterId,
        pos: { x: spawnPos.x + Math.sin(ang) * 0.2, y: spawnPos.y, z: spawnPos.z + Math.cos(ang) * 0.2 },
        prevPos: { ...spawnPos },
        originPos: { ...spawnPos },
        vel: { x: vx, y: dirY * speed, z: vz },
        stroke: projStroke,
        originalPower: power,
        remainingPower: power,
        inkCost: m === 0 ? finalCost : 0,
        hitRadius: hitRadius * s,
        speed,
        damageMultiplier: damageMult,
        clashPowerMultiplier: clashMult,
        specialType: equippedVar ? patternType : null,
        skillId: equippedVar ? equippedVar.id : null,
        isOrdinary,
        age: 0,
        maxAge: equippedVar?.id === 'fortress_shot' || equippedVar?.id === 'seeking_sigils' ? 4.4 : 2.6,
        isEcho: m > 0,
        pierceFreeClashUsed: false,
        piercesLeft,
        isExplosive,
        explosiveRadius,
        isFrost,
        frostDuration,
        isThunder,
        chainRange,
        isCataclysm: false,
        isSeeking,
        seekTurnRate,
        splitPending,
        splitTimer: 0.18,
        splitSpread,
        rotationAngle: 0,
        trail: [{ ...spawnPos }],
        bouncesLeft,
        hasBounced: false,
        isHallucination,
        isPinpoint,
        appliesMark,
        fromUnobstructed,
        maxHallucinationDist: isHallucination ? Math.max(4.5, rawHoriz - 3.6) : undefined,
        isWindCutter,
        curveDir,
        curveRate,
        isWaterArc,
        isBubbling,
        bubbleTimer,
        bubbleCount,
        wanderingTurnLeft,
        wanderingTurnTimer,
        zigzagTurnsLeft,
        zigzagTimer,
        zigzagDir,
        isLightLance,
        isPrismBeam,
        isStarShot,
      });
    }

    // Diwa Spirit Link: repeat a weaker copy (55% power) of Diwa's next projectile attack
    if (caster.spiritLinkTimer > 0 && !isHallucination) {
      caster.spiritLinkTimer = 0;
      if (team === 'player') {
        this.progressMetrics.spiritLinks = (this.progressMetrics.spiritLinks ?? 0) + 1;
      }
      const sideX = hDirZ;
      const sideZ = -hDirX;
      const linkOrigin: Vec3 = {
        x: caster.pos.x + sideX * 1.9 + hDirX * 0.6,
        y: caster.pos.y + 1.6,
        z: caster.pos.z + sideZ * 1.9 + hDirZ * 0.6,
      };
      const ldx = aimTarget.x - linkOrigin.x;
      const ldy = aimTarget.y - linkOrigin.y;
      const ldz = aimTarget.z - linkOrigin.z;
      const lLen = Math.max(1e-4, Math.hypot(ldx, ldy, ldz));
      const linkPower = Math.max(6, Math.round(power * 0.55));
      const linkSpd = speed * 1.04;
      this.projectiles.push({
        id: this.nextEntityId++,
        owner: team,
        characterId: caster.characterId,
        pos: { ...linkOrigin },
        prevPos: { ...linkOrigin },
        originPos: { ...linkOrigin },
        vel: { x: (ldx / lLen) * linkSpd, y: (ldy / lLen) * linkSpd, z: (ldz / lLen) * linkSpd },
        stroke: {
          points: stroke.points.map((pt) => ({ x: pt.x * 0.78, y: pt.y * 0.78 })),
          halfWidth: stroke.halfWidth * 0.78,
          halfHeight: stroke.halfHeight * 0.78,
          hitRadius: Math.max(0.5, stroke.hitRadius * 0.78),
          canonicalLength: linkPower,
        },
        originalPower: linkPower,
        remainingPower: linkPower,
        inkCost: 0,
        hitRadius: Math.max(0.55, hitRadius * 0.78),
        speed: linkSpd,
        damageMultiplier: damageMult,
        clashPowerMultiplier: 0.92,
        specialType: 'triangle',
        skillId: 'ancestral_ward',
        isOrdinary: false,
        age: 0,
        maxAge: 2.8,
        isEcho: true,
        pierceFreeClashUsed: false,
        piercesLeft: 0,
        isExplosive: false,
        explosiveRadius: 0,
        isFrost: false,
        frostDuration: 0,
        isThunder: false,
        chainRange: 0,
        isCataclysm: false,
        isSeeking: false,
        seekTurnRate: 0,
        splitPending: false,
        splitTimer: 0,
        splitSpread: 0,
        rotationAngle: 0,
        trail: [{ ...linkOrigin }],
        isSpiritBolt: true,
      });
      this.spawnBurst(linkOrigin, 8, 'spark');
      this.spawnFloatingText({ x: linkOrigin.x, y: linkOrigin.y + 0.85, z: linkOrigin.z }, 'LINK ECHO!', true, 0.9);
      this.audio.playFrost();
    }

    // Nico's Grand Masquerade: surviving mirrored decoys copy the next freehand stroke!
    if (isOrdinary && caster.masqueradeCharges > 0 && caster.masqueradeTimer > 0) {
      const myDecoys = this.decoys.filter((d) => d.owner === team && d.life < d.maxLife);
      if (myDecoys.length > 0) {
        const copies = myDecoys.slice(0, caster.masqueradeCharges);
        caster.masqueradeCharges = 0;
        caster.masqueradeTimer = 0;
        const copyPower = Math.max(5, power * 0.45);
        for (const dec of copies) {
          const dOrigin: Vec3 = { x: dec.pos.x, y: dec.pos.y + 1.45, z: dec.pos.z };
          const cdx = aimTarget.x - dOrigin.x;
          const cdy = aimTarget.y - dOrigin.y;
          const cdz = aimTarget.z - dOrigin.z;
          const cLen = Math.max(1e-4, Math.hypot(cdx, cdy, cdz));
          const cSpd = speed * 0.96;
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: team,
            characterId: caster.characterId,
            pos: { ...dOrigin },
            prevPos: { ...dOrigin },
            originPos: { ...dOrigin },
            vel: { x: (cdx / cLen) * cSpd, y: (cdy / cLen) * cSpd, z: (cdz / cLen) * cSpd },
            stroke: {
              points: stroke.points.map((pt) => ({ x: pt.x * 0.85, y: pt.y * 0.85 })),
              halfWidth: stroke.halfWidth * 0.85,
              halfHeight: stroke.halfHeight * 0.85,
              hitRadius: Math.max(0.55, stroke.hitRadius * 0.85),
              canonicalLength: copyPower,
            },
            originalPower: copyPower,
            remainingPower: copyPower,
            inkCost: 0,
            hitRadius: Math.max(0.55, hitRadius * 0.85),
            speed: cSpd,
            damageMultiplier: 0.72,
            clashPowerMultiplier: 0.75,
            specialType: null,
            skillId: 'grand_masquerade',
            isOrdinary: false,
            age: 0,
            maxAge: 2.5,
            isEcho: true,
            pierceFreeClashUsed: false,
            piercesLeft: 0,
            isExplosive: false,
            explosiveRadius: 0,
            isFrost: false,
            frostDuration: 0,
            isThunder: false,
            chainRange: 0,
            isCataclysm: false,
            isSeeking: false,
            seekTurnRate: 0,
            splitPending: false,
            splitTimer: 0,
            splitSpread: 0,
            rotationAngle: 0,
            trail: [{ ...dOrigin }],
            isMirageCopy: true,
            fromUnobstructed: false,
          });
          this.spawnBurst(dOrigin, 6, 'spark');
        }
        this.spawnFloatingText(
          { x: caster.pos.x, y: caster.pos.y + 3.0, z: caster.pos.z },
          'MASQUERADE!',
          true,
          1.05
        );
      }
    }

    this.spawnBurst(spawnPos, equippedVar ? 12 : 5, 'drop');
    if (team === 'player') {
      this.audio.playDrawComplete(equippedVar !== null);
    }
    if (equippedVar) {
      switch (equippedVar.id) {
        case 'fortress_shot':
        case 'bastion_spike':
          this.audio.playGuardianFortress();
          break;
        case 'phantom_strike':
        case 'twin_phantom':
          this.audio.playAssassinStrike();
          break;
        case 'flame_burst':
        case 'ember_volley':
          this.audio.playElementalistFlame();
          break;
        case 'frost_bind':
        case 'thunder_arc':
          // Already triggered distinctly above
          break;
        case 'piercing_sigil':
        case 'seeking_sigils':
          this.audio.playArcanistPierce();
          break;
        case 'split_shot':
        case 'focus_prism':
          this.audio.playArcanistSplit();
          break;
        case 'pinpoint_bolt':
        case 'ricochet_mark':
          this.audio.playAssassinStrike();
          break;
        case 'hallucination':
          this.audio.playAssassinDecoy();
          break;
        default:
          this.audio.playCast(power, true);
          break;
      }
    } else {
      this.audio.playCast(power, false);
    }
    this.emitHud();
  }

  private spawnWall(caster: FighterState, dirX: number, dirZ: number, reflective: boolean): void {
    this.barriers = this.barriers.filter(
      (b) => !(b.owner === caster.team && (b.kind === 'aegis_wall' || b.kind === 'reflective_wall'))
    );

    const wx = Math.max(-ARENA_HALF_WIDTH + 2.8, Math.min(ARENA_HALF_WIDTH - 2.8, caster.pos.x + dirX * 3.2));
    const wz = Math.max(ARENA_Z_MIN + 2.2, Math.min(ARENA_Z_MAX - 2.2, caster.pos.z + dirZ * 3.2));

    this.barriers.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: reflective ? 'reflective_wall' : 'aegis_wall',
      x: wx,
      z: wz,
      nx: dirX,
      nz: dirZ,
      halfWidth: reflective ? 2.45 : 2.65,
      height: 3.15,
      radius: 2.6,
      hp: reflective ? 50 : 75,
      maxHp: reflective ? 50 : 75,
      life: 0,
      maxLife: reflective ? 2.9 : 4.5,
      hitFlashTimer: 0,
      reflectMaxPower: reflective ? 26 : undefined,
    });
    this.spawnBurst({ x: wx, y: 1.4, z: wz }, 12, 'spark');
    this.audio.playBarrier();
  }

  private performShadowDash(caster: FighterState, aimX: number, aimZ: number, isBlink: boolean): void {
    let dx = 0;
    let dz = 0;
    if (caster.team === 'player') {
      const basis = this.getCameraHorizontalBasis();
      dx = this.playerInput.moveX * basis.rightX + this.playerInput.moveZ * basis.fwdX;
      dz = this.playerInput.moveX * basis.rightZ + this.playerInput.moveZ * basis.fwdZ;
    } else {
      dx = caster.vel.x;
      dz = caster.vel.z;
    }
    const mag = Math.hypot(dx, dz);
    if (mag < 0.25) {
      const side = caster.pos.x > 0 ? -1 : 1;
      dx = -aimZ * side;
      dz = aimX * side;
    } else {
      dx /= mag;
      dz /= mag;
    }
    caster.dashDir = { x: dx, y: dz };
    caster.dashTimer = isBlink ? 0.16 : 0.26;
    caster.shadowDashActive = true;
    caster.attackLockTimer = isBlink ? 0.2 : 0.34;
    caster.scaleX = 1.38;
    caster.scaleY = 0.72;
    const count = isBlink ? 2 : 4;
    for (let i = 0; i < count; i++) {
      caster.afterimages.push({ pos: { ...caster.pos }, alpha: 0.72 - i * 0.12, movePhase: caster.movePhase });
    }
    this.spawnBurst(caster.pos, 10, 'line');
    this.audio.playAssassinDash();
  }

  private spawnDecoy(caster: FighterState, dirX: number, dirZ: number, mirrorMirage: boolean): void {
    this.decoys = this.decoys.filter((d) => d.owner !== caster.team);
    const sides = mirrorMirage ? [-1, 1] : [caster.pos.x > 0 ? -1 : 1];
    for (const side of sides) {
      const tx = Math.max(-ARENA_HALF_WIDTH + 1.4, Math.min(ARENA_HALF_WIDTH - 1.4, caster.pos.x - dirZ * side * 3.1));
      const tz = Math.max(ARENA_Z_MIN + 1.4, Math.min(ARENA_Z_MAX - 1.4, caster.pos.z + dirX * side * 3.1));
      const pos = { x: tx, y: 0, z: tz };
      resolveFighterObstacleCollisions(pos, FIGHTER_RADIUS);
      this.decoys.push({
        id: this.nextEntityId++,
        owner: caster.team,
        characterId: caster.characterId,
        pos,
        life: 0,
        maxLife: mirrorMirage ? 3.2 : 5.0,
        movePhase: caster.movePhase,
        secondaryPhase: caster.secondaryPhase,
      });
      this.spawnBurst(pos, 8, 'drop');
    }
    this.audio.playAssassinDecoy();
  }

  private spawnFrostField(caster: FighterState, aimTarget: Vec3): void {
    this.frostFields = this.frostFields.filter((f) => f.owner !== caster.team);
    const fxBonus = this.getFighterEffectBonus(caster);
    this.frostFields.push({
      id: this.nextEntityId++,
      owner: caster.team,
      pos: { x: aimTarget.x, y: 0.08, z: aimTarget.z },
      radius: 4.4 * fxBonus,
      life: 0,
      maxLife: 4.2 * fxBonus,
      tickTimer: 0.4,
    });
    this.spawnBurst({ x: aimTarget.x, y: 0.6, z: aimTarget.z }, 12, 'shard');
    this.audio.playFrost();
  }

  private triggerStaticPulse(caster: FighterState): void {
    const fxBonus = this.getFighterEffectBonus(caster);
    const radius = 6.5 * fxBonus;
    const target = caster.team === 'player' ? this.opponent : this.player;
    this.particles.push({
      pos: { x: caster.pos.x, y: 1.0, z: caster.pos.z },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.34,
      size: radius * 0.45,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    this.audio.playThunder();

    const dist = Math.hypot(target.pos.x - caster.pos.x, target.pos.z - caster.pos.z);
    if (dist <= radius + FIGHTER_RADIUS) {
      this.spawnLightningArc(
        { x: caster.pos.x, y: 1.4, z: caster.pos.z },
        { x: target.pos.x, y: 1.4, z: target.pos.z }
      );
      this.applyDamage(target, 14, false, 'PULSE');
      if (caster.team === 'player') {
        this.progressMetrics.elementalHits++;
        this.progressMetrics.chainHits++;
      }
    }

    for (const obs of ARENA_OBSTACLES) {
      if (!obs.destructible || obs.destroyed || obs.hp === undefined) continue;
      if (Math.hypot(obs.x - caster.pos.x, obs.z - caster.pos.z) <= radius + obs.radius) {
        this.spawnLightningArc(
          { x: caster.pos.x, y: 1.2, z: caster.pos.z },
          { x: obs.x, y: obs.height * 0.6, z: obs.z }
        );
        obs.hp = Math.max(0, obs.hp - 12);
        obs.hitFlashTimer = 0.14;
        if (obs.hp <= 0) {
          obs.destroyed = true;
          this.spawnCrateBreakFX({ x: obs.x, y: obs.height * 0.5, z: obs.z });
        }
      }
    }
  }

  private spawnGravityWell(
    caster: FighterState,
    aimTarget: Vec3,
    dirX: number,
    dirZ: number,
    isRepulse: boolean
  ): void {
    this.gravityWells = this.gravityWells.filter((g) => g.owner !== caster.team);
    const dist = Math.hypot(aimTarget.x - caster.pos.x, aimTarget.z - caster.pos.z);
    const placeDist = isRepulse ? 4.2 : Math.min(14.5, Math.max(5.5, dist * 0.52));
    const gx = Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, caster.pos.x + dirX * placeDist));
    const gz = Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, caster.pos.z + dirZ * placeDist));

    this.gravityWells.push({
      id: this.nextEntityId++,
      owner: caster.team,
      pos: { x: gx, y: 1.5, z: gz },
      radius: isRepulse ? 6.4 : 7.0,
      pullStrength: isRepulse ? -38.0 : 34.0,
      life: 0,
      maxLife: isRepulse ? 3.2 : 3.8,
      spinAngle: 0,
      isRepulse,
    });
    this.spawnBurst({ x: gx, y: 1.5, z: gz }, 12, 'vortex');
    this.audio.playArcanistGravity();
  }

  // ===== TALA (SHARPSHOOTER) HELPERS =====
  private spawnTripwire(caster: FighterState, aimTarget: Vec3, dirX: number, dirZ: number): void {
    this.tripwires = this.tripwires.filter((t) => t.owner !== caster.team);
    const dist = Math.hypot(aimTarget.x - caster.pos.x, aimTarget.z - caster.pos.z);
    const placeDist = Math.min(13.5, Math.max(4.5, dist * 0.48));
    const cx = Math.max(-ARENA_HALF_WIDTH + 4.2, Math.min(ARENA_HALF_WIDTH - 4.2, caster.pos.x + dirX * placeDist));
    const cz = Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, caster.pos.z + dirZ * placeDist));
    const perpX = -dirZ;
    const perpZ = dirX;
    const halfSpan = 3.85;
    this.tripwires.push({
      id: this.nextEntityId++,
      owner: caster.team,
      x1: Math.max(-ARENA_HALF_WIDTH + 0.6, Math.min(ARENA_HALF_WIDTH - 0.6, cx - perpX * halfSpan)),
      z1: Math.max(ARENA_Z_MIN + 0.6, Math.min(ARENA_Z_MAX - 0.6, cz - perpZ * halfSpan)),
      x2: Math.max(-ARENA_HALF_WIDTH + 0.6, Math.min(ARENA_HALF_WIDTH - 0.6, cx + perpX * halfSpan)),
      z2: Math.max(ARENA_Z_MIN + 0.6, Math.min(ARENA_Z_MAX - 0.6, cz + perpZ * halfSpan)),
      life: 0,
      maxLife: 7.5,
      triggered: false,
    });
    this.spawnBurst({ x: cx, y: 0.35, z: cz }, 8, 'line');
    this.audio.playBarrier();
  }

  // ===== NICO (ILLUSIONIST) HELPERS =====
  private performSwapVeil(caster: FighterState, dirX: number, dirZ: number): void {
    const owned = this.decoys.filter((d) => d.owner === caster.team && d.life < d.maxLife);
    if (owned.length > 0) {
      let closest = owned[0];
      let bestDist = Infinity;
      for (const d of owned) {
        const dd = Math.hypot(d.pos.x - caster.pos.x, d.pos.z - caster.pos.z);
        if (dd < bestDist) {
          bestDist = dd;
          closest = d;
        }
      }
      const oldPos = { ...caster.pos };
      caster.pos.x = closest.pos.x;
      caster.pos.z = closest.pos.z;
      caster.pos.y = 0;
      closest.pos.x = oldPos.x;
      closest.pos.z = oldPos.z;
      closest.pos.y = 0;
      resolveFighterObstacleCollisions(caster.pos, FIGHTER_RADIUS);
      this.spawnBurst({ x: oldPos.x, y: 1.2, z: oldPos.z }, 12, 'drop');
      this.spawnBurst({ x: caster.pos.x, y: 1.2, z: caster.pos.z }, 12, 'spark');
    } else {
      // No active decoy yet: drop one behind and blink sideways cleanly
      const oldPos = { ...caster.pos };
      const side = caster.pos.x > 0 ? -1 : 1;
      this.decoys.push({
        id: this.nextEntityId++,
        owner: caster.team,
        characterId: caster.characterId,
        pos: { x: oldPos.x, y: 0, z: oldPos.z },
        life: 0,
        maxLife: 4.5,
        movePhase: caster.movePhase,
        secondaryPhase: caster.secondaryPhase,
      });
      const pad = FIGHTER_RADIUS + 0.4;
      caster.pos.x = Math.max(-ARENA_HALF_WIDTH + pad, Math.min(ARENA_HALF_WIDTH - pad, caster.pos.x - dirZ * side * 5.2));
      caster.pos.z = Math.max(ARENA_Z_MIN + pad, Math.min(ARENA_Z_MAX - pad, caster.pos.z + dirX * side * 3.0));
      caster.pos.y = 0;
      resolveFighterObstacleCollisions(caster.pos, FIGHTER_RADIUS);
      this.spawnBurst({ x: oldPos.x, y: 1.2, z: oldPos.z }, 10, 'drop');
      this.spawnBurst({ x: caster.pos.x, y: 1.2, z: caster.pos.z }, 10, 'spark');
    }
    caster.swapVulnerableTimer = 0.22;
    caster.afterimages.push({ pos: { ...caster.pos }, alpha: 0.72, movePhase: caster.movePhase });
    this.audio.playAssassinDash();
  }

  private spawnMirageCurtain(caster: FighterState, dirX: number, dirZ: number): void {
    this.mirageCurtains = this.mirageCurtains.filter((c) => c.owner !== caster.team);
    const wx = Math.max(-ARENA_HALF_WIDTH + 3.6, Math.min(ARENA_HALF_WIDTH - 3.6, caster.pos.x + dirX * 4.2));
    const wz = Math.max(ARENA_Z_MIN + 2.8, Math.min(ARENA_Z_MAX - 2.8, caster.pos.z + dirZ * 4.2));
    this.mirageCurtains.push({
      id: this.nextEntityId++,
      owner: caster.team,
      x: wx,
      z: wz,
      nx: dirX,
      nz: dirZ,
      halfWidth: 3.55,
      height: 3.9,
      life: 0,
      maxLife: 4.5,
    });
    this.spawnBurst({ x: wx, y: 1.6, z: wz }, 12, 'line');
    this.audio.playAssassinDecoy();
  }

  // ===== SABEL (CHRONOMANCER) HELPERS =====
  private triggerHastePulse(caster: FighterState): void {
    caster.hasteTimer = 4.0;
    this.particles.push({
      pos: { x: caster.pos.x, y: 0.35, z: caster.pos.z },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.45,
      size: 1.15,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    this.spawnBurst(caster.pos, 10, 'line');
    for (const p of this.projectiles) {
      if (p.owner !== caster.team || p.remainingPower <= 0.1 || p.hasted) continue;
      const dist = Math.hypot(p.pos.x - caster.pos.x, p.pos.z - caster.pos.z);
      if (dist <= 11.5) {
        p.vel.x *= 1.45;
        p.vel.y *= 1.45;
        p.vel.z *= 1.45;
        p.speed *= 1.45;
        p.hasted = true;
        this.spawnBurst(p.pos, 5, 'spark');
      }
    }
    this.audio.playArcanistSplit();
  }

  private spawnStasisSeal(caster: FighterState, aimTarget: Vec3, dirX: number, dirZ: number): void {
    this.stasisSeals = this.stasisSeals.filter((s) => s.owner !== caster.team);
    const dist = Math.hypot(aimTarget.x - caster.pos.x, aimTarget.z - caster.pos.z);
    const placeDist = Math.min(8.5, Math.max(3.6, dist * 0.36));
    const sx = Math.max(-ARENA_HALF_WIDTH + 2.8, Math.min(ARENA_HALF_WIDTH - 2.8, caster.pos.x + dirX * placeDist));
    const sz = Math.max(ARENA_Z_MIN + 2.8, Math.min(ARENA_Z_MAX - 2.8, caster.pos.z + dirZ * placeDist));
    this.stasisSeals.push({
      id: this.nextEntityId++,
      owner: caster.team,
      pos: { x: sx, y: 1.45, z: sz },
      radius: 3.4,
      life: 0,
      maxLife: 3.5,
      caughtProjectileId: null,
      holdTimer: 0,
      spinAngle: 0,
    });
    this.spawnBurst({ x: sx, y: 1.45, z: sz }, 10, 'vortex');
    this.audio.playArcanistGravity();
  }

  private spawnTemporalEcho(caster: FighterState, aimTarget: Vec3): void {
    const saved = caster.lastFreehandCast;
    const rawPoints = saved
      ? saved.rawPoints.map((pt) => ({ x: pt.x, y: pt.y }))
      : Array.from({ length: 14 }, (_, i) => ({
          x: 60 + i * 10,
          y: 130 + Math.sin((i / 13) * Math.PI * 2) * 32,
        }));
    const originPos = saved ? { ...saved.originPos } : { x: caster.pos.x, y: caster.pos.y + 1.5, z: caster.pos.z };
    this.echoReplays.push({
      id: this.nextEntityId++,
      owner: caster.team,
      originPos,
      targetPos: { ...aimTarget },
      rawPoints,
      canvasWidth: saved?.canvasWidth ?? 260,
      canvasHeight: saved?.canvasHeight ?? 260,
      inkCost: saved ? Math.max(10, Math.round(saved.inkCost * 0.68)) : 16,
      delay: 0.28,
      maxDelay: 0.28,
    });
    this.spawnBurst(originPos, 8, 'spark');
    this.audio.playArcanistPierce();
  }

  private triggerBorrowedTime(caster: FighterState): void {
    if (caster.characterId !== 'chronomancer') return;
    let trimmed = false;
    if (caster.skillCooldowns.skill1 > 0) {
      caster.skillCooldowns.skill1 = Math.max(0, caster.skillCooldowns.skill1 - 1.2);
      trimmed = true;
    }
    if (caster.skillCooldowns.skill2 > 0) {
      caster.skillCooldowns.skill2 = Math.max(0, caster.skillCooldowns.skill2 - 1.2);
      trimmed = true;
    }
    if (caster.skillCooldowns.skill3 > 0) {
      caster.skillCooldowns.skill3 = Math.max(0, caster.skillCooldowns.skill3 - 1.2);
      trimmed = true;
    }
    if (caster.ultimateCooldown > 0) {
      caster.ultimateCooldown = Math.max(0, caster.ultimateCooldown - 1.5);
      trimmed = true;
    }
    if (trimmed) {
      this.spawnFloatingText(
        { x: caster.pos.x, y: caster.pos.y + 2.95, z: caster.pos.z },
        '-1.2s CD',
        false,
        0.92
      );
      this.particles.push({
        pos: { x: caster.pos.x, y: 0.25, z: caster.pos.z },
        vel: { x: 0, y: 0, z: 0 },
        life: 0,
        maxLife: 0.35,
        size: 0.75,
        kind: 'ring',
        angle: 0,
        length: 0,
      });
    }
  }

  // ===== RAMON (SUMMONER) HELPERS =====
  private getLivingInkBonus(caster: FighterState): { lifeMult: number; hpMult: number; scale: number } {
    if (caster.characterId === 'summoner') {
      return { lifeMult: 1.25, hpMult: 1.2, scale: caster.lastStrokeWeight };
    }
    return { lifeMult: 1, hpMult: 1, scale: 1 };
  }

  private spawnInkHound(caster: FighterState, dirX: number, dirZ: number): void {
    this.constructs = this.constructs.filter((c) => !(c.owner === caster.team && c.kind === 'hound'));
    const b = this.getLivingInkBonus(caster);
    const pos = {
      x: Math.max(-ARENA_HALF_WIDTH + 1.5, Math.min(ARENA_HALF_WIDTH - 1.5, caster.pos.x + dirX * 1.9)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 1.5, Math.min(ARENA_Z_MAX - 1.5, caster.pos.z + dirZ * 1.9)),
    };
    resolveFighterObstacleCollisions(pos, 0.55);
    const hp = Math.round(24 * b.hpMult);
    this.constructs.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'hound',
      pos,
      vel: { x: dirX * 8, y: 0, z: dirZ * 8 },
      hp,
      maxHp: hp,
      radius: 0.65 * b.scale,
      height: 0.95 * b.scale,
      speed: 11.2,
      damage: Math.round(15 * (0.94 + (b.scale - 0.88) * 0.3)),
      life: 0,
      maxLife: 6.0 * b.lifeMult,
      attackTimer: 0,
      hitFlashTimer: 0,
      animPhase: 0,
      orbitAngle: 0,
      strokeScale: b.scale,
    });
    this.spawnBurst(pos, 10, 'drop');
    this.audio.playCast(20, true);
  }

  private spawnTurretGlyph(caster: FighterState, dirX: number, dirZ: number): void {
    this.constructs = this.constructs.filter((c) => !(c.owner === caster.team && c.kind === 'turret'));
    const b = this.getLivingInkBonus(caster);
    const pos = {
      x: Math.max(-ARENA_HALF_WIDTH + 1.8, Math.min(ARENA_HALF_WIDTH - 1.8, caster.pos.x + dirX * 2.6)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 1.8, Math.min(ARENA_Z_MAX - 1.8, caster.pos.z + dirZ * 2.6)),
    };
    resolveFighterObstacleCollisions(pos, 0.65);
    const hp = Math.round(30 * b.hpMult);
    this.constructs.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'turret',
      pos,
      vel: { x: 0, y: 0, z: 0 },
      hp,
      maxHp: hp,
      radius: 0.72 * b.scale,
      height: 1.55 * b.scale,
      speed: 0,
      damage: 8,
      life: 0,
      maxLife: 8.0 * b.lifeMult,
      attackTimer: 0.85,
      hitFlashTimer: 0,
      animPhase: 0,
      orbitAngle: 0,
      strokeScale: b.scale,
    });
    this.spawnBurst({ x: pos.x, y: 1.0, z: pos.z }, 10, 'spark');
    this.audio.playBarrier();
  }

  private spawnPackWisps(caster: FighterState, dirX: number, dirZ: number): void {
    this.constructs = this.constructs.filter((c) => !(c.owner === caster.team && c.kind === 'wisp'));
    const b = this.getLivingInkBonus(caster);
    const hp = Math.round(14 * b.hpMult);
    for (const side of [-1, 1]) {
      const pos = {
        x: Math.max(-ARENA_HALF_WIDTH + 1.4, Math.min(ARENA_HALF_WIDTH - 1.4, caster.pos.x - dirZ * side * 2.1)),
        y: 1.45,
        z: Math.max(ARENA_Z_MIN + 1.4, Math.min(ARENA_Z_MAX - 1.4, caster.pos.z + dirX * side * 2.1)),
      };
      this.constructs.push({
        id: this.nextEntityId++,
        owner: caster.team,
        kind: 'wisp',
        pos,
        vel: { x: 0, y: 0, z: 0 },
        hp,
        maxHp: hp,
        radius: 0.52 * b.scale,
        height: 0.9,
        speed: 9.2,
        damage: 9,
        life: 0,
        maxLife: 6.5 * b.lifeMult,
        attackTimer: 0,
        hitFlashTimer: 0,
        animPhase: side > 0 ? 0 : Math.PI,
        orbitAngle: side > 0 ? 0 : Math.PI,
        strokeScale: b.scale,
      });
      this.spawnBurst(pos, 6, 'spark');
    }
    this.audio.playAssassinDecoy();
  }

  private spawnMonolithTitan(caster: FighterState, dirX: number, dirZ: number): void {
    this.constructs = this.constructs.filter((c) => !(c.owner === caster.team && c.kind === 'titan'));
    const b = this.getLivingInkBonus(caster);
    const pos = {
      x: Math.max(-ARENA_HALF_WIDTH + 2.4, Math.min(ARENA_HALF_WIDTH - 2.4, caster.pos.x + dirX * 2.5)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 2.4, Math.min(ARENA_Z_MAX - 2.4, caster.pos.z + dirZ * 2.5)),
    };
    const hp = Math.round(125 * b.hpMult);
    this.constructs.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'titan',
      pos,
      vel: { x: dirX * 4.2, y: 0, z: dirZ * 4.2 },
      hp,
      maxHp: hp,
      radius: 1.48 * Math.min(1.15, b.scale),
      height: 3.35 * Math.min(1.15, b.scale),
      speed: 4.2,
      damage: 28,
      life: 0,
      maxLife: 10.0 * b.lifeMult,
      attackTimer: 0,
      hitFlashTimer: 0,
      animPhase: 0,
      orbitAngle: 0,
      strokeScale: b.scale,
    });
    this.spawnBurst({ x: pos.x, y: 1.6, z: pos.z }, 18, 'drop');
    this.particles.push({
      pos: { x: pos.x, y: 0.2, z: pos.z },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.55,
      size: 1.6,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
  }

  public executeUltimate(team: FighterTeam): boolean {
    const caster = team === 'player' ? this.player : this.opponent;
    const target = team === 'player' ? this.opponent : this.player;
    const ultId = caster.ultimateVariation;
    const ultDef = getUltimateVariationDef(caster.characterId, ultId);
    if (CHARACTERS[caster.characterId].abilityStatus === 'planned' || ultDef.planned) {
      if (team === 'player') {
        this.spawnFloatingText(
          { x: caster.pos.x, y: caster.pos.y + 3.0, z: caster.pos.z },
          'ULT PLANNED',
          false,
          0.95
        );
      }
      return false;
    }
    const cost = this.getFighterUltInkCost(caster);

    if (caster.ultimateCharge < MAX_ULT_CHARGE) return false;
    if (caster.ultimateCooldown > 0 || caster.attackLockTimer > 0) return false;
    if (caster.ink < cost) {
      if (team === 'player') this.audio.playLowInkWarning();
      this.spawnFloatingText(
        { x: caster.pos.x, y: caster.pos.y + 3.0, z: caster.pos.z },
        `NEED ${cost} INK`,
        false,
        0.95
      );
      return false;
    }

    caster.ink = Math.max(0, caster.ink - cost);
    caster.inkRegenTimer = this.getFighterInkRegenDelay(caster);
    caster.ultimateCharge = 0;
    caster.ultimateCooldown = ultDef.cooldown;
    caster.castAnimTimer = 0.4;
    if (team === 'player') {
      this.stats.playerSpecialsUsed++;
      this.progressMetrics.abilitiesUsed++;
      this.progressMetrics.ultimatesUsed = (this.progressMetrics.ultimatesUsed ?? 0) + 1;
    }

    this.announceSkill(caster, `${ultDef.name.toUpperCase()}!`);
    this.audio.playUltimate(caster.characterId);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);

    if (ultId === 'iron_citadel' || ultId === 'aegis_dome') {
      const mobile = ultId === 'aegis_dome';
      this.barriers = this.barriers.filter(
        (b) => !(b.owner === team && (b.kind === 'iron_citadel' || b.kind === 'aegis_dome'))
      );
      caster.citadelTimer = mobile ? 4.2 : 5.5;
      caster.citadelMobile = mobile;
      this.barriers.push({
        id: this.nextEntityId++,
        owner: team,
        kind: mobile ? 'aegis_dome' : 'iron_citadel',
        x: caster.pos.x,
        z: caster.pos.z,
        nx: 0,
        nz: 1,
        halfWidth: mobile ? 2.2 : 3.4,
        height: mobile ? 3.2 : 4.0,
        radius: mobile ? 2.2 : 3.4,
        hp: mobile ? 95 : 140,
        maxHp: mobile ? 95 : 140,
        life: 0,
        maxLife: mobile ? 4.2 : 5.5,
        hitFlashTimer: 0,
      });
      this.spawnBurst(caster.pos, 18, 'spark');
    } else if (ultId === 'shadow_assault' || ultId === 'eclipse_flurry') {
      const offsets =
        ultId === 'eclipse_flurry'
          ? [
              { right: -2.6, fwd: 0.6, y: 1.5 },
              { right: 2.6, fwd: 0.6, y: 1.5 },
              { right: 0.0, fwd: 2.4, y: 1.8 },
            ]
          : [
              { right: -4.2, fwd: -0.5, y: 1.5 },
              { right: 4.2, fwd: 0.4, y: 1.5 },
              { right: -2.4, fwd: 2.2, y: 2.2 },
              { right: 0.0, fwd: 3.4, y: 1.4 },
            ];
      offsets.forEach((off, idx) => {
        this.scheduledStrikes.push({
          owner: team,
          delay: idx * 0.19,
          offsetRight: off.right,
          offsetFwd: off.fwd,
          offsetY: off.y,
          power: ultId === 'eclipse_flurry' ? 15 : 16,
        });
      });
    } else if (ultId === 'elemental_storm' || ultId === 'tempest_ring') {
      const isRing = ultId === 'tempest_ring';
      const fxBonus = this.getFighterEffectBonus(caster);
      this.storms.push({
        id: this.nextEntityId++,
        owner: team,
        pos: { x: target.pos.x, y: 0.1, z: target.pos.z },
        radius: (isRing ? 4.2 : 5.8) * fxBonus,
        life: 0,
        maxLife: isRing ? 1.8 : 3.2,
        telegraphDuration: isRing ? 0.25 : 0.55,
        pulseTimer: isRing ? 0.25 : 0.55,
        pulseInterval: isRing ? 0.5 : 0.65,
        effectBonus: fxBonus,
        spinAngle: 0,
      });
    } else if (ultId === 'void_singularity') {
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const gx = Math.max(-ARENA_HALF_WIDTH + 3, Math.min(ARENA_HALF_WIDTH - 3, caster.pos.x + (dx / hLen) * Math.min(13, hLen * 0.5)));
      const gz = Math.max(ARENA_Z_MIN + 3, Math.min(ARENA_Z_MAX - 3, caster.pos.z + (dz / hLen) * Math.min(13, hLen * 0.5)));
      this.gravityWells.push({
        id: this.nextEntityId++,
        owner: team,
        pos: { x: gx, y: 1.5, z: gz },
        radius: 8.6,
        pullStrength: 46.0,
        life: 0,
        maxLife: 4.8,
        spinAngle: 0,
        chipPower: true,
      });
      this.spawnBurst({ x: gx, y: 1.5, z: gz }, 18, 'vortex');
    } else if (ultId === 'arcane_cataclysm') {
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const spawnPos: Vec3 = {
        x: caster.pos.x + (dx / hLen) * 1.9,
        y: 1.85,
        z: caster.pos.z + (dz / hLen) * 1.9,
      };
      const tdy = target.pos.y + 1.35 - spawnPos.y;
      const dLen = Math.max(1e-4, Math.hypot(dx, tdy, dz));
      const speed = BASE_PROJECTILE_SPEED * 0.42;

      this.projectiles.push({
        id: this.nextEntityId++,
        owner: team,
        characterId: caster.characterId,
        pos: { ...spawnPos },
        prevPos: { ...spawnPos },
        originPos: { ...spawnPos },
        vel: { x: (dx / dLen) * speed, y: (tdy / dLen) * speed, z: (dz / dLen) * speed },
        stroke: {
          points: buildGlyphPoints('cataclysm'),
          halfWidth: 1.9,
          halfHeight: 1.9,
          hitRadius: 2.35,
          canonicalLength: 72,
        },
        originalPower: 72,
        remainingPower: 72,
        inkCost: cost,
        hitRadius: 2.35,
        speed,
        damageMultiplier: 1.05,
        clashPowerMultiplier: 1.75,
        specialType: 'circle',
        skillId: 'arcane_cataclysm',
        isOrdinary: false,
        age: 0,
        maxAge: 5.5,
        isEcho: false,
        pierceFreeClashUsed: false,
        piercesLeft: 0,
        isExplosive: true,
        explosiveRadius: 4.5,
        isFrost: false,
        frostDuration: 0,
        isThunder: false,
        chainRange: 0,
        isCataclysm: true,
        isSeeking: false,
        seekTurnRate: 0,
        splitPending: false,
        splitTimer: 0,
        splitSpread: 0,
        rotationAngle: 0,
        trail: [{ ...spawnPos }],
      });
      this.spawnBurst(spawnPos, 18, 'drop');
    } else if (ultId === 'starfall_shot') {
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const dirX = dx / hLen;
      const dirZ = dz / hLen;
      this.starfallBeams.push({
        id: this.nextEntityId++,
        owner: team,
        origin: { x: caster.pos.x + dirX * 1.1, y: caster.pos.y + 1.45, z: caster.pos.z + dirZ * 1.1 },
        dirX,
        dirZ,
        maxLength: 52,
        actualLength: 52,
        telegraphTimer: 0.42,
        telegraphMax: 0.42,
        activeTimer: 0.34,
        activeMax: 0.34,
        fired: false,
      });
      this.audio.playThunder();
    } else if (ultId === 'grand_masquerade') {
      this.decoys = this.decoys.filter((d) => d.owner !== team);
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      const rx = fz;
      const rz = -fx;
      const offsets: Array<[number, number]> = [
        [-3.2, 0.8],
        [3.2, 0.8],
        [0, 2.8],
      ];
      for (const [ox, ofw] of offsets) {
        const pos = {
          x: Math.max(-ARENA_HALF_WIDTH + 1.4, Math.min(ARENA_HALF_WIDTH - 1.4, caster.pos.x + rx * ox + fx * ofw)),
          y: 0,
          z: Math.max(ARENA_Z_MIN + 1.4, Math.min(ARENA_Z_MAX - 1.4, caster.pos.z + rz * ox + fz * ofw)),
        };
        resolveFighterObstacleCollisions(pos, FIGHTER_RADIUS);
        this.decoys.push({
          id: this.nextEntityId++,
          owner: team,
          characterId: caster.characterId,
          pos,
          life: 0,
          maxLife: 6.5,
          movePhase: caster.movePhase,
          secondaryPhase: caster.secondaryPhase,
        });
        this.spawnBurst({ x: pos.x, y: 1.2, z: pos.z }, 8, 'spark');
      }
      caster.masqueradeCharges = 3;
      caster.masqueradeTimer = 7.0;
      this.audio.playAssassinDecoy();
    } else if (ultId === 'rewind_clock') {
      const targetTime = this.matchTime - 3.0;
      let sample = caster.timeHistory[0];
      for (const s of caster.timeHistory) {
        if (s.t <= targetTime) sample = s;
        else break;
      }
      const destPos = sample ? { ...sample.pos } : { ...caster.pos };
      const destInk = sample ? Math.max(caster.ink, Math.min(MAX_INK, sample.ink)) : caster.ink;
      this.rewindTelegraphs.push({
        id: this.nextEntityId++,
        owner: team,
        targetPos: destPos,
        targetInk: destInk,
        timer: 0.32,
        maxTimer: 0.32,
      });
      this.spawnBurst(destPos, 12, 'vortex');
      this.audio.playArcanistGravity();
    } else if (ultId === 'monolith_titan') {
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      this.spawnMonolithTitan(caster, dx / hLen, dz / hLen);
    } else if (ultId === 'monsoon_tempest') {
      // Amihan: Tempest — large moving storm disrupting enemy attacks
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      this.spawnWindZone(caster, 'tempest', target.pos, dx / hLen, dz / hLen);
    } else if (ultId === 'breaker_charge') {
      // Bayani: Last Stand — strong damage resistance + powerful counterattack
      this.triggerLastStand(caster, target);
    } else if (ultId === 'crescendo') {
      // Lira: Grand Crescendo — 4 expanding sound waves in succession
      this.triggerGrandCrescendo(caster);
    } else if (ultId === 'siege_barrage') {
      // Datu: Checkmate — network of 4 temporary control zones
      this.triggerCheckmate(caster, target);
    } else if (ultId === 'spirit_chorus') {
      // Diwa: Ancestral Gathering — 2 wisps + 2 guardian spirits
      this.triggerAncestralGathering(caster);
    } else if (ultId === 'maelstrom_surge') {
      // Agos: Tidal Collapse — massive advancing damaging wave
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      this.spawnTidalCollapse(caster, dx / hLen, dz / hLen);
    } else if (ultId === 'clockwork_barrage') {
      // Lakan: War Machine — large advancing automated mechanism
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      this.spawnWarMachine(caster, dx / hLen, dz / hLen);
    } else if (ultId === 'magnum_opus') {
      // Talaia: Grand Reaction — corrosion + droplet shower + delayed core blast
      this.triggerGrandReaction(caster, target.pos);
    } else if (ultId === 'endless_slumber') {
      // Hiraya: Dreamscape — distorts opponent's view of projectiles & creates multiple false attack indicators
      const emp = caster.reverieTimer > 0 && caster.passiveVariation === 'lucid_drift';
      if (emp) caster.reverieTimer = 0;
      target.dreamscapeTimer = emp ? 6.2 : 5.0;
      target.slowTimer = Math.max(target.slowTimer, 1.8);
      const count = emp ? 6 : 5;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 2.0 + Math.random() * 5.0;
        const ix = Math.max(-ARENA_HALF_WIDTH + 2, Math.min(ARENA_HALF_WIDTH - 2, target.pos.x + Math.cos(ang) * dist));
        const iz = Math.max(ARENA_Z_MIN + 2, Math.min(ARENA_Z_MAX - 2, target.pos.z + Math.sin(ang) * dist));
        this.falseIndicators.push({
          id: this.nextEntityId++,
          owner: team,
          pos: { x: ix, y: 0.12, z: iz },
          dirX: Math.cos(ang + Math.PI),
          dirZ: Math.sin(ang + Math.PI),
          radius: i % 2 === 0 ? 2.4 : 0.9,
          life: 0,
          maxLife: 1.6 + (i % 3) * 0.55,
          kind: i % 2 === 0 ? 'circle' : 'line',
        });
      }
      this.spawnBurst(target.pos, 18, 'vortex');
      this.audio.playAssassinDecoy();
    } else if (ultId === 'lucid_eclipse') {
      // Hiraya alt: twin drifting dream snares + wide slowing haze
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      this.spawnFrostField(caster, { x: target.pos.x - fz * 2.2, y: 0, z: target.pos.z + fx * 2.2 });
      this.spawnFrostField(caster, { x: target.pos.x + fz * 2.2, y: 0, z: target.pos.z - fx * 2.2 });
      target.slowTimer = Math.max(target.slowTimer, 3.8);
      target.attackLockTimer = Math.max(target.attackLockTimer, 0.35);
      this.spawnBurst(target.pos, 20, 'vortex');
    } else if (ultId === 'noon_zenith') {
      // Sinag: Solar Break — large radiant blast with a wide impact zone after a brief mark
      this.solarBreaks.push({
        id: this.nextEntityId++,
        owner: team,
        pos: { x: target.pos.x, y: 0.1, z: target.pos.z },
        radius: 5.8,
        telegraphTimer: 0.55,
        telegraphMax: 0.55,
        activeTimer: 0.42,
        activeMax: 0.42,
        detonated: false,
      });
      this.audio.playThunder();
    } else if (ultId === 'solar_corona') {
      // Sinag alt: massive radial sunburst clearing nearby shots & pushing foe
      this.spawnResonanceRing(caster);
      for (const p of this.projectiles) {
        if (p.owner !== team && !p.isCataclysm && Math.hypot(p.pos.x - caster.pos.x, p.pos.z - caster.pos.z) <= 8.5) {
          p.remainingPower = 0;
          this.spawnBurst(p.pos, 5, 'spark');
        }
      }
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const dist = Math.max(1e-3, Math.hypot(dx, dz));
      if (dist <= 9.5) {
        this.applyDamage(target, 22, false, 'CORONA!', { dirX: dx / dist, dirZ: dz / dist, heavy: true, knockbackMult: 1.75 });
      }
      this.particles.push({ pos: { x: caster.pos.x, y: 0.9, z: caster.pos.z }, vel: { x: 0, y: 0, z: 0 }, life: 0, maxLife: 0.5, size: 6.2, kind: 'ring', angle: 0, length: 0 });
      this.audio.playHeavyImpact();
    } else if (ultId === 'celestial_alignment') {
      // Bituin: Celestial Formation — large linked constellation of 6 star projectiles firing in sequence
      const groupId = this.nextEntityId++;
      for (let i = 0; i < 6; i++) {
        this.orbitStars.push({
          id: this.nextEntityId++,
          owner: team,
          kind: 'formation',
          angle: (i * Math.PI * 2) / 6,
          orbitRadius: 3.1,
          orbitHeight: 2.9,
          launchTimer: 0.45 + i * 0.28,
          life: 0,
          maxLife: 4.5,
          hp: 10,
          hitFlashTimer: 0,
          groupId,
        });
      }
      this.spawnBurst(caster.pos, 18, 'spark');
      this.audio.playBarrier();
    } else if (ultId === 'supernova_grid') {
      // Bituin alt: 3 explosive star meteors across the rival's lane
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      const rx = -fz;
      const rz = fx;
      [-3.4, 0, 3.4].forEach((lat, idx) => {
        const sp: Vec3 = { x: caster.pos.x + rx * lat + fx * 1.6, y: 4.5 + idx * 0.4, z: caster.pos.z + rz * lat + fz * 1.6 };
        const aim: Vec3 = { x: target.pos.x + rx * lat * 0.55, y: target.pos.y + 1.0, z: target.pos.z + rz * lat * 0.55 };
        const adx = aim.x - sp.x;
        const ady = aim.y - sp.y;
        const adz = aim.z - sp.z;
        const alen = Math.max(1e-4, Math.hypot(adx, ady, adz));
        const spd = 27.0;
        const pwr = 21;
        this.projectiles.push({
          id: this.nextEntityId++,
          owner: team,
          characterId: caster.characterId,
          pos: { ...sp },
          prevPos: { ...sp },
          originPos: { ...sp },
          vel: { x: (adx / alen) * spd, y: (ady / alen) * spd, z: (adz / alen) * spd },
          stroke: { points: buildGlyphPoints('blade'), halfWidth: 0.72, halfHeight: 0.72, hitRadius: 1.0, canonicalLength: pwr },
          originalPower: pwr,
          remainingPower: pwr,
          inkCost: 0,
          hitRadius: 1.0,
          speed: spd,
          damageMultiplier: 1.0,
          clashPowerMultiplier: 1.25,
          specialType: 'diamond',
          skillId: ultId,
          isOrdinary: false,
          age: 0,
          maxAge: 4.0,
          isEcho: idx > 0,
          pierceFreeClashUsed: false,
          piercesLeft: 0,
          isExplosive: true,
          explosiveRadius: 3.2,
          isFrost: false,
          frostDuration: 0,
          isThunder: false,
          chainRange: 0,
          isCataclysm: false,
          isSeeking: false,
          seekTurnRate: 0,
          splitPending: false,
          splitTimer: 0,
          splitSpread: 0,
          isStarShot: true,
          rotationAngle: 0,
          trail: [{ ...sp }],
        });
      });
      this.spawnBurst(caster.pos, 14, 'spark');
    } else if (ultId === 'wildcard') {
      // Kislap: Chaos Circuit — creates 3 moving markers & rapidly blinks Kislap between them
      this.chaosMarkers = this.chaosMarkers.filter((m) => m.owner !== team);
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3;
        const mx = Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, target.pos.x * 0.5 + caster.pos.x * 0.5 + Math.cos(ang) * 5.2));
        const mz = Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, target.pos.z * 0.5 + caster.pos.z * 0.5 + Math.sin(ang) * 5.2));
        this.chaosMarkers.push({
          id: this.nextEntityId++,
          owner: team,
          pos: { x: mx, y: 0.14, z: mz },
          vel: { x: Math.cos(ang + 1.2) * 5.8, y: Math.sin(ang + 1.2) * 5.8 },
          orbitAngle: ang,
          life: 0,
          maxLife: 2.2,
        });
      }
      caster.chaosCircuitTimer = 1.8;
      caster.chaosCircuitStepTimer = 0.08;
      caster.chaosCircuitHopsLeft = 4;
      this.spawnBurst(caster.pos, 14, 'spark');
      this.audio.playDash();
    } else if (ultId === 'jackpot_chaos') {
      // Kislap alt: 4 rapid bouncing bombs + snap trap
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      const baseAngle = Math.atan2(fz, fx);
      for (let i = 0; i < 4; i++) {
        const ang = baseAngle + (i - 1.5) * 0.34;
        const dirX = Math.cos(ang);
        const dirZ = Math.sin(ang);
        const sp: Vec3 = { x: caster.pos.x + dirX * 1.4, y: caster.pos.y + 1.35, z: caster.pos.z + dirZ * 1.4 };
        const spd = 28.0 + (i % 2) * 3.0;
        const pwr = 14;
        this.projectiles.push({
          id: this.nextEntityId++,
          owner: team,
          characterId: caster.characterId,
          pos: { ...sp },
          prevPos: { ...sp },
          originPos: { ...sp },
          vel: { x: dirX * spd, y: 0.08 * spd, z: dirZ * spd },
          stroke: { points: buildGlyphPoints('cataclysm'), halfWidth: 0.56, halfHeight: 0.56, hitRadius: 0.82, canonicalLength: pwr },
          originalPower: pwr,
          remainingPower: pwr,
          inkCost: 0,
          hitRadius: 0.82,
          speed: spd,
          damageMultiplier: 1.0,
          clashPowerMultiplier: 1.05,
          specialType: 'circle',
          skillId: ultId,
          isOrdinary: false,
          age: 0,
          maxAge: 4.2,
          isEcho: i > 0,
          pierceFreeClashUsed: false,
          piercesLeft: 0,
          isExplosive: i % 2 === 0,
          explosiveRadius: 2.0,
          isFrost: false,
          frostDuration: 0,
          isThunder: false,
          chainRange: 0,
          isCataclysm: false,
          isSeeking: false,
          seekTurnRate: 0,
          splitPending: false,
          splitTimer: 0,
          splitSpread: 0,
          bouncesLeft: 3,
          rotationAngle: 0,
          trail: [{ ...sp }],
        });
      }
      this.spawnInkMine(caster, target.pos, fx, fz);
      this.spawnBurst(caster.pos, 14, 'spark');
    } else if (ultId === 'meteor_volley') {
      // Tala alt: Pinpoint Barrage — 3 rapid converging needle shots
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      const rx = -fz;
      const rz = fx;
      [-2.2, 0, 2.2].forEach((lat, idx) => {
        const sp: Vec3 = { x: caster.pos.x + rx * lat + fx * 1.2, y: caster.pos.y + 1.5, z: caster.pos.z + rz * lat + fz * 1.2 };
        const adx = target.pos.x - sp.x;
        const ady = target.pos.y + 1.2 - sp.y;
        const adz = target.pos.z - sp.z;
        const alen = Math.max(1e-4, Math.hypot(adx, ady, adz));
        const spd = 44.0;
        this.projectiles.push({
          id: this.nextEntityId++,
          owner: team,
          characterId: caster.characterId,
          pos: { ...sp },
          prevPos: { ...sp },
          originPos: { ...sp },
          vel: { x: (adx / alen) * spd, y: (ady / alen) * spd, z: (adz / alen) * spd },
          stroke: { points: buildGlyphPoints('blade'), halfWidth: 0.34, halfHeight: 0.34, hitRadius: 0.65, canonicalLength: 18 },
          originalPower: 18,
          remainingPower: 18,
          inkCost: 0,
          hitRadius: 0.65,
          speed: spd,
          damageMultiplier: 1.05,
          clashPowerMultiplier: 1.1,
          specialType: 'diamond',
          skillId: 'meteor_volley',
          isOrdinary: false,
          age: 0,
          maxAge: 3.0,
          isEcho: idx > 0,
          pierceFreeClashUsed: false,
          piercesLeft: 1,
          isExplosive: false,
          explosiveRadius: 0,
          isFrost: false,
          frostDuration: 0,
          isThunder: false,
          chainRange: 0,
          isCataclysm: false,
          isSeeking: false,
          seekTurnRate: 0,
          splitPending: false,
          splitTimer: 0,
          splitSpread: 0,
          isPinpoint: true,
          rotationAngle: 0,
          trail: [{ ...sp }],
        });
      });
    } else if (ultId === 'phantom_parade') {
      // Nico alt: 3 flanking decoys + crossing phantom bolts
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      this.spawnDecoy(caster, fx, fz, true);
      this.spawnDecoy(caster, -fz, fx, false);
      caster.masqueradeCharges = 2;
      caster.masqueradeTimer = 5.5;
      [-0.35, 0, 0.35].forEach((offset, idx) => {
        const ang = Math.atan2(fz, fx) + offset;
        const dirX = Math.cos(ang);
        const dirZ = Math.sin(ang);
        const sp: Vec3 = { x: caster.pos.x + dirX * 1.4, y: caster.pos.y + 1.35, z: caster.pos.z + dirZ * 1.4 };
        const spd = 29.0;
        this.projectiles.push({
          id: this.nextEntityId++,
          owner: team,
          characterId: caster.characterId,
          pos: { ...sp },
          prevPos: { ...sp },
          originPos: { ...sp },
          vel: { x: dirX * spd, y: 0, z: dirZ * spd },
          stroke: { points: buildGlyphPoints('blade'), halfWidth: 0.48, halfHeight: 0.48, hitRadius: 0.72, canonicalLength: 14 },
          originalPower: 14,
          remainingPower: 14,
          inkCost: 0,
          hitRadius: 0.72,
          speed: spd,
          damageMultiplier: 0.95,
          clashPowerMultiplier: 0.95,
          specialType: 'diamond',
          skillId: 'phantom_parade',
          isOrdinary: false,
          age: 0,
          maxAge: 3.5,
          isEcho: idx > 0,
          pierceFreeClashUsed: false,
          piercesLeft: 0,
          isExplosive: false,
          explosiveRadius: 0,
          isFrost: false,
          frostDuration: 0,
          isThunder: false,
          chainRange: 0,
          isCataclysm: false,
          isSeeking: true,
          seekTurnRate: 1.1,
          splitPending: false,
          splitTimer: 0,
          splitSpread: 0,
          rotationAngle: 0,
          trail: [{ ...sp }],
        });
      });
    } else if (ultId === 'time_dilation') {
      // Sabel alt: extended Haste + wide stasis seal + slow
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      this.triggerHastePulse(caster);
      caster.hasteTimer = Math.max(caster.hasteTimer, 5.5);
      this.spawnStasisSeal(caster, { x: (caster.pos.x + target.pos.x) * 0.5, y: 1.2, z: (caster.pos.z + target.pos.z) * 0.5 }, dx / hLen, dz / hLen);
      target.slowTimer = Math.max(target.slowTimer, 3.6);
      this.spawnBurst(caster.pos, 14, 'vortex');
    } else if (ultId === 'ink_legion') {
      // Ramon alt: 2 ink hounds + 2 wisps
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      this.spawnInkHound(caster, fx, fz);
      this.spawnInkHound(caster, fx * 0.9 - fz * 0.35, fz * 0.9 + fx * 0.35);
      this.spawnPackWisps(caster, fx, fz);
    } else if (ultId === 'cyclone_barrage') {
      // Amihan alt: 2 twin cyclones sweeping both sides of lane
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      this.spawnWindZone(caster, 'cyclone', { x: target.pos.x - fz * 2.8, y: 0, z: target.pos.z + fx * 2.8 }, fx, fz);
      this.spawnWindZone(caster, 'cyclone', { x: target.pos.x + fz * 2.8, y: 0, z: target.pos.z - fx * 2.8 }, fx, fz);
      if (team === 'player') this.progressMetrics.windDisrupts = (this.progressMetrics.windDisrupts ?? 0) + 1;
    } else if (ultId === 'citadel_breaker') {
      // Bayani alt: armor + charging surge + shockwave ring
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      caster.braceTimer = Math.max(caster.braceTimer, 2.2);
      this.triggerChargeLine(caster, dx / hLen, dz / hLen);
      this.spawnResonanceRing(caster);
    } else if (ultId === 'symphony_burst') {
      // Lira alt: 3 rapid wide forward sound pulses
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const base = Math.atan2(dz / hLen, dx / hLen);
      [-0.36, 0, 0.36].forEach((ang) => {
        this.spawnPulseNote(caster, Math.cos(base + ang), Math.sin(base + ang));
      });
    } else if (ultId === 'grand_ambush') {
      // Datu alt: command zone + flanking triplines + decoy marker
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      this.spawnCommandZone(caster);
      this.spawnTripline(caster, { x: target.pos.x - fz * 2.2, y: 0, z: target.pos.z + fx * 2.2 }, fx, fz);
      this.spawnTripline(caster, { x: target.pos.x + fz * 2.2, y: 0, z: target.pos.z - fx * 2.2 }, fx, fz);
      this.spawnDecoyMarker(caster, { x: target.pos.x, y: 0, z: target.pos.z }, fx, fz);
    } else if (ultId === 'ancestral_choir') {
      // Diwa alt: 3 aggressive attack wisps + instant Spirit Link
      this.spawnSpirit(caster, 'wisp', -0.9, 6.2);
      this.spawnSpirit(caster, 'wisp', 0, 6.2);
      this.spawnSpirit(caster, 'wisp', 0.9, 6.2);
      caster.spiritLinkTimer = 6.5;
    } else if (ultId === 'abyssal_surge') {
      // Agos alt: whirlpool ahead + heavy surge wave
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      this.spawnUndertow(caster, target.pos);
      this.spawnSurgeWall(caster, dx / hLen, dz / hLen);
    } else if (ultId === 'siege_factory') {
      // Lakan alt: repeater turret + barrier node + ink mine
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      this.spawnRepeater(caster, dx / hLen, dz / hLen);
      this.spawnBarrierNode(caster, dx / hLen, dz / hLen);
      this.spawnInkMine(caster, target.pos, dx / hLen, dz / hLen);
    } else if (ultId === 'philosopher_blast') {
      // Talaia alt: twin volatile reaction zones + droplet burst
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      this.spawnAlchemyZone(caster, 'volatile', { x: target.pos.x - fz * 2.3, y: 0, z: target.pos.z + fx * 2.3 });
      this.spawnAlchemyZone(caster, 'volatile', { x: target.pos.x + fz * 2.3, y: 0, z: target.pos.z - fx * 2.3 });
      if (team === 'player') this.progressMetrics.alchemyReactions = (this.progressMetrics.alchemyReactions ?? 0) + 1;
      for (const angOff of [-0.24, 0, 0.24]) {
        const ang = Math.atan2(fz, fx) + angOff;
        const dirX = Math.cos(ang);
        const dirZ = Math.sin(ang);
        const sp: Vec3 = { x: caster.pos.x + dirX * 1.4, y: caster.pos.y + 1.35, z: caster.pos.z + dirZ * 1.4 };
        this.projectiles.push({
          id: this.nextEntityId++,
          owner: team,
          characterId: caster.characterId,
          pos: { ...sp },
          prevPos: { ...sp },
          originPos: { ...sp },
          vel: { x: dirX * 26, y: 2.0, z: dirZ * 26 },
          stroke: { points: buildGlyphPoints('cataclysm'), halfWidth: 0.45, halfHeight: 0.45, hitRadius: 0.65, canonicalLength: 12 },
          originalPower: 12,
          remainingPower: 12,
          inkCost: 0,
          hitRadius: 0.65,
          speed: 26,
          damageMultiplier: 0.95,
          clashPowerMultiplier: 0.9,
          specialType: 'circle',
          skillId: 'philosopher_blast',
          isOrdinary: false,
          age: 0,
          maxAge: 3.4,
          isEcho: angOff !== 0,
          pierceFreeClashUsed: false,
          piercesLeft: 0,
          isExplosive: true,
          explosiveRadius: 2.0,
          isFrost: false,
          frostDuration: 0,
          isThunder: false,
          chainRange: 0,
          isCataclysm: false,
          isSeeking: false,
          seekTurnRate: 0,
          splitPending: false,
          splitTimer: 0,
          splitSpread: 0,
          isBubbling: true,
          bubbleTimer: 0.45,
          bubbleCount: 1,
          rotationAngle: 0,
          trail: [{ ...sp }],
        });
      }
    }

    this.emitHud();
    return true;
  }

  public step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    if (this.phase === 'PAUSED') return;

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.1);
    this.playerDamageFlashTimer = Math.max(0, this.playerDamageFlashTimer - dt);
    for (const obs of ARENA_OBSTACLES) {
      if (obs.hitFlashTimer && obs.hitFlashTimer > 0) obs.hitFlashTimer = Math.max(0, obs.hitFlashTimer - dt);
    }

    if (this.phase === 'TITLE') {
      this.stepTitleShowcase(dt);
      this.updateCamera(dt, true);
      return;
    }

    if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') {
      const loser = this.phase === 'VICTORY' ? this.opponent : this.player;
      const winner = this.phase === 'VICTORY' ? this.player : this.opponent;
      winner.secondaryPhase += dt * 3.0;
      if (loser.defeatProgress < 1) {
        loser.defeatProgress = Math.min(1, loser.defeatProgress + dt / 0.6);
        if (!this.defeatDustSpawned && loser.defeatProgress >= 0.82) {
          this.defeatDustSpawned = true;
          this.spawnBurst({ x: loser.pos.x, y: 0.14, z: loser.pos.z }, 8, 'line');
          this.splats.push({
            pos: { x: loser.pos.x, y: 0.03, z: loser.pos.z },
            radius: 1.05,
            seed: Math.random() * 100,
            life: 0,
            maxLife: 4.5,
            kind: 'impact',
          });
        }
      }
      if (loser.hitFlashTimer > 0) loser.hitFlashTimer = Math.max(0, loser.hitFlashTimer - dt);
      if (loser.hitReactTimer > 0) loser.hitReactTimer = Math.max(0, loser.hitReactTimer - dt);
      if (winner.braceTimer > 0) winner.braceTimer = Math.max(0, winner.braceTimer - dt);
      if (this.defeatAnimTimer > 0) {
        this.defeatAnimTimer = Math.max(0, this.defeatAnimTimer - dt);
        if (this.defeatAnimTimer <= 0 && !this.showResultOverlay) {
          this.showResultOverlay = true;
          this.emitHud();
        }
      }
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateSplats(dt);
      this.updateLightningArcs(dt);
      this.updateCamera(dt, false);
      return;
    }

    if (this.phase === 'COUNTDOWN') {
      // Keep both fighters stationary, invulnerable, and subtly breathing during 3-2-1
      this.player.secondaryPhase += dt * 2.2;
      this.opponent.secondaryPhase += dt * 2.2;
      this.bufferedDash = 0;
      this.jumpPressPending = false;
      this.playerInput.dashJustPressed = false;
      this.playerInput.jumpJustPressed = false;
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.countdownStepIndex += 1;
        if (this.countdownStepIndex === 1) {
          this.countdownLabel = '2';
          this.countdownTimer = 0.85;
          this.countdownSeq += 1;
          this.audio.playCountdown(false);
          this.emitHud();
        } else if (this.countdownStepIndex === 2) {
          this.countdownLabel = '1';
          this.countdownTimer = 0.85;
          this.countdownSeq += 1;
          this.audio.playCountdown(false);
          this.emitHud();
        } else {
          this.countdownLabel = 'FIGHT!';
          this.countdownStepIndex = -1;
          this.countdownTimer = 0;
          this.fightBannerTimer = 0.75;
          this.countdownSeq += 1;
          this.phase = 'PLAYING';
          this.audio.playCountdown(true);
          this.emitHud();
        }
      }
      this.updateCamera(dt, false);
      return;
    }

    if (this.fightBannerTimer > 0) {
      this.fightBannerTimer = Math.max(0, this.fightBannerTimer - dt);
      if (this.fightBannerTimer === 0 && this.countdownLabel === 'FIGHT!') {
        this.countdownLabel = '';
        this.emitHud();
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCamera(dt, false);
      return;
    }

    this.matchTime += dt;
    this.stats.duration = this.matchTime;
    this.progressMetrics.duration = this.matchTime;

    if (this.bufferedDash > 0) {
      this.bufferedDash -= dt;
      this.playerInput.dashJustPressed = true;
    } else {
      this.playerInput.dashJustPressed = false;
    }
    if (this.jumpPressPending) {
      this.playerInput.jumpJustPressed = true;
      this.jumpPressPending = false;
    } else {
      this.playerInput.jumpJustPressed = false;
    }

    const basis = this.getCameraHorizontalBasis();
    const worldPlayerInput: PlayerInputState = {
      moveX: this.playerInput.moveX * basis.rightX + this.playerInput.moveZ * basis.fwdX,
      moveZ: this.playerInput.moveX * basis.rightZ + this.playerInput.moveZ * basis.fwdZ,
      dashJustPressed: this.playerInput.dashJustPressed,
      jumpJustPressed: this.playerInput.jumpJustPressed,
    };

    const wasPlayerGrounded = this.player.isGrounded;
    this.updateFighter(this.player, worldPlayerInput, dt);
    if (this.player.isGrounded !== wasPlayerGrounded) {
      this.emitHud();
    }
    if (this.playerInput.dashJustPressed && this.player.dashTimer > 0) {
      this.bufferedDash = 0;
      this.ai.observePlayerDash(this.playerInput.moveX);
    }

    if (this.activeBoss) {
      this.updateBossEncounter(dt);
    } else {
      const aiInput = this.ai.update(
        dt,
        this.opponent,
        this.player,
        this.projectiles,
        this.barriers,
        this.decoys,
        (p, targetPos) => {
          this.clearDrawingPreview('opponent', false);
          this.opponent.drawReleaseTimer = 0.24;
          this.opponent.drawCancelTimer = 0;
          this.launchDrawing('opponent', p, targetPos);
        },
        () => this.executeUltimate('opponent'),
        this.mirageCurtains.some((mc) => mc.owner === 'player') ? null : this.playerDrawingPreview,
        (pts, cw, ch, prog) => this.setDrawingPreview('opponent', pts, cw, ch, prog),
        () => this.clearDrawingPreview('opponent', true)
      );
      this.updateFighter(this.opponent, aiInput, dt);
    }

    // Clear player's floating preview smoothly if they become attack-locked (e.g. during Shadow Dash)
    if (this.player.attackLockTimer > 0 && this.playerDrawingPreview) {
      this.clearDrawingPreview('player', true);
    }
    this.updateDrawingHandAnim(this.player, this.playerDrawingPreview, dt);
    this.updateDrawingHandAnim(this.opponent, this.opponentDrawingPreview, dt);
    if (this.playerDrawingPreview) this.playerDrawingPreview.age += dt;
    if (this.opponentDrawingPreview) this.opponentDrawingPreview.age += dt;
    if (this.fadingDrawingPreviews.length > 0) {
      for (const fp of this.fadingDrawingPreviews) {
        fp.age += dt;
        fp.fadeTimer = (fp.fadeTimer ?? 0) - dt;
      }
      this.fadingDrawingPreviews = this.fadingDrawingPreviews.filter((fp) => (fp.fadeTimer ?? 0) > 0);
    }

    // Track evaded incoming projectiles for both player & AI with subtle dodge trail feedback
    if (this.player.dashTimer > 0 || !this.player.isGrounded) {
      for (const p of this.projectiles) {
        if (p.owner !== 'opponent' || this.evadedProjectileIds.has(p.id)) continue;
        const dist = Math.hypot(p.pos.x - this.player.pos.x, p.pos.z - this.player.pos.z);
        if (dist < p.hitRadius + 3.4) {
          this.evadedProjectileIds.add(p.id);
          this.progressMetrics.evades++;
          this.player.dodgeTrailTimer = 0.36;
          this.onFighterEvadeSuccess(this.player);
          this.spawnBurst(this.player.pos, 4, 'line');
          this.audio.playDodgeSuccess();
        }
      }
    }
    if (this.opponent.dashTimer > 0 || !this.opponent.isGrounded) {
      for (const p of this.projectiles) {
        if (p.owner !== 'player' || this.oppEvadedProjectileIds.has(p.id)) continue;
        const dist = Math.hypot(p.pos.x - this.opponent.pos.x, p.pos.z - this.opponent.pos.z);
        if (dist < p.hitRadius + 3.4) {
          this.oppEvadedProjectileIds.add(p.id);
          this.opponent.dodgeTrailTimer = 0.36;
          this.onFighterEvadeSuccess(this.opponent);
          this.spawnBurst(this.opponent.pos, 4, 'line');
        }
      }
    }

    const fdx = this.player.pos.x - this.opponent.pos.x;
    const fdz = this.player.pos.z - this.opponent.pos.z;
    const fDist = Math.hypot(fdx, fdz);
    const minSep = FIGHTER_RADIUS * 2.1;
    if (fDist < minSep && fDist > 1e-4) {
      const push = (minSep - fDist) * 0.5;
      const nx = fdx / fDist;
      const nz = fdz / fDist;
      this.player.pos.x += nx * push;
      this.player.pos.z += nz * push;
      this.opponent.pos.x -= nx * push;
      this.opponent.pos.z -= nz * push;
    }

    this.resolveFighterBarrierCollisions(this.player);
    this.resolveFighterBarrierCollisions(this.opponent);

    this.updateScheduledStrikes(dt);
    this.updateBarriers(dt);
    this.updateDecoys(dt);
    this.updateFrostFields(dt);
    this.updateGravityWells(dt);
    this.updateStorms(dt);
    this.updateLightningArcs(dt);
    this.updateTripwires(dt);
    this.updateMirageCurtains(dt);
    this.updateStasisSeals(dt);
    this.updateConstructs(dt);
    this.updateStarfallBeams(dt);
    this.updateEchoReplays(dt);
    this.updateRewindTelegraphs(dt);
    this.updateWindZones(dt);
    this.updateScheduledWaves(dt);
    this.updateSoundWaves(dt);
    this.updateControlZones(dt);
    this.updateDecoyMarkers(dt);
    this.updateChargeLine(this.player, dt);
    this.updateChargeLine(this.opponent, dt);
    this.updateSpirits(dt);
    this.updateWaves(dt);
    this.updateMechanisms(dt);
    this.updateAlchemyZones(dt);
    this.updateArenaHazard(dt);
    this.updateFourHeroSystems(dt);

    this.updateProjectiles(dt);
    this.resolveProjectileOrbitStarCollisions();
    this.resolveProjectileSpiritCollisions();
    this.resolveProjectileBarrierCollisions();
    this.resolveProjectileObstacleCollisions();
    this.resolveProjectileClashes();
    this.resolveConstructHits();
    this.resolveDecoyMarkerHits();
    this.resolveMechanismHits();
    this.resolveDecoyHits();
    if (this.activeBoss) {
      this.resolveBossEntityHits();
    }
    this.resolveFighterHits();

    this.projectiles = this.projectiles.filter(
      (p) =>
        p.remainingPower > 0.1 &&
        p.age < p.maxAge &&
        p.pos.z > ARENA_Z_MIN - 8 &&
        p.pos.z < ARENA_Z_MAX + 8 &&
        Math.abs(p.pos.x) < ARENA_HALF_WIDTH + 8
    );

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateSplats(dt);
    this.updateCamera(dt, false);

    if (this.opponent.hp <= 0) {
      this.opponent.hp = 0;
      this.phase = 'VICTORY';
      this.finishMatch(true);
      return;
    }
    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.phase = 'DEFEAT';
      this.finishMatch(false);
      return;
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.06) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateDrawingHandAnim(
    fighter: FighterState,
    preview: InAirDrawingPreview | null,
    dt: number
  ): void {
    if (fighter.drawReleaseTimer > 0) {
      fighter.drawReleaseTimer = Math.max(0, fighter.drawReleaseTimer - dt);
    }
    if (fighter.drawCancelTimer > 0) {
      fighter.drawCancelTimer = Math.max(0, fighter.drawCancelTimer - dt);
    }

    if (preview && preview.worldPoints.length > 0) {
      const kRaise = 1 - Math.exp(-18 * dt);
      fighter.drawHandRaise += (1 - fighter.drawHandRaise) * kRaise;
      const tip = preview.worldPoints[preview.worldPoints.length - 1];
      const kTip = 1 - Math.exp(-28 * dt);
      fighter.drawHandTip.x += (tip.x - fighter.drawHandTip.x) * kTip;
      fighter.drawHandTip.y += (tip.y - fighter.drawHandTip.y) * kTip;
    } else {
      const kDrop = 1 - Math.exp(-11 * dt);
      fighter.drawHandRaise += (0 - fighter.drawHandRaise) * kDrop;
      if (fighter.drawHandRaise < 0.01) fighter.drawHandRaise = 0;
    }
  }

  private finishMatch(won: boolean): void {
    // Stop all movement, knockback, dashes, attacks & in-air drawing previews immediately
    for (const f of [this.player, this.opponent]) {
      f.vel.x = 0;
      f.vel.z = 0;
      f.vel.y = 0;
      f.dashTimer = 0;
      f.knockbackVel.x = 0;
      f.knockbackVel.y = 0;
      f.knockbackRecoveryTimer = 0;
      f.drawHandRaise = 0;
      f.drawReleaseTimer = 0;
      f.drawCancelTimer = 0;
    }
    this.playerInput.moveX = 0;
    this.playerInput.moveZ = 0;
    this.bufferedDash = 0;
    this.jumpPressPending = false;
    const loser = won ? this.opponent : this.player;
    loser.defeatProgress = 0.05;
    this.defeatAnimTimer = 0.85;
    this.showResultOverlay = false;
    this.defeatDustSpawned = false;

    this.playerDrawingPreview = null;
    this.opponentDrawingPreview = null;
    this.fadingDrawingPreviews = [];
    this.ai.cancelPendingCast();
    this.progressMetrics.won = won;
    this.progressMetrics.duration = this.matchTime;
    this.progressMetrics.damageDealt = this.stats.damageDealt;
    this.progressMetrics.damageTaken = this.stats.damageTaken;
    this.progressMetrics.clashesWon = this.stats.clashesWon;
    this.audio.playMatchEnd(won);
    this.onMatchComplete?.({ ...this.progressMetrics }, this.player.characterId);
    this.emitHud();
  }

  private stepTitleShowcase(dt: number): void {
    const t = performance.now() * 0.001;
    this.player.pos.x = Math.sin(t * 0.45) * 4.5;
    this.player.pos.z = 11.5 + Math.cos(t * 0.35) * 1.4;
    resolveFighterObstacleCollisions(this.player.pos, FIGHTER_RADIUS);
    this.player.movePhase += dt * 4.5;
    this.player.secondaryPhase += dt * 3.5;

    this.opponent.pos.x = -Math.sin(t * 0.42) * 5.2;
    this.opponent.pos.z = 34.5 - Math.cos(t * 0.32) * 1.8;
    resolveFighterObstacleCollisions(this.opponent.pos, FIGHTER_RADIUS);
    this.opponent.movePhase += dt * 4.5;
    this.opponent.secondaryPhase += dt * 3.5;

    this.demoTimer -= dt;
    if (this.demoTimer <= 0) {
      this.demoTimer = 1.45 + Math.random() * 0.7;
      const team: FighterTeam = Math.random() > 0.5 ? 'player' : 'opponent';
      const caster = team === 'player' ? this.player : this.opponent;
      const aim = team === 'player' ? this.opponent : this.player;
      const pts: Vec2[] = [];
      const r = 38 + Math.random() * 24;
      const kind = Math.floor(Math.random() * 3);
      for (let i = 0; i <= 18; i++) {
        const u = i / 18;
        if (kind === 0) pts.push({ x: Math.cos(u * Math.PI * 2) * r, y: Math.sin(u * Math.PI * 2) * r });
        else if (kind === 1) pts.push({ x: (u - 0.5) * r * 2.2, y: Math.sin(u * Math.PI * 3) * r * 0.45 });
        else pts.push({ x: (u - 0.5) * r * 1.9, y: (u - 0.5) * r * 1.4 });
      }
      const stroke = normalizeStrokeForWorld(pts, 240, 240, 28, null);
      const dx = aim.pos.x - caster.pos.x;
      const dz = aim.pos.z - caster.pos.z;
      const l = Math.max(1e-3, Math.hypot(dx, dz));
      const spawn = { x: caster.pos.x + (dx / l) * 1.2, y: 1.5, z: caster.pos.z + (dz / l) * 1.2 };
      this.projectiles.push({
        id: this.nextEntityId++,
        owner: team,
        characterId: caster.characterId,
        pos: { ...spawn },
        prevPos: { ...spawn },
        originPos: { ...spawn },
        vel: { x: (dx / l) * 28, y: 0, z: (dz / l) * 28 },
        stroke,
        originalPower: 28,
        remainingPower: 28,
        inkCost: 28,
        hitRadius: stroke.hitRadius,
        speed: 28,
        damageMultiplier: 0,
        clashPowerMultiplier: 1,
        specialType: null,
        skillId: null,
        isOrdinary: true,
        age: 0,
        maxAge: 2.2,
        isEcho: false,
        pierceFreeClashUsed: false,
        piercesLeft: 0,
        isExplosive: false,
        explosiveRadius: 0,
        isFrost: false,
        frostDuration: 0,
        isThunder: false,
        chainRange: 0,
        isCataclysm: false,
        isSeeking: false,
        seekTurnRate: 0,
        splitPending: false,
        splitTimer: 0,
        splitSpread: 0,
        rotationAngle: 0,
        trail: [{ ...spawn }],
      });
      caster.castAnimTimer = 0.25;
    }

    this.updateProjectiles(dt);
    this.resolveProjectileObstacleCollisions(true);
    this.resolveProjectileClashes(true);
    this.projectiles = this.projectiles.filter(
      (p) => p.remainingPower > 0.1 && p.age < p.maxAge && p.pos.z > 2 && p.pos.z < 46
    );
    this.updateParticles(dt);
    this.updateSplats(dt);
    this.updateFloatingTexts(dt);
  }

  private updateFighter(f: FighterState, worldInput: PlayerInputState, dt: number): void {
    const def = CHARACTERS[f.characterId];
    f.secondaryPhase += dt * 4.2;

    const sDamp = 1 - Math.exp(-12 * dt);
    f.scaleX += (1 - f.scaleX) * sDamp;
    f.scaleY += (1 - f.scaleY) * sDamp;

    if (f.hitFlashTimer > 0) f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
    if (f.hitReactTimer > 0) f.hitReactTimer = Math.max(0, f.hitReactTimer - dt);
    if (f.knockbackRecoveryTimer > 0) f.knockbackRecoveryTimer = Math.max(0, f.knockbackRecoveryTimer - dt);
    if (f.knockbackImmunityTimer > 0) f.knockbackImmunityTimer = Math.max(0, f.knockbackImmunityTimer - dt);
    if (f.braceTimer > 0) f.braceTimer = Math.max(0, f.braceTimer - dt);
    if (f.dodgeTrailTimer > 0) f.dodgeTrailTimer = Math.max(0, f.dodgeTrailTimer - dt);
    if (f.castAnimTimer > 0) f.castAnimTimer = Math.max(0, f.castAnimTimer - dt);
    if (f.specialCalloutTimer > 0) f.specialCalloutTimer = Math.max(0, f.specialCalloutTimer - dt);
    if (f.dashCooldown > 0) f.dashCooldown = Math.max(0, f.dashCooldown - dt);
    f.jumpCooldown = 0;
    f.jumpCooldownMax = 0;
    if (f.ultimateCooldown > 0) f.ultimateCooldown = Math.max(0, f.ultimateCooldown - dt);
    if (f.anchorTimer > 0) f.anchorTimer = Math.max(0, f.anchorTimer - dt);
    if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);
    if (f.attackLockTimer > 0) f.attackLockTimer = Math.max(0, f.attackLockTimer - dt);
    if (f.citadelTimer > 0) f.citadelTimer = Math.max(0, f.citadelTimer - dt);
    if (f.markedTimer > 0) f.markedTimer = Math.max(0, f.markedTimer - dt);
    if (f.hasteTimer > 0) f.hasteTimer = Math.max(0, f.hasteTimer - dt);
    if (f.swapVulnerableTimer > 0) f.swapVulnerableTimer = Math.max(0, f.swapVulnerableTimer - dt);
    if (f.rewindInvulnTimer > 0) f.rewindInvulnTimer = Math.max(0, f.rewindInvulnTimer - dt);
    if (f.masqueradeTimer > 0) {
      f.masqueradeTimer = Math.max(0, f.masqueradeTimer - dt);
      if (f.masqueradeTimer === 0) f.masqueradeCharges = 0;
    }
    if (f.resolveTimer > 0) f.resolveTimer = Math.max(0, f.resolveTimer - dt);
    if (f.counterforceTimer > 0) f.counterforceTimer = Math.max(0, f.counterforceTimer - dt);
    if (f.retaliationTimer > 0) {
      f.retaliationTimer = Math.max(0, f.retaliationTimer - dt);
      if (f.retaliationTimer === 0) f.retaliationStored = 0;
    }
    if (f.lastStandTimer > 0) f.lastStandTimer = Math.max(0, f.lastStandTimer - dt);
    if (f.spiritGuardCooldown > 0) f.spiritGuardCooldown = Math.max(0, f.spiritGuardCooldown - dt);
    if (f.spiritLinkTimer > 0) f.spiritLinkTimer = Math.max(0, f.spiritLinkTimer - dt);
    if (f.reverieTimer > 0) f.reverieTimer = Math.max(0, f.reverieTimer - dt);
    if (f.dreamVeilTimer > 0) f.dreamVeilTimer = Math.max(0, f.dreamVeilTimer - dt);
    if (f.dreamscapeTimer > 0) f.dreamscapeTimer = Math.max(0, f.dreamscapeTimer - dt);
    if (f.radiantFocusDecayTimer > 0) {
      f.radiantFocusDecayTimer = Math.max(0, f.radiantFocusDecayTimer - dt);
      if (f.radiantFocusDecayTimer === 0) f.radiantFocusStacks = 0;
    }
    if (f.orbitStarCooldown > 0) f.orbitStarCooldown = Math.max(0, f.orbitStarCooldown - dt);
    // Bituin Orbit passive: periodically spawns 1 small orbiting star construct
    if (
      this.phase === 'PLAYING' &&
      f.characterId === 'astralist' &&
      f.passiveVariation === 'star_chart' &&
      f.orbitStarCooldown <= 0
    ) {
      const hasPassive = this.orbitStars.some((os) => os.owner === f.team && os.kind === 'passive' && os.hp > 0);
      if (!hasPassive) {
        this.orbitStars.push({
          id: this.nextEntityId++,
          owner: f.team,
          kind: 'passive',
          angle: Math.random() * Math.PI * 2,
          orbitRadius: 1.75,
          orbitHeight: 1.45,
          launchTimer: -1,
          life: 0,
          maxLife: 99,
          hp: 14,
          hitFlashTimer: 0,
        });
      }
    }

    // Record lightweight rewind history for Chronomancer during active matches
    if (this.phase === 'PLAYING' && f.characterId === 'chronomancer') {
      const last = f.timeHistory[f.timeHistory.length - 1];
      if (!last || this.matchTime - last.t >= 0.14) {
        f.timeHistory.push({ t: this.matchTime, pos: { ...f.pos }, ink: f.ink });
        const cutoff = this.matchTime - 4.0;
        while (f.timeHistory.length > 1 && f.timeHistory[0].t < cutoff) f.timeHistory.shift();
      }
    }

    if (f.skillCooldowns.skill1 > 0) f.skillCooldowns.skill1 = Math.max(0, f.skillCooldowns.skill1 - dt);
    if (f.skillCooldowns.skill2 > 0) f.skillCooldowns.skill2 = Math.max(0, f.skillCooldowns.skill2 - dt);
    if (f.skillCooldowns.skill3 > 0) f.skillCooldowns.skill3 = Math.max(0, f.skillCooldowns.skill3 - dt);
    if (f.hasteTimer > 0 && f.dashCooldown > 0) {
      f.dashCooldown = Math.max(0, f.dashCooldown - dt * 0.45);
    }
    // Datu Command Zone accelerates dash recovery while inside own control zone
    if (
      f.dashCooldown > 0 &&
      this.controlZones.some(
        (cz) => cz.owner === f.team && cz.kind === 'command' && Math.hypot(f.pos.x - cz.pos.x, f.pos.z - cz.pos.z) <= cz.radius
      )
    ) {
      f.dashCooldown = Math.max(0, f.dashCooldown - dt * 0.3);
    }

    if (f.inkRegenTimer > 0) {
      const prevRegen = f.inkRegenTimer;
      f.inkRegenTimer = Math.max(0, f.inkRegenTimer - dt);
      if (prevRegen > 0 && f.inkRegenTimer === 0 && f.team === 'player' && f.ink < f.maxInk - 2 && this.phase === 'PLAYING') {
        this.audio.playInkRegen();
      }
    } else if (f.ink < f.maxInk) {
      f.ink = Math.min(f.maxInk, f.ink + INK_REGEN_RATE * dt);
    }

    const movementLocked = f.citadelTimer > 0 && !f.citadelMobile;
    const canDash = !movementLocked && (f.anchorTimer <= 0 || f.anchorAllowDash);

    if (worldInput.dashJustPressed && canDash && f.dashCooldown <= 0 && f.dashTimer <= 0) {
      let dx = worldInput.moveX;
      let dz = worldInput.moveZ;
      const mag = Math.hypot(dx, dz);
      if (mag < 0.15) {
        const basis = this.getCameraHorizontalBasis();
        dx = basis.rightX;
        dz = basis.rightZ;
      } else {
        dx /= mag;
        dz /= mag;
      }
      f.dashDir = { x: dx, y: dz };
      f.dashTimer = def.dashDuration;
      f.dashCooldown = f.dashCooldownMax;
      f.shadowDashActive = false;
      f.scaleX = 1.28;
      f.scaleY = 0.78;
      this.spawnBurst(f.pos, 7, 'line');
      if (f.team === 'player' || this.phase === 'PLAYING') this.audio.playDash();
    }

    if (worldInput.jumpJustPressed && !movementLocked && f.isGrounded) {
      f.vel.y = def.jumpVelocity;
      f.isGrounded = false;
      f.scaleX = 0.78;
      f.scaleY = 1.26;
      this.spawnBurst(f.pos, 6, 'drop');
      this.audio.playJump();
    }

    if (movementLocked) {
      f.vel.x = 0;
      f.vel.z = 0;
      f.dashTimer = 0;
    } else if (f.dashTimer > 0) {
      f.dashTimer = Math.max(0, f.dashTimer - dt);
      const spd = f.shadowDashActive ? 26.0 : def.dashSpeed;
      f.vel.x = f.dashDir.x * spd;
      f.vel.z = f.dashDir.y * spd;
      if (Math.random() < dt * 28) {
        f.afterimages.push({ pos: { ...f.pos }, alpha: 0.56, movePhase: f.movePhase });
      }
      if (f.dashTimer <= 0) f.shadowDashActive = false;
    } else if (f.chargeLineTimer > 0) {
        f.vel.x = f.chargeLineDir.x * 21.5;
        f.vel.z = f.chargeLineDir.y * 21.5;
    } else {
        const mag = Math.hypot(worldInput.moveX, worldInput.moveZ);
        const normX = mag > 1 ? worldInput.moveX / mag : worldInput.moveX;
        const normZ = mag > 1 ? worldInput.moveZ / mag : worldInput.moveZ;
        // Amihan Tailwind passive: continuous movement gradually ramps speed up to +28%
        if (f.characterId === 'windcaller') {
          if (mag > 0.25) {
            f.tailwindCharge = Math.min(1, f.tailwindCharge + dt * 0.55);
          } else {
            f.tailwindCharge = Math.max(0, f.tailwindCharge - dt * 0.75);
          }
        }
        // Agos Flow State passive: consecutive movement empowers the next wave attack
        if (f.characterId === 'tideweaver') {
          if (mag > 0.25) {
            f.flowStateCharge = Math.min(1, f.flowStateCharge + dt * 0.45);
          } else {
            f.flowStateCharge = Math.max(0, f.flowStateCharge - dt * 0.7);
          }
        }
        let speedMult = 1.0;
        if (f.anchorTimer > 0) speedMult *= f.anchorSlowMult;
        if (f.slowTimer > 0) speedMult *= 0.48;
        if (f.hasteTimer > 0) speedMult *= 1.28;
        if (f.characterId === 'windcaller' && f.tailwindCharge > 0) {
          speedMult *= 1 + f.tailwindCharge * 0.28;
        }
        for (const cz of this.controlZones) {
          if (Math.hypot(f.pos.x - cz.pos.x, f.pos.z - cz.pos.z) <= cz.radius) {
            if (cz.owner === f.team) {
              speedMult *= cz.kind === 'command' ? 1.32 : 1.22;
            } else if (cz.kind === 'checkmate') {
              speedMult *= 0.72;
            }
          }
        }
        if (this.mirageCurtains.some((mc) => mc.owner === f.team && Math.hypot(f.pos.x - mc.x, f.pos.z - mc.z) <= mc.halfWidth + 1.0)) {
          speedMult *= 1.12;
        }
        if (f.citadelTimer > 0 && f.citadelMobile) speedMult *= 0.65;
        // Short partial dampen during heavy knockback recovery — never permanently locks movement
        if (f.knockbackRecoveryTimer > 0) speedMult *= 0.42;
        f.vel.x = normX * def.moveSpeed * speedMult;
        f.vel.z = normZ * def.moveSpeed * speedMult;
        if (Math.abs(normX) > 0.1) f.facingX = normX;
      }

    // Apply smooth velocity-based knockback with exponential damping
    const kbMagSq = f.knockbackVel.x * f.knockbackVel.x + f.knockbackVel.y * f.knockbackVel.y;
    if (kbMagSq > 0.01) {
      f.pos.x += (f.vel.x + f.knockbackVel.x) * dt;
      f.pos.z += (f.vel.z + f.knockbackVel.y) * dt;
      const kbDecay = Math.exp(-9.5 * dt);
      f.knockbackVel.x *= kbDecay;
      f.knockbackVel.y *= kbDecay;
      if (f.knockbackVel.x * f.knockbackVel.x + f.knockbackVel.y * f.knockbackVel.y < 0.04) {
        f.knockbackVel.x = 0;
        f.knockbackVel.y = 0;
      }
    } else {
      f.pos.x += f.vel.x * dt;
      f.pos.z += f.vel.z * dt;
    }

    // Keep subtle monochrome afterimage trail while actively dodging past an incoming attack
    if (f.dodgeTrailTimer > 0 && f.dashTimer <= 0 && Math.random() < dt * 16) {
      f.afterimages.push({ pos: { ...f.pos }, alpha: 0.34, movePhase: f.movePhase });
    }

    const pad = FIGHTER_RADIUS + 0.15;
    const prevX = f.pos.x;
    const prevY = f.pos.y;
    const prevZ = f.pos.z;
    f.pos.x = Math.max(-ARENA_HALF_WIDTH + pad, Math.min(ARENA_HALF_WIDTH - pad, f.pos.x));
    f.pos.z = Math.max(ARENA_Z_MIN + pad, Math.min(ARENA_Z_MAX - pad, f.pos.z));

    resolveFighterObstacleCollisions(f.pos, FIGHTER_RADIUS);

    f.pos.x = Math.max(-ARENA_HALF_WIDTH + pad, Math.min(ARENA_HALF_WIDTH - pad, f.pos.x));
    f.pos.z = Math.max(ARENA_Z_MIN + pad, Math.min(ARENA_Z_MAX - pad, f.pos.z));

    // Dampen knockback velocity when clamped against a wall or solid obstacle
    if (kbMagSq > 0.01) {
      if (Math.abs(f.pos.x - prevX) < Math.abs(f.knockbackVel.x * dt) * 0.25 && Math.abs(f.pos.x) >= ARENA_HALF_WIDTH - pad - 0.05) {
        f.knockbackVel.x = 0;
      }
      if (Math.abs(f.pos.z - prevZ) < Math.abs(f.knockbackVel.y * dt) * 0.25 && (f.pos.z <= ARENA_Z_MIN + pad + 0.05 || f.pos.z >= ARENA_Z_MAX - pad - 0.05)) {
        f.knockbackVel.y = 0;
      }
    }

    // Ground & climbable short-obstacle surface detection
    if (f.isGrounded && f.vel.y === 0) {
      const supportY = getGroundHeightAt(f.pos.x, f.pos.z, prevY, FIGHTER_RADIUS);
      if (supportY < f.pos.y - 0.05) {
        // Walked off edge of a short obstacle (or crate was destroyed beneath us)
        f.isGrounded = false;
      } else {
        f.pos.y = supportY;
      }
    }

    if (!f.isGrounded || f.vel.y !== 0) {
      f.vel.y -= GRAVITY * dt;
      f.pos.y += f.vel.y * dt;

      // Slide cleanly off medium obstacle sides if descending onto them (never stand on medium)
      if (f.vel.y <= 0) {
        const landingY = getGroundHeightAt(f.pos.x, f.pos.z, Math.max(prevY, f.pos.y), FIGHTER_RADIUS);
        if (f.pos.y <= landingY) {
          const heavyLand = f.vel.y < -10.5;
          f.pos.y = landingY;
          f.vel.y = 0;
          f.isGrounded = true;
          f.scaleX = 1.22;
          f.scaleY = 0.8;
          this.spawnBurst(f.pos, 5, 'drop');
          if (this.phase === 'PLAYING') this.audio.playLanding(heavyLand);
        } else {
          resolveFighterObstacleCollisions(f.pos, FIGHTER_RADIUS);
          f.pos.x = Math.max(-ARENA_HALF_WIDTH + pad, Math.min(ARENA_HALF_WIDTH - pad, f.pos.x));
          f.pos.z = Math.max(ARENA_Z_MIN + pad, Math.min(ARENA_Z_MAX - pad, f.pos.z));
        }
      }
    }

    const speedMag = Math.hypot(f.vel.x, f.vel.z);
    f.movePhase += dt * (speedMag > 0.4 ? speedMag * 1.4 : 1.6);

    for (const img of f.afterimages) img.alpha -= dt * 2.8;
    f.afterimages = f.afterimages.filter((i) => i.alpha > 0.05);
  }

  private resolveFighterBarrierCollisions(f: FighterState): void {
    for (const b of this.barriers) {
      if (b.kind !== 'aegis_wall' && b.kind !== 'reflective_wall') continue;
      const tx = -b.nz;
      const tz = b.nx;
      const rx = f.pos.x - b.x;
      const rz = f.pos.z - b.z;
      const along = rx * tx + rz * tz;
      const across = rx * b.nx + rz * b.nz;
      if (Math.abs(along) < b.halfWidth + FIGHTER_RADIUS && Math.abs(across) < FIGHTER_RADIUS + 0.35) {
        const pushSign = across >= 0 ? 1 : -1;
        const pen = FIGHTER_RADIUS + 0.35 - Math.abs(across);
        f.pos.x += b.nx * pushSign * pen;
        f.pos.z += b.nz * pushSign * pen;
      }
    }
  }

  private updateScheduledStrikes(dt: number): void {
    if (this.scheduledStrikes.length === 0) return;
    const ready: ScheduledStrike[] = [];
    const remaining: ScheduledStrike[] = [];
    for (const s of this.scheduledStrikes) {
      s.delay -= dt;
      if (s.delay <= 0) ready.push(s);
      else remaining.push(s);
    }
    this.scheduledStrikes = remaining;

    for (const s of ready) {
      const caster = s.owner === 'player' ? this.player : this.opponent;
      const target = s.owner === 'player' ? this.opponent : this.player;
      const dx = target.pos.x - caster.pos.x;
      const dz = target.pos.z - caster.pos.z;
      const hLen = Math.max(1e-4, Math.hypot(dx, dz));
      const fx = dx / hLen;
      const fz = dz / hLen;
      const rx = fz;
      const rz = -fx;

      const spawnPos: Vec3 = {
        x: Math.max(-ARENA_HALF_WIDTH + 1.2, Math.min(ARENA_HALF_WIDTH - 1.2, caster.pos.x + rx * s.offsetRight + fx * s.offsetFwd)),
        y: s.offsetY,
        z: Math.max(ARENA_Z_MIN + 1.2, Math.min(ARENA_Z_MAX - 1.2, caster.pos.z + rz * s.offsetRight + fz * s.offsetFwd)),
      };
      caster.afterimages.push({ pos: { x: spawnPos.x, y: 0, z: spawnPos.z }, alpha: 0.85, movePhase: caster.movePhase });

      const tdx = target.pos.x - spawnPos.x;
      const tdy = target.pos.y + 1.3 - spawnPos.y;
      const tdz = target.pos.z - spawnPos.z;
      const tLen = Math.max(1e-4, Math.hypot(tdx, tdy, tdz));
      const speed = BASE_PROJECTILE_SPEED * 1.72;

      this.projectiles.push({
        id: this.nextEntityId++,
        owner: s.owner,
        characterId: caster.characterId,
        pos: { ...spawnPos },
        prevPos: { ...spawnPos },
        originPos: { ...spawnPos },
        vel: { x: (tdx / tLen) * speed, y: (tdy / tLen) * speed, z: (tdz / tLen) * speed },
        stroke: {
          points: buildGlyphPoints('blade'),
          halfWidth: 0.9,
          halfHeight: 0.75,
          hitRadius: 0.92,
          canonicalLength: s.power,
        },
        originalPower: s.power,
        remainingPower: s.power,
        inkCost: 0,
        hitRadius: 0.92,
        speed,
        damageMultiplier: 0.9,
        clashPowerMultiplier: 0.9,
        specialType: 'caret',
        skillId: caster.ultimateVariation,
        isOrdinary: false,
        age: 0,
        maxAge: 2.2,
        isEcho: true,
        pierceFreeClashUsed: false,
        piercesLeft: 0,
        isExplosive: false,
        explosiveRadius: 0,
        isFrost: false,
        frostDuration: 0,
        isThunder: false,
        chainRange: 0,
        isCataclysm: false,
        isSeeking: false,
        seekTurnRate: 0,
        splitPending: false,
        splitTimer: 0,
        splitSpread: 0,
        rotationAngle: 0,
        trail: [{ ...spawnPos }],
      });
      this.spawnBurst(spawnPos, 6, 'line');
      this.audio.playAssassinStrike();
    }
  }

  private updateBarriers(dt: number): void {
    for (const b of this.barriers) {
      b.life += dt;
      if (b.hitFlashTimer > 0) b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
      if (b.kind === 'iron_citadel' || b.kind === 'aegis_dome') {
        const owner = b.owner === 'player' ? this.player : this.opponent;
        b.x = owner.pos.x;
        b.z = owner.pos.z;
      }
      if (b.life >= b.maxLife || b.hp <= 0) {
        if (b.kind === 'iron_citadel' || b.kind === 'aegis_dome') {
          const owner = b.owner === 'player' ? this.player : this.opponent;
          owner.citadelTimer = 0;
          owner.citadelMobile = false;
        }
        this.spawnCrateSplinters({ x: b.x, y: b.height * 0.5, z: b.z }, 10);
      }
    }
    this.barriers = this.barriers.filter((b) => b.life < b.maxLife && b.hp > 0);
  }

  private updateDecoys(dt: number): void {
    for (const d of this.decoys) {
      d.life += dt;
      d.secondaryPhase += dt * 4.5;
      if (d.life >= d.maxLife) this.spawnBurst(d.pos, 8, 'drop');
    }
    this.decoys = this.decoys.filter((d) => d.life < d.maxLife);
  }

  private updateFrostFields(dt: number): void {
    for (const ff of this.frostFields) {
      ff.life += dt;
      ff.tickTimer -= dt;
      const target = ff.owner === 'player' ? this.opponent : this.player;
      const dist = Math.hypot(target.pos.x - ff.pos.x, target.pos.z - ff.pos.z);
      if (dist <= ff.radius + FIGHTER_RADIUS) {
        target.slowTimer = Math.max(target.slowTimer, 0.45);
        if (ff.tickTimer <= 0) {
          ff.tickTimer = 1.0;
          this.applyDamage(target, 3, false, 'FROST');
          if (ff.owner === 'player') {
            this.progressMetrics.elementalHits++;
            this.progressMetrics.chainHits++;
          }
        }
      }
    }
    this.frostFields = this.frostFields.filter((f) => f.life < f.maxLife);
  }

  private updateGravityWells(dt: number): void {
    for (const gw of this.gravityWells) {
      gw.life += dt;
      gw.spinAngle += dt * (gw.isRepulse ? -5.8 : 5.8);

      for (const p of this.projectiles) {
        if (p.remainingPower <= 0.1 || p.isCataclysm) continue;
        // Repulse field & Gravity Star affect only ENEMY projectiles; Gravity Well affects ALL nearby
        if ((gw.isRepulse || gw.isGravityStar) && p.owner === gw.owner) continue;

        const dx = gw.pos.x - p.pos.x;
        const dy = gw.pos.y - p.pos.y;
        const dz = gw.pos.z - p.pos.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < gw.radius && dist > 0.4) {
          if (gw.owner === 'player' && p.owner === 'opponent' && !this.bentProjectileIds.has(p.id)) {
            this.bentProjectileIds.add(p.id);
            this.progressMetrics.gravityBends++;
          }

          const strength = (1 - dist / gw.radius) * gw.pullStrength;
          p.vel.x += (dx / dist) * strength * dt;
          p.vel.y += (dy / dist) * strength * 0.35 * dt;
          p.vel.z += (dz / dist) * strength * dt;
          const spd = Math.hypot(p.vel.x, p.vel.y, p.vel.z);
          if (spd > p.speed * 1.15) {
            const s = (p.speed * 1.15) / spd;
            p.vel.x *= s;
            p.vel.y *= s;
            p.vel.z *= s;
          }

          if (gw.chipPower && p.owner !== gw.owner) {
            p.remainingPower = Math.max(0, p.remainingPower - 10 * dt);
          }
        }
      }
    }
    this.gravityWells = this.gravityWells.filter((g) => g.life < g.maxLife);
  }

  private updateStorms(dt: number): void {
    for (const st of this.storms) {
      st.life += dt;
      st.spinAngle += dt * 3.8;
      st.pulseTimer -= dt;
      if (st.pulseTimer <= 0 && st.life >= st.telegraphDuration) {
        st.pulseTimer = st.pulseInterval;
        const target = st.owner === 'player' ? this.opponent : this.player;
        const dist = Math.hypot(target.pos.x - st.pos.x, target.pos.z - st.pos.z);

        const randAng = Math.random() * Math.PI * 2;
        const randR = Math.random() * st.radius * 0.72;
        const strikePt: Vec3 = {
          x: st.pos.x + Math.cos(randAng) * randR,
          y: 0.2,
          z: st.pos.z + Math.sin(randAng) * randR,
        };
        this.spawnLightningArc({ x: strikePt.x, y: 11, z: strikePt.z }, strikePt);
        this.particles.push({
          pos: { x: st.pos.x, y: 0.25, z: st.pos.z },
          vel: { x: 0, y: 0, z: 0 },
          life: 0,
          maxLife: 0.36,
          size: st.radius * 0.32,
          kind: 'ring',
          angle: 0,
          length: 0,
        });
        this.audio.playThunder();

        if (dist <= st.radius + FIGHTER_RADIUS) {
          const dmg = Math.round(9 * st.effectBonus);
          this.applyDamage(target, dmg, false, 'STORM');
          target.slowTimer = Math.max(target.slowTimer, 1.3 * st.effectBonus);
          if (st.owner === 'player') this.progressMetrics.elementalHits++;
        }
      }
    }
    this.storms = this.storms.filter((s) => s.life < s.maxLife);
  }

  private updateLightningArcs(dt: number): void {
    for (const arc of this.lightningArcs) arc.life += dt;
    this.lightningArcs = this.lightningArcs.filter((a) => a.life < a.maxLife);
  }

  private spawnLightningArc(from: Vec3, to: Vec3): void {
    const pts: Vec3[] = [from];
    const segs = 5;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 1.1,
        y: from.y + (to.y - from.y) * t + (Math.random() - 0.5) * 0.7,
        z: from.z + (to.z - from.z) * t + (Math.random() - 0.5) * 1.1,
      });
    }
    pts.push(to);
    this.lightningArcs.push({ points: pts, life: 0, maxLife: 0.24 });
  }

  private updateProjectiles(dt: number): void {
    const spawnedSplits: Projectile[] = [];

    for (const p of this.projectiles) {
      p.prevPos.x = p.pos.x;
      p.prevPos.y = p.pos.y;
      p.prevPos.z = p.pos.z;

      // Stasis Seal frozen projectile hovers in place until released
      if (p.frozenTimer && p.frozenTimer > 0) {
        p.frozenTimer = Math.max(0, p.frozenTimer - dt);
        p.rotationAngle += dt * 7.5;
        continue;
      }

      // Seeking Sigils gently steer toward opponent over time (halved if target has Dream Veil!)
      if (p.isSeeking && p.remainingPower > 0.1) {
        const target = p.owner === 'player' ? this.opponent : this.player;
        const dx = target.pos.x - p.pos.x;
        const dz = target.pos.z - p.pos.z;
        const desiredAng = Math.atan2(dx, dz);
        const curAng = Math.atan2(p.vel.x, p.vel.z);
        let diff = desiredAng - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const veilMult = target.dreamVeilTimer > 0 ? 0.42 : 1.0;
        const maxTurn = p.seekTurnRate * veilMult * dt;
        const nextAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
        const hSpd = Math.max(4, Math.hypot(p.vel.x, p.vel.z));
        p.vel.x = Math.sin(nextAng) * hSpd;
        p.vel.z = Math.cos(nextAng) * hSpd;
      }

      // Hiraya Wandering Ink: sharply changes direction ONCE mid-flight toward rival
      if (p.wanderingTurnLeft && p.wanderingTurnLeft > 0 && p.remainingPower > 0.1) {
        p.wanderingTurnTimer = (p.wanderingTurnTimer ?? 0.35) - dt;
        if (p.wanderingTurnTimer <= 0) {
          p.wanderingTurnLeft = 0;
          const target = p.owner === 'player' ? this.opponent : this.player;
          const dx = target.pos.x - p.pos.x;
          const dz = target.pos.z - p.pos.z;
          const hLen = Math.max(1e-4, Math.hypot(dx, dz));
          const hSpd = Math.max(18, Math.hypot(p.vel.x, p.vel.z) * 1.25);
          p.vel.x = (dx / hLen) * hSpd;
          p.vel.z = (dz / hLen) * hSpd;
          this.spawnBurst(p.pos, 7, 'vortex');
          this.spawnFloatingText(p.pos, 'SHIFT!', true, 0.85);
          this.audio.playCast(10, true);
        }
      }

      // Kislap Zigzag Shot: snaps lateral heading left/right multiple times mid-flight
      if (p.zigzagTurnsLeft && p.zigzagTurnsLeft > 0 && p.remainingPower > 0.1) {
        p.zigzagTimer = (p.zigzagTimer ?? 0.18) - dt;
        if (p.zigzagTimer <= 0) {
          p.zigzagTurnsLeft--;
          p.zigzagTimer = 0.2;
          p.zigzagDir = -(p.zigzagDir ?? 1);
          const target = p.owner === 'player' ? this.opponent : this.player;
          const baseAng = Math.atan2(target.pos.x - p.pos.x, target.pos.z - p.pos.z);
          const nextAng = baseAng + p.zigzagDir * 0.56;
          const hSpd = Math.max(18, Math.hypot(p.vel.x, p.vel.z));
          p.vel.x = Math.sin(nextAng) * hSpd;
          p.vel.z = Math.cos(nextAng) * hSpd;
          this.spawnBurst(p.pos, 4, 'spark');
        }
      }

      // Wind Cutter / Water Arc: curved projectile arcs laterally
      if ((p.isWindCutter || p.isWaterArc) && p.curveDir && p.curveRate && p.remainingPower > 0.1) {
        const curAng = Math.atan2(p.vel.x, p.vel.z);
        const turnDecay = Math.max(0.15, 1 - p.age * (p.isWaterArc ? 0.58 : 0.72));
        const nextAng = curAng + p.curveDir * p.curveRate * turnDecay * dt;
        const hSpd = Math.max(4, Math.hypot(p.vel.x, p.vel.z));
        p.vel.x = Math.sin(nextAng) * hSpd;
        p.vel.z = Math.cos(nextAng) * hSpd;
      }

      p.pos.x += p.vel.x * dt;
      p.pos.y += p.vel.y * dt;
      p.pos.z += p.vel.z * dt;
      p.age += dt;
      p.rotationAngle += dt * (p.specialType === 'circle' || p.isCataclysm || p.isSeeking || p.isWindCutter || p.isWaterArc || p.isBubbling ? 5.8 : 0);

      // Illusionist Hallucination dissipates convincingly just before reaching the opponent!
      if (p.isHallucination && p.remainingPower > 0.1) {
        const traveled = Math.hypot(p.pos.x - p.originPos.x, p.pos.z - p.originPos.z);
        if (traveled >= (p.maxHallucinationDist ?? 12) || p.age >= 0.85) {
          this.spawnBurst(p.pos, 9, 'drop');
          this.spawnBurst(p.pos, 5, 'line');
          p.remainingPower = 0;
          continue;
        }
      }

      // Ricochet Mark bounces cleanly off arena side and back walls once
      if (p.bouncesLeft && p.bouncesLeft > 0) {
        let bounced = false;
        if (Math.abs(p.pos.x) >= ARENA_HALF_WIDTH - 0.5) {
          p.pos.x = Math.sign(p.pos.x) * (ARENA_HALF_WIDTH - 0.55);
          p.vel.x = -p.vel.x;
          bounced = true;
        }
        if (p.pos.z <= ARENA_Z_MIN + 0.5 || p.pos.z >= ARENA_Z_MAX - 0.5) {
          p.pos.z = p.pos.z <= ARENA_Z_MIN + 0.5 ? ARENA_Z_MIN + 0.55 : ARENA_Z_MAX - 0.55;
          p.vel.z = -p.vel.z;
          bounced = true;
        }
        if (bounced) {
          p.bouncesLeft--;
          p.hasBounced = true;
          // Bank-shot redirects subtly toward opponent on wall ricochet
          const foe = p.owner === 'player' ? this.opponent : this.player;
          const bdx = foe.pos.x - p.pos.x;
          const bdz = foe.pos.z - p.pos.z;
          const bLen = Math.max(1e-4, Math.hypot(bdx, bdz));
          p.vel.x = (bdx / bLen) * p.speed;
          p.vel.z = (bdz / bLen) * p.speed;
          this.spawnBurst(p.pos, 8, 'spark');
          this.spawnFloatingText(p.pos, 'RICOCHET!', true, 0.94);
          this.audio.playBlock(true);
        }
      }

      // Subtle throttled projectile flight pass sound when an enemy spell nears the player
      if (this.phase === 'PLAYING' && p.owner === 'opponent' && p.remainingPower >= 8) {
        const dPlayer = Math.hypot(p.pos.x - this.player.pos.x, p.pos.z - this.player.pos.z);
        if (dPlayer < 7.2 && dPlayer > 1.8) {
          this.audio.playProjectileFlight(p.remainingPower);
        }
      }

      if (p.splitPending && p.remainingPower > 0.1) {
        p.splitTimer -= dt;
        if (p.splitTimer <= 0) {
          p.splitPending = false;
          const baseSpd = Math.hypot(p.vel.x, p.vel.z);
          const baseAng = Math.atan2(p.vel.x, p.vel.z);
          const splitPower = p.remainingPower * 0.46;
          p.remainingPower = splitPower;
          p.originalPower = splitPower;

          for (const dAng of [-p.splitSpread, p.splitSpread]) {
            const ang = baseAng + dAng;
            const childStroke: NormalizedStroke = {
              points: p.stroke.points.map((pt) => ({ x: pt.x * 0.72, y: pt.y * 0.72 })),
              halfWidth: p.stroke.halfWidth * 0.72,
              halfHeight: p.stroke.halfHeight * 0.72,
              hitRadius: Math.max(0.55, p.stroke.hitRadius * 0.72),
              canonicalLength: splitPower,
            };
            spawnedSplits.push({
              ...p,
              id: this.nextEntityId++,
              pos: { ...p.pos },
              prevPos: { ...p.pos },
              vel: { x: Math.sin(ang) * baseSpd, y: p.vel.y, z: Math.cos(ang) * baseSpd },
              stroke: childStroke,
              hitRadius: childStroke.hitRadius,
              isEcho: true,
              splitPending: false,
              trail: [{ ...p.pos }],
            });
          }
          this.spawnBurst(p.pos, 7, 'spark');
        }
      }

      // Talaia Bubbling Ink: bursts into smaller fanning ink droplets mid-flight
      if (p.isBubbling && p.remainingPower > 0.1) {
        p.bubbleTimer = (p.bubbleTimer ?? 0.24) - dt;
        if (p.bubbleTimer <= 0) {
          p.isBubbling = false;
          const count = p.bubbleCount ?? 4;
          const baseSpd = Math.max(16, Math.hypot(p.vel.x, p.vel.z) * 0.96);
          const baseAng = Math.atan2(p.vel.x, p.vel.z);
          const dropPower = Math.max(5, Math.round(p.remainingPower * 0.42));
          for (let i = 0; i < count; i++) {
            const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
            const ang = baseAng + frac * 0.72;
            const dropStroke: NormalizedStroke = {
              points: [{ x: -0.26, y: 0 }, { x: 0, y: 0.26 }, { x: 0.26, y: 0 }, { x: 0, y: -0.26 }, { x: -0.26, y: 0 }],
              halfWidth: 0.28,
              halfHeight: 0.28,
              hitRadius: 0.48,
              canonicalLength: dropPower,
            };
            spawnedSplits.push({
              ...p,
              id: this.nextEntityId++,
              pos: { ...p.pos },
              prevPos: { ...p.pos },
              originPos: { ...p.pos },
              vel: { x: Math.sin(ang) * baseSpd, y: p.vel.y * 0.5, z: Math.cos(ang) * baseSpd },
              stroke: dropStroke,
              originalPower: dropPower,
              remainingPower: dropPower,
              hitRadius: 0.54,
              damageMultiplier: 0.85,
              isEcho: true,
              isBubbling: false,
              isDroplet: true,
              age: 0,
              maxAge: 2.0,
              trail: [{ ...p.pos }],
            });
          }
          p.remainingPower = 0;
          this.spawnBurst(p.pos, 10, 'drop');
          this.audio.playLightImpact();
          continue;
        }
      }

      p.trail.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z });
      if (p.trail.length > 7) p.trail.shift();
    }

    if (spawnedSplits.length > 0) this.projectiles.push(...spawnedSplits);
  }

  private resolveProjectileBarrierCollisions(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1) continue;
      for (const b of this.barriers) {
        if (b.hp <= 0) continue;

        if (b.kind === 'aegis_wall' || b.kind === 'reflective_wall') {
          const dPrev = (p.prevPos.x - b.x) * b.nx + (p.prevPos.z - b.z) * b.nz;
          const dCurr = (p.pos.x - b.x) * b.nx + (p.pos.z - b.z) * b.nz;
          const crossed = dPrev * dCurr <= 0 || Math.abs(dCurr) < 0.4;
          if (crossed && p.pos.y <= b.height + 0.5) {
            const tx = -b.nz;
            const tz = b.nx;
            const along = (p.pos.x - b.x) * tx + (p.pos.z - b.z) * tz;
            if (Math.abs(along) <= b.halfWidth + p.hitRadius * 0.45) {
              // Reflective Wall bounces weaker incoming ENEMY projectiles back!
              if (
                b.kind === 'reflective_wall' &&
                p.owner !== b.owner &&
                b.reflectMaxPower !== undefined &&
                p.remainingPower <= b.reflectMaxPower
              ) {
                p.owner = b.owner;
                p.vel.x = -p.vel.x;
                p.vel.z = -p.vel.z;
                p.pos.x += b.nx * 0.85;
                p.pos.z += b.nz * 0.85;
                p.remainingPower = Math.max(4, p.remainingPower * 0.85);
                p.age = 0;
                b.hp = Math.max(0, b.hp - 10);
                b.hitFlashTimer = 0.18;
                const owner = b.owner === 'player' ? this.player : this.opponent;
                owner.braceTimer = Math.max(owner.braceTimer, 0.3);
                if (b.owner === 'player') this.progressMetrics.blocks++;
                this.spawnBurst(p.pos, 8, 'spark');
                this.particles.push({
                  pos: { ...p.pos },
                  vel: { x: b.nx * 4.5, y: 0, z: b.nz * 4.5 },
                  life: 0,
                  maxLife: 0.34,
                  size: 0.85,
                  kind: 'reflect_arc',
                  angle: Math.atan2(b.nz, b.nx),
                  length: 0,
                });
                this.spawnFloatingText(
                  { x: p.pos.x, y: p.pos.y + 1.0, z: p.pos.z },
                  'REFLECT!',
                  true,
                  1.05
                );
                this.audio.playBlock(true);
                break;
              }

              const corroded = this.alchemyZones.some(
                (az) =>
                  az.kind !== 'volatile' &&
                  az.owner !== b.owner &&
                  Math.hypot(b.x - az.pos.x, b.z - az.pos.z) <= az.radius + Math.max(b.halfWidth, b.radius)
              );
              const dmg = Math.max(4, Math.round(p.remainingPower * 0.9 * (corroded ? 1.45 : 1.0)));
              b.hp = Math.max(0, b.hp - dmg);
              b.hitFlashTimer = 0.16;
              if (p.owner !== b.owner) {
                const owner = b.owner === 'player' ? this.player : this.opponent;
                owner.braceTimer = Math.max(owner.braceTimer, 0.28);
                if (b.owner === 'player') this.progressMetrics.blocks++;
              }
              this.spawnBurst(p.pos, 7, 'spark');
              this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
              this.spawnFloatingText(
                { x: p.pos.x, y: p.pos.y + 0.9, z: p.pos.z },
                'BLOCKED',
                true,
                0.92
              );
              if (p.isExplosive) this.triggerExplosion(p, p.pos);
              p.remainingPower = 0;
              this.audio.playBlock(false);
              this.audio.playProjectileDestroy();
              break;
            }
          }
        } else {
          // Iron Citadel / Aegis Dome
          if (p.owner === b.owner) continue;
          const dist = Math.hypot(p.pos.x - b.x, p.pos.z - b.z);
          if (dist <= b.radius + p.hitRadius * 0.35 && p.pos.y <= b.height + 0.5) {
            const dmg = Math.max(4, Math.round(p.remainingPower * 0.95));
            b.hp = Math.max(0, b.hp - dmg);
            b.hitFlashTimer = 0.16;
            const owner = b.owner === 'player' ? this.player : this.opponent;
            owner.braceTimer = Math.max(owner.braceTimer, 0.28);
            if (b.owner === 'player') this.progressMetrics.blocks++;
            this.spawnBurst(p.pos, 8, 'spark');
            this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
            this.spawnFloatingText(
              { x: p.pos.x, y: p.pos.y + 1.0, z: p.pos.z },
              b.kind === 'aegis_dome' ? 'DOME' : 'CITADEL',
              true,
              0.92
            );
            p.remainingPower = 0;
            this.audio.playBlock(false);
            this.audio.playProjectileDestroy();
            break;
          }
        }
      }
    }
  }

  private resolveProjectileObstacleCollisions(isDemo = false): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1) continue;
      const hit = segmentHitObstacle(p.prevPos, p.pos, Math.min(0.45, p.hitRadius * 0.35));
      if (hit) {
        const obs = hit.obstacle;
        this.spawnBurst(hit.hitPoint, isDemo ? 4 : 7, 'drop');
        this.spawnBurst(hit.hitPoint, isDemo ? 2 : 4, 'spark');
        if (!isDemo) {
          this.spawnProjectileDestroyFX(hit.hitPoint, p.remainingPower);
        }
        this.particles.push({
          pos: { ...hit.hitPoint },
          vel: { x: 0, y: 0, z: 0 },
          life: 0,
          maxLife: 0.26,
          size: 0.32 + p.remainingPower * 0.013,
          kind: 'ring',
          angle: 0,
          length: 0,
        });
        // Small ground mark right under obstacle/environment impact
        this.splats.push({
          pos: { x: hit.hitPoint.x, y: 0.03, z: hit.hitPoint.z },
          radius: 0.42 + Math.min(0.65, p.remainingPower * 0.012),
          seed: Math.random() * 100,
          life: 0,
          maxLife: 2.8,
          kind: 'impact',
        });

        if (!isDemo && p.bouncesLeft && p.bouncesLeft > 0) {
          // Ricochet Mark bounces off solid obstacles cleanly once!
          p.bouncesLeft--;
          p.hasBounced = true;
          const nx = hit.hitPoint.x - obs.x;
          const nz = hit.hitPoint.z - obs.z;
          const nLen = Math.max(1e-4, Math.hypot(nx, nz));
          const ux = nx / nLen;
          const uz = nz / nLen;
          const dot = p.vel.x * ux + p.vel.z * uz;
          p.vel.x = p.vel.x - 2 * dot * ux;
          p.vel.z = p.vel.z - 2 * dot * uz;
          p.pos.x = hit.hitPoint.x + ux * 0.65;
          p.pos.z = hit.hitPoint.z + uz * 0.65;
          this.spawnFloatingText(hit.hitPoint, 'RICOCHET!', true, 0.94);
          this.audio.playBlock(true);
          continue;
        }

        if (!isDemo && p.isExplosive) this.triggerExplosion(p, hit.hitPoint);

        if (!isDemo && obs.destructible && !obs.destroyed && obs.hp !== undefined) {
          const crateDmg = Math.max(1, Math.round(p.remainingPower * 0.85));
          obs.hp = Math.max(0, obs.hp - crateDmg);
          obs.hitFlashTimer = 0.14;
          if (obs.hp <= 0) {
            obs.destroyed = true;
            this.spawnCrateBreakFX({ x: obs.x, y: obs.height * 0.5, z: obs.z });
            this.spawnFloatingText(
              { x: obs.x, y: obs.height + 0.65, z: obs.z },
              'BREAK!',
              true,
              1.05
            );
            this.addUltCharge(p.owner === 'player' ? this.player : this.opponent, 6);
            this.audio.playHeavyImpact();
            this.audio.playProjectileDestroy();
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
          } else {
            this.spawnCrateSplinters(hit.hitPoint, 5);
            this.audio.playLightImpact();
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.12);
          }
        } else if (!isDemo) {
          this.audio.playProjectileDestroy();
          this.audio.playLightImpact();
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.09);
        }

        p.remainingPower = 0;
      }
    }
  }

  private resolveProjectileClashes(isDemo = false): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      const a = this.projectiles[i];
      if (a.remainingPower <= 0.1) continue;

      for (let j = i + 1; j < this.projectiles.length; j++) {
        const b = this.projectiles[j];
        if (b.remainingPower <= 0.1 || a.owner === b.owner) continue;

        const rSum = a.hitRadius + b.hitRadius;
        const { distSq, t } = minDistSqMovingSegments(a.prevPos, a.pos, b.prevPos, b.pos);

        if (distSq <= rSum * rSum) {
          const mid: Vec3 = {
            x: (a.prevPos.x + (a.pos.x - a.prevPos.x) * t + b.prevPos.x + (b.pos.x - b.prevPos.x) * t) * 0.5,
            y: (a.prevPos.y + (a.pos.y - a.prevPos.y) * t + b.prevPos.y + (b.pos.y - b.prevPos.y) * t) * 0.5,
            z: (a.prevPos.z + (a.pos.z - a.prevPos.z) * t + b.prevPos.z + (b.pos.z - b.prevPos.z) * t) * 0.5,
          };

          const effA = a.remainingPower * a.clashPowerMultiplier;
          const effB = b.remainingPower * b.clashPowerMultiplier;
          const clashIntensity = Math.min(effA, effB);
          const totalPower = effA + effB;
          let winnerTeam: FighterTeam | null = null;
          let winnerVel: Vec3 | null = null;

          if (Math.abs(effA - effB) <= 0.6) {
            a.remainingPower = 0;
            b.remainingPower = 0;
            if (!isDemo) {
              this.stats.clashesTied++;
              this.player.braceTimer = Math.max(this.player.braceTimer, 0.2);
              this.opponent.braceTimer = Math.max(this.opponent.braceTimer, 0.2);
              this.spawnFloatingText(mid, 'CANCEL!', true, 1.15);
            }
          } else if (effA > effB) {
            if (a.piercesLeft > 0) {
              a.piercesLeft--;
              a.remainingPower = Math.max(0, a.remainingPower - b.remainingPower * 0.45);
              if (!isDemo) this.spawnFloatingText(mid, 'PIERCE!', true, 1.12);
            } else {
              a.remainingPower = Math.max(
                0,
                a.remainingPower - b.remainingPower * (b.clashPowerMultiplier / a.clashPowerMultiplier)
              );
            }
            b.remainingPower = 0;
            winnerTeam = a.owner;
            winnerVel = a.vel;
            if (!isDemo) {
              const winnerFighter = a.owner === 'player' ? this.player : this.opponent;
              winnerFighter.braceTimer = Math.max(winnerFighter.braceTimer, 0.22);
              this.addUltCharge(winnerFighter, 10);
              this.triggerBorrowedTime(winnerFighter);
              if (a.owner === 'player') {
                this.stats.clashesWon++;
                this.spawnFloatingText(mid, 'CLASH WIN!', true, 1.08);
              } else {
                this.stats.clashesLost++;
                this.spawnFloatingText(mid, 'BROKEN!', false, 0.96);
              }
            }
          } else {
            if (b.piercesLeft > 0) {
              b.piercesLeft--;
              b.remainingPower = Math.max(0, b.remainingPower - a.remainingPower * 0.45);
              if (!isDemo) this.spawnFloatingText(mid, 'PIERCE!', true, 1.12);
            } else {
              b.remainingPower = Math.max(
                0,
                b.remainingPower - a.remainingPower * (a.clashPowerMultiplier / b.clashPowerMultiplier)
              );
            }
            a.remainingPower = 0;
            winnerTeam = b.owner;
            winnerVel = b.vel;
            if (!isDemo) {
              const winnerFighter = b.owner === 'player' ? this.player : this.opponent;
              winnerFighter.braceTimer = Math.max(winnerFighter.braceTimer, 0.22);
              this.addUltCharge(winnerFighter, 10);
              this.triggerBorrowedTime(winnerFighter);
              if (b.owner === 'player') {
                this.stats.clashesWon++;
                this.spawnFloatingText(mid, 'CLASH WIN!', true, 1.08);
              } else {
                this.stats.clashesLost++;
                this.spawnFloatingText(mid, 'BROKEN!', false, 0.96);
              }
            }
          }

          this.spawnClashFX(mid, clashIntensity, totalPower, winnerTeam, winnerVel);
          if (!isDemo) {
            this.hitstopTimer = clashIntensity >= 24 ? 0.052 : 0.036;
            this.shakeIntensity = Math.min(0.7, 0.16 + totalPower * 0.005);
            this.audio.playClash(clashIntensity);
          }

          if (a.remainingPower <= 0.1) break;
        }
      }
    }
  }

  private resolveDecoyHits(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1) continue;
      for (const d of this.decoys) {
        if (d.owner === p.owner || d.life >= d.maxLife) continue;
        const dh = Math.hypot(p.pos.x - d.pos.x, p.pos.z - d.pos.z);
        if (dh <= p.hitRadius * 0.65 + FIGHTER_RADIUS && Math.abs(p.pos.y - 1.2) <= 1.3) {
          d.life = d.maxLife;
          this.spawnBurst({ x: d.pos.x, y: 1.2, z: d.pos.z }, 12, 'drop');
          this.spawnFloatingText({ x: d.pos.x, y: 2.6, z: d.pos.z }, 'DECOY!', true, 1.02);
          if (p.isThunder) this.triggerThunderChain(p, { x: d.pos.x, y: 1.2, z: d.pos.z });
          p.remainingPower = 0;
          break;
        }
      }
    }
  }

  private resolveConstructHits(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1 || p.isHallucination) continue;
      for (const c of this.constructs) {
        if (c.owner === p.owner || c.hp <= 0 || c.life >= c.maxLife) continue;
        const dh = Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z);
        if (dh <= p.hitRadius * 0.65 + c.radius && p.pos.y <= c.pos.y + c.height + 0.65) {
          // Datu Battlefield Insight passive: +20% bonus damage to revealed enemy constructs
          const insightMult = p.characterId === 'tactician' ? 1.2 : 1.0;
          const dmg = Math.max(4, Math.round(p.remainingPower * 0.95 * insightMult));
          c.hp -= dmg;
          c.hitFlashTimer = 0.14;
          this.spawnBurst(p.pos, 7, 'spark');
          this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
          if (c.hp <= 0) {
            c.hp = 0;
            this.spawnCrateBreakFX({ x: c.pos.x, y: c.pos.y + c.height * 0.5, z: c.pos.z });
            this.spawnFloatingText(
              { x: c.pos.x, y: c.pos.y + c.height + 0.7, z: c.pos.z },
              'SHATTER!',
              true,
              0.96
            );
            this.audio.playProjectileDestroy();
          } else {
            this.audio.playLightImpact();
          }
          p.remainingPower = 0;
          break;
        }
      }
    }
  }

  private updateTripwires(dt: number): void {
    for (const tw of this.tripwires) {
      tw.life += dt;
      if (tw.triggered) continue;
      const target = tw.owner === 'player' ? this.opponent : this.player;
      if (target.pos.y > 1.25) continue; // Can jump over tripwire!
      const sx = tw.x2 - tw.x1;
      const sz = tw.z2 - tw.z1;
      const segLenSq = sx * sx + sz * sz;
      if (segLenSq < 1e-4) continue;
      const t = Math.max(0, Math.min(1, ((target.pos.x - tw.x1) * sx + (target.pos.z - tw.z1) * sz) / segLenSq));
      const cx = tw.x1 + sx * t;
      const cz = tw.z1 + sz * t;
      if (Math.hypot(target.pos.x - cx, target.pos.z - cz) <= FIGHTER_RADIUS + 0.48) {
        tw.triggered = true;
        tw.life = tw.maxLife;
        target.dashTimer = 0;
        if (tw.isTripline) {
          target.slowTimer = Math.max(target.slowTimer, 3.0);
          this.clearDrawingPreview(target.team, true);
          const ddx = target.pos.x - cx;
          const ddz = target.pos.z - cz;
          const dLen = Math.max(1e-4, Math.hypot(ddx, ddz));
          this.applyDamage(target, 12, false, 'DISRUPTED!', {
            dirX: ddx / dLen,
            dirZ: ddz / dLen,
            knockbackMult: 1.05,
          });
          this.spawnBurst({ x: cx, y: 0.7, z: cz }, 14, 'spark');
        } else {
          target.slowTimer = Math.max(target.slowTimer, 2.4);
          this.applyDamage(target, 7, false, 'TRIPPED!');
          this.spawnBurst({ x: cx, y: 0.4, z: cz }, 10, 'spark');
        }
        if (tw.owner === 'player') {
          this.progressMetrics.trapHits = (this.progressMetrics.trapHits ?? 0) + 1;
        }
        this.audio.playLightImpact();
      }
    }
    this.tripwires = this.tripwires.filter((t) => !t.triggered && t.life < t.maxLife);
  }

  private updateMirageCurtains(dt: number): void {
    for (const mc of this.mirageCurtains) {
      mc.life += dt;
    }
    this.mirageCurtains = this.mirageCurtains.filter((c) => c.life < c.maxLife);
  }

  private updateStasisSeals(dt: number): void {
    for (const s of this.stasisSeals) {
      s.life += dt;
      s.spinAngle += dt * 4.2;

      if (s.caughtProjectileId === null) {
        for (const p of this.projectiles) {
          if (p.owner === s.owner || p.remainingPower <= 0.1 || p.isHallucination || p.isCataclysm) continue;
          const dist = Math.hypot(p.pos.x - s.pos.x, p.pos.z - s.pos.z);
          if (dist <= s.radius && Math.abs(p.pos.y - s.pos.y) <= 2.3) {
            s.caughtProjectileId = p.id;
            s.holdTimer = 1.25;
            p.frozenTimer = 1.25;
            if (s.owner === 'player') {
              this.progressMetrics.stasisCatches = (this.progressMetrics.stasisCatches ?? 0) + 1;
            }
            this.spawnBurst(p.pos, 9, 'spark');
            this.spawnFloatingText({ x: p.pos.x, y: p.pos.y + 1.0, z: p.pos.z }, 'STASIS!', true, 1.05);
            this.audio.playBlock(true);
            break;
          }
        }
      } else {
        s.holdTimer -= dt;
        if (s.holdTimer <= 0) {
          const proj = this.projectiles.find((p) => p.id === s.caughtProjectileId);
          if (proj && proj.remainingPower > 0.1) {
            const target = s.owner === 'player' ? this.opponent : this.player;
            const dx = target.pos.x - proj.pos.x;
            const dy = target.pos.y + 1.3 - proj.pos.y;
            const dz = target.pos.z - proj.pos.z;
            const len = Math.max(1e-4, Math.hypot(dx, dy, dz));
            const newSpd = Math.max(24, proj.speed * 1.2);
            proj.owner = s.owner;
            proj.vel = { x: (dx / len) * newSpd, y: (dy / len) * newSpd, z: (dz / len) * newSpd };
            proj.speed = newSpd;
            proj.frozenTimer = 0;
            proj.age = 0;
            proj.hasted = true;
            this.spawnBurst(proj.pos, 10, 'spark');
            this.spawnFloatingText({ x: proj.pos.x, y: proj.pos.y + 1.0, z: proj.pos.z }, 'RELEASE!', true, 1.02);
            this.audio.playCast(proj.remainingPower, true);
          }
          s.life = s.maxLife;
        }
      }
    }
    this.stasisSeals = this.stasisSeals.filter((s) => s.life < s.maxLife);
  }

  private updateConstructs(dt: number): void {
    for (const c of this.constructs) {
      c.life += dt;
      c.animPhase += dt * (c.kind === 'hound' ? 12 : c.kind === 'wisp' ? 6 : 3.4);
      if (c.hitFlashTimer > 0) c.hitFlashTimer = Math.max(0, c.hitFlashTimer - dt);
      if (c.hp <= 0 || c.life >= c.maxLife) {
        if (c.life >= c.maxLife && c.hp > 0) this.spawnBurst(c.pos, 7, 'drop');
        continue;
      }

      const enemyFighter = c.owner === 'player' ? this.opponent : this.player;
      // Datu Decoy Marker attracts enemy constructs within 18u!
      const decoyTarget = this.decoyMarkers.find(
        (m) =>
          m.owner !== c.owner &&
          m.hp > 0 &&
          m.life < m.maxLife &&
          Math.hypot(m.pos.x - c.pos.x, m.pos.z - c.pos.z) <= 18
      );
      const targetPos = decoyTarget ? decoyTarget.pos : enemyFighter.pos;
      const targetRad = decoyTarget ? decoyTarget.radius : FIGHTER_RADIUS;
      const dx = targetPos.x - c.pos.x;
      const dz = targetPos.z - c.pos.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const dirX = dx / dist;
      const dirZ = dz / dist;

      if (c.kind === 'hound') {
        c.vel.x = dirX * c.speed;
        c.vel.z = dirZ * c.speed;
        c.pos.x += c.vel.x * dt;
        c.pos.z += c.vel.z * dt;
        resolveFighterObstacleCollisions(c.pos, c.radius * 0.8);
        c.pos.x = Math.max(-ARENA_HALF_WIDTH + 0.8, Math.min(ARENA_HALF_WIDTH - 0.8, c.pos.x));
        c.pos.z = Math.max(ARENA_Z_MIN + 0.8, Math.min(ARENA_Z_MAX - 0.8, c.pos.z));
        if (decoyTarget && dist <= c.radius + targetRad + 0.25) {
          decoyTarget.hp = Math.max(0, decoyTarget.hp - c.damage);
          decoyTarget.hitFlashTimer = 0.14;
          this.spawnBurst(c.pos, 8, 'spark');
          c.hp = 0;
        } else if (!decoyTarget && dist <= c.radius + FIGHTER_RADIUS + 0.2 && enemyFighter.pos.y < 1.15) {
          this.applyDamage(enemyFighter, c.damage, false, 'BITE!', { dirX, dirZ, knockbackMult: 0.7 });
          if (c.owner === 'player') {
            this.progressMetrics.constructHits = (this.progressMetrics.constructHits ?? 0) + 1;
          }
          this.spawnBurst(c.pos, 10, 'drop');
          c.hp = 0;
        }
      } else if (c.kind === 'turret') {
        c.attackTimer -= dt;
        if (c.attackTimer <= 0) {
          c.attackTimer = 1.35;
          const sp: Vec3 = { x: c.pos.x, y: c.pos.y + 1.35, z: c.pos.z };
          const tdy = targetPos.y + (decoyTarget ? 0.9 : 1.25) - sp.y;
          const len = Math.max(1e-4, Math.hypot(dx, tdy, dz));
          const spd = 28.0;
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: c.owner,
            characterId: 'summoner',
            pos: { ...sp },
            prevPos: { ...sp },
            originPos: { ...sp },
            vel: { x: (dx / len) * spd, y: (tdy / len) * spd, z: (dz / len) * spd },
            stroke: {
              points: [{ x: 0, y: 0.45 }, { x: 0.35, y: 0 }, { x: 0, y: -0.45 }, { x: -0.35, y: 0 }, { x: 0, y: 0.45 }],
              halfWidth: 0.38,
              halfHeight: 0.45,
              hitRadius: 0.6,
              canonicalLength: 9,
            },
            originalPower: 9,
            remainingPower: 9,
            inkCost: 0,
            hitRadius: 0.62,
            speed: spd,
            damageMultiplier: 0.9,
            clashPowerMultiplier: 0.8,
            specialType: 'diamond',
            skillId: 'turret_glyph',
            isOrdinary: false,
            age: 0,
            maxAge: 2.3,
            isEcho: true,
            pierceFreeClashUsed: false,
            piercesLeft: 0,
            isExplosive: false,
            explosiveRadius: 0,
            isFrost: false,
            frostDuration: 0,
            isThunder: false,
            chainRange: 0,
            isCataclysm: false,
            isSeeking: false,
            seekTurnRate: 0,
            splitPending: false,
            splitTimer: 0,
            splitSpread: 0,
            rotationAngle: 0,
            trail: [{ ...sp }],
            isTurretDart: true,
          });
          this.spawnBurst(sp, 4, 'spark');
        }
      } else if (c.kind === 'wisp') {
        c.orbitAngle += dt * 3.1;
        const flankX = -dirZ * Math.sin(c.orbitAngle) * 2.8;
        const flankZ = dirX * Math.sin(c.orbitAngle) * 2.8;
        c.vel.x = (dirX + flankX * 0.35) * c.speed;
        c.vel.z = (dirZ + flankZ * 0.35) * c.speed;
        const vLen = Math.max(1e-4, Math.hypot(c.vel.x, c.vel.z));
        c.pos.x += (c.vel.x / vLen) * c.speed * dt;
        c.pos.z += (c.vel.z / vLen) * c.speed * dt;
        c.pos.y = 1.4 + Math.sin(c.animPhase) * 0.35;
        if (decoyTarget && dist <= c.radius + targetRad + 0.2) {
          decoyTarget.hp = Math.max(0, decoyTarget.hp - c.damage);
          decoyTarget.hitFlashTimer = 0.14;
          this.spawnBurst(c.pos, 8, 'spark');
          c.hp = 0;
        } else if (!decoyTarget && dist <= c.radius + FIGHTER_RADIUS + 0.15 && Math.abs(enemyFighter.pos.y + 1.2 - c.pos.y) < 1.35) {
          this.applyDamage(enemyFighter, c.damage, false, 'WISP!', { dirX, dirZ, knockbackMult: 0.45 });
          if (c.owner === 'player') {
            this.progressMetrics.constructHits = (this.progressMetrics.constructHits ?? 0) + 1;
          }
          this.spawnBurst(c.pos, 8, 'spark');
          c.hp = 0;
        }
      } else if (c.kind === 'titan') {
        c.vel.x = dirX * c.speed;
        c.vel.z = dirZ * c.speed;
        c.pos.x += c.vel.x * dt;
        c.pos.z += c.vel.z * dt;
        c.pos.x = Math.max(-ARENA_HALF_WIDTH + 1.4, Math.min(ARENA_HALF_WIDTH - 1.4, c.pos.x));
        c.pos.z = Math.max(ARENA_Z_MIN + 1.4, Math.min(ARENA_Z_MAX - 1.4, c.pos.z));
        // Smash destructible crates on contact!
        for (const obs of ARENA_OBSTACLES) {
          if (!obs.destructible || obs.destroyed) continue;
          if (Math.hypot(obs.x - c.pos.x, obs.z - c.pos.z) <= c.radius + obs.radius + 0.25) {
            obs.destroyed = true;
            obs.hp = 0;
            this.spawnCrateBreakFX({ x: obs.x, y: obs.height * 0.5, z: obs.z });
            this.audio.playHeavyImpact();
          }
        }
        c.attackTimer = Math.max(0, c.attackTimer - dt);
        if (dist <= c.radius + targetRad + 0.3 && c.attackTimer <= 0) {
          c.attackTimer = 1.65;
          if (decoyTarget) {
            decoyTarget.hp = Math.max(0, decoyTarget.hp - c.damage);
            decoyTarget.hitFlashTimer = 0.18;
            this.spawnBurst(decoyTarget.pos, 12, 'spark');
          } else {
            this.applyDamage(enemyFighter, c.damage, false, 'COLOSSUS!', { dirX, dirZ, heavy: true, knockbackMult: 1.45 });
            if (c.owner === 'player') {
              this.progressMetrics.constructHits = (this.progressMetrics.constructHits ?? 0) + 1;
            }
          }
          this.particles.push({
            pos: { x: c.pos.x, y: 0.4, z: c.pos.z },
            vel: { x: 0, y: 0, z: 0 },
            life: 0,
            maxLife: 0.42,
            size: 1.35,
            kind: 'ring',
            angle: 0,
            length: 0,
          });
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
          this.audio.playHeavyImpact();
        }
      }
    }
    this.constructs = this.constructs.filter((c) => c.hp > 0 && c.life < c.maxLife);
  }

  private updateStarfallBeams(dt: number): void {
    for (const beam of this.starfallBeams) {
      if (!beam.fired) {
        beam.telegraphTimer -= dt;
        if (beam.telegraphTimer <= 0) {
          beam.fired = true;
          this.fireStarfallBeam(beam);
        }
      } else {
        beam.activeTimer -= dt;
      }
    }
    this.starfallBeams = this.starfallBeams.filter((b) => !b.fired || b.activeTimer > 0);
  }

  private fireStarfallBeam(beam: StarfallBeamEntity): void {
    const endX = beam.origin.x + beam.dirX * beam.maxLength;
    const endZ = beam.origin.z + beam.dirZ * beam.maxLength;
    let bestLen = beam.maxLength;

    // Intersect obstacles: shatter wooden destructible crates, stop at solid tall obstacles
    for (const obs of ARENA_OBSTACLES) {
      if (obs.destroyed) continue;
      const ox = obs.x - beam.origin.x;
      const oz = obs.z - beam.origin.z;
      const proj = ox * beam.dirX + oz * beam.dirZ;
      if (proj < 0 || proj > bestLen) continue;
      const perp = Math.abs(ox * -beam.dirZ + oz * beam.dirX);
      if (perp <= obs.radius + 0.55) {
        if (obs.destructible) {
          obs.destroyed = true;
          obs.hp = 0;
          this.spawnCrateBreakFX({ x: obs.x, y: obs.height * 0.5, z: obs.z });
        } else if (obs.height >= 2.2) {
          bestLen = Math.min(bestLen, proj);
        }
      }
    }
    beam.actualLength = bestLen;

    // Clamp to arena boundary
    for (let t = 0; t <= bestLen; t += 1.0) {
      const px = beam.origin.x + beam.dirX * t;
      const pz = beam.origin.z + beam.dirZ * t;
      if (Math.abs(px) > ARENA_HALF_WIDTH + 0.5 || pz < ARENA_Z_MIN - 0.5 || pz > ARENA_Z_MAX + 0.5) {
        beam.actualLength = t;
        break;
      }
    }

    // Vaporize weaker enemy projectiles along the rail line
    for (const p of this.projectiles) {
      if (p.owner === beam.owner || p.remainingPower <= 0.1 || p.remainingPower > 32) continue;
      const px = p.pos.x - beam.origin.x;
      const pz = p.pos.z - beam.origin.z;
      const proj = px * beam.dirX + pz * beam.dirZ;
      if (proj < 0 || proj > beam.actualLength) continue;
      const perp = Math.abs(px * -beam.dirZ + pz * beam.dirX);
      if (perp <= p.hitRadius + 0.75) {
        this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
        p.remainingPower = 0;
      }
    }

    // Check target hit along locked rail line
    const target = beam.owner === 'player' ? this.opponent : this.player;
    const tx = target.pos.x - beam.origin.x;
    const tz = target.pos.z - beam.origin.z;
    const tProj = tx * beam.dirX + tz * beam.dirZ;
    const tPerp = Math.abs(tx * -beam.dirZ + tz * beam.dirX);
    if (tProj >= 0 && tProj <= beam.actualLength && tPerp <= FIGHTER_RADIUS + 0.85) {
      this.applyDamage(target, 38, false, 'STARFALL!', {
        dirX: beam.dirX,
        dirZ: beam.dirZ,
        heavy: true,
        knockbackMult: 1.4,
      });
      this.hitstopTimer = 0.068;
    }

    const fxEnd = {
      x: beam.origin.x + beam.dirX * Math.min(beam.actualLength, Math.hypot(endX - beam.origin.x, endZ - beam.origin.z)),
      y: beam.origin.y,
      z: beam.origin.z + beam.dirZ * beam.actualLength,
    };
    this.spawnBurst(fxEnd, 12, 'spark');
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
    this.audio.playHeavyImpact();
  }

  private updateEchoReplays(dt: number): void {
    for (const er of this.echoReplays) {
      er.delay -= dt;
      if (er.delay <= 0) {
        const caster = er.owner === 'player' ? this.player : this.opponent;
        const target = er.owner === 'player' ? this.opponent : this.player;
        const stroke = normalizeStrokeForWorld(er.rawPoints, er.canvasWidth, er.canvasHeight, er.inkCost, null);
        const dx = target.pos.x - er.originPos.x;
        const dy = target.pos.y + 1.3 - er.originPos.y;
        const dz = target.pos.z - er.originPos.z;
        const len = Math.max(1e-4, Math.hypot(dx, dy, dz));
        const speed = BASE_PROJECTILE_SPEED * this.getFighterSpeedMult(caster) * 0.95;
        this.projectiles.push({
          id: this.nextEntityId++,
          owner: er.owner,
          characterId: caster.characterId,
          pos: { ...er.originPos },
          prevPos: { ...er.originPos },
          originPos: { ...er.originPos },
          vel: { x: (dx / len) * speed, y: (dy / len) * speed, z: (dz / len) * speed },
          stroke,
          originalPower: er.inkCost,
          remainingPower: er.inkCost,
          inkCost: 0,
          hitRadius: stroke.hitRadius,
          speed,
          damageMultiplier: 0.9,
          clashPowerMultiplier: 0.95,
          specialType: 'diamond',
          skillId: 'temporal_echo',
          isOrdinary: false,
          age: 0,
          maxAge: 2.8,
          isEcho: true,
          pierceFreeClashUsed: false,
          piercesLeft: 0,
          isExplosive: false,
          explosiveRadius: 0,
          isFrost: false,
          frostDuration: 0,
          isThunder: false,
          chainRange: 0,
          isCataclysm: false,
          isSeeking: false,
          seekTurnRate: 0,
          splitPending: false,
          splitTimer: 0,
          splitSpread: 0,
          rotationAngle: 0,
          trail: [{ ...er.originPos }],
          isTemporalEcho: true,
        });
        this.spawnBurst(er.originPos, 10, 'spark');
        this.audio.playArcanistPierce();
      }
    }
    this.echoReplays = this.echoReplays.filter((er) => er.delay > 0);
  }

  private updateRewindTelegraphs(dt: number): void {
    for (const rw of this.rewindTelegraphs) {
      rw.timer -= dt;
      if (rw.timer <= 0) {
        const caster = rw.owner === 'player' ? this.player : this.opponent;
        const oldPos = { ...caster.pos };
        caster.pos.x = rw.targetPos.x;
        caster.pos.y = rw.targetPos.y;
        caster.pos.z = rw.targetPos.z;
        resolveFighterObstacleCollisions(caster.pos, FIGHTER_RADIUS);
        caster.ink = Math.max(caster.ink, Math.min(MAX_INK, rw.targetInk));
        caster.rewindInvulnTimer = 0.25;
        caster.knockbackVel = { x: 0, y: 0 };
        caster.slowTimer = 0;
        caster.skillCooldowns.skill1 = Math.max(0, caster.skillCooldowns.skill1 - 2.0);
        caster.skillCooldowns.skill2 = Math.max(0, caster.skillCooldowns.skill2 - 2.0);
        caster.skillCooldowns.skill3 = Math.max(0, caster.skillCooldowns.skill3 - 2.0);
        this.spawnBurst(oldPos, 12, 'vortex');
        this.spawnBurst(caster.pos, 14, 'spark');
        this.spawnFloatingText(
          { x: caster.pos.x, y: caster.pos.y + 3.0, z: caster.pos.z },
          'REWOUND!',
          true,
          1.08
        );
        this.audio.playArcanistGravity();
      }
    }
    this.rewindTelegraphs = this.rewindTelegraphs.filter((r) => r.timer > 0);
  }

  // ===== AMIHAN (WINDCALLER) HELPERS =====
  private triggerGust(caster: FighterState, dirX: number, dirZ: number): void {
    const target = caster.team === 'player' ? this.opponent : this.player;
    this.spawnBurst(
      { x: caster.pos.x + dirX * 1.4, y: caster.pos.y + 1.3, z: caster.pos.z + dirZ * 1.4 },
      12,
      'line'
    );
    this.particles.push({
      pos: { x: caster.pos.x + dirX * 2.1, y: caster.pos.y + 1.1, z: caster.pos.z + dirZ * 2.1 },
      vel: { x: dirX * 14, y: 0, z: dirZ * 14 },
      life: 0,
      maxLife: 0.32,
      size: 2.2,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    let deflected = 0;
    for (const p of this.projectiles) {
      if (p.owner === caster.team || p.remainingPower <= 0.1 || p.isCataclysm) continue;
      const rx = p.pos.x - caster.pos.x;
      const rz = p.pos.z - caster.pos.z;
      const dist = Math.hypot(rx, rz);
      if (dist > 11.5) continue;
      const dot = dist > 1e-3 ? (rx * dirX + rz * dirZ) / dist : 1;
      if (dot > -0.15) {
        const pushSpd = Math.max(16, p.speed * 1.05);
        p.vel.x = dirX * pushSpd + (rx / Math.max(1, dist)) * 6;
        p.vel.z = dirZ * pushSpd + (rz / Math.max(1, dist)) * 6;
        p.remainingPower *= 0.78;
        p.windDisrupted = true;
        this.spawnBurst(p.pos, 6, 'line');
        deflected++;
      }
    }
    const tdx = target.pos.x - caster.pos.x;
    const tdz = target.pos.z - caster.pos.z;
    const tDist = Math.hypot(tdx, tdz);
    if (tDist <= 9.5) {
      const tDot = tDist > 1e-3 ? (tdx * dirX + tdz * dirZ) / tDist : 1;
      if (tDot > 0.1) {
        this.applyDamage(target, 6, false, 'GUST!', {
          dirX,
          dirZ,
          knockbackMult: 1.5,
        });
      }
    }
    this.announceSkill(caster, deflected > 0 ? 'DEFLECT!' : 'GUST!');
    this.audio.playDash();
  }

  private spawnWindZone(
    caster: FighterState,
    kind: 'cyclone' | 'tempest',
    aimTarget: Vec3,
    dirX: number,
    dirZ: number
  ): void {
    const isTempest = kind === 'tempest';
    const placeDist = isTempest ? 4.5 : Math.min(8.5, Math.hypot(aimTarget.x - caster.pos.x, aimTarget.z - caster.pos.z) * 0.55);
    const pos: Vec3 = {
      x: Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, caster.pos.x + dirX * placeDist)),
      y: 0.1,
      z: Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, caster.pos.z + dirZ * placeDist)),
    };
    this.windZones.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind,
      pos,
      vel: isTempest ? { x: dirX * 4.4, y: 0, z: dirZ * 4.4 } : { x: 0, y: 0, z: 0 },
      radius: isTempest ? 5.8 : 4.2,
      life: 0,
      maxLife: isTempest ? 5.5 : 5.0,
      spinAngle: 0,
      tickTimer: 0.65,
    });
    this.spawnBurst(pos, isTempest ? 18 : 12, 'vortex');
    this.announceSkill(caster, isTempest ? 'TEMPEST!' : 'CYCLONE!');
    this.audio.playArcanistGravity();
  }

  private updateWindZones(dt: number): void {
    for (const wz of this.windZones) {
      wz.life += dt;
      wz.spinAngle += dt * (wz.kind === 'tempest' ? 5.5 : 7.0);
      if (wz.kind === 'tempest') {
        const foe = wz.owner === 'player' ? this.opponent : this.player;
        const dx = foe.pos.x - wz.pos.x;
        const dz = foe.pos.z - wz.pos.z;
        const d = Math.max(1e-3, Math.hypot(dx, dz));
        wz.vel.x += ((dx / d) * 4.6 - wz.vel.x) * Math.min(1, dt * 1.4);
        wz.vel.z += ((dz / d) * 4.6 - wz.vel.z) * Math.min(1, dt * 1.4);
        wz.pos.x = Math.max(-ARENA_HALF_WIDTH + 2, Math.min(ARENA_HALF_WIDTH - 2, wz.pos.x + wz.vel.x * dt));
        wz.pos.z = Math.max(ARENA_Z_MIN + 2, Math.min(ARENA_Z_MAX - 2, wz.pos.z + wz.vel.z * dt));

        wz.tickTimer -= dt;
        if (wz.tickTimer <= 0 && Math.hypot(foe.pos.x - wz.pos.x, foe.pos.z - wz.pos.z) <= wz.radius) {
          wz.tickTimer = 1.05;
          this.applyDamage(foe, 5, false, 'GALE!', {
            dirX: -dz / d,
            dirZ: dx / d,
            knockbackMult: 0.65,
          });
          if (wz.owner === 'player') {
            this.progressMetrics.windDisrupts = (this.progressMetrics.windDisrupts ?? 0) + 1;
          }
        }
      }

      // Redirect projectiles swirling through cyclone/tempest
      for (const p of this.projectiles) {
        if (p.remainingPower <= 0.1 || p.isCataclysm) continue;
        if (wz.kind === 'tempest' && p.owner === wz.owner) continue;
        const rx = p.pos.x - wz.pos.x;
        const rz = p.pos.z - wz.pos.z;
        const dist = Math.hypot(rx, rz);
        if (dist <= wz.radius) {
          const safeD = Math.max(0.25, dist);
          const tx = dist > 0.15 ? -rz / safeD : 1;
          const tz = dist > 0.15 ? rx / safeD : 0;
          const strength = wz.kind === 'tempest' ? 28.0 : 21.0;
          p.vel.x += tx * strength * dt;
          p.vel.z += tz * strength * dt;
          if (wz.kind === 'tempest') {
            p.remainingPower = Math.max(0, p.remainingPower - 5.5 * dt);
            p.windDisrupted = true;
          }
          const hSpd = Math.hypot(p.vel.x, p.vel.z);
          if (hSpd > 1e-3 && hSpd > p.speed * 1.15) {
            p.vel.x = (p.vel.x / hSpd) * p.speed * 1.15;
            p.vel.z = (p.vel.z / hSpd) * p.speed * 1.15;
          }
        }
      }
    }
    this.windZones = this.windZones.filter((wz) => wz.life < wz.maxLife);
  }

  // ===== BAYANI (VANGUARD) HELPERS =====
  private triggerCounterforce(caster: FighterState): void {
    caster.counterforceTimer = caster.resolveTimer > 0 ? 1.85 : 1.45;
    caster.braceTimer = 0.55;
    this.announceSkill(caster, caster.resolveTimer > 0 ? 'RESOLVE GUARD!' : 'COUNTERFORCE!');
    this.spawnBurst({ x: caster.pos.x, y: caster.pos.y + 1.2, z: caster.pos.z }, 8, 'spark');
    this.audio.playBlock(false);
  }

  private triggerChargeLine(caster: FighterState, dirX: number, dirZ: number): void {
    caster.chargeLineTimer = caster.resolveTimer > 0 ? 0.62 : 0.5;
    caster.chargeLineDir = { x: dirX, y: dirZ };
    caster.chargeLineHitDone = false;
    caster.braceTimer = 0.55;
    if (caster.resolveTimer > 0) caster.resolveTimer = 0;
    this.announceSkill(caster, 'CHARGE LINE!');
    this.spawnBurst(caster.pos, 10, 'line');
    this.audio.playDash();
  }

  private triggerRetaliation(caster: FighterState): void {
    caster.retaliationTimer = 4.5;
    this.announceSkill(caster, 'RETALIATION!');
    this.particles.push({
      pos: { x: caster.pos.x, y: caster.pos.y + 0.9, z: caster.pos.z },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.38,
      size: 1.5,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    this.audio.playBlock(true);
  }

  private triggerLastStand(caster: FighterState, target: FighterState): void {
    caster.lastStandTimer = 4.0;
    caster.braceTimer = 0.7;
    const dx = target.pos.x - caster.pos.x;
    const dz = target.pos.z - caster.pos.z;
    const dLen = Math.max(1e-4, Math.hypot(dx, dz));
    const dirX = dx / dLen;
    const dirZ = dz / dLen;

    // Immediate wide shockwave ring pushing nearby projectiles & hurting close foes
    for (const p of this.projectiles) {
      if (p.owner !== caster.team && Math.hypot(p.pos.x - caster.pos.x, p.pos.z - caster.pos.z) <= 6.5) {
        this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
        p.remainingPower = 0;
      }
    }
    if (dLen <= 7.5) {
      this.applyDamage(target, 18, false, 'LAST STAND!', { dirX, dirZ, heavy: true, knockbackMult: 1.45 });
    }
    // Launch a heavy vanguard counterattack spear bolt (consumes stored Retaliation too!)
    const bonus = caster.retaliationStored > 0 ? caster.retaliationStored / DAMAGE_PER_POWER : 0;
    caster.retaliationStored = 0;
    caster.retaliationTimer = 0;
    const power = 32 + bonus;
    const sp: Vec3 = { x: caster.pos.x + dirX * 1.25, y: caster.pos.y + 1.4, z: caster.pos.z + dirZ * 1.25 };
    const spd = 31.0;
    this.projectiles.push({
      id: this.nextEntityId++,
      owner: caster.team,
      characterId: caster.characterId,
      pos: { ...sp },
      prevPos: { ...sp },
      originPos: { ...sp },
      vel: { x: dirX * spd, y: 0, z: dirZ * spd },
      stroke: {
        points: [{ x: 0, y: 0.7 }, { x: 0.85, y: 0 }, { x: 0, y: -0.7 }, { x: -0.85, y: 0 }, { x: 0, y: 0.7 }],
        halfWidth: 0.85,
        halfHeight: 0.7,
        hitRadius: 1.0,
        canonicalLength: power,
      },
      originalPower: power,
      remainingPower: power,
      inkCost: 0,
      hitRadius: 1.15,
      speed: spd,
      damageMultiplier: 1.1,
      clashPowerMultiplier: 1.45,
      specialType: 'diamond',
      skillId: 'breaker_charge',
      isOrdinary: false,
      age: 0,
      maxAge: 2.6,
      isEcho: false,
      pierceFreeClashUsed: false,
      piercesLeft: 1,
      isExplosive: false,
      explosiveRadius: 0,
      isFrost: false,
      frostDuration: 0,
      isThunder: false,
      chainRange: 0,
      isCataclysm: false,
      isSeeking: false,
      seekTurnRate: 0,
      splitPending: false,
      splitTimer: 0,
      splitSpread: 0,
      rotationAngle: 0,
      trail: [{ ...sp }],
      isCounterShot: true,
    });
    this.particles.push({
      pos: { x: caster.pos.x, y: 0.4, z: caster.pos.z },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.48,
      size: 2.6,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
    this.announceSkill(caster, 'LAST STAND!');
  }

  private updateChargeLine(f: FighterState, dt: number): void {
    if (f.chargeLineTimer <= 0) return;
    f.chargeLineTimer = Math.max(0, f.chargeLineTimer - dt);
    const waveX = f.pos.x + f.chargeLineDir.x * 1.5;
    const waveZ = f.pos.z + f.chargeLineDir.y * 1.5;
    // Smash destructible crates in front
    for (const obs of ARENA_OBSTACLES) {
      if (!obs.destructible || obs.destroyed) continue;
      if (Math.hypot(obs.x - waveX, obs.z - waveZ) <= obs.radius + 1.65) {
        obs.destroyed = true;
        obs.hp = 0;
        this.spawnCrateBreakFX({ x: obs.x, y: obs.height * 0.5, z: obs.z });
        this.audio.playHeavyImpact();
      }
    }
    // Block/shatter weak incoming projectiles inside protective wave
    const blockCap = f.resolveTimer > 0 ? 30 : 22;
    for (const p of this.projectiles) {
      if (p.owner === f.team || p.remainingPower <= 0.1 || p.isCataclysm) continue;
      if (Math.hypot(p.pos.x - waveX, p.pos.z - waveZ) <= 2.35) {
        if (p.remainingPower <= blockCap) {
          this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
          p.remainingPower = 0;
          this.spawnFloatingText(p.pos, 'BREAK!', true, 0.85);
          this.audio.playBlock(true);
        }
      }
    }
    // Hit enemy once during charge lunge
    if (!f.chargeLineHitDone) {
      const target = f.team === 'player' ? this.opponent : this.player;
      if (Math.hypot(target.pos.x - waveX, target.pos.z - waveZ) <= FIGHTER_RADIUS + 1.65) {
        f.chargeLineHitDone = true;
        f.chargeLineTimer = 0;
        this.applyDamage(target, 16, false, 'CHARGE!', {
          dirX: f.chargeLineDir.x,
          dirZ: f.chargeLineDir.y,
          heavy: true,
          knockbackMult: 1.4,
        });
        this.audio.playHeavyImpact();
      }
    }
  }

  // ===== LIRA (RESONATOR) HELPERS =====
  private consumeHarmonics(caster: FighterState): number {
    const stacks = caster.harmonicStacks;
    caster.harmonicStacks = 0;
    if (stacks > 0) {
      this.spawnFloatingText(
        { x: caster.pos.x, y: caster.pos.y + 3.25, z: caster.pos.z },
        `HARMONIC ×${stacks}!`,
        true,
        0.95
      );
    }
    return 1 + stacks * 0.14;
  }

  private spawnPulseNote(caster: FighterState, dirX: number, dirZ: number): void {
    const hMult = this.consumeHarmonics(caster);
    this.soundWaves.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'pulse',
      pos: { x: caster.pos.x + dirX * 1.3, y: caster.pos.y + 1.1, z: caster.pos.z + dirZ * 1.3 },
      vel: { x: dirX * 18.5, y: 0, z: dirZ * 18.5 },
      radius: 1.1,
      maxRadius: 3.1 * Math.min(1.35, hMult),
      life: 0,
      maxLife: 1.25,
      damage: Math.round(10 * hMult),
      pushStrength: 10.5 * hMult,
      disruptPower: 0.3 * hMult,
      hitTarget: false,
      disruptedIds: [],
    });
    this.announceSkill(caster, 'PULSE NOTE!');
    this.audio.playFrost();
  }

  private spawnEchoShot(caster: FighterState, aimTarget: Vec3, dirX: number, dirZ: number): void {
    const hMult = this.consumeHarmonics(caster);
    const saved = caster.lastFreehandCast;
    const baseCost = saved ? saved.inkCost : 18;
    const power = Math.max(8, Math.round(baseCost * 0.65 * hMult));
    const sp: Vec3 = { x: caster.pos.x + dirX * 1.2, y: caster.pos.y + 1.45, z: caster.pos.z + dirZ * 1.2 };
    const dx = aimTarget.x - sp.x;
    const dy = aimTarget.y - sp.y;
    const dz = aimTarget.z - sp.z;
    const len = Math.max(1e-4, Math.hypot(dx, dy, dz));
    const spd = BASE_PROJECTILE_SPEED * this.getFighterSpeedMult(caster) * 1.12;
    const stroke = saved
      ? normalizeStrokeForWorld(saved.rawPoints, saved.canvasWidth, saved.canvasHeight, power, null)
      : {
          points: [{ x: -0.6, y: 0 }, { x: 0, y: 0.4 }, { x: 0.6, y: 0 }],
          halfWidth: 0.6,
          halfHeight: 0.4,
          hitRadius: 0.72,
          canonicalLength: power,
        };
    this.projectiles.push({
      id: this.nextEntityId++,
      owner: caster.team,
      characterId: caster.characterId,
      pos: { ...sp },
      prevPos: { ...sp },
      originPos: { ...sp },
      vel: { x: (dx / len) * spd, y: (dy / len) * spd, z: (dz / len) * spd },
      stroke,
      originalPower: power,
      remainingPower: power,
      inkCost: 0,
      hitRadius: Math.max(0.65, stroke.hitRadius * 0.92),
      speed: spd,
      damageMultiplier: 0.95,
      clashPowerMultiplier: 0.9,
      specialType: 'zslash',
      skillId: 'echo_chord',
      isOrdinary: false,
      age: 0,
      maxAge: 2.5,
      isEcho: true,
      pierceFreeClashUsed: false,
      piercesLeft: 0,
      isExplosive: false,
      explosiveRadius: 0,
      isFrost: false,
      frostDuration: 0,
      isThunder: false,
      chainRange: 0,
      isCataclysm: false,
      isSeeking: false,
      seekTurnRate: 0,
      splitPending: false,
      splitTimer: 0,
      splitSpread: 0,
      rotationAngle: 0,
      trail: [{ ...sp }],
      isEchoChord: true,
    });
    this.spawnBurst(sp, 7, 'spark');
    this.announceSkill(caster, 'ECHO SHOT!');
  }

  private spawnResonanceRing(caster: FighterState): void {
    const hMult = this.consumeHarmonics(caster);
    this.soundWaves.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'ring',
      pos: { x: caster.pos.x, y: caster.pos.y + 0.55, z: caster.pos.z },
      vel: { x: 0, y: 0, z: 0 },
      radius: 1.0,
      maxRadius: 7.8 * Math.min(1.32, hMult),
      life: 0,
      maxLife: 0.68,
      damage: Math.round(11 * hMult),
      pushStrength: 15.0 * hMult,
      disruptPower: 0.4 * hMult,
      hitTarget: false,
      disruptedIds: [],
    });
    this.announceSkill(caster, 'RESONANCE RING!');
    this.audio.playArcanistGravity();
  }

  private triggerGrandCrescendo(caster: FighterState): void {
    const hMult = this.consumeHarmonics(caster);
    const radii = [5.5, 7.2, 8.9, 10.6];
    const dmgs = [8, 10, 12, 15];
    for (let i = 0; i < 4; i++) {
      this.scheduledWaves.push({
        owner: caster.team,
        delay: i * 0.42,
        kind: 'crescendo',
        centerPos: { x: caster.pos.x, y: 0.55, z: caster.pos.z },
        maxRadius: radii[i] * Math.min(1.25, hMult),
        damage: Math.round(dmgs[i] * hMult),
        pushStrength: (11 + i * 2.5) * hMult,
        disruptPower: 0.42,
      });
    }
    this.announceSkill(caster, 'GRAND CRESCENDO!');
  }

  private updateScheduledWaves(dt: number): void {
    const pending: ScheduledWave[] = [];
    for (const sw of this.scheduledWaves) {
      sw.delay -= dt;
      if (sw.delay <= 0) {
        const caster = sw.owner === 'player' ? this.player : this.opponent;
        this.soundWaves.push({
          id: this.nextEntityId++,
          owner: sw.owner,
          kind: 'crescendo',
          pos: { x: caster.pos.x, y: 0.55, z: caster.pos.z },
          vel: { x: 0, y: 0, z: 0 },
          radius: 0.9,
          maxRadius: sw.maxRadius,
          life: 0,
          maxLife: 0.65,
          damage: sw.damage,
          pushStrength: sw.pushStrength,
          disruptPower: sw.disruptPower,
          hitTarget: false,
          disruptedIds: [],
        });
        this.audio.playLightImpact();
      } else {
        pending.push(sw);
      }
    }
    this.scheduledWaves = pending;
  }

  private updateSoundWaves(dt: number): void {
    for (const w of this.soundWaves) {
      w.life += dt;
      const frac = Math.min(1, w.life / w.maxLife);
      w.pos.x += w.vel.x * dt;
      w.pos.z += w.vel.z * dt;
      w.radius = 0.9 + (w.maxRadius - 0.9) * frac;

      // Disrupt nearby enemy projectiles
      for (const p of this.projectiles) {
        if (p.owner === w.owner || p.remainingPower <= 0.1 || p.isCataclysm) continue;
        if (w.disruptedIds.includes(p.id)) continue;
        const dx = p.pos.x - w.pos.x;
        const dz = p.pos.z - w.pos.z;
        const d = Math.hypot(dx, dz);
        if (d <= w.radius + p.hitRadius * 0.6) {
          w.disruptedIds.push(p.id);
          const nx = d > 1e-3 ? dx / d : 0;
          const nz = d > 1e-3 ? dz / d : 1;
          p.vel.x += nx * w.pushStrength;
          p.vel.z += nz * w.pushStrength;
          p.remainingPower *= Math.max(0.45, 1 - w.disruptPower);
          p.windDisrupted = true;
          this.spawnBurst(p.pos, 5, 'spark');
        }
      }

      // Push & damage enemy fighter once per wave
      if (!w.hitTarget) {
        const foe = w.owner === 'player' ? this.opponent : this.player;
        const dx = foe.pos.x - w.pos.x;
        const dz = foe.pos.z - w.pos.z;
        const d = Math.hypot(dx, dz);
        if (d <= w.radius + FIGHTER_RADIUS * 0.8) {
          w.hitTarget = true;
          const nx = d > 1e-3 ? dx / d : 0;
          const nz = d > 1e-3 ? dz / d : 1;
          if (w.kind === 'ring') {
            this.clearDrawingPreview(foe.team, true);
            if (w.owner === 'player') {
              this.progressMetrics.soundDisrupts = (this.progressMetrics.soundDisrupts ?? 0) + 1;
            }
          }
          this.applyDamage(foe, w.damage, false, w.kind === 'crescendo' ? 'CRESCENDO!' : 'WAVE!', {
            dirX: nx,
            dirZ: nz,
            knockbackMult: w.kind === 'pulse' ? 0.7 : 1.15,
          });
        }
      }
    }
    this.soundWaves = this.soundWaves.filter((w) => w.life < w.maxLife);
  }

  // ===== DATU (TACTICIAN) HELPERS =====
  private spawnCommandZone(caster: FighterState): void {
    this.controlZones = this.controlZones.filter((cz) => !(cz.owner === caster.team && cz.kind === 'command'));
    this.controlZones.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'command',
      pos: { x: caster.pos.x, y: 0.08, z: caster.pos.z },
      radius: 4.8,
      life: 0,
      maxLife: 6.5,
      tickTimer: 1.0,
    });
    this.spawnBurst(caster.pos, 10, 'line');
    this.announceSkill(caster, 'COMMAND ZONE!');
    this.audio.playBlock(false);
  }

  private spawnTripline(caster: FighterState, aimTarget: Vec3, dirX: number, dirZ: number): void {
    const placeDist = Math.min(10.0, Math.max(4.5, Math.hypot(aimTarget.x - caster.pos.x, aimTarget.z - caster.pos.z) * 0.55));
    const cx = Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, caster.pos.x + dirX * placeDist));
    const cz = Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, caster.pos.z + dirZ * placeDist));
    const perpX = -dirZ;
    const perpZ = dirX;
    const halfSpan = 3.8;
    this.tripwires.push({
      id: this.nextEntityId++,
      owner: caster.team,
      x1: Math.max(-ARENA_HALF_WIDTH + 0.5, Math.min(ARENA_HALF_WIDTH - 0.5, cx - perpX * halfSpan)),
      z1: Math.max(ARENA_Z_MIN + 0.5, Math.min(ARENA_Z_MAX - 0.5, cz - perpZ * halfSpan)),
      x2: Math.max(-ARENA_HALF_WIDTH + 0.5, Math.min(ARENA_HALF_WIDTH - 0.5, cx + perpX * halfSpan)),
      z2: Math.max(ARENA_Z_MIN + 0.5, Math.min(ARENA_Z_MAX - 0.5, cz + perpZ * halfSpan)),
      life: 0,
      maxLife: 11.0,
      triggered: false,
      isTripline: true,
    });
    this.spawnBurst({ x: cx, y: 0.4, z: cz }, 8, 'spark');
    this.announceSkill(caster, 'TRIPLINE!');
    this.audio.playLightImpact();
  }

  private spawnDecoyMarker(caster: FighterState, aimTarget: Vec3, dirX: number, dirZ: number): void {
    this.decoyMarkers = this.decoyMarkers.filter((m) => m.owner !== caster.team);
    const placeDist = Math.min(8.0, Math.max(3.5, Math.hypot(aimTarget.x - caster.pos.x, aimTarget.z - caster.pos.z) * 0.42));
    const pos: Vec3 = {
      x: Math.max(-ARENA_HALF_WIDTH + 1.8, Math.min(ARENA_HALF_WIDTH - 1.8, caster.pos.x + dirX * placeDist + (-dirZ) * 2.4)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 1.8, Math.min(ARENA_Z_MAX - 1.8, caster.pos.z + dirZ * placeDist + dirX * 2.4)),
    };
    this.decoyMarkers.push({
      id: this.nextEntityId++,
      owner: caster.team,
      pos,
      hp: 45,
      maxHp: 45,
      radius: 0.95,
      life: 0,
      maxLife: 6.5,
      hitFlashTimer: 0,
      pulsePhase: 0,
    });
    this.spawnBurst(pos, 10, 'spark');
    this.announceSkill(caster, 'DECOY MARKER!');
    this.audio.playAssassinDecoy();
  }

  private triggerCheckmate(caster: FighterState, target: FighterState): void {
    const groupId = this.nextEntityId++;
    const offsets: Array<[number, number]> = [
      [0, -4.4],
      [4.4, 0],
      [0, 4.4],
      [-4.4, 0],
    ];
    for (const [ox, oz] of offsets) {
      this.controlZones.push({
        id: this.nextEntityId++,
        owner: caster.team,
        kind: 'checkmate',
        pos: {
          x: Math.max(-ARENA_HALF_WIDTH + 2.2, Math.min(ARENA_HALF_WIDTH - 2.2, target.pos.x + ox)),
          y: 0.08,
          z: Math.max(ARENA_Z_MIN + 2.2, Math.min(ARENA_Z_MAX - 2.2, target.pos.z + oz)),
        },
        radius: 3.6,
        life: 0,
        maxLife: 6.0,
        tickTimer: 0.35,
        groupId,
      });
    }
    this.spawnBurst(target.pos, 16, 'spark');
    this.announceSkill(caster, 'CHECKMATE!');
  }

  private updateControlZones(dt: number): void {
    for (const cz of this.controlZones) {
      cz.life += dt;
      if (cz.kind === 'checkmate') {
        const foe = cz.owner === 'player' ? this.opponent : this.player;
        cz.tickTimer -= dt;
        if (cz.tickTimer <= 0 && Math.hypot(foe.pos.x - cz.pos.x, foe.pos.z - cz.pos.z) <= cz.radius) {
          cz.tickTimer = 1.25;
          this.applyDamage(foe, 6, false, 'CHECKMATE!');
        }
        // Drain enemy projectile power slightly while passing through Checkmate grid
        for (const p of this.projectiles) {
          if (p.owner !== cz.owner && p.remainingPower > 0.1 && Math.hypot(p.pos.x - cz.pos.x, p.pos.z - cz.pos.z) <= cz.radius) {
            p.remainingPower = Math.max(0, p.remainingPower - 4.0 * dt);
          }
        }
      }
    }
    this.controlZones = this.controlZones.filter((cz) => cz.life < cz.maxLife);
  }

  private updateDecoyMarkers(dt: number): void {
    for (const m of this.decoyMarkers) {
      m.life += dt;
      m.pulsePhase += dt * 4.5;
      if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
      if (m.life >= m.maxLife && m.hp > 0) this.spawnBurst(m.pos, 7, 'line');
    }
    this.decoyMarkers = this.decoyMarkers.filter((m) => m.hp > 0 && m.life < m.maxLife);
  }

  private resolveDecoyMarkerHits(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1 || p.isHallucination) continue;
      for (const m of this.decoyMarkers) {
        if (m.owner === p.owner || m.hp <= 0 || m.life >= m.maxLife) continue;
        if (Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z) <= p.hitRadius * 0.65 + m.radius && p.pos.y <= 2.4) {
          const dmg = Math.max(4, Math.round(p.remainingPower * 0.9));
          m.hp = Math.max(0, m.hp - dmg);
          m.hitFlashTimer = 0.14;
          this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
          p.remainingPower = 0;
          if (m.hp <= 0) {
            this.spawnCrateBreakFX(m.pos);
            this.audio.playProjectileDestroy();
          } else {
            this.audio.playLightImpact();
          }
          break;
        }
      }
    }
  }

  // ===== DIWA (SPIRITCALLER) HELPERS =====
  private spawnSpirit(caster: FighterState, kind: 'wisp' | 'guardian', angleOffset = 0, durationOverride?: number): void {
    const existing = this.spirits.filter((s) => s.owner === caster.team && s.kind === kind);
    if (existing.length >= 2) {
      const oldest = existing[0];
      this.spirits = this.spirits.filter((s) => s.id !== oldest.id);
    }
    const baseAngle = angleOffset || existing.length * Math.PI * 0.65;
    const radius = kind === 'guardian' ? 2.15 : 2.3;
    const pos: Vec3 = {
      x: caster.pos.x + Math.cos(baseAngle) * radius,
      y: kind === 'guardian' ? 1.45 : 1.95,
      z: caster.pos.z + Math.sin(baseAngle) * radius,
    };
    const hp = kind === 'guardian' ? 36 : 22;
    this.spirits.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind,
      pos,
      hp,
      maxHp: hp,
      radius: kind === 'guardian' ? 0.95 : 0.62,
      life: 0,
      maxLife: durationOverride ?? (kind === 'guardian' ? 5.5 : 6.5),
      attackTimer: 0.75,
      orbitAngle: baseAngle,
      hitFlashTimer: 0,
    });
    this.spawnBurst(pos, 8, 'spark');
  }

  private triggerAncestralGathering(caster: FighterState): void {
    this.spawnSpirit(caster, 'wisp', 0.4, 7.0);
    this.spawnSpirit(caster, 'wisp', 0.4 + Math.PI, 7.0);
    this.spawnSpirit(caster, 'guardian', 1.2, 7.0);
    this.spawnSpirit(caster, 'guardian', 1.2 + Math.PI, 7.0);
    this.announceSkill(caster, 'ANCESTRAL GATHERING!');
  }

  private updateSpirits(dt: number): void {
    for (const s of this.spirits) {
      s.life += dt;
      if (s.hitFlashTimer > 0) s.hitFlashTimer = Math.max(0, s.hitFlashTimer - dt);
      const owner = s.owner === 'player' ? this.player : this.opponent;
      const foe = s.owner === 'player' ? this.opponent : this.player;
      s.orbitAngle += dt * (s.kind === 'guardian' ? 2.25 : 1.15);
      const orbitDist = s.kind === 'guardian' ? 2.2 : 2.35;
      const targetX = owner.pos.x + Math.cos(s.orbitAngle) * orbitDist;
      const targetZ = owner.pos.z + Math.sin(s.orbitAngle) * orbitDist;
      const targetY = (s.kind === 'guardian' ? 1.4 : 2.0) + Math.sin(s.life * 4.2 + s.orbitAngle) * 0.22;
      s.pos.x += (targetX - s.pos.x) * Math.min(1, dt * 7.5);
      s.pos.z += (targetZ - s.pos.z) * Math.min(1, dt * 7.5);
      s.pos.y += (targetY - s.pos.y) * Math.min(1, dt * 7.5);

      if (s.kind === 'wisp' && s.hp > 0) {
        s.attackTimer -= dt;
        if (s.attackTimer <= 0) {
          s.attackTimer = 1.6;
          const dx = foe.pos.x - s.pos.x;
          const dy = foe.pos.y + 1.25 - s.pos.y;
          const dz = foe.pos.z - s.pos.z;
          const len = Math.max(1e-4, Math.hypot(dx, dy, dz));
          const spd = 25.0;
          const pwr = 8;
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: s.owner,
            characterId: owner.characterId,
            pos: { ...s.pos },
            prevPos: { ...s.pos },
            originPos: { ...s.pos },
            vel: { x: (dx / len) * spd, y: (dy / len) * spd, z: (dz / len) * spd },
            stroke: {
              points: [{ x: 0, y: 0.3 }, { x: 0.26, y: 0 }, { x: 0, y: -0.3 }, { x: -0.26, y: 0 }, { x: 0, y: 0.3 }],
              halfWidth: 0.28,
              halfHeight: 0.32,
              hitRadius: 0.5,
              canonicalLength: pwr,
            },
            originalPower: pwr,
            remainingPower: pwr,
            inkCost: 0,
            hitRadius: 0.58,
            speed: spd,
            damageMultiplier: 0.9,
            clashPowerMultiplier: 0.85,
            specialType: 'spiral',
            skillId: 'wisp_tether',
            isOrdinary: false,
            age: 0,
            maxAge: 2.5,
            isEcho: true,
            pierceFreeClashUsed: false,
            piercesLeft: 0,
            isExplosive: false,
            explosiveRadius: 0,
            isFrost: false,
            frostDuration: 0,
            isThunder: false,
            chainRange: 0,
            isCataclysm: false,
            isSeeking: true,
            seekTurnRate: 1.4,
            splitPending: false,
            splitTimer: 0,
            splitSpread: 0,
            rotationAngle: 0,
            trail: [{ ...s.pos }],
            isSpiritBolt: true,
          });
          this.spawnBurst(s.pos, 4, 'spark');
        }
      }
      if (s.life >= s.maxLife && s.hp > 0) this.spawnBurst(s.pos, 6, 'drop');
    }
    this.spirits = this.spirits.filter((s) => s.hp > 0 && s.life < s.maxLife);
  }

  private resolveProjectileSpiritCollisions(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1 || p.isHallucination) continue;
      for (const s of this.spirits) {
        if (s.owner === p.owner || s.hp <= 0 || s.life >= s.maxLife) continue;
        const dh = Math.hypot(p.pos.x - s.pos.x, p.pos.z - s.pos.z);
        if (dh <= s.radius + p.hitRadius * 0.6 && Math.abs(p.pos.y - s.pos.y) <= 1.65) {
          if (s.kind === 'guardian') {
            const absorb = Math.min(s.hp, p.remainingPower);
            s.hp = Math.max(0, s.hp - Math.round(absorb));
            s.hitFlashTimer = 0.18;
            p.remainingPower = Math.max(0, p.remainingPower - absorb);
            this.spawnFloatingText({ x: s.pos.x, y: s.pos.y + 0.9, z: s.pos.z }, 'GUARDED!', true, 0.88);
            if (s.owner === 'player') {
              this.progressMetrics.spiritBlocks = (this.progressMetrics.spiritBlocks ?? 0) + 1;
            }
            this.spawnBurst(s.pos, 8, 'spark');
            this.audio.playBlock(false);
            if (p.remainingPower <= 0.1) break;
          } else {
            const dmg = Math.max(4, Math.round(p.remainingPower * 0.9));
            s.hp = Math.max(0, s.hp - dmg);
            s.hitFlashTimer = 0.16;
            p.remainingPower = Math.max(0, p.remainingPower - 10);
            this.spawnBurst(s.pos, 6, 'drop');
            this.audio.playLightImpact();
            if (p.remainingPower <= 0.1) break;
          }
        }
      }
    }
  }

  // ===== AGOS (TIDEWEAVER) HELPERS =====
  private consumeFlowState(caster: FighterState): boolean {
    if (caster.characterId !== 'tideweaver') return false;
    if (caster.flowStateCharge >= 0.45) {
      caster.flowStateCharge = 0;
      return true;
    }
    return false;
  }

  private spawnUndertow(caster: FighterState, aimTarget: Vec3): void {
    const empowered = this.consumeFlowState(caster);
    const dx = aimTarget.x - caster.pos.x;
    const dz = aimTarget.z - caster.pos.z;
    const dist = Math.min(13, Math.hypot(dx, dz) * 0.62);
    const len = Math.max(1e-4, Math.hypot(dx, dz));
    const px = Math.max(-ARENA_HALF_WIDTH + 3, Math.min(ARENA_HALF_WIDTH - 3, caster.pos.x + (dx / len) * dist));
    const pz = Math.max(ARENA_Z_MIN + 3, Math.min(ARENA_Z_MAX - 3, caster.pos.z + (dz / len) * dist));
    this.waves.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'undertow',
      pos: { x: px, y: 0.12, z: pz },
      dirX: dx / len,
      dirZ: dz / len,
      speed: 0,
      halfWidth: 0,
      radius: empowered ? 5.6 : 4.6,
      life: 0,
      maxLife: 4.5,
      hp: 999,
      maxHp: 999,
      damage: 0,
      empowered,
      hitTarget: false,
      phase: 0,
    });
    this.announceSkill(caster, empowered ? 'FLOW UNDERTOW!' : 'UNDERTOW!');
    this.audio.playArcanistGravity();
  }

  private spawnSurgeWall(caster: FighterState, dirX: number, dirZ: number): void {
    const empowered = this.consumeFlowState(caster);
    const hp = empowered ? 48 : 38;
    this.waves.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'surge_wall',
      pos: { x: caster.pos.x + dirX * 1.9, y: 0, z: caster.pos.z + dirZ * 1.9 },
      dirX,
      dirZ,
      speed: empowered ? 7.8 : 6.6,
      halfWidth: empowered ? 4.2 : 3.4,
      radius: 1.4,
      life: 0,
      maxLife: 3.2,
      hp,
      maxHp: hp,
      damage: empowered ? 10 : 8,
      empowered,
      hitTarget: false,
      phase: 0,
    });
    this.announceSkill(caster, empowered ? 'FLOW SURGE!' : 'SURGE WALL!');
    this.audio.playBarrier();
  }

  private spawnTidalCollapse(caster: FighterState, dirX: number, dirZ: number): void {
    const empowered = this.consumeFlowState(caster);
    this.waves.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'tidal_collapse',
      pos: { x: caster.pos.x + dirX * 2.2, y: 0, z: caster.pos.z + dirZ * 2.2 },
      dirX,
      dirZ,
      speed: empowered ? 13.5 : 11.8,
      halfWidth: empowered ? 6.8 : 5.8,
      radius: 2.0,
      life: 0,
      maxLife: 4.0,
      hp: 120,
      maxHp: 120,
      damage: empowered ? 29 : 24,
      empowered,
      hitTarget: false,
      phase: 0,
    });
    this.announceSkill(caster, 'TIDAL COLLAPSE!');
    this.audio.playHeavyImpact();
  }

  private updateWaves(dt: number): void {
    for (const w of this.waves) {
      w.life += dt;
      w.phase += dt * 5.2;
      const foe = w.owner === 'player' ? this.opponent : this.player;

      if (w.kind === 'undertow') {
        // Pull nearby enemy projectiles strongly off course laterally + inward
        for (const p of this.projectiles) {
          if (p.owner === w.owner || p.remainingPower <= 0.1 || p.isCataclysm) continue;
          const rx = w.pos.x - p.pos.x;
          const rz = w.pos.z - p.pos.z;
          const dist = Math.hypot(rx, rz);
          if (dist <= w.radius) {
            const safeD = Math.max(0.25, dist);
            const pull = w.empowered ? 32.0 : 25.0;
            p.vel.x += ((rx / safeD) * pull - (rz / safeD) * 14.0) * dt;
            p.vel.z += ((rz / safeD) * pull + (rx / safeD) * 14.0) * dt;
            p.windDisrupted = true;
          }
        }
        if (Math.hypot(foe.pos.x - w.pos.x, foe.pos.z - w.pos.z) <= w.radius && foe.pos.y < 0.8) {
          foe.slowTimer = Math.max(foe.slowTimer, 0.35);
        }
      } else {
        // Surge Wall & Tidal Collapse advance along the lane
        w.pos.x += w.dirX * w.speed * dt;
        w.pos.z += w.dirZ * w.speed * dt;
        const tx = -w.dirZ;
        const tz = w.dirX;

        for (const p of this.projectiles) {
          if (p.owner === w.owner || p.remainingPower <= 0.1 || p.isCataclysm) continue;
          const relX = p.pos.x - w.pos.x;
          const relZ = p.pos.z - w.pos.z;
          const along = Math.abs(relX * tx + relZ * tz);
          const depth = Math.abs(relX * w.dirX + relZ * w.dirZ);
          if (along <= w.halfWidth && depth <= (w.kind === 'tidal_collapse' ? 1.9 : 1.25)) {
            if (w.kind === 'tidal_collapse') {
              if (p.remainingPower <= 26) {
                this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
                p.remainingPower = 0;
              } else {
                p.remainingPower *= 0.45;
                p.windDisrupted = true;
              }
            } else if (!p.windDisrupted) {
              // Surge Wall weakens incoming attacks by 45% (destroys very weak shots)
              if (p.remainingPower <= 10) {
                this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
                p.remainingPower = 0;
              } else {
                p.remainingPower *= 0.55;
                p.windDisrupted = true;
                this.spawnFloatingText({ x: p.pos.x, y: p.pos.y + 0.9, z: p.pos.z }, 'WEAKENED!', false, 0.82);
              }
              w.hp = Math.max(0, w.hp - 10);
              this.audio.playBlock(false);
            }
          }
        }

        // Hit foe once
        if (!w.hitTarget) {
          const relX = foe.pos.x - w.pos.x;
          const relZ = foe.pos.z - w.pos.z;
          const along = Math.abs(relX * tx + relZ * tz);
          const depth = Math.abs(relX * w.dirX + relZ * w.dirZ);
          const jumpClear = w.kind === 'surge_wall' ? 1.6 : 2.3;
          if (along <= w.halfWidth + 0.55 && depth <= (w.kind === 'tidal_collapse' ? 2.0 : 1.35) && foe.pos.y < jumpClear) {
            w.hitTarget = true;
            this.applyDamage(foe, w.damage, false, w.kind === 'tidal_collapse' ? 'TIDAL!' : 'SURGE!', {
              dirX: w.dirX,
              dirZ: w.dirZ,
              heavy: w.kind === 'tidal_collapse',
              knockbackMult: w.kind === 'tidal_collapse' ? 1.8 : 1.1,
            });
            if (w.owner === 'player') {
              this.progressMetrics.waveHits = (this.progressMetrics.waveHits ?? 0) + 1;
            }
            this.spawnBurst(foe.pos, 12, 'drop');
            this.audio.playHeavyImpact();
          }
        }
      }
    }
    this.waves = this.waves.filter(
      (w) =>
        w.life < w.maxLife &&
        w.hp > 0 &&
        w.pos.z > ARENA_Z_MIN - 5 &&
        w.pos.z < ARENA_Z_MAX + 5 &&
        Math.abs(w.pos.x) < ARENA_HALF_WIDTH + 5
    );
  }

  // ===== LAKAN (ARTIFICER) HELPERS =====
  private mechStats(caster: FighterState, baseHp: number, baseLife: number): { hp: number; life: number } {
    const isLakan = caster.characterId === 'artificer';
    return {
      hp: Math.round(baseHp * (isLakan ? 1.35 : 1.0)),
      life: baseLife * (isLakan ? 1.2 : 1.0),
    };
  }

  private spawnInkMine(caster: FighterState, aimTarget: Vec3, dirX: number, dirZ: number): void {
    const mines = this.mechanisms.filter((m) => m.owner === caster.team && m.kind === 'mine');
    if (mines.length >= 2) this.mechanisms = this.mechanisms.filter((m) => m.id !== mines[0].id);
    const { hp, life } = this.mechStats(caster, 24, 12.0);
    const d = Math.max(3.5, Math.min(11, Math.hypot(aimTarget.x - caster.pos.x, aimTarget.z - caster.pos.z) * 0.55));
    const px = Math.max(-ARENA_HALF_WIDTH + 2, Math.min(ARENA_HALF_WIDTH - 2, caster.pos.x + dirX * d));
    const pz = Math.max(ARENA_Z_MIN + 2, Math.min(ARENA_Z_MAX - 2, caster.pos.z + dirZ * d));
    this.mechanisms.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'mine',
      pos: { x: px, y: 0, z: pz },
      dirX,
      dirZ,
      hp,
      maxHp: hp,
      radius: 0.9,
      life: 0,
      maxLife: life,
      armTimer: 0.55,
      attackTimer: 0,
      hitFlashTimer: 0,
      triggered: false,
      animPhase: 0,
    });
    this.announceSkill(caster, 'INK MINE!');
    this.audio.playGuardianAnchor();
  }

  private spawnRepeater(caster: FighterState, dirX: number, dirZ: number): void {
    const existing = this.mechanisms.filter((m) => m.owner === caster.team && m.kind === 'repeater');
    if (existing.length >= 2) this.mechanisms = this.mechanisms.filter((m) => m.id !== existing[0].id);
    const { hp, life } = this.mechStats(caster, 30, 8.5);
    const pos: Vec3 = {
      x: Math.max(-ARENA_HALF_WIDTH + 2, Math.min(ARENA_HALF_WIDTH - 2, caster.pos.x + dirX * 2.2)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 2, Math.min(ARENA_Z_MAX - 2, caster.pos.z + dirZ * 2.2)),
    };
    this.mechanisms.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'repeater',
      pos,
      dirX,
      dirZ,
      hp,
      maxHp: hp,
      radius: 0.85,
      life: 0,
      maxLife: life,
      armTimer: 0.25,
      attackTimer: 0.85,
      hitFlashTimer: 0,
      triggered: false,
      animPhase: 0,
    });
    this.announceSkill(caster, 'REPEATER!');
    this.spawnBurst(pos, 7, 'spark');
    this.audio.playBarrier();
  }

  private spawnBarrierNode(caster: FighterState, dirX: number, dirZ: number): void {
    this.mechanisms = this.mechanisms.filter((m) => !(m.owner === caster.team && m.kind === 'barrier_node'));
    const { hp, life } = this.mechStats(caster, 42, 7.0);
    const pos: Vec3 = {
      x: Math.max(-ARENA_HALF_WIDTH + 2, Math.min(ARENA_HALF_WIDTH - 2, caster.pos.x + dirX * 3.1)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 2, Math.min(ARENA_Z_MAX - 2, caster.pos.z + dirZ * 3.1)),
    };
    const barrierId = this.nextEntityId++;
    this.barriers.push({
      id: barrierId,
      owner: caster.team,
      kind: 'aegis_wall',
      x: pos.x + dirX * 0.4,
      z: pos.z + dirZ * 0.4,
      nx: dirX,
      nz: dirZ,
      halfWidth: 2.35,
      height: 2.45,
      radius: 2.35,
      hp,
      maxHp: hp,
      life: 0,
      maxLife: life,
      hitFlashTimer: 0,
    });
    this.mechanisms.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'barrier_node',
      pos,
      dirX,
      dirZ,
      hp,
      maxHp: hp,
      radius: 0.78,
      life: 0,
      maxLife: life,
      armTimer: 0,
      attackTimer: 0,
      hitFlashTimer: 0,
      triggered: false,
      animPhase: 0,
      linkedBarrierId: barrierId,
    });
    this.announceSkill(caster, 'BARRIER NODE!');
    this.audio.playBarrier();
  }

  private spawnWarMachine(caster: FighterState, dirX: number, dirZ: number): void {
    this.mechanisms = this.mechanisms.filter((m) => !(m.owner === caster.team && m.kind === 'war_machine'));
    const { hp, life } = this.mechStats(caster, 85, 9.0);
    const pos: Vec3 = {
      x: Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, caster.pos.x + dirX * 2.8)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, caster.pos.z + dirZ * 2.8)),
    };
    this.mechanisms.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'war_machine',
      pos,
      dirX,
      dirZ,
      hp,
      maxHp: hp,
      radius: 1.55,
      life: 0,
      maxLife: life,
      armTimer: 0.2,
      attackTimer: 0.7,
      hitFlashTimer: 0,
      triggered: false,
      animPhase: 0,
    });
    this.announceSkill(caster, 'WAR MACHINE!');
    this.spawnBurst(pos, 14, 'spark');
  }

  private updateMechanisms(dt: number): void {
    for (const m of this.mechanisms) {
      m.life += dt;
      m.animPhase += dt * 4.0;
      if (m.armTimer > 0) m.armTimer = Math.max(0, m.armTimer - dt);
      if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
      const owner = m.owner === 'player' ? this.player : this.opponent;
      const foe = m.owner === 'player' ? this.opponent : this.player;

      if (m.kind === 'mine') {
        if (!m.triggered && m.armTimer <= 0 && Math.hypot(foe.pos.x - m.pos.x, foe.pos.z - m.pos.z) <= 2.4 && foe.pos.y < 1.2) {
          m.triggered = true;
          m.hp = 0;
          const dx = foe.pos.x - m.pos.x;
          const dz = foe.pos.z - m.pos.z;
          const d = Math.max(1e-3, Math.hypot(dx, dz));
          this.applyDamage(foe, 15, false, 'MINE!', { dirX: dx / d, dirZ: dz / d, heavy: true, knockbackMult: 1.3 });
          if (m.owner === 'player') {
            this.progressMetrics.trapHits = (this.progressMetrics.trapHits ?? 0) + 1;
          }
          foe.slowTimer = Math.max(foe.slowTimer, 1.4);
          this.spawnBurst(m.pos, 12, 'spark');
          this.particles.push({ pos: { x: m.pos.x, y: 0.3, z: m.pos.z }, vel: { x: 0, y: 0, z: 0 }, life: 0, maxLife: 0.35, size: 2.2, kind: 'ring', angle: 0, length: 0 });
          this.audio.playHeavyImpact();
        }
      } else if (m.kind === 'barrier_node') {
        const linked = this.barriers.find((b) => b.id === m.linkedBarrierId);
        if (!linked || linked.hp <= 0) m.hp = 0;
        else if (m.hp <= 0) linked.hp = 0;
      } else if (m.kind === 'repeater' || m.kind === 'war_machine') {
        if (m.kind === 'war_machine') {
          const dx = foe.pos.x - m.pos.x;
          const dz = foe.pos.z - m.pos.z;
          const dist = Math.max(1e-3, Math.hypot(dx, dz));
          if (dist > 6.5) {
            m.pos.x = Math.max(-ARENA_HALF_WIDTH + 2, Math.min(ARENA_HALF_WIDTH - 2, m.pos.x + (dx / dist) * 3.1 * dt));
            m.pos.z = Math.max(ARENA_Z_MIN + 2, Math.min(ARENA_Z_MAX - 2, m.pos.z + (dz / dist) * 3.1 * dt));
          }
          // Support aura: grant Lakan brief brace while standing near War Machine
          if (Math.hypot(owner.pos.x - m.pos.x, owner.pos.z - m.pos.z) <= 5.5) {
            owner.braceTimer = Math.max(owner.braceTimer, 0.25);
          }
        }
        m.attackTimer -= dt;
        if (m.attackTimer <= 0 && m.armTimer <= 0 && m.hp > 0) {
          m.attackTimer = m.kind === 'war_machine' ? 1.4 : 1.25;
          const dx = foe.pos.x - m.pos.x;
          const dy = foe.pos.y + 1.25 - 1.15;
          const dz = foe.pos.z - m.pos.z;
          const len = Math.max(1e-4, Math.hypot(dx, dy, dz));
          const spd = m.kind === 'war_machine' ? 28.0 : 25.5;
          const pwr = m.kind === 'war_machine' ? 11 : 8;
          const sp: Vec3 = { x: m.pos.x + (dx / len) * (m.radius + 0.35), y: m.kind === 'war_machine' ? 1.5 : 1.1, z: m.pos.z + (dz / len) * (m.radius + 0.35) };
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: m.owner,
            characterId: owner.characterId,
            pos: { ...sp },
            prevPos: { ...sp },
            originPos: { ...sp },
            vel: { x: (dx / len) * spd, y: (dy / len) * spd, z: (dz / len) * spd },
            stroke: {
              points: [{ x: -0.32, y: 0 }, { x: 0.32, y: 0 }],
              halfWidth: 0.34,
              halfHeight: 0.2,
              hitRadius: 0.5,
              canonicalLength: pwr,
            },
            originalPower: pwr,
            remainingPower: pwr,
            inkCost: 0,
            hitRadius: m.kind === 'war_machine' ? 0.68 : 0.52,
            speed: spd,
            damageMultiplier: 0.92,
            clashPowerMultiplier: 0.9,
            specialType: 'circle',
            skillId: m.kind === 'war_machine' ? 'clockwork_barrage' : 'gear_saw',
            isOrdinary: false,
            age: 0,
            maxAge: 2.6,
            isEcho: true,
            pierceFreeClashUsed: false,
            piercesLeft: 0,
            isExplosive: false,
            explosiveRadius: 0,
            isFrost: false,
            frostDuration: 0,
            isThunder: false,
            chainRange: 0,
            isCataclysm: false,
            isSeeking: false,
            seekTurnRate: 0,
            splitPending: false,
            splitTimer: 0,
            splitSpread: 0,
            rotationAngle: 0,
            trail: [{ ...sp }],
            isMechBolt: true,
          });
          this.spawnBurst(sp, 4, 'spark');
          this.audio.playLightImpact();
        }
      }
      if ((m.hp <= 0 || m.life >= m.maxLife) && m.kind === 'barrier_node' && m.linkedBarrierId) {
        this.barriers = this.barriers.filter((b) => b.id !== m.linkedBarrierId);
      }
    }
    this.mechanisms = this.mechanisms.filter((m) => m.hp > 0 && m.life < m.maxLife);
  }

  private resolveMechanismHits(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1 || p.isHallucination) continue;
      for (const m of this.mechanisms) {
        if (m.owner === p.owner || m.hp <= 0 || m.life >= m.maxLife) continue;
        if (Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z) <= p.hitRadius * 0.65 + m.radius && p.pos.y <= 2.6) {
          const dmg = Math.max(4, Math.round(p.remainingPower * 0.92));
          m.hp = Math.max(0, m.hp - dmg);
          m.hitFlashTimer = 0.15;
          this.spawnProjectileDestroyFX(p.pos, p.remainingPower);
          p.remainingPower = 0;
          if (m.hp <= 0) {
            this.spawnCrateBreakFX(m.pos);
            this.audio.playProjectileDestroy();
          } else {
            this.audio.playLightImpact();
          }
          break;
        }
      }
    }
  }

  // ===== TALAIA (ALCHEMIST) HELPERS =====
  private consumeReactiveInk(caster: FighterState, attackTag: string): boolean {
    if (caster.characterId !== 'alchemist') return false;
    const triggered = caster.lastAlchemySkill !== '' && caster.lastAlchemySkill !== attackTag;
    caster.lastAlchemySkill = attackTag;
    caster.reactiveReady = !triggered;
    return triggered;
  }

  private spawnAlchemyZone(caster: FighterState, kind: 'corrosive' | 'volatile', aimTarget: Vec3): void {
    const reactive = this.consumeReactiveInk(caster, kind === 'corrosive' ? 'acid_vial' : 'adhesive_gel');
    const mult = reactive ? 1.18 : 1.0;
    const pos: Vec3 = {
      x: Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, aimTarget.x)),
      y: 0.08,
      z: Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, aimTarget.z)),
    };
    this.alchemyZones.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind,
      pos,
      radius: (kind === 'corrosive' ? 3.5 : 3.9) * mult,
      life: 0,
      maxLife: kind === 'corrosive' ? 5.5 : 1.45,
      telegraphTimer: kind === 'volatile' ? 0.95 : 0,
      detonated: kind === 'corrosive',
      tickTimer: 0.25,
      damage: Math.round((kind === 'corrosive' ? 4 : 18) * mult),
      reactiveBoost: reactive,
      phase: 0,
    });
    this.announceSkill(caster, kind === 'corrosive' ? (reactive ? 'REACTIVE ACID!' : 'CORROSIVE DROP!') : (reactive ? 'REACTIVE MIX!' : 'VOLATILE MIX!'));
    this.spawnBurst(pos, 8, 'drop');
    this.audio.playFrost();
  }

  private triggerGrandReaction(caster: FighterState, aimTarget: Vec3): void {
    const reactive = this.consumeReactiveInk(caster, 'magnum_opus');
    const mult = reactive ? 1.18 : 1.0;
    const pos: Vec3 = {
      x: Math.max(-ARENA_HALF_WIDTH + 3, Math.min(ARENA_HALF_WIDTH - 3, aimTarget.x)),
      y: 0.08,
      z: Math.max(ARENA_Z_MIN + 3, Math.min(ARENA_Z_MAX - 3, aimTarget.z)),
    };
    this.alchemyZones.push({
      id: this.nextEntityId++,
      owner: caster.team,
      kind: 'grand_reaction',
      pos,
      radius: 5.8 * mult,
      life: 0,
      maxLife: 6.0,
      telegraphTimer: 0.72,
      detonated: false,
      tickTimer: 0.35,
      damage: Math.round(28 * mult),
      reactiveBoost: reactive,
      phase: 0,
    });
    // Immediate 6-droplet radial alchemy splash
    const dropPower = Math.max(6, Math.round(10 * mult));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spd = 19.0;
      const sp: Vec3 = { x: pos.x + Math.cos(a) * 0.8, y: 1.25, z: pos.z + Math.sin(a) * 0.8 };
      this.projectiles.push({
        id: this.nextEntityId++,
        owner: caster.team,
        characterId: caster.characterId,
        pos: { ...sp },
        prevPos: { ...sp },
        originPos: { ...sp },
        vel: { x: Math.cos(a) * spd, y: 0, z: Math.sin(a) * spd },
        stroke: {
          points: [{ x: -0.26, y: 0 }, { x: 0, y: 0.26 }, { x: 0.26, y: 0 }, { x: 0, y: -0.26 }, { x: -0.26, y: 0 }],
          halfWidth: 0.28,
          halfHeight: 0.28,
          hitRadius: 0.48,
          canonicalLength: dropPower,
        },
        originalPower: dropPower,
        remainingPower: dropPower,
        inkCost: 0,
        hitRadius: 0.56,
        speed: spd,
        damageMultiplier: 0.9,
        clashPowerMultiplier: 0.88,
        specialType: 'circle',
        skillId: 'magnum_opus',
        isOrdinary: false,
        age: 0,
        maxAge: 2.0,
        isEcho: true,
        pierceFreeClashUsed: false,
        piercesLeft: 0,
        isExplosive: false,
        explosiveRadius: 0,
        isFrost: false,
        frostDuration: 0,
        isThunder: false,
        chainRange: 0,
        isCataclysm: false,
        isSeeking: false,
        seekTurnRate: 0,
        splitPending: false,
        splitTimer: 0,
        splitSpread: 0,
        rotationAngle: 0,
        trail: [{ ...sp }],
        isDroplet: true,
      });
    }
    this.announceSkill(caster, 'GRAND REACTION!');
    this.spawnBurst(pos, 14, 'spark');
  }

  private updateAlchemyZones(dt: number): void {
    for (const az of this.alchemyZones) {
      az.life += dt;
      az.phase += dt * 4.5;
      const foe = az.owner === 'player' ? this.opponent : this.player;

      if (!az.detonated) {
        az.telegraphTimer -= dt;
        if (az.telegraphTimer <= 0) {
          az.detonated = true;
          const dist = Math.hypot(foe.pos.x - az.pos.x, foe.pos.z - az.pos.z);
          if (dist <= az.radius + FIGHTER_RADIUS) {
            const dx = foe.pos.x - az.pos.x;
            const dz = foe.pos.z - az.pos.z;
            const d = Math.max(1e-3, Math.hypot(dx, dz));
            this.applyDamage(foe, az.damage, false, az.kind === 'grand_reaction' ? 'REACTION!' : 'BOOM!', {
              dirX: dx / d,
              dirZ: dz / d,
              heavy: true,
              knockbackMult: az.kind === 'grand_reaction' ? 1.6 : 1.25,
            });
            if (az.owner === 'player') {
              this.progressMetrics.alchemyReactions = (this.progressMetrics.alchemyReactions ?? 0) + 1;
            }
          }
          // Blast destroys weak enemy projectiles and chips enemy barriers inside
          for (const p of this.projectiles) {
            if (p.owner !== az.owner && p.remainingPower <= 16 && Math.hypot(p.pos.x - az.pos.x, p.pos.z - az.pos.z) <= az.radius) {
              p.remainingPower = 0;
            }
          }
          for (const b of this.barriers) {
            if (b.owner !== az.owner && Math.hypot(b.x - az.pos.x, b.z - az.pos.z) <= az.radius + Math.max(b.halfWidth, b.radius)) {
              b.hp = Math.max(0, b.hp - (az.kind === 'grand_reaction' ? 28 : 16));
              b.hitFlashTimer = 0.22;
            }
          }
          this.particles.push({ pos: { x: az.pos.x, y: 0.45, z: az.pos.z }, vel: { x: 0, y: 0, z: 0 }, life: 0, maxLife: 0.42, size: az.radius * 0.5, kind: 'ring', angle: 0, length: 0 });
          this.particles.push({ pos: { x: az.pos.x, y: 0.65, z: az.pos.z }, vel: { x: 0, y: 0, z: 0 }, life: 0, maxLife: 0.35, size: az.radius * 0.42, kind: 'starburst', angle: Math.random() * Math.PI, length: 0 });
          this.spawnBurst(az.pos, 16, 'drop');
          this.audio.playHeavyImpact();
        }
      }

      if (az.kind === 'corrosive' || az.kind === 'grand_reaction') {
        az.tickTimer -= dt;
        if (az.tickTimer <= 0) {
          az.tickTimer = 0.65;
          const drain = az.reactiveBoost ? 11 : 8;
          for (const b of this.barriers) {
            if (b.owner !== az.owner && b.hp > 0 && Math.hypot(b.x - az.pos.x, b.z - az.pos.z) <= az.radius + Math.max(b.halfWidth, b.radius)) {
              b.hp = Math.max(0, b.hp - drain);
              b.hitFlashTimer = 0.16;
              this.spawnFloatingText({ x: b.x, y: b.height + 0.3, z: b.z }, 'CORRODE', false, 0.78);
            }
          }
          if (Math.hypot(foe.pos.x - az.pos.x, foe.pos.z - az.pos.z) <= az.radius && foe.pos.y < 0.9) {
            this.applyDamage(foe, az.kind === 'grand_reaction' ? 5 : 4, false, 'ACID');
          }
        }
      }
    }
    this.alchemyZones = this.alchemyZones.filter((az) => az.life < az.maxLife);
  }

  private triggerExplosion(p: Projectile, center: Vec3): void {
    this.particles.push({
      pos: { x: center.x, y: Math.max(0.4, center.y), z: center.z },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.36,
      size: p.explosiveRadius * 0.42,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    this.particles.push({
      pos: { x: center.x, y: Math.max(0.4, center.y), z: center.z },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.28,
      size: p.explosiveRadius * 0.35,
      kind: 'starburst',
      angle: Math.random() * Math.PI,
      length: 0,
    });
    this.spawnBurst(center, 14, 'spark');

    const target = p.owner === 'player' ? this.opponent : this.player;
    const dist = Math.hypot(target.pos.x - center.x, target.pos.z - center.z);
    if (dist <= p.explosiveRadius + FIGHTER_RADIUS) {
      const splashDmg = Math.max(3, Math.round(p.remainingPower * DAMAGE_PER_POWER * 0.55));
      this.applyDamage(target, splashDmg, false, 'BLAST');
      if (p.owner === 'player') this.progressMetrics.elementalHits++;
    }

    for (const obs of ARENA_OBSTACLES) {
      if (!obs.destructible || obs.destroyed || obs.hp === undefined) continue;
      if (Math.hypot(obs.x - center.x, obs.z - center.z) <= p.explosiveRadius + obs.radius) {
        obs.hp = Math.max(0, obs.hp - 14);
        obs.hitFlashTimer = 0.14;
        if (obs.hp <= 0) {
          obs.destroyed = true;
          this.spawnCrateBreakFX({ x: obs.x, y: obs.height * 0.5, z: obs.z });
        }
      }
    }
  }

  private triggerThunderChain(p: Projectile, hitPoint: Vec3): void {
    const target = p.owner === 'player' ? this.opponent : this.player;
    let chained = false;

    const distT = Math.hypot(target.pos.x - hitPoint.x, target.pos.z - hitPoint.z);
    if (distT > 1.2 && distT <= p.chainRange) {
      this.spawnLightningArc(hitPoint, { x: target.pos.x, y: 1.3, z: target.pos.z });
      this.applyDamage(target, Math.max(3, Math.round(p.remainingPower * DAMAGE_PER_POWER * 0.4)), false, 'CHAIN');
      if (p.owner === 'player') this.progressMetrics.chainHits++;
      chained = true;
    }

    for (const obs of ARENA_OBSTACLES) {
      if (!obs.destructible || obs.destroyed || obs.hp === undefined) continue;
      if (Math.hypot(obs.x - hitPoint.x, obs.z - hitPoint.z) <= p.chainRange) {
        this.spawnLightningArc(hitPoint, { x: obs.x, y: obs.height * 0.6, z: obs.z });
        obs.hp = Math.max(0, obs.hp - 10);
        obs.hitFlashTimer = 0.14;
        if (obs.hp <= 0) {
          obs.destroyed = true;
          this.spawnCrateBreakFX({ x: obs.x, y: obs.height * 0.5, z: obs.z });
        }
        chained = true;
      }
    }
    if (chained) this.audio.playThunder();
  }

  private applyDamage(
    target: FighterState,
    amount: number,
    isOrdinary: boolean,
    label?: string,
    impact?: {
      dirX?: number;
      dirZ?: number;
      point?: Vec3;
      heavy?: boolean;
      knockbackMult?: number;
    }
  ): void {
    if (this.phase !== 'PLAYING') return;
    if (target.rewindInvulnTimer > 0) return;
    const targetDef = CHARACTERS[target.characterId];
    let mult = targetDef.damageTakenMultiplier;

    if (target.characterId === 'guardian') {
      if (isOrdinary && target.passiveVariation === 'unbreakable') mult *= 0.82;
      if (!isOrdinary && target.passiveVariation === 'stalwart_guard') mult *= 0.86;
    }

    if (target.anchorTimer > 0) {
      mult *= 1 - target.anchorReduction;
      if (target.team === 'player') this.progressMetrics.anchorHits++;
    }
    if (target.swapVulnerableTimer > 0) {
      mult *= 1.15;
    }
    // Bayani Last Stand strong damage resistance & Resolve brief defensive boost
    if (target.lastStandTimer > 0) {
      mult *= 0.45;
    } else if (target.characterId === 'vanguard' && target.resolveTimer > 0 && target.braceTimer > 0) {
      mult *= 0.82;
    }

    let bossDmgTag = label;
    if (target.team === 'opponent' && this.activeBoss) {
      const b = this.activeBoss;
      // Only real visible boss takes damage
      if (b.vanished) return;
      if (b.bossId === 'hollow_titan') {
        if (b.weakPointExposed) {
          mult *= 1.45;
          bossDmgTag = bossDmgTag || 'WEAK POINT!';
        } else if (b.armorActive) {
          mult *= 0.4;
          bossDmgTag = bossDmgTag || 'ARMORED';
        }
      } else if (b.bossId === 'iron_devourer' && b.staggerTimer > 0) {
        mult *= 1.35;
        bossDmgTag = bossDmgTag || 'EXPOSED!';
      }
      // Keep boss slightly tankier vs passive knockback so it feels weighty
      label = bossDmgTag;
    }

    const finalDmg = Math.max(1, Math.round(amount * mult));
    target.hp = Math.max(0, target.hp - finalDmg);
    target.hitFlashTimer = 0.22;
    if (target.team === 'opponent' && this.activeBoss) {
      this.activeBoss.hp = target.hp;
      this.activeBoss.hitFlashTimer = 0.18;
      this.checkBossPhaseTransition();
    }
    // Bayani Resolve passive triggers upon taking a hit
    if (target.characterId === 'vanguard') {
      target.resolveTimer = 4.0;
    }
    const isHeavy = Boolean(impact?.heavy) || finalDmg >= 20;

    // Direction of incoming hit recoil & knockback in world XZ
    const attacker = target.team === 'player' ? this.opponent : this.player;
    let dx = impact?.dirX ?? 0;
    let dz = impact?.dirZ ?? 0;
    let dLen = Math.hypot(dx, dz);
    if (dLen < 1e-3) {
      dx = target.pos.x - attacker.pos.x;
      dz = target.pos.z - attacker.pos.z;
      dLen = Math.hypot(dx, dz);
    }
    if (dLen < 1e-3) {
      dx = 0;
      dz = target.team === 'player' ? -1 : 1;
    } else {
      dx /= dLen;
      dz /= dLen;
    }

    // Short character hit reaction animation (never permanently blocks movement)
    const reactDur = isHeavy ? 0.34 : finalDmg >= 11 ? 0.24 : 0.17;
    target.hitReactTimer = Math.max(target.hitReactTimer, reactDur);
    target.hitReactMax = reactDur;
    target.hitReactDir = { x: dx, y: dz };
    target.hitReactHeavy = isHeavy;
    target.scaleX = isHeavy ? 1.34 : 1.22;
    target.scaleY = isHeavy ? 0.68 : 0.78;

    // Physical knockback scaled by attack strength with anti-stacking protection
    const kbMult = impact?.knockbackMult ?? 1.0;
    if (kbMult > 0) {
      let impulse =
        finalDmg >= 20
          ? 12.2 + Math.min(4.2, (finalDmg - 20) * 0.22)
          : finalDmg >= 10
          ? 6.6 + (finalDmg - 10) * 0.45
          : 3.4 + finalDmg * 0.28;
      impulse *= kbMult;
      if (target.anchorTimer > 0) impulse *= 0.38;
      if (target.knockbackImmunityTimer > 0) impulse *= 0.35;
      if (target.team === 'opponent' && this.activeBoss) {
        impulse *= this.activeBoss.bossId === 'hollow_titan' ? 0.12 : 0.28;
      }

      target.knockbackVel.x += dx * impulse;
      target.knockbackVel.y += dz * impulse;
      const maxKb = 18.5;
      const curMag = Math.hypot(target.knockbackVel.x, target.knockbackVel.y);
      if (curMag > maxKb) {
        target.knockbackVel.x = (target.knockbackVel.x / curMag) * maxKb;
        target.knockbackVel.y = (target.knockbackVel.y / curMag) * maxKb;
      }

      if (finalDmg >= 12) {
        target.knockbackRecoveryTimer = Math.max(
          target.knockbackRecoveryTimer,
          isHeavy ? 0.2 : 0.1
        );
      }
      target.knockbackImmunityTimer = Math.max(target.knockbackImmunityTimer, 0.36);
    }

    this.addUltCharge(attacker, finalDmg * 0.9);
    this.addUltCharge(target, finalDmg * 0.55);

    if (target.team === 'opponent') this.stats.damageDealt += finalDmg;
    else {
      this.stats.damageTaken += finalDmg;
      this.playerDamageFlashTimer = isHeavy ? 0.32 : 0.22;
    }

    const bodyCenter = { x: target.pos.x, y: target.pos.y + 1.22, z: target.pos.z };
    const hitPoint = impact?.point ? { ...impact.point } : bodyCenter;

    // Distinct monochrome impact burst: compact for light hits, larger sketch explosion for heavy hits
    this.particles.push({
      pos: hitPoint,
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: isHeavy ? 0.32 : 0.22,
      size: isHeavy ? 1.25 + finalDmg * 0.032 : 0.65 + finalDmg * 0.028,
      kind: 'starburst',
      angle: Math.random() * Math.PI,
      length: 0,
    });
    if (isHeavy) {
      this.particles.push({
        pos: hitPoint,
        vel: { x: 0, y: 0, z: 0 },
        life: 0,
        maxLife: 0.34,
        size: 0.62,
        kind: 'ring',
        angle: 0,
        length: 0,
      });
      this.particles.push({
        pos: hitPoint,
        vel: { x: 0, y: 0, z: 0 },
        life: 0,
        maxLife: 0.22,
        size: 0.28,
        kind: 'ring',
        angle: 0,
        length: 0,
      });
      this.spawnBurst(hitPoint, 11, 'drop');
      this.spawnBurst(hitPoint, 10, 'spark');
      this.spawnBurst(hitPoint, 6, 'line');
    } else {
      this.particles.push({
        pos: hitPoint,
        vel: { x: 0, y: 0, z: 0 },
        life: 0,
        maxLife: 0.2,
        size: 0.35,
        kind: 'ring',
        angle: 0,
        length: 0,
      });
      this.spawnBurst(hitPoint, 6, 'drop');
      this.spawnBurst(hitPoint, 5, 'spark');
    }

    this.splats.push({
      pos: { x: target.pos.x, y: 0.03, z: target.pos.z },
      radius: (isHeavy ? 1.05 : 0.68) + Math.min(0.85, finalDmg * 0.025),
      seed: Math.random() * 100,
      life: 0,
      maxLife: 3.4,
      kind: 'ground',
    });
    this.spawnFloatingText(
      { x: bodyCenter.x, y: bodyCenter.y + 1.55, z: bodyCenter.z },
      label ? `-${finalDmg} ${label}` : `-${finalDmg}`,
      true,
      isHeavy ? 1.48 : 1.12
    );
    this.audio.playHit(finalDmg);
    if (isHeavy) {
      this.audio.playHeavyImpact();
    } else {
      this.audio.playLightImpact();
    }
    if (kbMult > 0 && finalDmg >= 12) {
      this.audio.playKnockback(Math.min(1.5, finalDmg / 18));
    }
  }

  private resolveFighterHits(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1) continue;
      const target = p.owner === 'player' ? this.opponent : this.player;
      if (target.team === 'opponent' && this.activeBoss?.vanished) continue;
      const bossExtraR = target.team === 'opponent' && this.activeBoss
        ? getBossDef(this.activeBoss.bossId).radius - FIGHTER_RADIUS
        : 0;
      const bodyCenter: Vec3 = { x: target.pos.x, y: target.pos.y + 1.22, z: target.pos.z };
      const horizHitDist = p.hitRadius * 0.68 + FIGHTER_RADIUS + Math.max(0, bossExtraR);
      const vertHitDist = p.hitRadius * 0.64 + 0.95 + Math.max(0, bossExtraR * 0.55);

      let hit = false;
      let hitPoint: Vec3 = bodyCenter;
      for (let s = 0; s <= 6; s++) {
        const t = s / 6;
        const px = p.prevPos.x + (p.pos.x - p.prevPos.x) * t;
        const py = p.prevPos.y + (p.pos.y - p.prevPos.y) * t;
        const pz = p.prevPos.z + (p.pos.z - p.prevPos.z) * t;
        if (Math.hypot(px - bodyCenter.x, pz - bodyCenter.z) <= horizHitDist && Math.abs(py - bodyCenter.y) <= vertHitDist) {
          hit = true;
          hitPoint = { x: px, y: Math.max(0.6, Math.min(2.2, py)), z: pz };
          break;
        }
      }

      if (hit) {
        if (p.isHallucination) {
          this.spawnBurst(hitPoint, 8, 'drop');
          this.spawnFloatingText({ x: hitPoint.x, y: hitPoint.y + 0.9, z: hitPoint.z }, 'FEINT!', false, 0.88);
          p.remainingPower = 0;
          continue;
        }

        // Diwa Spirit Guard passive: periodically absorbs up to 10 incoming projectile power
        if (target.characterId === 'spiritcaller' && target.spiritGuardCooldown <= 0 && !p.isCataclysm) {
          target.spiritGuardCooldown = 6.5;
          const absorbed = Math.min(10, p.remainingPower);
          p.remainingPower = Math.max(0, p.remainingPower - absorbed);
          this.spawnBurst(hitPoint, 8, 'spark');
          this.spawnFloatingText({ x: target.pos.x, y: target.pos.y + 2.55, z: target.pos.z }, 'SPIRIT GUARD!', true, 0.9);
          this.audio.playBlock(false);
          if (p.remainingPower <= 0.1) continue;
        }

        // Bayani Counterforce: absorbs incoming projectile power and fires a weaker return shot
        if (target.counterforceTimer > 0 && !p.isCataclysm && !p.isCounterShot) {
          const hasResolve = target.resolveTimer > 0;
          const absorbFrac = hasResolve ? 0.85 : 0.7;
          const returnFrac = hasResolve ? 0.65 : 0.45;
          target.counterforceTimer = 0;
          target.resolveTimer = 0;
          target.braceTimer = 0.45;
          const chipDmg = Math.max(1, Math.round(p.remainingPower * DAMAGE_PER_POWER * (1 - absorbFrac)));
          this.applyDamage(target, chipDmg, false, 'ABSORBED!');
          if (target.team === 'player') {
            this.progressMetrics.counterBlocks = (this.progressMetrics.counterBlocks ?? 0) + 1;
          }
          const attacker = target.team === 'player' ? this.opponent : this.player;
          const rx = attacker.pos.x - target.pos.x;
          const rz = attacker.pos.z - target.pos.z;
          const rLen = Math.max(1e-4, Math.hypot(rx, rz));
          const rPower = Math.max(6, Math.round(p.remainingPower * returnFrac));
          const rSpd = 29.0;
          const sp: Vec3 = { x: target.pos.x + (rx / rLen) * 1.25, y: target.pos.y + 1.35, z: target.pos.z + (rz / rLen) * 1.25 };
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: target.team,
            characterId: target.characterId,
            pos: { ...sp },
            prevPos: { ...sp },
            originPos: { ...sp },
            vel: { x: (rx / rLen) * rSpd, y: 0, z: (rz / rLen) * rSpd },
            stroke: {
              points: [{ x: -0.5, y: 0 }, { x: 0.5, y: 0.4 }, { x: 0.5, y: -0.4 }, { x: -0.5, y: 0 }],
              halfWidth: 0.55,
              halfHeight: 0.45,
              hitRadius: 0.72,
              canonicalLength: rPower,
            },
            originalPower: rPower,
            remainingPower: rPower,
            inkCost: 0,
            hitRadius: 0.78,
            speed: rSpd,
            damageMultiplier: 1.0,
            clashPowerMultiplier: 1.05,
            specialType: 'box',
            skillId: 'shield_bash',
            isOrdinary: false,
            age: 0,
            maxAge: 2.5,
            isEcho: true,
            pierceFreeClashUsed: false,
            piercesLeft: 0,
            isExplosive: false,
            explosiveRadius: 0,
            isFrost: false,
            frostDuration: 0,
            isThunder: false,
            chainRange: 0,
            isCataclysm: false,
            isSeeking: false,
            seekTurnRate: 0,
            splitPending: false,
            splitTimer: 0,
            splitSpread: 0,
            rotationAngle: 0,
            trail: [{ ...sp }],
            isCounterShot: true,
          });
          this.spawnBurst(hitPoint, 10, 'spark');
          this.spawnFloatingText({ x: hitPoint.x, y: hitPoint.y + 1.0, z: hitPoint.z }, 'COUNTER!', true, 1.02);
          this.audio.playBlock(true);
          p.remainingPower = 0;
          continue;
        }

        let rangeMult = 1.0;
        let bonusTag: string | undefined;
        if (p.isThunder) {
          const travelDist = Math.hypot(p.pos.x - p.originPos.x, p.pos.z - p.originPos.z);
          rangeMult = Math.max(0.62, Math.min(1.0, 1.0 - Math.max(0, travelDist - 14) * 0.021));
        }
        // Tala's Deadeye Sight passive: unobstructed long-range shots deal up to +30% bonus dmg
        if (p.characterId === 'sharpshooter' && p.fromUnobstructed) {
          const travelDist = Math.hypot(p.pos.x - p.originPos.x, p.pos.z - p.originPos.z);
          if (travelDist > 12) {
            const deadeyeBonus = Math.min(0.3, ((travelDist - 12) / 16) * 0.3);
            rangeMult *= 1 + deadeyeBonus;
            if (deadeyeBonus >= 0.14) bonusTag = 'DEADEYE';
          }
        }
        if (p.hasBounced) {
          rangeMult *= 1.25;
          bonusTag = 'BANK!';
        }
        // Ricochet Mark follow-up bonus consumption
        if (target.markedTimer > 0 && !p.appliesMark) {
          rangeMult *= 1.2;
          target.markedTimer = 0;
          bonusTag = 'MARKED!';
        }

        const rawDmg = p.remainingPower * DAMAGE_PER_POWER * p.damageMultiplier * rangeMult;
        const vLen = Math.hypot(p.vel.x, p.vel.z);
        const dirX = vLen > 1e-3 ? p.vel.x / vLen : 0;
        const dirZ = vLen > 1e-3 ? p.vel.z / vLen : 0;
        const heavyHit =
          rawDmg >= 20 || p.isCataclysm || p.skillId === 'fortress_shot' || p.skillId === 'bastion_spike' || Boolean(p.isPinpoint);
        const kbMult = p.skillId === 'fortress_shot' ? 1.25 : p.isCataclysm ? 1.35 : p.isPinpoint ? 1.15 : 1.0;

        this.applyDamage(target, rawDmg, p.isOrdinary, bonusTag, {
          dirX,
          dirZ,
          point: hitPoint,
          heavy: heavyHit,
          knockbackMult: kbMult,
        });

        // Bayani Retaliation: store 50% of received projectile damage (cap 32)
        if (target.retaliationTimer > 0) {
          target.retaliationStored = Math.min(32, target.retaliationStored + Math.round(rawDmg * 0.5));
          this.spawnFloatingText(
            { x: target.pos.x, y: target.pos.y + 2.6, z: target.pos.z },
            `STORED ${target.retaliationStored}`,
            true,
            0.84
          );
        }

        // Lira Harmonics passive: repeated successful hits stack up to 3
        const shooter = p.owner === 'player' ? this.player : this.opponent;
        if (shooter.characterId === 'resonator') {
          shooter.harmonicStacks = Math.min(3, shooter.harmonicStacks + 1);
        }
        // Sinag Bright Focus passive: consecutive accurate hits stack up to 4 (+24% projectile strength)
        if (shooter.characterId === 'radiant' && shooter.passiveVariation === 'sunburst' && !p.isHallucination) {
          shooter.radiantFocusStacks = Math.min(4, shooter.radiantFocusStacks + 1);
          shooter.radiantFocusDecayTimer = 6.5;
          if (shooter.radiantFocusStacks >= 2) {
            this.spawnFloatingText(
              { x: shooter.pos.x, y: shooter.pos.y + 2.75, z: shooter.pos.z },
              `FOCUS ×${shooter.radiantFocusStacks}`,
              true,
              0.84
            );
          }
        }

        if (p.appliesMark) {
          target.markedTimer = 4.5;
          this.spawnFloatingText(
            { x: bodyCenter.x, y: bodyCenter.y + 2.25, z: bodyCenter.z },
            'MARKED!',
            true,
            0.96
          );
        }

        if (p.owner === 'player') {
          if (p.isExplosive || p.isFrost || p.isThunder) {
            this.progressMetrics.elementalHits++;
          }
          if (p.inkCost >= 25) {
            this.progressMetrics.highInkHits = (this.progressMetrics.highInkHits ?? 0) + 1;
          }
          if (!shooter.isGrounded) {
            this.progressMetrics.aerialHits = (this.progressMetrics.aerialHits ?? 0) + 1;
          }
          if (Math.hypot(p.pos.x - p.originPos.x, p.pos.z - p.originPos.z) >= 14) {
            this.progressMetrics.longRangeHits = (this.progressMetrics.longRangeHits ?? 0) + 1;
          }
          if (p.hasBounced) {
            this.progressMetrics.bouncesHit = (this.progressMetrics.bouncesHit ?? 0) + 1;
          }
          if (p.isWaterArc) {
            this.progressMetrics.waveHits = (this.progressMetrics.waveHits ?? 0) + 1;
          }
          if (bonusTag === 'MARKED!') {
            this.progressMetrics.markHits = (this.progressMetrics.markHits ?? 0) + 1;
          }
          if (p.isTurretDart) {
            this.progressMetrics.constructHits = (this.progressMetrics.constructHits ?? 0) + 1;
          }
          if (p.isSpiritBolt) {
            this.progressMetrics.spiritLinks = (this.progressMetrics.spiritLinks ?? 0) + 1;
          }
        }

        if (p.isFrost) {
          target.slowTimer = Math.max(target.slowTimer, p.frostDuration);
          this.spawnFloatingText(
            { x: bodyCenter.x, y: bodyCenter.y + 2.35, z: bodyCenter.z },
            'SLOWED!',
            true,
            0.96
          );
          this.spawnBurst(bodyCenter, 9, 'shard');
        }
        if (p.isExplosive) this.triggerExplosion(p, bodyCenter);
        if (p.isThunder) this.triggerThunderChain(p, bodyCenter);

        this.hitstopTimer = heavyHit ? 0.062 : rawDmg >= 12 ? 0.038 : 0.024;
        this.shakeIntensity = Math.min(0.85, (heavyHit ? 0.36 : 0.16) + rawDmg * 0.015);
        p.remainingPower = 0;
        this.emitHud();
      }
    }
  }

  private spawnClashFX(
    pos: Vec3,
    intensity: number,
    totalPower = intensity * 2,
    winnerTeam: FighterTeam | null = null,
    winnerVel: Vec3 | null = null
  ): void {
    const isBigClash = totalPower >= 44;
    this.particles.push({
      pos: { ...pos },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: isBigClash ? 0.44 : 0.34,
      size: 0.65 + intensity * 0.028 + (isBigClash ? 0.35 : 0),
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    if (isBigClash) {
      this.particles.push({
        pos: { ...pos },
        vel: { x: 0, y: 0, z: 0 },
        life: 0,
        maxLife: 0.3,
        size: 0.95 + intensity * 0.02,
        kind: 'starburst',
        angle: Math.random() * Math.PI,
        length: 0,
      });
    }
    if (winnerTeam === null) {
      // Equal-power cancel: crisp crossed X sketch burst
      this.particles.push({
        pos: { ...pos },
        vel: { x: 0, y: 0, z: 0 },
        life: 0,
        maxLife: 0.38,
        size: 1.05 + Math.min(0.6, intensity * 0.02),
        kind: 'cancel_x',
        angle: 0,
        length: 0,
      });
    } else if (winnerVel) {
      const vl = Math.hypot(winnerVel.x, winnerVel.z) || 1;
      this.particles.push({
        pos: { ...pos },
        vel: { x: (winnerVel.x / vl) * 5.2, y: 0, z: (winnerVel.z / vl) * 5.2 },
        life: 0,
        maxLife: 0.32,
        size: 0.9 + Math.min(0.5, intensity * 0.015),
        kind: 'clash_win',
        angle: Math.atan2(winnerVel.z, winnerVel.x),
        length: 0,
      });
    }
    const drops = Math.min(18, Math.max(8, Math.round(intensity * 0.52)));
    this.spawnBurst(pos, drops, 'drop');
    this.spawnBurst(pos, isBigClash ? 12 : 8, 'spark');
    this.spawnProjectileDestroyFX(pos, intensity);
    this.splats.push({
      pos: { x: pos.x, y: 0.03, z: pos.z },
      radius: 0.6 + Math.min(0.95, totalPower * 0.012),
      seed: Math.random() * 100,
      life: 0,
      maxLife: 2.5,
      kind: 'ground',
    });
  }

  private spawnProjectileDestroyFX(pos: Vec3, power: number): void {
    const count = Math.min(9, Math.max(4, Math.round(3 + power * 0.12)));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 4.2 + Math.random() * 7.2;
      this.particles.push({
        pos: { x: pos.x, y: pos.y, z: pos.z },
        vel: {
          x: Math.cos(a) * spd,
          y: 2.4 + Math.random() * 4.5,
          z: Math.sin(a) * spd,
        },
        life: 0,
        maxLife: 0.34 + Math.random() * 0.2,
        size: 1.8 + Math.random() * 1.4,
        kind: 'pencil_shard',
        angle: Math.random() * Math.PI * 2,
        length: 0.5 + Math.random() * 0.65,
      });
    }
  }

  private spawnBurst(pos: Vec3, count: number, kind: 'drop' | 'spark' | 'line' | 'shard' | 'vortex'): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.25) * Math.PI * 0.7;
      const spd = kind === 'spark' ? 8 + Math.random() * 11 : 4 + Math.random() * 8.5;
      this.particles.push({
        pos: { x: pos.x, y: pos.y, z: pos.z },
        vel: {
          x: Math.cos(a) * Math.cos(elev) * spd,
          y: Math.sin(elev) * spd + 2.2,
          z: Math.sin(a) * Math.cos(elev) * spd,
        },
        life: 0,
        maxLife: kind === 'spark' ? 0.24 + Math.random() * 0.14 : 0.38 + Math.random() * 0.26,
        size: kind === 'drop' ? 2.6 + Math.random() * 3.8 : 2.2,
        kind,
        angle: a,
        length: 0.45 + Math.random() * 0.65,
      });
    }
  }

  private spawnCrateSplinters(pos: Vec3, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3.5 + Math.random() * 6.5;
      this.particles.push({
        pos: { x: pos.x, y: pos.y, z: pos.z },
        vel: {
          x: Math.cos(a) * spd,
          y: 3.5 + Math.random() * 5.2,
          z: Math.sin(a) * spd,
        },
        life: 0,
        maxLife: 0.48 + Math.random() * 0.28,
        size: 2.2 + Math.random() * 1.4,
        kind: 'splinter',
        angle: Math.random() * Math.PI * 2,
        length: 0.55 + Math.random() * 0.65,
      });
    }
  }

  private spawnCrateBreakFX(pos: Vec3): void {
    this.spawnCrateSplinters(pos, 14);
    this.spawnBurst(pos, 12, 'drop');
    this.particles.push({
      pos: { ...pos },
      vel: { x: 0, y: 0, z: 0 },
      life: 0,
      maxLife: 0.34,
      size: 0.85,
      kind: 'ring',
      angle: 0,
      length: 0,
    });
    this.splats.push({
      pos: { x: pos.x, y: 0.03, z: pos.z },
      radius: 1.35,
      seed: Math.random() * 100,
      life: 0,
      maxLife: 5.0,
      kind: 'ground',
    });
  }

  private spawnFloatingText(pos: Vec3, text: string, isBold: boolean, scale = 1): void {
    this.floatingTexts.push({ pos: { ...pos }, text, life: 0, maxLife: 0.92, scale, isBold });
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      pt.life += dt;
      if (pt.kind === 'ring') pt.size += dt * 8.5;
      else if (pt.kind === 'starburst') pt.size += dt * 3.8;
      else if (pt.kind === 'cancel_x') pt.size += dt * 2.2;
      else if (pt.kind === 'reflect_arc' || pt.kind === 'clash_win') {
        pt.pos.x += pt.vel.x * dt;
        pt.pos.y += pt.vel.y * dt;
        pt.pos.z += pt.vel.z * dt;
        pt.size += dt * 2.4;
      } else {
        pt.pos.x += pt.vel.x * dt;
        pt.pos.y += pt.vel.y * dt;
        pt.pos.z += pt.vel.z * dt;
        if (pt.kind === 'drop' || pt.kind === 'splinter' || pt.kind === 'shard' || pt.kind === 'pencil_shard') {
          pt.vel.y -= 17.0 * dt;
          if (pt.kind === 'splinter' || pt.kind === 'shard' || pt.kind === 'pencil_shard') {
            pt.angle += dt * (pt.kind === 'pencil_shard' ? 12.5 : 9.5);
          }
          if (pt.pos.y < 0.05) {
            pt.pos.y = 0.05;
            pt.vel.x *= 0.35;
            pt.vel.z *= 0.35;
            pt.vel.y = 0;
          }
        }
      }
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
  }

  private updateSplats(dt: number): void {
    for (const sp of this.splats) sp.life += dt;
    this.splats = this.splats.filter((s) => s.life < s.maxLife);
    if (this.splats.length > 26) this.splats.splice(0, this.splats.length - 26);
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts) {
      ft.life += dt;
      ft.pos.y += dt * 2.2;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life < ft.maxLife);
  }

  private updateCamera(dt: number, isTitle: boolean): void {
    const t = performance.now() * 0.001;
    if (isTitle) {
      const goalPos: Vec3 = { x: Math.sin(t * 0.28) * 5.2, y: 7.4, z: 1.5 };
      const goalTarget: Vec3 = { x: 0, y: 1.6, z: 26.0 };
      const lambda = 1 - Math.exp(-3.5 * dt);
      this.camPos.x += (goalPos.x - this.camPos.x) * lambda;
      this.camPos.y += (goalPos.y - this.camPos.y) * lambda;
      this.camPos.z += (goalPos.z - this.camPos.z) * lambda;
      this.camTarget.x += (goalTarget.x - this.camTarget.x) * lambda;
      this.camTarget.y += (goalTarget.y - this.camTarget.y) * lambda;
      this.camTarget.z += (goalTarget.z - this.camTarget.z) * lambda;
      return;
    }

    const toOx = this.opponent.pos.x - this.player.pos.x;
    const toOz = this.opponent.pos.z - this.player.pos.z;
    const distToOpp = Math.hypot(toOx, toOz);
    if (distToOpp > 0.5) {
      const desiredYaw = Math.atan2(toOx, toOz);
      let deltaYaw = desiredYaw - this.camYaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      this.camYaw += deltaYaw * (1 - Math.exp(-3.8 * dt));
    }

    const camBackDist = 9.4 + Math.max(0, Math.min(2.8, (distToOpp - 18) * 0.14));
    const camHeight = 5.8 + Math.max(0, Math.min(1.6, (distToOpp - 18) * 0.08)) + this.player.pos.y * 0.22;

    const goalPos: Vec3 = {
      x: this.player.pos.x - Math.sin(this.camYaw) * camBackDist,
      y: camHeight,
      z: this.player.pos.z - Math.cos(this.camYaw) * camBackDist,
    };

    const lookAhead = Math.max(12, Math.min(26, distToOpp * 0.72));
    const goalTarget: Vec3 = {
      x: this.player.pos.x + Math.sin(this.camYaw) * lookAhead,
      y: 1.55,
      z: this.player.pos.z + Math.cos(this.camYaw) * lookAhead,
    };

    const posLambda = 1 - Math.exp(-6.2 * dt);
    this.camPos.x += (goalPos.x - this.camPos.x) * posLambda;
    this.camPos.y += (goalPos.y - this.camPos.y) * posLambda;
    this.camPos.z += (goalPos.z - this.camPos.z) * posLambda;
    this.camTarget.x += (goalTarget.x - this.camTarget.x) * posLambda;
    this.camTarget.y += (goalTarget.y - this.camTarget.y) * posLambda;
    this.camTarget.z += (goalTarget.z - this.camTarget.z) * posLambda;
  }

  private getActiveStatuses(f: FighterState): string[] {
    const out: string[] = [];
    if (f.citadelTimer > 0) out.push(f.citadelMobile ? 'DOME' : 'CITADEL');
    if (f.anchorTimer > 0) out.push(f.anchorAllowDash ? 'BRACE' : 'ANCHOR');
    if (f.hasteTimer > 0) out.push('HASTE');
    if (f.masqueradeCharges > 0 && f.masqueradeTimer > 0) out.push(`MIRAGE×${f.masqueradeCharges}`);
    if (f.markedTimer > 0) out.push('MARKED');
    if (f.tailwindCharge >= 0.45) out.push('TAILWIND');
    if (f.counterforceTimer > 0) out.push('COUNTER');
    if (f.lastStandTimer > 0) out.push('LAST STAND');
    if (f.retaliationStored > 0) out.push(`RETAL+${f.retaliationStored}`);
    else if (f.retaliationTimer > 0) out.push('RETAL');
    if (f.resolveTimer > 0) out.push('RESOLVE');
    if (f.harmonicStacks > 0) out.push(`HARM×${f.harmonicStacks}`);
    if (f.characterId === 'spiritcaller' && f.spiritGuardCooldown <= 0) out.push('SPIRIT GUARD');
    if (f.spiritLinkTimer > 0) out.push('LINK');
    if (f.flowStateCharge >= 0.45) out.push('FLOW');
    if (f.characterId === 'alchemist' && f.reactiveReady) out.push('REACTIVE');
    if (f.reverieTimer > 0) out.push('REVERIE');
    if (f.dreamVeilTimer > 0) out.push('VEIL');
    if (f.dreamscapeTimer > 0) out.push('DISTORT');
    if (f.radiantFocusStacks > 0) out.push(`FOCUS×${f.radiantFocusStacks}`);
    if (f.chaosCircuitTimer > 0) out.push('CIRCUIT');
    if (f.slowTimer > 0) out.push('SLOW');
    if (f.attackLockTimer > 0) out.push('DASH');
    return out;
  }

  private onFighterEvadeSuccess(f: FighterState): void {
    // Hiraya Reverie passive: evading an attack empowers the next illusion ability
    if (f.characterId === 'dreamweaver' && f.passiveVariation === 'lucid_drift') {
      f.reverieTimer = 5.0;
      this.spawnFloatingText(
        { x: f.pos.x, y: f.pos.y + 2.6, z: f.pos.z },
        'REVERIE!',
        true,
        0.92
      );
    }
    // Kislap Unpredictable passive: evading reduces active normal skill cooldowns by 1.2s
    if (f.characterId === 'trickster' && f.passiveVariation === 'quick_wit') {
      let reduced = false;
      for (const slot of ['skill1', 'skill2', 'skill3'] as SkillSlotId[]) {
        if (f.skillCooldowns[slot] > 0) {
          f.skillCooldowns[slot] = Math.max(0, f.skillCooldowns[slot] - 1.2);
          reduced = true;
        }
      }
      if (reduced) {
        this.spawnFloatingText(
          { x: f.pos.x, y: f.pos.y + 2.6, z: f.pos.z },
          'CD -1.2s',
          true,
          0.9
        );
      }
    }
  }

  private spawnFalseGround(caster: FighterState, aimTarget: Vec3, empowered: boolean): void {
    const pos = {
      x: Math.max(-ARENA_HALF_WIDTH + 2.2, Math.min(ARENA_HALF_WIDTH - 2.2, aimTarget.x)),
      y: 0.05,
      z: Math.max(ARENA_Z_MIN + 2.2, Math.min(ARENA_Z_MAX - 2.2, aimTarget.z)),
    };
    this.falseGrounds.push({
      id: this.nextEntityId++,
      owner: caster.team,
      pos,
      radius: empowered ? 3.5 : 2.8,
      life: 0,
      maxLife: empowered ? 6.5 : 5.2,
      empowered,
      triggeredBurst: false,
    });
    this.spawnBurst(pos, 8, 'vortex');
  }

  private spawnStarfall(caster: FighterState, targetPos: Vec3): void {
    const offsets: Array<[number, number]> = [
      [0, 0],
      [-2.5, 1.4],
      [2.5, -1.2],
    ];
    offsets.forEach(([ox, oz], idx) => {
      const mx = Math.max(-ARENA_HALF_WIDTH + 1.8, Math.min(ARENA_HALF_WIDTH - 1.8, targetPos.x + ox));
      const mz = Math.max(ARENA_Z_MIN + 1.8, Math.min(ARENA_Z_MAX - 1.8, targetPos.z + oz));
      const delay = 0.42 + idx * 0.28;
      this.starfallMarks.push({
        id: this.nextEntityId++,
        owner: caster.team,
        pos: { x: mx, y: 0.08, z: mz },
        radius: 1.85,
        delayTimer: delay,
        delayMax: delay,
        dropped: false,
        life: 0,
        maxLife: delay + 0.55,
      });
    });
  }

  private performBlinkTrail(caster: FighterState, dirX: number, dirZ: number, targetPos: Vec3): void {
    // Prefer dashing laterally away from threat/aim for unpredictable feints
    const latSign = Math.random() > 0.5 ? 1 : -1;
    const dashX = dirX * 0.45 + -dirZ * latSign * 0.89;
    const dashZ = dirZ * 0.45 + dirX * latSign * 0.89;
    const dLen = Math.max(1e-4, Math.hypot(dashX, dashZ));
    const nx = dashX / dLen;
    const nz = dashZ / dLen;
    const start = { ...caster.pos };
    for (let i = 0; i < 3; i++) {
      const t = i / 3;
      this.blinkTrails.push({
        id: this.nextEntityId++,
        owner: caster.team,
        characterId: caster.characterId,
        pos: {
          x: start.x + nx * (t * 4.8),
          y: 0,
          z: start.z + nz * (t * 4.8),
        },
        movePhase: caster.movePhase + i * 0.8,
        life: 0,
        maxLife: 1.5 - i * 0.15,
      });
    }
    const dest = {
      x: Math.max(-ARENA_HALF_WIDTH + 1.4, Math.min(ARENA_HALF_WIDTH - 1.4, start.x + nx * 6.2)),
      y: 0,
      z: Math.max(ARENA_Z_MIN + 1.4, Math.min(ARENA_Z_MAX - 1.4, start.z + nz * 6.2)),
    };
    resolveFighterObstacleCollisions(dest, FIGHTER_RADIUS);
    caster.pos = dest;
    caster.vel = { x: nx * 5, y: 0, z: nz * 5 };
    caster.facingX = targetPos.x >= caster.pos.x ? 1 : -1;
    caster.dodgeTrailTimer = 0.45;
    caster.rewindInvulnTimer = 0.2;
    this.spawnBurst(start, 8, 'line');
    this.spawnBurst(dest, 8, 'spark');
    this.audio.playDash();
  }

  private fireOrbitStarProjectile(s: OrbitStarEntity, origin: Vec3): void {
    const foe = s.owner === 'player' ? this.opponent : this.player;
    const dx = foe.pos.x - origin.x;
    const dy = foe.pos.y + 1.25 - origin.y;
    const dz = foe.pos.z - origin.z;
    const len = Math.max(1e-4, Math.hypot(dx, dy, dz));
    const spd = s.kind === 'formation' ? 34.0 : 28.0;
    const pwr = s.kind === 'formation' ? 11 : 10;
    this.projectiles.push({
      id: this.nextEntityId++,
      owner: s.owner,
      characterId: 'astralist',
      pos: { ...origin },
      prevPos: { ...origin },
      originPos: { ...origin },
      vel: { x: (dx / len) * spd, y: (dy / len) * spd, z: (dz / len) * spd },
      stroke: {
        points: buildGlyphPoints('blade'),
        halfWidth: 0.42,
        halfHeight: 0.42,
        hitRadius: 0.62,
        canonicalLength: pwr,
      },
      originalPower: pwr,
      remainingPower: pwr,
      inkCost: 0,
      hitRadius: 0.62,
      speed: spd,
      damageMultiplier: s.kind === 'formation' ? 0.92 : 0.88,
      clashPowerMultiplier: 1.0,
      specialType: 'diamond',
      skillId: s.kind === 'formation' ? 'celestial_alignment' : 'orbiting_mote',
      isOrdinary: false,
      age: 0,
      maxAge: 3.4,
      isEcho: true,
      pierceFreeClashUsed: false,
      piercesLeft: 0,
      isExplosive: false,
      explosiveRadius: 0,
      isFrost: false,
      frostDuration: 0,
      isThunder: false,
      chainRange: 0,
      isCataclysm: false,
      isSeeking: true,
      seekTurnRate: 1.8,
      splitPending: false,
      splitTimer: 0,
      splitSpread: 0,
      isStarShot: true,
      rotationAngle: 0,
      trail: [{ ...origin }],
    });
    this.spawnBurst(origin, 5, 'spark');
    this.audio.playCast(pwr, true);
  }

  private resolveProjectileOrbitStarCollisions(): void {
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1 || p.isHallucination || p.isCataclysm) continue;
      for (const s of this.orbitStars) {
        if (s.owner === p.owner || s.hp <= 0 || s.life >= s.maxLife) continue;
        const owner = s.owner === 'player' ? this.player : this.opponent;
        const sx = owner.pos.x + Math.cos(s.angle) * s.orbitRadius;
        const sy = owner.pos.y + s.orbitHeight;
        const sz = owner.pos.z + Math.sin(s.angle) * s.orbitRadius;
        if (Math.hypot(p.pos.x - sx, p.pos.z - sz) <= 0.85 + p.hitRadius * 0.5 && Math.abs(p.pos.y - sy) <= 1.55) {
          const absorb = Math.min(s.hp, p.remainingPower);
          s.hp = Math.max(0, s.hp - Math.round(absorb));
          s.hitFlashTimer = 0.2;
          p.remainingPower = Math.max(0, p.remainingPower - absorb);
          if (s.kind === 'passive') owner.orbitStarCooldown = 6.5;
          if (s.owner === 'player') this.progressMetrics.blocks++;
          this.spawnBurst({ x: sx, y: sy, z: sz }, 8, 'spark');
          this.spawnFloatingText({ x: sx, y: sy + 0.7, z: sz }, 'ORBIT!', true, 0.86);
          this.audio.playBlock(false);
          if (p.remainingPower <= 0.1) break;
        }
      }
    }
  }

  private updateArenaHazard(dt: number): void {
    const def = getArenaDef(this.currentArenaId);
    const hz = def.hazard;
    if (!hz) {
      this.activeArenaHazard = null;
      return;
    }
    if (!this.activeArenaHazard) {
      this.arenaHazardTimer += dt;
      if (this.arenaHazardTimer >= hz.interval) {
        this.arenaHazardTimer = 0;
        this.activeArenaHazard = {
          telegraphLeft: hz.telegraph,
          telegraphMax: hz.telegraph,
          burstTimer: 0.48,
          detonated: false,
          spots: hz.spots.map((s) => ({ ...s })),
          radius: hz.radius,
          damage: hz.damage,
        };
      }
      return;
    }

    const cur = this.activeArenaHazard;
    if (!cur.detonated) {
      cur.telegraphLeft -= dt;
      if (cur.telegraphLeft <= 0) {
        cur.detonated = true;
        for (const sp of cur.spots) {
          const origin: Vec3 = { x: sp.x, y: 0.25, z: sp.z };
          this.spawnBurst(origin, 14, 'vortex');
          this.spawnBurst(origin, 12, 'drop');
          this.spawnBurst(origin, 8, 'line');
          // Apply symmetrically to both fighters (generously avoidable via 2.3s telegraph)
          for (const f of [this.player, this.opponent]) {
            const dx = f.pos.x - sp.x;
            const dz = f.pos.z - sp.z;
            const d = Math.hypot(dx, dz);
            if (d <= cur.radius + FIGHTER_RADIUS * 0.5 && f.pos.y < 1.2) {
              const safeD = Math.max(1e-3, d);
              this.applyDamage(f, cur.damage, false, 'INK SURGE!', {
                dirX: dx / safeD,
                dirZ: dz / safeD,
                heavy: false,
                knockbackMult: 1.15,
              });
            }
          }
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
        this.audio.playHeavyImpact();
      }
    } else {
      cur.burstTimer -= dt;
      if (cur.burstTimer <= 0) {
        this.activeArenaHazard = null;
      }
    }
  }

  private updateFourHeroSystems(dt: number): void {
    // 1. Hiraya False Ground (visual floor illusion — never blocks movement!)
    for (const fg of this.falseGrounds) {
      fg.life += dt;
      if (fg.empowered && !fg.triggeredBurst) {
        const foe = fg.owner === 'player' ? this.opponent : this.player;
        if (Math.hypot(foe.pos.x - fg.pos.x, foe.pos.z - fg.pos.z) <= fg.radius * 0.85) {
          fg.triggeredBurst = true;
          this.spawnBurst(fg.pos, 10, 'vortex');
        }
      }
    }
    this.falseGrounds = this.falseGrounds.filter((fg) => fg.life < fg.maxLife);

    // 2. Hiraya Dreamscape false attack indicators
    for (const fi of this.falseIndicators) fi.life += dt;
    this.falseIndicators = this.falseIndicators.filter((fi) => fi.life < fi.maxLife);

    // 3. Sinag Flash Bursts
    for (const fb of this.flashBursts) fb.life += dt;
    this.flashBursts = this.flashBursts.filter((fb) => fb.life < fb.maxLife);

    // 4. Sinag Solar Break wide radiant blast
    for (const sb of this.solarBreaks) {
      if (!sb.detonated) {
        sb.telegraphTimer -= dt;
        if (sb.telegraphTimer <= 0) {
          sb.detonated = true;
          const foe = sb.owner === 'player' ? this.opponent : this.player;
          const dx = foe.pos.x - sb.pos.x;
          const dz = foe.pos.z - sb.pos.z;
          const d = Math.hypot(dx, dz);
          if (d <= sb.radius + FIGHTER_RADIUS) {
            const safeD = Math.max(1e-3, d);
            this.applyDamage(foe, 34, false, 'SOLAR BREAK!', {
              dirX: dx / safeD,
              dirZ: dz / safeD,
              heavy: true,
              knockbackMult: 1.75,
            });
          }
          for (const p of this.projectiles) {
            if (p.owner !== sb.owner && !p.isCataclysm && Math.hypot(p.pos.x - sb.pos.x, p.pos.z - sb.pos.z) <= sb.radius) {
              p.remainingPower = 0;
              this.spawnBurst(p.pos, 5, 'spark');
            }
          }
          this.flashBursts.push({
            id: this.nextEntityId++,
            owner: sb.owner,
            pos: { ...sb.pos },
            radius: sb.radius,
            life: 0,
            maxLife: 0.55,
          });
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
          this.spawnBurst(sb.pos, 24, 'spark');
          this.audio.playHeavyImpact();
        }
      } else {
        sb.activeTimer -= dt;
      }
    }
    this.solarBreaks = this.solarBreaks.filter((sb) => !sb.detonated || sb.activeTimer > 0);

    // 5. Bituin Orbit Stars (passive / active / Celestial Formation)
    for (const os of this.orbitStars) {
      os.life += dt;
      if (os.hitFlashTimer > 0) os.hitFlashTimer = Math.max(0, os.hitFlashTimer - dt);
      os.angle += dt * (os.kind === 'formation' ? 1.8 : 2.9);
      if (os.launchTimer >= 0) {
        os.launchTimer -= dt;
        if (os.launchTimer <= 0 && os.hp > 0) {
          const owner = os.owner === 'player' ? this.player : this.opponent;
          const origin: Vec3 = {
            x: owner.pos.x + Math.cos(os.angle) * os.orbitRadius,
            y: owner.pos.y + os.orbitHeight,
            z: owner.pos.z + Math.sin(os.angle) * os.orbitRadius,
          };
          this.fireOrbitStarProjectile(os, origin);
          os.hp = 0;
        }
      }
    }
    this.orbitStars = this.orbitStars.filter((os) => os.hp > 0 && os.life < os.maxLife);

    // 6. Bituin Starfall marks dropping falling star projectiles sequentially
    for (const sm of this.starfallMarks) {
      sm.life += dt;
      if (!sm.dropped) {
        sm.delayTimer -= dt;
        if (sm.delayTimer <= 0) {
          sm.dropped = true;
          const sp: Vec3 = { x: sm.pos.x, y: 12.5, z: sm.pos.z };
          const pwr = 11;
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: sm.owner,
            characterId: 'astralist',
            pos: { ...sp },
            prevPos: { ...sp },
            originPos: { ...sp },
            vel: { x: 0, y: -32.0, z: 0 },
            stroke: { points: buildGlyphPoints('blade'), halfWidth: 0.42, halfHeight: 0.42, hitRadius: 0.72, canonicalLength: pwr },
            originalPower: pwr,
            remainingPower: pwr,
            inkCost: 0,
            hitRadius: 0.75,
            speed: 32.0,
            damageMultiplier: 0.9,
            clashPowerMultiplier: 0.85,
            specialType: 'diamond',
            skillId: 'meteor_arc',
            isOrdinary: false,
            age: 0,
            maxAge: 0.6,
            isEcho: true,
            pierceFreeClashUsed: false,
            piercesLeft: 0,
            isExplosive: true,
            explosiveRadius: 2.1,
            isFrost: false,
            frostDuration: 0,
            isThunder: false,
            chainRange: 0,
            isCataclysm: false,
            isSeeking: false,
            seekTurnRate: 0,
            splitPending: false,
            splitTimer: 0,
            splitSpread: 0,
            isStarShot: true,
            rotationAngle: 0,
            trail: [{ ...sp }],
          });
          // Immediate ground splash on impact timing
          const foe = sm.owner === 'player' ? this.opponent : this.player;
          if (Math.hypot(foe.pos.x - sm.pos.x, foe.pos.z - sm.pos.z) <= sm.radius + FIGHTER_RADIUS * 0.65 && foe.pos.y < 1.5) {
            this.applyDamage(foe, 9, false, 'STARFALL!', { knockbackMult: 0.65 });
          }
          this.spawnBurst(sm.pos, 10, 'spark');
          this.audio.playLightImpact();
        }
      }
    }
    this.starfallMarks = this.starfallMarks.filter((sm) => sm.life < sm.maxLife);

    // 7. Kislap Blink Trail fading silhouettes
    for (const bt of this.blinkTrails) bt.life += dt;
    this.blinkTrails = this.blinkTrails.filter((bt) => bt.life < bt.maxLife);

    // 8. Kislap Swap Mark beacons
    for (const sm of this.swapMarks) {
      sm.life += dt;
      sm.spinAngle += dt * 4.2;
    }
    this.swapMarks = this.swapMarks.filter((sm) => sm.life < sm.maxLife);

    // 9. Kislap Chaos Circuit moving markers & rapid blinks
    for (const cm of this.chaosMarkers) {
      cm.life += dt;
      cm.orbitAngle += dt * 4.5;
      cm.pos.x += cm.vel.x * dt;
      cm.pos.z += cm.vel.y * dt;
      if (Math.abs(cm.pos.x) >= ARENA_HALF_WIDTH - 2.0) cm.vel.x = -cm.vel.x;
      if (cm.pos.z <= ARENA_Z_MIN + 2.0 || cm.pos.z >= ARENA_Z_MAX - 2.0) cm.vel.y = -cm.vel.y;
      cm.pos.x = Math.max(-ARENA_HALF_WIDTH + 2.0, Math.min(ARENA_HALF_WIDTH - 2.0, cm.pos.x));
      cm.pos.z = Math.max(ARENA_Z_MIN + 2.0, Math.min(ARENA_Z_MAX - 2.0, cm.pos.z));
    }
    this.chaosMarkers = this.chaosMarkers.filter((cm) => cm.life < cm.maxLife);

    for (const f of [this.player, this.opponent]) {
      if (f.chaosCircuitTimer > 0) {
        f.chaosCircuitTimer = Math.max(0, f.chaosCircuitTimer - dt);
        f.chaosCircuitStepTimer -= dt;
        if (f.chaosCircuitStepTimer <= 0 && f.chaosCircuitHopsLeft > 0) {
          const markers = this.chaosMarkers.filter((m) => m.owner === f.team);
          if (markers.length > 0) {
            const pick = markers[f.chaosCircuitHopsLeft % markers.length];
            this.spawnBurst(f.pos, 8, 'line');
            f.pos = { x: pick.pos.x, y: 0, z: pick.pos.z };
            resolveFighterObstacleCollisions(f.pos, FIGHTER_RADIUS);
            f.rewindInvulnTimer = 0.22;
            f.dodgeTrailTimer = 0.3;
            f.chaosCircuitHopsLeft--;
            f.chaosCircuitStepTimer = 0.36;
            const foe = f.team === 'player' ? this.opponent : this.player;
            const dx = foe.pos.x - f.pos.x;
            const dz = foe.pos.z - f.pos.z;
            const dLen = Math.max(1e-4, Math.hypot(dx, dz));
            const sp: Vec3 = { x: f.pos.x + (dx / dLen) * 1.1, y: 1.35, z: f.pos.z + (dz / dLen) * 1.1 };
            this.projectiles.push({
              id: this.nextEntityId++,
              owner: f.team,
              characterId: 'trickster',
              pos: { ...sp },
              prevPos: { ...sp },
              originPos: { ...sp },
              vel: { x: (dx / dLen) * 32, y: 0, z: (dz / dLen) * 32 },
              stroke: { points: buildGlyphPoints('blade'), halfWidth: 0.36, halfHeight: 0.36, hitRadius: 0.62, canonicalLength: 10 },
              originalPower: 10,
              remainingPower: 10,
              inkCost: 0,
              hitRadius: 0.62,
              speed: 32,
              damageMultiplier: 0.9,
              clashPowerMultiplier: 0.95,
              specialType: 'zslash',
              skillId: 'wildcard',
              isOrdinary: false,
              age: 0,
              maxAge: 2.8,
              isEcho: true,
              pierceFreeClashUsed: false,
              piercesLeft: 0,
              isExplosive: false,
              explosiveRadius: 0,
              isFrost: false,
              frostDuration: 0,
              isThunder: false,
              chainRange: 0,
              isCataclysm: false,
              isSeeking: false,
              seekTurnRate: 0,
              splitPending: false,
              splitTimer: 0,
              splitSpread: 0,
              zigzagTurnsLeft: 1,
              zigzagTimer: 0.16,
              zigzagDir: f.chaosCircuitHopsLeft % 2 === 0 ? 1 : -1,
              rotationAngle: 0,
              trail: [{ ...sp }],
            });
            this.spawnBurst(f.pos, 9, 'spark');
            this.audio.playDash();
          }
        }
      }
    }
  }

  private spawnBossProjectile(
    origin: Vec3,
    dirX: number,
    dirZ: number,
    speed: number,
    power: number,
    radius: number,
    shape: 'box' | 'diamond' | 'circle' | 'triangle',
    opts?: {
      seeking?: boolean;
      seekRate?: number;
      wandering?: boolean;
      maxAge?: number;
      yVel?: number;
    }
  ): void {
    const b = this.activeBoss;
    if (!b) return;
    const len = Math.max(1e-4, Math.hypot(dirX, dirZ));
    const ux = dirX / len;
    const uz = dirZ / len;
    // Scale down damage slightly if Iron Devourer has destroyed weapon pods
    let dmgMult = 1.0;
    if (b.bossId === 'iron_devourer') {
      const deadPods = b.components.filter((c) => c.destroyed).length;
      if (deadPods === 1) dmgMult = 0.78;
      else if (deadPods >= 2) dmgMult = 0.58;
    }
    if (b.difficulty === 'hard') dmgMult *= 1.08;
    else if (b.difficulty === 'nightmare') dmgMult *= 1.18;

    const r = radius;
    const pts =
      shape === 'diamond'
        ? [
            { x: 0, y: r },
            { x: r * 0.8, y: 0 },
            { x: 0, y: -r },
            { x: -r * 0.8, y: 0 },
            { x: 0, y: r },
          ]
        : shape === 'triangle'
        ? [
            { x: 0, y: r },
            { x: r * 0.85, y: -r * 0.7 },
            { x: -r * 0.85, y: -r * 0.7 },
            { x: 0, y: r },
          ]
        : shape === 'circle'
        ? Array.from({ length: 12 }, (_, i) => {
            const a = (i / 11) * Math.PI * 2;
            return { x: Math.cos(a) * r, y: Math.sin(a) * r };
          })
        : [
            { x: -r * 0.85, y: -r * 0.65 },
            { x: r * 0.85, y: -r * 0.65 },
            { x: r * 0.85, y: r * 0.65 },
            { x: -r * 0.85, y: r * 0.65 },
            { x: -r * 0.85, y: -r * 0.65 },
          ];

    this.projectiles.push({
      id: this.nextEntityId++,
      owner: 'opponent',
      characterId: this.opponent.characterId,
      pos: { ...origin },
      prevPos: { ...origin },
      originPos: { ...origin },
      vel: { x: ux * speed, y: opts?.yVel ?? 0, z: uz * speed },
      stroke: {
        points: pts,
        halfWidth: r,
        halfHeight: r,
        hitRadius: r,
        canonicalLength: power,
      },
      originalPower: power,
      remainingPower: power,
      inkCost: 0,
      hitRadius: Math.max(0.58, r * 1.05),
      speed,
      damageMultiplier: dmgMult,
      clashPowerMultiplier: b.bossId === 'hollow_titan' ? 1.15 : 0.95,
      specialType: shape === 'box' ? 'box' : shape === 'diamond' ? 'diamond' : shape === 'triangle' ? 'triangle' : 'circle',
      skillId: null,
      isOrdinary: false,
      age: 0,
      maxAge: opts?.maxAge ?? 3.8,
      isEcho: false,
      pierceFreeClashUsed: false,
      piercesLeft: 0,
      isExplosive: b.bossId === 'hollow_titan' && power >= 15,
      explosiveRadius: 2.3,
      isFrost: false,
      frostDuration: 0,
      isThunder: false,
      chainRange: 0,
      isCataclysm: false,
      isSeeking: Boolean(opts?.seeking),
      seekTurnRate: opts?.seekRate ?? 1.5,
      wanderingTurnLeft: opts?.wandering ? 1 : 0,
      wanderingTurnTimer: opts?.wandering ? 0.42 : 0,
      splitPending: false,
      splitTimer: 0,
      splitSpread: 0,
      rotationAngle: 0,
      trail: [{ ...origin }],
    });
  }

  private setBossCallout(text: string, duration = 1.6): void {
    if (!this.activeBoss) return;
    this.activeBoss.calloutText = text;
    this.activeBoss.calloutTimer = duration;
  }

  private checkBossPhaseTransition(): void {
    const b = this.activeBoss;
    if (!b) return;
    const def = getBossDef(b.bossId);
    const [p2Ratio, p3Ratio] = def.tuning[b.difficulty].phaseThresholds;
    const hpRatio = b.hp / Math.max(1, b.maxHp);
    const targetPhase: 1 | 2 | 3 = hpRatio <= p3Ratio ? 3 : hpRatio <= p2Ratio ? 2 : 1;
    if (targetPhase > b.phase) {
      b.phase = targetPhase;
      b.phaseBannerTimer = 2.1;
      b.action = 'idle';
      b.actionCooldown = 0.6;
      b.staggerTimer = 0;
      if (b.bossId === 'hollow_titan') {
        b.armorActive = true;
        b.armorTimer = 5.5;
        b.weakPointExposed = false;
      } else if (b.bossId === 'iron_devourer') {
        // Restore destroyed pods on Phase transition so player can break them again for bonus stagger
        for (const c of b.components) {
          c.destroyed = false;
          c.hp = c.maxHp;
          c.hitFlashTimer = 0.35;
        }
      }
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.08);
      this.spawnBurst({ x: this.opponent.pos.x, y: 1.8, z: this.opponent.pos.z }, 22, 'spark');
      this.spawnBurst({ x: this.opponent.pos.x, y: 1.4, z: this.opponent.pos.z }, 16, 'vortex');
      this.spawnFloatingText(
        { x: this.opponent.pos.x, y: 3.4, z: this.opponent.pos.z },
        `PHASE ${targetPhase}!`,
        true,
        1.55
      );
      this.setBossCallout(`PHASE ${targetPhase}`, 2.1);
      this.audio.playBossPhase();
      this.emitHud();
    }
  }

  private moveBossToward(tx: number, tz: number, speed: number, dt: number): void {
    const dx = tx - this.opponent.pos.x;
    const dz = tz - this.opponent.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.2) {
      this.opponent.vel.x = (dx / d) * speed;
      this.opponent.vel.z = (dz / d) * speed;
      this.opponent.pos.x += this.opponent.vel.x * dt;
      this.opponent.pos.z += this.opponent.vel.z * dt;
      this.opponent.facingX = dx / d;
    } else {
      this.opponent.vel.x *= 0.8;
      this.opponent.vel.z *= 0.8;
    }
    const def = this.activeBoss ? getBossDef(this.activeBoss.bossId) : null;
    const rad = def ? def.radius * 0.72 : FIGHTER_RADIUS;
    this.opponent.pos.x = Math.max(-ARENA_HALF_WIDTH + rad + 0.6, Math.min(ARENA_HALF_WIDTH - rad - 0.6, this.opponent.pos.x));
    this.opponent.pos.z = Math.max(ARENA_Z_MIN + rad + 0.6, Math.min(ARENA_Z_MAX - rad - 0.6, this.opponent.pos.z));
    resolveFighterObstacleCollisions(this.opponent.pos, rad);
  }

  private updateBossEncounter(dt: number): void {
    const b = this.activeBoss;
    if (!b) return;
    const def = getBossDef(b.bossId);
    const tune = def.tuning[b.difficulty];
    b.animPhase += dt * (2.6 + (b.phase - 1) * 0.6);
    b.gearAngle += dt * (1.8 + (b.phase - 1) * 0.9);
    b.hp = this.opponent.hp;
    if (b.hitFlashTimer > 0) b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
    if (b.calloutTimer > 0) b.calloutTimer = Math.max(0, b.calloutTimer - dt);
    if (b.phaseBannerTimer > 0) b.phaseBannerTimer = Math.max(0, b.phaseBannerTimer - dt);
    if (this.opponent.hitFlashTimer > 0) this.opponent.hitFlashTimer = Math.max(0, this.opponent.hitFlashTimer - dt);
    if (this.opponent.hitReactTimer > 0) this.opponent.hitReactTimer = Math.max(0, this.opponent.hitReactTimer - dt);
    if (this.opponent.specialCalloutTimer > 0) this.opponent.specialCalloutTimer = Math.max(0, this.opponent.specialCalloutTimer - dt);
    this.opponent.scaleX += (1 - this.opponent.scaleX) * Math.min(1, dt * 10);
    this.opponent.scaleY += (1 - this.opponent.scaleY) * Math.min(1, dt * 10);
    this.opponent.knockbackVel.x *= Math.max(0, 1 - dt * 9);
    this.opponent.knockbackVel.y *= Math.max(0, 1 - dt * 9);
    this.opponent.pos.x += this.opponent.knockbackVel.x * dt;
    this.opponent.pos.z += this.opponent.knockbackVel.y * dt;
    if (this.opponent.knockbackImmunityTimer > 0) this.opponent.knockbackImmunityTimer = Math.max(0, this.opponent.knockbackImmunityTimer - dt);

    // Sub-entity updates
    this.updateBossHazards(dt);
    this.updateBossMinions(dt);
    this.updateBossDecoys(dt);
    this.updateBossComponents(dt);

    // Stagger state overrides attack logic
    if (b.staggerTimer > 0) {
      b.staggerTimer = Math.max(0, b.staggerTimer - dt);
      b.action = 'stagger';
      if (b.bossId === 'hollow_titan') {
        b.weakPointExposed = true;
        b.armorActive = false;
      }
      if (b.staggerTimer <= 0) {
        b.action = 'idle';
        b.actionCooldown = 0.7 * tune.attackIntervalMult;
        if (b.bossId === 'hollow_titan') {
          b.weakPointExposed = false;
          b.armorActive = true;
        }
      }
      return;
    }

    if (b.bossId === 'hollow_titan') this.updateHollowTitan(dt, b, def, tune);
    else if (b.bossId === 'ink_wraith') this.updateInkWraith(dt, b, def, tune);
    else this.updateIronDevourer(dt, b, def, tune);
  }

  private updateHollowTitan(
    dt: number,
    b: BossRuntimeState,
    def: ReturnType<typeof getBossDef>,
    tune: ReturnType<typeof getBossDef>['tuning']['normal']
  ): void {
    const phaseCadence = b.phase === 3 ? 0.72 : b.phase === 2 ? 0.86 : 1.0;
    const dx = this.player.pos.x - this.opponent.pos.x;
    const dz = this.player.pos.z - this.opponent.pos.z;
    const dist = Math.max(1e-3, Math.hypot(dx, dz));
    const ux = dx / dist;
    const uz = dz / dist;

    if (b.armorTimer > 0) {
      b.armorTimer -= dt;
      if (b.armorTimer <= 0) b.armorActive = false;
    }
    if (b.weakPointTimer > 0) {
      b.weakPointTimer -= dt;
      if (b.weakPointTimer <= 0) {
        b.weakPointExposed = false;
        b.armorActive = true;
      }
    }

    if (b.action === 'idle') {
      // Relentless slow march keeping mid-range pressure
      const targetDist = 11.5;
      if (dist > targetDist + 2) {
        this.moveBossToward(this.player.pos.x, this.player.pos.z, def.moveSpeed, dt);
      } else if (dist < 6.5) {
        this.moveBossToward(this.opponent.pos.x - ux * 3, this.opponent.pos.z - uz * 3, def.moveSpeed * 0.7, dt);
      }
      b.actionCooldown -= dt;
      if (b.actionCooldown <= 0) {
        const cycle = b.phase === 1 ? ['barrage', 'rupture', 'guard'] : b.phase === 2 ? ['barrage', 'rupture', 'cataclysm', 'guard'] : ['cataclysm', 'barrage', 'rupture', 'barrage'];
        const pick = cycle[b.patternStep % cycle.length];
        b.patternStep += 1;
        if (pick === 'barrage') {
          b.action = 'windup_barrage';
          b.actionTimer = 0.85 * phaseCadence;
          b.weakPointExposed = false;
          this.setBossCallout('STONE BARRAGE');
          this.audio.playBossWarning();
        } else if (pick === 'rupture') {
          b.action = 'windup_rupture';
          b.actionTimer = 0.95 * phaseCadence;
          this.setBossCallout('GROUND RUPTURE');
          // Spawn visible ground-targeted shockwave marker under player
          const count = b.phase >= 3 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            const ox = i === 0 ? 0 : (Math.random() - 0.5) * 6;
            const oz = i === 0 ? 0 : (Math.random() - 0.5) * 6;
            b.hazards.push({
              id: this.nextEntityId++,
              kind: 'rupture',
              x: Math.max(-ARENA_HALF_WIDTH + 3, Math.min(ARENA_HALF_WIDTH - 3, this.player.pos.x + ox)),
              z: Math.max(ARENA_Z_MIN + 3, Math.min(ARENA_Z_MAX - 3, this.player.pos.z + oz)),
              radius: 3.45,
              maxRadius: 3.45,
              telegraphLeft: 1.55 * phaseCadence,
              telegraphMax: 1.55 * phaseCadence,
              activeTimer: 0.45,
              maxActive: 0.45,
              damage: b.difficulty === 'nightmare' ? 18 : b.difficulty === 'hard' ? 15 : 12,
              detonated: false,
              hitPlayer: false,
              expandSpeed: 0,
              innerRingRadius: 0,
            });
          }
          this.audio.playBossWarning();
        } else if (pick === 'guard') {
          b.action = 'windup_guard';
          b.actionTimer = 0.65;
          b.armorActive = true;
          b.armorTimer = 5.2;
          b.weakPointExposed = false;
          this.setBossCallout('TITAN GUARD');
          this.spawnBurst({ x: this.opponent.pos.x, y: 1.6, z: this.opponent.pos.z }, 12, 'shard');
          this.audio.playBlock(true);
        } else {
          b.action = 'windup_cataclysm';
          b.actionTimer = 1.25 * phaseCadence;
          b.actionCounter = tune.shockwaveCount;
          this.setBossCallout('CATACLYSM — JUMP!', 1.8);
          b.hazards.push({
            id: this.nextEntityId++,
            kind: 'cataclysm',
            x: this.opponent.pos.x,
            z: this.opponent.pos.z,
            radius: 1.4,
            maxRadius: 34,
            telegraphLeft: 1.15 * phaseCadence,
            telegraphMax: 1.15 * phaseCadence,
            activeTimer: 3.2,
            maxActive: 3.2,
            damage: b.difficulty === 'nightmare' ? 20 : b.difficulty === 'hard' ? 17 : 14,
            detonated: false,
            hitPlayer: false,
            expandSpeed: tune.shockwaveSpeed,
            innerRingRadius: 0.8,
            waveIndex: 0,
          });
          this.audio.playBossWarning();
        }
      }
      return;
    }

    if (b.action === 'recover') {
      b.actionTimer -= dt;
      if (b.actionTimer <= 0) {
        b.action = 'idle';
        b.weakPointExposed = false;
        b.armorActive = true;
        b.actionCooldown = 1.15 * tune.attackIntervalMult * phaseCadence;
      }
      return;
    }

    b.actionTimer -= dt;
    if (b.actionTimer > 0) return;

    if (b.action === 'windup_barrage') {
      const count = tune.barrageCount + (b.phase >= 3 ? 1 : 0);
      const baseAng = Math.atan2(ux, uz);
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0 : ((i / (count - 1)) - 0.5) * 0.72;
        const ang = baseAng + spread;
        const origin = { x: this.opponent.pos.x + Math.sin(ang) * 1.9, y: 1.65, z: this.opponent.pos.z + Math.cos(ang) * 1.9 };
        this.spawnBossProjectile(
          origin,
          Math.sin(ang),
          Math.cos(ang),
          17.5 * tune.projectileSpeedMult,
          b.difficulty === 'nightmare' ? 17 : b.difficulty === 'hard' ? 15 : 13,
          0.95,
          'box'
        );
      }
      this.spawnBurst({ x: this.opponent.pos.x, y: 1.6, z: this.opponent.pos.z }, 14, 'drop');
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);
      this.audio.playBossAttack(true);
      // Expose weak point during heavy recovery!
      b.action = 'recover';
      b.weakPointExposed = true;
      b.armorActive = false;
      b.weakPointTimer = tune.recoveryWindow;
      b.actionTimer = tune.recoveryWindow;
      this.setBossCallout('CORE EXPOSED!', 1.4);
      this.audio.playBossWeakPoint();
    } else if (b.action === 'windup_rupture') {
      // Transition to exposed core window so player can punish after dodging
      b.action = 'recover';
      b.weakPointExposed = true;
      b.armorActive = false;
      b.weakPointTimer = tune.recoveryWindow * 0.9;
      b.actionTimer = tune.recoveryWindow * 0.9;
      this.setBossCallout('CORE EXPOSED!', 1.2);
    } else if (b.action === 'windup_guard') {
      b.action = 'idle';
      b.actionCooldown = 1.0 * tune.attackIntervalMult * phaseCadence;
    } else if (b.action === 'windup_cataclysm') {
      b.actionCounter -= 1;
      if (b.actionCounter > 0) {
        b.actionTimer = 0.95;
        b.hazards.push({
          id: this.nextEntityId++,
          kind: 'cataclysm',
          x: this.opponent.pos.x,
          z: this.opponent.pos.z,
          radius: 1.4,
          maxRadius: 34,
          telegraphLeft: 0.72,
          telegraphMax: 0.72,
          activeTimer: 3.2,
          maxActive: 3.2,
          damage: b.difficulty === 'nightmare' ? 20 : b.difficulty === 'hard' ? 17 : 14,
          detonated: false,
          hitPlayer: false,
          expandSpeed: tune.shockwaveSpeed,
          innerRingRadius: 0.8,
          waveIndex: tune.shockwaveCount - b.actionCounter,
        });
      } else {
        b.action = 'recover';
        b.weakPointExposed = true;
        b.armorActive = false;
        b.weakPointTimer = tune.recoveryWindow * 1.1;
        b.actionTimer = tune.recoveryWindow * 1.1;
        this.setBossCallout('CORE EXPOSED!', 1.6);
        this.audio.playBossWeakPoint();
      }
    }
  }

  private updateInkWraith(
    dt: number,
    b: BossRuntimeState,
    def: ReturnType<typeof getBossDef>,
    tune: ReturnType<typeof getBossDef>['tuning']['normal']
  ): void {
    const phaseCadence = b.phase === 3 ? 0.72 : b.phase === 2 ? 0.86 : 1.0;

    if (b.vanished) {
      b.vanishTimer -= dt;
      if (b.vanishTimer <= 0) {
        b.vanished = false;
        if (b.vanishTarget) {
          this.opponent.pos.x = b.vanishTarget.x;
          this.opponent.pos.z = b.vanishTarget.z;
          b.vanishTarget = null;
        }
        this.spawnBurst({ x: this.opponent.pos.x, y: 1.4, z: this.opponent.pos.z }, 16, 'vortex');
        this.audio.playBossAttack(false);
        // Ambush phantom shot on reappear
        const adx = this.player.pos.x - this.opponent.pos.x;
        const adz = this.player.pos.z - this.opponent.pos.z;
        this.spawnBossProjectile(
          { x: this.opponent.pos.x, y: 1.35, z: this.opponent.pos.z },
          adx,
          adz,
          19.5 * tune.projectileSpeedMult,
          b.difficulty === 'nightmare' ? 15 : b.difficulty === 'hard' ? 13 : 11,
          0.74,
          'diamond',
          { wandering: true }
        );
        b.action = 'recover';
        b.actionTimer = tune.recoveryWindow * 0.78;
      }
      return;
    }

    if (b.action === 'idle') {
      // Float & orbit laterally around player keeping elusive distance
      const strafeAng = Math.atan2(this.opponent.pos.x - this.player.pos.x, this.opponent.pos.z - this.player.pos.z) + dt * 0.8;
      const orbR = 13.5;
      const tx = Math.max(-ARENA_HALF_WIDTH + 3, Math.min(ARENA_HALF_WIDTH - 3, this.player.pos.x + Math.sin(strafeAng) * orbR));
      const tz = Math.max(ARENA_Z_MIN + 4, Math.min(ARENA_Z_MAX - 4, this.player.pos.z + Math.cos(strafeAng) * orbR));
      this.moveBossToward(tx, tz, def.moveSpeed, dt);

      b.actionCooldown -= dt;
      if (b.actionCooldown <= 0) {
        const cycle =
          b.phase === 1
            ? ['phantom', 'copies', 'vanish']
            : b.phase === 2
            ? ['phantom', 'copies', 'vanish', 'reflection']
            : ['reflection', 'phantom', 'vanish', 'copies'];
        const pick = cycle[b.patternStep % cycle.length];
        b.patternStep += 1;
        if (pick === 'phantom') {
          b.action = 'windup_phantom';
          b.actionTimer = 0.65 * phaseCadence;
          this.setBossCallout('PHANTOM SHOT');
          this.audio.playBossWarning();
        } else if (pick === 'copies') {
          b.action = 'windup_copies';
          b.actionTimer = 0.7 * phaseCadence;
          this.setBossCallout('SHADOW COPIES');
          this.audio.playBossMinion();
        } else if (pick === 'vanish') {
          b.action = 'windup_vanish';
          b.actionTimer = 0.55;
          this.setBossCallout('VANISH');
          this.audio.playBossWarning();
        } else {
          b.action = 'windup_reflection';
          b.actionTimer = 1.05 * phaseCadence;
          this.setBossCallout('ENDLESS REFLECTION', 1.9);
          this.audio.playBossPhase();
        }
      }
      return;
    }

    if (b.action === 'recover') {
      b.actionTimer -= dt;
      if (b.actionTimer <= 0) {
        b.action = 'idle';
        b.actionCooldown = 1.05 * tune.attackIntervalMult * phaseCadence;
      }
      return;
    }

    b.actionTimer -= dt;
    if (b.actionTimer > 0) return;

    const dx = this.player.pos.x - this.opponent.pos.x;
    const dz = this.player.pos.z - this.opponent.pos.z;
    const baseAng = Math.atan2(dx, dz);

    if (b.action === 'windup_phantom') {
      const shots = tune.barrageCount;
      for (let i = 0; i < shots; i++) {
        const offset = shots === 1 ? 0 : ((i / (shots - 1)) - 0.5) * 0.85;
        const ang = baseAng + offset;
        this.spawnBossProjectile(
          { x: this.opponent.pos.x, y: 1.35, z: this.opponent.pos.z },
          Math.sin(ang),
          Math.cos(ang),
          18.5 * tune.projectileSpeedMult,
          b.difficulty === 'nightmare' ? 14 : b.difficulty === 'hard' ? 12 : 10,
          0.7,
          'diamond',
          { wandering: true }
        );
      }
      this.audio.playBossAttack(false);
      b.action = 'recover';
      b.actionTimer = tune.recoveryWindow * 0.7;
    } else if (b.action === 'windup_copies') {
      const want = tune.decoyCount;
      for (let i = 0; i < want && b.decoys.length < want; i++) {
        const ang = (i / want) * Math.PI * 2 + Math.random() * 0.6;
        const px = Math.max(-ARENA_HALF_WIDTH + 3, Math.min(ARENA_HALF_WIDTH - 3, this.opponent.pos.x + Math.cos(ang) * 5.2));
        const pz = Math.max(ARENA_Z_MIN + 4, Math.min(ARENA_Z_MAX - 4, this.opponent.pos.z + Math.sin(ang) * 4.5));
        b.decoys.push({
          id: this.nextEntityId++,
          pos: { x: px, y: 0, z: pz },
          orbitAngle: ang,
          life: 0,
          maxLife: 9.0,
          jitterSeed: Math.random() * 100,
          fireTimer: 1.6 + Math.random() * 1.1,
        });
        this.spawnBurst({ x: px, y: 1.2, z: pz }, 10, 'vortex');
      }
      b.action = 'idle';
      b.actionCooldown = 1.0 * tune.attackIntervalMult * phaseCadence;
    } else if (b.action === 'windup_vanish') {
      this.spawnBurst({ x: this.opponent.pos.x, y: 1.2, z: this.opponent.pos.z }, 16, 'vortex');
      b.vanished = true;
      b.vanishTimer = 0.75;
      const side = Math.random() < 0.5 ? -1 : 1;
      const distZ = this.player.pos.z < 24 ? 36 : 12;
      b.vanishTarget = {
        x: Math.max(-ARENA_HALF_WIDTH + 3.5, Math.min(ARENA_HALF_WIDTH - 3.5, side * (6 + Math.random() * 6))),
        z: Math.max(ARENA_Z_MIN + 4.5, Math.min(ARENA_Z_MAX - 4.5, distZ + (Math.random() - 0.5) * 6)),
      };
      b.action = 'idle';
    } else if (b.action === 'windup_reflection') {
      // Spawn ring of illusions firing synchronized volleys inward toward the player
      const count = tune.decoyCount + 1;
      b.decoys = [];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const rx = Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, this.player.pos.x + Math.cos(ang) * 9.5));
        const rz = Math.max(ARENA_Z_MIN + 3, Math.min(ARENA_Z_MAX - 3, this.player.pos.z + Math.sin(ang) * 9.5));
        b.decoys.push({
          id: this.nextEntityId++,
          pos: { x: rx, y: 0, z: rz },
          orbitAngle: ang,
          life: 0,
          maxLife: 5.5,
          jitterSeed: Math.random() * 100,
          fireTimer: 0.7 + i * 0.25,
        });
        this.spawnBurst({ x: rx, y: 1.2, z: rz }, 9, 'vortex');
      }
      // Real boss also fires a curving diamond shot
      this.spawnBossProjectile(
        { x: this.opponent.pos.x, y: 1.4, z: this.opponent.pos.z },
        dx,
        dz,
        19.0 * tune.projectileSpeedMult,
        b.difficulty === 'nightmare' ? 16 : b.difficulty === 'hard' ? 14 : 12,
        0.78,
        'diamond',
        { wandering: true }
      );
      this.audio.playBossAttack(true);
      b.action = 'recover';
      b.actionTimer = tune.recoveryWindow;
    }
  }

  private updateIronDevourer(
    dt: number,
    b: BossRuntimeState,
    def: ReturnType<typeof getBossDef>,
    tune: ReturnType<typeof getBossDef>['tuning']['normal']
  ): void {
    const phaseCadence = b.phase === 3 ? 0.72 : b.phase === 2 ? 0.86 : 1.0;
    const deadPods = b.components.filter((c) => c.destroyed).length;
    const fireSlowMult = deadPods === 0 ? 1.0 : deadPods === 1 ? 1.28 : 1.55;

    const dx = this.player.pos.x - this.opponent.pos.x;
    const dz = this.player.pos.z - this.opponent.pos.z;
    const dist = Math.max(1e-3, Math.hypot(dx, dz));
    const ux = dx / dist;
    const uz = dz / dist;

    if (b.action === 'idle') {
      // Aggressive march keeping pressure while circling
      const tx = this.player.pos.x - ux * 10.5;
      const tz = this.player.pos.z - uz * 10.5;
      this.moveBossToward(tx, tz, def.moveSpeed, dt);
      b.actionCooldown -= dt;
      if (b.actionCooldown <= 0) {
        const cycle =
          b.phase === 1
            ? ['mg', 'missile', 'minions']
            : b.phase === 2
            ? ['mg', 'missile', 'overload', 'minions']
            : ['overload', 'mg', 'missile', 'minions'];
        const pick = cycle[b.patternStep % cycle.length];
        b.patternStep += 1;
        if (pick === 'mg') {
          b.action = 'windup_mg';
          b.actionTimer = 0.65 * phaseCadence;
          b.actionCounter = tune.barrageCount;
          this.setBossCallout('MACHINE GUN');
          this.audio.playBossWarning();
        } else if (pick === 'missile') {
          b.action = 'windup_missile';
          b.actionTimer = 0.88 * phaseCadence;
          this.setBossCallout('MISSILES LOCKED!');
          for (let i = 0; i < tune.missileCount; i++) {
            b.hazards.push({
              id: this.nextEntityId++,
              kind: 'missile_mark',
              x: Math.max(-ARENA_HALF_WIDTH + 2.5, Math.min(ARENA_HALF_WIDTH - 2.5, this.player.pos.x + (i - (tune.missileCount - 1) * 0.5) * 3.8)),
              z: Math.max(ARENA_Z_MIN + 2.5, Math.min(ARENA_Z_MAX - 2.5, this.player.pos.z + (Math.random() - 0.5) * 2.5)),
              radius: 2.0,
              maxRadius: 2.0,
              telegraphLeft: 1.05 * phaseCadence,
              telegraphMax: 1.05 * phaseCadence,
              activeTimer: 0.3,
              maxActive: 0.3,
              damage: b.difficulty === 'nightmare' ? 16 : b.difficulty === 'hard' ? 13 : 11,
              detonated: false,
              hitPlayer: false,
              expandSpeed: 0,
              innerRingRadius: 0,
            });
          }
          this.audio.playBossWarning();
        } else if (pick === 'minions') {
          b.action = 'windup_minions';
          b.actionTimer = 0.6;
          this.setBossCallout('DEPLOYING DRONES');
          this.audio.playBossMinion();
        } else {
          b.action = 'windup_overload';
          b.actionTimer = 1.2 * phaseCadence;
          b.actionCounter = tune.overloadShots;
          this.setBossCallout('OVERLOAD CHARGING!', 1.8);
          b.hazards.push({
            id: this.nextEntityId++,
            kind: 'overload_charge',
            x: this.opponent.pos.x,
            z: this.opponent.pos.z,
            radius: 3.4,
            maxRadius: 3.4,
            telegraphLeft: 1.15 * phaseCadence,
            telegraphMax: 1.15 * phaseCadence,
            activeTimer: 0.35,
            maxActive: 0.35,
            damage: 0,
            detonated: false,
            hitPlayer: true,
            expandSpeed: 0,
            innerRingRadius: 0,
          });
          this.audio.playBossWarning();
        }
      }
      return;
    }

    if (b.action === 'recover') {
      b.actionTimer -= dt;
      if (b.actionTimer <= 0) {
        b.action = 'idle';
        b.actionCooldown = 1.0 * tune.attackIntervalMult * phaseCadence * fireSlowMult;
      }
      return;
    }

    if (b.action === 'firing_mg') {
      b.actionTimer -= dt;
      if (b.actionTimer <= 0) {
        const ang = Math.atan2(dx, dz) + (Math.random() - 0.5) * 0.24;
        this.spawnBossProjectile(
          { x: this.opponent.pos.x + Math.sin(ang) * 1.7, y: 1.4, z: this.opponent.pos.z + Math.cos(ang) * 1.7 },
          Math.sin(ang),
          Math.cos(ang),
          22.5 * tune.projectileSpeedMult,
          b.difficulty === 'nightmare' ? 9 : 7,
          0.48,
          'circle'
        );
        this.audio.playBossAttack(false);
        b.actionCounter -= 1;
        if (b.actionCounter <= 0) {
          b.action = 'recover';
          b.actionTimer = tune.recoveryWindow * 0.72;
        } else {
          b.actionTimer = 0.16 * fireSlowMult;
        }
      }
      return;
    }

    if (b.action === 'firing_overload') {
      b.actionTimer -= dt;
      if (b.actionTimer <= 0) {
        const baseAng = Math.atan2(dx, dz);
        const spread = (Math.random() - 0.5) * 0.95;
        const ang = baseAng + spread;
        this.spawnBossProjectile(
          { x: this.opponent.pos.x + Math.sin(ang) * 1.9, y: 1.5, z: this.opponent.pos.z + Math.cos(ang) * 1.9 },
          Math.sin(ang),
          Math.cos(ang),
          20.0 * tune.projectileSpeedMult,
          b.difficulty === 'nightmare' ? 14 : b.difficulty === 'hard' ? 12 : 10,
          0.72,
          'triangle',
          { seeking: true, seekRate: 0.75 }
        );
        this.audio.playBossAttack(true);
        b.actionCounter -= 1;
        if (b.actionCounter <= 0) {
          b.action = 'recover';
          b.actionTimer = tune.recoveryWindow * 1.05;
        } else {
          b.actionTimer = 0.18 * fireSlowMult;
        }
      }
      return;
    }

    b.actionTimer -= dt;
    if (b.actionTimer > 0) return;

    if (b.action === 'windup_mg') {
      b.action = 'firing_mg';
      b.actionTimer = 0;
    } else if (b.action === 'windup_missile') {
      const baseAng = Math.atan2(dx, dz);
      for (let i = 0; i < tune.missileCount; i++) {
        const off = tune.missileCount === 1 ? 0 : ((i / (tune.missileCount - 1)) - 0.5) * 1.1;
        const ang = baseAng + off;
        this.spawnBossProjectile(
          { x: this.opponent.pos.x + Math.sin(ang) * 2.0, y: 1.85, z: this.opponent.pos.z + Math.cos(ang) * 2.0 },
          Math.sin(ang),
          Math.cos(ang),
          14.5 * tune.projectileSpeedMult,
          b.difficulty === 'nightmare' ? 16 : b.difficulty === 'hard' ? 14 : 12,
          0.7,
          'triangle',
          { seeking: true, seekRate: b.difficulty === 'nightmare' ? 2.1 : 1.55, maxAge: 4.5 }
        );
      }
      this.audio.playBossAttack(true);
      b.action = 'recover';
      b.actionTimer = tune.recoveryWindow * 0.8;
    } else if (b.action === 'windup_minions') {
      const want = tune.minionMax;
      while (b.minions.length < want) {
        const ang = (b.minions.length / Math.max(1, want)) * Math.PI * 2 + Math.random() * 0.8;
        const mx = Math.max(-ARENA_HALF_WIDTH + 3, Math.min(ARENA_HALF_WIDTH - 3, this.opponent.pos.x + Math.cos(ang) * 4.4));
        const mz = Math.max(ARENA_Z_MIN + 3.5, Math.min(ARENA_Z_MAX - 3.5, this.opponent.pos.z + Math.sin(ang) * 3.8));
        b.minions.push({
          id: this.nextEntityId++,
          pos: { x: mx, y: 0.9, z: mz },
          vel: { x: 0, z: 0 },
          hp: tune.minionHp,
          maxHp: tune.minionHp,
          fireCooldown: 1.4 + Math.random() * 1.2,
          orbitAngle: ang,
          hitFlashTimer: 0,
          bobPhase: Math.random() * Math.PI * 2,
        });
        this.spawnBurst({ x: mx, y: 1.0, z: mz }, 8, 'spark');
      }
      b.action = 'idle';
      b.actionCooldown = 1.0 * tune.attackIntervalMult * phaseCadence;
    } else if (b.action === 'windup_overload') {
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.34);
      this.audio.playBossImpact();
      b.action = 'firing_overload';
      b.actionTimer = 0;
    }
  }

  private updateBossHazards(dt: number): void {
    const b = this.activeBoss;
    if (!b) return;
    const kept: BossHazardEntity[] = [];
    for (const h of b.hazards) {
      if (h.kind === 'overload_charge') {
        h.x = this.opponent.pos.x;
        h.z = this.opponent.pos.z;
      }
      if (!h.detonated) {
        h.telegraphLeft -= dt;
        if (h.telegraphLeft <= 0) {
          h.detonated = true;
          if (h.kind === 'rupture') {
            this.spawnBurst({ x: h.x, y: 0.25, z: h.z }, 16, 'drop');
            this.spawnBurst({ x: h.x, y: 0.25, z: h.z }, 12, 'shard');
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.3);
            this.audio.playBossImpact();
            const d = Math.hypot(this.player.pos.x - h.x, this.player.pos.z - h.z);
            if (!h.hitPlayer && d <= h.radius + FIGHTER_RADIUS * 0.5 && this.player.pos.y < 1.35) {
              h.hitPlayer = true;
              this.applyDamage(this.player, h.damage, false, 'RUPTURE!', { heavy: true, knockbackMult: 1.25 });
            }
          } else if (h.kind === 'cataclysm') {
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
            this.audio.playBossImpact();
            this.spawnBurst({ x: h.x, y: 0.3, z: h.z }, 20, 'line');
          }
        }
        kept.push(h);
        continue;
      }

      if (h.kind === 'cataclysm') {
        h.radius += h.expandSpeed * dt;
        h.innerRingRadius = Math.max(0, h.radius - 1.5);
        h.activeTimer -= dt;
        const d = Math.hypot(this.player.pos.x - h.x, this.player.pos.z - h.z);
        if (!h.hitPlayer && d >= h.innerRingRadius && d <= h.radius + FIGHTER_RADIUS * 0.45 && this.player.pos.y < 1.05) {
          h.hitPlayer = true;
          this.applyDamage(this.player, h.damage, false, 'CATACLYSM!', { heavy: true, knockbackMult: 1.3 });
        }
        if (h.activeTimer > 0 && h.radius < h.maxRadius) kept.push(h);
      } else {
        h.activeTimer -= dt;
        if (h.activeTimer > 0) kept.push(h);
      }
    }
    b.hazards = kept;
  }

  private updateBossMinions(dt: number): void {
    const b = this.activeBoss;
    if (!b || b.minions.length === 0) return;
    const tune = getBossDef(b.bossId).tuning[b.difficulty];
    for (const m of b.minions) {
      m.bobPhase += dt * 4.2;
      m.orbitAngle += dt * 1.1;
      if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
      const tx = this.player.pos.x + Math.cos(m.orbitAngle) * 8.5;
      const tz = this.player.pos.z + Math.sin(m.orbitAngle) * 8.5;
      const mdx = tx - m.pos.x;
      const mdz = tz - m.pos.z;
      const md = Math.max(1e-3, Math.hypot(mdx, mdz));
      m.pos.x += (mdx / md) * 4.6 * dt;
      m.pos.z += (mdz / md) * 4.6 * dt;
      m.pos.x = Math.max(-ARENA_HALF_WIDTH + 1.5, Math.min(ARENA_HALF_WIDTH - 1.5, m.pos.x));
      m.pos.z = Math.max(ARENA_Z_MIN + 2, Math.min(ARENA_Z_MAX - 2, m.pos.z));
      m.fireCooldown -= dt;
      if (m.fireCooldown <= 0) {
        m.fireCooldown = tune.minionFireInterval;
        this.spawnBossProjectile(
          { x: m.pos.x, y: 1.1, z: m.pos.z },
          this.player.pos.x - m.pos.x,
          this.player.pos.z - m.pos.z,
          15.5 * tune.projectileSpeedMult,
          6,
          0.45,
          'circle'
        );
      }
    }
    b.minions = b.minions.filter((m) => m.hp > 0);
  }

  private updateBossDecoys(dt: number): void {
    const b = this.activeBoss;
    if (!b || b.decoys.length === 0) return;
    const tune = getBossDef(b.bossId).tuning[b.difficulty];
    for (const d of b.decoys) {
      d.life += dt;
      d.orbitAngle += dt * 0.45;
      d.fireTimer -= dt;
      if (d.fireTimer <= 0) {
        d.fireTimer = 2.4;
        this.spawnBossProjectile(
          { x: d.pos.x, y: 1.25, z: d.pos.z },
          this.player.pos.x - d.pos.x,
          this.player.pos.z - d.pos.z,
          16.0 * tune.projectileSpeedMult,
          7,
          0.55,
          'diamond'
        );
      }
    }
    b.decoys = b.decoys.filter((d) => d.life < d.maxLife);
  }

  private updateBossComponents(dt: number): void {
    const b = this.activeBoss;
    if (!b || b.components.length === 0) return;
    for (const c of b.components) {
      if (c.hitFlashTimer > 0) c.hitFlashTimer = Math.max(0, c.hitFlashTimer - dt);
      const ang = Math.atan2(this.player.pos.x - this.opponent.pos.x, this.player.pos.z - this.opponent.pos.z) + c.angleOffset;
      c.pos.x = this.opponent.pos.x + Math.sin(ang) * 2.45;
      c.pos.y = 1.55 + Math.sin(b.animPhase + c.angleOffset) * 0.14;
      c.pos.z = this.opponent.pos.z + Math.cos(ang) * 2.45;
    }
  }

  private resolveBossEntityHits(): void {
    const b = this.activeBoss;
    if (!b) return;
    for (const p of this.projectiles) {
      if (p.remainingPower <= 0.1 || p.owner !== 'player') continue;

      // 1. Check boss decoys (Ink Wraith) — break in 1 hit without hurting real boss
      let consumed = false;
      for (const d of b.decoys) {
        if (Math.hypot(p.pos.x - d.pos.x, p.pos.z - d.pos.z) <= p.hitRadius + 1.05) {
          this.spawnBurst({ x: d.pos.x, y: 1.2, z: d.pos.z }, 10, 'vortex');
          this.spawnFloatingText({ x: d.pos.x, y: 2.3, z: d.pos.z }, 'ILLUSION!', true, 0.92);
          d.life = d.maxLife + 1;
          p.remainingPower = 0;
          this.audio.playProjectileDestroy();
          consumed = true;
          break;
        }
      }
      if (consumed) continue;

      // 2. Check Iron Devourer destructible turret pods
      for (const c of b.components) {
        if (c.destroyed) continue;
        if (Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z) <= p.hitRadius + c.radius + 0.25) {
          const dmg = Math.max(2, Math.round(p.remainingPower * DAMAGE_PER_POWER * 1.15));
          c.hp = Math.max(0, c.hp - dmg);
          c.hitFlashTimer = 0.2;
          this.spawnBurst(c.pos, 8, 'spark');
          this.spawnFloatingText({ x: c.pos.x, y: c.pos.y + 0.9, z: c.pos.z }, `-${dmg} ${c.label}`, true, 0.88);
          p.remainingPower = 0;
          if (c.hp <= 0) {
            c.destroyed = true;
            b.staggerTimer = 2.6;
            b.action = 'stagger';
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
            this.spawnBurst(c.pos, 18, 'shard');
            this.spawnFloatingText({ x: c.pos.x, y: c.pos.y + 1.4, z: c.pos.z }, `${c.label} BROKEN!`, true, 1.22);
            this.setBossCallout('OVERLOAD BREAK!', 2.0);
            this.audio.playBossWeakPoint();
            this.audio.playBossImpact();
          } else {
            this.audio.playLightImpact();
          }
          consumed = true;
          break;
        }
      }
      if (consumed) continue;

      // 3. Check destructible minions (Iron Devourer drones)
      for (const m of b.minions) {
        if (m.hp <= 0) continue;
        if (Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z) <= p.hitRadius + 0.88) {
          const dmg = Math.max(3, Math.round(p.remainingPower * DAMAGE_PER_POWER * 1.1));
          m.hp = Math.max(0, m.hp - dmg);
          m.hitFlashTimer = 0.16;
          this.spawnBurst(m.pos, 7, 'spark');
          p.remainingPower = 0;
          if (m.hp <= 0) {
            this.spawnBurst(m.pos, 14, 'shard');
            this.spawnFloatingText({ x: m.pos.x, y: m.pos.y + 1.0, z: m.pos.z }, 'DRONE DOWN!', true, 0.92);
            this.addUltCharge(this.player, 10);
            this.audio.playHeavyImpact();
          } else {
            this.audio.playLightImpact();
          }
          break;
        }
      }
    }
    b.decoys = b.decoys.filter((d) => d.life < d.maxLife);
    b.minions = b.minions.filter((m) => m.hp > 0);
  }

  public getHudSnapshot(): HudSnapshot {
    const pDef = CHARACTERS[this.player.characterId];
    const ultDef = getUltimateVariationDef(this.player.characterId, this.player.ultimateVariation);
    const activeBoss = this.activeBoss;
    const bossDef = activeBoss ? getBossDef(activeBoss.bossId) : null;
    return {
      phase: this.phase,
      player: {
        characterId: this.player.characterId,
        hp: Math.ceil(this.player.hp),
        maxHp: this.player.maxHp,
        ink: this.player.ink,
        maxInk: this.player.maxInk,
        inkRegenTimer: this.player.inkRegenTimer,
        dashCooldown: this.player.dashCooldown,
        dashCooldownMax: this.player.dashCooldownMax,
        jumpCooldown: 0,
        jumpCooldownMax: 0,
        isGrounded: this.player.isGrounded,
        specialCallout: this.player.specialCalloutText,
        specialCalloutActive: this.player.specialCalloutTimer > 0,
        skills: pDef.skills.map((sk) => {
          const varDef = getSkillVariationDef(
            this.player.characterId,
            sk.slot,
            this.player.skillVariations[sk.slot]
          );
          return {
            id: varDef.id,
            slot: sk.slot,
            shortName: varDef.shortName,
            name: varDef.name,
            pattern: varDef.pattern,
            patternHint: varDef.patternHint,
            patternLabel: varDef.patternLabel,
            patternSvgPath: varDef.patternSvgPath,
            minInk: this.getFighterSkillInkCost(this.player, varDef.minInk),
            cooldown: this.player.skillCooldowns[sk.slot],
            cooldownMax: varDef.cooldown * this.getFighterCooldownMult(this.player),
            planned: Boolean(sk.planned || pDef.abilityStatus === 'planned'),
          };
        }),
        ultimateCharge: Math.floor(this.player.ultimateCharge),
        ultimateCooldown: this.player.ultimateCooldown,
        ultimateCooldownMax: ultDef.cooldown,
        ultimateName: ultDef.name,
        ultimateInkCost: this.getFighterUltInkCost(this.player),
        ultimatePlanned: Boolean(ultDef.planned || pDef.abilityStatus === 'planned'),
        activeStatuses: this.getActiveStatuses(this.player),
        attackLocked: this.player.attackLockTimer > 0,
      },
      opponent: {
        characterId: this.opponent.characterId,
        hp: Math.ceil(this.opponent.hp),
        maxHp: this.opponent.maxHp,
        ink: this.opponent.ink,
        maxInk: this.opponent.maxInk,
        inkRegenTimer: this.opponent.inkRegenTimer,
        specialCallout: this.opponent.specialCalloutText,
        specialCalloutActive: this.opponent.specialCalloutTimer > 0,
        ultimateCharge: Math.floor(this.opponent.ultimateCharge),
        activeStatuses: this.getActiveStatuses(this.opponent),
      },
      boss: activeBoss && bossDef
        ? {
            bossId: activeBoss.bossId,
            name: bossDef.name,
            role: bossDef.role,
            difficulty: activeBoss.difficulty,
            phase: activeBoss.phase,
            phaseThresholds: bossDef.tuning[activeBoss.difficulty].phaseThresholds,
            hp: Math.ceil(activeBoss.hp),
            maxHp: activeBoss.maxHp,
            armorActive: activeBoss.armorActive,
            weakPointExposed: activeBoss.weakPointExposed,
            staggered: activeBoss.staggerTimer > 0,
            vanished: activeBoss.vanished,
            activeComponents: activeBoss.components.filter((c) => !c.destroyed).length,
            totalComponents: activeBoss.components.length,
            activeMinions: activeBoss.minions.length,
            activeDecoys: activeBoss.decoys.length,
            callout: activeBoss.calloutText,
            calloutActive: activeBoss.calloutTimer > 0,
            phaseBannerActive: activeBoss.phaseBannerTimer > 0,
            warningActive: activeBoss.hazards.some((h) => !h.detonated),
          }
        : null,
      stats: { ...this.stats },
      matchTime: this.matchTime,
      lastEvent: this.lastEvent,
      muted: this.audio.muted,
      showResultOverlay: this.showResultOverlay,
      countdownLabel: this.countdownLabel,
      countdownSeq: this.countdownSeq,
    };
  }

  private emitHud(): void {
    if (this.onHudUpdate) this.onHudUpdate(this.getHudSnapshot());
  }
}
