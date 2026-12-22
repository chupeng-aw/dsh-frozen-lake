// Frozen Lake Overlay - Realistic Hockey & 5-Skater Conga-Train Scenes
// - HockeyScene: Human-paced ice skating physics, max score capped at 2 (first to 2 finishes calmly),
//   after any goal the conceding goalie retrieves the puck from the net and passes it out to the conceding team!
// - SkatingScene: 5 distinct skaters, natural inertia slip -> nearest friend skates over & bends to help ->
//   multi-stage gradual stand-up -> warm thank-you wave -> finale where all 5 skaters gradually merge
//   into a "conga train" holding onto the back of the skater ahead and glide off-screen together!

import {
  PALETTES,
  drawMiniaturePerson,
  drawHockeySkater,
  drawHockeyGoalie,
  drawTopDownGoalNet,
} from './sprites.js';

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
export class HockeyScene {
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
export class SkatingScene {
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
