import { Collision } from '../engine/Collision.js';
import { AlpineIcefield } from '../world/AlpineIcefield.js';
import { WindSystem } from '../world/WindSystem.js';
import { Player } from '../entities/Player.js';
import { Token } from '../entities/Token.js';
import { Hud } from '../ui/Hud.js';
import { Level1FrozenFoundations } from '../levels/Level1FrozenFoundations.js';
import { Level2SplitLanes } from '../levels/Level2SplitLanes.js';
import { Storage } from '../engine/Storage.js';

export class PlayingState {
  constructor(context) {
    this.ctxInfo = context;
    this.icefield = new AlpineIcefield(context.width, context.height);
    this.wind = new WindSystem(context.width, context.height);
    this.hud = new Hud(context.width, context.height);
    this.level = new Level1FrozenFoundations();
    this.reset();
  }

  reset() {
    const { width, height } = this.ctxInfo;
    this.player = new Player(width * 0.5 - 20, height - 150);

    this.rpm = 1200;
    this.maxRpm = 8000;
    this.score = 0;
    this.distance = 0;
    this.elapsedTime = 0;
    this.tokensCollected = 0;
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
      const lvl = params.level || 1;
      this.currentLevel = lvl;
      this.icefield.configureLevel(lvl);
      this.level = lvl >= 2 ? new Level2SplitLanes() : new Level1FrozenFoundations();
      this.wind.gustStrength = lvl >= 2 ? 580 : 420;
      this.reset();
    }
    this.ctxInfo.audio.startMusic();
  }

  update(dt) {
    const { input, states, width, height } = this.ctxInfo;

    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      states.change('paused', { snapshot: this });
      return;
    }
    if (input.wasPressed('KeyM')) {
      this.ctxInfo.audio.toggleMute();
    }

    const groundY = height - 86;
    const isRunning = this.player.update(dt, input, width, groundY, this.icefield.platforms);
    this.ctxInfo.audio.playFootstep(dt, this.player.onGround && Math.abs(this.player.vx) > 25, isRunning);
    this.ctxInfo.audio.playRedlineAlert(dt, this.icefield.assemblies.some((a) => a.rpm >= a.redlineRpm));

    if (isRunning) {
      this.rpm = Math.min(this.maxRpm, this.rpm + 3800 * dt);
    } else {
      this.rpm = Math.max(1200, this.rpm - 1800 * dt);
    }

    const rpmFactor = 1 + (this.rpm / this.maxRpm) * 1.15;

    this.elapsedTime += dt;
    // Score & distance
    this.distance += 120 * rpmFactor * dt;
    this.score = Math.floor(this.distance);
    this.icefield.update(dt, 90 * rpmFactor * dt);
    this.wind.update(dt);
    this.level.update(dt, input, this.player, this.icefield.assemblies, this.tokensCollected, this.wind.phase);

    // Trigger Level Complete / You Win
    if (this.level.step >= 7 || this.distance >= 5000) {
      const peakFlywheelRpm = Math.max(...this.icefield.assemblies.map((a) => a.rpm));
      const highScore = Storage.saveHighScore(this.score);
      states.change('win', {
        level: this.currentLevel,
        score: this.score,
        highScore,
        elapsedTime: this.elapsedTime,
        tokensCollected: this.tokensCollected,
        peakFlywheelRpm,
      });
      return;
    }

    // Check flywheel redline failure
    for (const assembly of this.icefield.assemblies) {
      if (assembly.hasFailed) {
        const highScore = Storage.saveHighScore(this.score);
        states.change('gameover', {
          level: this.currentLevel,
          score: this.score,
          highScore,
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
        this.tokensCollected += 1;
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

    // Subtle ice reflection beneath player
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.translate(0, (height - 86) * 2);
    ctx.scale(1, -0.45);
    this.player.render(ctx);
    ctx.restore();

    // Dynamic lighting glow around player
    const glow = ctx.createRadialGradient(
      this.player.x + this.player.width / 2,
      this.player.y + this.player.height / 2,
      8,
      this.player.x + this.player.width / 2,
      this.player.y + this.player.height / 2,
      110
    );
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(this.player.x - 90, this.player.y - 90, 220, 220);

    // Animated player character
    this.player.render(ctx);

    // Wind gust particles & warning banner
    this.wind.render(ctx);

    // Premium HUD & Level 1 Guided Tutorial
    this.hud.render(ctx, {
      score: this.score,
      elapsedTime: this.elapsedTime,
      rpm: this.rpm,
      maxRpm: this.maxRpm,
      assemblies: this.icefield.assemblies,
      tokensCollected: this.tokensCollected,
      tokensOnLedges: this.tokens.length,
      distance: this.distance,
    });
    this.level.render(ctx, width);
  }
}
