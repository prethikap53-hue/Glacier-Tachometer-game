import { Collision } from '../engine/Collision.js';
import { AlpineIcefield } from '../world/AlpineIcefield.js';

export class PlayingState {
  constructor(context) {
    this.ctxInfo = context;
    this.icefield = new AlpineIcefield(context.width, context.height);
    this.reset();
  }

  reset() {
    const { width, height } = this.ctxInfo;
    this.player = {
      x: width * 0.5 - 22,
      y: height - 110,
      width: 44,
      height: 54,
      speed: 440,
      vx: 0,
      vy: 0,
    };

    this.rpm = 1200;
    this.maxRpm = 8000;
    this.score = 0;
    this.distance = 0;
    this.hazards = [];
    this.crystals = [];
    this.spawnTimer = 0;
    this.crystalTimer = 0;
  }

  enter(params = {}) {
    if (!params.resume) {
      this.reset();
    }
  }

  update(dt) {
    const { input, states, width, height } = this.ctxInfo;

    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      states.change('paused', { snapshot: this });
      return;
    }

    // Movement input (Keyboard + Pointer)
    let moveX = 0;
    let moveY = 0;
    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) moveX -= 1;
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) moveX += 1;
    if (input.isDown('ArrowUp') || input.isDown('KeyW')) moveY -= 1;
    if (input.isDown('ArrowDown') || input.isDown('KeyS')) moveY += 1;

    const boosting = input.isDown('Space') || input.isDown('ShiftLeft') || input.isDown('ShiftRight');

    if (boosting) {
      this.rpm = Math.min(this.maxRpm, this.rpm + 3800 * dt);
    } else {
      this.rpm = Math.max(1200, this.rpm - 1800 * dt);
    }

    const rpmFactor = 1 + (this.rpm / this.maxRpm) * 1.15;
    const speed = this.player.speed * (boosting ? 1.35 : 1);

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      this.player.x += (moveX / len) * speed * dt;
      this.player.y += (moveY / len) * speed * dt;
    } else if (input.pointer.isDown) {
      const targetX = input.pointer.x - this.player.width / 2;
      const targetY = input.pointer.y - this.player.height / 2;
      this.player.x += (targetX - this.player.x) * Math.min(1, 10 * dt);
      this.player.y += (targetY - this.player.y) * Math.min(1, 10 * dt);
    }

    // Clamp player within logical bounds
    this.player.x = Math.max(16, Math.min(width - this.player.width - 16, this.player.x));
    this.player.y = Math.max(60, Math.min(height - this.player.height - 16, this.player.y));

    // Score & distance
    this.distance += 120 * rpmFactor * dt;
    this.score = Math.floor(this.distance);
    this.icefield.update(dt, 90 * rpmFactor * dt);

    // Spawn glacier hazards
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const size = 44 + Math.random() * 52;
      this.hazards.push({
        x: Math.random() * (width - size),
        y: -size,
        width: size,
        height: size * 0.85,
        speed: (200 + Math.random() * 140) * rpmFactor,
      });
      this.spawnTimer = Math.max(0.28, 0.85 - this.distance / 15000);
    }

    // Spawn thermal crystals
    this.crystalTimer -= dt;
    if (this.crystalTimer <= 0) {
      this.crystals.push({
        x: 40 + Math.random() * (width - 80),
        y: -24,
        radius: 14,
        speed: 220 * rpmFactor,
      });
      this.crystalTimer = 1.6 + Math.random() * 1.4;
    }

    // Update hazards & AABB collision
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.y += h.speed * dt;

      if (Collision.rectRect(this.player, h)) {
        states.change('gameover', { score: this.score, maxRpm: Math.round(this.rpm) });
        return;
      }

      if (h.y > height + 100) {
        this.hazards.splice(i, 1);
      }
    }

    // Update crystals & Circle-AABB collision
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      c.y += c.speed * dt;

      if (Collision.circleRect(c, this.player)) {
        this.distance += 250;
        this.rpm = Math.min(this.maxRpm, this.rpm + 1200);
        this.crystals.splice(i, 1);
        continue;
      }

      if (c.y > height + 50) {
        this.crystals.splice(i, 1);
      }
    }
  }

  render(ctx) {
    const { width, height } = this.ctxInfo;

    // Layered parallax alpine icefield background
    this.icefield.render(ctx);

    // Subtle speed lines
    ctx.strokeStyle = 'rgba(130, 215, 255, 0.08)';
    ctx.lineWidth = 2;
    const offset = (this.distance * 2) % 80;
    for (let y = offset - 80; y < height; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Crystals
    for (const c of this.crystals) {
      ctx.fillStyle = '#4ef2d2';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d4fff6';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Hazards (glacier blocks)
    for (const h of this.hazards) {
      ctx.fillStyle = '#9ad1f5';
      ctx.fillRect(h.x, h.y, h.width, h.height);
      ctx.strokeStyle = '#e6f7ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(h.x, h.y, h.width, h.height);
    }

    // Player craft
    const p = this.player;
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.moveTo(p.x + p.width / 2, p.y);
    ctx.lineTo(p.x + p.width, p.y + p.height);
    ctx.lineTo(p.x, p.y + p.height);
    ctx.closePath();
    ctx.fill();

    // HUD: Score & Tachometer Gauge
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${this.score}`, 24, 42);

    this._renderTachometer(ctx, width - 120, height - 110, 82);
  }

  _renderTachometer(ctx, cx, cy, radius) {
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const ratio = Math.min(1, this.rpm / this.maxRpm);
    const needleAngle = startAngle + (endAngle - startAngle) * ratio;

    // Gauge backdrop
    ctx.fillStyle = 'rgba(6, 19, 31, 0.8)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Arc track
    ctx.strokeStyle = '#1d4d73';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 12, startAngle, endAngle);
    ctx.stroke();

    // Active RPM arc
    ctx.strokeStyle = ratio > 0.8 ? '#ff595e' : '#38bdf8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 12, startAngle, needleAngle);
    ctx.stroke();

    // Needle
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAngle) * (radius - 20), cy + Math.sin(needleAngle) * (radius - 20));
    ctx.stroke();

    // RPM readout
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(this.rpm)} RPM`, cx, cy + 38);
  }
}
