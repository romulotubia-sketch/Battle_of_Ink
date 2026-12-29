/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Minimize2, Play, Volume2, VolumeX } from 'lucide-react';
import { ArenaSelectScreen } from './components/ArenaSelectScreen';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { BattlefieldHUD } from './components/BattlefieldHUD';
import { DrawingCanvas } from './components/DrawingCanvas';
import {
  CountdownOverlay,
  MatchResultOverlay,
  MatchTournamentInfo,
  PauseOverlay,
  PortraitGuard,
  SpecialGuideModal,
} from './components/MatchOverlays';
import { RosterPage } from './components/RosterPage';
import { TitleScreen } from './components/TitleScreen';
import { TournamentScreen } from './components/TournamentScreen';
import { VirtualJoystick } from './components/VirtualJoystick';
import { ArenaId, getArenaDef } from './game/arenas';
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
  grantTournamentRewardsToProgression,
  loadProgression,
  recordMatchProgression,
} from './game/progression';
import { renderBattlefield } from './game/renderer';
import {
  TournamentRound,
  TournamentSaveData,
  createNewTournamentRun,
  createReplayRun,
  equipTournamentTitle,
  getPlayerCurrentMatch,
  getPlayerOpponent,
  getRoundLabel,
  loadTournamentSave,
  resolvePlayerTournamentMatch,
  saveTournamentSave,
} from './game/tournament';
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
  const [selectedArena, setSelectedArena] = useState<ArenaId>('courtyard');
  const [arenaRandomRotation, setArenaRandomRotation] = useState(false);
  const [showArenaSelect, setShowArenaSelect] = useState(false);
  const [arenaSelectMode, setArenaSelectMode] = useState<'match' | 'tournament'>('match');
  const [showTournament, setShowTournament] = useState(false);
  const [tournamentSave, setTournamentSave] = useState<TournamentSaveData>(() => loadTournamentSave());
  const tournamentSaveRef = useRef<TournamentSaveData>(tournamentSave);
  tournamentSaveRef.current = tournamentSave;
  const activeTournamentMatchRef = useRef<{
    runId: string;
    matchId: string;
    round: TournamentRound;
    arenaId: ArenaId;
  } | null>(null);
  const [isTournamentBout, setIsTournamentBout] = useState(false);
  const [tournamentResultInfo, setTournamentResultInfo] = useState<MatchTournamentInfo | null>(null);
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [progression, setProgression] = useState<SaveDataV1>(() => loadProgression());
  const progressionRef = useRef<SaveDataV1>(progression);
  progressionRef.current = progression;
  const [rewardSummary, setRewardSummary] = useState<MatchRewardSummary | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || pseudoFullscreen;
  const [copiedLink, setCopiedLink] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState<{
    message: string;
    showOpenTab?: boolean;
  } | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((message: string, showOpenTab = false) => {
    setFullscreenNotice({ message, showOpenTab });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setFullscreenNotice(null), 6500);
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

  const activatePreviewFullscreen = useCallback(
    (err?: unknown) => {
      setPseudoFullscreen(true);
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
          'Expanded preview active. Open in a new tab for native browser fullscreen.',
          true
        );
      } else if (isIOS) {
        showNotice('Expanded preview active — tap Share > Add to Home Screen for full screen.');
      } else {
        showNotice('Expanded preview active (native fullscreen blocked by this browser).');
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
      setPseudoFullscreen(false);
      return;
    }

    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      setFullscreenNotice(null);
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
      activatePreviewFullscreen();
      return;
    }

    try {
      // Call synchronously with zero options first so browser transient activation never expires
      const result = requestFn();
      if (result && typeof (result as Promise<void>).then === 'function') {
        (result as Promise<void>)
          .then(() => {
            setNativeFullscreen(true);
            setPseudoFullscreen(false);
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
                      setNativeFullscreen(true);
                      setPseudoFullscreen(false);
                      tryLockLandscape();
                    })
                    .catch((retryErr) => activatePreviewFullscreen(retryErr));
                  return;
                }
              } catch {
                // Fall through to expanded preview mode
              }
            }
            activatePreviewFullscreen(err);
          });
      } else {
        setTimeout(() => {
          if (getNativeFullscreenElement()) {
            setNativeFullscreen(true);
            setPseudoFullscreen(false);
            tryLockLandscape();
          } else {
            activatePreviewFullscreen();
          }
        }, 120);
      }
    } catch (err) {
      activatePreviewFullscreen(err);
    }
  }, [activatePreviewFullscreen, pseudoFullscreen, tryLockLandscape]);

  useEffect(() => {
    const sync = () => {
      const hasNative = Boolean(getNativeFullscreenElement());
      setNativeFullscreen(hasNative);
      if (hasNative) setPseudoFullscreen(false);
    };
    const onFsError = () => {
      setNativeFullscreen(false);
      activatePreviewFullscreen();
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
  }, [activatePreviewFullscreen]);

  // Trigger resize so canvas cleanly re-fits when entering/exiting fullscreen preview
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => cancelAnimationFrame(raf);
  }, [isFullscreen]);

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
      let finalProg = updated;
      let finalSummary = summary;

      const activeBout = activeTournamentMatchRef.current;
      if (activeBout) {
        // Consume immediately so a tournament match result or reward can never be recorded twice
        activeTournamentMatchRef.current = null;
        const { updatedSave, rewardGrant } = resolvePlayerTournamentMatch(
          tournamentSaveRef.current,
          metrics.won,
          metrics.duration
        );
        tournamentSaveRef.current = updatedSave;
        setTournamentSave(updatedSave);

        if (rewardGrant.masteryXpGained > 0 || rewardGrant.unlockedCosmetics.length > 0) {
          const bonusRes = grantTournamentRewardsToProgression(
            finalProg,
            playerCharId,
            rewardGrant.masteryXpGained,
            rewardGrant.unlockedCosmetics as CosmeticId[]
          );
          finalProg = bonusRes.updated;
          finalSummary = {
            ...finalSummary,
            newLevel: bonusRes.newLevel,
            leveledUp: finalSummary.leveledUp || bonusRes.leveledUp,
            unlockedRewards: Array.from(
              new Set([...finalSummary.unlockedRewards, ...bonusRes.unlockedRewards])
            ),
          };
        }

        const runAfter = updatedSave.currentRun;
        setTournamentResultInfo({
          roundLabel: getRoundLabel(activeBout.round),
          isReplay: Boolean(runAfter?.isReplay),
          status: runAfter?.status ?? 'active',
          notes: rewardGrant.notes,
          currencyGained: rewardGrant.currencyGained,
        });
      } else {
        setTournamentResultInfo(null);
      }

      progressionRef.current = finalProg;
      setProgression(finalProg);
      setRewardSummary(finalSummary);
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

  // Keep engine config synced when selecting character / difficulty / loadout / arena on title screen
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const others = IMPLEMENTED_CHARACTER_LIST.filter((c) => c.id !== selectedChar);
    const opponentId = others[0]?.id ?? 'elementalist';
    const playerLoadout = progression.characters[selectedChar].equipped;
    engine.setConfig(selectedChar, opponentId, difficulty, playerLoadout);
    if (engine.phase === 'TITLE') {
      engine.setArena(selectedArena);
    }
  }, [selectedChar, difficulty, progression, selectedArena]);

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
        } else if (showGuide) {
          setShowGuide(false);
        } else if (showArenaSelect) {
          setShowArenaSelect(false);
        } else if (showTournament && engine.phase === 'TITLE') {
          setShowTournament(false);
        } else if (pseudoFullscreen) {
          setPseudoFullscreen(false);
          setFullscreenNotice(null);
        } else if (menuView !== 'home' && engine.phase === 'TITLE') {
          setMenuView('home');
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
        if (mode === 'offline_ai' && !showTournament && !showArenaSelect) {
          if (menuView === 'home') {
            e.preventDefault();
            setMenuView('choose_character');
          } else if (menuView === 'choose_character') {
            e.preventDefault();
            const others = IMPLEMENTED_CHARACTER_LIST.filter((c) => c.id !== selectedChar);
            const opp = others[Math.floor(Math.random() * others.length)]?.id ?? 'elementalist';
            activeTournamentMatchRef.current = null;
            setIsTournamentBout(false);
            setTournamentResultInfo(null);
            setRewardSummary(null);
            setMenuView('home');
            engine.startMatch(
              selectedChar,
              opp,
              difficulty,
              progressionRef.current.characters[selectedChar].equipped,
              buildAiLoadout(opp, difficulty),
              selectedArena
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
  }, [
    difficulty,
    menuView,
    mode,
    pseudoFullscreen,
    selectedArena,
    selectedChar,
    showArenaSelect,
    showAudioSettings,
    showGuide,
    showTournament,
    syncPlayerMove,
    toggleFullscreen,
  ]);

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
    activeTournamentMatchRef.current = null;
    setIsTournamentBout(false);
    setTournamentResultInfo(null);
    setRewardSummary(null);
    setMenuView('home');
    engine.startMatch(
      selectedChar,
      opponentId,
      difficulty,
      progressionRef.current.characters[selectedChar].equipped,
      buildAiLoadout(opponentId, difficulty),
      selectedArena
    );
  };

  const handleRematch = () => {
    const engine = engineRef.current;
    if (!engine || engine.phase === 'COUNTDOWN') return;
    const pChar = hud.player.characterId;
    const oChar = hud.opponent.characterId;
    activeTournamentMatchRef.current = null;
    setIsTournamentBout(false);
    setTournamentResultInfo(null);
    setRewardSummary(null);
    engine.startMatch(
      pChar,
      oChar,
      difficulty,
      progressionRef.current.characters[pChar].equipped,
      buildAiLoadout(oChar, difficulty),
      selectedArena
    );
  };

  const startCurrentTournamentBout = (saveOverride?: TournamentSaveData) => {
    const engine = engineRef.current;
    if (!engine || engine.phase === 'COUNTDOWN') return;
    const currentSave = saveOverride ?? tournamentSaveRef.current;
    const run = currentSave.currentRun;
    if (!run || run.status !== 'active') return;
    const match = getPlayerCurrentMatch(run);
    const opp = getPlayerOpponent(run);
    if (!match || !opp) return;

    activeTournamentMatchRef.current = {
      runId: run.id,
      matchId: match.id,
      round: match.round,
      arenaId: match.arenaId,
    };
    setIsTournamentBout(true);
    setTournamentResultInfo(null);
    setRewardSummary(null);
    setShowTournament(false);
    setShowArenaSelect(false);
    setMenuView('home');
    setSelectedArena(match.arenaId);
    engine.startMatch(
      run.playerHero,
      opp.heroId,
      match.difficulty,
      progressionRef.current.characters[run.playerHero].equipped,
      buildAiLoadout(opp.heroId, match.difficulty),
      match.arenaId
    );
  };

  const handleStartNewTournament = (
    heroId: CharacterId,
    arenaId: ArenaId,
    randomRotation: boolean
  ) => {
    const run = createNewTournamentRun(heroId, arenaId, randomRotation);
    const nextSave: TournamentSaveData = {
      ...tournamentSaveRef.current,
      currentRun: run,
    };
    saveTournamentSave(nextSave);
    tournamentSaveRef.current = nextSave;
    setTournamentSave(nextSave);
    setSelectedChar(heroId);
    setSelectedArena(arenaId);
    setArenaRandomRotation(randomRotation);
  };

  const handleReplayTournament = () => {
    const prevRun = tournamentSaveRef.current.currentRun;
    if (!prevRun) return;
    const replayRun = createReplayRun(prevRun);
    const nextSave: TournamentSaveData = {
      ...tournamentSaveRef.current,
      currentRun: replayRun,
    };
    saveTournamentSave(nextSave);
    tournamentSaveRef.current = nextSave;
    setTournamentSave(nextSave);
  };

  const handleEquipTournamentTitle = (title: string | null) => {
    const nextSave = equipTournamentTitle(tournamentSaveRef.current, title);
    tournamentSaveRef.current = nextSave;
    setTournamentSave(nextSave);
  };

  const handleExitToBracket = () => {
    activeTournamentMatchRef.current = null;
    setIsTournamentBout(false);
    setTournamentResultInfo(null);
    setMenuView('home');
    engineRef.current?.returnToTitle();
    setShowTournament(true);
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

  const titlePreviewExpanded = isTitle && isFullscreen && menuView === 'home';

  return (
    <div
      ref={appRootRef}
      className={`${
        pseudoFullscreen ? 'fixed inset-0 z-[80]' : 'relative'
      } w-screen h-[100dvh] flex flex-row overflow-hidden bg-white text-black select-none touch-none`}
    >
      {/* LEFT 2/3 (or 100% during fullscreen title preview): 3D-style fighting battlefield */}
      <div className={`relative h-full bg-white overflow-hidden ${titlePreviewExpanded ? 'w-full' : 'w-2/3'}`}>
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

        {/* Floating compact controls when Title Screen is in fullscreen preview */}
        {titlePreviewExpanded && (
          <div className="pointer-events-auto absolute top-3 right-3 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                engineRef.current?.audio.playButtonClick();
                setMenuView('choose_character');
              }}
              className="ink-btn-solid px-3 py-1.5 font-display text-xs tracking-wider flex items-center gap-1.5 cursor-pointer"
              style={{ boxShadow: '2px 2px 0px #000000' }}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>PLAY</span>
            </button>
            <button
              type="button"
              onClick={() => {
                engineRef.current?.audio.playButtonClick();
                setShowAudioSettings(true);
              }}
              aria-label="Audio settings"
              className="ink-btn w-8 h-8 flex items-center justify-center cursor-pointer"
              style={{ boxShadow: '2px 2px 0px #000000' }}
            >
              {audioSettings.muted ? (
                <VolumeX className="w-3.5 h-3.5 stroke-[2.5]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                toggleFullscreen();
                engineRef.current?.audio.playButtonClick();
              }}
              aria-label="Exit fullscreen"
              className="ink-btn px-2.5 h-8 flex items-center gap-1 text-[11px] font-bold cursor-pointer"
              style={{ boxShadow: '2px 2px 0px #000000' }}
            >
              <Minimize2 className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Exit</span>
            </button>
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
      {!titlePreviewExpanded && (
      <div className="w-1/3 h-full bg-white overflow-hidden flex flex-col">
        {isTitle ? (
          <TitleScreen
            mode={mode}
            onModeChange={setMode}
            selectedChar={selectedChar}
            progression={progression}
            onOpenPlay={() => setMenuView('choose_character')}
            onOpenTournament={() => setShowTournament(true)}
            hasActiveTournament={tournamentSave.currentRun?.status === 'active'}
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
      )}

      {/* Overlays */}
      {hud.phase === 'PAUSED' && (
        <PauseOverlay
          isTournament={isTournamentBout}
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
            if (isTournamentBout) {
              handleExitToBracket();
            } else {
              setMenuView('home');
              engineRef.current?.returnToTitle();
            }
          }}
        />
      )}

      {(hud.phase === 'VICTORY' || hud.phase === 'DEFEAT') && hud.showResultOverlay !== false && (
        <MatchResultOverlay
          hud={hud}
          rewardSummary={rewardSummary}
          tournamentInfo={tournamentResultInfo}
          onTournamentNext={() => {
            engineRef.current?.audio.playButtonClick();
            startCurrentTournamentBout();
          }}
          onTournamentBracket={() => {
            engineRef.current?.audio.playButtonClick();
            handleExitToBracket();
          }}
          onRematch={() => {
            engineRef.current?.audio.playButtonClick();
            handleRematch();
          }}
          onMenu={() => {
            engineRef.current?.audio.playButtonClick();
            activeTournamentMatchRef.current = null;
            setIsTournamentBout(false);
            setTournamentResultInfo(null);
            setMenuView('home');
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {isTitle && menuView !== 'home' && !showTournament && (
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
          selectedArenaName={getArenaDef(selectedArena).name}
          onOpenArenaSelect={() => {
            setArenaSelectMode('match');
            setShowArenaSelect(true);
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

      {isTitle && showTournament && (
        <TournamentScreen
          tournamentSave={tournamentSave}
          progression={progression}
          selectedHero={selectedChar}
          onSelectHero={setSelectedChar}
          selectedArena={selectedArena}
          onOpenArenaSelect={() => {
            setArenaSelectMode('tournament');
            setShowArenaSelect(true);
          }}
          randomRotation={arenaRandomRotation}
          onRandomRotationChange={setArenaRandomRotation}
          onStartNewTournament={handleStartNewTournament}
          onContinueMatch={() => startCurrentTournamentBout()}
          onReplayTournament={handleReplayTournament}
          onEquipTitle={handleEquipTournamentTitle}
          onBack={() => setShowTournament(false)}
          onUiSound={(kind) => {
            const a = engineRef.current?.audio;
            if (!a) return;
            if (kind === 'char') a.playCharacterSelect();
            else if (kind === 'select') a.playButtonSelect();
            else a.playButtonClick();
          }}
        />
      )}

      {showArenaSelect && (
        <ArenaSelectScreen
          selectedArena={selectedArena}
          onSelectArena={setSelectedArena}
          onBack={() => setShowArenaSelect(false)}
          onConfirm={(id, rot) => {
            setSelectedArena(id);
            if (arenaSelectMode === 'tournament') setArenaRandomRotation(rot);
            setShowArenaSelect(false);
          }}
          confirmLabel={arenaSelectMode === 'tournament' ? 'Use for Tournament' : 'Select Battleground'}
          showRotationToggle={arenaSelectMode === 'tournament'}
          randomRotation={arenaRandomRotation}
          onRandomRotationChange={setArenaRandomRotation}
          onUiSound={(kind) => {
            const a = engineRef.current?.audio;
            if (!a) return;
            if (kind === 'select') a.playButtonSelect();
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
          className="pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 z-[90] max-w-[94vw] bg-white text-black border-2 border-black px-3 py-2 flex items-center gap-2 text-[11px] font-bold"
          style={{ boxShadow: '3px 3px 0px #000000' }}
        >
          <span className="leading-snug">{fullscreenNotice.message}</span>
          {fullscreenNotice.showOpenTab && (
            <>
              <a
                href={typeof window !== 'undefined' ? window.location.href : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-btn-solid shrink-0 px-2 py-1 text-[10px] font-mono-num uppercase tracking-wider whitespace-nowrap"
              >
                Open Tab
              </a>
              <button
                type="button"
                onClick={() => {
                  if (typeof window === 'undefined') return;
                  navigator.clipboard?.writeText(window.location.href).then(() => {
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 1800);
                  }).catch(() => {});
                }}
                className="ink-btn shrink-0 px-2 py-1 text-[10px] font-mono-num uppercase tracking-wider whitespace-nowrap cursor-pointer"
              >
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </>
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
