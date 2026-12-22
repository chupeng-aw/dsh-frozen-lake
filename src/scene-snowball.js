// Frozen Lake Overlay - Scene 2: Compact 6-Person Free-For-All Snowball Fight + Snowman Building
// 符合正常人逻辑的紧凑距离混战：
// 第一幕：随机 4 人率先在冰面中部近距离各自为战（无固定阵营，互相投掷、闪避、中弹拍雪记仇反击）
//         同时随机 2 人合作在中心堆一座可爱雪人（底座大雪球 -> 叠头与树枝臂 -> 围巾胡萝卜鼻小帽子）
// 第二幕：雪人堆好后，2 位建造者起身开心挥手欣赏，随即揉起第一颗雪球加入另外 4 人，变成 6 人各自为战大混战！
//         偶有雪球砸中雪人会让雪人搞笑晃动一下并爆开雪沫。
// 第三幕：停战挥手致意 -> 6 人就近步行走出左右边界 -> 无人后雪人柔和塌陷淡化融去。

import {
  PALETTES,
  drawMiniaturePerson,
  drawSnowman,
  drawFlyingSnowball,
} from './sprites.js';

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

export class SnowballScene {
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
