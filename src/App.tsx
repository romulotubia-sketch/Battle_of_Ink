/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { BattlefieldHUD } from './components/BattlefieldHUD';
import { DrawingCanvas } from './components/DrawingCanvas';
import {
  CountdownOverlay,
  MatchResultOverlay,
  PauseOverlay,
  PortraitGuard,
  SpecialGuideModal,
} from './components/MatchOverlays';
import { RosterPage } from './components/RosterPage';
import { TitleScreen } from './components/TitleScreen';
import { VirtualJoystick } from './components/VirtualJoystick';
import { AudioSettings, DEFAULT_AUDIO_SETTINGS } from './game/audio';
import { CHARACTERS, IMPLEMENTED_CHARACTER_LIST } from './game/characters';
import { GameEngine } from './game/engine';
import {
  CharacterLoadout,
  CosmeticId,
  MatchRewardSummary,
  PASSIVE_VARIATIONS,
  PassiveVariationId,
  SKILL_VARIATIONS,
  SaveDataV1,
  SkillVariationId,
  ULTIMATE_VARIATIONS,
  UltimateVariationId,
  equipCharacterItem,
  getDefaultLoadout,
  loadProgression,
  recordMatchProgression,
} from './game/progression';
import { renderBattlefield } from './game/renderer';
import { CharacterId, Difficulty, GameMode, HudSnapshot, SkillSlotId } from './game/types';

function buildAiLoadout(cid: CharacterId, diff: Difficulty): CharacterLoadout {
  if (diff === 'easy') return getDefaultLoadout(cid);
  const altChance = diff === 'hard' ? 0.55 : 0.35;
  const pick = <T,>(arr: T[]): T => (arr.length > 1 && Math.random() < altChance ? arr[1] : arr[0]);
  return {
    passive: pick(PASSIVE_VARIATIONS[cid]).id,
    skills: {
      skill1: pick(SKILL_VARIATIONS[cid].skill1).id,
      skill2: pick(SKILL_VARIATIONS[cid].skill2).id,
      skill3: pick(SKILL_VARIATIONS[cid].skill3).id,
    },
    ultimate: pick(ULTIMATE_VARIATIONS[cid]).id,
    cosmetic: 'none',
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const joystickMoveRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const cancelDrawingRef = useRef<(() => boolean) | null>(null);

  const [mode, setMode] = useState<GameMode>('offline_ai');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('guardian');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [showGuide, setShowGuide] = useState(false);
  const [menuView, setMenuView] = useState<'home' | 'all_characters' | 'choose_character'>('home');
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [progression, setProgression] = useState<SaveDataV1>(() => loadProgression());
  const progressionRef = useRef<SaveDataV1>(progression);
  progressionRef.current = progression;
  const [rewardSummary, setRewardSummary] = useState<MatchRewardSummary | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState<{
    message: string;
    showOpenTab?: boolean;
  } | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((message: string, showOpenTab = false) => {
    setFullscreenNotice({ message, showOpenTab });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setFullscreenNotice(null), 7000);
  }, []);

  const tryLockLandscape = useCallback(() => {
    try {
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      orient?.lock?.('landscape').catch(() => {});
    } catch {
      // Orientation lock unsupported
    }
  }, []);

  const getNativeFullscreenElement = (): Element | null => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitCurrentFullScreenElement?: Element | null;
      mozFullScreenElement?: Element | null;
      msFullscreenElement?: Element | null;
    };
    return (
      doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.webkitCurrentFullScreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement ||
      null
    );
  };

  const explainFullscreenBlocked = useCallback(
    (err?: unknown) => {
      let inIframe = false;
      try {
        inIframe = window.self !== window.top;
      } catch {
        inIframe = true;
      }
      const errMsg = err instanceof Error ? err.message : '';
      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      if (inIframe || /permissions policy|disallowed/i.test(errMsg)) {
        showNotice(
          'Preview frame blocks fullscreen. Open the app in its own browser tab to play fullscreen.',
          true
        );
      } else if (isIOS) {
        showNotice('iPhone Safari blocks web fullscreen — tap Share > Add to Home Screen.');
      } else {
        showNotice('Fullscreen is blocked by this browser or WebView — try Add to Home Screen.');
      }
    },
    [showNotice]
  );

  const toggleFullscreen = useCallback(() => {
    const doc = document as Document & {
      fullscreenEnabled?: boolean;
      webkitFullscreenEnabled?: boolean;
      mozFullScreenEnabled?: boolean;
      msFullscreenEnabled?: boolean;
      webkitExitFullscreen?: () => Promise<void> | void;
      webkitCancelFullScreen?: () => Promise<void> | void;
      mozCancelFullScreen?: () => Promise<void> | void;
      msExitFullscreen?: () => Promise<void> | void;
    };

    const current = getNativeFullscreenElement();
    if (current) {
      try {
        if (doc.exitFullscreen) {
          doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        } else if (doc.webkitCancelFullScreen) {
          doc.webkitCancelFullScreen();
        } else if (doc.mozCancelFullScreen) {
          doc.mozCancelFullScreen();
        } else if (doc.msExitFullscreen) {
          doc.msExitFullscreen();
        }
      } catch {
        // Ignore exit errors
      }
      return;
    }

    const enabled =
      doc.fullscreenEnabled !== false &&
      doc.webkitFullscreenEnabled !== false &&
      doc.mozFullScreenEnabled !== false &&
      doc.msFullscreenEnabled !== false;

    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      webkitRequestFullScreen?: () => Promise<void> | void;
      mozRequestFullScreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    };

    const requestFn =
      root.requestFullscreen?.bind(root) ||
      root.webkitRequestFullscreen?.bind(root) ||
      root.webkitRequestFullScreen?.bind(root) ||
      root.mozRequestFullScreen?.bind(root) ||
      root.msRequestFullscreen?.bind(root);

    if (!requestFn || !enabled) {
      explainFullscreenBlocked();
      return;
    }

    try {
      // Call synchronously with zero options first so browser transient activation never expires
      const result = requestFn();
      if (result && typeof (result as Promise<void>).then === 'function') {
        (result as Promise<void>)
          .then(() => {
            setIsFullscreen(true);
            tryLockLandscape();
          })
          .catch((err) => {
            // One fallback attempt on the root app div (some older WebViews prefer non-html element)
            const divEl = appRootRef.current as (HTMLDivElement & {
              webkitRequestFullscreen?: () => Promise<void> | void;
            }) | null;
            if (divEl?.requestFullscreen && divEl !== root) {
              try {
                const retry = divEl.requestFullscreen();
                if (retry && typeof retry.then === 'function') {
                  retry
                    .then(() => {
                      setIsFullscreen(true);
                      tryLockLandscape();
                    })
                    .catch((retryErr) => explainFullscreenBlocked(retryErr));
                  return;
                }
              } catch {
                // Fall through to message
              }
            }
            explainFullscreenBlocked(err);
          });
      } else {
        setTimeout(() => {
          if (getNativeFullscreenElement()) {
            setIsFullscreen(true);
            tryLockLandscape();
          } else {
            explainFullscreenBlocked();
          }
        }, 120);
      }
    } catch (err) {
      explainFullscreenBlocked(err);
    }
  }, [explainFullscreenBlocked, tryLockLandscape]);

  useEffect(() => {
    const sync = () => {
      setIsFullscreen(Boolean(getNativeFullscreenElement()));
    };
    const onFsError = () => {
      setIsFullscreen(false);
      explainFullscreenBlocked();
    };
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    document.addEventListener('mozfullscreenchange', sync);
    document.addEventListener('MSFullscreenChange', sync);
    document.addEventListener('fullscreenerror', onFsError);
    document.addEventListener('webkitfullscreenerror', onFsError);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
      document.removeEventListener('mozfullscreenchange', sync);
      document.removeEventListener('MSFullscreenChange', sync);
      document.removeEventListener('fullscreenerror', onFsError);
      document.removeEventListener('webkitfullscreenerror', onFsError);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [explainFullscreenBlocked]);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const tmp = new GameEngine();
    const snap = tmp.getHudSnapshot();
    tmp.audio.dispose();
    return snap;
  });

  // Sync combined joystick + keyboard movement vector into engine without re-rendering React
  const syncPlayerMove = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    let kx = 0;
    let kz = 0;
    const held = keysHeldRef.current;
    if (held.has('KeyA') || held.has('ArrowLeft')) kx -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) kx += 1;
    if (held.has('KeyW') || held.has('ArrowUp')) kz += 1;
    if (held.has('KeyS') || held.has('ArrowDown')) kz -= 1;

    const jx = joystickMoveRef.current.x;
    const jz = joystickMoveRef.current.z;
    const useJoy = Math.hypot(jx, jz) > 0.08;
    engine.setPlayerMove(useJoy ? jx : kx, useJoy ? jz : kz);
  }, []);

  // Orientation detection for landscape-only requirement
  useEffect(() => {
    const check = () => {
      setIsPortrait(window.innerHeight > window.innerWidth && window.innerWidth < 760);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  // Mount isolated 60fps simulation & renderer loop once
  useEffect(() => {
    const engine = new GameEngine((snapshot) => {
      setHud(snapshot);
    });
    engine.setMatchCompleteListener((metrics, playerCharId) => {
      const { updated, summary } = recordMatchProgression(
        progressionRef.current,
        playerCharId,
        metrics
      );
      progressionRef.current = updated;
      setProgression(updated);
      setRewardSummary(summary);
    });
    engineRef.current = engine;
    setAudioSettings(engine.audio.getSettings());
    const unsubAudio = engine.audio.subscribeSettings((s) => setAudioSettings(s));

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let size = { w: 640, h: 480 };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(120, Math.floor(rect.width));
      const h = Math.max(120, Math.floor(rect.height));
      size = { w, h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let frameId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) * 0.001;
      lastTime = now;

      engine.step(rawDt);
      renderBattlefield(ctx, engine, size.w, size.h);
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      unsubAudio();
      engine.audio.dispose();
    };
  }, []);

  // Keep engine config synced when selecting character / difficulty / loadout on title screen
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const others = IMPLEMENTED_CHARACTER_LIST.filter((c) => c.id !== selectedChar);
    const opponentId = others[0]?.id ?? 'elementalist';
    const playerLoadout = progression.characters[selectedChar].equipped;
    engine.setConfig(selectedChar, opponentId, difficulty, playerLoadout);
  }, [selectedChar, difficulty, progression]);

  // Keyboard support for desktop testing & accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'KeyF' && !e.repeat) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (e.code === 'Escape') {
        if (cancelDrawingRef.current?.()) {
          return;
        }
        if (showAudioSettings) {
          setShowAudioSettings(false);
        } else if (menuView !== 'home' && engine.phase === 'TITLE') {
          setMenuView('home');
        } else if (showGuide) {
          setShowGuide(false);
        } else {
          engine.togglePause();
        }
        return;
      }

      if (e.code === 'KeyC' && engine.phase === 'PLAYING') {
        cancelDrawingRef.current?.();
        return;
      }

      if (engine.phase === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
        if (mode === 'offline_ai') {
          if (menuView === 'home') {
            e.preventDefault();
            setMenuView('choose_character');
          } else if (menuView === 'choose_character') {
            e.preventDefault();
            const others = IMPLEMENTED_CHARACTER_LIST.filter((c) => c.id !== selectedChar);
            const opp = others[Math.floor(Math.random() * others.length)]?.id ?? 'elementalist';
            setRewardSummary(null);
            setMenuView('home');
            engine.startMatch(
              selectedChar,
              opp,
              difficulty,
              progressionRef.current.characters[selectedChar].equipped,
              buildAiLoadout(opp, difficulty)
            );
          }
        }
        return;
      }

      if (engine.phase !== 'PLAYING') return;

      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
        keysHeldRef.current.add(e.code);
        syncPlayerMove();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        engine.triggerPlayerJump();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        e.preventDefault();
        engine.triggerPlayerDash();
      } else if (e.code === 'KeyQ' || e.code === 'KeyR') {
        e.preventDefault();
        engine.triggerPlayerUltimate();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
      syncPlayerMove();
    };

    const onBlur = () => {
      keysHeldRef.current.clear();
      joystickMoveRef.current = { x: 0, z: 0 };
      syncPlayerMove();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [difficulty, menuView, mode, selectedChar, showAudioSettings, showGuide, syncPlayerMove, toggleFullscreen]);

  const handleEquip = useCallback(
    (
      cid: CharacterId,
      update: {
        passive?: PassiveVariationId;
        slot?: SkillSlotId;
        skillId?: SkillVariationId;
        ultimate?: UltimateVariationId;
        cosmetic?: CosmeticId;
      }
    ) => {
      const updated = equipCharacterItem(progressionRef.current, cid, update);
      progressionRef.current = updated;
      setProgression(updated);
      engineRef.current?.audio.playSkillSelect();
    },
    []
  );

  const handleStartMatch = () => {
    const engine = engineRef.current;
    if (!engine || engine.phase === 'COUNTDOWN') return;
    const others = IMPLEMENTED_CHARACTER_LIST.filter((c) => c.id !== selectedChar);
    const opponentId = others[Math.floor(Math.random() * others.length)]?.id ?? 'elementalist';
    setRewardSummary(null);
    setMenuView('home');
    engine.startMatch(
      selectedChar,
      opponentId,
      difficulty,
      progressionRef.current.characters[selectedChar].equipped,
      buildAiLoadout(opponentId, difficulty)
    );
  };

  const handleRematch = () => {
    const engine = engineRef.current;
    if (!engine || engine.phase === 'COUNTDOWN') return;
    const pChar = hud.player.characterId;
    const oChar = hud.opponent.characterId;
    setRewardSummary(null);
    engine.startMatch(
      pChar,
      oChar,
      difficulty,
      progressionRef.current.characters[pChar].equipped,
      buildAiLoadout(oChar, difficulty)
    );
  };

  const handleJoystickMove = useCallback(
    (x: number, z: number) => {
      joystickMoveRef.current = { x, z };
      syncPlayerMove();
    },
    [syncPlayerMove]
  );

  const playerChar = CHARACTERS[hud.player.characterId];
  const isPlaying = hud.phase === 'PLAYING';
  const isTitle = hud.phase === 'TITLE';

  const dashPct =
    hud.player.dashCooldownMax > 0
      ? Math.max(0, Math.min(1, hud.player.dashCooldown / hud.player.dashCooldownMax))
      : 0;
  const playerGrounded = hud.player.isGrounded;
  const ultInkCost = hud.player.ultimateInkCost;
  const ultPlanned = Boolean(hud.player.ultimatePlanned);
  const ultReady =
    !ultPlanned &&
    hud.player.ultimateCharge >= 100 &&
    hud.player.ultimateCooldown <= 0 &&
    hud.player.ink >= ultInkCost &&
    !hud.player.attackLocked;
  const skillCdMap = {
    skill1: hud.player.skills[0]?.cooldown ?? 0,
    skill2: hud.player.skills[1]?.cooldown ?? 0,
    skill3: hud.player.skills[2]?.cooldown ?? 0,
  };

  return (
    <div
      ref={appRootRef}
      className="w-screen h-[100dvh] flex flex-row overflow-hidden bg-white text-black select-none touch-none"
    >
      {/* LEFT 2/3: 3D-style fighting battlefield */}
      <div className="relative w-2/3 h-full bg-white overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Playing HUD overlays */}
        {!isTitle && (
          <BattlefieldHUD
            hud={hud}
            isFullscreen={isFullscreen}
            onPause={() => {
              engineRef.current?.audio.playButtonClick();
              engineRef.current?.togglePause();
            }}
            onToggleMute={() => {
              const nowMuted = engineRef.current?.toggleMute();
              if (!nowMuted) engineRef.current?.audio.playButtonClick();
            }}
            onOpenAudioSettings={() => {
              engineRef.current?.audio.playButtonClick();
              setShowAudioSettings(true);
            }}
            onOpenGuide={() => {
              engineRef.current?.audio.playButtonClick();
              setShowGuide(true);
            }}
            onToggleFullscreen={() => {
              toggleFullscreen();
              engineRef.current?.audio.playButtonClick();
            }}
          />
        )}

        {/* Quiet corner badge on Title screen showing live duel preview */}
        {isTitle && (
          <div className="pointer-events-none absolute top-3 left-3 bg-white/90 border-2 border-black px-2.5 py-1 text-[11px] font-bold font-mono-num">
            {CHARACTERS[selectedChar].name.toUpperCase()} · {CHARACTERS[selectedChar].subtitle.toUpperCase()}
          </div>
        )}

        {/* Bottom-left Virtual Joystick (independent multi-touch pointerId) */}
        {isPlaying && (
          <div className="pointer-events-auto absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-10">
            <VirtualJoystick onMove={handleJoystickMove} disabled={!isPlaying} />
          </div>
        )}

        {/* Pre-match 3-2-1 FIGHT! countdown overlay */}
        {(hud.phase === 'COUNTDOWN' || hud.phase === 'PLAYING') && hud.countdownLabel !== '' && (
          <CountdownOverlay label={hud.countdownLabel} seq={hud.countdownSeq} />
        )}

        {/* Brief special activation callout toast at bottom-center of battlefield */}
        {isPlaying && hud.player.specialCalloutActive && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-black text-white px-3 py-1 font-display text-sm tracking-wider">
            {hud.player.specialCallout}
          </div>
        )}
      </div>

      {/* RIGHT 1/3: Title Menu OR Drawing Canvas & Controls */}
      <div className="w-1/3 h-full bg-white overflow-hidden flex flex-col">
        {isTitle ? (
          <TitleScreen
            mode={mode}
            onModeChange={setMode}
            selectedChar={selectedChar}
            progression={progression}
            onOpenPlay={() => setMenuView('choose_character')}
            onOpenAllCharacters={() => setMenuView('all_characters')}
            onOpenAudioSettings={() => setShowAudioSettings(true)}
            muted={audioSettings.muted}
            onUiSound={(kind) => {
              const a = engineRef.current?.audio;
              if (!a) return;
              if (kind === 'char') a.playCharacterSelect();
              else if (kind === 'select') a.playButtonSelect();
              else a.playButtonClick();
            }}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
        ) : (
          <div className="h-full w-full flex flex-col gap-2 p-2.5 sm:p-3 border-l-4 border-black bg-white">
            {/* Ink Meter header */}
            <div className="shrink-0 flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono-num text-xs font-bold">
                  INK {Math.floor(hud.player.ink)}/{hud.player.maxInk}
                </span>
                <span className="font-mono-num text-[10px] text-black/65 whitespace-nowrap">
                  {hud.player.ink >= hud.player.maxInk
                    ? 'FULL'
                    : hud.player.inkRegenTimer > 0
                    ? `DELAY ${hud.player.inkRegenTimer.toFixed(1)}s`
                    : '+15/s'}
                </span>
              </div>
              <div className="w-full h-3.5 border-2 border-black bg-white relative overflow-hidden">
                <div
                  className="h-full bg-black origin-left transition-transform duration-75"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.player.ink / hud.player.maxInk))})` }}
                />
              </div>

              {/* Compact 3-skill pattern guide strip with individual live cooldown sweeps */}
              <div className="grid grid-cols-3 gap-1 pt-0.5">
                {hud.player.skills.map((sk) => {
                  const pct =
                    sk.cooldownMax > 0 ? Math.max(0, Math.min(1, sk.cooldown / sk.cooldownMax)) : 0;
                  const canAfford = hud.player.ink >= sk.minInk;
                  return (
                    <div
                      key={sk.id}
                      className={`relative border px-1 py-1 flex items-center gap-1 overflow-hidden bg-white ${
                        sk.planned
                          ? 'border-dashed border-black/60 opacity-65'
                          : sk.cooldown <= 0 && !canAfford
                          ? 'border-black opacity-60'
                          : 'border-black'
                      }`}
                      title={
                        sk.planned
                          ? `${sk.name} (Planned — not active yet)`
                          : `${sk.name} (${sk.patternLabel}) — ${sk.minInk} ink, ${sk.cooldownMax}s CD`
                      }
                    >
                      {!sk.planned && pct > 0 && (
                        <div
                          className="pointer-events-none absolute inset-0 ink-hatch-light origin-bottom"
                          style={{ transform: `scaleY(${pct})` }}
                        />
                      )}
                      <svg viewBox="0 0 64 64" className="relative w-4 h-4 shrink-0" aria-hidden="true">
                        <path
                          d={sk.patternSvgPath}
                          fill="none"
                          stroke="#000000"
                          strokeWidth="5.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <div className="relative min-w-0 leading-none">
                        <div className="text-[9px] font-bold truncate">{sk.shortName}</div>
                        <div className="font-mono-num text-[8px] text-black/70 mt-0.5">
                          {sk.planned
                            ? 'PLAN'
                            : sk.cooldown > 0
                            ? `${sk.cooldown.toFixed(1)}s`
                            : `${sk.minInk}i`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Drawing Canvas (main generous area) */}
            <DrawingCanvas
              characterId={hud.player.characterId}
              availableInk={hud.player.ink}
              getLiveInk={() => engineRef.current?.getPlayerInk() ?? 0}
              inkCostMultiplier={engineRef.current?.getPlayerInkCostMultiplier() ?? 1}
              skillCooldowns={skillCdMap}
              equippedSkills={hud.player.skills}
              disabled={!isPlaying || hud.player.attackLocked}
              cancelRef={cancelDrawingRef}
              onPreviewChange={(pts, cw, ch) =>
                engineRef.current?.updatePlayerDrawingPreview(pts, cw, ch)
              }
              onCancel={() => engineRef.current?.clearPlayerDrawingPreview()}
              onLaunch={(payload) => engineRef.current?.launchPlayerDrawing(payload)}
              onScratch={(s) => engineRef.current?.audio.playScratch(s)}
              onDrawStart={() => engineRef.current?.audio.playDrawStart()}
              onLowInk={() => engineRef.current?.audio.playLowInkWarning()}
            />

            {/* Bottom Controls: DASH, JUMP, and ULT with independent cooldown/charge indicators */}
            <div className="shrink-0 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={!isPlaying || hud.player.dashCooldown > 0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerPlayerDash();
                }}
                className="ink-btn relative h-12 sm:h-13 overflow-hidden flex flex-col items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                style={{ boxShadow: hud.player.dashCooldown > 0 ? 'none' : '2px 2px 0px #000000' }}
              >
                {dashPct > 0 && (
                  <div
                    className="pointer-events-none absolute inset-0 ink-hatch-light origin-bottom"
                    style={{ transform: `scaleY(${dashPct})` }}
                  />
                )}
                <span className="relative font-display text-xs sm:text-sm tracking-wider leading-none">
                  DASH
                </span>
                <span className="relative font-mono-num text-[9px] leading-none mt-1">
                  {hud.player.dashCooldown > 0
                    ? `${hud.player.dashCooldown.toFixed(1)}s`
                    : 'READY'}
                </span>
              </button>

              <button
                type="button"
                disabled={!isPlaying}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerPlayerJump();
                }}
                className={`ink-btn relative h-12 sm:h-13 overflow-hidden flex flex-col items-center justify-center cursor-pointer disabled:cursor-not-allowed ${
                  !playerGrounded && isPlaying ? 'opacity-65' : ''
                }`}
                style={{ boxShadow: playerGrounded ? '2px 2px 0px #000000' : 'none' }}
              >
                <span className="relative font-display text-xs sm:text-sm tracking-wider leading-none">
                  JUMP
                </span>
                <span className="relative font-mono-num text-[9px] leading-none mt-1">
                  {playerGrounded ? 'READY' : 'AIR'}
                </span>
              </button>

              <button
                type="button"
                disabled={!isPlaying || !ultReady}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerPlayerUltimate();
                }}
                className={`relative h-12 sm:h-13 border-2 border-black overflow-hidden flex flex-col items-center justify-center cursor-pointer disabled:cursor-not-allowed transition-colors ${
                  ultReady ? 'bg-black text-white' : 'bg-white text-black'
                }`}
                style={{ boxShadow: ultReady ? '2px 2px 0px #000000' : 'none' }}
                title={`${hud.player.ultimateName || playerChar.ultimate.name} (${ultInkCost} ink)`}
              >
                {!ultReady && (
                  <div
                    className="pointer-events-none absolute inset-0 ink-hatch-light origin-left"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.player.ultimateCharge / 100))})`,
                    }}
                  />
                )}
                <span className="relative font-display text-xs sm:text-sm tracking-wider leading-none">
                  ULT
                </span>
                <span className="relative font-mono-num text-[9px] leading-none mt-1">
                  {ultPlanned
                    ? 'PLANNED'
                    : hud.player.ultimateCooldown > 0
                    ? `${hud.player.ultimateCooldown.toFixed(1)}s`
                    : hud.player.ultimateCharge >= 100
                    ? `${ultInkCost} INK`
                    : `${hud.player.ultimateCharge}%`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Overlays */}
      {hud.phase === 'PAUSED' && (
        <PauseOverlay
          onResume={() => {
            engineRef.current?.audio.playButtonClick();
            engineRef.current?.togglePause();
          }}
          onRestart={() => {
            engineRef.current?.audio.playButtonClick();
            handleRematch();
          }}
          onMenu={() => {
            engineRef.current?.audio.playButtonClick();
            setMenuView('home');
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {(hud.phase === 'VICTORY' || hud.phase === 'DEFEAT') && hud.showResultOverlay !== false && (
        <MatchResultOverlay
          hud={hud}
          rewardSummary={rewardSummary}
          onRematch={() => {
            engineRef.current?.audio.playButtonClick();
            handleRematch();
          }}
          onMenu={() => {
            engineRef.current?.audio.playButtonClick();
            setMenuView('home');
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {isTitle && menuView !== 'home' && (
        <RosterPage
          variant={menuView === 'choose_character' ? 'choose' : 'browse'}
          selectedChar={selectedChar}
          onSelectChar={setSelectedChar}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          progression={progression}
          onEquip={handleEquip}
          onBack={() => setMenuView('home')}
          onStartMatch={() => {
            if (engineRef.current?.phase === 'COUNTDOWN') return;
            handleStartMatch();
          }}
          onOpenAudioSettings={() => setShowAudioSettings(true)}
          muted={audioSettings.muted}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onUiSound={(kind) => {
            const a = engineRef.current?.audio;
            if (!a) return;
            if (kind === 'char') a.playCharacterSelect();
            else if (kind === 'select') a.playButtonSelect();
            else a.playButtonClick();
          }}
        />
      )}

      {showAudioSettings && (
        <AudioSettingsModal
          settings={audioSettings}
          onChange={(partial) => engineRef.current?.audio.updateSettings(partial)}
          onButtonClick={() => engineRef.current?.audio.playButtonClick()}
          onClose={() => setShowAudioSettings(false)}
        />
      )}

      {showGuide && (
        <SpecialGuideModal
          onClose={() => {
            engineRef.current?.audio.playButtonClick();
            setShowGuide(false);
          }}
        />
      )}
      {fullscreenNotice && (
        <div
          className="pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 z-[90] max-w-[92vw] bg-white text-black border-2 border-black px-3 py-2 flex items-center gap-2.5 text-[11px] font-bold"
          style={{ boxShadow: '3px 3px 0px #000000' }}
        >
          <span className="leading-snug">{fullscreenNotice.message}</span>
          {fullscreenNotice.showOpenTab && (
            <a
              href={typeof window !== 'undefined' ? window.location.href : '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="ink-btn-solid shrink-0 px-2 py-1 text-[10px] font-mono-num uppercase tracking-wider whitespace-nowrap"
            >
              Open Tab
            </a>
          )}
          <button
            type="button"
            onClick={() => setFullscreenNotice(null)}
            aria-label="Dismiss fullscreen notice"
            className="ink-btn shrink-0 px-1.5 py-0.5 text-[10px] font-mono-num cursor-pointer"
          >
            OK
          </button>
        </div>
      )}
      {isPortrait && <PortraitGuard />}
    </div>
  );
}
