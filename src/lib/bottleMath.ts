export interface ProfilePoint {
  u: number;
  r: number;
}

/**
 * Sleek 330ml aluminum beverage can profile (u = 0 bottom rim to u = 686 top rim, body R = 122).
 */
export const RAW_CAN_PROFILE: readonly ProfilePoint[] = [
  { u: 0, r: 99 },
  { u: 6, r: 105 },
  { u: 16, r: 113 },
  { u: 28, r: 119 },
  { u: 42, r: 122 },
  { u: 598, r: 122 },
  { u: 614, r: 120 },
  { u: 632, r: 115 },
  { u: 650, r: 108.5 },
  { u: 664, r: 103 },
  { u: 672, r: 105.5 },
  { u: 680, r: 105.5 },
  { u: 686, r: 102.5 },
];

export function interpolateProfileRadius(
  u: number,
  table: readonly ProfilePoint[] = RAW_CAN_PROFILE,
): number {
  if (u <= table[0].u) return table[0].r;
  const last = table[table.length - 1];
  if (u >= last.u) return last.r;

  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (u >= a.u && u <= b.u) {
      const t = (u - a.u) / (b.u - a.u);
      return a.r + (b.r - a.r) * t;
    }
  }
  return last.r;
}

/**
 * Smooth outer profile sampled every 2 units from u = 0..686.
 */
export function buildCanProfile(step = 2): ProfilePoint[] {
  const raw: ProfilePoint[] = [];
  for (let u = 0; u <= 686; u += step) {
    raw.push({ u, r: interpolateProfileRadius(u) });
  }
  return raw;
}

/**
 * Bottom aluminum chime + recessed dome punt (u = 0..46).
 */
export function buildCanBottomCapPoints(profile: readonly ProfilePoint[]): ProfilePoint[] {
  const points: ProfilePoint[] = [];
  // Concave dome punt: center pushes inward to u = 18, curving down to rim foot at (u = 0, r = 99)
  const puntSteps = 12;
  for (let i = 0; i <= puntSteps; i++) {
    const t = i / puntSteps;
    const r = t * 99;
    const u = 18 * (1 - t * t);
    points.push({ u, r });
  }
  for (const pt of profile) {
    if (pt.u > 0 && pt.u <= 46) {
      points.push({ u: pt.u, r: pt.r });
    }
  }
  return points;
}

/**
 * Painted aluminum cylindrical sleeve (u = 44..602).
 */
export function buildCanBodyPoints(profile: readonly ProfilePoint[]): ProfilePoint[] {
  return profile.filter((pt) => pt.u >= 44 && pt.u <= 602);
}

/**
 * Top brushed aluminum shoulder, rolled double-seam rim, and recessed countersunk lid (u = 598..686).
 */
export function buildCanTopCapPoints(profile: readonly ProfilePoint[]): ProfilePoint[] {
  const points: ProfilePoint[] = [];
  for (const pt of profile) {
    if (pt.u >= 598) {
      points.push({ u: pt.u, r: pt.r });
    }
  }
  // Inner curl down into countersunk lid at u = 672
  points.push({ u: 684, r: 99 });
  points.push({ u: 676, r: 96.5 });
  points.push({ u: 672, r: 93 });
  points.push({ u: 672, r: 0 });
  return points;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function easeInCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * c;
}

export function easeOutCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export interface BottlePose {
  tilt: number;
  roll: number;
  yaw: number;
  yawProgress: number;
}

export function computeBottlePose(scrollY: number, vh: number): BottlePose {
  const safeVh = Math.max(1, vh);
  const sc = Math.max(0, scrollY / safeVh);
  const tilt = -0.087 * (1 - smoothstep(0, 0.9, sc)) + 0;
  const roll = 0.55 + sc * Math.PI;
  const yawProgress = smoothstep(2.25, 3.0, sc);
  const yaw = 0.7 * yawProgress;
  return { tilt, roll, yaw, yawProgress };
}

/**
 * Keeps the 3D can docked across Sections 0..3 (scrollY <= 3 * vh), then glides it
 * upward with Section 3 when the user scrolls past Section 3 into the footer.
 */
export function computeFooterDockOffsetY(scrollY: number, vh: number): number {
  const safeVh = Math.max(1, vh);
  const maxSectionScroll = 3 * safeVh;
  return Math.max(0, scrollY - maxSectionScroll) + 0;
}

export interface SwitchFrameState {
  active: boolean;
  elapsed: number;
  pw: number;
  swappedMaterials: boolean;
  bottleVisible: boolean;
  bottleOffsetPx: number;
  finished: boolean;
}

export const SWITCH_DURATION = 1.35;

export function computeSwitchState(
  elapsed: number,
  vw: number,
  bottleLengthPx: number,
): SwitchFrameState {
  if (elapsed >= SWITCH_DURATION) {
    return {
      active: false,
      elapsed: SWITCH_DURATION,
      pw: 1,
      swappedMaterials: true,
      bottleVisible: true,
      bottleOffsetPx: 0,
      finished: true,
    };
  }

  const slideDist = vw * 0.5 + 0.8 * bottleLengthPx;
  let bottleVisible = true;
  let bottleOffsetPx = 0;

  if (elapsed <= 0.43) {
    bottleOffsetPx = -slideDist * easeInCubic(elapsed / 0.43) + 0;
  } else if (elapsed < 0.90) {
    bottleVisible = false;
  } else {
    const p = (elapsed - 0.90) / (1.35 - 0.90);
    bottleOffsetPx = slideDist * (1 - easeOutCubic(p)) + 0;
  }

  let pw = 0;
  if (elapsed >= 0.23) {
    const u = Math.min(1, (elapsed - 0.23) / (1.07 - 0.23));
    pw = easeInOutCubic(u);
  }

  return {
    active: true,
    elapsed,
    pw,
    swappedMaterials: elapsed >= 0.43,
    bottleVisible,
    bottleOffsetPx,
    finished: false,
  };
}

/**
 * Computes the switch elapsed time (seconds) when the wipe edge crosses
 * horizontal viewport fraction uvX (0 = left, 1 = right).
 */
export function computeDomColorDelay(centerX: number, vw: number): number {
  const uvX = Math.min(1.12, Math.max(-0.12, centerX / Math.max(1, vw)));
  const pwTarget = Math.min(1, Math.max(0, (1.12 - uvX) / 1.24));

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    if (easeInOutCubic(mid) < pwTarget) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const u = (lo + hi) * 0.5;
  return 0.23 + u * (1.07 - 0.23);
}
