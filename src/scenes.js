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

import { HockeyScene, SkatingScene } from './scenes-play.js';
import { SnowballScene } from './scene-snowball.js';
export { HockeyScene, SkatingScene, SnowballScene };

import {
  PALETTES,
  drawMiniaturePerson,
  drawTopDownFishingTent,
  drawWoodenSled,
  drawFishingGearPack,
  drawVerticalIceAuger,
  drawMiniFish,
} from './sprites.js';

export const SCENE_ORDER = ['fishing', 'snowball', 'hockey', 'skating'];

export const SCENE_META = {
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

export class FishingScene {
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

export function createScene(sceneId, width, height) {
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
