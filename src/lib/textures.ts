import * as THREE from 'three';
import { ASSETS, COLORS, FLAVOURS, type FlavourKey, OBJECT_CROPS } from './flavours';
import type { FrameMetrics } from './layout';
import {
  type AntonMetrics,
  drawRoundedCoverImage,
  drawSpacedText,
  drawWrappedText,
  fitAntonWordToWidth,
  getAntonFontSize,
} from './typography';

export interface LoadedAssets {
  drinkPhotoImg: HTMLImageElement;
}

export function loadImageAsset(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

export async function loadAllAssets(): Promise<LoadedAssets> {
  const drinkPhotoImg = await loadImageAsset(ASSETS.drinkPhoto);
  return { drinkPhotoImg };
}

function makeCanvas(vw: number, vh: number, dpr: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vw * dpr));
  canvas.height = Math.max(1, Math.round(vh * dpr));
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);
  return { canvas, ctx };
}

function makeCanvasTexture(
  canvas: HTMLCanvasElement,
  colorSpace: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface HeroTextures {
  staticTex: THREE.CanvasTexture;
  wordMaskTex: THREE.CanvasTexture;
  overlayTex: THREE.CanvasTexture;
  wordBaselineUv: number;
  wordCapHeightUv: number;
}

function drawCircularEditionSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string,
  fillColor: string,
  textColor: string,
  batchText: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, radius * 0.045);
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = textColor;
  ctx.globalAlpha = 0.3;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${radius * 0.24}px "Archivo Narrow", sans-serif`;
  ctx.fillText('SMALL BATCH', 0, -radius * 0.14);

  ctx.font = `400 ${radius * 0.42}px "Anton", sans-serif`;
  ctx.fillText(batchText, 0, radius * 0.34);

  ctx.restore();
}

export function createHeroTextures(
  flavourKey: FlavourKey,
  frame: FrameMetrics,
  dpr: number,
  metrics: AntonMetrics,
  maxAnisotropy: number,
): HeroTextures {
  const f = FLAVOURS[flavourKey];
  const { vw, vh, ox, oy, scale, isMobile } = frame;

  // 1. Static layer: white gallery background + subtle header rule + hero copy
  const { canvas: staticCanvas, ctx: sCtx } = makeCanvas(vw, vh, dpr);
  sCtx.fillStyle = f.heroBg;
  sCtx.fillRect(0, 0, vw, vh);

  // Subtle top bar hairline rule
  sCtx.fillStyle = COLORS.hairline;
  sCtx.fillRect(0, oy + (isMobile ? 68 : 88) * scale, vw, Math.max(1, 1 * scale));

  // Tasting spec row above bottom copy
  sCtx.fillStyle = COLORS.muted;
  sCtx.textAlign = 'left';
  sCtx.textBaseline = 'alphabetic';
  sCtx.font = `600 ${(isMobile ? 11 : 13) * scale}px "Archivo Narrow", sans-serif`;
  const specText = '0G ADDED SUGAR   ·   35 KCAL   ·   18% REAL JUICE   ·   330 ML';
  if (isMobile) {
    drawSpacedText(sCtx, '0G ADDED SUGAR  ·  35 KCAL  ·  330 ML', ox + 20 * scale, oy + 622 * scale, 0.8 * scale);
  } else {
    drawSpacedText(sCtx, specText, ox + 56 * scale, oy + 728 * scale, 1.1 * scale);
  }

  sCtx.fillStyle = f.heroCopyColor;
  sCtx.textAlign = 'left';
  sCtx.textBaseline = 'alphabetic';

  if (isMobile) {
    const copySize = 16.5 * scale;
    sCtx.font = `400 ${copySize}px "Newsreader", serif`;
    drawWrappedText(
      sCtx,
      `${f.copyLine1} ${f.copyLine2}`,
      ox + 20 * scale,
      oy + 656 * scale,
      350 * scale,
      24 * scale,
    );
  } else {
    const copySize = 22 * scale;
    sCtx.font = `400 ${copySize}px "Newsreader", serif`;
    sCtx.fillText(f.copyLine1, ox + 56 * scale, oy + 768 * scale);
    sCtx.fillText(f.copyLine2, ox + 56 * scale, oy + 800 * scale);
  }

  // 2. Word mask: white on transparent
  const { canvas: wordCanvas, ctx: wCtx } = makeCanvas(vw, vh, dpr);
  wCtx.clearRect(0, 0, vw, vh);
  const targetWidth = (isMobile ? 344 : 1180) * scale;
  const wordCenterX = ox + (isMobile ? 195 : 725) * scale;
  const wordCenterY = oy + (isMobile ? 430 : 453) * scale;
  const fitted = fitAntonWordToWidth(
    wCtx,
    f.word,
    targetWidth,
    wordCenterX,
    wordCenterY,
    metrics,
  );
  wCtx.fillStyle = '#ffffff';
  wCtx.font = `400 ${fitted.fontSize}px "Anton", sans-serif`;
  wCtx.textAlign = 'left';
  wCtx.textBaseline = 'alphabetic';
  wCtx.fillText(f.word, fitted.drawX, fitted.baselineY);

  const wordBaselineUv = 1 - fitted.baselineY / vh;
  const wordCapHeightUv = fitted.capHeightPx / vh;

  // 3. Overlay: clean circular edition seal (distinct from original starburst)
  const { canvas: overlayCanvas, ctx: oCtx } = makeCanvas(vw, vh, dpr);
  oCtx.clearRect(0, 0, vw, vh);
  const badgeCx = ox + (isMobile ? 314 : 1315) * scale;
  const badgeCy = oy + (isMobile ? 215 : 210) * scale;
  const badgeR = (isMobile ? 38 : 62) * scale;
  drawCircularEditionSeal(
    oCtx,
    badgeCx,
    badgeCy,
    badgeR,
    f.badgeFill,
    f.badgeFill,
    f.badgeText,
    '330ML',
  );

  return {
    staticTex: makeCanvasTexture(staticCanvas, THREE.SRGBColorSpace, maxAnisotropy),
    wordMaskTex: makeCanvasTexture(wordCanvas, THREE.NoColorSpace, maxAnisotropy),
    overlayTex: makeCanvasTexture(overlayCanvas, THREE.SRGBColorSpace, maxAnisotropy),
    wordBaselineUv,
    wordCapHeightUv,
  };
}

function drawSolidAntonLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  capCenterY: number,
  capPx: number,
  color: string,
  metrics: AntonMetrics,
): void {
  const fontSize = getAntonFontSize(capPx, metrics);
  ctx.save();
  ctx.font = `400 ${fontSize}px "Anton", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(text, x, capCenterY + capPx / 2);
  ctx.restore();
}

/**
 * Section 1: Pure crisp white studio canvas with solid editorial typography (no hollow outline stack).
 */
export function createSection1Texture(
  frame: FrameMetrics,
  dpr: number,
  metrics: AntonMetrics,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const { vw, vh, ox, oy, scale, isMobile } = frame;
  const { canvas, ctx } = makeCanvas(vw, vh, dpr);

  ctx.fillStyle = COLORS.stage;
  ctx.fillRect(0, 0, vw, vh);

  // Clean horizontal structural divider at top of Section 1
  ctx.fillStyle = COLORS.hairline;
  ctx.fillRect(0, 0, vw, Math.max(1, 1 * scale));

  const leftX = ox + (isMobile ? 20 : 56) * scale;

  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${(isMobile ? 12 : 13) * scale}px "Archivo Narrow", sans-serif`;
  drawSpacedText(
    ctx,
    '01  /  CRAFT & NUTRITION',
    leftX,
    oy + (isMobile ? 54 : 88) * scale,
    1.2 * scale,
  );

  if (isMobile) {
    const cap = 40 * scale;
    drawSolidAntonLine(ctx, 'COLD-PRESSED', leftX, oy + 104 * scale, cap, COLORS.ink, metrics);
    drawSolidAntonLine(ctx, 'ORCHARD FRUIT,', leftX, oy + 154 * scale, cap, COLORS.ink, metrics);
    drawSolidAntonLine(ctx, 'ZERO SYRUP.', leftX, oy + 204 * scale, cap, COLORS.coral, metrics);

    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 ${15 * scale}px "Newsreader", serif`;
    drawWrappedText(
      ctx,
      'Pressed white peach, cold ginger root, and crisp mountain spring fizz in every chilled can.',
      leftX,
      oy + 252 * scale,
      350 * scale,
      21 * scale,
    );
  } else {
    const cap = 72 * scale;
    drawSolidAntonLine(ctx, 'COLD-PRESSED', leftX, oy + 148 * scale, cap, COLORS.ink, metrics);
    drawSolidAntonLine(ctx, 'ORCHARD FRUIT,', leftX, oy + 232 * scale, cap, COLORS.ink, metrics);

    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 ${20 * scale}px "Newsreader", serif`;
    ctx.fillText(
      'Zero refined syrup. Pressed orchard juice, ginger & fine mineral fizz.',
      leftX,
      oy + 302 * scale,
    );

    // Subtle hairline framing the nutrition cards area below the can
    ctx.fillStyle = COLORS.hairline;
    ctx.fillRect(leftX, oy + 602 * scale, 520 * scale, Math.max(1, 1 * scale));
  }

  return makeCanvasTexture(canvas, THREE.SRGBColorSpace, maxAnisotropy);
}

/**
 * Section 2: Warm alabaster-stone #f4f5f2 backdrop with LEFT travertine studio photo
 * and RIGHT botanical breakdown (flipped & distinct from original layout).
 */
export function createSection2Texture(
  frame: FrameMetrics,
  dpr: number,
  metrics: AntonMetrics,
  drinkPhotoImg: HTMLImageElement,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const { vw, vh, ox, oy, scale, isMobile } = frame;
  const { canvas, ctx } = makeCanvas(vw, vh, dpr);

  ctx.fillStyle = COLORS.surfaceAlt;
  ctx.fillRect(0, 0, vw, vh);

  ctx.fillStyle = COLORS.hairline;
  ctx.fillRect(0, 0, vw, Math.max(1, 1 * scale));

  if (isMobile) {
    const leftX = ox + 20 * scale;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${12 * scale}px "Archivo Narrow", sans-serif`;
    drawSpacedText(ctx, '02  /  DAYLIGHT PROCESS', leftX, oy + 50 * scale, 1.2 * scale);

    const cap = 40 * scale;
    drawSolidAntonLine(ctx, 'BOTANICALS IN', leftX, oy + 98 * scale, cap, COLORS.ink, metrics);
    drawSolidAntonLine(ctx, 'SUNLIGHT.', leftX, oy + 148 * scale, cap, COLORS.emerald, metrics);

    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 ${15 * scale}px "Newsreader", serif`;
    drawWrappedText(
      ctx,
      'Real fruit juice, cold-steeped roots, and triple-filtered spring water.',
      leftX,
      oy + 194 * scale,
      350 * scale,
      21 * scale,
    );

    const cardW = 350 * scale;
    const cardH = 236 * scale;
    const cardX = ox + 20 * scale;
    const cardY = oy + 510 * scale;
    drawRoundedCoverImage(ctx, drinkPhotoImg, cardX, cardY, cardW, cardH, 20 * scale);

    // Compact botanical rows below the photo card
    ctx.fillStyle = COLORS.ink;
    ctx.font = `600 ${12 * scale}px "Archivo Narrow", sans-serif`;
    drawSpacedText(ctx, 'WHITE PEACH  ·  COLD GINGER  ·  MINERAL FIZZ', leftX, oy + 782 * scale, 1.0 * scale);
  } else {
    // LEFT: Sunlit travertine photo card
    const cardW = 472 * scale;
    const cardH = 600 * scale;
    const cardX = ox + 56 * scale;
    const cardY = oy + 145 * scale;
    drawRoundedCoverImage(ctx, drinkPhotoImg, cardX, cardY, cardW, cardH, 28 * scale);

    // Subtle photo caption underneath
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${12 * scale}px "Archivo Narrow", sans-serif`;
    drawSpacedText(ctx, 'SERVED OVER CLEAR ICE  ·  TRAVERTINE STUDIO POUR', cardX, oy + 776 * scale, 1.1 * scale);

    // RIGHT: Editorial copy & botanical rows (upper + lower clear of center can y=323..567)
    const rightX = ox + 586 * scale;

    ctx.fillStyle = COLORS.muted;
    ctx.font = `600 ${13 * scale}px "Archivo Narrow", sans-serif`;
    drawSpacedText(ctx, '02  /  DAYLIGHT PROCESS', rightX, oy + 92 * scale, 1.2 * scale);

    const cap = 76 * scale;
    drawSolidAntonLine(ctx, 'BOTANICALS IN', rightX, oy + 158 * scale, cap, COLORS.ink, metrics);
    drawSolidAntonLine(ctx, 'SUNLIGHT.', rightX, oy + 248 * scale, cap, COLORS.emerald, metrics);

    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 ${20 * scale}px "Newsreader", serif`;
    ctx.fillText(
      'We press ripe orchard fruit cold and carbonate in small tanks for crisp snap.',
      rightX,
      oy + 306 * scale,
    );

    // Lower-right structured botanical specs (below y = 580)
    const rows = [
      { idx: '01', name: 'WHITE PEACH & GUAVA', detail: 'Cold-pressed whole fruit juice, never from syrup concentrate.' },
      { idx: '02', name: 'FRESH GINGER & LIME', detail: 'Steeped cold for 14 hours for clean aromatic heat and zest.' },
      { idx: '03', name: 'ALPINE MINERAL FIZZ', detail: 'Fine micro-carbonation tuned for long-lasting crisp bubbles.' },
    ];

    let rowY = oy + 610 * scale;
    const rowStep = 66 * scale;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      ctx.fillStyle = COLORS.hairline;
      ctx.fillRect(rightX, rowY - 26 * scale, 798 * scale, Math.max(1, 1 * scale));

      ctx.fillStyle = COLORS.muted;
      ctx.font = `600 ${13 * scale}px "Archivo Narrow", sans-serif`;
      drawSpacedText(ctx, `${r.idx}  /  ${r.name}`, rightX, rowY, 1.1 * scale);

      ctx.fillStyle = COLORS.ink;
      ctx.font = `400 ${17 * scale}px "Newsreader", serif`;
      ctx.fillText(r.detail, rightX + 260 * scale, rowY);

      rowY += rowStep;
    }
  }

  return makeCanvasTexture(canvas, THREE.SRGBColorSpace, maxAnisotropy);
}

/**
 * Section 3: Crisp pure white canvas backdrop for the interactive Pack Builder + Yawing Can.
 */
export function createSection3Texture(
  frame: FrameMetrics,
  dpr: number,
  _metrics: AntonMetrics,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const { vw, vh, ox, oy, scale, isMobile } = frame;
  const { canvas, ctx } = makeCanvas(vw, vh, dpr);

  ctx.fillStyle = COLORS.stage;
  ctx.fillRect(0, 0, vw, vh);

  ctx.fillStyle = COLORS.hairline;
  ctx.fillRect(0, 0, vw, Math.max(1, 1 * scale));

  // Subtle architectural frame lines behind the yaw showcase
  if (!isMobile) {
    ctx.fillStyle = COLORS.hairline;
    ctx.fillRect(ox + 56 * scale, oy + 542 * scale, 1328 * scale, Math.max(1, 1 * scale));
  }

  return makeCanvasTexture(canvas, THREE.SRGBColorSpace, maxAnisotropy);
}

/**
 * Generates a full-wrap 2048x1024 printed beverage can sleeve texture for each flavour.
 * `cx = 795` centers the front brand lockup squarely facing the viewer at hero roll = 0.55 rad.
 */
export function createCanWrapTextures(
  metrics: AntonMetrics,
  maxAnisotropy: number,
): Record<FlavourKey, THREE.CanvasTexture> {
  const buildFor = (flavourKey: FlavourKey): THREE.CanvasTexture => {
    const f = FLAVOURS[flavourKey];
    const w = 2048;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Metallic anodized base background
    ctx.fillStyle = f.canBodyColor;
    ctx.fillRect(0, 0, w, h);

    // Architectural tonal bands wrapping circumference
    ctx.fillStyle = f.canStripeColor;
    ctx.globalAlpha = 0.28;
    for (let x = 0; x < w; x += 170) {
      ctx.fillRect(x, 0, 48, h);
    }
    ctx.globalAlpha = 1;

    // Crisp top & bottom metallic pin-stripes
    ctx.fillStyle = f.canLabelInk;
    ctx.fillRect(0, 34, w, 8);
    ctx.fillRect(0, 50, w, 2.5);
    ctx.fillRect(0, h - 42, w, 8);
    ctx.fillRect(0, h - 54, w, 2.5);

    const drawFace = (cx: number, isBack: boolean) => {
      ctx.save();
      ctx.translate(cx, 0);

      // Brand header near top rim (y = 0 side)
      ctx.fillStyle = f.canLabelInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '400 60px "Anton", sans-serif';
      ctx.fillText('NOON & CO', 0, 146);

      // Massive flavour word across the middle of the can
      const wordCap = 244;
      const wordFontSize = getAntonFontSize(wordCap, metrics);
      ctx.font = `400 ${wordFontSize}px "Anton", sans-serif`;
      const m = ctx.measureText(f.word);
      const natW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const targetW = 600;
      const stretchX = Math.min(1.14, targetW / Math.max(1, natW));

      ctx.save();
      ctx.translate(-((m.actualBoundingBoxRight - m.actualBoundingBoxLeft) * stretchX) / 2, 466);
      ctx.scale(stretchX, 1);
      ctx.textAlign = 'left';
      ctx.fillStyle = f.canLabelInk;
      ctx.fillText(f.word, 0, 0);
      ctx.restore();

      // Sunburst / Noon Meridian geometric emblem below main word
      const embY = 636;
      ctx.save();
      ctx.translate(0, embY);
      ctx.strokeStyle = f.canLabelInk;
      ctx.fillStyle = f.canLabelInk;
      const rays = 18;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2;
        const inner = 52;
        const outer = i % 2 === 0 ? 92 : 72;
        ctx.beginPath();
        ctx.lineWidth = i % 2 === 0 ? 5 : 3;
        ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        ctx.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.canBodyColor;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.canLabelInk;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Flavour subtitle & volume stamp
      ctx.fillStyle = f.canLabelInk;
      ctx.textAlign = 'center';
      ctx.font = '600 32px "Archivo Narrow", sans-serif';
      ctx.fillText(f.subtitle, 0, 800);

      ctx.font = '600 24px "Archivo Narrow", sans-serif';
      ctx.globalAlpha = 0.92;
      ctx.fillText(
        isBack ? 'SPARKLING BOTANICAL SODA  •  SERVE CHILLED' : 'COLD-PRESSED BOTANICAL SODA  •  330 ML',
        0,
        854,
      );
      ctx.globalAlpha = 1;

      // Signature horizon wave flourish near bottom rim
      ctx.strokeStyle = f.canLabelInk;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-140, 916);
      ctx.bezierCurveTo(-80, 888, -25, 936, 35, 906);
      ctx.bezierCurveTo(80, 886, 110, 932, 145, 906);
      ctx.stroke();

      ctx.restore();
    };

    // Centered directly toward viewer at hero roll = 0.55 rad
    drawFace(752, false);
    drawFace(1776, true);

    // Side nutrition & barcode panels
    const drawSideStamp = (sx: number) => {
      ctx.save();
      ctx.translate(sx, 512);
      ctx.strokeStyle = f.canLabelInk;
      ctx.lineWidth = 3;
      ctx.strokeRect(-110, -250, 220, 500);
      ctx.fillStyle = f.canLabelInk;
      ctx.textAlign = 'center';
      ctx.font = '600 24px "Archivo Narrow", sans-serif';
      ctx.fillText('0G ADDED SUGAR', 0, -190);
      ctx.fillText('35 CALORIES', 0, -154);

      ctx.font = '400 22px "Newsreader", serif';
      ctx.fillText('Cold-pressed fruit,', 0, -64);
      ctx.fillText('alpine spring water', 0, -32);
      ctx.fillText('& fine sparkling', 0, 0);
      ctx.fillText('micro-bubbles.', 0, 32);

      let bx = -72;
      for (let i = 0; i < 24; i++) {
        const bw = i % 3 === 0 ? 5 : 2.5;
        ctx.fillRect(bx, 115, bw, 78);
        bx += bw + (i % 2 === 0 ? 4 : 3);
      }
      ctx.font = '600 20px "Archivo Narrow", sans-serif';
      ctx.fillText('330 ML  /  11.1 FL OZ', 0, 225);
      ctx.restore();
    };

    drawSideStamp(288);
    drawSideStamp(1312);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.wrapS = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    peach: buildFor('peach'),
    guava: buildFor('guava'),
  };
}

/**
 * Generates a tileable brushed-aluminum micro-grain roughness map.
 */
export function createBrushedAluminumRoughnessMap(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#505050';
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y++) {
    const v = 58 + Math.round(Math.sin(y * 1.9) * 18 + Math.cos(y * 5.3) * 14);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp 2048x2048 transparent botanical & ice sprite sheet
 * matching OBJECT_CROPS rectangles:
 *  0: Blood orange / citrus wheel slice
 *  1: Fresh lime wedge
 *  2: Faceted crystal ice cube (subtle cool border for bright white canvas visibility)
 *  3: Fresh mint leaves
 */
export function createBotanicalObjectSheetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cellBox = (idx: number) => {
    const c = OBJECT_CROPS[idx];
    return {
      x: c.x * size,
      y: c.y * size,
      w: c.w * size,
      h: c.h * size,
      cx: (c.x + c.w / 2) * size,
      cy: (c.y + c.h / 2) * size,
    };
  };

  // --- CELL 0: Blood Orange Wheel Slice ---
  {
    const b = cellBox(0);
    const r = Math.min(b.w, b.h) * 0.44;
    ctx.save();
    ctx.translate(b.cx, b.cy);

    const peelGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.7, 0, 0, r);
    peelGrad.addColorStop(0, '#ff7b1c');
    peelGrad.addColorStop(0.82, '#e0480e');
    peelGrad.addColorStop(1, '#9b2404');
    ctx.fillStyle = peelGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f6ebd2';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.90, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d94d26';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.fill();

    const segs = 10;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2 + 0.045;
      const a1 = ((i + 1) / segs) * Math.PI * 2 - 0.045;
      const am = (a0 + a1) / 2;

      const segGrad = ctx.createRadialGradient(
        Math.cos(am) * r * 0.2,
        Math.sin(am) * r * 0.2,
        r * 0.06,
        0,
        0,
        r * 0.82,
      );
      segGrad.addColorStop(0, '#ff6e24');
      segGrad.addColorStop(0.55, '#c91d14');
      segGrad.addColorStop(1, '#780b0b');

      ctx.fillStyle = segGrad;
      ctx.beginPath();
      ctx.moveTo(Math.cos(am) * r * 0.09, Math.sin(am) * r * 0.09);
      ctx.arc(0, 0, r * 0.81, a0, a1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 228, 190, 0.34)';
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(am) * r * 0.5,
        Math.sin(am) * r * 0.5,
        r * 0.14,
        r * 0.045,
        am,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    ctx.fillStyle = '#f5e7c9';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.095, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // --- CELL 1: Fresh Curved Lime Wedge (safely padded inside bounding box) ---
  {
    const b = cellBox(1);
    const r = Math.min(b.w, b.h) * 0.44;
    ctx.save();
    ctx.translate(b.cx, b.cy - r * 0.08);
    ctx.rotate(-0.14);

    const rindGrad = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r);
    rindGrad.addColorStop(0, '#4ca62b');
    rindGrad.addColorStop(1, '#1e5c14');
    ctx.fillStyle = rindGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.12, Math.PI - 0.12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#eef5d8';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.90, 0.15, Math.PI - 0.15);
    ctx.closePath();
    ctx.fill();

    const wedges = 5;
    for (let i = 0; i < wedges; i++) {
      const a0 = 0.20 + (i / wedges) * (Math.PI - 0.40) + 0.03;
      const a1 = 0.20 + ((i + 1) / wedges) * (Math.PI - 0.40) - 0.03;
      const am = (a0 + a1) / 2;

      const pulpGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.84);
      pulpGrad.addColorStop(0, '#d7f763');
      pulpGrad.addColorStop(0.65, '#7cc928');
      pulpGrad.addColorStop(1, '#448a16');

      ctx.fillStyle = pulpGrad;
      ctx.beginPath();
      ctx.moveTo(Math.cos(am) * r * 0.08, Math.sin(am) * r * 0.08);
      ctx.arc(0, 0, r * 0.83, a0, a1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 240, 0.36)';
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(am) * r * 0.52,
        Math.sin(am) * r * 0.52,
        r * 0.13,
        r * 0.04,
        am,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    ctx.restore();
  }

  // --- CELL 2: Faceted Crystal Ice Cube (tuned for white background contrast) ---
  {
    const b = cellBox(2);
    const s = Math.min(b.w, b.h) * 0.38;
    ctx.save();
    ctx.translate(b.cx, b.cy);
    ctx.rotate(0.24);

    const iceGrad = ctx.createLinearGradient(-s, -s, s, s);
    iceGrad.addColorStop(0, '#d9f2fc');
    iceGrad.addColorStop(0.45, '#9ed6ec');
    iceGrad.addColorStop(0.85, '#64a5c2');
    iceGrad.addColorStop(1, '#4583a1');

    ctx.fillStyle = iceGrad;
    ctx.beginPath();
    ctx.roundRect(-s, -s, s * 2, s * 2, s * 0.32);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.65);
    ctx.lineTo(s * 0.35, -s * 0.75);
    ctx.lineTo(s * 0.15, -s * 0.05);
    ctx.lineTo(-s * 0.65, s * 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(205, 238, 252, 0.45)';
    ctx.beginPath();
    ctx.moveTo(s * 0.72, -s * 0.3);
    ctx.lineTo(s * 0.72, s * 0.65);
    ctx.lineTo(-s * 0.2, s * 0.72);
    ctx.lineTo(s * 0.18, s * 0.08);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(72, 134, 165, 0.42)';
    ctx.lineWidth = s * 0.055;
    ctx.beginPath();
    ctx.roundRect(-s * 0.96, -s * 0.96, s * 1.92, s * 1.92, s * 0.30);
    ctx.stroke();

    ctx.restore();
  }

  // --- CELL 3: Fresh Mint Leaves ---
  {
    const b = cellBox(3);
    const rx = b.w * 0.42;
    const ry = b.h * 0.34;
    ctx.save();
    ctx.translate(b.cx, b.cy);

    const drawLeaf = (ox: number, oy: number, angle: number, scale: number) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      const leafGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
      leafGrad.addColorStop(0, '#5ec956');
      leafGrad.addColorStop(0.55, '#2b8c32');
      leafGrad.addColorStop(1, '#14541c');

      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.9, 0);
      ctx.bezierCurveTo(-rx * 0.45, -ry * 1.05, rx * 0.45, -ry * 0.9, rx * 0.95, 0);
      ctx.bezierCurveTo(rx * 0.45, ry * 0.9, -rx * 0.45, ry * 1.05, -rx * 0.9, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#9bf08d';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, 0);
      ctx.quadraticCurveTo(0, -ry * 0.08, rx * 0.82, 0);
      ctx.stroke();

      ctx.lineWidth = 3.5;
      for (let i = -2; i <= 2; i++) {
        const vx = i * rx * 0.26;
        ctx.beginPath();
        ctx.moveTo(vx, -2);
        ctx.quadraticCurveTo(vx + rx * 0.14, -ry * 0.45, vx + rx * 0.24, -ry * 0.52);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(vx, 2);
        ctx.quadraticCurveTo(vx + rx * 0.14, ry * 0.45, vx + rx * 0.24, ry * 0.52);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(-rx * 0.18, -ry * 0.24, 12, 0, Math.PI * 2);
      ctx.arc(rx * 0.28, ry * 0.22, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    drawLeaf(-b.w * 0.12, b.h * 0.06, -0.35, 0.82);
    drawLeaf(b.w * 0.11, -b.h * 0.04, 0.28, 0.95);

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createShadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.scale(1, 0.25);

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size / 2);
  grad.addColorStop(0, 'rgba(19, 22, 26, 0.45)');
  grad.addColorStop(0.55, 'rgba(19, 22, 26, 0.16)');
  grad.addColorStop(1, 'rgba(19, 22, 26, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
