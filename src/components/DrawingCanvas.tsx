import React, { useEffect, useRef, useState } from 'react';
import { CHARACTERS, getEffectiveSkillInk } from '../game/characters';
import { analyzeCharacterSkill, RecognitionAnalysis } from '../game/patternRecognizer';
import { CharacterId, DrawLaunchPayload, HudSkillSnapshot, SkillDef, SkillSlotId, Vec2 } from '../game/types';

interface DrawingCanvasProps {
  characterId: CharacterId;
  availableInk: number;
  getLiveInk: () => number;
  inkCostMultiplier: number;
  skillCooldowns?: Record<SkillSlotId, number>;
  equippedSkills?: HudSkillSnapshot[];
  disabled?: boolean;
  onLaunch: (payload: DrawLaunchPayload) => void;
  onPreviewChange?: (rawPoints: Vec2[], canvasWidth: number, canvasHeight: number) => void;
  onCancel?: () => void;
  cancelRef?: React.MutableRefObject<(() => boolean) | null>;
  onScratch?: (speedFactor: number) => void;
  onDrawStart?: () => void;
  onLowInk?: () => void;
}

const INK_PER_CANONICAL_UNIT = 31; // 1.0 full canvas width stroke ≈ 31 ink

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  characterId,
  availableInk,
  getLiveInk,
  inkCostMultiplier,
  skillCooldowns,
  equippedSkills,
  disabled = false,
  onLaunch,
  onPreviewChange,
  onCancel,
  cancelRef,
  onScratch,
  onDrawStart,
  onLowInk,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const pointsRef = useRef<Vec2[]>([]);
  const lengthPxRef = useRef<number>(0);
  const inkBudgetAtStartRef = useRef<number>(0);
  const capHitRef = useRef<boolean>(false);
  const strokeFinishedRef = useRef<boolean>(false);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 300, h: 300 });

  const [isDrawing, setIsDrawing] = useState(false);
  const [liveCost, setLiveCost] = useState(0);
  const [cappedFlash, setCappedFlash] = useState(false);
  const [analysis, setAnalysis] = useState<RecognitionAnalysis>({
    best: null,
    ambiguous: false,
    confidence: 0,
  });
  const matchedSkill: SkillDef | null = analysis.best?.skill ?? null;

  const charDef = CHARACTERS[characterId];
  const activeSkills: ReadonlyArray<SkillDef> =
    equippedSkills && equippedSkills.length === 3
      ? equippedSkills.map((es, i) => ({
          ...charDef.skills[i],
          id: es.id,
          name: es.name,
          shortName: es.shortName,
          pattern: es.pattern,
          patternLabel: es.patternLabel,
          patternHint: es.patternHint,
          patternSvgPath: es.patternSvgPath,
          minInk: es.minInk,
          cooldown: es.cooldownMax,
        }))
      : charDef.skills;

  const computeCost = (lenPx: number): number => {
    const canon = Math.max(120, Math.min(sizeRef.current.w, sizeRef.current.h));
    const raw = (lenPx / canon) * INK_PER_CANONICAL_UNIT * inkCostMultiplier;
    return Math.round(raw);
  };

  const renderStroke = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h } = sizeRef.current;
    ctx.clearRect(0, 0, w, h);

    // Subtle sketchbook drafting crosshair guidelines
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 10);
    ctx.lineTo(w * 0.5, h - 10);
    ctx.moveTo(10, h * 0.5);
    ctx.lineTo(w - 10, h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small corner registration marks
    const m = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, 6 + m); ctx.lineTo(6, 6); ctx.lineTo(6 + m, 6);
    ctx.moveTo(w - 6 - m, 6); ctx.lineTo(w - 6, 6); ctx.lineTo(w - 6, 6 + m);
    ctx.moveTo(6, h - 6 - m); ctx.lineTo(6, h - 6); ctx.lineTo(6 + m, h - 6);
    ctx.moveTo(w - 6 - m, h - 6); ctx.lineTo(w - 6, h - 6); ctx.lineTo(w - 6, h - 6 - m);
    ctx.stroke();
    ctx.restore();

    const pts = pointsRef.current;
    if (pts.length === 0) return;

    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const liveAnalysis =
      pts.length >= 7 ? analyzeCharacterSkill(pts, activeSkills) : null;
    const matched = liveAnalysis?.best?.skill ?? null;

    // Double ink echo highlight if active stroke currently matches character special pattern
    if (matched) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.lineWidth = matched ? 5.5 : 4.2;
    if (pts.length === 1) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(80, Math.floor(rect.width));
      const h = Math.max(80, Math.floor(rect.height));
      sizeRef.current = { w, h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      renderStroke();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterId]);

  const clearStrokeLocal = () => {
    pointerIdRef.current = null;
    pointsRef.current = [];
    lengthPxRef.current = 0;
    capHitRef.current = false;
    setIsDrawing(false);
    setLiveCost(0);
    setAnalysis({ best: null, ambiguous: false, confidence: 0 });
    renderStroke();
  };

  const cancelActiveStroke = (): boolean => {
    if (pointerIdRef.current === null && pointsRef.current.length === 0) return false;
    clearStrokeLocal();
    onCancel?.();
    return true;
  };

  useEffect(() => {
    if (!cancelRef) return;
    cancelRef.current = cancelActiveStroke;
    return () => {
      cancelRef.current = null;
    };
  });

  useEffect(() => {
    if (disabled && (pointerIdRef.current !== null || pointsRef.current.length > 0)) {
      cancelActiveStroke();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>): Vec2 => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) {
      e.preventDefault();
      cancelActiveStroke();
      return;
    }
    if (disabled || pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();

    const currentInk = getLiveInk();
    if (currentInk < 4) {
      setCappedFlash(true);
      onLowInk?.();
      setTimeout(() => setCappedFlash(false), 180);
      return;
    }

    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toLocal(e);
    pointsRef.current = [p];
    lengthPxRef.current = 0;
    inkBudgetAtStartRef.current = currentInk;
    capHitRef.current = false;
    strokeFinishedRef.current = false;
    setIsDrawing(true);
    setLiveCost(4);
    setAnalysis({ best: null, ambiguous: false, confidence: 0 });
    onDrawStart?.();
    onPreviewChange?.(pointsRef.current.slice(), sizeRef.current.w, sizeRef.current.h);
    renderStroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    const pts = pointsRef.current;
    if (pts.length === 0) return;

    const next = toLocal(e);
    const prev = pts[pts.length - 1];
    const segLen = Math.hypot(next.x - prev.x, next.y - prev.y);
    if (segLen < 2.2) return;

    // Strictly cap drawing length against available ink!
    const canon = Math.max(120, Math.min(sizeRef.current.w, sizeRef.current.h));
    const inkBudget = Math.max(inkBudgetAtStartRef.current, getLiveInk());
    const maxAllowedPx = (inkBudget / (INK_PER_CANONICAL_UNIT * inkCostMultiplier)) * canon;

    if (lengthPxRef.current >= maxAllowedPx) {
      if (!capHitRef.current) {
        capHitRef.current = true;
        setCappedFlash(true);
        onLowInk?.();
        setTimeout(() => setCappedFlash(false), 180);
      }
      return;
    }

    let addPt = next;
    let addedLen = segLen;
    if (lengthPxRef.current + segLen > maxAllowedPx) {
      const remain = Math.max(0, maxAllowedPx - lengthPxRef.current);
      const t = remain / segLen;
      addPt = {
        x: prev.x + (next.x - prev.x) * t,
        y: prev.y + (next.y - prev.y) * t,
      };
      addedLen = remain;
      capHitRef.current = true;
      setCappedFlash(true);
      setTimeout(() => setCappedFlash(false), 180);
    }

    pts.push(addPt);
    lengthPxRef.current += addedLen;

    const estCost = Math.max(4, Math.min(Math.floor(inkBudget), computeCost(lengthPxRef.current)));
    setLiveCost(estCost);
    setAnalysis(
      pts.length >= 7
        ? analyzeCharacterSkill(pts, activeSkills)
        : { best: null, ambiguous: false, confidence: 0 }
    );
    onPreviewChange?.(pts.slice(), sizeRef.current.w, sizeRef.current.h);
    onScratch?.(segLen / 16);
    renderStroke();
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    cancelActiveStroke();
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId || strokeFinishedRef.current) return;
    strokeFinishedRef.current = true;
    e.preventDefault();
    e.stopPropagation();

    const pts = pointsRef.current.slice();
    const lenPx = lengthPxRef.current;

    // Immediately clear local canvas upon release (engine removes preview & triggers push animation on launch)
    clearStrokeLocal();

    if (pts.length >= 2 && lenPx >= 6 && !disabled) {
      const currentInk = getLiveInk();
      const finalCost = Math.max(4, Math.min(Math.floor(currentInk), computeCost(lenPx)));
      if (currentInk >= 4) {
        onLaunch({
          rawPoints: pts,
          canvasWidth: sizeRef.current.w,
          canvasHeight: sizeRef.current.h,
          inkCost: finalCost,
        });
        return;
      }
    } else if (pts.length === 1 && !disabled) {
      // Quick tiny tap creates a minimal dart so responsiveness never feels broken
      const currentInk = getLiveInk();
      if (currentInk >= 4) {
        onLaunch({
          rawPoints: [
            { x: pts[0].x - 10, y: pts[0].y },
            { x: pts[0].x + 10, y: pts[0].y },
          ],
          canvasWidth: sizeRef.current.w,
          canvasHeight: sizeRef.current.h,
          inkCost: 4,
        });
        return;
      }
    }
    onCancel?.();
  };

  const lowInk = availableInk < 4;

  return (
    <div
      className={`relative flex-1 w-full min-h-0 bg-white border-2 border-black overflow-hidden transition-transform ${
        cappedFlash ? 'animate-ink-shake' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(e) => {
          e.preventDefault();
          cancelActiveStroke();
        }}
        aria-label="Spell Drawing Canvas"
        className={`w-full h-full block touch-none select-none ${
          disabled || lowInk ? 'cursor-not-allowed' : 'cursor-crosshair'
        }`}
      />

      {/* Quiet center prompt when idle & empty */}
      {!isDrawing && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center px-3">
          {lowInk ? (
            <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
              Low Ink
            </span>
          ) : (
            <>
              <span className="font-display text-sm text-black/45">Draw to Cast</span>
              <span className="text-[11px] text-black/35 leading-tight">
                Lift finger to launch
              </span>
            </>
          )}
        </div>
      )}

      {/* Live ink cost & matched skill readout while drawing */}
      {isDrawing && (
        <>
          <div className="pointer-events-none absolute top-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono-num font-bold">
            <span>COST {liveCost}</span>
            {matchedSkill ? (
              (() => {
                const eqInfo = equippedSkills?.find((s) => s.slot === matchedSkill.slot);
                const cd = eqInfo?.cooldown ?? skillCooldowns?.[matchedSkill.slot] ?? 0;
                const reqInk = eqInfo?.minInk ?? getEffectiveSkillInk(characterId, matchedSkill.minInk);
                const dispName = eqInfo?.name ?? matchedSkill.name;
                const dispShort = eqInfo?.shortName ?? matchedSkill.shortName;
                if (eqInfo?.planned) {
                  return (
                    <span className="border border-dashed border-black bg-white px-1.5 py-0.5 text-[9px] tracking-wide">
                      FREEHAND · PLANNED
                    </span>
                  );
                }
                if (cd > 0) {
                  return (
                    <span className="border border-black bg-white px-1.5 py-0.5 text-[9.5px]">
                      {dispShort.toUpperCase()} ({cd.toFixed(1)}s)
                    </span>
                  );
                }
                if (availableInk < reqInk) {
                  return (
                    <span className="border border-black bg-white px-1.5 py-0.5 text-[9.5px]">
                      NEED {reqInk} INK
                    </span>
                  );
                }
                return (
                  <span className="bg-black text-white px-1.5 py-0.5 text-[10px] tracking-wide">
                    {dispName.toUpperCase()}
                  </span>
                );
              })()
            ) : analysis.ambiguous && analysis.candidateName ? (
              <span className="border border-dashed border-black bg-white/95 px-1.5 py-0.5 text-[9.5px] tracking-wide">
                {analysis.candidateName.toUpperCase()}?
              </span>
            ) : capHitRef.current ? (
              <span className="underline">MAX INK</span>
            ) : (
              <span>PWR {liveCost}</span>
            )}
          </div>

          {/* Multitouch-safe Cancel button (finger 2 taps to cancel without spending ink) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              cancelActiveStroke();
            }}
            aria-label="Cancel drawing"
            className="pointer-events-auto absolute bottom-2 right-2 border-2 border-black bg-white text-black hover:bg-black hover:text-white px-2 py-1 text-[10px] font-mono-num font-bold tracking-wider uppercase cursor-pointer"
            style={{ boxShadow: '1.5px 1.5px 0px #000000' }}
          >
            Cancel
          </button>
        </>
      )}
    </div>
  );
};
