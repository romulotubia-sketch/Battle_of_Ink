import { CharacterId } from './types';

export type SoundCategory = 'ui' | 'drawing' | 'movement' | 'combat' | 'abilities';

export type SoundId =
  // UI
  | 'button_click'
  | 'button_select'
  | 'character_select'
  | 'skill_select'
  | 'countdown_tick'
  | 'countdown_go'
  | 'victory'
  | 'defeat'
  // Drawing
  | 'draw_start'
  | 'draw_continuous'
  | 'draw_complete'
  | 'projectile_launch'
  | 'draw_cancel'
  | 'low_ink_warning'
  | 'ink_regen'
  // Movement
  | 'jump'
  | 'landing'
  | 'dash'
  | 'dodge_success'
  | 'knockback'
  // Combat
  | 'projectile_flight'
  | 'light_impact'
  | 'heavy_impact'
  | 'projectile_clash'
  | 'projectile_destroy'
  | 'character_hit'
  | 'defensive_block'
  // Character Abilities
  | 'guardian_wall'
  | 'guardian_anchor'
  | 'guardian_fortress'
  | 'assassin_dash'
  | 'assassin_strike'
  | 'assassin_decoy'
  | 'elementalist_flame'
  | 'elementalist_frost'
  | 'elementalist_thunder'
  | 'arcanist_pierce'
  | 'arcanist_split'
  | 'arcanist_gravity'
  | 'ultimate_guardian'
  | 'ultimate_assassin'
  | 'ultimate_elementalist'
  | 'ultimate_arcanist'
  // Boss Battle
  | 'boss_warning'
  | 'boss_attack'
  | 'boss_impact'
  | 'boss_phase'
  | 'boss_weakpoint'
  | 'boss_minion';

export interface SoundSpec {
  id: SoundId;
  category: SoundCategory;
  priority: 1 | 2 | 3 | 4; // 4 = critical (never dropped by voice limit)
  minIntervalMs: number;
  baseVolume: number;
  pitchJitter: number; // +/- fractional pitch randomization
  description: string;
}

export interface AudioSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  muted: boolean;
}

export const AUDIO_SETTINGS_KEY = 'inkbound_audio_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 0.85,
  sfxVolume: 0.9,
  musicVolume: 0.55,
  muted: false,
};

/** Relative mix balance per category before master & sfx sliders */
export const CATEGORY_VOLUME: Record<SoundCategory, number> = {
  ui: 0.65,
  drawing: 0.58,
  movement: 0.78,
  combat: 0.95,
  abilities: 0.9,
};

/**
 * Local offline audio asset manifest.
 * Currently empty because the project has no pre-recorded .mp3/.ogg/.wav files;
 * procedural Web Audio synthesis handles every sound ID offline without fetches.
 * Add local relative paths here (e.g., './audio/ui/button_click.ogg') when assets are provided.
 */
export const LOCAL_AUDIO_ASSETS: Partial<Record<SoundId, string>> = {};
export const LOCAL_MUSIC_TRACK: string | null = null;

/** Complete categorized inventory of all sound events */
export const SOUND_REGISTRY: Record<SoundId, SoundSpec> = {
  // UI
  button_click: { id: 'button_click', category: 'ui', priority: 3, minIntervalMs: 45, baseVolume: 0.48, pitchJitter: 0.04, description: 'Button tap/click' },
  button_select: { id: 'button_select', category: 'ui', priority: 3, minIntervalMs: 45, baseVolume: 0.5, pitchJitter: 0.03, description: 'Mode/tab/difficulty selection' },
  character_select: { id: 'character_select', category: 'ui', priority: 3, minIntervalMs: 55, baseVolume: 0.62, pitchJitter: 0.04, description: 'Fighter selection chime' },
  skill_select: { id: 'skill_select', category: 'ui', priority: 3, minIntervalMs: 55, baseVolume: 0.62, pitchJitter: 0.03, description: 'Loadout/skill/cosmetic equip' },
  countdown_tick: { id: 'countdown_tick', category: 'ui', priority: 4, minIntervalMs: 120, baseVolume: 0.7, pitchJitter: 0, description: 'Match countdown tick' },
  countdown_go: { id: 'countdown_go', category: 'ui', priority: 4, minIntervalMs: 250, baseVolume: 0.78, pitchJitter: 0, description: 'Match start signal' },
  victory: { id: 'victory', category: 'ui', priority: 4, minIntervalMs: 400, baseVolume: 0.9, pitchJitter: 0, description: 'Match victory fanfare' },
  defeat: { id: 'defeat', category: 'ui', priority: 4, minIntervalMs: 400, baseVolume: 0.85, pitchJitter: 0, description: 'Match defeat cadence' },
  // Drawing
  draw_start: { id: 'draw_start', category: 'drawing', priority: 2, minIntervalMs: 65, baseVolume: 0.42, pitchJitter: 0.05, description: 'Pen/finger touches canvas' },
  draw_continuous: { id: 'draw_continuous', category: 'drawing', priority: 1, minIntervalMs: 58, baseVolume: 0.36, pitchJitter: 0.08, description: 'Continuous ink scratch' },
  draw_complete: { id: 'draw_complete', category: 'drawing', priority: 2, minIntervalMs: 60, baseVolume: 0.56, pitchJitter: 0.03, description: 'Stroke finished / pattern locked' },
  projectile_launch: { id: 'projectile_launch', category: 'drawing', priority: 3, minIntervalMs: 60, baseVolume: 0.78, pitchJitter: 0.05, description: 'Spell projectile cast' },
  draw_cancel: { id: 'draw_cancel', category: 'drawing', priority: 2, minIntervalMs: 70, baseVolume: 0.5, pitchJitter: 0.04, description: 'Stroke canceled' },
  low_ink_warning: { id: 'low_ink_warning', category: 'drawing', priority: 3, minIntervalMs: 550, baseVolume: 0.55, pitchJitter: 0.02, description: 'Insufficient ink warning' },
  ink_regen: { id: 'ink_regen', category: 'drawing', priority: 1, minIntervalMs: 1200, baseVolume: 0.28, pitchJitter: 0.04, description: 'Ink regeneration resumes' },
  // Movement
  jump: { id: 'jump', category: 'movement', priority: 2, minIntervalMs: 70, baseVolume: 0.65, pitchJitter: 0.05, description: 'Fighter jump' },
  landing: { id: 'landing', category: 'movement', priority: 2, minIntervalMs: 85, baseVolume: 0.55, pitchJitter: 0.06, description: 'Fighter lands on ground or short obstacle' },
  dash: { id: 'dash', category: 'movement', priority: 2, minIntervalMs: 80, baseVolume: 0.72, pitchJitter: 0.06, description: 'Quick dash whoosh' },
  dodge_success: { id: 'dodge_success', category: 'movement', priority: 3, minIntervalMs: 220, baseVolume: 0.62, pitchJitter: 0.04, description: 'Successful projectile evade' },
  knockback: { id: 'knockback', category: 'movement', priority: 2, minIntervalMs: 130, baseVolume: 0.65, pitchJitter: 0.05, description: 'Heavy knockback shove' },
  // Combat
  projectile_flight: { id: 'projectile_flight', category: 'combat', priority: 1, minIntervalMs: 240, baseVolume: 0.24, pitchJitter: 0.07, description: 'Mid-flight projectile pass whoosh' },
  light_impact: { id: 'light_impact', category: 'combat', priority: 2, minIntervalMs: 65, baseVolume: 0.58, pitchJitter: 0.07, description: 'Light hit or obstacle impact' },
  heavy_impact: { id: 'heavy_impact', category: 'combat', priority: 3, minIntervalMs: 80, baseVolume: 0.88, pitchJitter: 0.04, description: 'Heavy hit or crate destruction' },
  projectile_clash: { id: 'projectile_clash', category: 'combat', priority: 3, minIntervalMs: 65, baseVolume: 0.86, pitchJitter: 0.06, description: 'Two spells colliding' },
  projectile_destroy: { id: 'projectile_destroy', category: 'combat', priority: 2, minIntervalMs: 75, baseVolume: 0.52, pitchJitter: 0.07, description: 'Projectile shattered/absorbed' },
  character_hit: { id: 'character_hit', category: 'combat', priority: 3, minIntervalMs: 60, baseVolume: 0.82, pitchJitter: 0.05, description: 'Direct fighter hit' },
  defensive_block: { id: 'defensive_block', category: 'combat', priority: 3, minIntervalMs: 70, baseVolume: 0.78, pitchJitter: 0.04, description: 'Barrier/wall block or reflection' },
  // Abilities
  guardian_wall: { id: 'guardian_wall', category: 'abilities', priority: 3, minIntervalMs: 90, baseVolume: 0.85, pitchJitter: 0.03, description: 'Aegis / Reflective Wall' },
  guardian_anchor: { id: 'guardian_anchor', category: 'abilities', priority: 3, minIntervalMs: 90, baseVolume: 0.82, pitchJitter: 0.03, description: 'Ground Anchor / Iron Brace' },
  guardian_fortress: { id: 'guardian_fortress', category: 'abilities', priority: 3, minIntervalMs: 90, baseVolume: 0.88, pitchJitter: 0.04, description: 'Fortress Shot / Bastion Spike' },
  assassin_dash: { id: 'assassin_dash', category: 'abilities', priority: 3, minIntervalMs: 90, baseVolume: 0.8, pitchJitter: 0.06, description: 'Shadow Dash / Blink Step' },
  assassin_strike: { id: 'assassin_strike', category: 'abilities', priority: 3, minIntervalMs: 75, baseVolume: 0.76, pitchJitter: 0.07, description: 'Phantom Strike / Twin Phantom' },
  assassin_decoy: { id: 'assassin_decoy', category: 'abilities', priority: 3, minIntervalMs: 100, baseVolume: 0.72, pitchJitter: 0.05, description: 'Afterimage / Mirror Mirage' },
  elementalist_flame: { id: 'elementalist_flame', category: 'abilities', priority: 3, minIntervalMs: 90, baseVolume: 0.84, pitchJitter: 0.05, description: 'Flame Burst / Ember Volley' },
  elementalist_frost: { id: 'elementalist_frost', category: 'abilities', priority: 3, minIntervalMs: 90, baseVolume: 0.78, pitchJitter: 0.05, description: 'Frost Bind / Frost Field' },
  elementalist_thunder: { id: 'elementalist_thunder', category: 'abilities', priority: 3, minIntervalMs: 85, baseVolume: 0.82, pitchJitter: 0.06, description: 'Thunder Arc / Static Pulse' },
  arcanist_pierce: { id: 'arcanist_pierce', category: 'abilities', priority: 3, minIntervalMs: 85, baseVolume: 0.78, pitchJitter: 0.04, description: 'Piercing / Seeking Sigils' },
  arcanist_split: { id: 'arcanist_split', category: 'abilities', priority: 3, minIntervalMs: 85, baseVolume: 0.78, pitchJitter: 0.05, description: 'Split Shot / Focus Prism' },
  arcanist_gravity: { id: 'arcanist_gravity', category: 'abilities', priority: 3, minIntervalMs: 100, baseVolume: 0.84, pitchJitter: 0.03, description: 'Gravity Well / Repulse Field' },
  ultimate_guardian: { id: 'ultimate_guardian', category: 'abilities', priority: 4, minIntervalMs: 250, baseVolume: 0.96, pitchJitter: 0, description: 'Iron Citadel / Aegis Dome ultimate' },
  ultimate_assassin: { id: 'ultimate_assassin', category: 'abilities', priority: 4, minIntervalMs: 250, baseVolume: 0.94, pitchJitter: 0, description: 'Shadow Assault / Eclipse Flurry ultimate' },
  ultimate_elementalist: { id: 'ultimate_elementalist', category: 'abilities', priority: 4, minIntervalMs: 250, baseVolume: 0.96, pitchJitter: 0, description: 'Elemental Storm / Tempest Ring ultimate' },
  ultimate_arcanist: { id: 'ultimate_arcanist', category: 'abilities', priority: 4, minIntervalMs: 250, baseVolume: 0.96, pitchJitter: 0, description: 'Void Singularity / Arcane Cataclysm ultimate' },
  // Boss Battle
  boss_warning: { id: 'boss_warning', category: 'combat', priority: 4, minIntervalMs: 350, baseVolume: 0.85, pitchJitter: 0.02, description: 'Boss attack telegraph warning' },
  boss_attack: { id: 'boss_attack', category: 'combat', priority: 3, minIntervalMs: 90, baseVolume: 0.8, pitchJitter: 0.06, description: 'Boss signature attack launch' },
  boss_impact: { id: 'boss_impact', category: 'combat', priority: 4, minIntervalMs: 160, baseVolume: 0.95, pitchJitter: 0.04, description: 'Boss heavy shockwave/slam impact' },
  boss_phase: { id: 'boss_phase', category: 'abilities', priority: 4, minIntervalMs: 500, baseVolume: 0.96, pitchJitter: 0, description: 'Boss phase transition roar' },
  boss_weakpoint: { id: 'boss_weakpoint', category: 'combat', priority: 4, minIntervalMs: 180, baseVolume: 0.88, pitchJitter: 0.04, description: 'Boss weak-point or component break' },
  boss_minion: { id: 'boss_minion', category: 'abilities', priority: 3, minIntervalMs: 220, baseVolume: 0.72, pitchJitter: 0.05, description: 'Boss minion/decoy summon' },
};

const MAX_ACTIVE_VOICES = 14;
// Procedural osc/noise calls pass legacy direct-to-destination amplitudes (~0.08–0.28),
// so apply makeup gain before the bus chain (master/sfx/category/baseVolume) and compressor.
const SYNTH_MAKEUP_GAIN = 3.2;

function clamp01(v: number): number {
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
}

function loadSettings(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      masterVolume: typeof parsed.masterVolume === 'number' ? clamp01(parsed.masterVolume) : DEFAULT_AUDIO_SETTINGS.masterVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? clamp01(parsed.sfxVolume) : DEFAULT_AUDIO_SETTINGS.sfxVolume,
      musicVolume: typeof parsed.musicVolume === 'number' ? clamp01(parsed.musicVolume) : DEFAULT_AUDIO_SETTINGS.musicVolume,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

function saveSettings(settings: AudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

/**
 * Organized hybrid Web Audio engine for Inkbound.
 * - Preserves all procedural monochrome ink SFX (zero external asset failures offline).
 * - Ready for lazy local audio file loading via LOCAL_AUDIO_ASSETS / LOCAL_MUSIC_TRACK.
 * - Full Master / SFX / Music / Mute buses persisted to localStorage.
 * - Hardened for Android WebView & Capacitor (gesture unlock, background resume, voice cap).
 */
export class InkAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private unlocked = false;
  private lifecycleBound = false;
  private activeVoices = 0;
  private lastPlayedMs = new Map<SoundId, number>();
  private settings: AudioSettings;
  private listeners = new Set<(s: AudioSettings) => void>();
  private bufferCache = new Map<SoundId, AudioBuffer>();
  private loadingBuffers = new Set<SoundId>();
  private musicSource: AudioBufferSourceNode | null = null;
  private musicBuffer: AudioBuffer | null = null;
  private musicLoading = false;
  private duckTimeout: ReturnType<typeof setTimeout> | null = null;
  private cleanupFns: Array<() => void> = [];

  constructor() {
    this.settings = loadSettings();
    this.bindLifecycleListeners();
  }

  public dispose(): void {
    if (this.duckTimeout) {
      clearTimeout(this.duckTimeout);
      this.duckTimeout = null;
    }
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
    this.lifecycleBound = false;
    this.listeners.clear();
    if (this.musicSource) {
      try {
        this.musicSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      this.musicSource = null;
    }
    if (this.ctx) {
      const toClose = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;
      toClose.close().catch(() => {});
    }
  }

  public get muted(): boolean {
    return this.settings.muted;
  }

  public set muted(val: boolean) {
    this.updateSettings({ muted: Boolean(val) });
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public subscribeSettings(cb: (s: AudioSettings) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public updateSettings(partial: Partial<AudioSettings>): AudioSettings {
    this.settings = {
      masterVolume: partial.masterVolume !== undefined ? clamp01(partial.masterVolume) : this.settings.masterVolume,
      sfxVolume: partial.sfxVolume !== undefined ? clamp01(partial.sfxVolume) : this.settings.sfxVolume,
      musicVolume: partial.musicVolume !== undefined ? clamp01(partial.musicVolume) : this.settings.musicVolume,
      muted: partial.muted !== undefined ? Boolean(partial.muted) : this.settings.muted,
    };
    saveSettings(this.settings);
    this.applyGainLevels();
    this.listeners.forEach((cb) => cb(this.getSettings()));
    return this.getSettings();
  }

  private applyGainLevels(musicDuckFactor = 1): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(m, now, 0.015);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.015);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * musicDuckFactor, now, 0.05);
  }

  private duckMusicTemporarily(durationMs = 650, factor = 0.42): void {
    if (!this.musicGain || !this.ctx) return;
    this.applyGainLevels(factor);
    if (this.duckTimeout) clearTimeout(this.duckTimeout);
    this.duckTimeout = setTimeout(() => {
      this.duckTimeout = null;
      this.applyGainLevels(1);
    }, durationMs);
  }

  /** Idempotent lifecycle hooks for Android WebView & Capacitor background/foreground transitions */
  private bindLifecycleListeners(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    this.lifecycleBound = true;

    const handleGesture = () => {
      this.unlock();
    };
    const gestureEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'pointerup',
      'touchend',
      'click',
      'keydown',
    ];
    gestureEvents.forEach((ev) => {
      window.addEventListener(ev, handleGesture, { passive: true, capture: true });
      this.cleanupFns.push(() => window.removeEventListener(ev, handleGesture, true));
    });

    const handleVisibility = () => {
      if (!this.ctx) return;
      if (document.hidden) {
        if (this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else {
        if (this.ctx.state === 'suspended' && !this.settings.muted) {
          this.ctx.resume().catch(() => {});
        }
      }
    };
    const handlePageHide = () => {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('resume', handleVisibility); // Capacitor/Cordova resume event
    window.addEventListener('pageshow', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    this.cleanupFns.push(() => {
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('resume', handleVisibility);
      window.removeEventListener('pageshow', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    });
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!allowWhenMuted && (this.settings.muted || this.settings.masterVolume <= 0.001 || this.settings.sfxVolume <= 0.001)) {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
      compressor.knee.setValueAtTime(14, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.12, this.ctx.currentTime);
      compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(compressor);
      this.applyGainLevels();
    }
    if (this.ctx.state === 'suspended' && (allowWhenMuted || !document.hidden)) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Safe, idempotent unlock called on first permitted user gesture */
  public unlock(): void {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (!this.unlocked) {
      this.unlocked = true;
      // Silent 1-sample unlock buffer for strict iOS/Android WebView policies
      try {
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Safe to ignore
      }
      if (LOCAL_MUSIC_TRACK && !this.musicSource) {
        this.startMusicLoopLazy();
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  /** Shared white-noise buffer reused by scratch, clash, dash, and impact SFX */
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private getSfxBus(ctx: AudioContext): AudioNode {
    return this.sfxGain ?? ctx.destination;
  }

  private canPlay(id: SoundId): SoundSpec | null {
    const spec = SOUND_REGISTRY[id];
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const last = this.lastPlayedMs.get(id) ?? -Infinity;
    if (nowMs - last < spec.minIntervalMs) return null;

    if (this.activeVoices >= MAX_ACTIVE_VOICES && spec.priority < 3) {
      return null;
    }
    if (this.activeVoices >= MAX_ACTIVE_VOICES + 4 && spec.priority < 4) {
      return null;
    }
    this.lastPlayedMs.set(id, nowMs);
    return spec;
  }

  private trackVoice(durationSec: number): void {
    this.activeVoices++;
    setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, Math.ceil(durationSec * 1000) + 25);
  }

  private jitter(spec: SoundSpec): number {
    if (spec.pitchJitter <= 0) return 1;
    return 1 + (Math.random() * 2 - 1) * spec.pitchJitter;
  }

  private effectiveVol(spec: SoundSpec, scale = 1): number {
    return spec.baseVolume * CATEGORY_VOLUME[spec.category] * scale;
  }

  /** Optional lazy loader for local audio files when added to LOCAL_AUDIO_ASSETS */
  private tryPlayLocalBuffer(ctx: AudioContext, spec: SoundSpec, volumeScale: number): boolean {
    const url = LOCAL_AUDIO_ASSETS[spec.id];
    if (!url) return false;
    const cached = this.bufferCache.get(spec.id);
    if (cached) {
      const src = ctx.createBufferSource();
      src.buffer = cached;
      src.playbackRate.value = this.jitter(spec);
      const gain = ctx.createGain();
      gain.gain.value = this.effectiveVol(spec, volumeScale);
      src.connect(gain);
      gain.connect(this.getSfxBus(ctx));
      src.start();
      this.trackVoice(cached.duration);
      return true;
    }
    if (!this.loadingBuffers.has(spec.id)) {
      this.loadingBuffers.add(spec.id);
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
        .then((decoded) => {
          if (decoded) this.bufferCache.set(spec.id, decoded);
        })
        .catch(() => {})
        .finally(() => {
          this.loadingBuffers.delete(spec.id);
        });
    }
    return false;
  }

  /** Starts local background music loop if LOCAL_MUSIC_TRACK is configured */
  private startMusicLoopLazy(): void {
    if (!LOCAL_MUSIC_TRACK || this.musicLoading || !this.musicGain) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (this.musicBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.musicBuffer;
      src.loop = true;
      src.connect(this.musicGain);
      src.start();
      this.musicSource = src;
      return;
    }
    this.musicLoading = true;
    fetch(LOCAL_MUSIC_TRACK)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((decoded) => {
        if (!decoded || !this.musicGain) return;
        this.musicBuffer = decoded;
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        src.loop = true;
        src.connect(this.musicGain);
        src.start();
        this.musicSource = src;
      })
      .catch(() => {})
      .finally(() => {
        this.musicLoading = false;
      });
  }

  // Helper tone & noise primitives routed through SFX bus
  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    delay = 0
  ): void {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), t);
    if (Math.abs(endFreq - startFreq) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    }
    const peak = Math.min(0.85, Math.max(0.0008, volume * SYNTH_MAKEUP_GAIN));
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(gain);
    gain.connect(this.getSfxBus(ctx));
    osc.start(t);
    osc.stop(t + duration + 0.015);
  }

  private noiseBurst(
    ctx: AudioContext,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q: number,
    duration: number,
    volume: number,
    delay = 0
  ): void {
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, startFreq), t);
    if (Math.abs(endFreq - startFreq) > 1) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + duration);
    }
    filter.Q.setValueAtTime(q, t);
    const gain = ctx.createGain();
    const peak = Math.min(0.85, Math.max(0.0008, volume * SYNTH_MAKEUP_GAIN));
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxBus(ctx));
    src.start(t);
    src.stop(t + duration + 0.015);
  }

  // ==================== UI ====================
  public playButtonClick(): void {
    const spec = this.canPlay('button_click');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 520 * j, 340 * j, 0.055, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.06);
  }

  public playButtonSelect(): void {
    const spec = this.canPlay('button_select');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 460 * j, 620 * j, 0.065, this.effectiveVol(spec, 0.18));
    this.trackVoice(0.07);
  }

  public playCharacterSelect(): void {
    const spec = this.canPlay('character_select');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 330 * j, 494 * j, 0.09, this.effectiveVol(spec, 0.17));
    this.tone(ctx, 'sine', 659 * j, 659 * j, 0.09, this.effectiveVol(spec, 0.12), 0.04);
    this.trackVoice(0.14);
  }

  public playSkillSelect(): void {
    const spec = this.canPlay('skill_select');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 540 * j, 810 * j, 0.08, this.effectiveVol(spec, 0.17));
    this.trackVoice(0.09);
  }

  public playCountdown(isGo: boolean): void {
    const id: SoundId = isGo ? 'countdown_go' : 'countdown_tick';
    const spec = this.canPlay(id);
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    if (isGo) {
      this.tone(ctx, 'triangle', 440, 660, 0.14, this.effectiveVol(spec, 0.19));
      this.tone(ctx, 'sine', 880, 880, 0.18, this.effectiveVol(spec, 0.11), 0.05);
      this.trackVoice(0.24);
    } else {
      this.tone(ctx, 'triangle', 440, 390, 0.09, this.effectiveVol(spec, 0.16));
      this.trackVoice(0.1);
    }
  }

  public playMatchEnd(victory: boolean): void {
    const id: SoundId = victory ? 'victory' : 'defeat';
    const spec = this.canPlay(id);
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    this.duckMusicTemporarily(950, 0.25);
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const notes = victory ? [330, 440, 554, 659] : [330, 294, 247, 196];
    const v = this.effectiveVol(spec, 0.15);
    notes.forEach((freq, i) => {
      this.tone(ctx, 'triangle', freq, freq, 0.3, v, i * 0.11);
    });
    this.trackVoice(0.68);
  }

  // ==================== DRAWING ====================
  public playDrawStart(): void {
    const spec = this.canPlay('draw_start');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'bandpass', 1400 * j, 2200 * j, 2.8, 0.04, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.05);
  }

  public playScratch(speedFactor = 1): void {
    const spec = this.canPlay('draw_continuous');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    const freq = (1600 + Math.min(1800, speedFactor * 900)) * j;
    this.noiseBurst(ctx, 'bandpass', freq, freq, 3.2, 0.036, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.04);
  }

  public playDrawComplete(matchedSkill: boolean): void {
    const spec = this.canPlay('draw_complete');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    if (matchedSkill) {
      this.tone(ctx, 'triangle', 520 * j, 780 * j, 0.085, this.effectiveVol(spec, 0.16));
      this.trackVoice(0.09);
    } else {
      this.noiseBurst(ctx, 'bandpass', 2100 * j, 1100 * j, 2.2, 0.045, this.effectiveVol(spec, 0.12));
      this.trackVoice(0.05);
    }
  }

  public playDrawCancel(): void {
    const spec = this.canPlay('draw_cancel');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sine', 280 * j, 150 * j, 0.085, this.effectiveVol(spec, 0.14));
    this.trackVoice(0.09);
  }

  public playLowInkWarning(): void {
    const spec = this.canPlay('low_ink_warning');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    this.tone(ctx, 'square', 220, 165, 0.075, this.effectiveVol(spec, 0.085));
    this.tone(ctx, 'square', 175, 130, 0.075, this.effectiveVol(spec, 0.07), 0.085);
    this.trackVoice(0.18);
  }

  public playInkRegen(): void {
    const spec = this.canPlay('ink_regen');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sine', 380 * j, 540 * j, 0.09, this.effectiveVol(spec, 0.11));
    this.trackVoice(0.1);
  }

  public playCast(power: number, isSpecial: boolean): void {
    const spec = this.canPlay('projectile_launch');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    const baseFreq = (isSpecial ? 320 : 210) * j;
    const endFreq = Math.min(960, baseFreq + power * 4.5 + (isSpecial ? 240 : 0));
    const dur = isSpecial ? 0.22 : 0.12;
    this.tone(ctx, isSpecial ? 'triangle' : 'sine', baseFreq, endFreq, dur + 0.04, this.effectiveVol(spec, isSpecial ? 0.28 : 0.2));
    if (isSpecial) {
      this.tone(ctx, 'square', 480 * j, 960 * j, 0.22, this.effectiveVol(spec, 0.08), 0.04);
      this.trackVoice(0.28);
    } else {
      this.trackVoice(0.17);
    }
  }

  // ==================== MOVEMENT ====================
  public playJump(): void {
    const spec = this.canPlay('jump');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sine', 175 * j, 410 * j, 0.12, this.effectiveVol(spec, 0.18));
    this.trackVoice(0.13);
  }

  public playLanding(heavy = false): void {
    const spec = this.canPlay('landing');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, heavy ? 1.15 : 0.85)) return;
    const j = this.jitter(spec);
    const v = this.effectiveVol(spec, heavy ? 0.22 : 0.14);
    this.tone(ctx, 'triangle', 125 * j, 48 * j, 0.085, v);
    this.noiseBurst(ctx, 'lowpass', 540 * j, 180, 1.0, 0.055, v * 0.65);
    this.trackVoice(0.09);
  }

  public playDash(): void {
    const spec = this.canPlay('dash');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'bandpass', 450 * j, 2200 * j, 1.5, 0.13, this.effectiveVol(spec, 0.21));
    this.trackVoice(0.14);
  }

  public playDodgeSuccess(): void {
    const spec = this.canPlay('dodge_success');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sine', 520 * j, 920 * j, 0.09, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.1);
  }

  public playKnockback(strength = 1): void {
    const spec = this.canPlay('knockback');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, Math.min(1.2, 0.7 + strength * 0.3))) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'lowpass', 720 * j, 160, 1.1, 0.12, this.effectiveVol(spec, Math.min(0.24, 0.14 + strength * 0.05)));
    this.tone(ctx, 'triangle', 140 * j, 50 * j, 0.14, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.15);
  }

  // ==================== COMBAT ====================
  public playProjectileFlight(power = 12): void {
    const spec = this.canPlay('projectile_flight');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    const freq = (360 + Math.min(500, power * 12)) * j;
    this.noiseBurst(ctx, 'bandpass', freq, freq * 0.65, 2.2, 0.08, this.effectiveVol(spec, 0.12));
    this.trackVoice(0.09);
  }

  public playLightImpact(): void {
    const spec = this.canPlay('light_impact');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'bandpass', 950 * j, 400, 1.8, 0.06, this.effectiveVol(spec, 0.18));
    this.tone(ctx, 'triangle', 200 * j, 82 * j, 0.075, this.effectiveVol(spec, 0.14));
    this.trackVoice(0.085);
  }

  public playHeavyImpact(): void {
    const spec = this.canPlay('heavy_impact');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'highpass', 650 * j, 260, 1.0, 0.13, this.effectiveVol(spec, 0.28));
    this.tone(ctx, 'sawtooth', 145 * j, 38 * j, 0.2, this.effectiveVol(spec, 0.22));
    this.trackVoice(0.21);
  }

  public playProjectileDestroy(): void {
    const spec = this.canPlay('projectile_destroy');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'highpass', 1200 * j, 420, 1.4, 0.075, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.08);
  }

  public playClash(intensity: number): void {
    const spec = this.canPlay('projectile_clash');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    const volScale = Math.min(1.25, 0.65 + intensity * 0.015);
    if (this.tryPlayLocalBuffer(ctx, spec, volScale)) return;
    const j = this.jitter(spec);
    const v = Math.min(0.28, 0.09 + intensity * 0.0028) * this.effectiveVol(spec, 1.1);
    this.noiseBurst(ctx, 'highpass', 750 * j, 520, 1.0, 0.1, v);
    this.tone(ctx, 'triangle', 190 * j, 52 * j, 0.135, v * 0.9);
    this.trackVoice(0.15);
  }

  public playHit(damage: number): void {
    const spec = this.canPlay('character_hit');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    const volScale = Math.min(1.25, 0.72 + damage * 0.016);
    if (this.tryPlayLocalBuffer(ctx, spec, volScale)) return;
    const j = this.jitter(spec);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150 * j, now);
    osc.frequency.exponentialRampToValueAtTime(42 * j, now + 0.18);
    const peak = Math.min(0.85, Math.min(0.24, 0.1 + damage * 0.004) * CATEGORY_VOLUME.combat * SYNTH_MAKEUP_GAIN);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.2);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(damage >= 18 ? 900 : 600, now);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.getSfxBus(ctx));
    osc.start(now);
    osc.stop(now + 0.21);
    this.trackVoice(0.22);
  }

  public playBlock(reflected = false): void {
    const spec = this.canPlay('defensive_block');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 120 * j, 78 * j, 0.16, this.effectiveVol(spec, 0.24));
    if (reflected) {
      this.tone(ctx, 'sine', 540 * j, 960 * j, 0.16, this.effectiveVol(spec, 0.16), 0.02);
    }
    this.trackVoice(0.19);
  }

  // ==================== CHARACTER ABILITIES ====================
  public playBarrier(): void {
    const spec = this.canPlay('guardian_wall');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 110 * j, 75 * j, 0.21, this.effectiveVol(spec, 0.26));
    this.trackVoice(0.22);
  }

  public playGuardianAnchor(): void {
    const spec = this.canPlay('guardian_anchor');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 95 * j, 58 * j, 0.26, this.effectiveVol(spec, 0.26));
    this.noiseBurst(ctx, 'lowpass', 420 * j, 160, 1.0, 0.12, this.effectiveVol(spec, 0.14));
    this.trackVoice(0.28);
  }

  public playGuardianFortress(): void {
    const spec = this.canPlay('guardian_fortress');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sawtooth', 160 * j, 92 * j, 0.22, this.effectiveVol(spec, 0.2));
    this.tone(ctx, 'triangle', 240 * j, 130 * j, 0.16, this.effectiveVol(spec, 0.16), 0.03);
    this.trackVoice(0.24);
  }

  public playAssassinDash(): void {
    const spec = this.canPlay('assassin_dash');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'bandpass', 650 * j, 3000 * j, 2.0, 0.14, this.effectiveVol(spec, 0.24));
    this.tone(ctx, 'sine', 380 * j, 190 * j, 0.09, this.effectiveVol(spec, 0.12));
    this.trackVoice(0.15);
  }

  public playAssassinStrike(): void {
    const spec = this.canPlay('assassin_strike');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'highpass', 1500 * j, 900, 1.5, 0.08, this.effectiveVol(spec, 0.18));
    this.tone(ctx, 'triangle', 740 * j, 280 * j, 0.1, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.12);
  }

  public playAssassinDecoy(): void {
    const spec = this.canPlay('assassin_decoy');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sine', 420 * j, 240 * j, 0.14, this.effectiveVol(spec, 0.14));
    this.noiseBurst(ctx, 'bandpass', 1200 * j, 2800 * j, 2.5, 0.1, this.effectiveVol(spec, 0.14));
    this.trackVoice(0.16);
  }

  public playElementalistFlame(): void {
    const spec = this.canPlay('elementalist_flame');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.noiseBurst(ctx, 'bandpass', 360 * j, 1200 * j, 1.2, 0.2, this.effectiveVol(spec, 0.24));
    this.tone(ctx, 'sawtooth', 210 * j, 95 * j, 0.16, this.effectiveVol(spec, 0.14));
    this.trackVoice(0.22);
  }

  public playThunder(): void {
    const spec = this.canPlay('elementalist_thunder');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sawtooth', 860 * j, 140 * j, 0.15, this.effectiveVol(spec, 0.16));
    this.trackVoice(0.16);
  }

  public playFrost(): void {
    const spec = this.canPlay('elementalist_frost');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    [680, 920].forEach((freq, i) => {
      this.tone(ctx, 'sine', freq * j, freq * 1.18 * j, 0.17, this.effectiveVol(spec, 0.12), i * 0.04);
    });
    this.trackVoice(0.22);
  }

  public playArcanistPierce(): void {
    const spec = this.canPlay('arcanist_pierce');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sine', 520 * j, 1080 * j, 0.14, this.effectiveVol(spec, 0.18));
    this.tone(ctx, 'triangle', 780 * j, 1170 * j, 0.1, this.effectiveVol(spec, 0.09), 0.03);
    this.trackVoice(0.16);
  }

  public playArcanistSplit(): void {
    const spec = this.canPlay('arcanist_split');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    [440, 554, 659].forEach((f, i) => {
      this.tone(ctx, 'triangle', f * j, f * 1.25 * j, 0.09, this.effectiveVol(spec, 0.11), i * 0.025);
    });
    this.trackVoice(0.16);
  }

  public playArcanistGravity(): void {
    const spec = this.canPlay('arcanist_gravity');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sine', 220 * j, 82 * j, 0.28, this.effectiveVol(spec, 0.24));
    this.tone(ctx, 'triangle', 330 * j, 125 * j, 0.24, this.effectiveVol(spec, 0.12), 0.04);
    this.trackVoice(0.3);
  }

  public playUltimate(characterId?: CharacterId): void {
    const id: SoundId =
      characterId === 'guardian'
        ? 'ultimate_guardian'
        : characterId === 'assassin'
        ? 'ultimate_assassin'
        : characterId === 'elementalist'
        ? 'ultimate_elementalist'
        : 'ultimate_arcanist';
    const spec = this.canPlay(id);
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    this.duckMusicTemporarily(850, 0.35);
    if (this.tryPlayLocalBuffer(ctx, spec, 1)) return;

    const chords: Partial<Record<CharacterId, number[]>> = {
      guardian: [110, 165, 220, 330],
      assassin: [220, 311, 440, 622],
      elementalist: [196, 294, 392, 587],
      arcanist: [165, 247, 330, 494],
      sharpshooter: [262, 392, 523, 784],
      illusionist: [233, 294, 370, 554],
      chronomancer: [247, 330, 440, 659],
      summoner: [131, 196, 262, 392],
      windcaller: [294, 440, 587, 880],
      vanguard: [98, 147, 196, 294],
      resonator: [220, 277, 330, 440],
      tactician: [175, 262, 349, 523],
      spiritcaller: [262, 311, 392, 523],
      tideweaver: [147, 220, 294, 440],
      artificer: [123, 185, 247, 370],
      alchemist: [208, 262, 311, 466],
    };
    const notes = chords[characterId ?? 'arcanist'] ?? [165, 247, 330, 494];
    notes.forEach((freq, i) => {
      this.tone(
        ctx,
        i === 0 ? 'sawtooth' : 'triangle',
        freq,
        freq * (characterId === 'guardian' ? 0.92 : 1.35),
        0.34,
        this.effectiveVol(spec, i === 0 ? 0.14 : 0.13),
        i * 0.045
      );
    });
    this.trackVoice(0.5);
  }

  public playBossWarning(): void {
    const spec = this.canPlay('boss_warning');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sawtooth', 148 * j, 196 * j, 0.22, this.effectiveVol(spec, 0.14));
    this.tone(ctx, 'triangle', 296 * j, 222 * j, 0.2, this.effectiveVol(spec, 0.11), 0.09);
    this.trackVoice(0.3);
  }

  public playBossAttack(heavy = false): void {
    const spec = this.canPlay('boss_attack');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    const j = this.jitter(spec);
    if (heavy) {
      this.tone(ctx, 'sawtooth', 120 * j, 58 * j, 0.24, this.effectiveVol(spec, 0.2));
      this.noiseBurst(ctx, 'lowpass', 520 * j, 180, 1.1, 0.14, this.effectiveVol(spec, 0.15));
    } else {
      this.tone(ctx, 'square', 210 * j, 118 * j, 0.1, this.effectiveVol(spec, 0.1));
      this.noiseBurst(ctx, 'bandpass', 1050 * j, 620, 2.0, 0.06, this.effectiveVol(spec, 0.1));
    }
    this.trackVoice(heavy ? 0.26 : 0.12);
  }

  public playBossImpact(): void {
    const spec = this.canPlay('boss_impact');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'sawtooth', 92 * j, 34 * j, 0.38, this.effectiveVol(spec, 0.28));
    this.tone(ctx, 'sine', 64 * j, 28 * j, 0.42, this.effectiveVol(spec, 0.26));
    this.noiseBurst(ctx, 'lowpass', 380 * j, 110, 0.9, 0.24, this.effectiveVol(spec, 0.22));
    this.trackVoice(0.42);
  }

  public playBossPhase(): void {
    const spec = this.canPlay('boss_phase');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    this.duckMusicTemporarily(900, 0.3);
    [98, 123, 147, 196].forEach((f, idx) => {
      this.tone(ctx, idx === 0 ? 'sawtooth' : 'triangle', f, f * 0.78, 0.46, this.effectiveVol(spec, 0.18), idx * 0.06);
    });
    this.noiseBurst(ctx, 'lowpass', 480, 140, 1.0, 0.32, this.effectiveVol(spec, 0.16), 0.05);
    this.trackVoice(0.6);
  }

  public playBossWeakPoint(): void {
    const spec = this.canPlay('boss_weakpoint');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 587 * j, 880 * j, 0.16, this.effectiveVol(spec, 0.18));
    this.tone(ctx, 'sine', 880 * j, 1175 * j, 0.2, this.effectiveVol(spec, 0.15), 0.05);
    this.noiseBurst(ctx, 'bandpass', 1550 * j, 980, 2.4, 0.09, this.effectiveVol(spec, 0.12));
    this.trackVoice(0.24);
  }

  public playBossMinion(): void {
    const spec = this.canPlay('boss_minion');
    const ctx = spec ? this.ensureContext() : null;
    if (!ctx || !spec) return;
    const j = this.jitter(spec);
    this.tone(ctx, 'triangle', 260 * j, 390 * j, 0.14, this.effectiveVol(spec, 0.13));
    this.tone(ctx, 'sine', 390 * j, 520 * j, 0.12, this.effectiveVol(spec, 0.1), 0.04);
    this.trackVoice(0.18);
  }

  /** Helper returning structured audit metadata of every sound ID and asset backing */
  public getAudioInventory(): Array<SoundSpec & { hasLocalFile: boolean; localPath: string | null }> {
    return (Object.values(SOUND_REGISTRY) as SoundSpec[]).map((spec) => ({
      ...spec,
      hasLocalFile: Boolean(LOCAL_AUDIO_ASSETS[spec.id]),
      localPath: LOCAL_AUDIO_ASSETS[spec.id] ?? null,
    }));
  }
}
