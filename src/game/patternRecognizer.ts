import { SkillDef, SpecialPatternId, Vec2 } from './types';

export interface SkillRecognitionMatch {
  skill: SkillDef;
  pattern: SpecialPatternId;
  confidence: number; // 0..1
  threshold: number;
  margin: number;
}

export interface RecognitionAnalysis {
  best: SkillRecognitionMatch | null;
  ambiguous: boolean;
  candidateName?: string;
  confidence: number;
}

const PATTERN_THRESHOLDS: Record<SpecialPatternId, number> = {
  circle: 0.62,
  box: 0.62,
  diamond: 0.64,
  triangle: 0.62,
  zslash: 0.62,
  vshape: 0.64,
  caret: 0.64,
  spiral: 0.62,
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerpBand(val: number, idealLow: number, idealHigh: number, zeroLow: number, zeroHigh: number): number {
  if (val >= idealLow && val <= idealHigh) return 1;
  if (val < idealLow) return val <= zeroLow ? 0 : (val - zeroLow) / Math.max(1e-5, idealLow - zeroLow);
  return val >= zeroHigh ? 0 : (zeroHigh - val) / Math.max(1e-5, zeroHigh - idealHigh);
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pathLength(points: Vec2[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += dist(points[i - 1], points[i]);
  }
  return len;
}

function resample(points: Vec2[], targetCount: number): Vec2[] {
  const total = pathLength(points);
  if (total < 1e-4 || points.length < 2) return points.slice();
  const interval = total / (targetCount - 1);
  const out: Vec2[] = [points[0]];
  let accum = 0;
  const src = points.slice();

  for (let i = 1; i < src.length; i++) {
    const d = dist(src[i - 1], src[i]);
    if (d < 1e-6) continue;
    if (accum + d >= interval) {
      const t = (interval - accum) / d;
      const np = {
        x: src[i - 1].x + t * (src[i].x - src[i - 1].x),
        y: src[i - 1].y + t * (src[i].y - src[i - 1].y),
      };
      out.push(np);
      src.splice(i, 0, np);
      accum = 0;
      if (out.length >= targetCount) break;
    } else {
      accum += d;
    }
  }
  while (out.length < targetCount) {
    out.push(points[points.length - 1]);
  }
  return out.slice(0, targetCount);
}

/** Light smoothing suppresses touch jitter without erasing sharp corners */
function smoothPoints(pts: Vec2[]): Vec2[] {
  if (pts.length < 4) return pts.slice();
  const out: Vec2[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    out.push({
      x: pts[i - 1].x * 0.22 + pts[i].x * 0.56 + pts[i + 1].x * 0.22,
      y: pts[i - 1].y * 0.22 + pts[i].y * 0.56 + pts[i + 1].y * 0.22,
    });
  }
  out.push(pts[pts.length - 1]);
  return out;
}

interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  diag: number;
  cx: number;
  cy: number;
}

function bbox(points: Vec2[]): BBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const width = Math.max(1e-3, maxX - minX);
  const height = Math.max(1e-3, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    diag: Math.hypot(width, height),
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
  };
}

function perpendicularDist(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return dist(p, a);
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / Math.sqrt(lenSq);
}

function simplifyRDP(points: Vec2[], epsilon: number): Vec2[] {
  if (points.length <= 2) return points.slice();
  let maxD = 0;
  let index = 0;
  const end = points.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpendicularDist(points[i], points[0], points[end]);
    if (d > maxD) {
      maxD = d;
      index = i;
    }
  }
  if (maxD > epsilon) {
    const left = simplifyRDP(points.slice(0, index + 1), epsilon);
    const right = simplifyRDP(points.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [points[0], points[end]];
}

function turnAngle(a: Vec2, b: Vec2, c: Vec2): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const l1 = Math.hypot(v1x, v1y);
  const l2 = Math.hypot(v2x, v2y);
  if (l1 < 1e-5 || l2 < 1e-5) return Math.PI;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
  return Math.acos(cos);
}

function countSharpCorners(simplified: Vec2[], maxRad: number): number {
  let count = 0;
  for (let i = 1; i < simplified.length - 1; i++) {
    if (turnAngle(simplified[i - 1], simplified[i], simplified[i + 1]) < maxRad) count++;
  }
  return count;
}

function polygonArea(pts: Vec2[]): number {
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area2) * 0.5;
}

function getMaxSegmentDeviation(pts: Vec2[], from: number, to: number): number {
  if (to - from < 2) return 0;
  const a = pts[from];
  const b = pts[to];
  const segLen = Math.max(1e-3, dist(a, b));
  let maxD = 0;
  for (let i = from + 1; i < to; i++) {
    const d = perpendicularDist(pts[i], a, b);
    if (d > maxD) maxD = d;
  }
  return maxD / segLen;
}

/** Count distinct sharp directional bend peaks along a resampled stroke (independent of RDP closure quirks) */
function computeTurnPeaks(
  pts: Vec2[],
  isClosed: boolean
): {
  peakCount: number;
  maxDeflection: number;
  straightFraction: number;
} {
  const n = pts.length;
  const k = 4;
  const deflections: number[] = [];

  for (let i = 0; i < n; i++) {
    if (!isClosed && (i < k || i >= n - k)) continue;
    const prev = isClosed ? pts[(i - k + n) % n] : pts[i - k];
    const curr = pts[i];
    const next = isClosed ? pts[(i + k) % n] : pts[i + k];
    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 < 1e-4 || l2 < 1e-4) {
      deflections.push(0);
      continue;
    }
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
    deflections.push(Math.acos(cos)); // 0 = straight line, pi/2 = 90 deg corner, pi = reversal
  }

  if (deflections.length === 0) {
    return { peakCount: 0, maxDeflection: 0, straightFraction: 0 };
  }

  let maxDeflection = 0;
  let straightCount = 0;
  for (const d of deflections) {
    if (d > maxDeflection) maxDeflection = d;
    if (d < 0.34) straightCount++; // ~19 deg or flatter
  }
  const straightFraction = straightCount / deflections.length;

  // Find local maxima above 0.78 rad (~45 deg) separated by at least 4 samples
  const peakThreshold = 0.78;
  const minSep = 4;
  const candidates: Array<{ idx: number; val: number }> = [];
  for (let i = 0; i < deflections.length; i++) {
    const val = deflections[i];
    if (val < peakThreshold) continue;
    const prevVal =
      i > 0 ? deflections[i - 1] : isClosed ? deflections[deflections.length - 1] : -1;
    const nextVal =
      i < deflections.length - 1 ? deflections[i + 1] : isClosed ? deflections[0] : -1;
    if (val >= prevVal && val >= nextVal) {
      candidates.push({ idx: i, val });
    }
  }

  candidates.sort((a, b) => b.val - a.val);
  const kept: number[] = [];
  for (const c of candidates) {
    const tooClose = kept.some((kIdx) => {
      const diff = Math.abs(c.idx - kIdx);
      const wrapDiff = isClosed ? Math.min(diff, deflections.length - diff) : diff;
      return wrapDiff < minSep;
    });
    if (!tooClose) kept.push(c.idx);
  }

  return { peakCount: kept.length, maxDeflection, straightFraction };
}

/** Rotate points into their principal-axis frame so tilted ovals/circles score cleanly */
function getOrientedStats(pts: Vec2[]): {
  aspect: number;
  radialStdRel: number;
  radialRatio: number;
  meanR: number;
  orientedPeakCount: number;
  orientedStraightFraction: number;
} {
  const n = pts.length;
  let mx = 0;
  let my = 0;
  for (const p of pts) {
    mx += p.x;
    my += p.y;
  }
  mx /= n;
  my /= n;

  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (const p of pts) {
    const dx = p.x - mx;
    const dy = p.y - my;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }
  cxx /= n;
  cyy /= n;
  cxy /= n;

  const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  const ca = Math.cos(-angle);
  const sa = Math.sin(-angle);

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  const uv = pts.map((p) => {
    const dx = p.x - mx;
    const dy = p.y - my;
    const u = dx * ca - dy * sa;
    const v = dx * sa + dy * ca;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
    return { u, v };
  });

  const ru = Math.max(1e-3, (maxU - minU) * 0.5);
  const rv = Math.max(1e-3, (maxV - minV) * 0.5);
  const cu = (minU + maxU) * 0.5;
  const cv = (minV + maxV) * 0.5;
  const aspect = Math.min(ru, rv) / Math.max(ru, rv);

  const normPts: Vec2[] = uv.map((p) => ({ x: (p.u - cu) / ru, y: (p.v - cv) / rv }));
  const radii = normPts.map((p) => Math.hypot(p.x, p.y));
  const meanR = radii.reduce((s, r) => s + r, 0) / n;
  const variance = radii.reduce((s, r) => s + (r - meanR) ** 2, 0) / n;
  const radialStdRel = Math.sqrt(variance) / Math.max(1e-3, meanR);
  const radialRatio = Math.max(...radii) / Math.max(0.05, Math.min(...radii));
  const isClosed = dist(normPts[0], normPts[normPts.length - 1]) < 0.72;
  const orientPeaks = computeTurnPeaks(normPts, isClosed);

  return {
    aspect,
    radialStdRel,
    radialRatio,
    meanR,
    orientedPeakCount: orientPeaks.peakCount,
    orientedStraightFraction: orientPeaks.straightFraction,
  };
}

interface StrokeFeatures {
  pts: Vec2[];
  box: BBox;
  closedRatio: number;
  aspect: number;
  fillRatio: number;
  circularity: number;
  perimeter: number;
  totalSweep: number;
  sweepAbs: number;
  sweepMonotonicity: number;
  radialStdRel: number;
  radialRatio: number;
  meanR: number;
  orientedPeakCount: number;
  orientedStraightFraction: number;
  peakCount: number;
  maxDeflection: number;
  straightFraction: number;
  simpTight: Vec2[];
  simpLoose: Vec2[];
  sharpCornersTight: number;
  sharpCornersLoose: number;
  visitedCorners: number;
  cornerApproachAvg: number;
  visitedMidpoints: number;
  nearEdgeFraction: number;
  radialDelta: number;
  quarterRadialDelta: number;
  hasSpiralCoil: boolean;
}

function extractFeatures(rawPoints: Vec2[]): StrokeFeatures | null {
  if (rawPoints.length < 7) return null;
  const rawLen = pathLength(rawPoints);
  if (rawLen < 56) return null;
  const rawBox = bbox(rawPoints);
  if (rawBox.diag < 30) return null;

  // Normalize position & uniform scale, resample to 48 pts (speed invariant), lightly smooth jitter
  const scale = 100 / rawBox.diag;
  const normalized = rawPoints.map((p) => ({
    x: (p.x - rawBox.cx) * scale,
    y: (p.y - rawBox.cy) * scale,
  }));
  const pts = smoothPoints(resample(normalized, 48));
  const box = bbox(pts);

  const closedRatio = dist(pts[0], pts[pts.length - 1]) / box.diag;
  const aspect = Math.min(box.width, box.height) / Math.max(box.width, box.height);
  const area = polygonArea(pts);
  const fillRatio = area / Math.max(1e-3, box.width * box.height);
  const len = pathLength(pts);
  const perimeter = len + dist(pts[0], pts[pts.length - 1]);
  const circularity = (4 * Math.PI * area) / Math.max(1e-3, perimeter * perimeter);

  // Angular sweep & monotonicity around bbox center
  let totalSweep = 0;
  let posSteps = 0;
  let negSteps = 0;
  for (let i = 1; i < pts.length; i++) {
    const x1 = (pts[i - 1].x - box.cx) / (box.width * 0.5);
    const y1 = (pts[i - 1].y - box.cy) / (box.height * 0.5);
    const x2 = (pts[i].x - box.cx) / (box.width * 0.5);
    const y2 = (pts[i].y - box.cy) / (box.height * 0.5);
    let da = Math.atan2(y2, x2) - Math.atan2(y1, x1);
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    totalSweep += da;
    if (da > 0.015) posSteps++;
    else if (da < -0.015) negSteps++;
  }
  const sweepAbs = Math.abs(totalSweep);
  const sweepMonotonicity = Math.max(posSteps, negSteps) / Math.max(1, posSteps + negSteps);
  const orient = getOrientedStats(pts);
  const peaks = computeTurnPeaks(pts, closedRatio < 0.36);

  const simpTight = simplifyRDP(pts, box.diag * 0.085);
  const simpLoose = simplifyRDP(pts, box.diag * 0.115);
  const sharpCornersTight = countSharpCorners(simpTight, 1.9);
  const sharpCornersLoose = countSharpCorners(simpLoose, 1.95);

  // Tight corner tolerance distinguishes squares (minDist ~0.00-0.09) from circles (0.146) & diamonds (0.250)
  const cornerTol = box.diag * 0.135;
  const corners = [
    { x: box.minX, y: box.minY },
    { x: box.maxX, y: box.minY },
    { x: box.maxX, y: box.maxY },
    { x: box.minX, y: box.maxY },
  ];
  let visitedCorners = 0;
  let cornerDistSum = 0;
  for (const c of corners) {
    let minD = Infinity;
    for (const p of pts) {
      const d = dist(p, c);
      if (d < minD) minD = d;
    }
    cornerDistSum += minD / box.diag;
    if (minD < cornerTol) visitedCorners++;
  }
  const cornerApproachAvg = cornerDistSum / 4;

  const midTol = box.diag * 0.175;
  const mids = [
    { x: box.cx, y: box.minY },
    { x: box.maxX, y: box.cy },
    { x: box.cx, y: box.maxY },
    { x: box.minX, y: box.cy },
  ];
  let visitedMidpoints = 0;
  for (const m of mids) {
    if (pts.some((p) => dist(p, m) < midTol)) visitedMidpoints++;
  }

  const tolX = box.width * 0.1;
  const tolY = box.height * 0.1;
  let nearEdges = 0;
  for (const p of pts) {
    if (
      Math.abs(p.x - box.minX) < tolX ||
      Math.abs(p.x - box.maxX) < tolX ||
      Math.abs(p.y - box.minY) < tolY ||
      Math.abs(p.y - box.maxY) < tolY
    ) {
      nearEdges++;
    }
  }
  const nearEdgeFraction = nearEdges / pts.length;

  const rStart = Math.hypot((pts[0].x - box.cx) / (box.width * 0.5), (pts[0].y - box.cy) / (box.height * 0.5));
  const rEnd = Math.hypot(
    (pts[pts.length - 1].x - box.cx) / (box.width * 0.5),
    (pts[pts.length - 1].y - box.cy) / (box.height * 0.5)
  );
  const radialDelta = Math.abs(rEnd - rStart);
  const q = Math.max(1, Math.floor(pts.length / 4));
  const rQ1 = pts.slice(0, q).reduce((s, p) => s + dist(p, { x: box.cx, y: box.cy }), 0) / q;
  const rQ4 = pts.slice(pts.length - q).reduce((s, p) => s + dist(p, { x: box.cx, y: box.cy }), 0) / q;
  const quarterRadialDelta = Math.abs(rQ4 - rQ1) / box.diag;

  const hasSpiralCoil = sweepAbs >= Math.PI * 2.65 && (radialDelta >= 0.28 || quarterRadialDelta >= 0.11);

  return {
    pts,
    box,
    closedRatio,
    aspect,
    fillRatio,
    circularity,
    perimeter,
    totalSweep,
    sweepAbs,
    sweepMonotonicity,
    radialStdRel: orient.radialStdRel,
    radialRatio: orient.radialRatio,
    meanR: orient.meanR,
    orientedPeakCount: orient.orientedPeakCount,
    orientedStraightFraction: orient.orientedStraightFraction,
    peakCount: peaks.peakCount,
    maxDeflection: peaks.maxDeflection,
    straightFraction: peaks.straightFraction,
    simpTight,
    simpLoose,
    sharpCornersTight,
    sharpCornersLoose,
    visitedCorners,
    cornerApproachAvg,
    visitedMidpoints,
    nearEdgeFraction,
    radialDelta,
    quarterRadialDelta,
    hasSpiralCoil,
  };
}

function scoreCircle(f: StrokeFeatures): number {
  // Hard gates against spirals, tiny arcs, lines, and open zig-zags
  if (f.hasSpiralCoil) return 0;
  if (f.sweepAbs < Math.PI * 1.18 || f.sweepAbs > Math.PI * 2.85) return 0;
  if (f.closedRatio > 0.64) return 0;
  if (f.aspect < 0.36 || f.sweepMonotonicity < 0.72) return 0;
  // Reject clear polygons (squares, diamonds, triangles) via local curvature peaks & straight sides
  if (f.orientedPeakCount >= 3 && f.orientedStraightFraction > 0.35) return 0;
  if (f.visitedCorners >= 3 && f.cornerApproachAvg < 0.1 && f.fillRatio > 0.85) return 0;
  if (f.peakCount >= 3 && f.fillRatio < 0.62) return 0;

  const sSweep = lerpBand(f.sweepAbs, Math.PI * 1.6, Math.PI * 2.35, Math.PI * 1.12, Math.PI * 2.88);
  const sClose = lerpBand(f.closedRatio, 0, 0.34, -0.05, 0.66);
  const sRadial = lerpBand(f.radialStdRel, 0, 0.13, -0.01, 0.34);
  const sRatio = lerpBand(f.radialRatio, 1, 1.38, 0.8, 2.3);
  const sAspect = lerpBand(f.aspect, 0.62, 1.0, 0.34, 1.05);
  const sMono = lerpBand(f.sweepMonotonicity, 0.88, 1.0, 0.68, 1.05);
  const sCirc = lerpBand(f.circularity, 0.74, 1.05, 0.42, 1.25);
  // True circles/ovals stay smoothly curved (few straight flat sides, few sharp oriented peaks)
  const sSmooth =
    f.orientedPeakCount === 0
      ? 1
      : f.orientedPeakCount === 1
        ? 0.82
        : f.orientedPeakCount === 2
          ? 0.55
          : 0.15;

  const polyPenalty =
    (f.visitedCorners >= 3 && f.cornerApproachAvg < 0.115 ? 0.25 : 0) +
    (f.orientedStraightFraction > 0.32 ? 0.22 : 0);

  const raw =
    sSweep * 0.2 +
    sClose * 0.14 +
    sRadial * 0.2 +
    sRatio * 0.08 +
    sAspect * 0.06 +
    sMono * 0.08 +
    sCirc * 0.1 +
    sSmooth * 0.14 -
    polyPenalty;
  return clamp01(raw);
}

function scoreBox(f: StrokeFeatures): number {
  if (f.closedRatio > 0.48) return 0;
  if (f.aspect < 0.3) return 0;
  if (f.visitedCorners < 3) return 0;
  if (f.fillRatio < 0.68) return 0;
  // Require real box corner proximity so smooth circles/ovals cannot falsely trigger Box
  if (f.cornerApproachAvg > 0.125) return 0;

  const sClose = lerpBand(f.closedRatio, 0, 0.28, -0.05, 0.5);
  const sEdge = lerpBand(f.nearEdgeFraction, 0.86, 1.0, 0.66, 1.05);
  const sFill = lerpBand(f.fillRatio, 0.84, 1.0, 0.66, 1.15);
  const sCorners = f.visitedCorners === 4 ? 1 : 0.62;
  const sApproach = lerpBand(f.cornerApproachAvg, 0, 0.075, -0.01, 0.13);
  const sPeaks = lerpBand(Math.max(f.peakCount, f.orientedPeakCount), 3, 4.5, 1.5, 6.2);
  const sStraight = lerpBand(f.straightFraction, 0.45, 1.0, 0.15, 1.05);

  // Differentiate sharply from smooth circles/ovals
  const circlePenalty = f.orientedPeakCount <= 1 && f.orientedStraightFraction < 0.2 ? 0.42 : 0;
  return clamp01(
    sClose * 0.14 +
      sEdge * 0.16 +
      sFill * 0.16 +
      sCorners * 0.16 +
      sApproach * 0.14 +
      sPeaks * 0.12 +
      sStraight * 0.12 -
      circlePenalty
  );
}

function scoreDiamond(f: StrokeFeatures): number {
  if (f.closedRatio > 0.48) return 0;
  if (f.aspect < 0.36) return 0;
  if (f.visitedMidpoints < 3) return 0;
  if (f.visitedCorners >= 2) return 0;
  if (f.fillRatio < 0.28 || f.fillRatio > 0.68) return 0;

  const sClose = lerpBand(f.closedRatio, 0, 0.28, -0.05, 0.5);
  const sMids = f.visitedMidpoints === 4 ? 1 : 0.55;
  const sNoCorners = f.visitedCorners === 0 ? 1 : 0.35;
  const sFill = lerpBand(f.fillRatio, 0.42, 0.58, 0.26, 0.7);
  const sPeaks = lerpBand(Math.max(f.peakCount, f.orientedPeakCount), 3, 4.5, 1.8, 6.2);
  const sStraight = lerpBand(f.straightFraction, 0.42, 1.0, 0.12, 1.05);
  const sAspect = lerpBand(f.aspect, 0.55, 1.0, 0.34, 1.05);

  // Differentiate from smooth circle
  const circlePenalty = f.orientedPeakCount <= 1 && f.radialStdRel < 0.14 ? 0.38 : 0;
  return clamp01(
    sClose * 0.14 +
      sMids * 0.22 +
      sNoCorners * 0.16 +
      sFill * 0.16 +
      sPeaks * 0.14 +
      sStraight * 0.12 +
      sAspect * 0.06 -
      circlePenalty
  );
}

function scoreTriangle(f: StrokeFeatures): number {
  if (f.closedRatio > 0.48) return 0;
  if (f.aspect < 0.3) return 0;
  if (f.visitedCorners >= 4) return 0;
  if (f.fillRatio < 0.22 || f.fillRatio > 0.7) return 0;

  const s = f.simpLoose;
  if (s.length < 3 || s.length > 6) return 0;

  let angScore = 0.55;
  if (s.length === 4 || s.length === 5) {
    const verts = s.slice(0, 3);
    const a0 = turnAngle(verts[2], verts[0], verts[1]);
    const a1 = turnAngle(verts[0], verts[1], verts[2]);
    const a2 = turnAngle(verts[1], verts[2], verts[0]);
    const sum = a0 + a1 + a2;
    angScore =
      lerpBand(sum, Math.PI * 0.85, Math.PI * 1.15, Math.PI * 0.55, Math.PI * 1.48) *
      (Math.max(a0, a1, a2) < 2.35 ? 1 : 0.4);
  }

  const sClose = lerpBand(f.closedRatio, 0, 0.28, -0.05, 0.5);
  const sVerts = s.length === 4 ? 1 : s.length === 5 ? 0.72 : 0.45;
  const sFill = lerpBand(f.fillRatio, 0.38, 0.56, 0.2, 0.72);
  const sPeaks = lerpBand(Math.max(f.peakCount, f.orientedPeakCount), 2.5, 3.6, 1.2, 5.2);
  const sStraight = lerpBand(f.straightFraction, 0.4, 1.0, 0.12, 1.05);

  // Separate cleanly from diamond (4 midpoints + 0 corners) and circle (smooth)
  const diamondPenalty = f.visitedMidpoints === 4 && f.visitedCorners === 0 && f.simpTight.length >= 5 ? 0.28 : 0;
  const circlePenalty = f.orientedPeakCount <= 1 && f.radialStdRel < 0.16 ? 0.42 : 0;

  return clamp01(
    sClose * 0.14 +
      sVerts * 0.18 +
      sFill * 0.18 +
      sPeaks * 0.18 +
      angScore * 0.18 +
      sStraight * 0.14 -
      diamondPenalty -
      circlePenalty
  );
}

function scoreZSlash(f: StrokeFeatures): number {
  if (f.closedRatio < 0.32) return 0;
  if (f.aspect < 0.24) return 0;

  const s = f.simpTight.length >= 4 && f.simpTight.length <= 6 ? f.simpTight : f.simpLoose;
  if (s.length < 4 || s.length > 6) return 0;

  const turnAngles: number[] = [];
  const turnSigns: number[] = [];
  for (let i = 1; i < s.length - 1; i++) {
    const a = s[i - 1];
    const b = s[i];
    const c = s[i + 1];
    const ang = turnAngle(a, b, c);
    if (ang < 1.95 && ang > 0.1) {
      turnAngles.push(ang);
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(cross) > 1e-3) turnSigns.push(Math.sign(cross));
    }
  }

  let hasSignFlip = false;
  for (let i = 1; i < turnSigns.length; i++) {
    if (turnSigns[i] !== turnSigns[i - 1]) {
      hasSignFlip = true;
      break;
    }
  }
  if (!hasSignFlip || turnAngles.length < 2) return 0;

  const sOpen = lerpBand(f.closedRatio, 0.55, 1.4, 0.3, 2.0);
  const sVerts = s.length === 4 ? 1 : s.length === 5 ? 0.85 : 0.62;
  const sSharp = lerpBand(turnAngles.length, 2, 2.5, 1.4, 4.2);
  const sAspect = lerpBand(f.aspect, 0.45, 1.0, 0.22, 1.05);
  const sNonLoop = f.sweepAbs < Math.PI * 1.35 ? 1 : 0.3;
  return clamp01(sOpen * 0.22 + sVerts * 0.26 + sSharp * 0.22 + sAspect * 0.1 + sNonLoop * 0.2);
}

function scoreVOrCaret(f: StrokeFeatures, expectDownwardV: boolean): number {
  if (f.closedRatio < 0.32) return 0;
  if (f.aspect < 0.28) return 0;

  // Require the stroke to simplify cleanly into 2 arms meeting at a sharp apex
  const s = f.simpLoose.length === 3 ? f.simpLoose : f.simpTight.length === 3 ? f.simpTight : null;
  if (!s) return 0;

  const pts = f.pts;
  const start = pts[0];
  const end = pts[pts.length - 1];

  // Locate exact apex point on the resampled curve furthest from the start->end chord
  let apexIdx = -1;
  let maxChordDist = 0;
  for (let i = 4; i < pts.length - 4; i++) {
    const d = perpendicularDist(pts[i], start, end);
    if (d > maxChordDist) {
      maxChordDist = d;
      apexIdx = i;
    }
  }
  if (apexIdx < 0) return 0;
  const mid = pts[apexIdx];

  const ang = turnAngle(start, mid, end);
  if (ang > 2.15 || ang < 0.18) return 0;

  // Reject smooth curved arcs (U-shapes / C-shapes / semi-circles) via arm straightness
  const dev1 = getMaxSegmentDeviation(pts, 0, apexIdx);
  const dev2 = getMaxSegmentDeviation(pts, apexIdx, pts.length - 1);
  const maxArmDev = Math.max(dev1, dev2);
  if (maxArmDev > 0.135) return 0;

  const endMidY = (start.y + end.y) * 0.5;
  const endMidX = (start.x + end.x) * 0.5;
  const dy = mid.y - endMidY;
  const dx = mid.x - endMidX;
  const armLen = Math.max(1e-3, Math.hypot(dx, dy));

  // Allow up to ~38° tilt while keeping downward V strictly distinct from upward ∧
  const verticalDir = expectDownwardV ? dy / armLen : -dy / armLen;
  if (verticalDir < 0.68) return 0;

  const horizSpan = Math.hypot(end.x - start.x, end.y - start.y) / f.box.diag;
  const l1 = dist(start, mid);
  const l2 = dist(mid, end);
  const armBalance = Math.min(l1, l2) / Math.max(1e-3, Math.max(l1, l2));

  const sOpen = lerpBand(f.closedRatio, 0.55, 1.4, 0.3, 2.0);
  const sAngle = lerpBand(ang, 0.45, 1.55, 0.15, 2.2);
  const sDir = lerpBand(verticalDir, 0.88, 1.0, 0.66, 1.05);
  const sSpan = lerpBand(horizSpan, 0.58, 1.0, 0.34, 1.2);
  const sBal = lerpBand(armBalance, 0.62, 1.0, 0.32, 1.05);
  const sStraight = lerpBand(maxArmDev, 0, 0.065, -0.01, 0.14);
  return clamp01(
    sOpen * 0.14 + sAngle * 0.2 + sDir * 0.22 + sSpan * 0.14 + sBal * 0.12 + sStraight * 0.18
  );
}

function scoreSpiral(f: StrokeFeatures): number {
  if (f.aspect < 0.38) return 0;
  if (f.sweepAbs < Math.PI * 2.55) return 0; // needs > ~1.28 rotations
  if (f.sweepMonotonicity < 0.78) return 0;
  if (f.radialDelta < 0.24 && f.quarterRadialDelta < 0.1) return 0;

  const sSweep = lerpBand(f.sweepAbs, Math.PI * 3.1, Math.PI * 8.0, Math.PI * 2.5, Math.PI * 14.0);
  const sRadial = lerpBand(Math.max(f.radialDelta, f.quarterRadialDelta * 2.8), 0.45, 1.5, 0.22, 2.5);
  const sMono = lerpBand(f.sweepMonotonicity, 0.9, 1.0, 0.74, 1.05);
  const sAspect = lerpBand(f.aspect, 0.62, 1.0, 0.36, 1.05);
  return clamp01(sSweep * 0.35 + sRadial * 0.32 + sMono * 0.2 + sAspect * 0.13);
}

function scorePattern(f: StrokeFeatures, pattern: SpecialPatternId): number {
  switch (pattern) {
    case 'circle':
      return scoreCircle(f);
    case 'box':
      return scoreBox(f);
    case 'diamond':
      return scoreDiamond(f);
    case 'triangle':
      return scoreTriangle(f);
    case 'zslash':
      return scoreZSlash(f);
    case 'vshape':
      return scoreVOrCaret(f, true);
    case 'caret':
      return scoreVOrCaret(f, false);
    case 'spiral':
      return scoreSpiral(f);
    default:
      return 0;
  }
}

/**
 * Full tolerant geometric recognition analysis against ONLY the character's 3 equipped skills.
 * Returns confident match + ambiguity flag so the UI can show live feedback before launch.
 */
export function analyzeCharacterSkill(
  rawPoints: Vec2[],
  skills: ReadonlyArray<SkillDef>
): RecognitionAnalysis {
  const f = extractFeatures(rawPoints);
  if (!f) {
    return { best: null, ambiguous: false, confidence: 0 };
  }

  const scored: Array<{ skill: SkillDef; confidence: number; threshold: number }> = [];
  for (const skill of skills) {
    const confidence = scorePattern(f, skill.pattern);
    scored.push({
      skill,
      confidence,
      threshold: PATTERN_THRESHOLDS[skill.pattern],
    });
  }
  scored.sort((a, b) => b.confidence - a.confidence);

  const top = scored[0];
  const second = scored[1];
  if (!top || top.confidence < 0.42) {
    return { best: null, ambiguous: false, confidence: top?.confidence ?? 0 };
  }

  const margin = top.confidence - (second?.confidence ?? 0);

  // Near-tie between two different skills: keep drawing / refine without false activation
  if (top.confidence >= top.threshold && second && second.confidence >= second.threshold * 0.9 && margin < 0.07) {
    return {
      best: null,
      ambiguous: true,
      candidateName: top.skill.shortName,
      confidence: top.confidence,
    };
  }

  if (top.confidence >= top.threshold) {
    return {
      best: {
        skill: top.skill,
        pattern: top.skill.pattern,
        confidence: top.confidence,
        threshold: top.threshold,
        margin,
      },
      ambiguous: false,
      candidateName: top.skill.shortName,
      confidence: top.confidence,
    };
  }

  // Soft hint when a pattern is close but not yet confident enough to trigger
  if (top.confidence >= top.threshold - 0.14) {
    return {
      best: null,
      ambiguous: true,
      candidateName: top.skill.shortName,
      confidence: top.confidence,
    };
  }

  return { best: null, ambiguous: false, confidence: top.confidence };
}

export function recognizeCharacterSpecial(
  rawPoints: Vec2[],
  targetPattern: SpecialPatternId
): boolean {
  const f = extractFeatures(rawPoints);
  if (!f) return false;
  return scorePattern(f, targetPattern) >= PATTERN_THRESHOLDS[targetPattern];
}

/**
 * Checks ONLY the selected character's 3 skill patterns.
 * Returns the matched SkillDef or null so normal freehand drawings stay completely unrestricted.
 */
export function recognizeCharacterSkill(
  rawPoints: Vec2[],
  skills: ReadonlyArray<SkillDef>
): SkillDef | null {
  return analyzeCharacterSkill(rawPoints, skills).best?.skill ?? null;
}

export function computeStrokeLength(points: Vec2[]): number {
  return pathLength(points);
}
