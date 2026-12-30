export type CharacterId =
  | 'guardian'
  | 'assassin'
  | 'elementalist'
  | 'arcanist'
  | 'sharpshooter'
  | 'illusionist'
  | 'chronomancer'
  | 'summoner'
  | 'windcaller'
  | 'vanguard'
  | 'resonator'
  | 'tactician'
  | 'dreamweaver'
  | 'radiant'
  | 'astralist'
  | 'trickster'
  | 'spiritcaller'
  | 'tideweaver'
  | 'artificer'
  | 'alchemist';
export type AbilityStatus = 'implemented' | 'planned';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type GameMode = 'offline_ai' | 'online_1v1';
export type GamePhase = 'TITLE' | 'COUNTDOWN' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';
export type SpecialPatternId =
  | 'box'
  | 'diamond'
  | 'vshape'
  | 'zslash'
  | 'caret'
  | 'circle'
  | 'triangle'
  | 'spiral';
export type SkillSlotId = 'skill1' | 'skill2' | 'skill3';
export type SkillId =
  | 'aegis_wall'
  | 'reflective_wall'
  | 'fortress_shot'
  | 'bastion_spike'
  | 'ground_anchor'
  | 'iron_brace'
  | 'shadow_dash'
  | 'blink_step'
  | 'phantom_strike'
  | 'twin_phantom'
  | 'afterimage'
  | 'mirror_mirage'
  | 'flame_burst'
  | 'ember_volley'
  | 'frost_bind'
  | 'frost_field'
  | 'thunder_arc'
  | 'static_pulse'
  | 'piercing_sigil'
  | 'seeking_sigils'
  | 'split_shot'
  | 'focus_prism'
  | 'gravity_well'
  | 'repulse_field'
  // Planned hero skill/ultimate IDs
  | 'pinpoint_bolt'
  | 'ricochet_mark'
  | 'tripwire_shot'
  | 'hallucination'
  | 'swap_veil'
  | 'mirage_curtain'
  | 'haste_pulse'
  | 'stasis_seal'
  | 'temporal_echo'
  | 'ink_hound'
  | 'turret_glyph'
  | 'pack_call'
  | 'gale_push'
  | 'updraft'
  | 'cyclone_ring'
  | 'shield_bash'
  | 'war_cry'
  | 'rally_stand'
  | 'sonic_pulse'
  | 'echo_chord'
  | 'harmonic_mute'
  | 'supply_crate'
  | 'flank_order'
  | 'banner_mark'
  | 'lullaby_mist'
  | 'dream_snare'
  | 'nightmare_flicker'
  | 'prism_beam'
  | 'flash_flare'
  | 'dawn_ward'
  | 'meteor_arc'
  | 'orbiting_mote'
  | 'constellation_link'
  | 'bounce_bomb'
  | 'decoy_toss'
  | 'snap_trap'
  | 'wisp_tether'
  | 'phase_step'
  | 'ancestral_ward'
  | 'tidal_wave'
  | 'riptide_pull'
  | 'splash_trail'
  | 'spring_mine'
  | 'gear_saw'
  | 'auto_shield'
  | 'acid_vial'
  | 'smoke_flask'
  | 'adhesive_gel'
  // Alt skills for Sharpshooter (Tala)
  | 'rail_lance'
  | 'split_ricochet'
  | 'snare_mine_wire'
  // Alt skills for Illusionist (Nico)
  | 'twin_feint'
  | 'mirror_dash'
  | 'prism_veil'
  // Alt skills for Chronomancer (Sabel)
  | 'chrono_skip'
  | 'time_bubble'
  | 'rewind_bolt'
  // Alt skills for Summoner (Ramon)
  | 'alpha_hound'
  | 'mortar_glyph'
  | 'sentinel_swarm'
  // Alt skills for Windcaller (Amihan)
  | 'shear_gust'
  | 'razor_gale'
  | 'eye_vortex'
  // Alt skills for Vanguard (Bayani)
  | 'iron_parry'
  | 'ram_vanguard'
  | 'thorn_guard'
  // Alt skills for Resonator (Lira)
  | 'bass_wave'
  | 'twin_chord'
  | 'dissonant_ring'
  // Alt skills for Tactician (Datu)
  | 'war_zone'
  | 'cross_wire'
  | 'taunt_totem'
  // Alt skills for Dreamweaver (Hiraya)
  | 'sleep_wave'
  | 'lucid_orb'
  | 'phantom_flutter'
  // Alt skills for Radiant (Sinag)
  | 'solar_lance'
  | 'nova_flash'
  | 'sun_pane'
  // Alt skills for Astralist (Bituin)
  | 'twin_meteor'
  | 'orbit_guard'
  | 'star_weave'
  // Alt skills for Trickster (Kislap)
  | 'cluster_bomb'
  | 'blink_toss'
  | 'twin_snap'
  // Alt skills for Spiritcaller (Diwa)
  | 'twin_wisps'
  | 'aegis_spirit'
  | 'spirit_surge'
  // Alt skills for Tideweaver (Agos)
  | 'twin_current'
  | 'whirlpool_pull'
  | 'tidal_barrier'
  // Alt skills for Artificer (Lakan)
  | 'cluster_mine'
  | 'rapid_repeater'
  | 'overclock_node'
  // Alt skills for Alchemist (Talaia)
  | 'acid_stream'
  | 'foam_burst'
  | 'cluster_vial';
export type UltimateId =
  | 'iron_citadel'
  | 'aegis_dome'
  | 'shadow_assault'
  | 'eclipse_flurry'
  | 'elemental_storm'
  | 'tempest_ring'
  | 'arcane_cataclysm'
  | 'void_singularity'
  | 'starfall_shot'
  | 'grand_masquerade'
  | 'rewind_clock'
  | 'monolith_titan'
  | 'monsoon_tempest'
  | 'breaker_charge'
  | 'crescendo'
  | 'siege_barrage'
  | 'endless_slumber'
  | 'noon_zenith'
  | 'celestial_alignment'
  | 'wildcard'
  | 'spirit_chorus'
  | 'maelstrom_surge'
  | 'clockwork_barrage'
  | 'magnum_opus'
  // Alt ultimates for the 16 heroes
  | 'meteor_volley'
  | 'phantom_parade'
  | 'time_dilation'
  | 'ink_legion'
  | 'cyclone_barrage'
  | 'citadel_breaker'
  | 'symphony_burst'
  | 'grand_ambush'
  | 'lucid_eclipse'
  | 'solar_corona'
  | 'supernova_grid'
  | 'jackpot_chaos'
  | 'ancestral_choir'
  | 'abyssal_surge'
  | 'siege_factory'
  | 'philosopher_blast';
export type FighterTeam = 'player' | 'opponent';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SkillDef {
  id: SkillId;
  slot: SkillSlotId;
  name: string;
  shortName: string;
  pattern: SpecialPatternId;
  patternLabel: string;
  patternHint: string;
  patternSvgPath: string;
  minInk: number;
  cooldown: number;
  desc: string;
  tradeoff: string;
  planned?: boolean;
}

export interface UltimateDef {
  id: UltimateId;
  name: string;
  inkCost: number;
  cooldown: number;
  desc: string;
  tradeoff: string;
  planned?: boolean;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  subtitle: string;
  role: string;
  abilityStatus: AbilityStatus;
  passiveName: string;
  passiveDesc: string;
  skills: [SkillDef, SkillDef, SkillDef];
  ultimate: UltimateDef;
  // Back-compat convenience aliases mapped to Skill 1 for older references
  specialName: string;
  specialDesc: string;
  specialPattern: SpecialPatternId;
  patternLabel: string;
  patternSvgPath: string;
  patternHint: string;
  moveSpeed: number;
  dashCooldown: number;
  jumpCooldown: number;
  dashSpeed: number;
  dashDuration: number;
  jumpVelocity: number;
  inkRegenDelay: number;
  inkCostMultiplier: number;
  skillInkMultiplier: number;
  ordinaryDamageTakenMultiplier: number;
  specialEffectBonus: number;
  damageTakenMultiplier: number;
  projectileSpeedMultiplier: number;
  clashPowerMultiplier: number;
  clashRadiusMultiplier: number;
  highPowerBonusMultiplier: number;
}

export interface NormalizedStroke {
  points: Vec2[]; // Centered around (0,0), in world units
  halfWidth: number;
  halfHeight: number;
  hitRadius: number;
  canonicalLength: number;
}

export interface InAirDrawingPreview {
  owner: FighterTeam;
  rawPoints: Vec2[];
  canvasWidth: number;
  canvasHeight: number;
  worldPoints: Vec2[]; // Plane-local coords preserving exact canvas shape, proportions & direction
  progress: number;    // 0..1 visible progress (1 for live player, gradual for AI casting)
  isSkillMatch: boolean;
  age: number;
  fadeTimer?: number;  // >0 when fading away after cancellation
  maxFade?: number;
}

export interface FighterState {
  team: FighterTeam;
  characterId: CharacterId;
  pos: Vec3;
  vel: Vec3;
  facingX: number;
  hp: number;
  maxHp: number;
  ink: number;
  maxInk: number;
  inkRegenTimer: number;
  dashCooldown: number;
  dashCooldownMax: number;
  dashTimer: number;
  dashDir: Vec2;
  jumpCooldown: number;
  jumpCooldownMax: number;
  isGrounded: boolean;
  hitFlashTimer: number;
  castAnimTimer: number;
  movePhase: number;
  afterimages: Array<{ pos: Vec3; alpha: number; movePhase: number }>;
  specialCalloutTimer: number;
  specialCalloutText: string;
  secondaryPhase: number;
  scaleX: number;
  scaleY: number;
  // Expanded skill system state
  skillCooldowns: Record<SkillSlotId, number>;
  ultimateCharge: number; // 0 to 100
  ultimateCooldown: number;
  anchorTimer: number;
  anchorReduction: number;
  anchorSlowMult: number;
  anchorAllowDash: boolean;
  slowTimer: number;
  attackLockTimer: number;
  citadelTimer: number;
  citadelMobile: boolean;
  shadowDashActive: boolean;
  // Mastery customization loadout
  passiveVariation: string;
  skillVariations: Record<SkillSlotId, SkillId>;
  ultimateVariation: UltimateId;
  cosmetic: string;
  // Physical in-air drawing hand animation state
  drawHandRaise: number;     // 0 (stance) .. 1 (hand raised & actively sketching)
  drawHandTip: Vec2;         // Smoothed local drawing-plane coords (lx, ly)
  drawReleaseTimer: number;  // Brief forward push animation upon launching spell
  drawCancelTimer: number;   // Smooth hand-lowering animation upon cancelling spell
  // Combat feedback & reaction state
  hitReactTimer: number;
  hitReactMax: number;
  hitReactDir: Vec2;         // World XZ direction of incoming hit recoil
  hitReactHeavy: boolean;
  knockbackVel: Vec2;        // Smooth world XZ knockback velocity
  knockbackRecoveryTimer: number;
  knockbackImmunityTimer: number;
  braceTimer: number;        // Defensive block/intercept brace animation
  dodgeTrailTimer: number;   // Subtle monochrome motion trail after dodging
  defeatProgress: number;    // 0 (standing) .. 1 (collapsed flat)
  // Sharpshooter / Illusionist / Chronomancer / Summoner combat states
  markedTimer: number;       // Ricochet Mark target debuff (bonus next-hit dmg)
  hasteTimer: number;        // Chronomancer Haste Pulse speed & dash recovery buff
  swapVulnerableTimer: number; // Brief vulnerability window after Swap Veil
  masqueradeCharges: number; // Grand Masquerade echo-copy charges remaining
  masqueradeTimer: number;   // Grand Masquerade window timer
  rewindInvulnTimer: number; // Brief invulnerability frame during Rewind Clock snap
  lastStrokeWeight: number;  // Summoner Living Ink stroke weight multiplier (0.9..1.25)
  lastFreehandCast: {
    rawPoints: Vec2[];
    canvasWidth: number;
    canvasHeight: number;
    inkCost: number;
    originPos: Vec3;
    targetPos: Vec3;
  } | null;
  timeHistory: TimeHistorySample[];
  // Windcaller / Vanguard / Resonator / Tactician combat states
  tailwindCharge: number;        // Amihan continuous movement speed ramp (0..1)
  resolveTimer: number;          // Bayani post-hit boost to next defensive action
  counterforceTimer: number;     // Bayani absorb-and-return projectile guard
  chargeLineTimer: number;       // Bayani forward lunge behind impact wave
  chargeLineDir: Vec2;
  chargeLineHitDone: boolean;
  retaliationTimer: number;      // Bayani damage-storing stance duration
  retaliationStored: number;     // Stored incoming projectile damage for next attack
  lastStandTimer: number;        // Bayani strong damage resistance timer
  harmonicStacks: number;        // Lira repeated-hit bonus stacks (0..3)
  // Spiritcaller / Tideweaver / Artificer / Alchemist combat states
  spiritGuardCooldown: number;   // Diwa periodic shield-spirit recharge (ready when <= 0)
  spiritLinkTimer: number;       // Diwa link window repeating next projectile at 55% power
  flowStateCharge: number;       // Agos continuous movement wave empowerment (0..1)
  lastAlchemySkill: string;      // Talaia previous alchemy skill for Reactive Ink alternation
  reactiveReady: boolean;        // Talaia boosted next reaction indicator
  // Hiraya / Sinag / Bituin / Kislap bespoke combat states
  reverieTimer: number;          // Hiraya Reverie buff after avoiding an attack
  dreamVeilTimer: number;        // Hiraya Dream Veil visual distortion + homing disruption
  dreamscapeTimer: number;       // Target afflicted by Hiraya Dreamscape projectile distortion
  radiantFocusStacks: number;    // Sinag Bright Focus consecutive accurate hit stacks (0..4)
  radiantFocusDecayTimer: number;// Decay timer before Bright Focus resets
  orbitStarCooldown: number;     // Bituin passive Orbit star respawn timer
  chaosCircuitTimer: number;     // Kislap Chaos Circuit rapid teleport timer
  chaosCircuitStepTimer: number; // Next blink hop timer during Chaos Circuit
  chaosCircuitHopsLeft: number;  // Remaining blinks during Chaos Circuit
}

export interface TimeHistorySample {
  t: number;
  pos: Vec3;
  ink: number;
}

export interface Projectile {
  id: number;
  owner: FighterTeam;
  characterId: CharacterId;
  pos: Vec3;
  prevPos: Vec3;
  originPos: Vec3;
  vel: Vec3;
  stroke: NormalizedStroke;
  originalPower: number;
  remainingPower: number;
  inkCost: number;
  hitRadius: number;
  speed: number;
  damageMultiplier: number;
  clashPowerMultiplier: number;
  specialType: SpecialPatternId | null;
  skillId: SkillId | UltimateId | null;
  isOrdinary: boolean;
  age: number;
  maxAge: number;
  isEcho: boolean;
  pierceFreeClashUsed: boolean;
  piercesLeft: number;
  isExplosive: boolean;
  explosiveRadius: number;
  isFrost: boolean;
  frostDuration: number;
  isThunder: boolean;
  chainRange: number;
  isCataclysm: boolean;
  isSeeking: boolean;
  seekTurnRate: number;
  splitPending: boolean;
  splitTimer: number;
  splitSpread: number;
  rotationAngle: number;
  trail: Vec3[];
  // Extended hero mechanics (optional defaults keep existing projectiles unchanged)
  bouncesLeft?: number;
  hasBounced?: boolean;
  isHallucination?: boolean;
  isPinpoint?: boolean;
  appliesMark?: boolean;
  isMirageCopy?: boolean;
  hasted?: boolean;
  frozenTimer?: number;
  isTurretDart?: boolean;
  isTemporalEcho?: boolean;
  fromUnobstructed?: boolean;
  maxHallucinationDist?: number;
  isWindCutter?: boolean;
  curveDir?: number;
  curveRate?: number;
  isCounterShot?: boolean;
  isEchoChord?: boolean;
  windDisrupted?: boolean;
  isWaterArc?: boolean;
  isBubbling?: boolean;
  isDroplet?: boolean;
  isSpiritBolt?: boolean;
  isMechBolt?: boolean;
  wanderingTurnLeft?: number;
  wanderingTurnTimer?: number;
  zigzagTurnsLeft?: number;
  zigzagTimer?: number;
  zigzagDir?: number;
  isLightLance?: boolean;
  isPrismBeam?: boolean;
  isStarShot?: boolean;
  isFlashBurst?: boolean;
  bubbleTimer?: number;
  bubbleCount?: number;
}

export interface TripwireEntity {
  id: number;
  owner: FighterTeam;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  life: number;
  maxLife: number;
  triggered: boolean;
  isTripline?: boolean;
}

export interface MirageCurtainEntity {
  id: number;
  owner: FighterTeam;
  x: number;
  z: number;
  nx: number;
  nz: number;
  halfWidth: number;
  height: number;
  life: number;
  maxLife: number;
}

export interface StasisSealEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  life: number;
  maxLife: number;
  caughtProjectileId: number | null;
  holdTimer: number;
  spinAngle: number;
}

export interface ConstructEntity {
  id: number;
  owner: FighterTeam;
  kind: 'hound' | 'turret' | 'wisp' | 'titan';
  pos: Vec3;
  vel: Vec3;
  hp: number;
  maxHp: number;
  radius: number;
  height: number;
  speed: number;
  damage: number;
  life: number;
  maxLife: number;
  attackTimer: number;
  hitFlashTimer: number;
  animPhase: number;
  orbitAngle: number;
  strokeScale: number;
}

export interface StarfallBeamEntity {
  id: number;
  owner: FighterTeam;
  origin: Vec3;
  dirX: number;
  dirZ: number;
  maxLength: number;
  actualLength: number;
  telegraphTimer: number;
  telegraphMax: number;
  activeTimer: number;
  activeMax: number;
  fired: boolean;
}

export interface EchoReplayEntity {
  id: number;
  owner: FighterTeam;
  originPos: Vec3;
  targetPos: Vec3;
  rawPoints: Vec2[];
  canvasWidth: number;
  canvasHeight: number;
  inkCost: number;
  delay: number;
  maxDelay: number;
}

export interface RewindTelegraphEntity {
  id: number;
  owner: FighterTeam;
  targetPos: Vec3;
  targetInk: number;
  timer: number;
  maxTimer: number;
}

export interface WindZoneEntity {
  id: number;
  owner: FighterTeam;
  kind: 'cyclone' | 'tempest';
  pos: Vec3;
  vel: Vec3;
  radius: number;
  life: number;
  maxLife: number;
  spinAngle: number;
  tickTimer: number;
}

export interface SoundWaveEntity {
  id: number;
  owner: FighterTeam;
  kind: 'pulse' | 'ring' | 'crescendo';
  pos: Vec3;
  vel: Vec3;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  damage: number;
  pushStrength: number;
  disruptPower: number;
  hitTarget: boolean;
  disruptedIds: number[];
}

export interface ScheduledWave {
  owner: FighterTeam;
  delay: number;
  kind: 'crescendo';
  centerPos: Vec3;
  maxRadius: number;
  damage: number;
  pushStrength: number;
  disruptPower: number;
}

export interface ControlZoneEntity {
  id: number;
  owner: FighterTeam;
  kind: 'command' | 'checkmate';
  pos: Vec3;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  groupId?: number;
}

export interface DecoyMarkerEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  hp: number;
  maxHp: number;
  radius: number;
  life: number;
  maxLife: number;
  hitFlashTimer: number;
  pulsePhase: number;
}

export interface SpiritEntity {
  id: number;
  owner: FighterTeam;
  kind: 'wisp' | 'guardian';
  pos: Vec3;
  hp: number;
  maxHp: number;
  radius: number;
  life: number;
  maxLife: number;
  attackTimer: number;
  orbitAngle: number;
  hitFlashTimer: number;
}

export interface WaveEntity {
  id: number;
  owner: FighterTeam;
  kind: 'undertow' | 'surge_wall' | 'tidal_collapse';
  pos: Vec3;
  dirX: number;
  dirZ: number;
  speed: number;
  halfWidth: number;
  radius: number;
  life: number;
  maxLife: number;
  hp: number;
  maxHp: number;
  damage: number;
  empowered: boolean;
  hitTarget: boolean;
  phase: number;
}

export interface MechanismEntity {
  id: number;
  owner: FighterTeam;
  kind: 'mine' | 'repeater' | 'barrier_node' | 'war_machine';
  pos: Vec3;
  dirX: number;
  dirZ: number;
  hp: number;
  maxHp: number;
  radius: number;
  life: number;
  maxLife: number;
  armTimer: number;
  attackTimer: number;
  hitFlashTimer: number;
  triggered: boolean;
  animPhase: number;
  linkedBarrierId?: number;
}

export interface AlchemyZoneEntity {
  id: number;
  owner: FighterTeam;
  kind: 'corrosive' | 'volatile' | 'grand_reaction';
  pos: Vec3;
  radius: number;
  life: number;
  maxLife: number;
  telegraphTimer: number;
  detonated: boolean;
  tickTimer: number;
  damage: number;
  reactiveBoost: boolean;
  phase: number;
}

export interface ArenaBarrier {
  id: number;
  owner: FighterTeam;
  kind: 'aegis_wall' | 'reflective_wall' | 'iron_citadel' | 'aegis_dome';
  x: number;
  z: number;
  nx: number;
  nz: number;
  halfWidth: number;
  height: number;
  radius: number;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  hitFlashTimer: number;
  reflectMaxPower?: number;
}

export interface DecoyEntity {
  id: number;
  owner: FighterTeam;
  characterId: CharacterId;
  pos: Vec3;
  life: number;
  maxLife: number;
  movePhase: number;
  secondaryPhase: number;
}

export interface GravityWellEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  pullStrength: number; // negative = repulse outward!
  life: number;
  maxLife: number;
  spinAngle: number;
  chipPower?: boolean; // Void Singularity drains enemy projectile power
  isRepulse?: boolean;
  isGravityStar?: boolean; // Bituin Gravity Star pulls nearby projectiles inward
}

export interface FrostFieldEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

export interface ElementalStormEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  life: number;
  maxLife: number;
  telegraphDuration: number;
  pulseTimer: number;
  pulseInterval: number;
  effectBonus: number;
  spinAngle: number;
}

export interface LightningArcFX {
  points: Vec3[];
  life: number;
  maxLife: number;
}

export interface ScheduledStrike {
  owner: FighterTeam;
  delay: number;
  offsetRight: number;
  offsetY: number;
  offsetFwd: number;
  power: number;
}

export interface InkParticle {
  pos: Vec3;
  vel: Vec3;
  life: number;
  maxLife: number;
  size: number;
  kind:
    | 'drop'
    | 'spark'
    | 'ring'
    | 'line'
    | 'starburst'
    | 'splinter'
    | 'shard'
    | 'vortex'
    | 'pencil_shard'
    | 'reflect_arc'
    | 'cancel_x'
    | 'clash_win';
  angle: number;
  length: number;
}

export interface FloatingText {
  pos: Vec3;
  text: string;
  life: number;
  maxLife: number;
  scale: number;
  isBold: boolean;
}

export interface InkSplat {
  pos: Vec3;
  radius: number;
  seed: number;
  life: number;
  maxLife: number;
  kind: 'ground' | 'impact';
}

export interface MatchStats {
  duration: number;
  playerSpellsCast: number;
  opponentSpellsCast: number;
  playerSpecialsUsed: number;
  clashesWon: number;
  clashesLost: number;
  clashesTied: number;
  damageDealt: number;
  damageTaken: number;
}

export interface PlayerInputState {
  moveX: number;
  moveZ: number;
  dashJustPressed: boolean;
  jumpJustPressed: boolean;
}

export interface DrawLaunchPayload {
  rawPoints: Vec2[];
  canvasWidth: number;
  canvasHeight: number;
  inkCost: number;
}

export interface HudSkillSnapshot {
  id: SkillId;
  slot: SkillSlotId;
  shortName: string;
  name: string;
  pattern: SpecialPatternId;
  patternLabel: string;
  patternHint: string;
  patternSvgPath: string;
  minInk: number;
  cooldown: number;
  cooldownMax: number;
  planned?: boolean;
}

export interface BossHudSnapshot {
  bossId: 'hollow_titan' | 'ink_wraith' | 'iron_devourer';
  name: string;
  role: string;
  difficulty: 'normal' | 'hard' | 'nightmare';
  phase: 1 | 2 | 3;
  phaseThresholds: [number, number];
  hp: number;
  maxHp: number;
  armorActive: boolean;
  weakPointExposed: boolean;
  staggered: boolean;
  vanished: boolean;
  activeComponents: number;
  totalComponents: number;
  activeMinions: number;
  activeDecoys: number;
  callout: string;
  calloutActive: boolean;
  phaseBannerActive: boolean;
  warningActive: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  player: {
    characterId: CharacterId;
    hp: number;
    maxHp: number;
    ink: number;
    maxInk: number;
    inkRegenTimer: number;
    dashCooldown: number;
    dashCooldownMax: number;
    jumpCooldown: number;
    jumpCooldownMax: number;
    isGrounded: boolean;
    specialCallout: string;
    specialCalloutActive: boolean;
    skills: HudSkillSnapshot[];
    ultimateCharge: number;
    ultimateCooldown: number;
    ultimateCooldownMax: number;
    ultimateName: string;
    ultimateInkCost: number;
    ultimatePlanned?: boolean;
    activeStatuses: string[];
    attackLocked: boolean;
  };
  opponent: {
    characterId: CharacterId;
    hp: number;
    maxHp: number;
    ink: number;
    maxInk: number;
    inkRegenTimer: number;
    specialCallout: string;
    specialCalloutActive: boolean;
    ultimateCharge: number;
    activeStatuses: string[];
  };
  boss?: BossHudSnapshot | null;
  stats: MatchStats;
  matchTime: number;
  lastEvent: string;
  muted: boolean;
  showResultOverlay: boolean;
  countdownLabel: '' | '3' | '2' | '1' | 'FIGHT!';
  countdownSeq: number;
}

/**
 * Clean contract for future real multiplayer networking.
 * No fake simulation is attached in offline mode.
 */
export interface MultiplayerTransport {
  readonly connected: boolean;
  connect(roomCode: string): Promise<void>;
  disconnect(): void;
  sendMove(moveX: number, moveZ: number): void;
  sendAction(action: 'dash' | 'jump' | 'ultimate'): void;
  sendCast(payload: DrawLaunchPayload): void;
  sendDrawingPreview?(rawPoints: Vec2[], canvasWidth: number, canvasHeight: number): void;
  sendCancelDrawing?(): void;
  onRemoteState(cb: (state: unknown) => void): void;
}

export interface FalseGroundEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  life: number;
  maxLife: number;
  empowered?: boolean;
  triggeredBurst?: boolean;
}

export interface FalseIndicatorEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  dirX: number;
  dirZ: number;
  radius: number;
  life: number;
  maxLife: number;
  kind: 'circle' | 'line';
}

export interface FlashBurstEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  life: number;
  maxLife: number;
}

export interface SolarBreakEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  telegraphTimer: number;
  telegraphMax: number;
  activeTimer: number;
  activeMax: number;
  detonated: boolean;
}

export interface OrbitStarEntity {
  id: number;
  owner: FighterTeam;
  kind: 'passive' | 'active' | 'formation';
  angle: number;
  orbitRadius: number;
  orbitHeight: number;
  launchTimer: number; // < 0 means defensive passive (does not auto-launch)
  life: number;
  maxLife: number;
  hp: number;
  hitFlashTimer: number;
  groupId?: number;
}

export interface StarfallMarkEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  radius: number;
  delayTimer: number;
  delayMax: number;
  dropped: boolean;
  life: number;
  maxLife: number;
}

export interface BlinkTrailEntity {
  id: number;
  owner: FighterTeam;
  characterId: CharacterId;
  pos: Vec3;
  movePhase: number;
  life: number;
  maxLife: number;
}

export interface SwapMarkEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  life: number;
  maxLife: number;
  spinAngle: number;
}

export interface ChaosMarkerEntity {
  id: number;
  owner: FighterTeam;
  pos: Vec3;
  vel: Vec2;
  orbitAngle: number;
  life: number;
  maxLife: number;
}
