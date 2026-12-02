export interface AntonMetrics {
  /** Cap height in em (about 0.735) */
  capRatio: number;
  /** Distance from top of a 1em (line-height: 1) CSS line box to the cap top, in em */
  capTopOffsetRatio: number;
}

let cachedMetrics: AntonMetrics | null = null;

export async function waitForBrandFonts(): Promise<AntonMetrics> {
  await Promise.all([
    document.fonts.load('400 100px "Anton"'),
    document.fonts.load('400 24px "Newsreader"'),
    document.fonts.load('600 16px "Archivo Narrow"'),
  ]);
  await document.fonts.ready;
  return measureAntonMetrics();
}

export function measureAntonMetrics(): AntonMetrics {
  if (cachedMetrics) return cachedMetrics;

  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { capRatio: 0.735, capTopOffsetRatio: 0.13 };
  }

  const refSize = 100;
  ctx.font = `400 ${refSize}px "Anton", sans-serif`;
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText('H');

  const capAscent = m.actualBoundingBoxAscent || 73.5;
  const fontAscent = m.fontBoundingBoxAscent || 95;
  const fontDescent = m.fontBoundingBoxDescent || 22;

  const capRatio = capAscent / refSize;
  // In CSS with line-height: 1 (100px line box), half-leading = (100 - (fontAscent + fontDescent)) / 2
  const halfLeading = (refSize - (fontAscent + fontDescent)) / 2;
  const baselineFromLineTop = halfLeading + fontAscent;
  const capTopFromLineTop = baselineFromLineTop - capAscent;
  const capTopOffsetRatio = capTopFromLineTop / refSize;

  cachedMetrics = { capRatio, capTopOffsetRatio };
  return cachedMetrics;
}

export function getAntonFontSize(capPx: number, metrics: AntonMetrics): number {
  return capPx / metrics.capRatio;
}

/**
 * Computes CSS `top` for an Anton DOM element with `line-height: 1`
 * so its cap-height vertical centre lands on `capCenterY`.
 */
export function getAntonDomTop(
  capCenterY: number,
  capPx: number,
  metrics: AntonMetrics,
): number {
  const fontSize = getAntonFontSize(capPx, metrics);
  return capCenterY - capPx / 2 - metrics.capTopOffsetRatio * fontSize;
}

export interface FittedWordMetrics {
  fontSize: number;
  drawX: number;
  baselineY: number;
  capHeightPx: number;
}

/**
 * Fits an Anton word so its inked bounding width equals `targetInkWidthPx`
 * and its ink centre lands on `(centerX, centerY)`.
 */
export function fitAntonWordToWidth(
  ctx: CanvasRenderingContext2D,
  word: string,
  targetInkWidthPx: number,
  centerX: number,
  centerY: number,
  metrics: AntonMetrics,
): FittedWordMetrics {
  const refSize = 200;
  ctx.font = `400 ${refSize}px "Anton", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const mRef = ctx.measureText(word);
  const refInkWidth = mRef.actualBoundingBoxLeft + mRef.actualBoundingBoxRight;
  const fontSize = refSize * (targetInkWidthPx / Math.max(1, refInkWidth));

  ctx.font = `400 ${fontSize}px "Anton", sans-serif`;
  const mExact = ctx.measureText(word);
  const drawX = centerX - (mExact.actualBoundingBoxRight - mExact.actualBoundingBoxLeft) / 2;
  const capHeightPx = fontSize * metrics.capRatio;
  const baselineY = centerY + capHeightPx / 2;

  return { fontSize, drawX, baselineY, capHeightPx };
}

export function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baselineY: number,
  letterSpacingPx: number,
): void {
  if (letterSpacingPx === 0) {
    ctx.fillText(text, x, baselineY);
    return;
  }
  let cursorX = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, baselineY);
    cursorX += ctx.measureText(ch).width + letterSpacingPx;
  }
}

export function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  firstBaselineY: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(/\s+/);
  let line = '';
  let y = firstBaselineY;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
  }
}

export function drawStarburstBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  fill: string,
  textColor: string,
): void {
  const points = 22;
  const innerRadius = outerRadius * (1 - 0.14);
  const totalVertices = points * 2;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < totalVertices; i++) {
    const angle = (i / totalVertices) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.font = `400 ${outerRadius * 0.52}px "Anton", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('NEW', cx, cy + 0.2 * outerRadius);
  ctx.restore();
}

export function drawRoundedCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxAspect = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgAspect > boxAspect) {
    sw = img.naturalHeight * boxAspect;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxAspect;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}
