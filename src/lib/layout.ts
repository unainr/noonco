export interface FrameMetrics {
  vw: number;
  vh: number;
  isMobile: boolean;
  designWidth: number;
  designHeight: number;
  scale: number;
  ox: number;
  oy: number;
  camZ: number;
  kz: number;
  bottleLengthPx: number;
  bottleScale: number;
  bottleCenterX: number;
  bottleCenterY: number;
  bottleZ: number;
  perspMag: number;
}

export const PAGE_DEPTH_Z = -1100;
export const BOTTLE_AXIS_LENGTH = 686;
export const BOTTLE_BODY_RADIUS = 122;
export const CAMERA_FOV_DEG = 18;

export function isMobileViewport(vw: number, vh: number): boolean {
  if (vh <= 0) return vw < 820;
  return vw < 820 || vw / vh < 0.9;
}

export function computeFrame(vw: number, vh: number): FrameMetrics {
  const safeVw = Math.max(1, vw);
  const safeVh = Math.max(1, vh);
  const isMobile = isMobileViewport(safeVw, safeVh);
  const designWidth = isMobile ? 390 : 1440;
  const designHeight = isMobile ? 844 : 900;
  const scale = Math.min(safeVw / designWidth, safeVh / designHeight);
  const ox = (safeVw - designWidth * scale) / 2;
  const oy = (safeVh - designHeight * scale) / 2;

  const halfFovRad = ((CAMERA_FOV_DEG / 2) * Math.PI) / 180;
  const camZ = safeVh / 2 / Math.tan(halfFovRad);
  const kz = (camZ + Math.abs(PAGE_DEPTH_Z)) / camZ;

  const bottleLengthDesign = isMobile ? 252 : 620;
  const bottleLengthPx = bottleLengthDesign * scale;
  const bottleScale = bottleLengthPx / BOTTLE_AXIS_LENGTH;

  const bottleCenterX = ox + (isMobile ? 195 : 735) * scale;
  const bottleCenterY = oy + (isMobile ? 430 : 445) * scale;

  const bottleZ = BOTTLE_BODY_RADIUS * bottleScale + 36;
  const perspMag = camZ / (camZ - bottleZ);

  return {
    vw: safeVw,
    vh: safeVh,
    isMobile,
    designWidth,
    designHeight,
    scale,
    ox,
    oy,
    camZ,
    kz,
    bottleLengthPx,
    bottleScale,
    bottleCenterX,
    bottleCenterY,
    bottleZ,
    perspMag,
  };
}

export function mapDesignPoint(
  frame: FrameMetrics,
  x: number,
  y: number,
): { x: number; y: number } {
  return {
    x: frame.ox + x * frame.scale,
    y: frame.oy + y * frame.scale,
  };
}

export interface FloatingObjectSpec {
  section: number;
  cell: 0 | 1 | 2 | 3;
  x: number;
  y: number;
  width: number;
  rot: number;
  parallax: number;
  idleFloat?: boolean;
}

export const DESKTOP_FLOATING_OBJECTS: readonly FloatingObjectSpec[] = [
  // Section 0 (Hero): crisp citrus garnish
  { section: 0, cell: 0, x: 965, y: 222, width: 156, rot: -0.35, parallax: 1.0, idleFloat: true },
  // Section 1 (Craft & Nutrition Split): botanical frame clear of PURE SPARK & headline
  { section: 1, cell: 0, x: 720, y: 185, width: 144, rot: 0.15, parallax: 1.5 },
  { section: 1, cell: 2, x: 842, y: 168, width: 48, rot: 0.2, parallax: 1.5 },
  { section: 1, cell: 2, x: 930, y: 245, width: 54, rot: 1.1, parallax: 1.5 },
  { section: 1, cell: 2, x: 1035, y: 192, width: 50, rot: 2.0, parallax: 1.5 },
  { section: 1, cell: 2, x: 950, y: 690, width: 52, rot: 0.6, parallax: 1.5 },
  { section: 1, cell: 3, x: 1295, y: 726, width: 76, rot: 0.35, parallax: 1.5 },
  { section: 1, cell: 1, x: 1120, y: 738, width: 138, rot: -0.25, parallax: 1.5 },
  // Section 2 (Left Photo + Right Botanicals): garnish clear of right-column rows
  { section: 2, cell: 0, x: 465, y: 768, width: 120, rot: 0.1, parallax: 1.5 },
  { section: 2, cell: 1, x: 1325, y: 225, width: 126, rot: 0.45, parallax: 1.5 },
  { section: 2, cell: 2, x: 1215, y: 285, width: 46, rot: 0.3, parallax: 1.5 },
  // Section 3 (Pack Builder & Yaw Showcase): flanking upper corners
  { section: 3, cell: 1, x: 1260, y: 405, width: 128, rot: -0.35, parallax: 1.5 },
  { section: 3, cell: 0, x: 215, y: 410, width: 162, rot: 0.45, parallax: 1.5 },
  { section: 3, cell: 2, x: 345, y: 470, width: 44, rot: -0.3, parallax: 1.5 },
];

export function getFloatingObjectsForFrame(isMobile: boolean): FloatingObjectSpec[] {
  if (!isMobile) {
    return DESKTOP_FLOATING_OBJECTS.map((o) => ({ ...o }));
  }
  const mobileOverrides: Record<number, { x: number; y: number; width: number }> = {
    0: { x: 215, y: 288, width: 78 },
    1: { x: 326, y: 318, width: 64 },
    2: { x: 225, y: 325, width: 22 },
    3: { x: 155, y: 318, width: 22 },
    4: { x: 64, y: 324, width: 24 },
    5: { x: 265, y: 318, width: 22 },
    6: { x: 332, y: 515, width: 32 },
    7: { x: 68, y: 522, width: 54 },
    8: { x: 76, y: 306, width: 64 },
    9: { x: 322, y: 278, width: 52 },
    10: { x: 252, y: 300, width: 20 },
    11: { x: 330, y: 295, width: 62 },
    12: { x: 58, y: 295, width: 68 },
    13: { x: 325, y: 472, width: 20 },
  };
  return DESKTOP_FLOATING_OBJECTS.map((o, idx) => {
    const ov = mobileOverrides[idx];
    return ov ? { ...o, x: ov.x, y: ov.y, width: ov.width } : { ...o };
  });
}

export function computeObjectScreenState(
  spec: FloatingObjectSpec,
  frame: FrameMetrics,
  scrollY: number,
  timeSec: number,
  idlePhase: number,
  reducedMotion: boolean,
): {
  screenX: number;
  screenY: number;
  widthPx: number;
  rot: number;
  visible: boolean;
} {
  const { ox, oy, scale, vh } = frame;
  const d = scrollY - spec.section * vh;
  const restX = ox + spec.x * scale;
  const restY = oy + spec.y * scale;

  let screenY = restY + spec.section * vh - scrollY - d * (spec.parallax - 1);
  let rot = spec.rot;

  if (spec.parallax === 1.5) {
    rot += d * 0.00045;
  }

  if (spec.idleFloat && !reducedMotion) {
    screenY += Math.sin(timeSec * 0.9 + idlePhase) * 3 * scale;
    rot += Math.sin(timeSec * 0.6 + idlePhase) * 0.02;
  }

  const widthPx = spec.width * scale;
  const visible = screenY >= -300 && screenY <= vh + 300;

  return {
    screenX: restX,
    screenY,
    widthPx,
    rot,
    visible,
  };
}
