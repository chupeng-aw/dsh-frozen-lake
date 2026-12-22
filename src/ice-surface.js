// Frozen Lake Overlay - Clean, Restrained Ice Surface (Matched to Original Reference Video)
// - Translucent icy sky blue RGB(206, 233, 251) with luminous pale-white inner frost edges
// - Static hairline silver-white cracks & delicate upper-right fern frost dendrites
// - NO noisy falling snow specks; only graceful fine white curved skate blade trails & subtle action spray

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, seed) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm2D(x, y, seed) {
  return valueNoise2D(x, y, seed) * 0.65 + valueNoise2D(x * 2.03 + 17.3, y * 2.03 + 9.7, seed + 101) * 0.35;
}

function normalizeRadii(radius, w, h) {
  let tl, tr, br, bl;
  if (Array.isArray(radius)) {
    tl = Math.max(0, Number(radius[0]) || 0);
    tr = Math.max(0, Number(radius[1]) || 0);
    br = Math.max(0, Number(radius[2]) || 0);
    bl = Math.max(0, Number(radius[3]) || 0);
  } else {
    const r = Math.max(0, Number(radius) || 0);
    tl = r;
    tr = r;
    br = r;
    bl = r;
  }
  const f = Math.min(
    1,
    tl + tr > 0 ? w / (tl + tr) : 1,
    bl + br > 0 ? w / (bl + br) : 1,
    tl + bl > 0 ? h / (tl + bl) : 1,
    tr + br > 0 ? h / (tr + br) : 1,
  );
  return [tl * f, tr * f, br * f, bl * f];
}

export function drawSuperellipseRectPath(ctx, x, y, w, h, radii, k = 1) {
  const [tl, tr, br, bl] = normalizeRadii(radii, w, h);
  ctx.beginPath();

  if (Math.abs(k - 1) < 0.01) {
    ctx.moveTo(x + tl, y);
    ctx.arcTo(x + w, y, x + w, y + h, tr);
    ctx.arcTo(x + w, y + h, x, y + h, br);
    ctx.arcTo(x, y + h, x, y, bl);
    ctx.arcTo(x, y, x + w, y, tl);
    ctx.closePath();
    return;
  }

  const p = Math.pow(2, Math.max(0.05, k));
  const exp = 2 / p;
  const segs = 16;

  // Start top edge after TL corner
  ctx.moveTo(x + tl, y);
  // Top edge -> TR corner (cx, cy) = (x + w - tr, y + tr)
  ctx.lineTo(x + w - tr, y);
  if (tr > 0) {
    const cx = x + w - tr;
    const cy = y + tr;
    for (let i = 1; i <= segs; i++) {
      const theta = (i / segs) * (Math.PI * 0.5);
      const px = cx + tr * Math.pow(Math.max(0, Math.sin(theta)), exp);
      const py = cy - tr * Math.pow(Math.max(0, Math.cos(theta)), exp);
      ctx.lineTo(px, py);
    }
  }
  // Right edge -> BR corner (cx, cy) = (x + w - br, y + h - br)
  ctx.lineTo(x + w, y + h - br);
  if (br > 0) {
    const cx = x + w - br;
    const cy = y + h - br;
    for (let i = 1; i <= segs; i++) {
      const theta = (i / segs) * (Math.PI * 0.5);
      const px = cx + br * Math.pow(Math.max(0, Math.cos(theta)), exp);
      const py = cy + br * Math.pow(Math.max(0, Math.sin(theta)), exp);
      ctx.lineTo(px, py);
    }
  }
  // Bottom edge -> BL corner (cx, cy) = (x + bl, y + h - bl)
  ctx.lineTo(x + bl, y + h);
  if (bl > 0) {
    const cx = x + bl;
    const cy = y + h - bl;
    for (let i = 1; i <= segs; i++) {
      const theta = (i / segs) * (Math.PI * 0.5);
      const px = cx - bl * Math.pow(Math.max(0, Math.sin(theta)), exp);
      const py = cy + bl * Math.pow(Math.max(0, Math.cos(theta)), exp);
      ctx.lineTo(px, py);
    }
  }
  // Left edge -> TL corner (cx, cy) = (x + tl, y + tl)
  ctx.lineTo(x, y + tl);
  if (tl > 0) {
    const cx = x + tl;
    const cy = y + tl;
    for (let i = 1; i <= segs; i++) {
      const theta = (i / segs) * (Math.PI * 0.5);
      const px = cx - tl * Math.pow(Math.max(0, Math.cos(theta)), exp);
      const py = cy - tl * Math.pow(Math.max(0, Math.sin(theta)), exp);
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

export class IceSurface {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.radius = 20;
    this.radii = [20, 20, 20, 20];
    this.radiiKey = '20,20,20,20';
    this.dpr = 1;
    this.fullBleed = false;
    this.cornerShapeK = 1;
    this.theme = 'light';
    this.seed = 20261221;

    this.staticCanvas = document.createElement('canvas');
    this.staticCtx = this.staticCanvas.getContext('2d');

    this.trailCanvas = document.createElement('canvas');
    this.trailCtx = this.trailCanvas.getContext('2d');

    this.frostMaskCanvas = document.createElement('canvas');
    this.frostMaskCtx = this.frostMaskCanvas.getContext('2d');
    this.frostRimCanvas = document.createElement('canvas');
    this.frostRimCtx = this.frostRimCanvas.getContext('2d');
    this._frostGridW = 0;
    this._frostGridH = 0;
    this._frostField = null;
    this._frostMaskImg = null;
    this._frostRimImg = null;
    this._lastFrostKey = -1;

    this.particles = [];
    this._trailFadeAccum = 0;
  }

  resize(width, height, radius = 20, theme = 'light', seed = null, opts = {}) {
    const w = Math.max(120, Number(width) || 0);
    const h = Math.max(48, Number(height) || 0);
    const radii = Array.isArray(radius)
      ? [
          Math.max(0, Number(radius[0]) || 0),
          Math.max(0, Number(radius[1]) || 0),
          Math.max(0, Number(radius[2]) || 0),
          Math.max(0, Number(radius[3]) || 0),
        ]
      : [
          Math.max(0, Number(radius) || 0),
          Math.max(0, Number(radius) || 0),
          Math.max(0, Number(radius) || 0),
          Math.max(0, Number(radius) || 0),
        ];
    const radiiKey = radii.map((v) => v.toFixed(2)).join(',');
    const dpr = Math.min(3, Math.max(1, Number(opts && opts.dpr) || 1));
    const fullBleed = Boolean(opts && opts.fullBleed);
    const cornerShapeK = opts && Number.isFinite(opts.cornerShapeK) ? opts.cornerShapeK : 1;
    const nextSeed = seed !== null ? seed : this.seed;
    if (
      Math.abs(w - this.width) < 0.01 &&
      Math.abs(h - this.height) < 0.01 &&
      radiiKey === this.radiiKey &&
      Math.abs(dpr - this.dpr) < 0.001 &&
      fullBleed === this.fullBleed &&
      Math.abs(cornerShapeK - this.cornerShapeK) < 0.001 &&
      theme === this.theme &&
      nextSeed === this.seed
    ) {
      return;
    }

    this.width = w;
    this.height = h;
    this.radius = radii[0];
    this.radii = radii;
    this.radiiKey = radiiKey;
    this.dpr = dpr;
    this.fullBleed = fullBleed;
    this.cornerShapeK = cornerShapeK;
    this.theme = theme;
    this.seed = nextSeed;

    const pxW = Math.max(1, Math.round(w * dpr));
    const pxH = Math.max(1, Math.round(h * dpr));
    this.staticCanvas.width = pxW;
    this.staticCanvas.height = pxH;
    this.trailCanvas.width = pxW;
    this.trailCanvas.height = pxH;

    this.staticCtx.setTransform(pxW / w, 0, 0, pxH / h, 0, 0);
    this.trailCtx.setTransform(pxW / w, 0, 0, pxH / h, 0, 0);

    this._renderStaticIce();
  }

  reseed(seed = (Date.now() & 0xffffff)) {
    this.seed = seed;
    if (this.width > 0 && this.height > 0) {
      this._renderStaticIce();
    }
  }

  clearTrails() {
    this.trailCtx.clearRect(0, 0, this.width, this.height);
    this.particles.length = 0;
  }

  _renderStaticIce() {
    const ctx = this.staticCtx;
    const w = this.width;
    const h = this.height;
    const isDark = this.theme === 'dark';
    const rand = mulberry32(this.seed);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (!this.fullBleed) {
      drawSuperellipseRectPath(ctx, 0, 0, w, h, this.radii, this.cornerShapeK);
      ctx.clip();
    }

    // 1. Thick translucent icy sky-blue frost glaze RGB(206, 233, 251)
    const grad = ctx.createLinearGradient(0, 0, w * 0.14, h);
    if (isDark) {
      grad.addColorStop(0, 'rgba(132, 194, 242, 0.30)');
      grad.addColorStop(0.5, 'rgba(160, 212, 248, 0.24)');
      grad.addColorStop(1, 'rgba(120, 182, 236, 0.32)');
    } else {
      grad.addColorStop(0, 'rgba(196, 228, 250, 0.56)');
      grad.addColorStop(0.45, 'rgba(210, 236, 252, 0.50)');
      grad.addColorStop(1, 'rgba(192, 224, 249, 0.60)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Luminous pale-white frosted inner rim (top & bottom edges, matching original)
    const topEdge = ctx.createLinearGradient(0, 0, 0, Math.min(20, h * 0.28));
    topEdge.addColorStop(0, isDark ? 'rgba(214, 240, 255, 0.32)' : 'rgba(226, 245, 255, 0.72)');
    topEdge.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = topEdge;
    ctx.fillRect(0, 0, w, h * 0.32);

    const botEdge = ctx.createLinearGradient(0, h, 0, h - Math.min(18, h * 0.26));
    botEdge.addColorStop(0, isDark ? 'rgba(202, 232, 255, 0.28)' : 'rgba(216, 240, 255, 0.62)');
    botEdge.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = botEdge;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    // 3. Soft milky ice clouds (very subtle organic lake surface texture)
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.12 + i * 0.25 + (rand() - 0.5) * 0.1);
      const cy = h * (0.25 + rand() * 0.5);
      const rad = h * (0.65 + rand() * 0.45);
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      cg.addColorStop(0, isDark ? 'rgba(220, 242, 255, 0.08)' : 'rgba(244, 250, 255, 0.24)');
      cg.addColorStop(1, 'rgba(244, 250, 255, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Delicate upper-right fern frost dendrites + tiny left corner frost (clean & restrained)
    const drawDendrite = (x0, y0, angle, len, depth, alpha) => {
      if (depth <= 0 || len < 3.2) return;
      const x1 = x0 + Math.cos(angle) * len;
      const y1 = y0 + Math.sin(angle) * len;

      ctx.strokeStyle = isDark
        ? `rgba(218, 240, 255, ${alpha})`
        : `rgba(136, 184, 228, ${alpha})`;
      ctx.lineWidth = Math.max(0.45, depth * 0.32);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.65})`;
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(x0 + 0.4, y0 + 0.4);
      ctx.lineTo(x1 + 0.4, y1 + 0.4);
      ctx.stroke();

      const steps = depth >= 3 ? 3 : 2;
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 0.45);
        const bx = x0 + (x1 - x0) * t;
        const by = y0 + (y1 - y0) * t;
        const spread = 0.54 + rand() * 0.22;
        const subLen = len * (0.46 - t * 0.14);
        drawDendrite(bx, by, angle + spread, subLen, depth - 1, alpha * 0.78);
        drawDendrite(bx, by, angle - spread, subLen, depth - 1, alpha * 0.78);
      }
    };

    // Upper-right frost crystal cluster (signature look from reference video)
    drawDendrite(w - 2, 10, Math.PI * 0.84, Math.min(44, h * 0.54), 3, 0.34);
    drawDendrite(w - 16, 1, Math.PI * 0.64, Math.min(34, h * 0.42), 3, 0.28);
    drawDendrite(w - 2, h * 0.5, Math.PI * 0.96, Math.min(26, h * 0.34), 2, 0.22);
    // Subtle left edge frost
    drawDendrite(2, 8, Math.PI * 0.2, Math.min(24, h * 0.3), 2, 0.22);

    // 5. Hairline 1px silver-white static ice cracks (clean, restrained placement matching video)
    const drawCrack = (x0, y0, angle, totalLen, segments) => {
      const pts = [{ x: x0, y: y0 }];
      let cx = x0;
      let cy = y0;
      let curAng = angle;
      const stepLen = totalLen / segments;
      for (let i = 0; i < segments; i++) {
        curAng += (rand() - 0.5) * 0.28;
        cx += Math.cos(curAng) * stepLen;
        cy += Math.sin(curAng) * stepLen;
        pts.push({ x: cx, y: cy });

        if (i > 1 && i < segments - 1 && rand() < 0.26) {
          const bAng = curAng + (rand() < 0.5 ? 0.55 : -0.55);
          const bx = cx + Math.cos(bAng) * stepLen * 1.1;
          const by = cy + Math.sin(bAng) * stepLen * 1.1;
          ctx.strokeStyle = isDark ? 'rgba(215, 240, 255, 0.28)' : 'rgba(255, 255, 255, 0.58)';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = isDark ? 'rgba(32, 74, 120, 0.35)' : 'rgba(120, 170, 220, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y + 0.8) : ctx.lineTo(p.x, p.y + 0.8)));
      ctx.stroke();

      ctx.strokeStyle = isDark ? 'rgba(235, 248, 255, 0.65)' : 'rgba(255, 255, 255, 0.84)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    };

    // Left lower hairline diagonal crack
    drawCrack(0, h * 0.64, 0.16, w * 0.22, 8);
    // Mid-right angled hairline crack
    drawCrack(w * 0.58, 0, Math.PI * 0.44, h * 0.64, 6);
    // Right upper hairline crack
    drawCrack(w * 0.87, 0, Math.PI * 0.78, Math.min(96, w * 0.15), 5);

    // 5b. Subtle trapped micro ice bubbles inside thick slab ice
    for (let i = 0; i < 12; i++) {
      const bx = w * (0.06 + rand() * 0.88);
      const by = h * (0.14 + rand() * 0.72);
      const br = 0.65 + rand() * 0.8;
      ctx.fillStyle = isDark ? 'rgba(98, 154, 206, 0.24)' : 'rgba(124, 174, 220, 0.26)';
      ctx.beginPath();
      ctx.arc(bx, by + 0.55, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDark ? 'rgba(232, 246, 255, 0.42)' : 'rgba(255, 255, 255, 0.76)';
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.88, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (!this.fullBleed) {
      // 6. Refined icy blue-white border frame (standalone non-fullBleed fallback)
      ctx.save();
      drawSuperellipseRectPath(ctx, 0.65, 0.65, w - 1.3, h - 1.3, this.radii, this.cornerShapeK);
      ctx.strokeStyle = isDark ? 'rgba(176, 220, 255, 0.52)' : 'rgba(136, 188, 238, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      const innerRadii = this.radii.map((r) => Math.max(0, r - 1.2));
      drawSuperellipseRectPath(ctx, 1.85, 1.85, w - 3.7, h - 3.7, innerRadii, this.cornerShapeK);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.restore();
    }

    this._buildFrostField();
  }

  _buildFrostField() {
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    const gw = 160;
    const gh = Math.max(24, Math.min(48, Math.round(gw * (h / Math.max(1, w)))));
    this._frostGridW = gw;
    this._frostGridH = gh;
    this.frostMaskCanvas.width = gw;
    this.frostMaskCanvas.height = gh;
    this.frostRimCanvas.width = gw;
    this.frostRimCanvas.height = gh;
    this._frostMaskImg = this.frostMaskCtx.createImageData(gw, gh);
    this._frostRimImg = this.frostRimCtx.createImageData(gw, gh);
    this._lastFrostKey = -1;

    const field = new Float32Array(gw * gh);
    const seedA = (this.seed ^ 0x4f1bbcdc) | 0;
    const seedB = (this.seed ^ 0x2c1b3c6d) | 0;
    const rxScale = Math.max(24, h * 0.62);
    const ryScale = Math.max(20, h * 0.5);
    let minVal = Infinity;
    let maxVal = -Infinity;

    for (let gy = 0; gy < gh; gy++) {
      const py = ((gy + 0.5) / gh) * h;
      const ey = Math.min(1, Math.min(py, h - py) / ryScale);
      for (let gx = 0; gx < gw; gx++) {
        const px = ((gx + 0.5) / gw) * w;
        const ex = Math.min(1, Math.min(px, w - px) / rxScale);
        const dist = ex * ey;
        const n = fbm2D(px / 22, py / 22, seedA) * 0.65 + fbm2D(px / 9.5, py / 9.5, seedB) * 0.35 - 0.5;
        const raw = dist + n * (0.26 + 0.54 * dist);
        field[gy * gw + gx] = raw;
        if (raw < minVal) minVal = raw;
        if (raw > maxVal) maxVal = raw;
      }
    }

    const span = Math.max(0.0001, maxVal - minVal);
    for (let i = 0; i < field.length; i++) {
      field[i] = ((field[i] - minVal) / span) * 0.96;
    }
    this._frostField = field;
  }

  /** Render organic edge-to-center frost-creep animation with icy white crystalline rim. */
  drawFreezeIn(ctx, offsetY, progress, opacity = 1) {
    if (!this.width || !this.height || progress <= 0.001 || opacity <= 0.001) return;
    if (progress >= 0.995 || !this._frostField || !this._frostMaskImg || !this._frostRimImg) {
      this.drawBase(ctx, offsetY, opacity);
      return;
    }

    const key = Math.round(progress * 240);
    if (key !== this._lastFrostKey) {
      this._lastFrostKey = key;
      const p = Math.max(0, Math.min(1, progress));
      const t = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const front = t * 1.14;
      const feather = 0.14;
      const rimBand = 0.18;
      const isDark = this.theme === 'dark';
      const rimPeak = isDark ? 115 : 185;
      const field = this._frostField;
      const maskData = this._frostMaskImg.data;
      const rimData = this._frostRimImg.data;

      for (let i = 0; i < field.length; i++) {
        const diff = front - field[i];
        const off = i * 4;
        const a = diff <= 0 ? 0 : diff >= feather ? 1 : diff / feather;
        maskData[off] = 255;
        maskData[off + 1] = 255;
        maskData[off + 2] = 255;
        maskData[off + 3] = Math.round(a * 255);

        if (diff > 0.005 && diff < rimBand) {
          const u = diff / rimBand;
          const bell = Math.sin(u * Math.PI);
          const rimA = Math.round(bell * bell * rimPeak);
          if (u < 0.45) {
            rimData[off] = 174;
            rimData[off + 1] = 218;
            rimData[off + 2] = 250;
          } else {
            rimData[off] = 240;
            rimData[off + 1] = 249;
            rimData[off + 2] = 255;
          }
          rimData[off + 3] = rimA;
        } else {
          rimData[off] = 0;
          rimData[off + 1] = 0;
          rimData[off + 2] = 0;
          rimData[off + 3] = 0;
        }
      }

      this.frostMaskCtx.putImageData(this._frostMaskImg, 0, 0);
      this.frostRimCtx.putImageData(this._frostRimImg, 0, 0);
    }

    ctx.save();
    ctx.translate(0, offsetY);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.frostMaskCanvas, 0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'source-in';
    ctx.globalAlpha = opacity;
    ctx.drawImage(this.staticCanvas, 0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = opacity * 0.88;
    ctx.drawImage(this.frostRimCanvas, 0, 0, this.width, this.height);
    ctx.restore();
  }

  /** Stamp delicate white skate blade / sled runner mark onto persistent trail buffer. */
  addSkateTrail(x1, y1, x2, y2, alpha = 0.5, width = 0.8) {
    if (!this.width || !this.height) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (dx * dx + dy * dy > 1600) return;

    const ctx = this.trailCtx;
    ctx.save();
    if (!this.fullBleed) {
      drawSuperellipseRectPath(ctx, 0, 0, this.width, this.height, this.radii, this.cornerShapeK);
      ctx.clip();
    }

    ctx.strokeStyle = `rgba(118, 166, 214, ${alpha * 0.34})`;
    ctx.lineWidth = width + 0.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 0.55);
    ctx.lineTo(x2, y2 + 0.55);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  /** Subtle localized spray particles ONLY for physical actions (drilling, splash, sharp skate stop). */
  spawnIceSpray(x, y, count = 3, { vx = 0, vy = -10, spread = 18, color = '#ffffff', size = 1.2, life = 0.45 } = {}) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 90) this.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * spread;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 3,
        y: y + (Math.random() - 0.5) * 2,
        vx: vx + Math.cos(ang) * spd,
        vy: vy + Math.sin(ang) * spd * 0.6 - Math.random() * 10,
        gravity: 44,
        size: size * (0.7 + Math.random() * 0.5),
        life,
        maxLife: life,
        color,
      });
    }
  }

  update(dt) {
    // Graceful slow fade of skate trails (~7-9s persistence matching original wide graceful arcs!)
    this._trailFadeAccum += dt;
    if (this._trailFadeAccum >= 0.16) {
      this._trailFadeAccum = 0;
      const ctx = this.trailCtx;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.018)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  drawBase(ctx, offsetY, freezeProgress = 1) {
    if (!this.width || !this.height || freezeProgress <= 0.001) return;
    ctx.save();
    ctx.translate(0, offsetY);
    ctx.globalAlpha *= freezeProgress;
    ctx.drawImage(this.staticCanvas, 0, 0, this.width, this.height);
    ctx.drawImage(this.trailCanvas, 0, 0, this.width, this.height);
    ctx.restore();
  }

  drawForegroundParticles(ctx, offsetY, alpha = 1) {
    if (!this.width || !this.height || alpha <= 0.001 || this.particles.length === 0) return;
    ctx.save();
    ctx.translate(0, offsetY);
    drawSuperellipseRectPath(ctx, 0, 0, this.width, this.height, this.radii, this.cornerShapeK);
    ctx.clip();

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const a = Math.max(0, p.life / p.maxLife) * alpha;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.55, p.size * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
