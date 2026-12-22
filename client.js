window.__ModuleLoader__.load({
  id: 'dsh-frozen-lake',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const SKY_OVERFLOW = 40;
    const MIN_CARD_WIDTH = 220;
    const MIN_CARD_HEIGHT = 48;
    const HOVER_RESUME_DELAY_MS = 500;
    const FULL_FREEZE_DURATION_SEC = 1.35;
    const QUICK_FREEZE_DURATION_SEC = 0.35;
    const MELT_DURATION_SEC = 0.26;
    const STORAGE_KEY = 'dsh-frozen-lake:settings:v1';
    const STYLE_ID = 'dsh-frozen-lake-style';
    let styleRefCount = 0;

    function ensureBlurStyle() {
      styleRefCount += 1;
      if (typeof document === 'undefined' || !document.head) return;
      if (document.getElementById(STYLE_ID)) return;
      const el = document.createElement('style');
      el.id = STYLE_ID;
      el.textContent =
        '[data-composer-card][data-dsh-frozen-active="1"] > :not([data-dsh-plugin="frozen-lake"]):not([data-composer-overlay]) { ' +
        'filter: blur(var(--dsh-frozen-blur, 0px)); ' +
        '}';
      document.head.appendChild(el);
    }

    function releaseBlurStyle() {
      styleRefCount = Math.max(0, styleRefCount - 1);
      if (styleRefCount > 0 || typeof document === 'undefined') return;
      const el = document.getElementById(STYLE_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    function getTargetBlurPx(opacity) {
      return 0.7 + 1.35 * opacity;
    }

    // ---- ice-surface.js ----
    const __IceMod = (function () {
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
function drawSuperellipseRectPath(ctx, x, y, w, h, radii, k = 1) {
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
class IceSurface {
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

      return { drawSuperellipseRectPath, IceSurface };
    })();

    // ---- sprites.js ----
    const __SpritesMod = (function () {
// Frozen Lake Overlay - 50° Top-Down Miniature Ink-and-Wash Renderer
// Strictly matched to Google AI Studio's original `ms-frozen-lake-overlay`:
// - Elevated 45-55° bird's-eye isometric perspective (hat crown, rounded shoulders, coat top, short legs)
// - Restrained miniature scale (~17-21px tall inside an 86px input box = ~20% box height)
// - No cartoonish big anime eyes/chibi faces; subtle warm skin hint tucked beneath hat brim
// - Muted Nordic / Morandi winter palette (mean saturation 0.14-0.24)
// - Crisp ~0.85px soft charcoal-ink contour & compact cool-slate contact shadow
const PALETTES = {
  // 6 distinct muted winter outfits (mean sat ~0.16-0.24) for 5-person skating & 6-person snowball fight
  skaters: [
    // 0: 暖赭驼帽 + 燕麦米白厚棉衣 + 暗砖红长围巾
    { hat: '#9f6e4b', hatHi: '#ba8965', coat: '#ded6c7', coatShade: '#bfb5a4', scarf: '#9e534d', pants: '#464f59', trim: '#8c7e6c' },
    // 1: 深石板蓝帽 + 暖灰褐棉服 + 淡赭黄长围巾
    { hat: '#506170', hatHi: '#6b7e8f', coat: '#8a7e72', coatShade: '#695f55', scarf: '#c4a058', pants: '#3b424a', trim: '#b8ae9e' },
    // 2: 暗铁锈红帽 + 深炭蓝棉服 + 羊皮纸白长围巾
    { hat: '#8f504a', hatHi: '#ab6a63', coat: '#495866', coatShade: '#35414d', scarf: '#e6dfd3', pants: '#2f363e', trim: '#6e7e8c' },
    // 3: 羊皮纸浅帽 + 复古松灰绿棉衣 + 淡驼色长围巾
    { hat: '#c2b9aa', hatHi: '#d9d1c3', coat: '#596b60', coatShade: '#425248', scarf: '#b8925e', pants: '#3c434a', trim: '#998f7f' },
    // 4: 暖灰褐帽 + 雾霾浅蓝灰棉衣 + 暗杏橘长围巾
    { hat: '#786b60', hatHi: '#948679', coat: '#8d9eab', coatShade: '#6d7d8a', scarf: '#b87654', pants: '#3d454f', trim: '#cfd8df' },
    // 5: 暗梅紫灰帽 + 暖燕麦浅褐棉衣 + 灰蓝长围巾
    { hat: '#6d5762', hatHi: '#8a707d', coat: '#c4b8a6', coatShade: '#9e917e', scarf: '#5d7485', pants: '#3a404a', trim: '#7a6c5e' },
  ],

  // Ice fisher (exact match to 7s-37s & 99s-132s video frames)
  fisher: {
    hat: '#a16b44', hatHi: '#bd875e', coat: '#ddd5c5', coatShade: '#bab09e', scarf: '#7c6b58', pants: '#444d57', trim: '#8a7b67',
  },

  // Ice hockey teams (exact match to 71s-96s: oat-cream/muted-brick vs deep charcoal-teal)
  hockeyCream: {
    helmet: '#9e534d', helmetHi: '#ba706a', jersey: '#e3dcd0', jerseyShade: '#c4baa8',
    stripe: '#9e534d', pants: '#474347', stick: '#5e544a',
  },
  hockeyTeal: {
    helmet: '#3f535c', helmetHi: '#59707a', jersey: '#4c626b', jerseyShade: '#36484f',
    stripe: '#d4dce0', pants: '#323b42', stick: '#4d4843',
  },
  goalieCream: {
    helmet: '#dfd7ca', helmetHi: '#f0eae0', jersey: '#dfd7ca', jerseyShade: '#bfb5a4',
    stripe: '#9c524c', pads: '#e4ddd1', stick: '#66584b',
  },
  goalieTeal: {
    helmet: '#cfd8de', helmetHi: '#e6edf2', jersey: '#485e66', jerseyShade: '#33454c',
    stripe: '#d4dce0', pads: '#cdd7dc', stick: '#574e46',
  },
};

const INK = 'rgba(42, 50, 60, 0.82)';
const SKIN_HINT = '#e5c6a8';

function drawGroundShadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  // Compact top-left sunlit shadow cast slightly down-right (just like original!)
  const g = ctx.createRadialGradient(x + rx * 0.45, y + 0.9, 0.5, x + rx * 0.55, y + 1.0, rx * 1.45);
  g.addColorStop(0, `rgba(68, 96, 126, ${alpha})`);
  g.addColorStop(0.65, `rgba(74, 104, 134, ${alpha * 0.45})`);
  g.addColorStop(1, 'rgba(74, 104, 134, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.52, y + 1.1, rx * 1.32, ry * 0.8, 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawInkStroke(ctx, x1, y1, x2, y2, width, color) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 1.1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * Draw 50° bird's-eye winter hat & minimal face-brim hint (NO cartoon eyes!).
 */
function drawTopDownHatHead(ctx, hx, hy, pal, { lookX = 1, tilt = 0, lookUp = false } = {}) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);

  // Subtle warm skin sliver tucked under the hat brim (visible only at lower front edge)
  ctx.fillStyle = SKIN_HINT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(lookX * 0.8, lookUp ? 0.5 : 1.35, 2.35, 1.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Elevated 50° view knit beanie crown (covers most of head from above)
  const hg = ctx.createRadialGradient(-0.9, -1.6, 0.3, 0, -0.4, 3.8);
  hg.addColorStop(0, pal.hatHi);
  hg.addColorStop(0.65, pal.hat);
  hg.addColorStop(1, '#3b3c42');
  ctx.fillStyle = hg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.ellipse(0, -0.55, 3.05, 2.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft crown highlight (matches original miniature knit cap top dot)
  ctx.fillStyle = 'rgba(255, 250, 242, 0.45)';
  ctx.beginPath();
  ctx.arc(-0.5, -1.5, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw dynamic trailing wool scarf streaming opposite to velocity (real secondary motion!).
 */
function drawStreamingScarf(ctx, sx, sy, color, trailVecX, trailVecY, wavePhase) {
  const len = Math.hypot(trailVecX, trailVecY);
  if (len < 1.5) return;
  const nx = trailVecX / len;
  const ny = trailVecY / len;
  const px = -ny;
  const py = nx;
  const w1 = Math.sin(wavePhase) * 1.4;
  const w2 = Math.sin(wavePhase - 1.3) * 1.8;

  const mx = sx + nx * (len * 0.52) + px * w1;
  const my = sy + ny * (len * 0.52) + py * w1;
  const ex = sx + nx * len + px * w2;
  const ey = sy + ny * len + py * w2;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx, my, ex, ey);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx, my, ex, ey);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 1. 50° TOP-DOWN MINIATURE PERSON (Skater / Walker / Fisher / Kite Flyer)
// Target height on ice: ~18–21px (matching 18%-22% of 86px input box!)
// ============================================================================
function drawMiniaturePerson(
  ctx,
  x,
  y,
  {
    pal = PALETTES.skaters[0],
    dirX = 1,
    alpha = 1,
    scale = 1,
    pose = 'skate', // skate | trainHold | walk | dragSled | carryTent | carryChair | pitchWork | drill | sitFish | pullFish | fall | gettingUp | helpUp | wave | scoopSnow | buildFort | carrySnowball | throwWindup | throwRelease | duck | brushSnow
    stride = 0,
    speedNorm = 0.5,
    lean = 0.08,
    fallAmount = 1, // 0..1 smooth tumble/stand-up interpolation
    handsBehind = false,
    ballRadius = 0, // held snowball radius (>0 shows snowball in hands)
    scarfTrailX = 0,
    scarfTrailY = 0,
    scarfWave = 0,
    extraTime = 0,
    hasSkates = true,
  } = {}
) {
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha *= alpha;

  const isDownOrRising = pose === 'fall' || pose === 'gettingUp';
  const downFactor = isDownOrRising ? clampVal(fallAmount, 0, 1) : 0;

  // Compact grounded shadow
  drawGroundShadow(ctx, x, y, (4.8 + downFactor * 2.8) * scale, (2.6 + downFactor * 0.4) * scale, 0.24);

  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Smooth continuous tumble & step-by-step standing-up pose!
  // downFactor = 1 -> sitting/sprawled clearly sideways on ice; 0.5 -> half-kneeling pushing off ice; 0 -> upright!
  if (isDownOrRising) {
    const bodyRot = dirX * (downFactor * 1.18);
    const hipY = -8.4 + downFactor * 4.5;
    const legTuck = 1 - Math.abs(downFactor - 0.5) * 1.4; // knees bend inward at half-crouch (~0.5)

    // Legs smoothly fold from splayed -> tucked crouch -> standing skates!
    const lFootX = -dirX * (1.2 + downFactor * 4.2 - legTuck * 1.6);
    const lFootY = -0.6 - downFactor * 0.4;
    const rFootX = dirX * (1.2 - downFactor * 3.8 + legTuck * 1.2);
    const rFootY = -0.4;
    const kneeShift = legTuck * dirX * 2.2;
    drawInkStroke(ctx, -1.0, hipY + 3.0, -0.5 + kneeShift, (hipY + 3.0 + lFootY) * 0.5, 1.85, pal.pants);
    drawInkStroke(ctx, -0.5 + kneeShift, (hipY + 3.0 + lFootY) * 0.5, lFootX, lFootY, 1.8, pal.pants);
    drawInkStroke(ctx, 1.0, hipY + 3.0, 0.8 + kneeShift, (hipY + 3.0 + rFootY) * 0.5, 1.85, pal.pants);
    drawInkStroke(ctx, 0.8 + kneeShift, (hipY + 3.0 + rFootY) * 0.5, rFootX, rFootY, 1.8, pal.pants);

    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(bodyRot);

    const cg = ctx.createLinearGradient(-3.6, -4.4, 3.6, 4.2);
    cg.addColorStop(0, pal.coat);
    cg.addColorStop(1, pal.coatShade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.ellipse(0, 0.2, 3.6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scarf wrap
    ctx.fillStyle = pal.scarf;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.ellipse(0, -3.4, 2.5, 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (pose === 'gettingUp') {
      // One hand braces on ice while the other reaches UP toward the helper's hand!
      const reachUp = Math.sin(downFactor * Math.PI);
      drawInkStroke(ctx, -dirX * 2.0, -0.8, -dirX * (3.2 + downFactor * 2.2), 2.8 + downFactor * 1.5, 1.4, pal.coatShade);
      drawInkStroke(ctx, dirX * 1.8, -1.4, dirX * (4.2 + reachUp * 2.0), -2.4 - reachUp * 3.0, 1.45, pal.coat);
    } else {
      // Sitting on ice bracing hands & gently rubbing/wiggling
      const wiggle = Math.sin(extraTime * 7) * 0.4;
      drawInkStroke(ctx, -dirX * 1.8, -1.0, -dirX * 4.4, 2.4 + wiggle, 1.4, pal.coatShade);
      drawInkStroke(ctx, dirX * 1.8, -1.0, dirX * 4.6, 1.6 - wiggle, 1.45, pal.coat);
    }

    drawTopDownHatHead(ctx, dirX * 0.4, -6.0, pal, { lookX: dirX });
    ctx.restore();
    ctx.restore();
    return;
  }

  // Special pose: Seated on folding stool fishing (matches 27s & 115s frames!)
  if (pose === 'sitFish' || pose === 'pullFish') {
    const pullBack = pose === 'pullFish' ? -0.18 * dirX : 0.08 * dirX;
    // Tiny dark-slate folding stool tucked beneath fisher
    ctx.fillStyle = '#4f5863';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.roundRect(-3.6, -4.5, 7.2, 2.4, 0.9);
    ctx.fill();
    ctx.stroke();
    drawInkStroke(ctx, -2.2, -2.2, -2.8, 0, 0.9, '#394048');
    drawInkStroke(ctx, 2.2, -2.2, 2.8, 0, 0.9, '#394048');

    // Compact planted boots
    drawInkStroke(ctx, dirX * 1.4, -3.5, dirX * 3.4, -0.6, 1.9, pal.pants);
    drawInkStroke(ctx, dirX * 0.2, -3.2, dirX * 2.1, -0.3, 1.8, pal.pants);

    ctx.save();
    ctx.translate(0, -7.8);
    ctx.rotate(pullBack);

    const cg = ctx.createLinearGradient(-3.5, -4, 3.5, 4);
    cg.addColorStop(0, pal.coat);
    cg.addColorStop(1, pal.coatShade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.ellipse(0, 0.2, 3.6, 4.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Arms forward gripping rod
    const hx = dirX * 4.8;
    const hy = pose === 'pullFish' ? -2.8 : 0.4;
    drawInkStroke(ctx, dirX * 1.2, -1.2, hx, hy, 1.5, pal.coat);
    drawTopDownHatHead(ctx, dirX * 0.3, -4.9, pal, { lookX: dirX });
    ctx.restore();
    ctx.restore();
    return;
  }

    // Dedicated crouching poses for snowball fight (scooping snow, building snow fort, ducking behind cover!)
  if (pose === 'scoopSnow' || pose === 'buildFort' || pose === 'duck') {
    const crouchY = pose === 'duck' ? -4.2 : -5.4;
    const workBob = pose === 'duck' ? 0 : Math.sin(extraTime * 11) * 0.65;
    // Planted crouched boots
    drawInkStroke(ctx, -1.8, crouchY + 2.0, -2.8, -0.4, 1.8, pal.pants);
    drawInkStroke(ctx, 1.8, crouchY + 2.0, 2.8, -0.4, 1.8, pal.pants);

    ctx.save();
    ctx.translate(0, crouchY + workBob);
    ctx.rotate(pose === 'duck' ? dirX * 0.24 : dirX * 0.42);

    const cg = ctx.createLinearGradient(-3.6, -3.5, 3.6, 3.2);
    cg.addColorStop(0, pal.coat);
    cg.addColorStop(1, pal.coatShade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.ellipse(0, 0.2, 3.85, pose === 'duck' ? 3.1 : 3.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (pose === 'duck') {
      // Arms tucked tightly guarding head while ducking LOW behind snow fort!
      drawInkStroke(ctx, -2.3, -0.8, -2.2, -3.6, 1.4, pal.coatShade);
      drawInkStroke(ctx, 2.3, -0.8, 2.2, -3.6, 1.45, pal.coat);
      drawTopDownHatHead(ctx, dirX * 0.3, -3.4, pal, { lookX: dirX });
    } else {
      // Hands down shaping a snowball or packing snow onto the fort
      const pat = Math.sin(extraTime * 13) * 1.1;
      drawInkStroke(ctx, -dirX * 1.4, -0.4, dirX * 4.4, 2.8 + pat * 0.5, 1.4, pal.coatShade);
      drawInkStroke(ctx, dirX * 1.8, -0.4, dirX * 5.0, 2.3 - pat * 0.5, 1.45, pal.coat);
      if (ballRadius > 0.4) {
        ctx.fillStyle = '#f6faff';
        ctx.strokeStyle = 'rgba(104, 138, 174, 0.85)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.arc(dirX * 4.8, 2.6, ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawTopDownHatHead(ctx, dirX * 0.8, -4.1, pal, { lookX: dirX });
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Dedicated REAL ICE-SKATING biomechanics (push -> long smooth single-blade glide -> switch!)
  // Completely separate from walking: ZERO bouncy up-down steps; smooth edge glide + extended trailing push leg!
  const isSkating = pose === 'skate' || pose === 'trainHold';
  if (isSkating) {
    const cyc = ((stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const leftSupports = cyc < Math.PI;
    const u = leftSupports ? cyc / Math.PI : (cyc - Math.PI) / Math.PI; // 0..1 within one glide stroke

    // Asymmetric push -> long glide -> recovery curve (looks genuinely like skating, NOT walking!)
    let pushExt = 0;
    let crouchDip = 0;
    if (u < 0.24) {
      // Crisp outward-back push off the ice
      const p = u / 0.24;
      pushExt = smoothstepVal(p);
      crouchDip = Math.sin(p * Math.PI) * 0.75; // slight knee bend on push only
    } else if (u < 0.74) {
      // Long graceful one-foot glide with trailing free leg extended cleanly behind!
      pushExt = 1.0 - ((u - 0.24) / 0.5) * 0.12;
      crouchDip = 0;
    } else {
      // Smooth leg recovery back under hip before switching edges
      const r = (u - 0.74) / 0.26;
      pushExt = 0.88 * (1 - smoothstepVal(r));
      crouchDip = 0;
    }

    const glideAmt = clampVal(speedNorm, 0.15, 1.25);
    // Boosted trailing free-leg extension (~20% longer) & crisp lift for unmistakable skating silhouette!
    const extLen = (3.1 + 3.4 * glideAmt) * pushExt;
    const freeLift = 2.0 * pushExt * Math.min(1, glideAmt + 0.2);
    const edgeSway = (leftSupports ? -1 : 1) * (0.085 + 0.055 * pushExt) * Math.min(1, glideAmt);

    // Support skate planted steadily under body; free skate glides trailing out behind!
    const supFootX = dirX * 1.1;
    const supFootY = -0.5;
    const freeFootX = -dirX * extLen;
    const freeFootY = -0.6 - freeLift + (leftSupports ? 0.5 : -0.5);

    const lFootX = leftSupports ? supFootX : freeFootX;
    const lFootY = leftSupports ? supFootY : freeFootY;
    const rFootX = leftSupports ? freeFootX : supFootX;
    const rFootY = leftSupports ? freeFootY : supFootY;

    const hipY = -5.4 + crouchDip;
    // Draw free/rear leg first, then bent support leg
    if (leftSupports) {
      drawInkStroke(ctx, 0.6, hipY, (0.6 + rFootX) * 0.5, (hipY + rFootY) * 0.52, 1.75, pal.pants);
      drawInkStroke(ctx, (0.6 + rFootX) * 0.5, (hipY + rFootY) * 0.52, rFootX, rFootY, 1.65, pal.pants);
      drawSkateBlade(ctx, rFootX, rFootY, dirX, -dirX * 0.22 * pushExt);

      drawInkStroke(ctx, -0.6, hipY, dirX * 1.6, -2.9 + crouchDip * 0.5, 1.85, pal.pants);
      drawInkStroke(ctx, dirX * 1.6, -2.9 + crouchDip * 0.5, lFootX, lFootY, 1.8, pal.pants);
      drawSkateBlade(ctx, lFootX, lFootY, dirX, 0);
    } else {
      drawInkStroke(ctx, -0.6, hipY, (-0.6 + lFootX) * 0.5, (hipY + lFootY) * 0.52, 1.75, pal.pants);
      drawInkStroke(ctx, (-0.6 + lFootX) * 0.5, (hipY + lFootY) * 0.52, lFootX, lFootY, 1.65, pal.pants);
      drawSkateBlade(ctx, lFootX, lFootY, dirX, -dirX * 0.22 * pushExt);

      drawInkStroke(ctx, 0.6, hipY, dirX * 1.6, -2.9 + crouchDip * 0.5, 1.85, pal.pants);
      drawInkStroke(ctx, dirX * 1.6, -2.9 + crouchDip * 0.5, rFootX, rFootY, 1.8, pal.pants);
      drawSkateBlade(ctx, rFootX, rFootY, dirX, 0);
    }

    // Streaming scarf trailing smoothly in glide direction
    if (Math.hypot(scarfTrailX, scarfTrailY) > 2) {
      drawStreamingScarf(ctx, 0, -11.3 + crouchDip, pal.scarf, scarfTrailX, scarfTrailY, scarfWave);
    }

    // Upper body leans smoothly forward into the glide + banks into edges/curves!
    ctx.save();
    ctx.translate(0, -8.8 + crouchDip);
    const forwardLean = dirX * (0.1 + 0.08 * Math.min(1, glideAmt));
    ctx.rotate(clampVal(lean + forwardLean + edgeSway, -0.32, 0.32));

    const cg = ctx.createLinearGradient(-3.6, -4.4, 3.6, 4.2);
    cg.addColorStop(0, pal.coat);
    cg.addColorStop(0.65, pal.coat);
    cg.addColorStop(1, pal.coatShade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-3.1, -3.2);
    ctx.quadraticCurveTo(0, -4.4, 3.1, -3.2);
    ctx.quadraticCurveTo(3.9, 0.8, 3.2, 4.0);
    ctx.quadraticCurveTo(0, 4.8, -3.2, 4.0);
    ctx.quadraticCurveTo(-3.9, 0.8, -3.1, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2.7, 3.6);
    ctx.quadraticCurveTo(0, 4.2, 2.7, 3.6);
    ctx.stroke();

    ctx.fillStyle = pal.scarf;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.ellipse(0, -3.4, 2.6, 1.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (pose === 'trainHold') {
      // Clearly visible outstretched arms + mittens reaching forward onto the shoulder/back ahead!
      drawInkStroke(ctx, -dirX * 0.8, -1.5, dirX * 7.4, -1.6, 1.5, pal.coatShade);
      drawInkStroke(ctx, dirX * 1.4, -1.0, dirX * 7.8, 0.2, 1.55, pal.coat);
      ctx.fillStyle = pal.hat;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(dirX * 7.5, -1.6, 1.05, 0, Math.PI * 2);
      ctx.arc(dirX * 7.9, 0.2, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (handsBehind) {
      // Casual relaxed skater gliding smoothly with elbows angled out & hands clasped clearly behind back!
      drawInkStroke(ctx, -dirX * 2.1, -1.4, -dirX * 4.4, 0.4, 1.45, pal.coatShade);
      drawInkStroke(ctx, -dirX * 4.4, 0.4, -dirX * 2.6, 2.3, 1.4, pal.coatShade);
      drawInkStroke(ctx, dirX * 1.8, -1.2, -dirX * 1.8, 2.2, 1.45, pal.coat);
    } else {
      // Graceful gliding balance arms: leading arm poised slightly forward, trailing arm swept smoothly out-back!
      const sway = (leftSupports ? 1 : -1) * pushExt;
      drawInkStroke(ctx, -dirX * 2.2, -1.3, -dirX * (4.6 + pushExt * 1.2), 0.6 - sway * 0.7, 1.4, pal.coatShade);
      drawInkStroke(ctx, dirX * 2.1, -1.3, dirX * (3.6 + pushExt * 0.9), 0.9 + sway * 0.6, 1.45, pal.coat);
    }

    drawTopDownHatHead(ctx, dirX * 0.5, -6.1, pal, { lookX: dirX });
    ctx.restore();
    ctx.restore();
    return;
  }

  // Standard 50° elevated bird's-eye walking/running/drilling/carrying/throwing figure (~19px tall)
  const isMoving =
    pose === 'walk' ||
    pose === 'dragSled' ||
    pose === 'carryTent' ||
    pose === 'carryChair' ||
    pose === 'carrySnowball';
  const swing = isMoving ? Math.sin(stride) * Math.min(1.0, 0.38 + speedNorm * 0.62) : 0;
  const bob =
    pose === 'drill'
      ? Math.sin(extraTime * 15) * 0.55
      : pose === 'pitchWork'
      ? Math.sin(extraTime * 9) * 0.5
      : isMoving
      ? Math.abs(Math.sin(stride)) * -0.95 * Math.min(1, speedNorm + 0.25)
      : 0;

  // Compact top-down legs emerging from under coat hem
  const legSpread = 2.4;
  const lFootX = -swing * legSpread - 0.8;
  const lFootY = -0.6 - Math.max(0, -Math.cos(stride)) * 1.0 * (isMoving ? 1 : 0);
  const rFootX = swing * legSpread + 0.8;
  const rFootY = -0.5 - Math.max(0, Math.cos(stride)) * 1.0 * (isMoving ? 1 : 0);

  drawInkStroke(ctx, -1.0, -5.2 + bob, lFootX, lFootY, 1.85, pal.pants);
  drawInkStroke(ctx, 1.0, -5.2 + bob, rFootX, rFootY, 1.85, pal.pants);

  if (hasSkates) {
    drawSkateBlade(ctx, lFootX, lFootY, dirX, 0);
    drawSkateBlade(ctx, rFootX, rFootY, dirX, 0);
  }

  // Draw dynamic trailing scarf behind shoulders BEFORE torso if moving away/sideways
  if (Math.hypot(scarfTrailX, scarfTrailY) > 2) {
    drawStreamingScarf(ctx, 0, -11.5 + bob, pal.scarf, scarfTrailX, scarfTrailY, scarfWave);
  }

  // Upper body tilted by speed & cornering lean
  ctx.save();
  ctx.translate(0, -8.8 + bob);
  ctx.rotate(clampVal(lean, -0.26, 0.26));

  // Coat torso (elevated 50° view: rounded broad winter shoulders tapering slightly at hem)
  const cg = ctx.createLinearGradient(-3.6, -4.4, 3.6, 4.2);
  cg.addColorStop(0, pal.coat);
  cg.addColorStop(0.65, pal.coat);
  cg.addColorStop(1, pal.coatShade);
  ctx.fillStyle = cg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-3.1, -3.2);
  ctx.quadraticCurveTo(0, -4.4, 3.1, -3.2);
  ctx.quadraticCurveTo(3.9, 0.8, 3.2, 4.0);
  ctx.quadraticCurveTo(0, 4.8, -3.2, 4.0);
  ctx.quadraticCurveTo(-3.9, 0.8, -3.1, -3.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle hem trim & shoulder shading crease
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-2.7, 3.6);
  ctx.quadraticCurveTo(0, 4.2, 2.7, 3.6);
  ctx.stroke();

  // Cozy neck scarf wrap
  ctx.fillStyle = pal.scarf;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.ellipse(0, -3.4, 2.6, 1.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pose-specific expressive arms!
  if (pose === 'dragSled') {
    // Reaching back holding the sled tow rope!
    drawInkStroke(ctx, -dirX * 2.2, -1.0, -dirX * 5.0, 1.4, 1.45, pal.coatShade);
    drawInkStroke(ctx, dirX * 2.2, -1.2, dirX * 3.4, 1.6, 1.45, pal.coat);
  } else if (pose === 'carryTent') {
    // Carrying folded cream tent roll in front with both hands!
    drawInkStroke(ctx, -2.0, -1.0, dirX * 3.6, 0.6, 1.4, pal.coatShade);
    drawInkStroke(ctx, 2.0, -1.0, dirX * 4.4, 1.0, 1.4, pal.coat);
    ctx.fillStyle = '#dfd7c8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.roundRect(dirX * 4.0 - 4.8, -1.6, 9.6, 4.4, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#6b5e50';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(dirX * 4.0 - 1.2, -1.5);
    ctx.lineTo(dirX * 4.0 - 1.2, 2.7);
    ctx.moveTo(dirX * 4.0 + 1.4, -1.5);
    ctx.lineTo(dirX * 4.0 + 1.4, 2.7);
    ctx.stroke();
  } else if (pose === 'carryChair') {
    // Carrying folded charcoal camp stool/gear bag in hands!
    drawInkStroke(ctx, -2.0, -1.0, dirX * 3.2, 0.8, 1.4, pal.coatShade);
    drawInkStroke(ctx, 2.0, -1.0, dirX * 4.2, 1.1, 1.4, pal.coat);
    ctx.fillStyle = '#5a636e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.roundRect(dirX * 4.0 - 3.6, -1.0, 7.2, 4.4, 1.4);
    ctx.fill();
    ctx.stroke();
  } else if (pose === 'pitchWork') {
    // Hands actively pitching / folding the tent!
    const wk = Math.sin(extraTime * 11) * 1.4;
    drawInkStroke(ctx, -2.0, -1.2, dirX * 4.2, -1.6 + wk, 1.4, pal.coatShade);
    drawInkStroke(ctx, 2.0, -1.2, dirX * 4.8, 0.4 - wk, 1.4, pal.coat);
  } else if (pose === 'drill') {
    // Both hands gripping vertical T-handle auger right in front
    const tw = Math.sin(extraTime * 16) * 0.9;
    drawInkStroke(ctx, -2.2, -1.2, dirX * 3.2 - tw, 0.8, 1.4, pal.coatShade);
    drawInkStroke(ctx, 2.2, -1.2, dirX * 3.2 + tw, 0.8, 1.4, pal.coat);
  } else if (pose === 'carrySnowball') {
    // Jogging while cradling a freshly packed snowball in hands!
    drawInkStroke(ctx, -dirX * 1.4, -1.0, dirX * 3.2, 0.2, 1.35, pal.coatShade);
    drawInkStroke(ctx, dirX * 1.8, -1.0, dirX * 4.0, 0.4, 1.45, pal.coat);
    if (ballRadius > 0.4) {
      ctx.fillStyle = '#f6faff';
      ctx.strokeStyle = 'rgba(116, 150, 186, 0.78)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(dirX * 4.0, 0.2, ballRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (pose === 'throwWindup') {
    // Realistic throwing wind-up: throwing arm cocked back holding snowball, front arm aiming!
    drawInkStroke(ctx, dirX * 2.0, -1.2, dirX * 4.5, -1.8, 1.35, pal.coatShade);
    drawInkStroke(ctx, -dirX * 1.8, -1.4, -dirX * 5.0, -3.6, 1.45, pal.coat);
    if (ballRadius > 0.4) {
      ctx.fillStyle = '#f6faff';
      ctx.strokeStyle = 'rgba(116, 150, 186, 0.78)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(-dirX * 5.2, -3.9, ballRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (pose === 'throwRelease') {
    // Follow-through after whipping the snowball forward!
    drawInkStroke(ctx, -dirX * 2.0, -1.0, -dirX * 4.0, 1.2, 1.35, pal.coatShade);
    drawInkStroke(ctx, dirX * 1.8, -1.4, dirX * 5.8, -2.6, 1.45, pal.coat);
  } else if (pose === 'brushSnow') {
    // Hit by a snowball: patting snow off hat and coat!
    const br = Math.sin(extraTime * 15) * 1.6;
    drawInkStroke(ctx, -dirX * 2.0, -1.0, -dirX * 3.2, 1.4, 1.35, pal.coatShade);
    drawInkStroke(ctx, dirX * 1.8, -1.4, dirX * 2.4 + br * 0.5, -4.6 + Math.abs(br) * 0.5, 1.45, pal.coat);
  } else if (pose === 'helpUp') {
    // Bending forward slightly & extending both hands down-forward to pull fallen friend up!
    const pull = Math.sin(extraTime * 5) * 0.5;
    drawInkStroke(ctx, -dirX * 1.4, -1.2, dirX * 5.6, 1.6 - pull, 1.4, pal.coatShade);
    drawInkStroke(ctx, dirX * 1.8, -1.2, dirX * 6.2, 2.2 - pull, 1.45, pal.coat);
  } else if (pose === 'wave') {
    const wv = Math.sin(extraTime * 12) * 1.4;
    drawInkStroke(ctx, -dirX * 2.3, -1.0, -dirX * 3.5, 1.8, 1.4, pal.coatShade);
    drawInkStroke(ctx, dirX * 2.0, -1.4, dirX * 4.4 + wv * 0.3, -4.6 + wv * 0.3, 1.45, pal.coat);
  } else {
    // Natural walking arms
    const armSw = swing * 2.5;
    drawInkStroke(ctx, -2.5, -1.4, -3.5 + armSw * 0.6, 1.5 - armSw * 0.3, 1.4, pal.coatShade);
    drawInkStroke(ctx, 2.5, -1.4, 3.5 - armSw * 0.6, 1.5 + armSw * 0.3, 1.4, pal.coat);
  }

  // Head viewed from 50° above (dominant knit cap crown, minimal face)
  drawTopDownHatHead(ctx, dirX * 0.3, -6.1, pal, { lookX: dirX });

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// 2. 50° TOP-DOWN HOCKEY PLAYER & GOALIE (Matches 71s-96s video frames!)
// ============================================================================
function drawHockeySkater(
  ctx,
  x,
  y,
  {
    pal = PALETTES.hockeyCream,
    dirX = 1,
    alpha = 1,
    stride = 0,
    speedNorm = 0.7,
    lean = 0.12,
    shooting = 0,
    cheering = false,
    dribbling = false,
    dribblePhase = 0,
    extraTime = 0,
  } = {}
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  drawGroundShadow(ctx, x, y, 5.2, 2.6, 0.24);

  ctx.translate(x, y);
  const activeNorm = Math.min(1.15, Math.max(0, speedNorm));
  const swing = cheering ? 0 : Math.sin(stride) * Math.min(1.05, 0.22 + activeNorm * 0.82);
  const bob = cheering ? Math.abs(Math.sin(extraTime * 11)) * -2.2 : Math.abs(Math.sin(stride)) * -(0.35 + activeNorm * 0.65);
  const carveSway = cheering ? 0 : Math.sin(stride) * 0.09 * Math.min(1, activeNorm);

  // Compact skating legs with alternating push-glide kick & skate blades
  const legLx = -swing * 3.5 - 0.9;
  const legRx = swing * 3.5 + 0.9;
  drawInkStroke(ctx, -1.1, -5.0 + bob, legLx, -0.5, 1.9, pal.pants);
  drawInkStroke(ctx, 1.1, -5.0 + bob, legRx, -0.4, 1.9, pal.pants);
  drawInkStroke(ctx, legLx - 0.8, 0.0, legLx + 1.0, 0.0, 0.85, '#2b323b');
  drawInkStroke(ctx, legRx - 0.8, 0.1, legRx + 1.0, 0.1, 0.85, '#2b323b');

  ctx.save();
  ctx.translate(0, -8.8 + bob);
  ctx.rotate(cheering ? 0 : clampVal(lean * dirX + carveSway, -0.28, 0.28));

  // Vintage striped hockey jersey torso
  const jg = ctx.createLinearGradient(-3.8, -4.2, 3.8, 4.0);
  jg.addColorStop(0, pal.jersey);
  jg.addColorStop(1, pal.jerseyShade);
  ctx.fillStyle = jg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.ellipse(0, 0.4, 3.6, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Horizontal team jersey stripe
  ctx.fillStyle = pal.stripe;
  ctx.fillRect(-3.2, 1.4, 6.4, 1.3);

  // Hockey stick held diagonally downward to ice (or raised on goal!)
  if (cheering) {
    drawInkStroke(ctx, -2.4, -1.4, -4.0, -5.2, 1.35, pal.jerseyShade);
    drawInkStroke(ctx, 2.4, -1.4, 4.2, -5.5, 1.35, pal.jersey);
    drawInkStroke(ctx, 4.2, -5.5, 9.2 * dirX, -9.2, 1.0, pal.stick);
  } else {
    const sw = Math.sin(stride * 1.4) * 1.0;
    const dribbleX = dribbling && shooting <= 0 ? Math.sin(dribblePhase) * 2.4 : 0;
    const dribbleY = dribbling && shooting <= 0 ? Math.cos(dribblePhase) * 1.1 : 0;
    const shLift = shooting > 0 ? Math.sin(shooting * Math.PI) * 5.2 : 0;
    const hX = dirX * 3.0 + dribbleX * 0.35;
    const hY = 1.4 - shLift * 0.35 + dribbleY * 0.25;
    const bladeX = dirX * (8.4 + sw + shLift * 0.45) + dribbleX;
    const bladeY = 8.2 - shLift * 0.8 + dribbleY;

    drawInkStroke(ctx, -dirX * 1.4, -1.0, hX * 0.4, 0.6, 1.35, pal.jerseyShade);
    drawInkStroke(ctx, dirX * 2.0, -1.0, hX, hY, 1.4, pal.jersey);
    drawInkStroke(ctx, hX * 0.2, -0.4, bladeX, bladeY, 0.95, pal.stick);
    drawInkStroke(ctx, bladeX, bladeY, bladeX + dirX * 2.6, bladeY - 0.3, 1.4, '#2a313a');
  }

  // Helmeted head (50° top-down view)
  ctx.fillStyle = SKIN_HINT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.ellipse(dirX * 0.8, -4.6, 2.2, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const hg = ctx.createRadialGradient(-0.8, -7.2, 0.3, 0, -6.1, 3.6);
  hg.addColorStop(0, pal.helmetHi);
  hg.addColorStop(0.75, pal.helmet);
  hg.addColorStop(1, '#2b323b');
  ctx.fillStyle = hg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.ellipse(0, -6.1, 3.0, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(0, -6.5, 1.9, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
function drawHockeyGoalie(
  ctx,
  x,
  y,
  {
    pal = PALETTES.goalieCream,
    dirX = 1,
    alpha = 1,
    saving = false,
    carryingNet = false,
    pushingNet = false,
    stride = 0,
    speedNorm = 0,
    extraTime = 0,
  } = {}
) {
  if (alpha <= 0.01) return;
  const pushing = Boolean(pushingNet || carryingNet);
  const skatingAround = !pushing && speedNorm > 0.15;
  ctx.save();
  ctx.globalAlpha *= alpha;
  drawGroundShadow(ctx, x, y, 5.8, 2.8, 0.24);
  ctx.translate(x, y);

  const crouch = saving ? 1.5 : pushing ? Math.abs(Math.sin(stride)) * -0.9 : Math.sin(extraTime * 3.5) * 0.35;
  const spread = saving ? 3.0 : 1.7;
  const padSwing = pushing
    ? Math.sin(stride) * Math.min(1, 0.35 + speedNorm * 0.65) * 2.8
    : skatingAround
      ? Math.sin(stride) * Math.min(0.85, speedNorm * 0.7) * 2.2
      : 0;

  // Compact bulky goalie pads (alternating stride when pushing net or skating around post)
  ctx.fillStyle = pal.pads;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.roundRect(-spread - 1.5 + padSwing, -5.6 + crouch * 0.4, 3.0, 5.2, 1.1);
  ctx.roundRect(spread - 1.5 - padSwing, -5.6 + crouch * 0.4, 3.0, 5.2, 1.1);
  ctx.fill();
  ctx.stroke();

  // Padded torso
  ctx.save();
  ctx.translate(0, -9.2 + crouch);
  if (pushing) {
    ctx.rotate(dirX * 0.22);
  } else if (skatingAround) {
    ctx.rotate(dirX * 0.1);
  }
  ctx.fillStyle = pal.jersey;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.1, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.stripe;
  ctx.fillRect(-3.5, 0.9, 7.0, 1.4);

  // Arms & wide goalie stick (leaning forward with BOTH hands pushing net frame when pushing!)
  if (pushing) {
    drawInkStroke(ctx, -dirX * 1.4, -0.8, dirX * 5.6, 1.0, 1.5, pal.jerseyShade);
    drawInkStroke(ctx, dirX * 2.2, -1.1, dirX * 6.5, -0.5, 1.5, pal.jersey);
    // Goalie stick tucked diagonally along hip/arm so it never disappears
    drawInkStroke(ctx, dirX * 2.6, 0.2, dirX * 6.2, 7.8, 1.05, pal.stick);
    drawInkStroke(ctx, dirX * 6.0, 7.6, dirX * 8.6, 7.4, 1.45, pal.stick);
  } else {
    const raise = saving ? -3.4 : 0;
    drawInkStroke(ctx, -dirX * 2.8, -1.0, -dirX * 4.6, -1.4 + raise, 1.5, pal.jerseyShade);
    drawInkStroke(ctx, dirX * 2.8, -1.0, dirX * 4.4, 1.2, 1.5, pal.jersey);
    drawInkStroke(ctx, dirX * 4.0, 0.8, dirX * 6.8, 8.6 - crouch, 1.15, pal.stick);
    drawInkStroke(ctx, dirX * 6.5, 8.4 - crouch, dirX * 9.8, 8.2 - crouch, 1.6, pal.stick);
  }

  // White/tinted goalie mask crown
  ctx.fillStyle = pal.helmet;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.ellipse(0, -5.8, 3.1, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(65, 78, 92, 0.7)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(dirX * 0.8, -6.4);
  ctx.lineTo(dirX * 2.6, -6.1);
  ctx.moveTo(dirX * 0.8, -5.1);
  ctx.lineTo(dirX * 2.6, -5.0);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// 3. 50° TOP-DOWN MINIATURE PROPS (Exact proportions from reference video!)
// ============================================================================

/** Compact top-down miniature hockey goal net (~22px tall, muted brick-red frame + fine mesh) */
function drawTopDownGoalNet(ctx, x, y, { flipX = false, alpha = 1, shake = 0 } = {}) {
  if (alpha <= 0.01) return;
  const dir = flipX ? -1 : 1;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x + shake, y);
  ctx.scale(dir, 1);

  drawGroundShadow(ctx, -2, 1, 8.5, 3.6, 0.2);

  // Translucent net pocket (compact elevated 50° perspective)
  ctx.fillStyle = 'rgba(218, 232, 244, 0.36)';
  ctx.beginPath();
  ctx.moveTo(3.5, -18.5);
  ctx.lineTo(-7.5, -14.5);
  ctx.quadraticCurveTo(-9.8, -6.5, -7.2, 0.6);
  ctx.lineTo(3.5, 3.6);
  ctx.closePath();
  ctx.fill();

  // Fine charcoal mesh lattice
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(72, 88, 106, 0.56)';
  ctx.lineWidth = 0.55;
  for (let i = -20; i <= 14; i += 2.7) {
    ctx.beginPath();
    ctx.moveTo(-10, i);
    ctx.lineTo(6, i + 10);
    ctx.moveTo(-10, i + 10);
    ctx.lineTo(6, i);
    ctx.stroke();
  }
  ctx.restore();

  // Rear net outline
  ctx.strokeStyle = 'rgba(65, 78, 94, 0.68)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(3.5, -18.5);
  ctx.lineTo(-7.5, -14.5);
  ctx.quadraticCurveTo(-9.8, -6.5, -7.2, 0.6);
  ctx.lineTo(3.5, 3.6);
  ctx.stroke();

  // Muted brick-red steel goal frame (exact low-sat red from video!)
  const post = (x1, y1, x2, y2) => drawInkStroke(ctx, x1, y1, x2, y2, 1.55, '#9e514b');
  post(-7.2, 0.6, 3.5, 3.6);
  post(3.5, -18.5, 3.5, 3.6);
  post(1.4, -20.2, 3.5, -18.5);
  post(1.4, -20.2, 1.4, 1.8);

  ctx.restore();
}

/** Low cozy 4-sided pitched parchment-cream ice fishing tent (matches 11s-27s video frames!) */
function drawTopDownFishingTent(ctx, x, y, { alpha = 1, buildProgress = 1, flicker = 1 } = {}) {
  if (alpha <= 0.01 || buildProgress <= 0.05) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);

  // Smooth tent pitching vertical pop-up scale
  const sy = 0.25 + 0.75 * easeOutBack(clampVal(buildProgress, 0, 1));
  const sx = 0.6 + 0.4 * clampVal(buildProgress, 0, 1);

  drawGroundShadow(ctx, 2, 1.5, 16 * sx, 6.2, 0.22);

  // Warm soft glow spilling onto the ice right outside the tent doorway
  if (buildProgress > 0.7) {
    const glowAlpha = ((buildProgress - 0.7) / 0.3) * flicker;
    const g = ctx.createRadialGradient(-5, -2, 1, -5, -1, 28);
    g.addColorStop(0, `rgba(246, 206, 114, ${0.34 * glowAlpha})`);
    g.addColorStop(0.55, `rgba(244, 196, 98, ${0.12 * glowAlpha})`);
    g.addColorStop(1, 'rgba(244, 196, 98, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(-5, -1, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(sx, sy);

  // Compact dome/pyramid tent walls (~34px wide x 26px tall, matching 28% box height)
  // Left sunlit cream slope
  const lg = ctx.createLinearGradient(-15, -22, 0, 2);
  lg.addColorStop(0, '#ebe4d6');
  lg.addColorStop(1, '#d4cab8');
  ctx.fillStyle = lg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(-14.5, -11.5);
  ctx.lineTo(-13.5, -1.0);
  ctx.lineTo(0, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right shaded parchment slope
  const rg = ctx.createLinearGradient(0, -22, 15, 2);
  rg.addColorStop(0, '#dad1bf');
  rg.addColorStop(1, '#b8ae9c');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(14.5, -11.5);
  ctx.lineTo(13.5, -1.0);
  ctx.lineTo(0, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Charcoal canvas snow skirt along bottom edge
  ctx.fillStyle = '#535c66';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-13.8, -3.5);
  ctx.lineTo(0, 0.2);
  ctx.lineTo(13.8, -3.5);
  ctx.lineTo(13.4, -0.8);
  ctx.lineTo(0, 2.7);
  ctx.lineTo(-13.4, -0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm glowing doorway crack & tiny side window (exact match to screenshots 1 & 2!)
  if (buildProgress > 0.6) {
    const la = ((buildProgress - 0.6) / 0.4) * flicker;
    ctx.fillStyle = `rgba(245, 192, 86, ${0.95 * la})`;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-7.8, -11.2);
    ctx.lineTo(-4.4, -10.2);
    ctx.lineTo(-3.8, 1.0);
    ctx.lineTo(-8.4, -0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgba(242, 186, 82, ${0.88 * la})`;
    ctx.beginPath();
    ctx.roundRect(4.2, -8.8, 4.4, 3.2, 0.8);
    ctx.fill();
    ctx.stroke();
  }

  // Roof ridge crease & top vent cap
  ctx.strokeStyle = 'rgba(105, 96, 84, 0.45)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-14, -11.5);
  ctx.lineTo(0, -8.5);
  ctx.lineTo(14, -11.5);
  ctx.stroke();

  ctx.fillStyle = '#c4baa8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.ellipse(0, -24.2, 2.4, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/** Compact wooden sled with progressive cargo state: 'full' | 'partial' | 'empty' */
function drawWoodenSled(ctx, x, y, { alpha = 1, loadState = 'full' } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);

  drawGroundShadow(ctx, 1, 1, 9.5, 3.0, 0.2);

  // Sled wooden body
  const sg = ctx.createLinearGradient(0, -6, 0, 1);
  sg.addColorStop(0, '#cfc3ae');
  sg.addColorStop(1, '#a69882');
  ctx.fillStyle = sg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.roundRect(-9.2, -5.8, 18.4, 6.2, 1.8);
  ctx.fill();
  ctx.stroke();

  if (loadState === 'full') {
    // Tent roll + folding chair strapped together on sled
    ctx.fillStyle = '#5a636e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.roundRect(-7.2, -8.0, 6.2, 3.8, 1.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dfd7c8';
    ctx.beginPath();
    ctx.roundRect(-2.4, -9.2, 10.2, 5.2, 2.0);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6b5e50';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0.8, -9.1);
    ctx.lineTo(0.8, -4.0);
    ctx.moveTo(4.6, -9.1);
    ctx.lineTo(4.6, -4.0);
    ctx.stroke();
  } else if (loadState === 'partial') {
    // Only the dark folding stool/gear pack remains on the sled!
    ctx.fillStyle = '#998b75';
    ctx.beginPath();
    ctx.roundRect(-7.4, -4.6, 14.8, 2.8, 1.0);
    ctx.fill();

    ctx.fillStyle = '#5a636e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.roundRect(-6.4, -7.8, 7.0, 4.0, 1.3);
    ctx.fill();
    ctx.stroke();
  } else {
    // Completely unloaded empty wooden sled
    ctx.fillStyle = '#998b75';
    ctx.beginPath();
    ctx.roundRect(-7.4, -4.6, 14.8, 2.8, 1.0);
    ctx.fill();
  }

  ctx.restore();
}

/** Standalone compact dark-slate folding stool & gear bag resting near tent before/after sitting */
function drawFishingGearPack(ctx, x, y, { alpha = 1 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  drawGroundShadow(ctx, 1, 1, 6.5, 2.6, 0.2);

  // Folded charcoal camp stool / tackle pack (matches 17s frame!)
  ctx.fillStyle = '#5a636e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.roundRect(-4.6, -7.2, 9.2, 6.2, 2.0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#b59d78';
  ctx.fillRect(-3.2, -6.2, 6.4, 1.8);
  ctx.restore();
}

/** Vertical hand ice auger (matches 17s & 109s frames!) */
function drawVerticalIceAuger(ctx, x, y, { spinPhase = 0, alpha = 1 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);

  // T-handle
  drawInkStroke(ctx, -3.8, -14, 3.8, -14, 1.2, '#434d59');
  // Shaft
  drawInkStroke(ctx, 0, -14, 0, 1.5, 1.15, '#596675');
  // Spiral flutes
  ctx.strokeStyle = '#323c47';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const sy = -8 + i * 2.5 + (spinPhase % 1) * 2.5;
    if (sy > 1.2) continue;
    ctx.beginPath();
    ctx.moveTo(-2.5, sy - 0.6);
    ctx.quadraticCurveTo(0, sy + 0.9, 2.5, sy - 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Miniature muted silver-blue fish */
function drawMiniFish(ctx, x, y, { rotation = 0, alpha = 1 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rotation);

  ctx.fillStyle = '#6f92ad';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-3.8, 0);
  ctx.lineTo(-6.5, -2.2);
  ctx.lineTo(-6.2, 2.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const fg = ctx.createLinearGradient(0, -2.5, 0, 2.5);
  fg.addColorStop(0, '#5f87a6');
  fg.addColorStop(0.55, '#a8c4d9');
  fg.addColorStop(1, '#e6eff5');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.4, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Thick 50° top-down sculpted snow-block fort wall packed by players during snowball fight */
function drawSnowFort(ctx, x, y, { side = -1, buildProg = 1, shake = 0, alpha = 1 } = {}) {
  if (alpha <= 0.01 || buildProg <= 0.04) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x + shake, y);

  const p = clampVal(buildProg, 0, 1);
  // Wide grounded snow-drift embankment (chunky stacked wall instead of a thin vertical shell!)
  const rx = 5.4 + 3.4 * p;
  const ry = 7.2 + 5.8 * p;
  const wallH = (2.8 + 4.8 * p) * Math.min(1, alpha * 1.2);

  // Stronger cool-slate grounding contact shadow along lower-right edge
  drawGroundShadow(ctx, side * 1.4, 2.2, rx * 1.38, ry * 0.96, 0.30);

  // Back snow-bank base skirt anchoring wall smoothly into ice
  const baseGrad = ctx.createLinearGradient(-rx, -ry * 0.4, rx, ry * 0.7);
  baseGrad.addColorStop(0, '#eaf4fc');
  baseGrad.addColorStop(1, '#a9c7e2');
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = 'rgba(66, 96, 126, 0.62)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(side * 1.2, 1.2, rx * 1.12, ry * 0.98, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Three staggered chunky snow-mound bricks forming a stout crescent barrier
  const mounds = [
    { ox: side * 0.8, oy: -ry * 0.46, rwx: rx * 0.78, rwy: ry * 0.42 },
    { ox: side * 0.6, oy: ry * 0.46, rwx: rx * 0.78, rwy: ry * 0.42 },
    { ox: -side * 1.4, oy: 0, rwx: rx * 0.92, rwy: ry * 0.56 },
  ];
  for (const m of mounds) {
    const mg = ctx.createLinearGradient(m.ox - m.rwx, m.oy - wallH, m.ox + m.rwx, m.oy + m.rwy);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.5, '#e8f2fc');
    mg.addColorStop(1, '#b6d0e7');
    ctx.fillStyle = mg;
    ctx.strokeStyle = 'rgba(72, 102, 134, 0.74)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.ellipse(m.ox, m.oy - wallH * 0.25, m.rwx, m.rwy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft bright packed-snow top crest
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(m.ox - side * 0.6, m.oy - wallH * 0.35, m.rwx * 0.55, Math.PI * 1.1, Math.PI * 1.85);
    ctx.stroke();
  }

  // Reserve snowballs tucked cleanly on the ice behind the concave inner wall!
  if (p > 0.75) {
    const ba = (p - 0.75) / 0.25;
    ctx.globalAlpha *= ba;
    for (const [bx, by] of [[side * 7.8, -3.8], [side * 8.6, 0.6], [side * 7.4, 4.6]]) {
      drawGroundShadow(ctx, bx + 0.5, by + 0.9, 1.9, 0.9, 0.28);
      ctx.fillStyle = '#f8fbff';
      ctx.strokeStyle = 'rgba(84, 118, 152, 0.78)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(bx, by, 1.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** 50° top-down 3-stage miniature snowman (body snowball -> head + twig arms -> scarf, carrot nose & knit cap) */
function drawSnowman(ctx, x, y, { buildProg = 1, shake = 0, alpha = 1 } = {}) {
  if (alpha <= 0.01 || buildProg <= 0.03) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x + shake * 0.6, y);
  ctx.rotate(shake * 0.08);

  const bodyP = clampVal(buildProg / 0.42, 0, 1);
  const headP = clampVal((buildProg - 0.42) / 0.34, 0, 1);
  const decP = clampVal((buildProg - 0.76) / 0.24, 0, 1);

  // Stage 1: Base snowball body (grows smoothly from 1.6 -> 5.6px radius)
  const br = 1.6 + 4.0 * smoothstepVal(bodyP);
  const bh = br * 0.86;
  drawGroundShadow(ctx, 1.0, 1.4, br * 1.18, br * 0.56, 0.28);

  const bg = ctx.createRadialGradient(-br * 0.32, -bh - br * 0.25, 0.4, 0, -bh * 0.85, br * 1.1);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.62, '#edf5fc');
  bg.addColorStop(1, '#b6cee6');
  ctx.fillStyle = bg;
  ctx.strokeStyle = 'rgba(54, 78, 104, 0.82)';
  ctx.lineWidth = 0.78;
  ctx.beginPath();
  ctx.ellipse(0, -bh * 0.82, br, bh, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stage 2: Stacked upper head snowball + charcoal buttons + tiny twig arms
  if (headP > 0.02) {
    const hs = smoothstepVal(headP);
    const hr = 0.5 + 3.4 * hs;
    const headY = -9.2 + (1 - hs) * 3.0;

    // Tiny wooden twig arms emerging from body sides
    if (hs > 0.35) {
      const armA = clampVal((hs - 0.35) / 0.65, 0, 1);
      ctx.save();
      ctx.globalAlpha *= armA;
      drawInkStroke(ctx, -br * 0.82, -6.2, -br - 3.0, -8.8, 0.85, '#6b5344');
      drawInkStroke(ctx, -br - 1.7, -7.7, -br - 2.6, -9.8, 0.6, '#6b5344');
      drawInkStroke(ctx, br * 0.82, -6.2, br + 3.0, -8.8, 0.85, '#6b5344');
      drawInkStroke(ctx, br + 1.7, -7.7, br + 2.6, -9.8, 0.6, '#6b5344');
      ctx.restore();
    }

    // Two tiny charcoal buttons on torso
    if (hs > 0.45) {
      ctx.fillStyle = '#333d48';
      ctx.beginPath();
      ctx.arc(0.15, -5.8, 0.65 * hs, 0, Math.PI * 2);
      ctx.arc(0.15, -3.8, 0.7 * hs, 0, Math.PI * 2);
      ctx.fill();
    }

    const hg = ctx.createRadialGradient(-hr * 0.32, headY - hr * 0.32, 0.3, 0, headY, hr * 1.1);
    hg.addColorStop(0, '#ffffff');
    hg.addColorStop(0.65, '#eef6fd');
    hg.addColorStop(1, '#bdd4e9');
    ctx.fillStyle = hg;
    ctx.strokeStyle = 'rgba(54, 78, 104, 0.82)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.ellipse(0, headY, hr, hr * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stage 3: Muted brick-red scarf, orange carrot nose, charcoal eyes & slate-blue cap
    if (decP > 0.02) {
      ctx.save();
      ctx.globalAlpha *= smoothstepVal(decP);
      const sc = 0.55 + 0.45 * smoothstepVal(decP);

      // Cozy muted brick-red scarf around neck + short hanging tail
      ctx.fillStyle = '#9e534d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.ellipse(0, -6.9, 3.5 * sc, 1.05 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1.5, -6.4);
      ctx.quadraticCurveTo(3.1, -4.6, 2.5, -3.2);
      ctx.lineTo(1.2, -3.4);
      ctx.quadraticCurveTo(1.6, -4.9, 0.6, -6.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Charcoal eyes
      ctx.fillStyle = '#2c343d';
      ctx.beginPath();
      ctx.arc(-1.15, headY - 0.5, 0.52 * sc, 0, Math.PI * 2);
      ctx.arc(1.25, headY - 0.5, 0.52 * sc, 0, Math.PI * 2);
      ctx.fill();

      // Tiny orange-ochre carrot nose pointing slightly down-right
      ctx.fillStyle = '#cf7d46';
      ctx.strokeStyle = 'rgba(104, 58, 32, 0.72)';
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(0.1, headY + 0.15);
      ctx.lineTo(2.9 * sc, headY + 1.05);
      ctx.lineTo(0.1, headY + 1.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute slate-blue knit cap / mini top hat perched slightly tilted
      ctx.save();
      ctx.translate(-0.2, headY - hr * 0.68);
      ctx.rotate(-0.08);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#4c6070';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.ellipse(0, 0.8, 3.3, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-2.3, -2.8, 4.6, 3.5, 1.0);
      ctx.fill();
      ctx.stroke();
      // Cream hatband
      ctx.fillStyle = '#ddd5c7';
      ctx.fillRect(-2.1, -0.5, 4.2, 0.9);
      ctx.restore();

      ctx.restore();
    }
  }

  ctx.restore();
}

/** Parabolic flying snowball with clear cool-slate ground-plane shadow for unmistakable 3D height! */
function drawFlyingSnowball(ctx, x, groundY, heightZ, radius = 2.1, alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;

  // Darker crisp ground shadow directly beneath the snowball (scales subtly with heightZ)
  const hFactor = clampVal(1 - heightZ / 62, 0.42, 1);
  ctx.fillStyle = `rgba(52, 78, 108, ${0.42 * hFactor})`;
  ctx.beginPath();
  ctx.ellipse(x + 1.2, groundY + 1.0, radius * 1.28 * hFactor, radius * 0.62 * hFactor, 0, 0, Math.PI * 2);
  ctx.fill();

  // Snowball itself elevated by heightZ with crisp blue-grey contour
  const by = groundY - heightZ;
  const bg = ctx.createRadialGradient(x - radius * 0.3, by - radius * 0.35, 0.3, x, by, radius);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.68, '#edf5fd');
  bg.addColorStop(1, '#adc8e2');
  ctx.fillStyle = bg;
  ctx.strokeStyle = 'rgba(58, 86, 116, 0.88)';
  ctx.lineWidth = 0.78;
  ctx.beginPath();
  ctx.arc(x, by, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSkateBlade(ctx, bx, by, dirX, tilt = 0) {
  ctx.save();
  ctx.translate(bx, by + 0.9);
  ctx.rotate(tilt);
  // Dark steel boot-sole shadow underneath for strong contrast against pale blue ice
  ctx.strokeStyle = 'rgba(34, 48, 64, 0.88)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-1.8 * dirX, 0.65);
  ctx.lineTo(2.4 * dirX, 0.65);
  ctx.stroke();
  // Crisp gleaming silver blade runner highlight
  ctx.strokeStyle = '#f7fcff';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-1.9 * dirX, 0.0);
  ctx.lineTo(2.5 * dirX, 0.0);
  ctx.stroke();
  ctx.restore();
}

function clampVal(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstepVal(t) {
  const c = clampVal(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function easeOutBack(t) {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

      return { PALETTES, drawMiniaturePerson, drawHockeySkater, drawHockeyGoalie, drawTopDownGoalNet, drawTopDownFishingTent, drawWoodenSled, drawFishingGearPack, drawVerticalIceAuger, drawMiniFish, drawSnowFort, drawSnowman, drawFlyingSnowball };
    })();

    // ---- scene-snowball.js ----
    const __SnowballMod = (function () {
      const { PALETTES, drawMiniaturePerson, drawSnowman, drawFlyingSnowball } = __SpritesMod;
// Frozen Lake Overlay - Scene 2: Compact 6-Person Free-For-All Snowball Fight + Snowman Building
// 符合正常人逻辑的紧凑距离混战：
// 第一幕：随机 4 人率先在冰面中部近距离各自为战（无固定阵营，互相投掷、闪避、中弹拍雪记仇反击）
//         同时随机 2 人合作在中心堆一座可爱雪人（底座大雪球 -> 叠头与树枝臂 -> 围巾胡萝卜鼻小帽子）
// 第二幕：雪人堆好后，2 位建造者起身开心挥手欣赏，随即揉起第一颗雪球加入另外 4 人，变成 6 人各自为战大混战！
//         偶有雪球砸中雪人会让雪人搞笑晃动一下并爆开雪沫。
// 第三幕：停战挥手致意 -> 6 人就近步行走出左右边界 -> 无人后雪人柔和塌陷淡化融去。

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
class SnowballScene {
  constructor(w, h) {
    this.id = 'snowball';
    this.w = w;
    this.h = h;
    this.elapsed = 0;
    this.duration = 35.0; // 退场阶段会按需自动延长，绝不截断离场人物
    this.phase = 'active'; // active | truce | exiting
    this.truceTimer = 0;
    this.snowmanJoined = false;
    this.snowballs = [];
    this.players = [];

    this._computeLayout();
    this._initEntities();
  }

  _computeLayout() {
    this.minY = Math.max(24, this.h * 0.30);
    this.maxY = Math.max(this.minY + 18, this.h - 10);
    this.midY = (this.minY + this.maxY) * 0.5;
    this.arenaMinX = this.w * 0.20;
    this.arenaMaxX = this.w * 0.80;
  }

  _initEntities() {
    // 1 座雪人置于冰面中心附近偏随机位置
    this.snowman = {
      x: clamp(this.w * randRange(0.42, 0.58), this.w * 0.36, this.w * 0.64),
      y: clamp(this.midY + randRange(-8, 8), this.minY + 6, this.maxY - 6),
      buildProg: 0,
      shakeTimer: 0,
      alpha: 1,
    };

    // 随机抽取 2 名建造者（堆雪人）+ 4 名首批混战选手（立刻开打！）
    const shuffled = shuffleArray([0, 1, 2, 3, 4, 5]);
    const builderIds = new Set(shuffled.slice(0, 2));
    const builderList = [...builderIds];

    // 预先安排 4 名混战选手在紧凑中心区的分散初站位（围绕雪人两侧，距中心不远）
    const fighterSlots = [
      { fx: clamp(this.snowman.x - randRange(78, 128), this.arenaMinX + 10, this.snowman.x - 48), fy: clamp(this.midY - randRange(8, 16), this.minY, this.maxY) },
      { fx: clamp(this.snowman.x - randRange(48, 96), this.arenaMinX + 10, this.snowman.x - 40), fy: clamp(this.midY + randRange(8, 16), this.minY, this.maxY) },
      { fx: clamp(this.snowman.x + randRange(48, 96), this.snowman.x + 40, this.arenaMaxX - 10), fy: clamp(this.midY - randRange(8, 16), this.minY, this.maxY) },
      { fx: clamp(this.snowman.x + randRange(78, 128), this.snowman.x + 48, this.arenaMaxX - 10), fy: clamp(this.midY + randRange(8, 16), this.minY, this.maxY) },
    ];
    const shuffledSlots = shuffleArray(fighterSlots);
    let slotCursor = 0;

    // 左右各尽量 3 人，让每位小人从离首目标更近的边缘进入
    const rawItems = [0, 1, 2, 3, 4, 5].map((id) => {
      const isBuilder = builderIds.has(id);
      let tx;
      let ty;
      let buildSide = 0;
      if (isBuilder) {
        buildSide = id === builderList[0] ? -1 : 1;
        tx = clamp(this.snowman.x + buildSide * 13, this.arenaMinX, this.arenaMaxX);
        ty = clamp(this.snowman.y + 1, this.minY, this.maxY);
      } else {
        const slot = shuffledSlots[slotCursor++];
        tx = slot.fx;
        ty = slot.fy;
      }
      const enterSide = isBuilder ? buildSide : (tx <= this.snowman.x ? -1 : 1);
      return { id, isBuilder, buildSide, tx, ty, enterSide };
    });

    // 确保左/右入口各带一点错落间距，避免入场重叠
    const leftCount = { n: 0 };
    const rightCount = { n: 0 };

    this.players = rawItems.map((item) => {
      const rank = item.enterSide === -1 ? leftCount.n++ : rightCount.n++;
      const startX = item.enterSide === -1 ? -16 - rank * 16 : this.w + 16 + rank * 16;
      const startY = clamp(item.ty + (rank - 1) * 4, this.minY, this.maxY);

      return {
        id: item.id,
        role: item.isBuilder ? 'builder' : 'fighter',
        wasBuilder: item.isBuilder,
        buildSide: item.buildSide,
        pal: PALETTES.skaters[item.id],
        x: startX,
        y: startY,
        prevX: startX,
        prevY: startY,
        vx: 0,
        vy: 0,
        dirX: -item.enterSide,
        stride: randRange(0, Math.PI * 2),
        speed: randRange(40, 48),
        state: 'enter', // enter | buildSnowman | admireSnowman | reposition | scoopSnow | carrySnowball | throwWindup | throwRelease | duck | brushSnow | truceMove | truceWave | exit
        stateTimer: 0,
        stateDur: 0,
        targetX: item.tx,
        targetY: item.ty,
        ballRadius: 0,
        targetBallRadius: 1.9,
        isBigBall: false,
        hasSnowball: false,
        aimTargetId: -1,
        grudgeId: -1,
        duckCooldown: randRange(0.2, 0.7),
        hadScoopBeforeThrow: false,
        throwsCount: 0,
        exitX: 0,
        exitY: startY,
      };
    });
  }

  resize(w, h) {
    const oldW = this.w || w;
    this.w = w;
    this.h = h;
    this._computeLayout();
    if (this.snowman) {
      this.snowman.x = clamp((this.snowman.x / oldW) * w, w * 0.36, w * 0.64);
      this.snowman.y = clamp(this.snowman.y, this.minY + 6, this.maxY - 6);
    }
    for (const p of this.players) {
      p.y = clamp(p.y, this.minY, this.maxY);
      p.targetY = clamp(p.targetY, this.minY, this.maxY);
    }
  }

  _pickTargetPlayer(p) {
    // 完全各自为战：可攻击除自己以外的任何活跃斗士！
    const candidates = this.players.filter((e) => e.id !== p.id && e.role === 'fighter');
    if (candidates.length === 0) return null;

    // 60% 概率记仇优先找刚才砸中自己的人报仇！
    if (p.grudgeId >= 0 && Math.random() < 0.6) {
      const grudge = candidates.find((e) => e.id === p.grudgeId);
      if (grudge) return grudge;
    }

    // 优先选择距离 50~175px 的近邻目标，避免隔半个屏幕远远互扔
    const active = candidates.filter((e) => e.state !== 'brushSnow');
    const pool = active.length > 0 ? active : candidates;
    const weights = pool.map((e) => {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d >= 45 && d <= 175) return 3.2;
      if (d < 45) return 1.5;
      return Math.max(0.35, 180 / Math.max(180, d));
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  _pickCompactSpot(p, preferNearTarget = null) {
    const padX = 16;
    const minX = Math.max(padX, this.arenaMinX);
    const maxX = Math.min(this.w - padX, this.arenaMaxX);
    for (let attempt = 0; attempt < 8; attempt++) {
      let tx;
      let ty;
      if (preferNearTarget) {
        // 靠拢到距目标约 62~155px 的舒适交锋距离
        const side = Math.random() < 0.5 ? (p.x <= preferNearTarget.x ? -1 : 1) : (Math.random() < 0.5 ? -1 : 1);
        tx = clamp(preferNearTarget.x + side * randRange(62, 155), minX, maxX);
        ty = clamp(this.midY + randRange(-1, 1) * Math.max(12, (this.maxY - this.minY) * 0.48), this.minY, this.maxY);
      } else {
        tx = randRange(minX, maxX);
        ty = randRange(this.minY, this.maxY);
      }
      // 避开正贴雪人中心，确保走位与视野清晰
      if (Math.hypot(tx - this.snowman.x, ty - this.snowman.y) >= 24) {
        return { x: tx, y: ty };
      }
    }
    return {
      x: clamp(this.snowman.x + (p.x <= this.snowman.x ? -68 : 68), minX, maxX),
      y: clamp(this.midY + (Math.random() < 0.5 ? -12 : 12), this.minY, this.maxY),
    };
  }

  _isLineBlockedBySnowman(x1, y1, x2, y2) {
    if (this.snowman.buildProg < 0.35) return false;
    const sx = this.snowman.x;
    const sy = this.snowman.y;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) return false;
    const u = clamp(((sx - x1) * dx + (sy - y1) * dy) / lenSq, 0, 1);
    const px = x1 + u * dx;
    const py = y1 + u * dy;
    return Math.hypot(px - sx, py - sy) < 9.5;
  }

  _enterState(p, nextState, dur = 0) {
    p.state = nextState;
    p.stateTimer = 0;
    p.stateDur = dur;

    if (nextState === 'buildSnowman') {
      p.vx = 0;
      p.vy = 0;
      p.dirX = this.snowman.x >= p.x ? 1 : -1;
    } else if (nextState === 'admireSnowman') {
      p.stateDur = 0.65;
      p.vx = 0;
      p.vy = 0;
      p.dirX = this.snowman.x >= p.x ? 1 : -1;
    } else if (nextState === 'reposition') {
      const target = this._pickTargetPlayer(p);
      p.aimTargetId = target ? target.id : -1;
      const spot = this._pickCompactSpot(p, target);
      p.targetX = spot.x;
      p.targetY = spot.y;
      p.ballRadius = 0;
      p.hasSnowball = false;
    } else if (nextState === 'scoopSnow') {
      p.isBigBall = Math.random() < 0.15;
      p.targetBallRadius = p.isBigBall ? 2.65 : 1.9;
      p.stateDur = p.isBigBall ? 1.38 : randRange(0.75, 1.05);
      p.ballRadius = 0.45;
      p.hasSnowball = false;
      p.hadScoopBeforeThrow = false;
    } else if (nextState === 'carrySnowball') {
      const target = this._pickTargetPlayer(p);
      p.aimTargetId = target ? target.id : -1;
      let spot = this._pickCompactSpot(p, target);
      if (target && this._isLineBlockedBySnowman(spot.x, spot.y, target.x, target.y)) {
        // 若雪人挡住正视线，略微向上/下绕一步再扔
        const bypassY = this.snowman.y > this.midY ? this.minY + 3 : this.maxY - 3;
        spot = { x: spot.x, y: clamp(bypassY, this.minY, this.maxY) };
      }
      p.targetX = spot.x;
      p.targetY = spot.y;
      p.hasSnowball = true;
      p.hadScoopBeforeThrow = true;
      p.ballRadius = p.targetBallRadius;
    } else if (nextState === 'throwWindup') {
      const target = this.players.find((e) => e.id === p.aimTargetId && e.role === 'fighter') || this._pickTargetPlayer(p);
      p.aimTargetId = target ? target.id : -1;
      p.stateDur = 0.22;
      if (target) p.dirX = target.x >= p.x ? 1 : -1;
    } else if (nextState === 'throwRelease') {
      p.stateDur = 0.22;
    } else if (nextState === 'duck') {
      p.stateDur = randRange(0.48, 0.65);
      p.duckCooldown = randRange(1.2, 1.9);
    } else if (nextState === 'brushSnow') {
      p.stateDur = randRange(0.85, 1.1);
      p.hasSnowball = false;
      p.ballRadius = 0;
    } else if (nextState === 'truceMove') {
      const ang = (p.id / 6) * Math.PI * 2;
      p.targetX = clamp(this.snowman.x + Math.cos(ang) * 44, this.arenaMinX, this.arenaMaxX);
      p.targetY = clamp(this.snowman.y + Math.sin(ang) * 14, this.minY, this.maxY);
      p.ballRadius = 0;
      p.hasSnowball = false;
    } else if (nextState === 'truceWave') {
      p.stateDur = 0.85;
      p.dirX = this.snowman.x >= p.x ? 1 : -1;
      p.ballRadius = 0;
      p.hasSnowball = false;
    } else if (nextState === 'exit') {
      const exitLeft = p.x < this.w * 0.5;
      p.exitX = exitLeft ? -26 - (p.id % 3) * 8 : this.w + 26 + (p.id % 3) * 8;
      p.exitY = p.y;
      p.targetX = p.exitX;
      p.targetY = p.exitY;
      p.ballRadius = 0;
      p.hasSnowball = false;
    }
  }

  _spawnSnowball(p, ice) {
    const target = this.players.find((e) => e.id === p.aimTargetId && e.id !== p.id && e.role === 'fighter') || this._pickTargetPlayer(p);
    if (!target) return;

    const aimX = clamp(target.x + randRange(-12, 12), 14, this.w - 14);
    const aimY = clamp(target.y + randRange(-6, 6), this.minY - 2, this.maxY + 2);
    const startX = p.x + p.dirX * 4;
    const startY = p.y;
    const dx = aimX - startX;
    const dy = aimY - startY;
    const dist = Math.hypot(dx, dy);

    const isBig = p.isBigBall;
    const radius = isBig ? 2.65 : 1.9;
    const gravity = isBig ? 170 : 155;
    let flightT = clamp(dist / randRange(210, 260), 0.36, 0.86);
    if (isBig) flightT = Math.min(0.95, flightT * 1.12);

    const startZ = 11;
    const targetZ = randRange(6.0, 9.5);
    let vz = (targetZ - startZ + 0.5 * gravity * flightT * flightT) / flightT;
    // 严格约束最高点 z <= 32px，绝不裁切 SKY_OVERFLOW = 40
    const maxVz = Math.sqrt(2 * gravity * (32.0 - startZ));
    if (vz > maxVz) {
      vz = maxVz;
      const disc = vz * vz + 2 * gravity * (startZ - targetZ);
      flightT = Math.max(0.32, (vz + Math.sqrt(Math.max(0, disc))) / gravity);
    }

    this.snowballs.push({
      x: startX,
      y: startY,
      vx: dx / flightT,
      vy: dy / flightT,
      z: startZ,
      vz,
      gravity,
      radius,
      fromId: p.id,
      age: 0,
      sourceHadScoop: p.hadScoopBeforeThrow,
      distAtSpawn: dist,
      targetIdAtSpawn: target.id,
    });

    p.throwsCount++;
    p.dirX = dx >= 0 ? 1 : -1;
    p.ballRadius = 0;
    p.hasSnowball = false;
    ice.spawnIceSpray(startX, startY - 4, 2, {
      vx: (dx / flightT) * 0.08,
      vy: -8,
      spread: 8,
      color: '#f7fbff',
      size: 0.9,
      life: 0.22,
    });
  }

  _moveToward(p, tx, ty, maxSpd, dt, allowOutsideX = false) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dist = Math.hypot(dx, dy);

    let desiredVx = 0;
    let desiredVy = 0;
    if (dist > 0.5) {
      const spd = Math.min(maxSpd, dist * 3.8 + 10);
      desiredVx = (dx / dist) * spd;
      desiredVy = (dy / dist) * spd;
    }

    // 软分离 (>= 18px)，保证 6 人近距离混战也不挤成一团
    if (this.phase !== 'exiting') {
      for (const other of this.players) {
        if (other.id === p.id) continue;
        const ox = p.x - other.x;
        const oy = p.y - other.y;
        const od = Math.hypot(ox, oy);
        if (od > 0.01 && od < 18.5) {
          const push = (18.5 - od) * 5.8;
          desiredVx += (ox / od) * push;
          desiredVy += (oy / od) * push;
        }
      }
    }

    // 绕开雪人避免穿模
    if (this.snowman.buildProg > 0.12 && this.snowman.alpha > 0.25 && this.phase !== 'exiting') {
      const sx = p.x - this.snowman.x;
      const sy = p.y - this.snowman.y;
      const sd = Math.hypot(sx, sy);
      const avoidR = 11.5;
      if (sd < avoidR && sd > 0.001) {
        const push = (avoidR - sd) * 7.5;
        desiredVx += (sx / sd) * push;
        desiredVy += (sy / sd) * push;
      }
    }

    const mag = Math.hypot(desiredVx, desiredVy);
    if (mag > maxSpd) {
      desiredVx = (desiredVx / mag) * maxSpd;
      desiredVy = (desiredVy / mag) * maxSpd;
    }

    const accel = 1 - Math.exp(-9.0 * dt);
    p.vx = lerp(p.vx, desiredVx, accel);
    p.vy = lerp(p.vy, desiredVy, accel);

    const stepCap = maxSpd * dt;
    let stepX = p.vx * dt;
    let stepY = p.vy * dt;
    const stepLen = Math.hypot(stepX, stepY);
    if (stepLen > stepCap && stepLen > 0.001) {
      stepX = (stepX / stepLen) * stepCap;
      stepY = (stepY / stepLen) * stepCap;
    }

    p.x += stepX;
    p.y = clamp(p.y + stepY, this.minY, this.maxY);
    if (!allowOutsideX) {
      p.x = clamp(p.x, 14, this.w - 14);
    }

    if (Math.abs(p.vx) > 4.0) {
      p.dirX = p.vx < 0 ? -1 : 1;
    }
    const vMag = Math.hypot(p.vx, p.vy);
    if (vMag > 4) {
      p.stride += dt * (4.2 + vMag * 0.14);
    }
    return dist;
  }

  _checkIncomingThreat(p) {
    if (this.phase !== 'active' || p.role !== 'fighter' || p.duckCooldown > 0) return false;
    for (const b of this.snowballs) {
      if (b.fromId === p.id) continue;
      for (const dtLook of [0.12, 0.24, 0.36]) {
        const px = b.x + b.vx * dtLook;
        const py = b.y + b.vy * dtLook;
        const pz = b.z + b.vz * dtLook - 0.5 * b.gravity * dtLook * dtLook;
        if (pz > 2 && pz < 21 && Math.hypot(px - p.x, py - p.y) < 15) {
          return true;
        }
      }
    }
    return false;
  }

  update(dt, ice) {
    this.elapsed += dt;
    const t = this.elapsed;

    // 阶段转换：active -> truce -> exiting
    if (this.phase === 'active' && t >= 28.0) {
      this.phase = 'truce';
      this.truceTimer = 0;
      for (const p of this.players) {
        if (p.state !== 'brushSnow') {
          this._enterState(p, 'truceMove');
        }
      }
    } else if (this.phase === 'truce') {
      this.truceTimer += dt;
      const allWaved = this.players.every((p) => p.state === 'truceWave' || p.state === 'exit');
      if ((allWaved && this.truceTimer >= 1.55) || this.truceTimer >= 2.5) {
        this.phase = 'exiting';
        for (const p of this.players) {
          this._enterState(p, 'exit');
        }
      }
    }

    if (this.snowman.shakeTimer > 0) {
      this.snowman.shakeTimer = Math.max(0, this.snowman.shakeTimer - dt);
    }

    // 更新 6 名小人各自状态机
    for (const p of this.players) {
      p.prevX = p.x;
      p.prevY = p.y;
      p.stateTimer += dt;
      if (p.duckCooldown > 0) p.duckCooldown = Math.max(0, p.duckCooldown - dt);

      if (p.state === 'enter') {
        const allowOutside = p.x < 14 || p.x > this.w - 14;
        const d = this._moveToward(p, p.targetX, p.targetY, p.speed * 1.32, dt, allowOutside);
        if (d < 5.0 && !allowOutside) {
          if (p.role === 'builder' && this.snowman.buildProg < 1) {
            this._enterState(p, 'buildSnowman');
          } else {
            p.role = 'fighter';
            this._enterState(p, 'scoopSnow');
          }
        }
      } else if (p.state === 'buildSnowman') {
        p.vx *= Math.exp(-8 * dt);
        p.vy *= Math.exp(-8 * dt);
        p.dirX = this.snowman.x >= p.x ? 1 : -1;
        // 只有建造者紧邻雪人蹲着拍雪时，雪人进度才会连续增长！
        if (Math.hypot(p.x - this.snowman.x, p.y - this.snowman.y) <= 22 && this.snowman.buildProg < 1) {
          this.snowman.buildProg = Math.min(1, this.snowman.buildProg + dt * 0.13);
          if (Math.random() < dt * 4.5) {
            ice.spawnIceSpray(
              this.snowman.x + p.buildSide * 4,
              this.snowman.y - 4 - this.snowman.buildProg * 6,
              1,
              { vx: -p.buildSide * 7, vy: -11, spread: 9, color: '#f6faff', size: 0.9, life: 0.28 }
            );
          }
        }
        if (this.snowman.buildProg >= 1) {
          this.snowmanJoined = true;
          this._enterState(p, 'admireSnowman');
        }
      } else if (p.state === 'admireSnowman') {
        p.vx *= Math.exp(-8 * dt);
        p.vy *= Math.exp(-8 * dt);
        p.dirX = this.snowman.x >= p.x ? 1 : -1;
        if (p.stateTimer >= p.stateDur) {
          // 堆完雪人开心加入另外 4 人一起 6 人各自为战！
          p.role = 'fighter';
          this._enterState(p, this.phase === 'active' ? 'scoopSnow' : 'truceMove');
        }
      } else if (p.state === 'reposition') {
        if (this._checkIncomingThreat(p) && Math.random() < 0.45) {
          this._enterState(p, 'duck');
          continue;
        }
        const d = this._moveToward(p, p.targetX, p.targetY, p.speed, dt);
        if (d < 5.0 || p.stateTimer > 1.8) {
          this._enterState(p, 'scoopSnow');
        }
      } else if (p.state === 'scoopSnow') {
        p.vx *= Math.exp(-8 * dt);
        p.vy *= Math.exp(-8 * dt);
        if (this._checkIncomingThreat(p) && Math.random() < 0.40) {
          this._enterState(p, 'duck');
          continue;
        }
        const u = clamp(p.stateTimer / Math.max(0.2, p.stateDur), 0, 1);
        p.ballRadius = lerp(0.45, p.targetBallRadius, u);
        if (u >= 1) {
          this._enterState(p, this.phase === 'active' ? 'carrySnowball' : 'truceMove');
        }
      } else if (p.state === 'carrySnowball') {
        if (this._checkIncomingThreat(p) && Math.random() < 0.45) {
          this._enterState(p, 'duck');
          continue;
        }
        const d = this._moveToward(p, p.targetX, p.targetY, p.speed * 1.04, dt);
        if (d < 6.0 || p.stateTimer > 1.8) {
          this._enterState(p, this.phase === 'active' ? 'throwWindup' : 'truceMove');
        }
      } else if (p.state === 'throwWindup') {
        p.vx *= Math.exp(-10 * dt);
        p.vy *= Math.exp(-10 * dt);
        const enemy = this.players.find((e) => e.id === p.aimTargetId);
        if (enemy) p.dirX = enemy.x >= p.x ? 1 : -1;
        if (p.stateTimer >= p.stateDur) {
          if (this.phase === 'active') {
            this._spawnSnowball(p, ice);
            this._enterState(p, 'throwRelease');
          } else {
            this._enterState(p, 'truceMove');
          }
        }
      } else if (p.state === 'throwRelease') {
        p.vx *= Math.exp(-7 * dt);
        p.vy *= Math.exp(-7 * dt);
        if (p.stateTimer >= p.stateDur) {
          this._enterState(p, this.phase === 'active' ? 'reposition' : 'truceMove');
        }
      } else if (p.state === 'duck') {
        p.vx *= Math.exp(-9 * dt);
        p.vy *= Math.exp(-9 * dt);
        if (p.stateTimer >= p.stateDur) {
          if (this.phase === 'active') {
            this._enterState(p, p.hasSnowball ? 'carrySnowball' : 'reposition');
          } else {
            this._enterState(p, 'truceMove');
          }
        }
      } else if (p.state === 'brushSnow') {
        p.vx *= Math.exp(-6 * dt);
        p.vy *= Math.exp(-6 * dt);
        p.x = clamp(p.x + p.vx * dt, 14, this.w - 14);
        p.y = clamp(p.y + p.vy * dt, this.minY, this.maxY);
        if (Math.random() < dt * 7.5) {
          ice.spawnIceSpray(p.x + p.dirX * 2, p.y - 11, 1, {
            vx: (Math.random() - 0.5) * 14,
            vy: -4,
            spread: 8,
            color: '#ffffff',
            size: 0.9,
            life: 0.26,
          });
        }
        if (p.stateTimer >= p.stateDur) {
          if (this.phase === 'active') {
            this._enterState(p, 'scoopSnow');
          } else if (this.phase === 'truce') {
            this._enterState(p, 'truceMove');
          } else {
            this._enterState(p, 'exit');
          }
        }
      } else if (p.state === 'truceMove') {
        const d = this._moveToward(p, p.targetX, p.targetY, p.speed * 0.95, dt);
        if (d < 5.0 || p.stateTimer > 1.2) {
          this._enterState(p, 'truceWave');
        }
      } else if (p.state === 'truceWave') {
        p.vx *= Math.exp(-8 * dt);
        p.vy *= Math.exp(-8 * dt);
        p.dirX = this.snowman.x >= p.x ? 1 : -1;
      } else if (p.state === 'exit') {
        this._moveToward(p, p.targetX, p.targetY, p.speed, dt, true);
      }

      if (Math.hypot(p.x - p.prevX, p.y - p.prevY) > 0.35 && Math.random() < dt * 8) {
        ice.addSkateTrail(p.prevX, p.prevY - 0.4, p.x, p.y - 0.4, 0.2, 0.55);
      }
    }

    // 更新抛物线飞雪球与碰撞
    for (let i = this.snowballs.length - 1; i >= 0; i--) {
      const b = this.snowballs[i];
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vz -= b.gravity * dt;

      let removed = false;

      // 1) 砸中雪人彩蛋：雪沫爆开 + 雪人搞笑摇晃！
      if (
        this.snowman.buildProg > 0.35 &&
        this.snowman.alpha > 0.3 &&
        b.z > 1 &&
        b.z < 16 &&
        Math.hypot(b.x - this.snowman.x, b.y - this.snowman.y) < 9.5
      ) {
        this.snowman.shakeTimer = 0.25;
        ice.spawnIceSpray(this.snowman.x, this.snowman.y - Math.min(12, b.z * 0.75), 6, {
          vx: -b.vx * 0.12,
          vy: -15,
          spread: 24,
          color: '#ffffff',
          size: 1.4,
          life: 0.45,
        });
        this.snowballs.splice(i, 1);
        removed = true;
      }
      if (removed) continue;

      // 2) 命中任意其他玩家（无固定阵营，建造者若被打中且仍在堆雪人也能躲避/拍雪）
      for (const target of this.players) {
        if (target.id === b.fromId || target.state === 'brushSnow') continue;
        // 堆雪人阶段不打断建造者（只让斗士之间互打，堆完加入后全场混战！）
        if (target.role === 'builder') continue;
        const maxHitZ = target.state === 'duck' ? 6.5 : 17.0;
        const hitR = target.state === 'duck' ? 6.5 : 8.5 + (b.radius - 1.9) * 1.4;
        if (b.z > 0.5 && b.z <= maxHitZ && Math.hypot(b.x - target.x, b.y - target.y) <= hitR) {
          const hitDir = b.vx >= 0 ? 1 : -1;
          ice.spawnIceSpray(target.x, target.y - Math.min(13, b.z * 0.8), 11, {
            vx: hitDir * 18,
            vy: -18,
            spread: 32,
            color: '#ffffff',
            size: 1.75,
            life: 0.56,
          });
          target.vx = hitDir * 18;
          target.vy *= 0.25;
          target.dirX = -hitDir;
          target.grudgeId = b.fromId;
          this._enterState(target, 'brushSnow');
          this.snowballs.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) continue;

      // 3) 落地或飞出画布
      if (b.z <= 0 || b.x < -30 || b.x > this.w + 30) {
        if (b.z <= 0 && b.x >= 0 && b.x <= this.w) {
          ice.spawnIceSpray(b.x, b.y, 4, {
            vx: b.vx * 0.08,
            vy: -10,
            spread: 18,
            color: '#f4f9ff',
            size: 1.1,
            life: 0.34,
          });
        }
        this.snowballs.splice(i, 1);
      }
    }

    // 退场阶段：6 人全部走出画面外后，雪人柔和塌陷淡出融化
    if (this.phase === 'exiting') {
      const allOff = this.players.every((p) => (p.exitX < 0 ? p.x < -20 : p.x > this.w + 20));
      if (allOff) {
        this.snowman.alpha = Math.max(0, this.snowman.alpha - dt * 0.9);
        this.snowman.buildProg = Math.min(this.snowman.buildProg, Math.max(0.08, this.snowman.alpha));
        if (this.snowman.alpha <= 0.01 && this.snowballs.length === 0) {
          this.duration = this.elapsed;
        }
      }
      if (!allOff || this.snowman.alpha > 0.01) {
        if (this.elapsed > this.duration - 0.5 && this.duration < 42.0) {
          this.duration += 1.0;
        }
      }
    }
  }

  getRenderables() {
    const items = [];

    if (this.snowman.buildProg > 0.03 && this.snowman.alpha > 0.01) {
      const shake =
        this.snowman.shakeTimer > 0
          ? Math.sin(this.snowman.shakeTimer * 68) * (this.snowman.shakeTimer / 0.25) * 2.0
          : 0;
      items.push({
        y: this.snowman.y,
        draw: (ctx, offsetY, masterAlpha) => {
          drawSnowman(ctx, this.snowman.x, offsetY + this.snowman.y, {
            buildProg: this.snowman.buildProg,
            shake,
            alpha: masterAlpha * this.snowman.alpha,
          });
        },
      });
    }

    for (const p of this.players) {
      items.push({
        y: p.y,
        draw: (ctx, offsetY, masterAlpha) => {
          const spd = Math.hypot(p.vx, p.vy);
          const speedNorm = clamp(spd / 48, 0, 1);
          const scarfLen = clamp(spd * 0.14, 2.2, 7.6);
          const sx = spd > 4 ? (-p.vx / spd) * scarfLen : -p.dirX * 2.8;
          const sy = spd > 4 ? (-p.vy / spd) * scarfLen : 0.7;

          let pose = 'walk';
          if (p.state === 'buildSnowman') pose = 'buildFort';
          else if (p.state === 'admireSnowman' || p.state === 'truceWave') pose = 'wave';
          else if (p.state === 'scoopSnow') pose = 'scoopSnow';
          else if (p.state === 'carrySnowball') pose = 'carrySnowball';
          else if (p.state === 'throwWindup') pose = 'throwWindup';
          else if (p.state === 'throwRelease') pose = 'throwRelease';
          else if (p.state === 'duck') pose = 'duck';
          else if (p.state === 'brushSnow') pose = 'brushSnow';

          drawMiniaturePerson(ctx, p.x, offsetY + p.y, {
            pal: p.pal,
            dirX: p.dirX,
            alpha: masterAlpha,
            pose,
            stride: p.stride,
            speedNorm,
            lean: pose === 'throwWindup' ? -p.dirX * 0.12 : pose === 'throwRelease' ? p.dirX * 0.16 : p.dirX * speedNorm * 0.06,
            ballRadius: p.ballRadius,
            scarfTrailX: sx,
            scarfTrailY: sy,
            scarfWave: this.elapsed * (5.2 + speedNorm * 2.8) + p.id * 1.4,
            extraTime: this.elapsed + p.id * 0.7,
            hasSkates: false,
          });
        },
      });
    }

    for (const b of this.snowballs) {
      items.push({
        y: b.y + 0.5,
        draw: (ctx, offsetY, masterAlpha) => {
          drawFlyingSnowball(ctx, b.x, offsetY + b.y, b.z, b.radius, masterAlpha);
        },
      });
    }

    return items;
  }

  isFinished() {
    return this.elapsed >= this.duration;
  }
}

      return { SnowballScene };
    })();

    // ---- scenes-play.js ----
    const __PlayMod = (function () {
      const { PALETTES, drawMiniaturePerson, drawHockeySkater, drawHockeyGoalie, drawTopDownGoalNet } = __SpritesMod;
// Frozen Lake Overlay - Realistic Hockey & 5-Skater Conga-Train Scenes
// - HockeyScene: Human-paced ice skating physics, max score capped at 2 (first to 2 finishes calmly),
//   after any goal the conceding goalie retrieves the puck from the net and passes it out to the conceding team!
// - SkatingScene: 5 distinct skaters, natural inertia slip -> nearest friend skates over & bends to help ->
//   multi-stage gradual stand-up -> warm thank-you wave -> finale where all 5 skaters gradually merge
//   into a "conga train" holding onto the back of the skater ahead and glide off-screen together!

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

// ============================================================================
// SCENE 3: ICE HOCKEY — Human-Paced Skating, Goalie Serves to Conceding Team, Max Score = 2
// ============================================================================
class HockeyScene {
  constructor(w, h) {
    this.id = 'hockey';
    this.w = w;
    this.h = h;
    this.elapsed = 0;
    this.duration = 34.5; // calm max cap; ends early & naturally once either team reaches 2 goals!
    this.goalieEntryStart = 1.25; // Wave 2: goalies enter behind skaters!
    this.entryPushEnd = 3.55;
    this.carryInEnd = 4.75;
    this.carryOutStart = this.duration - 4.0;

    this.leftGoalShake = 0;
    this.rightGoalShake = 0;
    this.goalBurst = null;
    this.score = { cream: 0, teal: 0 };
    this.maxGoals = 2;

    // Entry & exit puck carrier choreography (zero teleporting puck!)
    this.entryPuckCarrierId = Math.random() < 0.5 ? 0 : 2;
    this.exitPuckCarrierId = -1;
    this.exitStarted = false;

    // Live play sub-states: 'live' | 'goalCelebrate' | 'goalieServe'
    this.playPhase = 'live';
    this.phaseTimer = 0;
    this.scoringTeam = null;
    this.concedingTeam = null;
    this.servePassed = false;
    this.serveCount = 0;

    // Per-match unpredictable goalie & shooting form
    this.goalieSkill = {
      cream: randRange(0.24, 0.42),
      teal: randRange(0.24, 0.42),
    };
    this.shotSpeedMul = randRange(0.95, 1.12);

    this._computeRink();
    this._initEntities();
  }

  _computeRink() {
    const rinkW = Math.min(this.w - 84, Math.max(236, this.w * 0.36));
    const cx = this.w * 0.5;
    this.leftGoalTargetX = clamp(cx - rinkW * 0.5, 44, this.w * 0.38);
    this.rightGoalTargetX = clamp(cx + rinkW * 0.5, this.w * 0.62, this.w - 44);
    this.rinkMinY = Math.max(22, this.h * 0.27);
    this.rinkMaxY = Math.max(this.rinkMinY + 24, this.h - 10);
    this.rinkMidY = (this.rinkMinY + this.rinkMaxY) * 0.5;
  }

  _initEntities() {
    this.leftGoalX = -30;
    this.rightGoalX = this.w + 30;

    const leftArcSide = Math.random() < 0.5 ? -1 : 1;
    this.goalies = [
      { team: 'cream', pal: PALETTES.goalieCream, x: this.leftGoalX - 12.5, y: this.rinkMidY + 1.5, vx: 0, vy: 0, dirX: 1, stride: 0, pushingNet: true, arcSide: leftArcSide, saveTimer: 0 },
      { team: 'teal',  pal: PALETTES.goalieTeal,  x: this.rightGoalX + 12.5, y: this.rinkMidY + 1.5, vx: 0, vy: 0, dirX: -1, stride: 1.4, pushingNet: true, arcSide: -leftArcSide, saveTimer: 0 },
    ];

    // Staggered Wave 1 outfield skaters on well-separated upper/lower lanes
    this.players = [
      { id: 0, team: 'cream', role: 'forward', pal: PALETTES.hockeyCream, x: -18, y: clamp(this.rinkMidY - 12, this.rinkMinY, this.rinkMaxY), vx: 42, vy: 0, speed: 46, dirX: 1, stride: 0, weavePhase: 0.2, weaveFreq: 4.1, weaveAmp: 14, dribblePhase: 0, shootTimer: 0, holdTime: 0 },
      { id: 1, team: 'cream', role: 'support', pal: { ...PALETTES.hockeyCream, helmet: '#804540' }, x: -62, y: clamp(this.rinkMidY + 12, this.rinkMinY, this.rinkMaxY), vx: 38, vy: 0, speed: 40, dirX: 1, stride: 1.5, weavePhase: 2.1, weaveFreq: 3.9, weaveAmp: 13, dribblePhase: 0, shootTimer: 0, holdTime: 0 },
      { id: 2, team: 'teal',  role: 'forward', pal: PALETTES.hockeyTeal,  x: this.w + 18, y: clamp(this.rinkMidY + 11, this.rinkMinY, this.rinkMaxY), vx: -42, vy: 0, speed: 48, dirX: -1, stride: 0.8, weavePhase: 1.2, weaveFreq: 4.3, weaveAmp: 14, dribblePhase: 0, shootTimer: 0, holdTime: 0 },
      { id: 3, team: 'teal',  role: 'support', pal: { ...PALETTES.hockeyTeal,  helmet: '#2e3e45' }, x: this.w + 62, y: clamp(this.rinkMidY - 11, this.rinkMinY, this.rinkMaxY), vx: -38, vy: 0, speed: 42, dirX: -1, stride: 2.3, weavePhase: 3.0, weaveFreq: 4.0, weaveAmp: 13, dribblePhase: 0, shootTimer: 0, holdTime: 0 },
    ];

    // Puck starts ON THE ICE on the entry carrier's stick blade (visible from t = 0!)
    const carrier = this.players.find((p) => p.id === this.entryPuckCarrierId) || this.players[0];
    this.puck = {
      x: carrier.x + carrier.dirX * 10,
      y: carrier.y,
      vx: carrier.vx,
      vy: 0,
      ownerId: carrier.id,
      stealLock: 0.25,
    };
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    this._computeRink();
  }

  _triggerGoal(scoringTeam, goalX) {
    const concedingTeam = scoringTeam === 'cream' ? 'teal' : 'cream';
    this.scoringTeam = scoringTeam;
    this.concedingTeam = concedingTeam;
    this.score[scoringTeam] += 1;
    this.playPhase = 'goalCelebrate';
    this.phaseTimer = 1.55;
    this.servePassed = false;
    this.goalBurst = { x: goalX, y: this.puck.y - 8, t: 0 };
    this.puck.ownerId = -1;
    this.puck.vx = 0;
    this.puck.vy = 0;
    this.puck.x = scoringTeam === 'cream' ? this.rightGoalX + 1 : this.leftGoalX - 1;
  }

  update(dt, ice) {
    this.elapsed += dt;
    const t = this.elapsed;
    const isCarryIn = t < this.carryInEnd;
    const isCarryOut = t >= this.carryOutStart;
    this.leftGoalShake = Math.max(0, this.leftGoalShake - dt * 2.4);
    this.rightGoalShake = Math.max(0, this.rightGoalShake - dt * 2.4);
    this.puck.stealLock = Math.max(0, this.puck.stealLock - dt);
    if (this.goalBurst) {
      this.goalBurst.t += dt;
      if (this.goalBurst.t > 1.2) this.goalBurst = null;
    }

    // 1. Staggered wave entry:
    //    Wave 1 (0 -> 2.45s): 4 skaters enter first on separated upper/lower lanes with puck
    //    Wave 2 (1.25 -> 3.55s): goalies enter behind skaters pushing nets from rear
    //    Wave 3 (3.55 -> 4.75s): goalies curve around goal posts into front creases
    if (isCarryIn) {
      const midX = (this.leftGoalTargetX + this.rightGoalTargetX) * 0.5;
      const g0 = this.goalies[0];
      const g1 = this.goalies[1];

      if (t < this.goalieEntryStart) {
        // Wave 1: keep nets & goalies completely off-screen while skaters enter first!
        this.leftGoalX = -30;
        this.rightGoalX = this.w + 30;
        g0.x = -42.5;
        g0.y = this.rinkMidY + 1.5;
        g0.vx = 0;
        g0.vy = 0;
        g0.dirX = 1;
        g0.pushingNet = true;
        g1.x = this.w + 42.5;
        g1.y = this.rinkMidY + 1.5;
        g1.vx = 0;
        g1.vy = 0;
        g1.dirX = -1;
        g1.pushingNet = true;
      } else if (t < this.entryPushEnd) {
        // Wave 2: goalies push nets smoothly behind the already-entered skaters
        const rawU = clamp((t - this.goalieEntryStart) / Math.max(0.2, this.entryPushEnd - this.goalieEntryStart), 0, 1);
        const cadence = Math.sin(rawU * Math.PI * 5) * 0.014 * Math.sin(rawU * Math.PI);
        const u = clamp(smoothstep(rawU) + cadence, 0, 1);
        const prevLX = this.leftGoalX;
        const prevRX = this.rightGoalX;
        this.leftGoalX = lerp(-30, this.leftGoalTargetX, u);
        this.rightGoalX = lerp(this.w + 30, this.rightGoalTargetX, u);
        const netLVx = (this.leftGoalX - prevLX) / Math.max(0.001, dt);
        const netRVx = (this.rightGoalX - prevRX) / Math.max(0.001, dt);

        if (Math.abs(this.leftGoalX - prevLX) > 0.25) {
          ice.addSkateTrail(prevLX - 4, this.rinkMidY + 8, this.leftGoalX - 4, this.rinkMidY + 8, 0.14, 0.55);
        }
        if (Math.abs(this.rightGoalX - prevRX) > 0.25) {
          ice.addSkateTrail(prevRX + 4, this.rinkMidY + 8, this.rightGoalX + 4, this.rinkMidY + 8, 0.14, 0.55);
        }

        const pushEntries = [
          { g: g0, netX: this.leftGoalX, side: -1, dirX: 1, vx: netLVx },
          { g: g1, netX: this.rightGoalX, side: 1, dirX: -1, vx: netRVx },
        ];
        for (const item of pushEntries) {
          const { g } = item;
          const prevGX = g.x;
          const prevGY = g.y;
          g.pushingNet = true;
          g.dirX = item.dirX;
          g.stride += dt * (4.2 + Math.abs(item.vx) * 0.08);
          g.x = item.netX + item.side * 12.5;
          g.y = this.rinkMidY + 1.5 + Math.sin(g.stride) * 0.9;
          g.vx = item.vx;
          g.vy = (g.y - prevGY) / Math.max(0.001, dt);
          if (Math.hypot(g.x - prevGX, g.y - prevGY) > 0.3) {
            ice.addSkateTrail(prevGX, prevGY - 1.2, g.x, g.y - 1.2, 0.28, 0.68);
            ice.addSkateTrail(prevGX, prevGY + 1.2, g.x, g.y + 1.2, 0.28, 0.68);
          }
        }
      } else {
        // Wave 3: goalies release nets and curve around goal posts into front creases
        this.leftGoalX = this.leftGoalTargetX;
        this.rightGoalX = this.rightGoalTargetX;
        const arcU = smoothstep((t - this.entryPushEnd) / Math.max(0.2, this.carryInEnd - this.entryPushEnd));
        const inv = 1 - arcU;

        const arcEntries = [
          {
            g: g0,
            p0x: this.leftGoalTargetX - 12.5,
            p0y: this.rinkMidY + 1.5,
            p1x: this.leftGoalTargetX + 1,
            p1y: this.rinkMidY + g0.arcSide * 15,
            p2x: this.leftGoalTargetX + 12,
            p2y: this.rinkMidY,
            endDir: 1,
          },
          {
            g: g1,
            p0x: this.rightGoalTargetX + 12.5,
            p0y: this.rinkMidY + 1.5,
            p1x: this.rightGoalTargetX - 1,
            p1y: this.rinkMidY + g1.arcSide * 15,
            p2x: this.rightGoalTargetX - 12,
            p2y: this.rinkMidY,
            endDir: -1,
          },
        ];
        for (const item of arcEntries) {
          const { g } = item;
          const prevGX = g.x;
          const prevGY = g.y;
          g.pushingNet = false;
          g.x = inv * inv * item.p0x + 2 * inv * arcU * item.p1x + arcU * arcU * item.p2x;
          g.y = inv * inv * item.p0y + 2 * inv * arcU * item.p1y + arcU * arcU * item.p2y;
          g.vx = (g.x - prevGX) / Math.max(0.001, dt);
          g.vy = (g.y - prevGY) / Math.max(0.001, dt);
          g.dirX = item.endDir;
          g.stride += dt * (2.6 + Math.hypot(g.vx, g.vy) * 0.1);
          if (Math.hypot(g.x - prevGX, g.y - prevGY) > 0.25) {
            ice.addSkateTrail(prevGX, prevGY - 0.5, g.x, g.y - 0.5, 0.34, 0.7);
          }
        }
      }

      const carrierId = this.entryPuckCarrierId;
      const innerHalf = Math.min(54, Math.max(28, (this.rightGoalTargetX - this.leftGoalTargetX) * 0.32));
      const targets = [
        [midX - 18, clamp(this.rinkMidY - 8, this.rinkMinY, this.rinkMaxY)],
        [midX - innerHalf, clamp(this.rinkMidY + 11, this.rinkMinY, this.rinkMaxY)],
        [midX + 18, clamp(this.rinkMidY + 8, this.rinkMinY, this.rinkMaxY)],
        [midX + innerHalf, clamp(this.rinkMidY - 11, this.rinkMinY, this.rinkMaxY)],
      ];

      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i];
        const prevX = p.x;
        const prevY = p.y;
        const tx = targets[i][0];
        const ty = targets[i][1];
        const dx = tx - p.x;
        const dy = ty - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const faceDir = p.team === 'cream' ? 1 : -1;

        let sepX = 0;
        let sepY = 0;
        for (const other of this.players) {
          if (other.id === p.id) continue;
          const sdx = p.x - other.x;
          const sdy = p.y - other.y;
          const sdist = Math.hypot(sdx, sdy);
          if (sdist > 0.1 && sdist < 26) {
            sepX += (sdx / sdist) * (26 - sdist) * 3.4;
            sepY += (sdy / sdist) * (26 - sdist) * 3.4;
          }
        }

        if (dist > 12) {
          p.weavePhase += dt * p.weaveFreq;
          const distFactor = clamp((dist - 12) / 36, 0, 1);
          const remSkateT = Math.max(0.38, 2.45 - t);
          const maxEntrySpd = Math.max(115, this.w * 0.28);
          const cruiseSpd = clamp(dist / remSkateT, 42, maxEntrySpd);
          const nx = dx / dist;
          const ny = dy / dist;
          const perpX = -ny;
          const perpY = nx;
          const weave = Math.sin(p.weavePhase) * p.weaveAmp * distFactor;
          const desVx = nx * cruiseSpd + perpX * weave + sepX;
          const desVy = ny * cruiseSpd * 0.78 + perpY * weave + sepY;
          p.vx = lerp(p.vx, desVx, Math.min(1, dt * 5.2));
          p.vy = lerp(p.vy, desVy, Math.min(1, dt * 5.2));
        } else {
          // Smooth hockey stop braking toward faceoff spot, waiting calmly for goalies behind
          const prevSpd = Math.hypot(p.vx, p.vy);
          const brake = Math.pow(0.08, dt);
          p.vx = lerp(p.vx * brake, dx * 2.1 + sepX * 0.6, Math.min(1, dt * 5.2));
          p.vy = lerp(p.vy * brake, dy * 2.1 + sepY * 0.6, Math.min(1, dt * 5.2));
          if (prevSpd > 24 && Math.random() < dt * 8) {
            ice.spawnIceSpray(p.x, p.y, 1, { vx: -p.vx * 0.3, spread: 10, life: 0.28, size: 0.95 });
          }
        }

        p.x += p.vx * dt;
        p.y = clamp(p.y + p.vy * dt, this.rinkMinY, this.rinkMaxY);
        p.dirX = dist > 18 && Math.abs(p.vx) > 5 ? (p.vx < 0 ? -1 : 1) : faceDir;
        p.stride += dt * (2.6 + Math.hypot(p.vx, p.vy) * 0.11);
        if (Math.hypot(p.x - prevX, p.y - prevY) > 0.3) {
          ice.addSkateTrail(prevX, prevY - 0.5, p.x, p.y - 0.5, 0.42, 0.74);
        }

        if (p.id === carrierId) {
          p.dribblePhase += dt * 7.5;
          const prevPx = this.puck.x;
          const prevPy = this.puck.y;
          const dribbleOffX = Math.sin(p.dribblePhase) * 2.2;
          const dribbleOffY = Math.cos(p.dribblePhase) * 1.6;
          this.puck.ownerId = carrierId;
          const targetPx = p.x + p.dirX * 9.5 + dribbleOffX;
          const targetPy = p.y - 0.5 + dribbleOffY;
          this.puck.x = lerp(this.puck.x, targetPx, Math.min(1, dt * 16));
          this.puck.y = lerp(this.puck.y, targetPy, Math.min(1, dt * 16));
          this.puck.vx = p.vx;
          this.puck.vy = p.vy;
          if (Math.hypot(this.puck.x - prevPx, this.puck.y - prevPy) > 0.25) {
            ice.addSkateTrail(prevPx, prevPy, this.puck.x, this.puck.y, 0.16, 0.5);
          }
        }
      }

      // Hand off cleanly into live play with carrier holding puck (zero jump!)
      if (t + dt >= this.carryInEnd) {
        const carrier = this.players.find((p) => p.id === carrierId);
        if (carrier) {
          this.puck.ownerId = carrierId;
          this.puck.stealLock = 0.2;
          carrier.holdTime = 0.25;
        }
      }
      return;
    }

    // 2. Exit choreography: goalies skate to mouth & push nets off-screen;
    //    exit carrier picks up & dribbles puck off while everyone weave-skates out!
    if (isCarryOut) {
      if (!this.exitStarted) {
        this.exitStarted = true;
        this.puck.stealLock = 0;
        if (this.puck.ownerId !== -1) {
          this.exitPuckCarrierId = this.puck.ownerId;
        } else {
          let bestId = 0;
          let bestDist = Infinity;
          for (const p of this.players) {
            const d = Math.hypot(p.x - this.puck.x, p.y - this.puck.y);
            if (d < bestDist) {
              bestDist = d;
              bestId = p.id;
            }
          }
          this.exitPuckCarrierId = bestId;
        }
      }

      const outElapsed = t - this.carryOutStart;
      const gripDur = 0.85;
      const g0 = this.goalies[0];
      const g1 = this.goalies[1];

      if (outElapsed < gripDur) {
        this.leftGoalX = this.leftGoalTargetX;
        this.rightGoalX = this.rightGoalTargetX;
        const gripTargets = [
          { g: g0, tx: this.leftGoalTargetX + 9.5, ty: this.rinkMidY + 1, dirX: -1 },
          { g: g1, tx: this.rightGoalTargetX - 9.5, ty: this.rinkMidY + 1, dirX: 1 },
        ];
        for (const item of gripTargets) {
          const { g } = item;
          const prevGX = g.x;
          const prevGY = g.y;
          g.x = lerp(g.x, item.tx, Math.min(1, dt * 5.2));
          g.y = lerp(g.y, item.ty, Math.min(1, dt * 5.2));
          g.vx = (g.x - prevGX) / Math.max(0.001, dt);
          g.vy = (g.y - prevGY) / Math.max(0.001, dt);
          g.dirX = item.dirX;
          g.pushingNet = outElapsed >= 0.55;
          g.stride += dt * (2.6 + Math.hypot(g.vx, g.vy) * 0.08);
          if (Math.hypot(g.x - prevGX, g.y - prevGY) > 0.25) {
            ice.addSkateTrail(prevGX, prevGY - 0.5, g.x, g.y - 0.5, 0.3, 0.68);
          }
        }
      } else {
        const u = smoothstep((outElapsed - gripDur) / Math.max(0.5, this.duration - this.carryOutStart - gripDur));
        const prevLX = this.leftGoalX;
        const prevRX = this.rightGoalX;
        this.leftGoalX = lerp(this.leftGoalTargetX, -28, u);
        this.rightGoalX = lerp(this.rightGoalTargetX, this.w + 28, u);
        const netLVx = (this.leftGoalX - prevLX) / Math.max(0.001, dt);
        const netRVx = (this.rightGoalX - prevRX) / Math.max(0.001, dt);

        const pushOuts = [
          { g: g0, x: this.leftGoalX + 9.5, dirX: -1, vx: netLVx },
          { g: g1, x: this.rightGoalX - 9.5, dirX: 1, vx: netRVx },
        ];
        for (const item of pushOuts) {
          const { g } = item;
          const prevGX = g.x;
          const prevGY = g.y;
          g.pushingNet = true;
          g.dirX = item.dirX;
          g.stride += dt * (4.2 + Math.abs(item.vx) * 0.08);
          g.x = item.x;
          g.y = this.rinkMidY + 1 + Math.sin(g.stride) * 0.7;
          g.vx = item.vx;
          g.vy = (g.y - prevGY) / Math.max(0.001, dt);
          if (Math.hypot(g.x - prevGX, g.y - prevGY) > 0.25) {
            ice.addSkateTrail(prevGX, prevGY - 1.2, g.x, g.y - 1.2, 0.28, 0.68);
            ice.addSkateTrail(prevGX, prevGY + 1.2, g.x, g.y + 1.2, 0.28, 0.68);
          }
        }
      }

      // Let loose puck coast smoothly while carrier races over to collect it
      if (this.puck.ownerId === -1) {
        this.puck.x += this.puck.vx * dt;
        this.puck.y = clamp(this.puck.y + this.puck.vy * dt, this.rinkMinY, this.rinkMaxY);
        this.puck.vx *= Math.pow(0.25, dt);
        this.puck.vy *= Math.pow(0.25, dt);
      }

      for (const p of this.players) {
        const prevX = p.x;
        const prevY = p.y;
        const isExitCarrier = p.id === this.exitPuckCarrierId;
        const needsPickup = isExitCarrier && this.puck.ownerId !== p.id;

        if (needsPickup) {
          const dx = this.puck.x - p.x;
          const dy = this.puck.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const chaseSpd = Math.min(130, Math.max(82, d * 3.0));
          p.vx = lerp(p.vx, (dx / d) * chaseSpd, Math.min(1, dt * 9));
          p.vy = lerp(p.vy, (dy / d) * chaseSpd, Math.min(1, dt * 9));
          p.x += p.vx * dt;
          p.y = clamp(p.y + p.vy * dt, this.rinkMinY, this.rinkMaxY);
          if (Math.abs(p.vx) > 3) p.dirX = p.vx < 0 ? -1 : 1;
          if (Math.hypot(this.puck.x - p.x, this.puck.y - p.y) < 13) {
            this.puck.ownerId = p.id;
          }
        } else {
          const dir = p.team === 'cream' ? -1 : 1;
          p.weavePhase += dt * p.weaveFreq;
          let sepX = 0;
          let sepY = 0;
          for (const other of this.players) {
            if (other.id === p.id) continue;
            const sdx = p.x - other.x;
            const sdy = p.y - other.y;
            const sdist = Math.hypot(sdx, sdy);
            if (sdist > 0.1 && sdist < 22) {
              sepX += (sdx / sdist) * (22 - sdist) * 2.6;
              sepY += (sdy / sdist) * (22 - sdist) * 2.6;
            }
          }
          const laneY = p.id % 2 === 0 ? this.rinkMinY + 5 : this.rinkMaxY - 5;
          const remExitT = Math.max(0.32, this.duration - t - 0.14);
          const distEdge = dir === -1 ? p.x + 28 : this.w + 28 - p.x;
          const outSpeed = isExitCarrier
            ? clamp(distEdge / remExitT, 110, 230)
            : clamp(distEdge / Math.max(0.45, remExitT), 88, 175);
          const desVx = dir * outSpeed + sepX;
          const desVy = (laneY - p.y) * 1.4 + Math.sin(p.weavePhase) * 12 + sepY;
          const steerRate = isExitCarrier ? 7.5 : 4.8;
          p.vx = lerp(p.vx, desVx, Math.min(1, dt * steerRate));
          p.vy = lerp(p.vy, desVy, Math.min(1, dt * steerRate));
          p.x += p.vx * dt;
          p.y = clamp(p.y + p.vy * dt, this.rinkMinY, this.rinkMaxY);
          p.dirX = dir;
        }

        p.stride += dt * (3.0 + Math.hypot(p.vx, p.vy) * 0.1);
        if (Math.hypot(p.x - prevX, p.y - prevY) > 0.3) {
          ice.addSkateTrail(prevX, prevY - 0.5, p.x, p.y - 0.5, 0.34, 0.72);
        }

        if (this.puck.ownerId === p.id) {
          p.dribblePhase += dt * 7.2;
          const prevPx = this.puck.x;
          const prevPy = this.puck.y;
          const targetPx = p.x + p.dirX * 9.5 + Math.sin(p.dribblePhase) * 1.8;
          const targetPy = p.y - 0.5 + Math.cos(p.dribblePhase) * 1.2;
          this.puck.x = lerp(this.puck.x, targetPx, Math.min(1, dt * 16));
          this.puck.y = lerp(this.puck.y, targetPy, Math.min(1, dt * 16));
          this.puck.vx = p.vx;
          this.puck.vy = p.vy;
          if (Math.hypot(this.puck.x - prevPx, this.puck.y - prevPy) > 0.25) {
            ice.addSkateTrail(prevPx, prevPy, this.puck.x, this.puck.y, 0.15, 0.5);
          }
        }
      }
      return;
    }

    this.leftGoalX = this.leftGoalTargetX;
    this.rightGoalX = this.rightGoalTargetX;
    const midX = (this.leftGoalX + this.rightGoalX) * 0.5;

    // ------------------------------------------------------------------------
    // Sub-phase A: Goal Celebration -> either finish calmly (first to 2) OR hand off to Goalie Serve!
    // ------------------------------------------------------------------------
    if (this.playPhase === 'goalCelebrate') {
      this.phaseTimer -= dt;
      const concedingGoalie = this.goalies.find((g) => g.team === this.concedingTeam);
      if (concedingGoalie) {
        // Conceding goalie calmly glides toward puck in net to scoop it up
        const scoopX = this.concedingTeam === 'cream' ? this.leftGoalX + 9 : this.rightGoalX - 9;
        const prevGX = concedingGoalie.x;
        const prevGY = concedingGoalie.y;
        concedingGoalie.pushingNet = false;
        concedingGoalie.x = lerp(concedingGoalie.x, scoopX, Math.min(1, dt * 3));
        concedingGoalie.y = lerp(concedingGoalie.y, clamp(this.puck.y, this.rinkMidY - 8, this.rinkMidY + 8), Math.min(1, dt * 3));
        concedingGoalie.vx = (concedingGoalie.x - prevGX) / Math.max(0.001, dt);
        concedingGoalie.vy = (concedingGoalie.y - prevGY) / Math.max(0.001, dt);
        concedingGoalie.stride += dt * (1.2 + Math.hypot(concedingGoalie.vx, concedingGoalie.vy) * 0.08);
      }

      for (const p of this.players) {
        const prevX = p.x;
        const prevY = p.y;
        if (p.team === this.scoringTeam) {
          // Winners slow-glide cheering
          p.vx *= Math.pow(0.25, dt);
          p.vy *= Math.pow(0.25, dt);
        } else {
          // Conceding team skates back toward own defensive zone ready to receive goalie's serve
          const recvX = p.team === 'cream' ? this.leftGoalX + (p.role === 'forward' ? 46 : 64) : this.rightGoalX - (p.role === 'forward' ? 46 : 64);
          const recvY = this.rinkMidY + (p.role === 'forward' ? -7 : 10);
          const dx = recvX - p.x;
          const dy = recvY - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p.vx = lerp(p.vx, (dx / d) * Math.min(34, d * 1.4), dt * 2.8);
          p.vy = lerp(p.vy, (dy / d) * Math.min(34, d * 1.4), dt * 2.8);
          if (Math.abs(p.vx) > 3) p.dirX = p.vx < 0 ? -1 : 1;
          p.stride += dt * 4.0;
        }
        p.x = clamp(p.x + p.vx * dt, this.leftGoalX + 20, this.rightGoalX - 20);
        p.y = clamp(p.y + p.vy * dt, this.rinkMinY, this.rinkMaxY);
        if (Math.hypot(p.x - prevX, p.y - prevY) > 0.35) {
          ice.addSkateTrail(prevX, prevY - 0.5, p.x, p.y - 0.5, 0.32, 0.7);
        }
      }

      if (this.phaseTimer <= 0) {
        // Max score cap = 2! If someone just hit 2 goals (or too little time remains), wrap up calmly!
        if (
          this.score.cream >= this.maxGoals ||
          this.score.teal >= this.maxGoals ||
          this.carryOutStart - this.elapsed < 4.0
        ) {
          this.scoringTeam = null;
          this.carryOutStart = this.elapsed;
          this.duration = this.elapsed + 4.0;
          return;
        }
        // Otherwise: conceding goalie retrieves puck & serves to the losing/conceding team!
        this.playPhase = 'goalieServe';
        this.phaseTimer = 1.5;
        this.servePassed = false;
        this.scoringTeam = null;
      }
      return;
    }

    // ------------------------------------------------------------------------
    // Sub-phase B: Conceding Goalie Scoops Puck Out of Net & Passes It to Losing Team!
    // ------------------------------------------------------------------------
    if (this.playPhase === 'goalieServe') {
      this.phaseTimer -= dt;
      const goalie = this.goalies.find((g) => g.team === this.concedingTeam);
      const receiver = this.players.find((p) => p.team === this.concedingTeam && p.role === 'forward');
      const gOutDir = this.concedingTeam === 'cream' ? 1 : -1;
      const creaseX = this.concedingTeam === 'cream' ? this.leftGoalX + 13 : this.rightGoalX - 13;

      // Players position naturally: conceding receiver waits in front; scoring team gives respectful half-ice space
      for (const p of this.players) {
        const prevX = p.x;
        const prevY = p.y;
        let tx = p.x;
        let ty = p.y;
        if (p.team === this.concedingTeam) {
          tx = this.concedingTeam === 'cream'
            ? this.leftGoalX + (p.role === 'forward' ? 44 : 68)
            : this.rightGoalX - (p.role === 'forward' ? 44 : 68);
          ty = this.rinkMidY + (p.role === 'forward' ? -4 : 11);
        } else {
          // Winning team backs off toward center ice
          tx = midX + (p.team === 'cream' ? -24 : 24) + (p.role === 'support' ? (p.team === 'cream' ? -18 : 18) : 0);
          ty = this.rinkMidY + (p.role === 'forward' ? -9 : 9);
        }
        const dx = tx - p.x;
        const dy = ty - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = Math.min(36, d * 1.6);
        p.vx = lerp(p.vx, (dx / d) * spd, dt * 2.8);
        p.vy = lerp(p.vy, (dy / d) * spd, dt * 2.8);
        p.x = clamp(p.x + p.vx * dt, this.leftGoalX + 22, this.rightGoalX - 22);
        p.y = clamp(p.y + p.vy * dt, this.rinkMinY, this.rinkMaxY);
        p.dirX = p.team === this.concedingTeam ? -gOutDir : gOutDir; // receiver faces goalie!
        p.stride += dt * (2.5 + Math.hypot(p.vx, p.vy) * 0.08);
        if (Math.hypot(p.x - prevX, p.y - prevY) > 0.35) {
          ice.addSkateTrail(prevX, prevY - 0.5, p.x, p.y - 0.5, 0.32, 0.7);
        }
      }

      if (!this.servePassed && goalie) {
        // First 0.75s: goalie glides out to front of crease carrying puck on stick blade
        const prevGX = goalie.x;
        const prevGY = goalie.y;
        goalie.pushingNet = false;
        goalie.x = lerp(goalie.x, creaseX, Math.min(1, dt * 4.5));
        goalie.y = lerp(goalie.y, this.rinkMidY, Math.min(1, dt * 4.5));
        goalie.vx = (goalie.x - prevGX) / Math.max(0.001, dt);
        goalie.vy = (goalie.y - prevGY) / Math.max(0.001, dt);
        goalie.stride += dt * (1.2 + Math.hypot(goalie.vx, goalie.vy) * 0.08);
        this.puck.x = lerp(this.puck.x, goalie.x + gOutDir * 7.5, Math.min(1, dt * 10));
        this.puck.y = lerp(this.puck.y, goalie.y, Math.min(1, dt * 10));

        if (this.phaseTimer <= 0.75 && receiver) {
          // Goalie serves the puck cleanly to the conceding team's forward!
          const dx = receiver.x - this.puck.x;
          const dy = receiver.y - this.puck.y;
          const d = Math.hypot(dx, dy) || 1;
          this.puck.vx = (dx / d) * 86;
          this.puck.vy = (dy / d) * 86;
          this.puck.ownerId = -1;
          this.puck.stealLock = 0.08;
          goalie.saveTimer = 0.35; // gentle stick push motion
          this.servePassed = true;
          this.serveCount += 1;
        }
      } else {
        // Puck glides cleanly from goalie to the losing team's stick!
        const prevPx = this.puck.x;
        const prevPy = this.puck.y;
        this.puck.x += this.puck.vx * dt;
        this.puck.y += this.puck.vy * dt;
        this.puck.vx *= Math.pow(0.68, dt);
        this.puck.vy *= Math.pow(0.68, dt);
        ice.addSkateTrail(prevPx, prevPy, this.puck.x, this.puck.y, 0.18, 0.55);

        if (receiver && Math.hypot(this.puck.x - receiver.x, this.puck.y - receiver.y) < 12) {
          this.puck.ownerId = receiver.id;
          receiver.holdTime = 0;
          this.playPhase = 'live';
        } else if (this.phaseTimer <= 0) {
          this.playPhase = 'live';
        }
      }
      return;
    }

    // ------------------------------------------------------------------------
    // Sub-phase C: Normal Human-Paced Live Ice Hockey Match!
    // ------------------------------------------------------------------------
    for (const g of this.goalies) {
      g.saveTimer = Math.max(0, g.saveTimer - dt);
      g.pushingNet = false;
      const prevGX = g.x;
      const prevGY = g.y;
      const targetY = clamp(this.puck.y, this.rinkMidY - 10, this.rinkMidY + 10);
      g.y = lerp(g.y, targetY, Math.min(1, dt * 2.1));
      g.x = g.team === 'cream' ? this.leftGoalX + 12 : this.rightGoalX - 12;
      g.dirX = g.team === 'cream' ? 1 : -1;
      g.vx = (g.x - prevGX) / Math.max(0.001, dt);
      g.vy = (g.y - prevGY) / Math.max(0.001, dt);
      g.stride += dt * Math.hypot(g.vx, g.vy) * 0.09;
    }

    for (const p of this.players) {
      const prevX = p.x;
      const prevY = p.y;
      p.shootTimer = Math.max(0, p.shootTimer - dt);

      const isOwner = this.puck.ownerId === p.id;
      const attackX = p.team === 'cream' ? this.rightGoalX - 30 : this.leftGoalX + 30;
      const oppGoalie = this.goalies.find((g) => g.team !== p.team);
      const teammate = this.players.find((o) => o.team === p.team && o.id !== p.id);
      let tx = this.puck.x;
      let ty = this.puck.y;

      if (isOwner) {
        p.holdTime += dt;
        tx = attackX;
        ty = this.rinkMidY + Math.sin(t * 2.2 + p.id) * Math.min(16, (this.rinkMaxY - this.rinkMinY) * 0.36);

        const distGoal = Math.abs(attackX - p.x);
        const oppClose = this.players.some(
          (o) => o.team !== p.team && Math.hypot(o.x - p.x, o.y - p.y) < 22
        );

        // Human-paced open-corner shot or cross-ice pass!
        if (distGoal < 88 && p.holdTime > 0.65) {
          const goalX = p.team === 'cream' ? this.rightGoalX - 2 : this.leftGoalX + 2;
          const goalieSide = oppGoalie ? oppGoalie.y - this.rinkMidY : 0;
          const aimCorner = goalieSide >= 0 ? -7.2 : 7.2;
          const aimJitter = randRange(-4.8, 4.8);
          const goalY = clamp(this.rinkMidY + aimCorner + aimJitter, this.rinkMidY - 12.6, this.rinkMidY + 12.6);
          const dx = goalX - this.puck.x;
          const dy = goalY - this.puck.y;
          const d = Math.hypot(dx, dy) || 1;
          this.puck.ownerId = -1;
          this.puck.stealLock = 0.28;
          const shotSpd = randRange(122, 152) * this.shotSpeedMul;
          this.puck.vx = (dx / d) * shotSpd;
          this.puck.vy = (dy / d) * shotSpd;
          p.shootTimer = 0.45;
          p.holdTime = 0;
          ice.spawnIceSpray(this.puck.x, this.puck.y, 4, { spread: 16, life: 0.34, size: 1.0 });
        } else if (
          teammate &&
          p.holdTime > 0.6 &&
          (oppClose || Math.random() < dt * 1.1) &&
          Math.random() < dt * 3.0
        ) {
          const leadX = teammate.x + teammate.vx * 0.2;
          const leadY = teammate.y + teammate.vy * 0.2;
          const dx = leadX - this.puck.x;
          const dy = leadY - this.puck.y;
          const d = Math.hypot(dx, dy) || 1;
          this.puck.ownerId = -1;
          this.puck.stealLock = 0.26;
          this.puck.vx = (dx / d) * randRange(88, 106);
          this.puck.vy = (dy / d) * randRange(88, 106);
          p.shootTimer = 0.32;
          p.holdTime = 0;
        }
      } else {
        p.holdTime = 0;
        const owner = this.players.find((o) => o.id === this.puck.ownerId);
        if (owner && owner.team === p.team) {
          tx = clamp(owner.x + (p.team === 'cream' ? 36 : -36), this.leftGoalX + 26, this.rightGoalX - 26);
          ty = owner.y > this.rinkMidY ? this.rinkMinY + 5 : this.rinkMaxY - 5;
        } else if (p.role === 'support') {
          const distPuck = Math.hypot(this.puck.x - p.x, this.puck.y - p.y);
          if (distPuck > 56) {
            tx = lerp(p.team === 'cream' ? this.leftGoalX + 40 : this.rightGoalX - 40, this.puck.x, 0.52);
            ty = lerp(this.rinkMidY, this.puck.y, 0.68);
          }
        }
      }

      let sepX = 0;
      let sepY = 0;
      for (const other of this.players) {
        if (other.id === p.id) continue;
        const dx = p.x - other.x;
        const dy = p.y - other.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1 && dist < 21) {
          sepX += (dx / dist) * (21 - dist) * 2.8;
          sepY += (dy / dist) * (21 - dist) * 2.8;
        }
      }

      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const desiredVx = (dx / dist) * p.speed + sepX;
      const desiredVy = (dy / dist) * p.speed * 0.74 + sepY;

      // Realistic ice skating inertia (smooth glide & carve, not twitchy teleportation!)
      if (Math.hypot(desiredVx - p.vx, desiredVy - p.vy) > 48 && Math.random() < dt * 3) {
        ice.spawnIceSpray(p.x, p.y, 2, { vx: -p.vx * 0.25, spread: 12, life: 0.3, size: 1.0 });
      }
      p.vx = lerp(p.vx, desiredVx, Math.min(1, dt * 2.7));
      p.vy = lerp(p.vy, desiredVy, Math.min(1, dt * 2.7));
      p.x = clamp(p.x + p.vx * dt, this.leftGoalX + 20, this.rightGoalX - 20);
      p.y = clamp(p.y + p.vy * dt, this.rinkMinY, this.rinkMaxY);

      if (Math.abs(p.vx) > 3.5) p.dirX = p.vx < 0 ? -1 : 1;
      p.stride += dt * (3.2 + Math.hypot(p.vx, p.vy) * 0.08);

      if (Math.hypot(p.x - prevX, p.y - prevY) > 0.35) {
        ice.addSkateTrail(prevX, prevY - 0.5, p.x, p.y - 0.5, 0.44, 0.74);
      }

      const puckSpd = Math.hypot(this.puck.vx, this.puck.vy);
      if (this.puck.stealLock <= 0 && puckSpd < 105) {
        const stickX = p.x + p.dirX * 9;
        const stickY = p.y - 1;
        if (Math.hypot(this.puck.x - stickX, this.puck.y - stickY) < 11) {
          if (this.puck.ownerId === -1 || (this.puck.ownerId !== p.id && Math.random() < dt * 2.4)) {
            this.puck.ownerId = p.id;
            this.puck.stealLock = 0.35;
            p.holdTime = 0;
          }
        }
      }
    }

    // Puck physics
    if (this.puck.ownerId !== -1) {
      const owner = this.players.find((p) => p.id === this.puck.ownerId);
      if (owner) {
        owner.dribblePhase = (owner.dribblePhase || 0) + dt * 6.5;
        this.puck.x = lerp(this.puck.x, owner.x + owner.dirX * 10, Math.min(1, dt * 14));
        this.puck.y = lerp(this.puck.y, owner.y - 0.5, Math.min(1, dt * 14));
        this.puck.vx = owner.vx;
        this.puck.vy = owner.vy;
      }
    } else {
      const prevPx = this.puck.x;
      const prevPy = this.puck.y;
      this.puck.x += this.puck.vx * dt;
      this.puck.y += this.puck.vy * dt;
      this.puck.vx *= Math.pow(0.62, dt);
      this.puck.vy *= Math.pow(0.62, dt);

      if (Math.hypot(this.puck.vx, this.puck.vy) > 75) {
        ice.addSkateTrail(prevPx, prevPy, this.puck.x, this.puck.y, 0.2, 0.58);
      }

      if (this.puck.y < this.rinkMinY - 3) {
        this.puck.y = this.rinkMinY - 3;
        this.puck.vy = Math.abs(this.puck.vy) * 0.84;
      } else if (this.puck.y > this.rinkMaxY + 2) {
        this.puck.y = this.rinkMaxY + 2;
        this.puck.vy = -Math.abs(this.puck.vy) * 0.84;
      }

      for (const g of this.goalies) {
        const toward = (g.team === 'cream' && this.puck.vx < -25) || (g.team === 'teal' && this.puck.vx > 25);
        if (toward && Math.abs(this.puck.x - g.x) < 6.5 && Math.abs(this.puck.y - g.y) < 7.2) {
          const saveChance = this.goalieSkill[g.team] ?? 0.42;
          if (Math.random() < saveChance) {
            g.saveTimer = 0.55;
            const juicyRebound = Math.random() < 0.45;
            this.puck.vx = -this.puck.vx * (juicyRebound ? 0.35 : 0.65);
            this.puck.vy = randRange(-52, 52);
            this.puck.stealLock = 0.16;
            ice.spawnIceSpray(g.x, g.y - 1, 5, { spread: 18, life: 0.36, size: 1.0 });
          }
        }
      }

      const dyMouth = Math.abs(this.puck.y - this.rinkMidY);
      const cleanGoal = dyMouth <= 9.8;
      const hitPost = dyMouth > 9.8 && dyMouth <= 12.6;

      if (this.puck.x <= this.leftGoalX + 4) {
        if (cleanGoal) {
          this.leftGoalShake = 1;
          ice.spawnIceSpray(this.leftGoalX + 3, this.puck.y, 6, { spread: 22, color: '#f2e4c4', life: 0.48, size: 1.1 });
          this._triggerGoal('teal', this.leftGoalX + 4);
        } else if (hitPost) {
          this.leftGoalShake = 0.5;
          this.puck.x = this.leftGoalX + 6;
          this.puck.vx = Math.abs(this.puck.vx) * 0.55;
          this.puck.vy = (this.puck.y < this.rinkMidY ? -1 : 1) * randRange(36, 62);
          ice.spawnIceSpray(this.leftGoalX + 4, this.puck.y, 4, { spread: 16, life: 0.3, size: 1.0 });
        } else {
          this.puck.x = this.leftGoalX + 6;
          this.puck.vx = Math.abs(this.puck.vx) * 0.78;
        }
      } else if (this.puck.x >= this.rightGoalX - 4) {
        if (cleanGoal) {
          this.rightGoalShake = 1;
          ice.spawnIceSpray(this.rightGoalX - 3, this.puck.y, 6, { spread: 22, color: '#f2e4c4', life: 0.48, size: 1.1 });
          this._triggerGoal('cream', this.rightGoalX - 4);
        } else if (hitPost) {
          this.rightGoalShake = 0.5;
          this.puck.x = this.rightGoalX - 6;
          this.puck.vx = -Math.abs(this.puck.vx) * 0.55;
          this.puck.vy = (this.puck.y < this.rinkMidY ? -1 : 1) * randRange(36, 62);
          ice.spawnIceSpray(this.rightGoalX - 4, this.puck.y, 4, { spread: 16, life: 0.3, size: 1.0 });
        } else {
          this.puck.x = this.rightGoalX - 6;
          this.puck.vx = -Math.abs(this.puck.vx) * 0.78;
        }
      }
    }
  }

  getRenderables() {
    const list = [];

    list.push({
      y: this.rinkMidY + 3,
      draw: (ctx, offsetY, masterAlpha) => {
        const shL = Math.sin(this.leftGoalShake * 28) * this.leftGoalShake * 2;
        drawTopDownGoalNet(ctx, this.leftGoalX, offsetY + this.rinkMidY + 8, {
          flipX: false,
          alpha: masterAlpha,
          shake: shL,
        });
      },
    });
    list.push({
      y: this.rinkMidY + 3,
      draw: (ctx, offsetY, masterAlpha) => {
        const shR = Math.sin(this.rightGoalShake * 28) * this.rightGoalShake * 2;
        drawTopDownGoalNet(ctx, this.rightGoalX, offsetY + this.rinkMidY + 8, {
          flipX: true,
          alpha: masterAlpha,
          shake: shR,
        });
      },
    });

    for (const g of this.goalies) {
      list.push({
        y: g.y,
        draw: (ctx, offsetY, masterAlpha) => {
          drawHockeyGoalie(ctx, g.x, offsetY + g.y, {
            pal: g.pal,
            dirX: g.dirX,
            alpha: masterAlpha,
            saving: g.saveTimer > 0,
            pushingNet: Boolean(g.pushingNet),
            carryingNet: Boolean(g.pushingNet),
            stride: g.stride || 0,
            speedNorm: Math.hypot(g.vx || 0, g.vy || 0) / 42,
            extraTime: this.elapsed,
          });
        },
      });
    }

    for (const p of this.players) {
      list.push({
        y: p.y,
        draw: (ctx, offsetY, masterAlpha) => {
          const cheering = this.playPhase === 'goalCelebrate' && this.scoringTeam === p.team;
          const speedNorm = Math.hypot(p.vx, p.vy) / 48;
          drawHockeySkater(ctx, p.x, offsetY + p.y, {
            pal: p.pal,
            dirX: p.dirX,
            alpha: masterAlpha,
            stride: p.stride,
            speedNorm,
            lean: clamp(0.06 + speedNorm * 0.12, 0.05, 0.2),
            shooting: p.shootTimer > 0 ? p.shootTimer / 0.45 : 0,
            cheering,
            dribbling: this.puck.ownerId === p.id,
            dribblePhase: p.dribblePhase || 0,
            extraTime: this.elapsed + p.id * 0.5,
          });
        },
      });
    }

    // Puck is ALWAYS physically present on the ice (enters on a stick, plays, exits on a stick!)
    list.push({
      y: this.puck.y + 1,
      draw: (ctx, offsetY, masterAlpha) => {
        ctx.save();
        ctx.globalAlpha *= masterAlpha;
        const px = this.puck.x;
        const py = offsetY + this.puck.y;
        ctx.fillStyle = 'rgba(54, 82, 112, 0.28)';
        ctx.beginPath();
        ctx.ellipse(px + 0.8, py + 1.0, 2.6, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f262e';
        ctx.beginPath();
        ctx.ellipse(px, py, 2.2, 1.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    });

    if (this.goalBurst) {
      const gb = this.goalBurst;
      list.push({
        y: 900,
        draw: (ctx, offsetY, masterAlpha) => {
          const u = clamp(gb.t / 1.2, 0, 1);
          ctx.save();
          ctx.globalAlpha *= (1 - u) * masterAlpha;
          const gx = gb.x;
          const gy = offsetY + gb.y - u * 10;
          ctx.fillStyle = '#d4a24e';
          ctx.beginPath();
          ctx.moveTo(gx, gy - 4.5);
          ctx.quadraticCurveTo(gx + 0.8, gy - 0.8, gx + 4.5, gy);
          ctx.quadraticCurveTo(gx + 0.8, gy + 0.8, gx, gy + 4.5);
          ctx.quadraticCurveTo(gx - 0.8, gy + 0.8, gx - 4.5, gy);
          ctx.quadraticCurveTo(gx - 0.8, gy - 0.8, gx, gy - 4.5);
          ctx.fill();
          ctx.restore();
        },
      });
    }

    return list;
  }

  isFinished() {
    return this.elapsed >= this.duration;
  }
}

function wrapAngle(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

// ============================================================================
// SCENE 4: FREE SKATING — 5 Skaters, True Push-Glide Skating Physics,
//                         Realistic Fall & Friend Help-Up (Gradual Stand-Up!),
//                         and Ultra-Smooth Refresh-Rate-Independent 5-Person "Conga Train" Exit!
// ============================================================================
class SkatingScene {
  constructor(w, h) {
    this.id = 'skating';
    this.w = w;
    this.h = h;
    this.elapsed = 0;
    this.duration = 34.0;
    this.skaters = [];

    // Rescue choreography state
    this.rescue = {
      triggered: false,
      phase: 'none', // none | falling | waitingHelper | helpingUp | thanking | done
      fallenId: -1,
      helperId: -1,
      timer: 0,
    };

    // Finale 5-skater "Conga Train" exit state (refresh-rate independent, zero stutter/flicker!)
    this.train = {
      active: false,
      exiting: false,
      dir: 1,
      order: [], // fixed smooth slot order [leader, slot1, slot2, slot3, slot4]
      path: [],  // continuous leader breadcrumbs [{x, y, dist}] (NO deadzone!)
      totalDist: 0,
      orbitPhase: 0,
      orbitDir: 1,
      allAttachedAt: -1,
      exitWaveT: 0,
      exitStartVy: 0,
      leaderSpeed: 25,
    };

    this._initSkaters();
  }

  _initSkaters() {
    const patterns = ['wideSine', 'figure8', 'wideOrbitCW', 'wideOrbitCCW', 'gentleLoop'];
    const padX = 28;
    const minY = Math.max(22, this.h * 0.28);
    const maxY = Math.max(minY + 18, this.h - 10);

    for (let i = 0; i < 5; i++) {
      const fromLeft = i % 2 === 0;
      const startX = fromLeft ? -16 - i * 14 : this.w + 16 + i * 14;
      const startY = lerp(minY + 4, maxY - 4, (i + 0.5) / 5);
      const speedMul = [0.78, 1.02, 1.15, 0.88, 0.96][i] * randRange(0.94, 1.06);

      this.skaters.push({
        id: i,
        pal: PALETTES.skaters[i],
        pattern: patterns[i],
        x: startX,
        y: startY,
        prevX: startX,
        prevY: startY,
        vx: fromLeft ? 40 : -40,
        vy: 0,
        dirX: fromLeft ? 1 : -1,
        dirCooldown: 0,
        bank: 0,
        phase: randRange(0, Math.PI * 2),
        speed: speedMul,
        baseSpeed: randRange(32, 46) * speedMul,
        stride: randRange(0, Math.PI * 2),
        handsBehind: i === 1 || i === 3,
        pushBoost: 0,
        cx: randRange(this.w * 0.26, this.w * 0.74),
        cy: (minY + maxY) * 0.5 + randRange(-6, 6),
        rx: randRange(this.w * 0.24, this.w * 0.42),
        ry: randRange(Math.max(10, (maxY - minY) * 0.32), Math.max(14, (maxY - minY) * 0.46)),
        state: 'entering', // entering | skating | fallSlide | fallenWait | gettingUp | rushHelp | helpUp | thankWave | trainLead | trainJoin | trainHold
        fallAmount: 0,
        trainSlot: -1,
        trainAttached: false,
        followDist: 0,
        attachBlend: 0,
        history: [{ x: startX, y: startY, dist: 0 }],
        histDist: 0,
        padX,
        minY,
        maxY,
      });
    }
  }

  _recordHistory(s, prevX, prevY) {
    const step = Math.hypot(s.x - prevX, s.y - prevY);
    if (step > 1e-4) {
      s.histDist += step;
      s.history.push({ x: s.x, y: s.y, dist: s.histDist });
      while (s.history.length > 2 && s.histDist - s.history[0].dist > 110) {
        s.history.shift();
      }
    }
  }

  _setDirWithHysteresis(s, desiredDir, thresholdPassed) {
    if (!thresholdPassed || desiredDir === s.dirX || s.dirCooldown > 0) return;
    s.dirX = desiredDir;
    s.dirCooldown = 0.24;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    const minY = Math.max(22, h * 0.28);
    const maxY = Math.max(minY + 18, h - 10);
    for (const s of this.skaters) {
      s.minY = minY;
      s.maxY = maxY;
      s.cx = clamp(s.cx, w * 0.2, w * 0.8);
      s.cy = clamp(s.cy, minY + 4, maxY - 4);
      s.rx = clamp(s.rx, w * 0.22, w * 0.44);
      s.ry = clamp(s.ry, 10, Math.max(14, (maxY - minY) * 0.48));
    }
  }

  _targetFor(s) {
    const t = s.phase;
    if (s.pattern === 'figure8') {
      return {
        tx: clamp(s.cx + Math.sin(t) * s.rx, s.padX, this.w - s.padX),
        ty: clamp(s.cy + Math.sin(t * 2) * s.ry * 0.85, s.minY, s.maxY),
      };
    }
    if (s.pattern === 'wideOrbitCW') {
      return {
        tx: clamp(s.cx + Math.cos(t) * s.rx, s.padX, this.w - s.padX),
        ty: clamp(s.cy + Math.sin(t) * s.ry, s.minY, s.maxY),
      };
    }
    if (s.pattern === 'wideOrbitCCW') {
      return {
        tx: clamp(s.cx + Math.cos(-t) * s.rx, s.padX, this.w - s.padX),
        ty: clamp(s.cy + Math.sin(-t) * s.ry, s.minY, s.maxY),
      };
    }
    if (s.pattern === 'gentleLoop') {
      return {
        tx: clamp(s.cx + Math.sin(t * 0.82) * s.rx * 0.9 + Math.cos(t * 1.4) * 24, s.padX, this.w - s.padX),
        ty: clamp(s.cy + Math.cos(t * 0.95) * s.ry, s.minY, s.maxY),
      };
    }
    const span = this.w - s.padX * 2;
    const u = (Math.sin(t * 0.52) + 1) * 0.5;
    return {
      tx: s.padX + u * span,
      ty: clamp(s.cy + Math.sin(t * 1.7) * s.ry, s.minY, s.maxY),
    };
  }

  _advanceGlideStroke(s, dt, ice, allowBoost = true) {
    const spd = Math.hypot(s.vx, s.vy);
    const speedNorm = clamp(spd / 48, 0, 1.25);
    const prevHalf = Math.floor(s.stride / Math.PI);
    s.stride += dt * (1.7 + speedNorm * 0.72);
    const curHalf = Math.floor(s.stride / Math.PI);

    if (allowBoost && curHalf !== prevHalf && spd > 12) {
      s.pushBoost = 1.0;
      const hx = s.vx / spd;
      const hy = s.vy / spd;
      ice.spawnIceSpray(s.x - hx * 2.5, s.y - 0.5, Math.random() < 0.55 ? 2 : 1, {
        vx: -hx * 8,
        vy: -hy * 4 - 4,
        spread: 8,
        color: '#f2f8ff',
        size: 0.85,
        life: 0.24,
      });
    }
    s.pushBoost *= Math.exp(-1.7 * dt);
  }

  _startFallAndRescue() {
    const candidates = this.skaters.filter(
      (s) => s.state === 'skating' && s.x > this.w * 0.22 && s.x < this.w * 0.78
    );
    if (candidates.length < 2) return;
    const fallen = candidates[Math.floor(Math.random() * candidates.length)];
    let helper = null;
    let bestD = Infinity;
    for (const s of this.skaters) {
      if (s.id === fallen.id || s.state !== 'skating') continue;
      const d = Math.hypot(s.x - fallen.x, s.y - fallen.y);
      if (d < bestD) {
        bestD = d;
        helper = s;
      }
    }
    if (!helper) return;

    this.rescue.triggered = true;
    this.rescue.phase = 'falling';
    this.rescue.fallenId = fallen.id;
    this.rescue.helperId = helper.id;
    this.rescue.timer = 0;

    fallen.state = 'fallSlide';
    fallen.fallAmount = 0.05;
    helper.state = 'rushHelp';
  }

  _sampleTrainPathPoint(distBehind) {
    const pts = this.train.path;
    if (pts.length === 0) return { x: this.w * 0.5, y: this.h * 0.55 };
    const targetDist = this.train.totalDist - Math.max(0, distBehind);
    if (targetDist <= pts[0].dist) {
      return { x: pts[0].x, y: pts[0].y };
    }
    const last = pts[pts.length - 1];
    if (targetDist >= last.dist) {
      return { x: last.x, y: last.y };
    }
    for (let i = pts.length - 1; i > 0; i--) {
      if (pts[i].dist >= targetDist && pts[i - 1].dist <= targetDist) {
        const span = Math.max(1e-5, pts[i].dist - pts[i - 1].dist);
        const u = clamp((targetDist - pts[i - 1].dist) / span, 0, 1);
        return {
          x: lerp(pts[i - 1].x, pts[i].x, u),
          y: lerp(pts[i - 1].y, pts[i].y, u),
        };
      }
    }
    return { x: last.x, y: last.y };
  }

  _sampleTrainPathWithTangent(distBehind) {
      const pos = this._sampleTrainPathPoint(distBehind);
    const ahead = this._sampleTrainPathPoint(Math.max(0, distBehind - 5.0));
    const behind = this._sampleTrainPathPoint(distBehind + 5.0);
    const dx = ahead.x - behind.x;
    const dy = ahead.y - behind.y;
    const len = Math.hypot(dx, dy);
    if (len > 1e-4) {
      return { x: pos.x, y: pos.y, tx: dx / len, ty: dy / len };
    }
    const leader = this.skaters[this.train.order[0]];
    const ls = leader ? Math.hypot(leader.vx, leader.vy) : 0;
    return {
      x: pos.x,
      y: pos.y,
      tx: ls > 1 ? leader.vx / ls : this.train.dir,
      ty: ls > 1 ? leader.vy / ls : 0,
    };
  }

  _startCongaTrain() {
    this.train.active = true;
    this.train.exiting = false;
    this.train.allAttachedAt = -1;
    this.train.exitWaveT = 0;

    // Pick skater closest to center midpoint as leader, keeping natural momentum
    const midX = this.w * 0.5;
    let leader = this.skaters[0];
    let bestD = Infinity;
    for (const s of this.skaters) {
      const d = Math.abs(s.x - midX);
      if (d < bestD) {
        bestD = d;
        leader = s;
      }
    }

    // Seed train.path directly from leader's REAL traversed history (smooth curve immediately!)
    // Filter out any near-stationary micro-jitter points so tangent sampling stays silky-smooth.
    this.train.path = [];
    if (leader.history.length >= 2) {
      let accDist = 0;
      for (let i = 0; i < leader.history.length; i++) {
        const pt = leader.history[i];
        if (this.train.path.length === 0) {
          this.train.path.push({ x: pt.x, y: pt.y, dist: 0 });
        } else {
          const prev = this.train.path[this.train.path.length - 1];
          const seg = Math.hypot(pt.x - prev.x, pt.y - prev.y);
          if (seg >= 0.02) {
            accDist += seg;
            this.train.path.push({ x: pt.x, y: pt.y, dist: accDist });
          }
        }
      }
      this.train.totalDist = accDist;
    } else {
      this.train.path = [{ x: leader.x, y: leader.y, dist: 0 }];
      this.train.totalDist = 0;
    }

    const midY = (leader.minY + leader.maxY) * 0.5;
    const rx = Math.min(175, this.w * 0.27);
    const cosApprox = clamp((leader.x - midX) / Math.max(1, rx), -1, 1);
    const sinApprox = leader.vy >= 0
      ? Math.sqrt(Math.max(0, 1 - cosApprox * cosApprox))
      : -Math.sqrt(Math.max(0, 1 - cosApprox * cosApprox));
    this.train.orbitPhase = Math.atan2(sinApprox, cosApprox);
    this.train.orbitDir = leader.vx >= 0 ? -1 : 1;
    if (Math.abs(leader.vx) < 6) {
      this.train.orbitDir = leader.x <= midX ? -1 : 1;
    }
    this.train.dir = leader.vx >= 0 ? 1 : -1;
    this.train.leaderSpeed = Math.max(22, Math.hypot(leader.vx, leader.vy));

    // Assign FIXED ordered slots 1..4 once by proximity to leader's rear anchor (no crowd fighting!)
    const rearRef = this._sampleTrainPathPoint(14);
    const others = this.skaters
      .filter((s) => s.id !== leader.id)
      .sort((a, b) => Math.hypot(a.x - rearRef.x, a.y - rearRef.y) - Math.hypot(b.x - rearRef.x, b.y - rearRef.y));

    this.train.order = [leader.id, ...others.map((s) => s.id)];

    const spacing = 13.6;
    leader.fallAmount = 0;
    leader.trainSlot = 0;
    leader.trainAttached = true;
    leader.followDist = 0;
    leader.attachBlend = 1;
    leader.state = 'trainLead';

    for (let i = 0; i < others.length; i++) {
      const s = others[i];
      const slot = i + 1;
      s.fallAmount = 0;
      s.trainSlot = slot;
      s.trainAttached = false;
      s.attachBlend = 0;
      // Stagger initial followDist behind the exact slot so skaters glide in calmly without overtaking
      s.followDist = slot * spacing + 16;
      s.state = 'trainJoin';
    }
    this.train.alignDir = leader.vx >= 0 ? 1 : -1;
  }

  update(dt, ice) {
    this.elapsed += dt;
    const t = this.elapsed;

    for (const s of this.skaters) {
      if (s.dirCooldown > 0) s.dirCooldown = Math.max(0, s.dirCooldown - dt);
    }

    // Trigger natural slip & friend rescue around t=7.2s
    if (!this.rescue.triggered && t >= 7.2 && !this.train.active) {
      this._startFallAndRescue();
    }

    // Begin 5-skater conga train once rescue finishes (around t=18.0s)
    if (!this.train.active && t >= 18.0 && (this.rescue.phase === 'done' || this.rescue.phase === 'none' || t >= 20.5)) {
      this._startCongaTrain();
    }

    // Update fall & gradual stand-up choreography
    if (this.rescue.triggered && this.rescue.phase !== 'done' && !this.train.active) {
      const fallen = this.skaters[this.rescue.fallenId];
      const helper = this.skaters[this.rescue.helperId];
      this.rescue.timer += dt;

      if (this.rescue.phase === 'falling') {
        const u = clamp(this.rescue.timer / 0.75, 0, 1);
        fallen.fallAmount = smoothstep(u);
        const damp = Math.exp(-2.5 * dt);
        fallen.vx *= damp;
        fallen.vy *= damp;
        const fx = fallen.x;
        const fy = fallen.y;
        fallen.x = clamp(fallen.x + fallen.vx * dt, 22, this.w - 22);
        fallen.y = clamp(fallen.y + fallen.vy * dt, fallen.minY, fallen.maxY);
        this._recordHistory(fallen, fx, fy);
        if (u < 0.5 && Math.random() < dt * 12) {
          ice.spawnIceSpray(fallen.x, fallen.y, 2, { spread: 14, life: 0.35, size: 1.0 });
        }
        if (u >= 1) {
          this.rescue.phase = 'waitingHelper';
          this.rescue.timer = 0;
          fallen.state = 'fallenWait';
        }
      } else if (this.rescue.phase === 'waitingHelper') {
        const damp = Math.exp(-3.2 * dt);
        fallen.vx *= damp;
        fallen.vy *= damp;
        fallen.fallAmount = 1;
        const sideSign = helper.x >= fallen.x ? 1 : -1;
        const stopX = clamp(fallen.x + sideSign * 16, 18, this.w - 18);
        const stopY = fallen.y + 1.5;
        const d = Math.hypot(helper.x - stopX, helper.y - stopY);
        if ((d < 6 && this.rescue.timer >= 0.85) || this.rescue.timer > 3.6) {
          this.rescue.phase = 'helpingUp';
          this.rescue.timer = 0;
          fallen.state = 'gettingUp';
          fallen.dirX = helper.x >= fallen.x ? 1 : -1;
          helper.state = 'helpUp';
          helper.dirX = -fallen.dirX;
        }
      } else if (this.rescue.phase === 'helpingUp') {
        const u = clamp(this.rescue.timer / 1.85, 0, 1);
        let fa = 1;
        if (u < 0.38) {
          fa = lerp(1.0, 0.62, smoothstep(u / 0.38));
        } else if (u < 0.52) {
          fa = lerp(0.62, 0.55, (u - 0.38) / 0.14);
        } else if (u < 0.85) {
          fa = lerp(0.55, 0.08, smoothstep((u - 0.52) / 0.33));
        } else {
          fa = lerp(0.08, 0.0, smoothstep((u - 0.85) / 0.15));
        }
        fallen.fallAmount = fa;
        const damp = Math.exp(-3.0 * dt);
        helper.vx *= damp;
        helper.vy *= damp;

        if (u >= 1) {
          this.rescue.phase = 'thanking';
          this.rescue.timer = 0;
          fallen.fallAmount = 0;
          fallen.state = 'thankWave';
          helper.state = 'thankWave';
        }
      } else if (this.rescue.phase === 'thanking') {
        if (this.rescue.timer >= 0.95) {
          this.rescue.phase = 'done';
          fallen.state = 'skating';
          helper.state = 'skating';
        }
      }
    }

    const spacing = 13.6;

    // ------------------------------------------------------------------
    // CONGA TRAIN UPDATE — strictly ordered FRONT-TO-BACK (slot 0 -> 4)!
    // ------------------------------------------------------------------
    if (this.train.active) {
      const leader = this.skaters[this.train.order[0]];
      const allAttached = this.skaters.every((s) => s.trainAttached);
      if (allAttached && this.train.allAttachedAt < 0) {
        this.train.allAttachedAt = t;
      }

      // Exit ONLY once ALL 5 skaters are attached, gliding harmoniously facing same way,
      // and have stayed linked >= 0.85s!
      const allFacingSame = this.skaters.every((s) => s.dirX === leader.dirX);
      if (
        allAttached &&
        !this.train.exiting &&
        t - this.train.allAttachedAt >= 0.85 &&
        Math.abs(leader.vx) >= 14 &&
        (allFacingSame || t - this.train.allAttachedAt >= 4.2)
      ) {
        this.train.exiting = true;
        this.train.dir = leader.vx >= 0 ? 1 : -1;
        this.train.exitWaveT = 0;
        this.train.exitStartVy = leader.vy;
      }

      // Slot 0: Leader updates first so train.path advances smoothly every single frame!
      const prevLx = leader.x;
      const prevLy = leader.y;
      const prevLvx = leader.vx;
      const midY = (leader.minY + leader.maxY) * 0.5;
      const ampY = Math.max(6, (leader.maxY - leader.minY) * 0.30);

      if (!this.train.exiting) {
        // Gentle wide horizontal path -> zero pinched turns during gathering!
        // When exiting, slot 1..4 just glide effortlessly behind along the smooth trajectory!
        const rx = Math.min(240, this.w * 0.34);
        const targetAmpY = Math.max(4, (leader.maxY - leader.minY) * 0.24);
        this.train.orbitPhase += this.train.orbitDir * dt * 0.17;
        const tx = this.w * 0.5 + Math.cos(this.train.orbitPhase) * rx;
        const ty = midY + Math.sin(this.train.orbitPhase) * targetAmpY;
        const dx = tx - leader.x;
        const dy = ty - leader.y;
        const dist = Math.hypot(dx, dy) || 1;
        const gatherSpd = 25;
        const blend = 1 - Math.exp(-2.8 * dt);
        leader.vx = lerp(leader.vx, (dx / dist) * gatherSpd, blend);
        leader.vy = lerp(leader.vy, (dy / dist) * gatherSpd, blend);
        leader.x = clamp(leader.x + leader.vx * dt, 24, this.w - 24);
        leader.y = clamp(leader.y + leader.vy * dt, leader.minY, leader.maxY);
        this._setDirWithHysteresis(leader, leader.vx < 0 ? -1 : 1, Math.abs(leader.vx) > 6.5);
      } else {
        // Zero-jump exit: vertical velocity blends smoothly from exitStartVy -> gentle sine wave!
        this.train.exitWaveT += dt;
        const exitSpeed = 42;
        const waveFade = 1 - Math.exp(-2.2 * dt);
        const waveVy = Math.sin(this.train.exitWaveT * 1.2) * ampY * 0.45;
        const targetVy = lerp(this.train.exitStartVy, waveVy, waveFade);
        leader.vx = lerp(leader.vx, this.train.dir * exitSpeed, 1 - Math.exp(-2.2 * dt));
        leader.vy = lerp(leader.vy, targetVy, 1 - Math.exp(-3.2 * dt));
        leader.x += leader.vx * dt;
        leader.y = clamp(leader.y + leader.vy * dt, leader.minY, leader.maxY);
        leader.dirX = this.train.dir; // lock facing strictly on exit!
      }

      const stepDist = Math.hypot(leader.x - prevLx, leader.y - prevLy);
      if (stepDist >= 0.02) {
        this.train.totalDist += stepDist;
        this.train.path.push({ x: leader.x, y: leader.y, dist: this.train.totalDist });
        while (this.train.path.length > 2 && this.train.totalDist - this.train.path[0].dist > 140) {
          this.train.path.shift();
        }
        const cyc = ((leader.stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const edgeOffset = cyc < Math.PI ? -0.9 : 0.9;
        ice.addSkateTrail(prevLx, prevLy - 0.5 + edgeOffset, leader.x, leader.y - 0.5 + edgeOffset, 0.46, 0.78);
      }

      const safeDt = Math.max(1e-4, dt);
      const instLeaderSpd = Math.hypot(leader.vx, leader.vy);
      this.train.leaderSpeed = lerp(this.train.leaderSpeed, instLeaderSpd, 1 - Math.exp(-10 * dt));
      const accelLx = (leader.vx - prevLvx) / safeDt;
      leader.bank = lerp(leader.bank, clamp(accelLx * 0.0014, -0.14, 0.14), 1 - Math.exp(-4.5 * dt));
      this._advanceGlideStroke(leader, dt, ice, false);

      // Slots 1..4: strictly front-to-back!
      // Key anti-stutter upgrade: pull attached cars along the EXACT smooth path behind the skater ahead,
      // and smooth velocity filter so EVERY frame has rock-solid continuous speed & zero jitter!
      for (let slot = 1; slot < this.train.order.length; slot++) {
        const s = this.skaters[this.train.order[slot]];
        const ahead = this.skaters[this.train.order[slot - 1]];
        s.prevX = s.x;
        s.prevY = s.y;
        const prevVx = s.vx;

        const targetSlotDist = slot * spacing;

        if (!s.trainAttached) {
          const desiredBehind = ahead.trainAttached ? targetSlotDist : targetSlotDist + 16;
          s.followDist = lerp(s.followDist, desiredBehind, 1 - Math.exp(-3.5 * dt));
          const { x: ax, y: ay, tx, ty } = this._sampleTrainPathWithTangent(s.followDist);
          const dx = ax - s.x;
          const dy = ay - s.y;
          const dist = Math.hypot(dx, dy);

          let dvx = tx * this.train.leaderSpeed + clamp(dx * 2.2, -34, 34);
          let dvy = ty * this.train.leaderSpeed + clamp(dy * 2.2, -34, 34);
          const dMag = Math.hypot(dvx, dvy);
          if (dMag > 52) {
            dvx = (dvx / dMag) * 52;
            dvy = (dvy / dMag) * 52;
          }
          const vBlend = 1 - Math.exp(-4.8 * dt);
          s.vx = lerp(s.vx, dvx, vBlend);
          s.vy = lerp(s.vy, dvy, vBlend);

          const maxStep = 52 * dt;
          let stepX = s.vx * dt;
          let stepY = s.vy * dt;
          const stepLen = Math.hypot(stepX, stepY);
          if (stepLen > maxStep && stepLen > 1e-4) {
            stepX = (stepX / stepLen) * maxStep;
            stepY = (stepY / stepLen) * maxStep;
          }
          s.x += stepX;
          s.y = clamp(s.y + stepY, s.minY, s.maxY);

          this._setDirWithHysteresis(s, s.vx < 0 ? -1 : 1, Math.abs(s.vx) > 6.5);
          this._advanceGlideStroke(s, dt, ice, false);

          if (dist < 3.0 && ahead.trainAttached && Math.abs(s.followDist - targetSlotDist) < 1.5) {
            s.trainAttached = true;
            s.state = 'trainHold';
            s.attachBlend = 0;
            s.followDist = targetSlotDist;
          }
        } else {
          // Pure velocity-smoothed curve tracking (gentle gains -> zero whip/oscillation on turns!)
          // Plus gentle direct speed damping when exiting so every car glides uniformly off-screen!
          s.attachBlend = Math.min(1, s.attachBlend + dt / 0.8);
          const { x: ax, y: ay, tx, ty } = this._sampleTrainPathWithTangent(targetSlotDist);
          const pullRate = 2.6 + 3.2 * s.attachBlend;
          let tvx = tx * this.train.leaderSpeed + (ax - s.x) * pullRate;
          let tvy = ty * this.train.leaderSpeed + (ay - s.y) * pullRate;
          const tMag = Math.hypot(tvx, tvy);
          const capSpd = this.train.exiting ? 56 : 50;
          if (tMag > capSpd) {
            tvx = (tvx / tMag) * capSpd;
            tvy = (tvy / tMag) * capSpd;
          }
          const vBlend = 1 - Math.exp(-(3.4 + 2.0 * s.attachBlend) * dt);
          s.vx = lerp(s.vx, tvx, vBlend);
          s.vy = lerp(s.vy, tvy, vBlend);
          s.x += s.vx * dt;
          s.y += s.vy * dt;

          if (this.train.exiting) {
            // Once a trailing skater rounds the turn onto exit heading, lock facing cleanly!
            if (tx * this.train.dir > 0.25) s.dirX = this.train.dir;
          } else {
            this._setDirWithHysteresis(s, tx >= 0 ? 1 : -1, Math.abs(tx) > 0.35);
          }

          const spdNorm = clamp(this.train.leaderSpeed / 48, 0, 1.2);
          const targetStride = leader.stride - slot * 0.42;
          s.stride += wrapAngle(targetStride - s.stride) * (1 - Math.exp(-2.5 * dt)) + dt * (1.7 + spdNorm * 0.72);
        }

        const accelX = (s.vx - prevVx) / safeDt;
        s.bank = lerp(s.bank, clamp(accelX * 0.0014, -0.14, 0.14), 1 - Math.exp(-4.5 * dt));

        if (Math.hypot(s.x - s.prevX, s.y - s.prevY) > 0.18) {
          const cyc = ((s.stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const edgeOffset = cyc < Math.PI ? -0.9 : 0.9;
          ice.addSkateTrail(s.prevX, s.prevY - 0.5 + edgeOffset, s.x, s.y - 0.5 + edgeOffset, 0.46, 0.78);
        }
      }
    } else {
      // ------------------------------------------------------------------
      // NORMAL FREE SKATING & RESCUE UPDATE
      // ------------------------------------------------------------------
      for (const s of this.skaters) {
        if (s.state === 'fallSlide' || s.state === 'fallenWait' || s.state === 'gettingUp') {
          continue;
        }

        s.prevX = s.x;
        s.prevY = s.y;
        const prevVx = s.vx;

        if (s.state === 'helpUp' || s.state === 'thankWave') {
          const damp = Math.exp(-3.0 * dt);
          s.vx *= damp;
          s.vy *= damp;
          continue;
        }

        if (s.state === 'rushHelp') {
          const fallen = this.skaters[this.rescue.fallenId];
          const sideSign = s.x >= fallen.x ? 1 : -1;
          const tx = clamp(fallen.x + sideSign * 16, 18, this.w - 18);
          const ty = fallen.y + 1.5;
          const dx = tx - s.x;
          const dy = ty - s.y;
          const d = Math.hypot(dx, dy) || 1;
          const spd = clamp(d * 1.9, 12, 48);
          const blend = 1 - Math.exp(-3.6 * dt);
          s.vx = lerp(s.vx, (dx / d) * spd, blend);
          s.vy = lerp(s.vy, (dy / d) * spd, blend);
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          this._setDirWithHysteresis(s, s.vx < 0 ? -1 : 1, Math.abs(s.vx) > 6.5);
          this._advanceGlideStroke(s, dt, ice, false);
        } else if (s.state === 'entering') {
          const { tx, ty } = this._targetFor(s);
          const dx = tx - s.x;
          const dy = ty - s.y;
          const dist = Math.hypot(dx, dy) || 1;
          const blend = 1 - Math.exp(-2.8 * dt);
          s.vx = lerp(s.vx, (dx / dist) * s.baseSpeed * 1.05, blend);
          s.vy = lerp(s.vy, (dy / dist) * s.baseSpeed * 1.05, blend);
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          this._setDirWithHysteresis(s, s.vx < 0 ? -1 : 1, Math.abs(s.vx) > 6.5);
          this._advanceGlideStroke(s, dt, ice, true);
          if ((s.x > 24 && s.x < this.w - 24 && dist < 48) || t > 2.6) {
            s.state = 'skating';
          }
        } else {
          // Free graceful push-and-glide ice skating across wide sweeping curves!
          s.phase += dt * 0.46 * s.speed;
          const { tx, ty } = this._targetFor(s);
          const dx = tx - s.x;
          const dy = ty - s.y;
          const dist = Math.hypot(dx, dy) || 1;
          const desiredSpd = Math.min(s.baseSpeed + s.pushBoost * 11, dist * 1.85 + 14);
          let tvx = (dx / dist) * desiredSpd;
          let tvy = (dy / dist) * desiredSpd;

          const cyc = ((s.stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const edgeSign = cyc < Math.PI ? -1 : 1;
          tvx += (-dy / dist) * edgeSign * 2.2;
          tvy += (dx / dist) * edgeSign * 2.2;

          if (Math.hypot(tvx - s.vx, tvy - s.vy) > 50 && Math.random() < dt * 3) {
            ice.spawnIceSpray(s.x, s.y, 2, { vx: -s.vx * 0.2, spread: 12, life: 0.3, size: 1.0 });
          }

          const blend = 1 - Math.exp(-2.4 * dt);
          s.vx = lerp(s.vx, tvx, blend);
          s.vy = lerp(s.vy, tvy, blend);
          s.x = clamp(s.x + s.vx * dt, 16, this.w - 16);
          s.y = clamp(s.y + s.vy * dt, s.minY, s.maxY);
          this._setDirWithHysteresis(s, s.vx < 0 ? -1 : 1, Math.abs(s.vx) > 6.5);
          this._advanceGlideStroke(s, dt, ice, true);
        }

        this._recordHistory(s, s.prevX, s.prevY);
        const accelX = (s.vx - prevVx) / Math.max(1e-4, dt);
        s.bank = lerp(s.bank, clamp(accelX * 0.0014, -0.16, 0.16), 1 - Math.exp(-4.5 * dt));

        if (Math.hypot(s.x - s.prevX, s.y - s.prevY) > 0.28) {
          const cyc = ((s.stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const edgeOffset = cyc < Math.PI ? -0.9 : 0.9;
          ice.addSkateTrail(s.prevX, s.prevY - 0.5 + edgeOffset, s.x, s.y - 0.5 + edgeOffset, 0.48, 0.78);
        }
      }
    }

    // Softly finish scene once ALL 5 skaters are completely off-screen
    if (this.train.exiting) {
      const dir = this.train.dir;
      const allOff = this.skaters.every((s) => (dir === 1 ? s.x > this.w + 22 : s.x < -22));
      if (allOff) {
        this.duration = this.elapsed;
      } else if (this.elapsed > this.duration - 0.5 && this.duration < 58.0) {
        this.duration += 1.0;
      }
    } else if (this.train.active && this.elapsed > this.duration - 0.5 && this.duration < 58.0) {
      this.duration += 1.0;
    }
  }

  getRenderables() {
    return this.skaters.map((s) => ({
      // Deterministic tiny z-offset inside the conga train eliminates any depth-sorting flicker!
      y: s.trainAttached ? s.y + s.trainSlot * 0.02 : s.y,
      draw: (ctx, offsetY, masterAlpha) => {
        const spd = Math.hypot(s.vx, s.vy);
        const speedNorm = spd / 48;
        const scarfLen = clamp(spd * 0.15, 2.5, 9.2);
        const sx = spd > 4 ? (-s.vx / spd) * scarfLen : -s.dirX * 3.2;
        const sy = spd > 4 ? (-s.vy / spd) * scarfLen : 0.8;

        let pose = 'skate';
        if (s.state === 'fallSlide' || s.state === 'fallenWait') pose = 'fall';
        else if (s.state === 'gettingUp') pose = 'gettingUp';
        else if (s.state === 'helpUp') pose = 'helpUp';
        else if (s.state === 'thankWave') pose = 'wave';
        else if (s.state === 'trainHold') pose = 'trainHold';

        drawMiniaturePerson(ctx, s.x, offsetY + s.y, {
          pal: s.pal,
          dirX: s.dirX,
          alpha: masterAlpha,
          pose,
          stride: s.stride,
          speedNorm,
          handsBehind: pose === 'skate' && s.handsBehind,
          lean:
            pose === 'helpUp'
              ? s.dirX * 0.18
              : pose === 'skate' || pose === 'trainHold'
              ? s.bank
              : s.bank + s.dirX * clamp(speedNorm * 0.08, 0, 0.11),
          fallAmount: s.fallAmount,
          scarfTrailX: sx,
          scarfTrailY: sy,
          scarfWave: this.elapsed * (5.2 + speedNorm * 3.2) + s.id * 1.7,
          hasSkates: true,
          extraTime: this.elapsed + s.id,
        });
      },
    }));
  }

  isFinished() {
    return this.elapsed >= this.duration;
  }
}

      return { HockeyScene, SkatingScene };
    })();

    // ---- scenes.js ----
    const __ScenesMod = (function () {
      const { HockeyScene, SkatingScene } = __PlayMod;
      const { SnowballScene } = __SnowballMod;
      const { PALETTES, drawMiniaturePerson, drawTopDownFishingTent, drawWoodenSled, drawFishingGearPack, drawVerticalIceAuger, drawMiniFish } = __SpritesMod;
// Frozen Lake Overlay - Four Complete Physically-Grounded Narrative Scenes
// - Fishing (mirrored R/L): drag sled to park -> carry tent roll & pitch -> return for stool ->
//   carry stool to hole -> drill -> sit & catch -> carry stool+fish back -> fold tent & carry back ->
//   grab tow rope & drag loaded sled off edge -> hole refreezes shut! (ZERO teleporting props)
// - Snowball Fight: 4 skaters brawl free-for-all up close while 2 cooperate to build a 3-stage
//   snowman (base -> head & twig arms -> scarf, carrot nose & knit cap); once finished they wave
//   and join in for a lively 6-person free-for-all! Truce wave -> exit -> snowman melts gently.
// - Hockey: goalies carry nets in -> unpredictable 2v2 match (open-corner snipes, cross-ice passes,
//   rebound saves, post clangs & real goals, max score 2, goalie serve!) -> goalies grip & carry nets out!
// - Skating: 5 distinct skaters with real push-glide ice skating physics -> fall & friend help-up ->
//   ultra-smooth refresh-rate-independent 5-person "conga train" hands-on-back exit (zero stutter/flicker)!
const SCENE_ORDER = ['fishing', 'snowball', 'hockey', 'skating'];
const SCENE_META = {
  fishing:  { id: 'fishing',  label: '冰钓', duration: 34.5 },
  snowball: { id: 'snowball', label: '打雪仗', duration: 35.0 },
  hockey:   { id: 'hockey',   label: '打冰球', duration: 34.5 },
  skating:  { id: 'skating',  label: '滑冰', duration: 34.0 },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

// ============================================================================
// SCENE 1: ICE FISHING — 100% Physically Grounded Step-by-Step Setup & Teardown
// ============================================================================
let nextFishingSide = 1; // +1 right, -1 left (alternates every time!)
class FishingScene {
  constructor(w, h) {
    this.id = 'fishing';
    this.w = w;
    this.h = h;
    this.elapsed = 0;
    this.duration = SCENE_META.fishing.duration;

    this.side = nextFishingSide;
    nextFishingSide = -nextFishingSide;
    this.offsetJitter = randRange(-0.04, 0.04);

    this.fisherX = 0;
    this.fisherY = 0;
    this.fisherDir = -this.side;
    this.fisherPose = 'dragSled';
    this.sledX = 0;
    this.sledY = 0;
    this.prevSledX = 0;
    this.prevSledY = 0;
    this.stride = 0;

    this.tentBuild = 0;
    this.sledLoadState = 'full'; // 'full' | 'partial' | 'empty'
    this.chairOnGround = false;
    this.holeRadius = 0;
    this.refreezeProg = 0;
    this.ripples = [];
    this.fishArc = null;
    this.caughtOnIce = 0;
    this.nextBiteAt = 17.6;
    this.pullTimer = 0;
    this._drillSprayTimer = 0;
    this._rippleTimer = 0;

    this._computeAnchors();
    this.sledX = this.edgeX + this.side * 22;
    this.sledY = this.baseY + 5;
    this.prevSledX = this.sledX;
    this.prevSledY = this.sledY;
    this.fisherX = this.sledX - this.side * 20;
    this.fisherY = this.baseY + 3;
  }

  _computeAnchors() {
    const inward = -this.side;
    const anchorRatio = this.side === 1 ? 0.77 + this.offsetJitter : 0.23 + this.offsetJitter;
    this.baseY = clamp(this.h * 0.56, 36, Math.max(40, this.h - 14));
    this.tentX = clamp(this.w * anchorRatio, 102, Math.max(106, this.w - 102));
    this.sledParkX = clamp(this.tentX + this.side * 44, 28, this.w - 28);
    this.sledGrabX = this.sledParkX + inward * 14;
    this.tentWorkX = this.tentX + inward * 12;
    this.chairX = this.tentX + inward * 26;
    this.holeX = this.tentX + inward * 44;
    this.holeY = this.baseY + 7;
    this.edgeX = this.side === 1 ? this.w + 22 : -22;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    this._computeAnchors();
  }

  update(dt, ice) {
    this.elapsed += dt;
    const t = this.elapsed;
    const inward = -this.side;
    this.prevSledX = this.sledX;
    this.prevSledY = this.sledY;
    const prevFx = this.fisherX;

    // 1 (0.0 - 3.6s): Fisher drags loaded sled directly to sledParkX & stops cleanly
    if (t < 3.6) {
      const u = smoothstep(t / 3.6);
      this.sledX = lerp(this.edgeX + this.side * 22, this.sledParkX, u);
      this.sledY = this.baseY + 5;
      this.fisherX = this.sledX + inward * 20;
      this.fisherY = this.baseY + 3;
      this.fisherDir = inward;
      this.fisherPose = 'dragSled';
      this.sledLoadState = 'full';
      this.tentBuild = 0;
      this.chairOnGround = false;

      if (Math.abs(this.sledX - this.prevSledX) > 0.2) {
        ice.addSkateTrail(this.prevSledX, this.prevSledY - 1, this.sledX, this.sledY - 1, 0.22, 0.65);
        ice.addSkateTrail(this.prevSledX, this.prevSledY + 2, this.sledX, this.sledY + 2, 0.22, 0.65);
      }
    }
    // 2 (3.6 - 4.3s): Step back beside parked sled & lift folded tent bundle
    else if (t < 4.3) {
      const u = smoothstep((t - 3.6) / 0.7);
      this.sledX = this.sledParkX;
      this.sledY = this.baseY + 5;
      this.fisherX = lerp(this.sledParkX + inward * 20, this.sledGrabX, u);
      this.fisherY = this.baseY + 3;
      this.fisherDir = this.side;
      this.fisherPose = 'walk';
      this.sledLoadState = u < 0.85 ? 'full' : 'partial';
    }
    // 3 (4.3 - 5.9s): Carry folded tent roll by hand from sled to tent spot!
    else if (t < 5.9) {
      const u = smoothstep((t - 4.3) / 1.6);
      this.sledX = this.sledParkX;
      this.sledLoadState = 'partial';
      this.fisherX = lerp(this.sledGrabX, this.tentWorkX, u);
      this.fisherY = lerp(this.baseY + 3, this.baseY + 2, u);
      this.fisherDir = inward;
      this.fisherPose = 'carryTent';
      this.tentBuild = 0;
    }
    // 4 (5.9 - 8.1s): Pitch tent hands-on at tentX until warm light turns on!
    else if (t < 8.1) {
      const u = clamp((t - 5.9) / 2.2, 0, 1);
      this.sledX = this.sledParkX;
      this.sledLoadState = 'partial';
      this.fisherX = this.tentWorkX;
      this.fisherY = this.baseY + 2;
      this.fisherDir = this.side;
      this.fisherPose = 'pitchWork';
      this.tentBuild = smoothstep(u);
    }
    // 5 (8.1 - 9.4s): Walk back empty-handed to parked sled to fetch folding stool
    else if (t < 9.4) {
      const u = smoothstep((t - 8.1) / 1.3);
      this.tentBuild = 1;
      this.sledLoadState = u < 0.9 ? 'partial' : 'empty';
      this.fisherX = lerp(this.tentWorkX, this.sledGrabX, u);
      this.fisherY = lerp(this.baseY + 2, this.baseY + 3, u);
      this.fisherDir = this.side;
      this.fisherPose = 'walk';
    }
    // 6 (9.4 - 11.2s): Carry folding stool in hands from sled to chairX & place it down!
    else if (t < 11.2) {
      const u = smoothstep((t - 9.4) / 1.8);
      this.tentBuild = 1;
      this.sledLoadState = 'empty';
      this.fisherX = lerp(this.sledGrabX, this.chairX, u);
      this.fisherY = lerp(this.baseY + 3, this.baseY + 4, u);
      this.fisherDir = inward;
      this.fisherPose = u < 0.92 ? 'carryChair' : 'walk';
      this.chairOnGround = u >= 0.92;
    }
    // 7 (11.2 - 12.0s): Walk over from chairX to holeX
    else if (t < 12.0) {
      const u = smoothstep((t - 11.2) / 0.8);
      this.tentBuild = 1;
      this.sledLoadState = 'empty';
      this.chairOnGround = true;
      this.fisherX = lerp(this.chairX, this.holeX - inward * 6, u);
      this.fisherY = lerp(this.baseY + 4, this.holeY - 4, u);
      this.fisherDir = inward;
      this.fisherPose = 'walk';
    }
    // 8 (12.0 - 15.6s): Drill ice hole vertically with hand auger!
    else if (t < 15.6) {
      this.tentBuild = 1;
      this.sledLoadState = 'empty';
      this.chairOnGround = true;
      this.fisherX = this.holeX - inward * 6;
      this.fisherY = this.holeY - 4;
      this.fisherDir = inward;
      this.fisherPose = 'drill';

      const drillU = clamp((t - 12.2) / 3.2, 0, 1);
      this.holeRadius = lerp(1.5, 9.2, drillU);
      this._drillSprayTimer -= dt;
      if (t > 12.3 && this._drillSprayTimer <= 0) {
        this._drillSprayTimer = 0.15;
        ice.spawnIceSpray(this.holeX, this.holeY - 1, 2, { vy: -14, spread: 16, size: 1.2, life: 0.36 });
      }
    }
    // 9 (15.6 - 24.4s): Walk back to stool, sit down & fish!
    else if (t < 24.4) {
      this.tentBuild = 1;
      this.sledLoadState = 'empty';
      this.holeRadius = 9.2;
      const sitWalkU = clamp((t - 15.6) / 0.65, 0, 1);
      if (sitWalkU < 1) {
        this.chairOnGround = true;
        this.fisherX = lerp(this.holeX - inward * 6, this.chairX, smoothstep(sitWalkU));
        this.fisherY = lerp(this.holeY - 4, this.baseY + 4, smoothstep(sitWalkU));
        this.fisherDir = this.side;
        this.fisherPose = 'walk';
      } else {
        this.chairOnGround = false;
        this.fisherX = this.chairX;
        this.fisherY = this.baseY + 4;
        this.fisherDir = inward;
        this.fisherPose = this.pullTimer > 0.35 ? 'pullFish' : 'sitFish';
      }

      this._rippleTimer -= dt;
      if (this._rippleTimer <= 0) {
        this._rippleTimer = this.pullTimer > 0 ? 0.25 : 1.05;
        this.ripples.push({ r: 1.8, maxR: 8.2, alpha: 0.68 });
      }

      if (t >= this.nextBiteAt && t < 23.0 && !this.fishArc) {
        this.pullTimer = 1.15;
        this.nextBiteAt = t + randRange(3.6, 4.8);
        this.fishArc = {
          t: 0,
          dur: 0.78,
          sx: this.holeX,
          sy: this.holeY - 1,
          ex: this.chairX + inward * 6,
          ey: this.baseY + 10,
        };
        ice.spawnIceSpray(this.holeX, this.holeY, 5, { vy: -20, spread: 20, color: '#e4f4ff', size: 1.3, life: 0.45 });
      }
    }
    // 10 (24.4 - 26.2s): Stand up, pack caught fish & stool, carry stool back to sled!
    else if (t < 26.2) {
      const u = smoothstep((t - 24.4) / 1.8);
      this.tentBuild = 1;
      this.chairOnGround = false;
      if (u > 0.12) this.caughtOnIce = 0;
      this.sledLoadState = u < 0.92 ? 'empty' : 'partial';
      this.fisherX = lerp(this.chairX, this.sledGrabX, u);
      this.fisherY = lerp(this.baseY + 4, this.baseY + 3, u);
      this.fisherDir = this.side;
      this.fisherPose = u < 0.92 ? 'carryChair' : 'walk';
    }
    // 11 (26.2 - 27.3s): Walk back empty-handed from sled to tent!
    else if (t < 27.3) {
      const u = smoothstep((t - 26.2) / 1.1);
      this.tentBuild = 1;
      this.sledLoadState = 'partial';
      this.fisherX = lerp(this.sledGrabX, this.tentWorkX, u);
      this.fisherY = lerp(this.baseY + 3, this.baseY + 2, u);
      this.fisherDir = inward;
      this.fisherPose = 'walk';
    }
    // 12 (27.3 - 29.0s): Hands-on fold down the tent into a neat roll!
    else if (t < 29.0) {
      const u = clamp((t - 27.3) / 1.7, 0, 1);
      this.sledLoadState = 'partial';
      this.fisherX = this.tentWorkX;
      this.fisherY = this.baseY + 2;
      this.fisherDir = this.side;
      this.fisherPose = 'pitchWork';
      this.tentBuild = 1 - smoothstep(u);
    }
    // 13 (29.0 - 30.4s): Carry folded tent roll back to sled & strap it down!
    else if (t < 30.4) {
      const u = smoothstep((t - 29.0) / 1.4);
      this.tentBuild = 0;
      this.sledLoadState = u < 0.9 ? 'partial' : 'full';
      this.fisherX = lerp(this.tentWorkX, this.sledGrabX, u);
      this.fisherY = lerp(this.baseY + 2, this.baseY + 3, u);
      this.fisherDir = this.side;
      this.fisherPose = u < 0.9 ? 'carryTent' : 'walk';
    }
    // 14 (30.4 - 31.1s): Step around to outer front of sled & pick up tow rope!
    else if (t < 31.1) {
      const u = smoothstep((t - 30.4) / 0.7);
      this.tentBuild = 0;
      this.sledLoadState = 'full';
      this.sledX = this.sledParkX;
      this.fisherX = lerp(this.sledGrabX, this.sledParkX + this.side * 18, u);
      this.fisherY = this.baseY + 3;
      this.fisherDir = this.side;
      this.fisherPose = 'walk';
    }
    // 15 (31.1 - 33.8s): Drag full sled smoothly off the edge of the ice!
    else if (t < 33.8) {
      const u = smoothstep((t - 31.1) / 2.7);
      this.tentBuild = 0;
      this.sledLoadState = 'full';
      this.sledX = lerp(this.sledParkX, this.edgeX + this.side * 8, u);
      this.sledY = this.baseY + 5;
      this.fisherX = this.sledX + this.side * 18;
      this.fisherY = this.baseY + 3;
      this.fisherDir = this.side;
      this.fisherPose = 'dragSled';

      if (Math.abs(this.sledX - this.prevSledX) > 0.2) {
        ice.addSkateTrail(this.prevSledX, this.prevSledY - 1, this.sledX, this.sledY - 1, 0.2, 0.65);
        ice.addSkateTrail(this.prevSledX, this.prevSledY + 2, this.sledX, this.sledY + 2, 0.2, 0.65);
      }
    }
    // 16 (33.8 - 34.5s): Final quiet moments as ice hole completes refreezing shut
    else {
      this.fisherX = this.edgeX + this.side * 28;
      this.sledX = this.edgeX + this.side * 10;
    }

    const moved = Math.abs(this.fisherX - prevFx);
    if (moved > 0.08) {
      this.stride += dt * (4.5 + (moved / Math.max(0.008, dt)) * 0.12);
    }

    if (t >= 30.5) {
      this.refreezeProg = clamp((t - 30.5) / 3.8, 0, 1);
    }

    if (this.pullTimer > 0) this.pullTimer = Math.max(0, this.pullTimer - dt);
    if (this.fishArc) {
      this.fishArc.t += dt;
      if (this.fishArc.t >= this.fishArc.dur) {
        this.fishArc = null;
        this.caughtOnIce = Math.min(2, this.caughtOnIce + 1);
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += dt * 6.5;
      rp.alpha -= dt * 0.75;
      if (rp.alpha <= 0 || rp.r >= rp.maxR) this.ripples.splice(i, 1);
    }
  }

  getRenderables() {
    const t = this.elapsed;
    const inward = -this.side;
    const flicker = 0.9 + Math.sin(t * 8.5) * 0.1;
    const list = [];

    if (this.holeRadius > 1.2 && this.refreezeProg < 0.99) {
      list.push({
        y: -10,
        draw: (ctx, offsetY, masterAlpha) => {
          const hx = this.holeX;
          const hy = offsetY + this.holeY;
          const r = this.holeRadius;
          const fadeOut = this.refreezeProg > 0.72 ? 1 - (this.refreezeProg - 0.72) / 0.28 : 1;

          ctx.save();
          ctx.globalAlpha *= masterAlpha * fadeOut;

          ctx.fillStyle = 'rgba(247, 252, 255, 0.94)';
          ctx.strokeStyle = 'rgba(136, 178, 222, 0.74)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.ellipse(hx, hy, r + 3.8, (r + 3.8) * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const openR = r * (1 - this.refreezeProg * 0.92);
          if (openR > 0.8) {
            const wg = ctx.createRadialGradient(hx - 1.5, hy - 1, 0.5, hx, hy, openR);
            wg.addColorStop(0, '#132f4f');
            wg.addColorStop(0.7, '#224f78');
            wg.addColorStop(1, '#689cc7');
            ctx.fillStyle = wg;
            ctx.beginPath();
            ctx.ellipse(hx, hy, openR * 0.86, openR * 0.62, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          if (this.refreezeProg > 0.02) {
            ctx.strokeStyle = `rgba(176, 214, 245, ${0.75 * (1 - this.refreezeProg * 0.4)})`;
            ctx.lineWidth = 0.75;
            for (let k = 0; k < 6; k++) {
              const ang = (k / 6) * Math.PI * 2 + 0.2;
              const rx = Math.cos(ang) * r * 0.88;
              const ry = Math.sin(ang) * r * 0.62;
              ctx.beginPath();
              ctx.moveTo(hx + rx, hy + ry);
              ctx.lineTo(hx + rx * (1 - this.refreezeProg), hy + ry * (1 - this.refreezeProg));
              ctx.stroke();
            }
          }

          for (const rp of this.ripples) {
            ctx.strokeStyle = `rgba(210, 238, 255, ${rp.alpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.ellipse(hx, hy, rp.r * 0.84, rp.r * 0.56, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        },
      });
    }

    if (this.caughtOnIce > 0) {
      list.push({
        y: this.baseY + 9,
        draw: (ctx, offsetY, masterAlpha) => {
          for (let i = 0; i < this.caughtOnIce; i++) {
            drawMiniFish(ctx, this.chairX + inward * (5 + i * 5), offsetY + this.baseY + 10 + i * 2, {
              rotation: 0.25 - i * 0.4,
              alpha: masterAlpha,
            });
          }
        },
      });
    }

    if (this.tentBuild > 0.03) {
      list.push({
        y: this.baseY,
        draw: (ctx, offsetY, masterAlpha) => {
          drawTopDownFishingTent(ctx, this.tentX, offsetY + this.baseY, {
            alpha: masterAlpha,
            buildProgress: this.tentBuild,
            flicker,
          });
        },
      });
    }

    if (this.chairOnGround) {
      list.push({
        y: this.baseY + 3,
        draw: (ctx, offsetY, masterAlpha) => {
          drawFishingGearPack(ctx, this.chairX, offsetY + this.baseY + 4, { alpha: masterAlpha });
        },
      });
    }

    if (t < 33.9) {
      list.push({
        y: this.sledY,
        draw: (ctx, offsetY, masterAlpha) => {
          const dragging = this.fisherPose === 'dragSled';
          if (dragging) {
            ctx.save();
            ctx.globalAlpha *= masterAlpha * 0.74;
            ctx.strokeStyle = '#5c5247';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(this.fisherX, offsetY + this.fisherY - 6);
            ctx.lineTo(this.sledX, offsetY + this.sledY - 2);
            ctx.stroke();
            ctx.restore();
          }
          drawWoodenSled(ctx, this.sledX, offsetY + this.sledY, {
            alpha: masterAlpha,
            loadState: this.sledLoadState,
          });
        },
      });
    }

    if (t < 33.9) {
      list.push({
        y: this.fisherY + 1,
        draw: (ctx, offsetY, masterAlpha) => {
          const drilling = this.fisherPose === 'drill';
          const sitting = this.fisherPose === 'sitFish' || this.fisherPose === 'pullFish';
          const pulling = this.fisherPose === 'pullFish';

          drawMiniaturePerson(ctx, this.fisherX, offsetY + this.fisherY, {
            pal: PALETTES.fisher,
            dirX: this.fisherDir,
            alpha: masterAlpha,
            pose: this.fisherPose,
            stride: this.stride,
            speedNorm: this.fisherPose === 'dragSled' ? 0.65 : 0.45,
            lean: this.fisherPose === 'dragSled' ? this.fisherDir * 0.1 : 0,
            hasSkates: false,
            extraTime: t,
          });

          if (drilling) {
            drawVerticalIceAuger(ctx, this.holeX, offsetY + this.holeY, {
              spinPhase: t * 3.4,
              alpha: masterAlpha,
            });
          }

          if (sitting) {
            ctx.save();
            ctx.globalAlpha *= masterAlpha;
            const handX = this.fisherX + inward * 4.5;
            const handY = offsetY + this.fisherY - (pulling ? 10.5 : 7.5);
            const tipX = this.holeX - inward * 1.5;
            const tipY = offsetY + this.fisherY - (pulling ? 17 : 12 + Math.sin(t * 3.0) * 0.8);

            ctx.strokeStyle = '#5c4e40';
            ctx.lineWidth = 1.05;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(handX, handY);
            ctx.quadraticCurveTo((handX + tipX) * 0.5, handY - (pulling ? 7 : 4), tipX, tipY);
            ctx.stroke();

            if (!this.fishArc) {
              const bx = this.holeX + Math.sin(t * 3.2) * 0.9;
              const by = offsetY + this.holeY + (pulling ? -2 : Math.sin(t * 4.0) * 1.0);
              ctx.strokeStyle = 'rgba(198, 224, 245, 0.82)';
              ctx.lineWidth = 0.65;
              ctx.beginPath();
              ctx.moveTo(tipX, tipY);
              ctx.lineTo(bx, by);
              ctx.stroke();

              ctx.fillStyle = '#b54c46';
              ctx.beginPath();
              ctx.arc(bx, by - 0.8, 1.3, 0, Math.PI * 2);
              ctx.fill();
            } else {
              const u = clamp(this.fishArc.t / this.fishArc.dur, 0, 1);
              const px = lerp(this.fishArc.sx, this.fishArc.ex, u);
              const py = offsetY + lerp(this.fishArc.sy, this.fishArc.ey, u) - Math.sin(u * Math.PI) * 22;
              drawMiniFish(ctx, px, py, { rotation: (u - 0.5) * 2.1, alpha: 1 });
            }
            ctx.restore();
          }
        },
      });
    }

    return list;
  }

  isFinished() {
    return this.elapsed >= this.duration;
  }
}
function createScene(sceneId, width, height) {
  switch (sceneId) {
    case 'fishing':
      return new FishingScene(width, height);
    case 'snowball':
      return new SnowballScene(width, height);
    case 'hockey':
      return new HockeyScene(width, height);
    case 'skating':
    default:
      return new SkatingScene(width, height);
  }
}

      return { HockeyScene, SkatingScene, SnowballScene, SCENE_ORDER, SCENE_META, FishingScene, createScene };
    })();

    const { IceSurface, drawSuperellipseRectPath } = __IceMod;
    const { SCENE_ORDER, SCENE_META, createScene } = __ScenesMod;

    function parseCornerShapeK(cs) {
      const raw = (cs.getPropertyValue('corner-shape') || '').trim().toLowerCase();
      if (!raw || raw === 'round') return 1;
      if (raw === 'squircle') return 2;
      if (raw === 'bevel') return 0;
      const m = raw.match(/superellipse(s*([+-]?d*.?d+)s*)/);
      if (m) {
        const val = parseFloat(m[1]);
        if (Number.isFinite(val)) return val;
      }
      return 1;
    }

    function parseRadii(cs) {
      return [
        parseFloat(cs.borderTopLeftRadius) || 0,
        parseFloat(cs.borderTopRightRadius) || 0,
        parseFloat(cs.borderBottomRightRadius) || 0,
        parseFloat(cs.borderBottomLeftRadius) || 0,
      ];
    }

    function getIceFrameShadow(theme) {
      return theme === 'dark'
        ? 'inset 0 0 0 1.25px rgba(176, 220, 255, 0.54), inset 0 0 0 2.3px rgba(255, 255, 255, 0.28), 0 0 0 0.5px rgba(176, 220, 255, 0.30)'
        : 'inset 0 0 0 1.25px rgba(136, 188, 238, 0.78), inset 0 0 0 2.3px rgba(255, 255, 255, 0.56), 0 0 0 0.5px rgba(136, 188, 238, 0.44)';
    }

    // ------------------------------------------------------------------------
    // Persistent Settings Store (localStorage, instant live propagation)
    // ------------------------------------------------------------------------
    const DEFAULT_SETTINGS = Object.freeze({
      idleDelaySec: 3.5,
      initialScene: 'fishing',
      autoCycle: true,
      restBetweenSec: 1.8,
      opacity: 1.0,
      freezeWhenFocused: true,
      showCloseButton: true,
    });

    function clampNum(val, min, max, fallback) {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, n));
    }

    function normalizeSettings(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      const scene = SCENE_ORDER.includes(src.initialScene) ? src.initialScene : DEFAULT_SETTINGS.initialScene;
      return {
        idleDelaySec: Math.round(clampNum(src.idleDelaySec, 1.0, 30.0, DEFAULT_SETTINGS.idleDelaySec) * 2) / 2,
        initialScene: scene,
        autoCycle: typeof src.autoCycle === 'boolean' ? src.autoCycle : DEFAULT_SETTINGS.autoCycle,
        restBetweenSec: Math.round(clampNum(src.restBetweenSec, 0.0, 5.0, DEFAULT_SETTINGS.restBetweenSec) * 5) / 5,
        opacity: Math.round(clampNum(src.opacity, 0.4, 1.0, DEFAULT_SETTINGS.opacity) * 20) / 20,
        freezeWhenFocused: typeof src.freezeWhenFocused === 'boolean' ? src.freezeWhenFocused : DEFAULT_SETTINGS.freezeWhenFocused,
        showCloseButton: typeof src.showCloseButton === 'boolean' ? src.showCloseButton : DEFAULT_SETTINGS.showCloseButton,
      };
    }

    function loadSettings() {
      try {
        const text = window.localStorage.getItem(STORAGE_KEY);
        if (!text) return { ...DEFAULT_SETTINGS };
        return normalizeSettings(JSON.parse(text));
      } catch (_err) {
        return { ...DEFAULT_SETTINGS };
      }
    }

    function saveSettings(settings) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch (_err) {
        // Ignore storage quota or sandbox errors
      }
    }

    const SettingsStore = (function () {
      let current = loadSettings();
      const listeners = new Set();

      const notify = (prev) => {
        for (const fn of [...listeners]) {
          try {
            fn(current, prev);
          } catch (_err) {}
        }
      };

      return {
        get: () => ({ ...current }),
        update: (patch) => {
          const prev = current;
          current = normalizeSettings({ ...current, ...(patch || {}) });
          saveSettings(current);
          notify(prev);
          return { ...current };
        },
        reset: () => {
          const prev = current;
          current = { ...DEFAULT_SETTINGS };
          saveSettings(current);
          notify(prev);
          return { ...current };
        },
        subscribe: (fn) => {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
      };
    })();

    // ------------------------------------------------------------------------
    // DSH Composer Adapter — mounts non-invasively inside [data-composer-card]
    // ------------------------------------------------------------------------
    class DshFrozenLakeOverlay {
      constructor(cardEl, options = {}) {
        this.cardEl = cardEl;
        this.theme = options.theme === 'dark' ? 'dark' : 'light';
        this.reducedMotion = Boolean(options.reducedMotion);

        const cfg = normalizeSettings(options.settings || SettingsStore.get());
        this.idleDelayMs = cfg.idleDelaySec * 1000;
        this.restBetweenSec = cfg.restBetweenSec;
        this.autoCycle = cfg.autoCycle;
        this.opacity = cfg.opacity;
        this.freezeWhenFocused = cfg.freezeWhenFocused;
        this.showCloseButton = cfg.showCloseButton;
        this.initialScene = cfg.initialScene;

        this.state = 'melted'; // melted | freezing | resting | active | melting
        this.freezeMode = 'full'; // full | quick
        this.pausedByHover = false;
        this.pausedState = null; // active | resting | null
        this._preserveSceneOnMelt = false;
        this.freezeProgress = 0;
        this.restTimer = 0;
        this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
        this.scene = null;
        this.ice = new IceSurface();

        this.isHovered = false;
        this.dismissedUntilLeave = false;
        this.lastActivityAt = performance.now();
        this._idleTimer = 0;
        this._rafId = 0;
        this._lastTs = 0;
        this._width = 0;
        this._height = 0;
        this._dpr = 1;
        this._radii = [20, 20, 20, 20];
        this._cornerShapeK = 1;
        this._destroyed = false;
        this._origPosition = '';
        this._changedPosition = false;
        this._pointerX = -9999;
        this._pointerY = -9999;

        this._buildDOM();
        this._bindEvents();
        this._measure();
        this._scheduleIdleCheck();
      }

      _buildDOM() {
        ensureBlurStyle();
        const computed = window.getComputedStyle(this.cardEl);
        if (computed.position === 'static') {
          this._origPosition = this.cardEl.style.position;
          this.cardEl.style.position = 'relative';
          this._changedPosition = true;
        }

        this.root = document.createElement('div');
        this.root.className = 'dsh-frozen-lake-root';
        this.root.setAttribute('aria-hidden', 'true');
        this.root.setAttribute('data-dsh-plugin', 'frozen-lake');
        Object.assign(this.root.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          pointerEvents: 'none',
          overflow: 'visible',
          zIndex: '4',
        });

        this.iceShell = document.createElement('div');
        this.iceShell.className = 'dsh-frozen-lake-shell';
        Object.assign(this.iceShell.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          overflow: 'hidden',
          pointerEvents: 'none',
        });

        this.backdrop = document.createElement('div');
        this.backdrop.className = 'dsh-frozen-lake-backdrop';
        Object.assign(this.backdrop.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          pointerEvents: 'none',
          opacity: '0',
          background: this.theme === 'dark' ? 'rgba(130, 188, 238, 0.08)' : 'rgba(226, 243, 255, 0.16)',
        });

        this.iceCanvas = document.createElement('canvas');
        this.iceCanvas.className = 'dsh-frozen-lake-ice-canvas';
        Object.assign(this.iceCanvas.style, {
          position: 'absolute',
          inset: '0',
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          display: 'block',
        });
        this.iceCtx = this.iceCanvas.getContext('2d');
        this.canvas = this.iceCanvas;

        this.iceShell.appendChild(this.backdrop);
        this.iceShell.appendChild(this.iceCanvas);

        this.iceFrame = document.createElement('div');
        this.iceFrame.className = 'dsh-frozen-lake-frame';
        Object.assign(this.iceFrame.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          boxSizing: 'border-box',
          pointerEvents: 'none',
          opacity: '0',
          boxShadow: getIceFrameShadow(this.theme),
        });

        this.sceneCanvas = document.createElement('canvas');
        this.sceneCanvas.className = 'dsh-frozen-lake-scene-canvas';
        Object.assign(this.sceneCanvas.style, {
          position: 'absolute',
          left: '0',
          top: '-' + SKY_OVERFLOW + 'px',
          width: '100%',
          height: 'calc(100% + ' + SKY_OVERFLOW + 'px)',
          pointerEvents: 'none',
          display: 'block',
        });
        this.sceneCtx = this.sceneCanvas.getContext('2d');

        // Dismiss button carries data-composer-overlay so InputBar.onCardMouseDown skips caret stealing
        this.closeBtn = document.createElement('button');
        this.closeBtn.type = 'button';
        this.closeBtn.title = '融化冰面';
        this.closeBtn.setAttribute('data-composer-overlay', '');
        this.closeBtn.textContent = '×';
        Object.assign(this.closeBtn.style, {
          position: 'absolute',
          top: '9px',
          right: '11px',
          width: '18px',
          height: '18px',
          borderRadius: '999px',
          border: '1px solid rgba(128, 166, 204, 0.34)',
          background: this.theme === 'dark' ? 'rgba(30, 46, 66, 0.56)' : 'rgba(255, 255, 255, 0.42)',
          color: this.theme === 'dark' ? '#cce4fa' : '#526c88',
          fontSize: '12px',
          lineHeight: '16px',
          textAlign: 'center',
          padding: '0',
          cursor: 'pointer',
          pointerEvents: 'none',
          opacity: '0',
          transition: 'opacity 160ms ease',
        });
        this.closeBtn.style.setProperty('corner-shape', 'round');
        this.closeBtn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
        });
        this.closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.dismissedUntilLeave = true;
          this.meltNow(false);
        });

        this.root.appendChild(this.iceShell);
        this.root.appendChild(this.iceFrame);
        this.root.appendChild(this.sceneCanvas);
        this.root.appendChild(this.closeBtn);
        this.cardEl.appendChild(this.root);
      }

      _hasInputFocus() {
        const active = document.activeElement;
        return Boolean(active && this.cardEl.contains(active) && active !== this.closeBtn);
      }

      _bindEvents() {
        this._onPointerEnter = () => {
          this.isHovered = true;
          this.lastActivityAt = performance.now();
          if (this.state === 'active' || this.state === 'resting' || this.state === 'freezing') {
            this.pauseForHover();
          }
        };
        this._onPointerLeave = () => {
          this.isHovered = false;
          this.dismissedUntilLeave = false;
          this.lastActivityAt = performance.now();
          this._scheduleIdleCheck();
        };
        this._onFocusIn = () => {
          if (!this.freezeWhenFocused) {
            this.lastActivityAt = performance.now();
            this.meltNow(false);
          }
        };
        this._onFocusOut = () => {
          if (!this.freezeWhenFocused) {
            this.lastActivityAt = performance.now();
            this._scheduleIdleCheck();
          }
        };
        this._onPointerDown = () => {
          this.lastActivityAt = performance.now();
          if (this.state === 'active' || this.state === 'resting' || this.state === 'freezing') {
            this.pauseForHover();
          } else {
            this._scheduleIdleCheck();
          }
        };
        this._onContentActivity = (e) => {
          if (e && e.type === 'keydown') {
            const k = e.key;
            if (k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta' || k === 'CapsLock') {
              return;
            }
          }
          this.lastActivityAt = performance.now();
          this.meltNow(false);
        };
        this._onWindowPointerMove = (e) => {
          this._pointerX = e.clientX;
          this._pointerY = e.clientY;
          if (!this.isHovered && (this.state === 'active' || this.state === 'resting' || this.state === 'freezing')) {
            const rect = this.cardEl.getBoundingClientRect();
            if (
              e.clientX >= rect.left &&
              e.clientX <= rect.right &&
              e.clientY >= rect.top &&
              e.clientY <= rect.bottom
            ) {
              this.isHovered = true;
              this.lastActivityAt = performance.now();
              this.pauseForHover();
            }
          }
        };
        this._onVisibility = () => {
          if (document.hidden) {
            this._stopLoop();
            this._clearIdleTimer();
          } else if (this.state !== 'melted') {
            this._lastTs = performance.now();
            this._startLoop();
          } else {
            this._scheduleIdleCheck();
          }
        };

        this.cardEl.addEventListener('pointerenter', this._onPointerEnter, { passive: true });
        this.cardEl.addEventListener('pointerleave', this._onPointerLeave, { passive: true });
        this.cardEl.addEventListener('focusin', this._onFocusIn, { passive: true });
        this.cardEl.addEventListener('focusout', this._onFocusOut, { passive: true });
        this.cardEl.addEventListener('pointerdown', this._onPointerDown, { capture: true, passive: true });
        this.cardEl.addEventListener('keydown', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('beforeinput', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('input', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('compositionstart', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('paste', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('drop', this._onContentActivity, { capture: true, passive: true });
        window.addEventListener('pointermove', this._onWindowPointerMove, { capture: true, passive: true });
        this._onWindowResize = () => this._measure();
        window.addEventListener('resize', this._onWindowResize, { passive: true });
        document.addEventListener('visibilitychange', this._onVisibility);

        this._ro = new ResizeObserver(() => this._measure());
        this._ro.observe(this.cardEl);

        this._mo = new MutationObserver(() => {
          if (this._destroyed) return;
          if (this._hasBlockingContent()) {
            this.meltNow(false);
          } else if (this.state === 'melted' && !this._idleTimer) {
            this._scheduleIdleCheck();
          }
        });
        this._mo.observe(this.cardEl, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['data-composer-chip', 'data-composer-command', 'data-composer-quote', 'data-composer-composing', 'data-composer-placeholder', 'style', 'class', 'hidden'],
        });
      }

      applySettings(nextRaw, prevRaw) {
        const next = normalizeSettings(nextRaw);
        const prev = normalizeSettings(prevRaw || {
          idleDelaySec: this.idleDelayMs / 1000,
          initialScene: this.initialScene,
          autoCycle: this.autoCycle,
          restBetweenSec: this.restBetweenSec,
          opacity: this.opacity,
          freezeWhenFocused: this.freezeWhenFocused,
          showCloseButton: this.showCloseButton,
        });

        this.idleDelayMs = next.idleDelaySec * 1000;
        this.restBetweenSec = next.restBetweenSec;
        this.autoCycle = next.autoCycle;
        this.opacity = next.opacity;
        this.freezeWhenFocused = next.freezeWhenFocused;
        this.showCloseButton = next.showCloseButton;

        if (next.initialScene !== prev.initialScene) {
          this.initialScene = next.initialScene;
          this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(next.initialScene));
          if (this.state === 'active' || this.state === 'freezing' || this.state === 'resting') {
            this.ice.clearTrails();
            this.restTimer = 0;
            this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            if (this.state === 'resting') this.state = 'active';
          } else if (this.pausedByHover) {
            this.pausedByHover = false;
            this.pausedState = null;
            this._preserveSceneOnMelt = false;
            this.scene = null;
            this.ice.clearTrails();
          }
        }

        if (!this.freezeWhenFocused && this._hasInputFocus()) {
          this.meltNow(false);
        } else if (this.state === 'melted' && next.idleDelaySec !== prev.idleDelaySec) {
          this._scheduleIdleCheck();
        } else if (this.state === 'melted' && next.freezeWhenFocused && !prev.freezeWhenFocused) {
          this.lastActivityAt = performance.now();
          this._scheduleIdleCheck();
        }

        this._render();
      }

      _isPointerInsideCard() {
        if (this.isHovered) return true;
        const rect = this.cardEl.getBoundingClientRect();
        return (
          this._pointerX >= rect.left &&
          this._pointerX <= rect.right &&
          this._pointerY >= rect.top &&
          this._pointerY <= rect.bottom
        );
      }

      _hasBlockingContent() {
        if (this._destroyed || this.reducedMotion || document.hidden || this.dismissedUntilLeave) return true;
        if (!this.cardEl.isConnected) return true;
        if (!this.freezeWhenFocused && this._hasInputFocus()) return true;

        const rect = this.cardEl.getBoundingClientRect();
        if (rect.width < MIN_CARD_WIDTH || rect.height < MIN_CARD_HEIGHT) return true;

        const inputEl = this.cardEl.querySelector('[data-composer-input]');
        if (inputEl) {
          const text = (inputEl.textContent || '').replace(/[\u200B\uFEFF\s]+/g, '');
          if (text.length > 0) return true;
          const isTrigger = this.cardEl.querySelector('[data-composer-input][aria-haspopup="menu"]');
          if (!isTrigger && !this.cardEl.querySelector('[data-composer-placeholder]')) {
            return true;
          }
        }

        if (
          this.cardEl.querySelector(
            '[data-composer-chip], [data-composer-command], [data-composer-quote], [data-composer-text-ref], [data-composer-composing]'
          )
        ) {
          return true;
        }

        const overlays = this.cardEl.querySelectorAll('[data-composer-overlay]');
        for (let i = 0; i < overlays.length; i++) {
          const ov = overlays[i];
          if (ov === this.closeBtn) continue;
          const children = ov.children;
          for (let j = 0; j < children.length; j++) {
            const r = children[j].getBoundingClientRect();
            if (r.height > 2 && r.width > 2) return true;
          }
        }

        if (this.cardEl.querySelector('img, [data-attachment-id]')) {
          return true;
        }

        return false;
      }

      _isBusy() {
        return this._hasBlockingContent() || this._isPointerInsideCard();
      }

      _measure() {
        const rect = this.cardEl.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        const cs = window.getComputedStyle(this.cardEl);

        const bt = parseFloat(cs.borderTopWidth) || 0;
        const br = parseFloat(cs.borderRightWidth) || 0;
        const bb = parseFloat(cs.borderBottomWidth) || 0;
        const bl = parseFloat(cs.borderLeftWidth) || 0;
        this.root.style.top = (-bt) + 'px';
        this.root.style.right = (-br) + 'px';
        this.root.style.bottom = (-bb) + 'px';
        this.root.style.left = (-bl) + 'px';

        const rTL = cs.borderTopLeftRadius;
        const rTR = cs.borderTopRightRadius;
        const rBR = cs.borderBottomRightRadius;
        const rBL = cs.borderBottomLeftRadius;
        const cornerShape = (cs.getPropertyValue('corner-shape') || '').trim();
        const syncLayers = [this.root, this.iceShell, this.backdrop, this.iceFrame];
        for (let i = 0; i < syncLayers.length; i++) {
          const el = syncLayers[i];
          el.style.borderTopLeftRadius = rTL;
          el.style.borderTopRightRadius = rTR;
          el.style.borderBottomRightRadius = rBR;
          el.style.borderBottomLeftRadius = rBL;
          if (cornerShape) {
            el.style.setProperty('corner-shape', cornerShape);
          }
        }

        const radii = parseRadii(cs);
        const cornerShapeK = parseCornerShapeK(cs);

        this._width = w;
        this._height = h;
        this._dpr = dpr;
        this._radii = radii;
        this._cornerShapeK = cornerShapeK;

        if (w <= 0 || h <= 0) return;

        const pxW = Math.max(1, Math.round(w * dpr));
        const pxIceH = Math.max(1, Math.round(h * dpr));
        this.iceCanvas.width = pxW;
        this.iceCanvas.height = pxIceH;
        this.iceCtx.setTransform(pxW / w, 0, 0, pxIceH / h, 0, 0);

        const totalSceneH = h + SKY_OVERFLOW;
        const pxSceneH = Math.max(1, Math.round(totalSceneH * dpr));
        this.sceneCanvas.width = pxW;
        this.sceneCanvas.height = pxSceneH;
        this.sceneCtx.setTransform(pxW / w, 0, 0, pxSceneH / totalSceneH, 0, 0);

        this.ice.resize(w, h, radii, this.theme, null, {
          dpr,
          fullBleed: true,
          cornerShapeK,
        });
        if (this.scene) this.scene.resize(w, h);
        this._render();
      }

      _clearIdleTimer() {
        if (this._idleTimer) {
          window.clearTimeout(this._idleTimer);
          this._idleTimer = 0;
        }
      }

      _scheduleIdleCheck() {
        this._clearIdleTimer();
        if (this._destroyed || this.reducedMotion || document.hidden) return;
        const canResumePaused = this.pausedByHover && (Boolean(this.scene) || this.pausedState === 'resting');
        const targetDelayMs = canResumePaused ? HOVER_RESUME_DELAY_MS : this.idleDelayMs;
        const elapsed = performance.now() - this.lastActivityAt;
        const waitMs = Math.max(50, targetDelayMs - elapsed);
        this._idleTimer = window.setTimeout(() => {
          this._idleTimer = 0;
          if (this._destroyed) return;
          if (this._hasBlockingContent()) {
            this.pausedByHover = false;
            this.pausedState = null;
            this._preserveSceneOnMelt = false;
            this.scene = null;
            this.restTimer = 0;
            this.ice.clearTrails();
            this.lastActivityAt = performance.now();
            this._scheduleIdleCheck();
            return;
          }
          if (this._isPointerInsideCard()) {
            this.lastActivityAt = performance.now();
            this._scheduleIdleCheck();
            return;
          }
          const idleNow = performance.now() - this.lastActivityAt;
          if (idleNow < targetDelayMs) {
            this._scheduleIdleCheck();
            return;
          }
          if (this.state === 'melted') {
            if (this.pausedByHover && (Boolean(this.scene) || this.pausedState === 'resting')) {
              this.resumeFromHover();
            } else {
              this.freezeNow(null, true, 'full');
            }
          } else if (this.state === 'melting' && this._preserveSceneOnMelt) {
            this.resumeFromHover();
          }
        }, waitMs);
      }

      setTheme(theme) {
        const next = theme === 'dark' ? 'dark' : 'light';
        if (this.theme === next) return;
        this.theme = next;
        if (this._width > 0 && this._height > 0) {
          this.ice.resize(this._width, this._height, this._radii, next, null, {
            dpr: this._dpr,
            fullBleed: true,
            cornerShapeK: this._cornerShapeK,
          });
        } else {
          this.ice.theme = next;
        }
        if (this.backdrop) {
          this.backdrop.style.background = next === 'dark' ? 'rgba(130, 188, 238, 0.08)' : 'rgba(226, 243, 255, 0.16)';
        }
        if (this.iceFrame) {
          this.iceFrame.style.boxShadow = getIceFrameShadow(next);
        }
        if (this.closeBtn) {
          this.closeBtn.style.background = next === 'dark' ? 'rgba(30, 46, 66, 0.56)' : 'rgba(255, 255, 255, 0.42)';
          this.closeBtn.style.color = next === 'dark' ? '#cce4fa' : '#526c88';
        }
        this._render();
      }

      setReducedMotion(flag) {
        this.reducedMotion = Boolean(flag);
        if (this.reducedMotion) {
          this._clearIdleTimer();
          this.state = 'melted';
          this.freezeProgress = 0;
          this.scene = null;
          this.ice.clearTrails();
          this._stopLoop();
          this._render();
        } else if (this.state === 'melted') {
          this.lastActivityAt = performance.now();
          this._scheduleIdleCheck();
        }
      }

      freezeNow(sceneId = null, resetSeed = true, mode = 'full') {
        if (this._destroyed || this.reducedMotion) return;
        this._measure();
        if (this._width < MIN_CARD_WIDTH || this._height < MIN_CARD_HEIGHT) return;
        this._clearIdleTimer();
        this.pausedByHover = false;
        this.pausedState = null;
        this._preserveSceneOnMelt = false;
        this.freezeMode = mode === 'quick' ? 'quick' : 'full';
        if (resetSeed) this.ice.reseed();
        if (sceneId && SCENE_ORDER.includes(sceneId)) {
          this.sceneIndex = SCENE_ORDER.indexOf(sceneId);
        } else if (!this.autoCycle) {
          this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
        }
        this.restTimer = 0;
        this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
        this.state = this.freezeProgress >= 0.99 ? 'active' : 'freezing';
        this._lastTs = performance.now();
        this._startLoop();
      }

      pauseForHover() {
        this._clearIdleTimer();
        if (this.state === 'active' || this.state === 'resting' || this.state === 'freezing') {
          this.pausedState = this.state === 'resting' ? 'resting' : 'active';
          this.pausedByHover = true;
          this._preserveSceneOnMelt = true;
          this.state = 'melting';
          this._lastTs = performance.now();
          this._startLoop();
        }
      }

      resumeFromHover() {
        if (this._destroyed || this.reducedMotion || this._isBusy()) return;
        this._measure();
        if (this._width < MIN_CARD_WIDTH || this._height < MIN_CARD_HEIGHT) return;
        this._clearIdleTimer();
        if (!this.scene && this.pausedState !== 'resting') {
          this.freezeNow(null, true, 'full');
          return;
        }
        this.pausedByHover = false;
        this._preserveSceneOnMelt = false;
        this.freezeMode = 'quick';
        this.state = this.freezeProgress >= 0.99 ? (this.pausedState || 'active') : 'freezing';
        if (this.state !== 'freezing') {
          this.pausedState = null;
        }
        this._lastTs = performance.now();
        this._startLoop();
      }

      meltNow(preserveScene = false) {
        this._clearIdleTimer();
        if (!preserveScene) {
          this.pausedByHover = false;
          this.pausedState = null;
          this._preserveSceneOnMelt = false;
        }
        if (this.state === 'melted') {
          if (!preserveScene) {
            this.scene = null;
            this.restTimer = 0;
            this.ice.clearTrails();
          }
          this._scheduleIdleCheck();
          return;
        }
        if (this.state === 'melting') {
          if (!preserveScene) {
            this._preserveSceneOnMelt = false;
          }
          return;
        }
        this.state = 'melting';
        this._lastTs = performance.now();
        this._startLoop();
      }

      setScene(sceneId) {
        if (!SCENE_ORDER.includes(sceneId)) return;
        this.sceneIndex = SCENE_ORDER.indexOf(sceneId);
        this.ice.clearTrails();
        this.freezeNow(sceneId, false, 'full');
      }

      _startLoop() {
        if (this._rafId || this._destroyed || document.hidden) return;
        const tick = (ts) => {
          this._rafId = 0;
          if (this._destroyed || document.hidden) return;
          const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
          this._lastTs = ts;

          this._step(dt);
          this._render();

          if (this.state !== 'melted') {
            this._rafId = window.requestAnimationFrame(tick);
          } else {
            this._scheduleIdleCheck();
          }
        };
        this._rafId = window.requestAnimationFrame(tick);
      }

      _stopLoop() {
        if (this._rafId) {
          window.cancelAnimationFrame(this._rafId);
          this._rafId = 0;
        }
      }

      _step(dt) {
        if (this.state === 'freezing') {
          const dur = this.freezeMode === 'quick' ? QUICK_FREEZE_DURATION_SEC : FULL_FREEZE_DURATION_SEC;
          this.freezeProgress = Math.min(1, this.freezeProgress + dt / dur);
          if (this.freezeProgress >= 1) {
            const nextState = this.pausedState || (this.restTimer > 0 ? 'resting' : 'active');
            this.pausedState = null;
            this.state = nextState;
            if (!this.scene && this.state === 'active') {
              this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            }
          }
        } else if (this.state === 'melting') {
          this.freezeProgress = Math.max(0, this.freezeProgress - dt / MELT_DURATION_SEC);
          if (this.freezeProgress <= 0) {
            this.state = 'melted';
            if (!this._preserveSceneOnMelt) {
              this.scene = null;
              this.restTimer = 0;
              this.ice.clearTrails();
              if (this.autoCycle) {
                this.sceneIndex = (this.sceneIndex + 1) % SCENE_ORDER.length;
              } else {
                this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
              }
            } else {
              this._preserveSceneOnMelt = false;
            }
            return;
          }
        }

        if (this.state !== 'melting' && this.state !== 'melted') {
          if (this._hasBlockingContent()) {
            this.meltNow(false);
            return;
          }
          if (this._isPointerInsideCard()) {
            this.pauseForHover();
            return;
          }
        }

        if (this.state === 'melting' && this._preserveSceneOnMelt) {
          return;
        }

        if (this.state === 'freezing') {
          if (this.freezeMode === 'full' && this.freezeProgress < 0.72) {
            return;
          }
          if (this.freezeMode === 'quick' && this.freezeProgress < 0.35) {
            return;
          }
        }

        this.ice.update(dt);

        if (this.state === 'resting') {
          this.restTimer -= dt;
          if (this.restTimer <= 0) {
            this.restTimer = 0;
            this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            this.state = 'active';
          }
          return;
        }

        if (this.scene && (this.state === 'active' || this.state === 'freezing')) {
          this.scene.update(dt, this.ice);
          if (this.scene.isFinished()) {
            this.scene = null;
            if (this.autoCycle) {
              this.sceneIndex = (this.sceneIndex + 1) % SCENE_ORDER.length;
            } else {
              this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
            }
            this.restTimer = this.restBetweenSec;
            this.state = this.restTimer <= 0.01 ? 'active' : 'resting';
            if (this.state === 'active') {
              this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            }
          }
        }
      }

      _setCardBlur(px) {
        if (px > 0.04) {
          this.cardEl.setAttribute('data-dsh-frozen-active', '1');
          this.cardEl.style.setProperty('--dsh-frozen-blur', px.toFixed(2) + 'px');
        } else {
          this.cardEl.removeAttribute('data-dsh-frozen-active');
          this.cardEl.style.removeProperty('--dsh-frozen-blur');
        }
      }

      _render() {
        const iceCtx = this.iceCtx;
        const sceneCtx = this.sceneCtx;
        if (!iceCtx || !sceneCtx || this._width <= 0 || this._height <= 0) return;

        const fp = this.freezeProgress;
        const isOrganicCreep = this.freezeMode === 'full' && this.state === 'freezing' && fp < 0.995;

        iceCtx.clearRect(0, 0, this._width, this._height);
        sceneCtx.clearRect(0, 0, this._width, this._height + SKY_OVERFLOW);

        let charAlpha = 0;
        if (isOrganicCreep) {
          const t = fp < 0.5 ? 2 * fp * fp : 1 - Math.pow(-2 * fp + 2, 2) / 2;
          const rx = Math.max(0, (1 - t) * 58);
          const ry = Math.max(0, (1 - t) * 62);
          const mask = 'radial-gradient(ellipse ' + rx.toFixed(1) + '% ' + ry.toFixed(1) + '% at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 56%, rgba(0,0,0,1) 100%)';
          this.backdrop.style.webkitMaskImage = mask;
          this.backdrop.style.maskImage = mask;
          this.backdrop.style.opacity = String((Math.min(1, t * 2.2) * this.opacity).toFixed(3));
          const blurT = fp <= 0.25 ? 0 : Math.min(1, (fp - 0.25) / 0.75);
          const blurEase = blurT * blurT * (3 - 2 * blurT);
          this._setCardBlur(getTargetBlurPx(this.opacity) * blurEase);
          if (this.iceFrame) {
            this.iceFrame.style.opacity = String((Math.min(1, t * 1.8) * this.opacity).toFixed(3));
          }
          if (this.closeBtn) {
            this.closeBtn.style.opacity = '0';
            this.closeBtn.style.pointerEvents = 'none';
          }
          if (fp <= 0.005) return;

          this.ice.drawFreezeIn(iceCtx, 0, fp, this.opacity);
          charAlpha = fp <= 0.72 ? 0 : ((fp - 0.72) / 0.28) * Math.min(1, this.opacity + 0.18);
        } else {
          this.backdrop.style.webkitMaskImage = '';
          this.backdrop.style.maskImage = '';
          const eased = 1 - Math.pow(1 - fp, 3);
          const iceAlpha = eased * this.opacity;
          charAlpha = eased * Math.min(1, this.opacity + 0.18);

          this.backdrop.style.opacity = String(iceAlpha.toFixed(3));
          this._setCardBlur(eased <= 0.005 ? 0 : getTargetBlurPx(this.opacity) * eased);
          if (this.iceFrame) {
            this.iceFrame.style.opacity = String(iceAlpha.toFixed(3));
          }
          if (this.closeBtn) {
            const showBtn = this.showCloseButton && eased > 0.75 && (this.state === 'active' || this.state === 'resting');
            this.closeBtn.style.opacity = showBtn ? '0.62' : '0';
            this.closeBtn.style.pointerEvents = showBtn ? 'auto' : 'none';
          }
          if (eased <= 0.005) return;

          this.ice.drawBase(iceCtx, 0, iceAlpha);
        }

        if (charAlpha <= 0.005) return;

        sceneCtx.save();
        drawSuperellipseRectPath(
          sceneCtx,
          0,
          0,
          this._width,
          this._height + SKY_OVERFLOW,
          [0, 0, this._radii[2], this._radii[3]],
          this._cornerShapeK,
        );
        sceneCtx.clip();

        if (this.scene) {
          const items = this.scene.getRenderables();
          items.sort((a, b) => a.y - b.y);
          for (let i = 0; i < items.length; i++) {
            items[i].draw(sceneCtx, SKY_OVERFLOW, charAlpha);
          }
        }

        this.ice.drawForegroundParticles(sceneCtx, SKY_OVERFLOW, charAlpha);
        sceneCtx.restore();
      }

      destroy() {
        this._destroyed = true;
        this._clearIdleTimer();
        this._stopLoop();
        this._ro.disconnect();
        this._mo.disconnect();
        this.cardEl.removeEventListener('pointerenter', this._onPointerEnter);
        this.cardEl.removeEventListener('pointerleave', this._onPointerLeave);
        this.cardEl.removeEventListener('focusin', this._onFocusIn);
        this.cardEl.removeEventListener('focusout', this._onFocusOut);
        this.cardEl.removeEventListener('pointerdown', this._onPointerDown, true);
        this.cardEl.removeEventListener('keydown', this._onContentActivity, true);
        this.cardEl.removeEventListener('beforeinput', this._onContentActivity, true);
        this.cardEl.removeEventListener('input', this._onContentActivity, true);
        this.cardEl.removeEventListener('compositionstart', this._onContentActivity, true);
        this.cardEl.removeEventListener('paste', this._onContentActivity, true);
        this.cardEl.removeEventListener('drop', this._onContentActivity, true);
        window.removeEventListener('pointermove', this._onWindowPointerMove, true);
        window.removeEventListener('resize', this._onWindowResize);
        document.removeEventListener('visibilitychange', this._onVisibility);
        if (this.root && this.root.parentNode) {
          this.root.parentNode.removeChild(this.root);
        }
        this._setCardBlur(0);
        releaseBlurStyle();
        if (this._changedPosition) {
          this.cardEl.style.position = this._origPosition;
        }
      }
    }

    // ------------------------------------------------------------------------
    // Native DSH Plugin Detail Config Panel (plugins.bundle.config)
    // ------------------------------------------------------------------------
    function isZhLocale() {
      try {
        const lang = (document.documentElement.lang || navigator.language || 'zh').toLowerCase();
        return lang.startsWith('zh');
      } catch (_err) {
        return true;
      }
    }

    function ToggleSwitch(props) {
      const checked = Boolean(props.checked);
      const accent = 'var(--dsw-alias-state-business-primary, #2563eb)';
      const offBg = 'var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.38))';
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': props.label,
        onClick: props.onToggle,
        style: {
          position: 'relative',
          width: '36px',
          height: '20px',
          borderRadius: '999px',
          cornerShape: 'round',
          border: 'none',
          padding: '0',
          cursor: 'pointer',
          flexShrink: '0',
          background: checked ? accent : offBg,
          transition: 'background 150ms ease',
        },
      },
      h('span', {
        style: {
          position: 'absolute',
          top: '2px',
          left: checked ? '18px' : '2px',
          width: '16px',
          height: '16px',
          borderRadius: '999px',
          cornerShape: 'round',
          background: '#ffffff',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.22)',
          transition: 'left 150ms ease',
        },
      }));
    }

    function FrozenLakeConfigPanel() {
      const zh = isZhLocale();
      const [cfg, setCfg] = React.useState(() => SettingsStore.get());

      React.useEffect(() => {
        return SettingsStore.subscribe((next) => setCfg(next));
      }, []);

      const update = (patch) => SettingsStore.update(patch);
      const resetAll = () => SettingsStore.reset();

      const borderCol = 'var(--dsw-alias-border-l3, rgba(148, 163, 184, 0.28))';
      const labelPri = 'var(--dsw-alias-label-primary, inherit)';
      const labelSec = 'var(--dsw-alias-label-secondary, #64748b)';
      const labelTer = 'var(--dsw-alias-label-tertiary, #94a3b8)';
      const accent = 'var(--dsw-alias-state-business-primary, #2563eb)';
      const bgCard = 'var(--dsw-alias-bg-base, rgba(148, 163, 184, 0.06))';
      const radius = 'var(--dsw-radius-lg, 12px)';

      const sceneItems = zh
        ? [
            { id: 'fishing', label: '🎣 冰钓' },
            { id: 'snowball', label: '⛄ 打雪仗' },
            { id: 'hockey', label: '🏒 打冰球' },
            { id: 'skating', label: '⛸️ 滑冰' },
          ]
        : [
            { id: 'fishing', label: '🎣 Fishing' },
            { id: 'snowball', label: '⛄ Snowball' },
            { id: 'hockey', label: '🏒 Hockey' },
            { id: 'skating', label: '⛸️ Skating' },
          ];

      const idlePresets = [2, 3.5, 5, 10];

      const rowStyle = {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '12px 0',
        borderBottom: '0.5px solid ' + borderCol,
      };

      const switchRowStyle = {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        padding: '12px 0',
        borderBottom: '0.5px solid ' + borderCol,
      };

      const chipStyle = (active) => ({
        padding: '4px 10px',
        borderRadius: '999px',
        cornerShape: 'round',
        fontSize: '12px',
        lineHeight: '18px',
        cursor: 'pointer',
        border: active ? '1px solid ' + accent : '1px solid ' + borderCol,
        background: active ? 'color-mix(in srgb, ' + accent + ' 14%, transparent)' : 'transparent',
        color: active ? accent : labelSec,
        fontWeight: active ? '600' : '400',
        transition: 'all 120ms ease',
      });

      const rangeStyle = {
        width: '100%',
        accentColor: accent,
        cursor: 'pointer',
      };

      return h('div', {
        'data-dsh-plugin-config': 'frozen-lake',
        style: {
          display: 'flex',
          flexDirection: 'column',
          padding: '14px 16px 12px',
          borderRadius: radius,
          border: '0.5px solid ' + borderCol,
          background: bgCard,
          color: labelPri,
          fontSize: '13px',
          lineHeight: '1.5',
        },
      },
      // Header
      h('div', {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingBottom: '10px',
          borderBottom: '0.5px solid ' + borderCol,
        },
      },
        h('span', { style: { fontSize: '14px', fontWeight: '600', color: labelPri } },
          zh ? '冰湖外观与行为设置' : 'Frozen Lake Settings'),
        h('button', {
          type: 'button',
          onClick: resetAll,
          'data-frozen-lake-reset': '',
          style: {
            padding: '4px 10px',
            borderRadius: '999px',
            cornerShape: 'round',
            border: '1px solid ' + borderCol,
            background: 'transparent',
            color: labelSec,
            fontSize: '12px',
            cursor: 'pointer',
          },
        }, zh ? '恢复默认' : 'Reset'),
      ),

      // 1. Idle freeze delay
      h('div', { style: rowStyle },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '闲置结冰时间' : 'Idle freeze delay'),
          h('span', {
            'data-frozen-lake-idle-val': '',
            style: { fontVariantNumeric: 'tabular-nums', color: accent, fontWeight: '600' },
          }, cfg.idleDelaySec.toFixed(1) + 's'),
        ),
        h('input', {
          type: 'range',
          min: 1,
          max: 30,
          step: 0.5,
          value: cfg.idleDelaySec,
          'aria-label': zh ? '闲置结冰时间' : 'Idle freeze delay',
          onChange: (e) => update({ idleDelaySec: Number(e.target.value) }),
          style: rangeStyle,
        }),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          idlePresets.map((sec) =>
            h('button', {
              key: String(sec),
              type: 'button',
              'data-frozen-lake-preset': String(sec),
              onClick: () => update({ idleDelaySec: sec }),
              style: chipStyle(Math.abs(cfg.idleDelaySec - sec) < 0.01),
            }, sec + 's'),
          ),
        ),
      ),

      // 2. Initial / fixed scene
      h('div', { style: rowStyle },
        h('span', { style: { fontWeight: '500' } },
          zh ? '默认 / 当前场景' : 'Default / current scene'),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          sceneItems.map((item) =>
            h('button', {
              key: item.id,
              type: 'button',
              'data-frozen-lake-scene': item.id,
              onClick: () => update({ initialScene: item.id }),
              style: chipStyle(cfg.initialScene === item.id),
            }, item.label),
          ),
        ),
      ),

      // 3. Auto cycle
      h('div', { style: switchRowStyle },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '自动轮播四幕' : 'Auto-cycle scenes'),
          h('span', { style: { fontSize: '12px', color: labelSec } },
            zh ? '开启后依次播放四幕；关闭后循环播放上方所选场景' : 'Cycle all four scenes, or loop the selected scene'),
        ),
        h(ToggleSwitch, {
          label: zh ? '自动轮播四幕' : 'Auto-cycle scenes',
          checked: cfg.autoCycle,
          onToggle: () => update({ autoCycle: !cfg.autoCycle }),
        }),
      ),

      // 4. Ice opacity
      h('div', { style: rowStyle },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '冰层不透明度' : 'Ice opacity'),
          h('span', {
            'data-frozen-lake-opacity-val': '',
            style: { fontVariantNumeric: 'tabular-nums', color: labelSec, fontWeight: '500' },
          }, Math.round(cfg.opacity * 100) + '%'),
        ),
        h('input', {
          type: 'range',
          min: 0.4,
          max: 1.0,
          step: 0.05,
          value: cfg.opacity,
          'aria-label': zh ? '冰层不透明度' : 'Ice opacity',
          onChange: (e) => update({ opacity: Number(e.target.value) }),
          style: rangeStyle,
        }),
      ),

      // 5. Rest pause between scenes
      h('div', { style: rowStyle },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '幕间静谧留白时间' : 'Pause between scenes'),
          h('span', {
            'data-frozen-lake-rest-val': '',
            style: { fontVariantNumeric: 'tabular-nums', color: labelSec, fontWeight: '500' },
          }, cfg.restBetweenSec.toFixed(1) + 's'),
        ),
        h('input', {
          type: 'range',
          min: 0,
          max: 5,
          step: 0.2,
          value: cfg.restBetweenSec,
          'aria-label': zh ? '幕间静谧留白时间' : 'Pause between scenes',
          onChange: (e) => update({ restBetweenSec: Number(e.target.value) }),
          style: rangeStyle,
        }),
      ),

      // 6. Freeze when focused
      h('div', { style: switchRowStyle },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '光标在空框内时也允许结冰' : 'Freeze while empty input is focused'),
          h('span', { style: { fontSize: '12px', color: labelSec } },
            zh ? '适配 DSH 桌面端打开会话时自动聚焦空输入框的行为' : 'Supports DSH desktop auto-focus on empty composers'),
        ),
        h(ToggleSwitch, {
          label: zh ? '光标在空框内时也允许结冰' : 'Freeze while empty input is focused',
          checked: cfg.freezeWhenFocused,
          onToggle: () => update({ freezeWhenFocused: !cfg.freezeWhenFocused }),
        }),
      ),

      // 7. Show close button
      h('div', { style: { ...switchRowStyle, borderBottom: 'none' } },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '显示右上角 × 融化按钮' : 'Show × melt button'),
          h('span', { style: { fontSize: '12px', color: labelSec } },
            zh ? '在冰面右上角保留一个轻盈的手动融化小按钮' : 'Show a subtle dismiss button at the top-right corner'),
        ),
        h(ToggleSwitch, {
          label: zh ? '显示右上角 × 融化按钮' : 'Show × melt button',
          checked: cfg.showCloseButton,
          onToggle: () => update({ showCloseButton: !cfg.showCloseButton }),
        }),
      ),

      // Footer note
      h('div', { style: { paddingTop: '6px', fontSize: '11.5px', color: labelTer } },
        zh ? '所有修改自动保存在本地并实时生效，无需重启。' : 'All changes are saved locally and apply immediately.'),
      );
    }

    function FrozenLakeBridge(props) {
      const activeScheme = props.useTheme((snapshot) => snapshot.active.colorScheme);
      const schemeRef = React.useRef(activeScheme);
      schemeRef.current = activeScheme;
      const instancesRef = React.useRef(new Map());

      React.useEffect(() => {
        for (const inst of instancesRef.current.values()) {
          inst.setTheme(activeScheme);
        }
      }, [activeScheme]);

      React.useEffect(() => {
        const instances = instancesRef.current;
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        let scanScheduled = false;
        let disposed = false;

        const syncCards = () => {
          scanScheduled = false;
          if (disposed) return;

          const found = new Set(document.querySelectorAll('[data-composer-card]'));
          for (const [el, inst] of instances.entries()) {
            if (!found.has(el) || !el.isConnected) {
              inst.destroy();
              instances.delete(el);
            }
          }
          const curSettings = SettingsStore.get();
          for (const el of found) {
            if (!instances.has(el)) {
              const inst = new DshFrozenLakeOverlay(el, {
                theme: schemeRef.current,
                reducedMotion: motionQuery.matches,
                settings: curSettings,
              });
              instances.set(el, inst);
            }
          }
        };

        const scheduleScan = () => {
          if (disposed || scanScheduled) return;
          scanScheduled = true;
          window.requestAnimationFrame(syncCards);
        };

        const onMotionChange = () => {
          for (const inst of instances.values()) {
            inst.setReducedMotion(motionQuery.matches);
          }
        };

        const unsubSettings = SettingsStore.subscribe((next, prev) => {
          for (const inst of instances.values()) {
            inst.applySettings(next, prev);
          }
        });

        syncCards();

        const observer = new MutationObserver(scheduleScan);
        observer.observe(document.body, { childList: true, subtree: true });
        motionQuery.addEventListener('change', onMotionChange);

        window.__dshFrozenLake = {
          getInstances: () => [...instances.values()],
          getSettings: () => SettingsStore.get(),
          updateSettings: (patch) => SettingsStore.update(patch),
          resetSettings: () => SettingsStore.reset(),
          freezeNow: (sceneId, mode) => {
            for (const inst of instances.values()) inst.freezeNow(sceneId, true, mode || 'full');
          },
          pauseForHover: () => {
            for (const inst of instances.values()) inst.pauseForHover();
          },
          resumeFromHover: () => {
            for (const inst of instances.values()) inst.resumeFromHover();
          },
          meltNow: (preserveScene) => {
            for (const inst of instances.values()) inst.meltNow(Boolean(preserveScene));
          },
          setScene: (sceneId) => {
            for (const inst of instances.values()) inst.setScene(sceneId);
          },
        };

        return () => {
          disposed = true;
          unsubSettings();
          observer.disconnect();
          motionQuery.removeEventListener('change', onMotionChange);
          for (const inst of instances.values()) {
            inst.destroy();
          }
          instances.clear();
          delete window.__dshFrozenLake;
        };
      }, []);

      return null;
    }

    return {
      inject: ['slots', 'theme'],
      apply(ctx) {
        const disposeOverlay = ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({
            name: 'shell.overlay',
            id: 'frozen-lake',
            order: 55,
            label: 'Frozen lake composer',
          }, FrozenLakeBridge),
        );
        const disposeConfig = ctx.slots.inject('plugins.bundle.config', () =>
          ctx.slots.register({
            name: 'plugins.bundle.config',
            key: 'dsh-frozen-lake',
          }, FrozenLakeConfigPanel),
        );
        return () => {
          if (typeof disposeOverlay === 'function') disposeOverlay();
          if (typeof disposeConfig === 'function') disposeConfig();
        };
      },
    };
  },
});
