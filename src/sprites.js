// Frozen Lake Overlay - 50° Top-Down Miniature Ink-and-Wash Renderer
// Strictly matched to Google AI Studio's original `ms-frozen-lake-overlay`:
// - Elevated 45-55° bird's-eye isometric perspective (hat crown, rounded shoulders, coat top, short legs)
// - Restrained miniature scale (~17-21px tall inside an 86px input box = ~20% box height)
// - No cartoonish big anime eyes/chibi faces; subtle warm skin hint tucked beneath hat brim
// - Muted Nordic / Morandi winter palette (mean saturation 0.14-0.24)
// - Crisp ~0.85px soft charcoal-ink contour & compact cool-slate contact shadow

export const PALETTES = {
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
export function drawMiniaturePerson(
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
export function drawHockeySkater(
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

export function drawHockeyGoalie(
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
export function drawTopDownGoalNet(ctx, x, y, { flipX = false, alpha = 1, shake = 0 } = {}) {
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
export function drawTopDownFishingTent(ctx, x, y, { alpha = 1, buildProgress = 1, flicker = 1 } = {}) {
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
export function drawWoodenSled(ctx, x, y, { alpha = 1, loadState = 'full' } = {}) {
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
export function drawFishingGearPack(ctx, x, y, { alpha = 1 } = {}) {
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
export function drawVerticalIceAuger(ctx, x, y, { spinPhase = 0, alpha = 1 } = {}) {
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
export function drawMiniFish(ctx, x, y, { rotation = 0, alpha = 1 } = {}) {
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
export function drawSnowFort(ctx, x, y, { side = -1, buildProg = 1, shake = 0, alpha = 1 } = {}) {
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
export function drawSnowman(ctx, x, y, { buildProg = 1, shake = 0, alpha = 1 } = {}) {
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
export function drawFlyingSnowball(ctx, x, groundY, heightZ, radius = 2.1, alpha = 1) {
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
