import { Collision } from '../engine/Collision.js';
import { AlpineIcefield } from '../world/AlpineIcefield.js';
import { WindSystem } from '../world/WindSystem.js';
import { Player } from '../entities/Player.js';
import { Token } from '../entities/Token.js';

export class PlayingState {
  constructor(context) {
    this.ctxInfo = context;
    this.icefield = new AlpineIcefield(context.width, context.height);
    this.wind = new WindSystem(context.width, context.height);
    this.reset();
  }

  reset() {
    const { width, height } = this.ctxInfo;
    this.player = new Player(width * 0.5 - 20, height - 150);

    this.rpm = 1200;
    this.maxRpm = 8000;
    this.score = 0;
    this.distance = 0;
    this.hazards = [];
    this.crystals = [];
    this.tokens = this._spawnLedgeTokens();
    this.spawnTimer = 0;
    this.crystalTimer = 0;
    this.tokenTimer = 4.0;
  }

  _spawnLedgeTokens() {
    return this.icefield.platforms.map(
      (p) => new Token(p.x + p.w * (0.3 + Math.random() * 0.4), p.y - 11)
    );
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

    const groundY = height - 86;
    const isRunning = this.player.update(dt, input, width, groundY, this.icefield.platforms);

    if (isRunning) {
      this.rpm = Math.min(this.maxRpm, this.rpm + 3800 * dt);
    } else {
      this.rpm = Math.max(1200, this.rpm - 1800 * dt);
    }

    const rpmFactor = 1 + (this.rpm / this.maxRpm) * 1.15;

    // Score & distance
    this.distance += 120 * rpmFactor * dt;
    this.score = Math.floor(this.distance);
    this.icefield.update(dt, 90 * rpmFactor * dt);
    this.wind.update(dt);

    // Check flywheel redline failure
    for (const assembly of this.icefield.assemblies) {
      if (assembly.hasFailed) {
        states.change('gameover', {
          score: this.score,
          maxRpm: Math.round(this.rpm),
          reason: 'FLYWHEEL REDLINE FAILURE',
        });
        return;
      }
    }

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

    const playerBounds = this.player.getBounds();

    // Control nearby crevasse-bridge flywheel assemblies via mechanical torque
    const torqueDir =
      input.isDown('KeyE') || input.isDown('KeyF') ? 1 : input.isDown('KeyQ') ? -1 : 0;

    for (const assembly of this.icefield.assemblies) {
      if (assembly.isPlayerNear(playerBounds)) {
        assembly.applyMechanicalInput(torqueDir);
        if (torqueDir > 0) {
          this.rpm = Math.min(this.maxRpm, this.rpm + 1400 * dt);
          this.distance += 80 * dt;
        } else if (torqueDir < 0) {
          this.rpm = Math.max(1200, this.rpm - 1800 * dt);
        }
      }
    }

    // Update hazards & AABB collision
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.y += h.speed * dt;

      if (Collision.rectRect(playerBounds, h)) {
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

      if (Collision.circleRect(c, playerBounds)) {
        this.distance += 250;
        this.rpm = Math.min(this.maxRpm, this.rpm + 1200);
        this.crystals.splice(i, 1);
        continue;
      }

      if (c.y > height + 50) {
        this.crystals.splice(i, 1);
      }
    }

    // Update lightweight tokens on unguarded ledges
    const windForce = this.wind.getWindForce();
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i];
      t.update(dt, windForce, this.icefield.platforms);

      if (Collision.circleRect(t, playerBounds)) {
        this.distance += 300;
        this.tokens.splice(i, 1);
        continue;
      }

      if (t.y > height + 40 || t.x < -40 || t.x > width + 40) {
        this.tokens.splice(i, 1);
      }
    }

    // Periodically replenish tokens on ledges
    this.tokenTimer -= dt;
    if (this.tokenTimer <= 0 && this.tokens.length < 3) {
      const p = this.icefield.platforms[Math.floor(Math.random() * this.icefield.platforms.length)];
      this.tokens.push(new Token(p.x + p.w * (0.25 + Math.random() * 0.5), p.y - 11));
      this.tokenTimer = 4.5;
    }
  }

  render(ctx) {
    const { width, height } = this.ctxInfo;

    // Layered parallax alpine icefield background
    this.icefield.render(ctx, this.player.getBounds());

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

    // Lightweight ledge tokens
    for (const t of this.tokens) {
      t.render(ctx);
    }

    // Animated player character
    this.player.render(ctx);

    // Wind gust particles & warning banner
    this.wind.render(ctx);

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
