import type { ActiveDocument, DirectorPassState, ManagerHandState } from './types';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface DocumentRect {
  x: number;
  y: number;
  w: number;
  h: number;
  stampBoxX: number;
  stampBoxY: number;
  stampBoxSize: number;
}

const MAX_PARTICLES = 64;
const MAX_FLOATING_TEXTS = 10;

export class ParticlePool {
  public readonly items: Particle[] = [];
  private cursor = 0;

  constructor() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.items.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#C8281E',
        life: 0,
        maxLife: 0.4,
      });
    }
  }

  public burst(
    x: number,
    y: number,
    count: number,
    colors: readonly string[],
    speedMin = 70,
    speedMax = 210
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 35;
      p.size = Math.random() < 0.5 ? 4 : 6;
      p.color = colors[i % colors.length];
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.22;
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const rx = Math.round(p.x / 2) * 2;
      const ry = Math.round(p.y / 2) * 2;
      ctx.fillRect(rx, ry, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  public clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.items[i].active = false;
    }
  }
}

export class FloatingTextPool {
  public readonly items: FloatingText[] = [];
  private cursor = 0;

  constructor() {
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.items.push({
        active: false,
        x: 0,
        y: 0,
        vy: -55,
        text: '',
        subtext: '',
        color: '#C8281E',
        life: 0,
        maxLife: 0.75,
      });
    }
  }

  public spawn(x: number, y: number, text: string, color: string, subtext = ''): void {
    const item = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_FLOATING_TEXTS;
    item.active = true;
    item.x = x;
    item.y = y;
    item.vy = -52;
    item.text = text;
    item.subtext = subtext;
    item.color = color;
    item.life = 0;
    item.maxLife = 0.8;
  }

  public update(dt: number): void {
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const item = this.items[i];
      if (!item.active) continue;
      item.life += dt;
      if (item.life >= item.maxLife) {
        item.active = false;
        continue;
      }
      item.y += item.vy * dt;
      item.vy *= 0.94;
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const item = this.items[i];
      if (!item.active) continue;
      const t = item.life / item.maxLife;
      const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
      ctx.globalAlpha = alpha;
      ctx.font = '800 22px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(item.text, item.x, item.y);
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, item.x, item.y);

      if (item.subtext) {
        ctx.font = '700 13px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeText(item.subtext, item.x, item.y + 22);
        ctx.fillStyle = '#1E293B';
        ctx.fillText(item.subtext, item.x, item.y + 22);
      }
    }
    ctx.restore();
  }

  public clear(): void {
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.items[i].active = false;
    }
  }
}

/** Snap helper for crisp pixel-art blocks */
function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Draw pixel-art Japanese corporate steel desk, dark green desk mat,
 * and peripheral office props (teacup with steam, desktop calendar, paper tray, pens).
 */
export function drawOfficeDesk(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  topSafePx: number
): void {
  const p = 4; // Base pixel art grid size

  // 1. Classic Japanese corporate steel desk surface (muted cool olive-gray)
  pxRect(ctx, 0, 0, width, height, '#45544E');

  // Subtle pixel wood-grain / steel desk top trim bar
  const trimY = Math.max(0, Math.round(topSafePx - 12));
  pxRect(ctx, 0, trimY, width, 12, '#34413C');
  pxRect(ctx, 0, trimY + 12, width, 4, '#566861');

  // Subtle pixel texture dots on steel desk
  ctx.fillStyle = '#3E4C46';
  for (let y = trimY + 24; y < height; y += 24) {
    for (let x = (y % 48 === 0 ? 12 : 28); x < width; x += 48) {
      ctx.fillRect(x, y, p, p);
    }
  }

  // 2. Central green leatherette desk mat (classic Showa/Heisei office mat)
  const playH = height - topSafePx;
  const matW = Math.min(width - 24, Math.max(330, Math.min(640, width * 0.72)));
  const matH = Math.min(playH - 28, Math.max(340, playH * 0.84));
  const matX = Math.round((width - matW) / 2);
  const matY = Math.round(topSafePx + (playH - matH) / 2);

  // Drop shadow under mat
  pxRect(ctx, matX + p, matY + p, matW, matH, '#202B27');
  // Outer border of desk mat
  pxRect(ctx, matX, matY, matW, matH, '#1F3A31');
  // Inner green mat surface
  pxRect(ctx, matX + p * 2, matY + p * 2, matW - p * 4, matH - p * 4, '#2A4B40');

  // Pixel stitching dashes along mat inner edge
  ctx.fillStyle = '#3B6356';
  for (let sx = matX + p * 4; sx < matX + matW - p * 4; sx += p * 4) {
    ctx.fillRect(sx, matY + p * 3, p * 2, p);
    ctx.fillRect(sx, matY + matH - p * 4, p * 2, p);
  }
  for (let sy = matY + p * 4; sy < matY + matH - p * 4; sy += p * 4) {
    ctx.fillRect(matX + p * 3, sy, p, p * 2);
    ctx.fillRect(matX + matW - p * 4, sy, p, p * 2);
  }

  // 3. Peripheral pixel-art office props when space allows (especially rich on desktop/tablet)
  const leftMargin = matX;
  const rightMargin = width - (matX + matW);

  if (leftMargin >= 88) {
    // Left side: Pixel-art green ceramic yunomi teacup + rising pixel steam
    const cupX = Math.round(leftMargin * 0.45);
    const cupY = Math.round(topSafePx + playH * 0.28);
    drawPixelTeacup(ctx, cupX, cupY, timeSec);

    // Left bottom: Pixel-art "未決" document inbox stack
    const trayX = Math.round(Math.max(16, leftMargin * 0.22));
    const trayY = Math.round(topSafePx + playH * 0.56);
    drawPixelInboxTray(ctx, trayX, trayY);
  }

  if (rightMargin >= 88) {
    // Right top: Pixel-art desk calendar
    const calX = Math.round(matX + matW + rightMargin * 0.22);
    const calY = Math.round(topSafePx + playH * 0.16);
    drawPixelCalendar(ctx, calX, calY);

    // Right mid: Pixel-art fountain pen & ballpoint pen tray
    const penX = Math.round(matX + matW + rightMargin * 0.24);
    const penY = Math.round(topSafePx + playH * 0.52);
    drawPixelPenTray(ctx, penX, penY);
  }
}

function drawPixelTeacup(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
): void {
  const p = 4;
  // Wooden coaster
  pxRect(ctx, cx - 7 * p, cy - 7 * p, 14 * p, 14 * p, '#6B482E');
  pxRect(ctx, cx - 6 * p, cy - 6 * p, 12 * p, 12 * p, '#825B3D');
  // Cup shadow
  pxRect(ctx, cx - 4 * p + p, cy - 4 * p + p, 9 * p, 9 * p, '#47301F');
  // Cup outer ceramic
  pxRect(ctx, cx - 5 * p, cy - 4 * p, 10 * p, 8 * p, '#D8DEC8');
  pxRect(ctx, cx - 4 * p, cy - 5 * p, 8 * p, 10 * p, '#D8DEC8');
  // Inner green tea
  pxRect(ctx, cx - 3 * p, cy - 3 * p, 6 * p, 6 * p, '#6D8C3F');
  pxRect(ctx, cx - 2 * p, cy - 2 * p, 2 * p, p, '#9AB862');
  // Animated pixel steam
  const sway = Math.round(Math.sin(timeSec * 2.4) * 2) * p;
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(cx - p + sway, cy - 8 * p, p, 2 * p);
  ctx.fillRect(cx + 2 * p - sway, cy - 10 * p, p, 2 * p);
}

function drawPixelInboxTray(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const p = 4;
  // Steel tray
  pxRect(ctx, x + p, y + p, 22 * p, 28 * p, '#232C29');
  pxRect(ctx, x, y, 22 * p, 28 * p, '#647078');
  pxRect(ctx, x + p, y + p, 20 * p, 26 * p, '#4C565E');
  // Stacked white papers inside
  pxRect(ctx, x + 2 * p, y + 3 * p, 18 * p, 22 * p, '#DCD8CC');
  pxRect(ctx, x + 3 * p, y + 2 * p, 16 * p, 22 * p, '#F2EFE6');
  // Tiny horizontal ruled pixel lines
  for (let ly = 0; ly < 5; ly++) {
    pxRect(ctx, x + 5 * p, y + (5 + ly * 3) * p, 11 * p, p, '#B6B9BE');
  }
}

function drawPixelCalendar(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const p = 4;
  // Calendar stand shadow & body
  pxRect(ctx, x + p, y + p, 20 * p, 20 * p, '#242D2A');
  pxRect(ctx, x, y, 20 * p, 20 * p, '#F3F0E6');
  // Top crimson header
  pxRect(ctx, x, y, 20 * p, 5 * p, '#B62D24');
  // Metal binder rings
  pxRect(ctx, x + 4 * p, y - p, 2 * p, 3 * p, '#CBD5E1');
  pxRect(ctx, x + 14 * p, y - p, 2 * p, 3 * p, '#CBD5E1');
  // Pixel grid of days
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      pxRect(
        ctx,
        x + (2 + col * 3) * p,
        y + (7 + row * 4) * p,
        2 * p,
        2 * p,
        col === 4 ? '#C8281E' : '#475569'
      );
    }
  }
}

function drawPixelPenTray(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const p = 4;
  pxRect(ctx, x + p, y + p, 18 * p, 8 * p, '#232C29');
  pxRect(ctx, x, y, 18 * p, 8 * p, '#2E373E');
  // Black fountain pen
  pxRect(ctx, x + 2 * p, y + 2 * p, 12 * p, 2 * p, '#111827');
  pxRect(ctx, x + 14 * p, y + 2 * p, 2 * p, 2 * p, '#D4AF37');
  // Red correction pen
  pxRect(ctx, x + 3 * p, y + 5 * p, 11 * p, 1.5 * p, '#C8281E');
  pxRect(ctx, x + 14 * p, y + 5 * p, 2 * p, 1.5 * p, '#E2E8F0');
}

/**
 * Computes the screen bounding box for the active document on the desk.
 */
export function computeDocumentRect(
  width: number,
  height: number,
  topSafePx: number,
  doc: ActiveDocument | null
): DocumentRect {
  const playH = height - topSafePx;
  const docW = Math.round(Math.min(width - 40, Math.min(340, Math.max(250, width * 0.76))));
  const docH = Math.round(Math.min(playH - 96, Math.min(390, Math.max(280, playH * 0.66))));

  let centerX = width / 2;
  let centerY = topSafePx + playH * 0.48;

  if (doc) {
    // Slide-in animation during first 0.14s
    const enterT = Math.min(1, doc.elapsed / 0.14);
    const easedEnter = 1 - Math.pow(1 - enterT, 3);
    const enterOffsetY = (1 - easedEnter) * 56;

    // Exit slide animation when resolved
    let exitOffsetX = 0;
    if (doc.resolved) {
      const exitT = Math.min(1, Math.max(0, (doc.resolvedTimer - 0.16) / 0.16));
      exitOffsetX = exitT * exitT * (width * 0.65);
    }

    // Manager hand shift offset
    const maxShiftX = Math.min(72, width * 0.17);
    const maxShiftY = 24;
    centerX += doc.shiftX * maxShiftX + exitOffsetX;
    centerY += doc.shiftY * maxShiftY + enterOffsetY;
  }

  const x = Math.round(centerX - docW / 2);
  const y = Math.round(centerY - docH / 2);

  const stampBoxSize = Math.round(Math.min(92, Math.max(74, docW * 0.28)));
  const stampBoxX = Math.round(x + docW - stampBoxSize - 22);
  const stampBoxY = Math.round(y + docH - stampBoxSize - 24);

  return { x, y, w: docW, h: docH, stampBoxX, stampBoxY, stampBoxSize };
}

/**
 * Draw the pixel-art corporate document with crisp normal-font text overlays
 * and glowing timing stamp box.
 */
export function drawDocument(
  ctx: CanvasRenderingContext2D,
  rect: DocumentRect,
  doc: ActiveDocument,
  timeSec: number,
  isLowInk: boolean
): void {
  const { x, y, w, h, stampBoxX, stampBoxY, stampBoxSize } = rect;
  const p = 4;

  // Paper drop shadow (pixel-stepped)
  pxRect(ctx, x + p * 2, y + p * 2, w, h, 'rgba(13, 21, 18, 0.45)');

  if (doc.kind === 'reverse') {
    // Reverse (face-down) document: unmistakable kraft/back-of-sheet look + subtle warning texture
    pxRect(ctx, x, y, w, h, '#2E2A25');
    pxRect(ctx, x + p, y + p, w - p * 2, h - p * 2, '#D9CFB8');
    pxRect(ctx, x + p * 2, y + p * 2, w - p * 4, h - p * 4, '#E5DEC9');

    // Back-side bleed-through faint pixel stripes (mimics text printed on the other side)
    ctx.fillStyle = 'rgba(84, 74, 60, 0.14)';
    for (let row = 0; row < 7; row++) {
      const barW = (row % 2 === 0 ? 0.62 : 0.45) * (w - 48);
      ctx.fillRect(x + 24, y + 66 + row * 28, Math.round(barW), 8);
    }

    // Folded corner dog-ear pixel art at bottom-right
    const fold = 28;
    pxRect(ctx, x + w - fold - p, y + h - fold - p, fold, fold, '#C7BBA0');
    pxRect(ctx, x + w - fold, y + h - fold, fold, fold, '#2A4B40');

    // Center clear Japanese notice (unmistakable even on small screens)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#574B3C';
    ctx.font = '700 18px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
    ctx.fillText('【 裏 向 き 書 類 】', x + w / 2, y + h * 0.42);
    ctx.font = '600 13px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
    ctx.fillStyle = '#7A6852';
    ctx.fillText('押印厳禁・やり過ごせ！', x + w / 2, y + h * 0.52);
    ctx.restore();
  } else {
    const isUrgent = doc.kind === 'urgent';

    // Outer pixel border (crimson for urgent, charcoal for normal)
    pxRect(ctx, x, y, w, h, isUrgent ? '#B91C1C' : '#262B33');
    // Paper body
    pxRect(ctx, x + p, y + p, w - p * 2, h - p * 2, isUrgent ? '#FFF5F5' : '#FAF8F2');

    // Urgent crimson stripes along top & left
    if (isUrgent) {
      pxRect(ctx, x + p, y + p, w - p * 2, 34, '#C8281E');
    } else {
      // Serious formal double-ruled header line
      pxRect(ctx, x + 16, y + 48, w - 32, 2, '#2C3440');
      pxRect(ctx, x + 16, y + 52, w - 32, 1, '#94A3B8');
    }

    // Crisp normal-font Japanese document metadata & title
    ctx.save();
    if (isUrgent) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 14px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('至急決裁 ・ ボーナス×2 / コンボ+3', x + 16, y + 21);
    } else {
      ctx.fillStyle = '#475569';
      ctx.font = '600 11px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${doc.department} 起案`, x + 18, y + 28);
      ctx.textAlign = 'right';
      ctx.fillText(doc.docNumber, x + w - 18, y + 28);
    }

    // Document Title (crisp readable Japanese text)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isUrgent ? '#991B1B' : '#111827';
    ctx.font = '800 20px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
    ctx.fillText(doc.title, x + 18, isUrgent ? y + 50 : y + 64);

    // Formal pixel-art ruled body table lines (abstract corporate text rows)
    const bodyStartY = isUrgent ? y + 86 : y + 98;
    const rowCount = 4;
    for (let i = 0; i < rowCount; i++) {
      const ry = bodyStartY + i * 24;
      pxRect(ctx, x + 18, ry, w - 36, 2, '#E2E0D5');
      // Pixel text bars
      const lineLen = i === 3 ? (w - 36) * 0.42 : (w - 36) * (0.72 - (i % 2) * 0.14);
      pxRect(ctx, x + 18, ry + 8, lineLen, 6, isUrgent ? '#E5C6C6' : '#CBD2D9');
    }

    // Left bottom: subtle approval ledger labels
    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
    ctx.fillText('決裁区分：上司専決', x + 18, stampBoxY + 12);
    ctx.fillText(
      isLowInk ? '※朱肉薄め（得点半減）' : '光る瞬間に書類をタップ',
      x + 18,
      stampBoxY + 32
    );

    // Timing progress bar directly under left ledger notes (helps read glow rhythm)
    const barW = Math.max(88, stampBoxX - (x + 18) - 14);
    const barX = x + 18;
    const barY = stampBoxY + 56;
    const barH = 12;
    pxRect(ctx, barX, barY, barW, barH, '#D5D8DC');
    // Sweet spot zone on timing bar
    const sweetX = barX + Math.round(doc.glowStart * barW);
    const sweetW = Math.max(8, Math.round((doc.glowEnd - doc.glowStart) * barW));
    pxRect(ctx, sweetX, barY, sweetW, barH, '#FACC15');
    // Moving timing cursor
    const cursorX = barX + Math.round(doc.cycleProgress * (barW - 4));
    pxRect(ctx, cursorX, barY - 3, 4, barH + 6, '#1E293B');

    ctx.restore();

    // --- STAMP BOX (押印欄) with vivid glow on sweet spot ---
    const isGlowing =
      !doc.resolved &&
      doc.cycleProgress >= doc.glowStart &&
      doc.cycleProgress <= doc.glowEnd;

    // Outer glow aura when in sweet spot
    if (isGlowing) {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 28);
      ctx.save();
      ctx.fillStyle = `rgba(250, 204, 21, ${0.38 * pulse})`;
      ctx.fillRect(stampBoxX - 8, stampBoxY - 8, stampBoxSize + 16, stampBoxSize + 16);
      ctx.fillStyle = `rgba(234, 88, 12, ${0.35 * pulse})`;
      ctx.fillRect(stampBoxX - 4, stampBoxY - 4, stampBoxSize + 8, stampBoxSize + 8);
      ctx.restore();
    }

    // Pixel border of stamp box
    pxRect(
      ctx,
      stampBoxX,
      stampBoxY,
      stampBoxSize,
      stampBoxSize,
      isGlowing ? '#D97706' : '#64748B'
    );
    pxRect(
      ctx,
      stampBoxX + 3,
      stampBoxY + 3,
      stampBoxSize - 6,
      stampBoxSize - 6,
      isGlowing ? '#FEF9C3' : '#FFFFFF'
    );

    // Header label inside stamp box ("承認印")
    pxRect(ctx, stampBoxX + 3, stampBoxY + 3, stampBoxSize - 6, 18, isGlowing ? '#F59E0B' : '#E2E8F0');
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isGlowing ? '#FFFFFF' : '#334155';
    ctx.font = '700 11px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
    ctx.fillText(isGlowing ? '今だ！' : '承認印', stampBoxX + stampBoxSize / 2, stampBoxY + 12);
    ctx.restore();

    // Dotted pixel target circle inside stamp box
    if (!doc.resolved) {
      const cx = stampBoxX + stampBoxSize / 2;
      const cy = stampBoxY + 18 + (stampBoxSize - 18) / 2;
      const targetR = Math.round((stampBoxSize - 32) / 2);
      ctx.save();
      ctx.strokeStyle = isGlowing ? '#DC2626' : '#CBD5E1';
      ctx.lineWidth = isGlowing ? 3 : 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, targetR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Document time limit gauge along bottom edge of paper
  const timeRatio = Math.max(0, 1 - doc.elapsed / doc.duration);
  const gaugeColor =
    doc.kind === 'reverse'
      ? '#64748B'
      : timeRatio < 0.28
        ? '#DC2626'
        : doc.kind === 'urgent'
          ? '#EA580C'
          : '#0D9488';
  pxRect(ctx, x + p, y + h - 10, w - p * 2, 6, '#CBD5E1');
  pxRect(ctx, x + p, y + h - 10, Math.round((w - p * 2) * timeRatio), 6, gaugeColor);

  // If document has been stamped, render the pixel-art vermilion hanko impression!
  if (doc.resolved && doc.resolvedOutcome && doc.resolvedOutcome !== 'timeout_remand' && doc.resolvedOutcome !== 'reverse_safe') {
    const cx =
      doc.kind === 'reverse'
        ? x + w / 2
        : stampBoxX + stampBoxSize / 2 + doc.stampOffsetX;
    const cy =
      doc.kind === 'reverse'
        ? y + h * 0.5
        : stampBoxY + 18 + (stampBoxSize - 18) / 2 + doc.stampOffsetY;

    drawHankoSeal(
      ctx,
      cx,
      cy,
      doc.resolvedOutcome === 'reverse_mistake' ? 38 : Math.round((stampBoxSize - 24) / 2),
      doc.resolvedOutcome === 'reverse_mistake'
        ? '始末書'
        : doc.resolvedOutcome === 'perfect_urgent'
          ? '至急済'
          : '承認',
      doc.stampAngle,
      doc.resolvedOutcome === 'reverse_mistake' ? 1 : doc.stampedInkStrength
    );
  }
}

/**
 * Draw crisp pixel-framed vermilion Hanko seal impression.
 */
export function drawHankoSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  label: string,
  angleRad: number,
  inkStrength: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  // Low ink renders noticeably pale/faded
  ctx.globalAlpha = Math.max(0.28, Math.min(1, inkStrength));

  const color = '#C8281E';
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Inner thin circle
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = label.length >= 3 ? Math.round(radius * 0.56) : Math.round(radius * 0.78);
  ctx.font = `900 ${fontSize}px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", serif`;
  ctx.fillText(label, 0, 1);

  ctx.restore();
}

/**
 * Draw the boss's pixel-art wooden Hanko stamper descending onto the stamp box.
 */
export function drawBossHankoStamper(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  slamProgress: number // 0 = idle hovering right, 1 = slammed down
): void {
  const p = 4;
  // Smooth hover-to-slam trajectory
  const x = Math.round(targetX + (1 - slamProgress) * 44);
  const y = Math.round(targetY - 22 - (1 - slamProgress) * 38);

  // Shadow on desk/paper
  const shadowOffset = Math.round((1 - slamProgress) * 18);
  pxRect(ctx, x - 5 * p + shadowOffset, y + 6 * p + shadowOffset, 10 * p, 4 * p, 'rgba(0,0,0,0.28)');

  // Wooden cylinder handle (rich warm Japanese tsugue wood pixel art)
  pxRect(ctx, x - 4 * p, y - 9 * p, 8 * p, 14 * p, '#4E2A14'); // outline
  pxRect(ctx, x - 3 * p, y - 8 * p, 6 * p, 12 * p, '#B6773F'); // body
  pxRect(ctx, x - 2 * p, y - 8 * p, 2 * p, 12 * p, '#D89E63'); // highlight
  pxRect(ctx, x + p, y - 8 * p, 2 * p, 12 * p, '#8F5729'); // shade

  // Top wooden cap
  pxRect(ctx, x - 3 * p, y - 10 * p, 6 * p, 2 * p, '#E5B57E');

  // Brass alignment collar
  pxRect(ctx, x - 4 * p, y + 2 * p, 8 * p, 2 * p, '#D9A738');

  // Vermilion ink-soaked stamp face at bottom
  pxRect(ctx, x - 4 * p, y + 4 * p, 8 * p, 2 * p, '#C8281E');
}

/**
 * Draw the Manager's Hand (課長の手) — pixel-art suit sleeve, white shirt cuff,
 * wristwatch, and hand sliding in to cover or shove the document!
 */
export function drawManagerHand(
  ctx: CanvasRenderingContext2D,
  docRect: DocumentRect,
  hand: ManagerHandState,
  canvasWidth: number
): void {
  if (!hand.active || hand.progress <= 0.01) return;

  const p = 4;
  const isRight = hand.side === 'right';
  const targetX =
    hand.mode === 'cover'
      ? docRect.stampBoxX + docRect.stampBoxSize * 0.45
      : isRight
        ? docRect.x + docRect.w - 10
        : docRect.x + 10;
  const targetY =
    hand.mode === 'cover'
      ? docRect.stampBoxY + docRect.stampBoxSize * 0.45
      : docRect.y + docRect.h * 0.55;

  const startX = isRight ? canvasWidth + 140 : -140;
  const curX = Math.round(startX + (targetX - startX) * hand.progress);
  const curY = Math.round(targetY);

  ctx.save();
  ctx.translate(curX, curY);
  if (!isRight) {
    ctx.scale(-1, 1);
  }

  // Drop shadow under hand & arm
  pxRect(ctx, -18 * p, -7 * p + 8, 56 * p, 16 * p, 'rgba(0,0,0,0.28)');

  // Pixel-art hand palm & fingers pointing left toward document
  // Fingers
  pxRect(ctx, -19 * p, -6 * p, 10 * p, 3 * p, '#8D5B43');
  pxRect(ctx, -18 * p, -5 * p, 9 * p, 2 * p, '#F2C29B');

  pxRect(ctx, -21 * p, -2 * p, 12 * p, 3 * p, '#8D5B43');
  pxRect(ctx, -20 * p, -1 * p, 11 * p, 2 * p, '#F2C29B');

  pxRect(ctx, -20 * p, 2 * p, 11 * p, 3 * p, '#8D5B43');
  pxRect(ctx, -19 * p, 3 * p, 10 * p, 2 * p, '#F2C29B');

  // Thumb
  pxRect(ctx, -13 * p, 6 * p, 8 * p, 3 * p, '#8D5B43');
  pxRect(ctx, -12 * p, 6 * p, 7 * p, 2 * p, '#E5AF84');

  // Palm
  pxRect(ctx, -10 * p, -6 * p, 12 * p, 13 * p, '#8D5B43');
  pxRect(ctx, -9 * p, -5 * p, 10 * p, 11 * p, '#F2C29B');
  pxRect(ctx, -6 * p, -3 * p, 6 * p, 6 * p, '#F8D4B4');

  // Silver business wristwatch
  pxRect(ctx, 2 * p, -6 * p, 3 * p, 13 * p, '#64748B');
  pxRect(ctx, 2 * p, -3 * p, 3 * p, 7 * p, '#E2E8F0');
  pxRect(ctx, 3 * p, -2 * p, p, 5 * p, '#1E293B');

  // Crisp white dress shirt cuff
  pxRect(ctx, 5 * p, -7 * p, 5 * p, 15 * p, '#CBD5E1');
  pxRect(ctx, 6 * p, -6 * p, 4 * p, 13 * p, '#FFFFFF');

  // Charcoal gray business suit sleeve extending offscreen
  pxRect(ctx, 10 * p, -8 * p, 46 * p, 17 * p, '#1F2937');
  pxRect(ctx, 11 * p, -7 * p, 45 * p, 15 * p, '#374151');
  pxRect(ctx, 11 * p, -5 * p, 45 * p, 3 * p, '#4B5563'); // sleeve highlight
  // Two sleeve cuff buttons
  pxRect(ctx, 12 * p, 3 * p, 2 * p, 2 * p, '#111827');
  pxRect(ctx, 15 * p, 3 * p, 2 * p, 2 * p, '#111827');

  // Small crisp tag on sleeve so player instantly laughs & recognizes "課長の手"
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 11px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    hand.mode === 'cover' ? '課長の手（隠す）' : '課長の手（ずらす）',
    curX + (isRight ? 66 : -66),
    curY + 3
  );
  ctx.restore();
}

/**
 * Draw the Director (部長) slowly strolling across the desk foreground,
 * freezing all motion for 1-2 seconds!
 */
export function drawDirectorPass(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  director: DirectorPassState
): void {
  if (!director.active) return;

  // Dramatic freeze tint across the desk
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.fillRect(0, 0, width, height);

  const p = 6;
  const startX = director.direction === 1 ? -140 : width + 140;
  const endX = director.direction === 1 ? width + 140 : -140;
  const x = Math.round(startX + (endX - startX) * director.progress);
  const bob = Math.round(Math.abs(Math.sin(director.progress * Math.PI * 6)) * 6);
  const baseY = Math.round(height * 0.56) - bob;

  ctx.save();
  ctx.translate(x, baseY);
  if (director.direction === -1) {
    ctx.scale(-1, 1);
  }

  // Pixel-art Director silhouette/sprite: broad navy suit shoulders, dignified glasses, gold tie pin
  // Suit torso
  pxRect(ctx, -10 * p, 2 * p, 20 * p, 20 * p, '#0F172A');
  pxRect(ctx, -9 * p, 3 * p, 18 * p, 18 * p, '#1E293B');
  // White shirt V & red/gold tie
  pxRect(ctx, -3 * p, 2 * p, 6 * p, 9 * p, '#F8FAFC');
  pxRect(ctx, -1 * p, 3 * p, 2 * p, 12 * p, '#991B1B');
  pxRect(ctx, -1 * p, 8 * p, 2 * p, p, '#FACC15'); // tie pin

  // Head
  pxRect(ctx, -6 * p, -12 * p, 12 * p, 14 * p, '#7C4D3A');
  pxRect(ctx, -5 * p, -11 * p, 10 * p, 12 * p, '#EAB996');
  // Silver-gray slicked hair (distinguished 部長 style)
  pxRect(ctx, -6 * p, -13 * p, 12 * p, 4 * p, '#64748B');
  pxRect(ctx, -6 * p, -10 * p, 2 * p, 4 * p, '#64748B');
  pxRect(ctx, 4 * p, -10 * p, 2 * p, 3 * p, '#64748B');
  // Authoritative square glasses
  pxRect(ctx, -3 * p, -7 * p, 4 * p, 3 * p, '#0F172A');
  pxRect(ctx, 2 * p, -7 * p, 4 * p, 3 * p, '#0F172A');
  pxRect(ctx, -2 * p, -6 * p, 2 * p, p, '#BAE6FD'); // lens glint
  pxRect(ctx, 3 * p, -6 * p, 2 * p, p, '#BAE6FD');
  // Stern mustache/frown
  pxRect(ctx, -1 * p, -2 * p, 5 * p, p, '#475569');

  ctx.restore();

  // Crisp freeze banner at center-top of desk
  const bannerW = Math.min(width - 32, 340);
  const bannerH = 48;
  const bx = Math.round((width - bannerW) / 2);
  const by = Math.round(height * 0.27);
  pxRect(ctx, bx + 4, by + 4, bannerW, bannerH, 'rgba(0,0,0,0.4)');
  pxRect(ctx, bx, by, bannerW, bannerH, '#0F172A');
  pxRect(ctx, bx + 3, by + 3, bannerW - 6, bannerH - 6, '#1E293B');
  ctx.fillStyle = '#FACC15';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 16px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
  ctx.fillText('部長通過中… 全員直立不動！', width / 2, by + bannerH / 2);

  ctx.restore();
}
