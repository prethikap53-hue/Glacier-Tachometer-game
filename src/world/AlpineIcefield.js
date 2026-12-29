import { CrevasseTachometerAssembly } from './CrevasseTachometerAssembly.js';

/**
 * Layered parallax alpine icefield environment with snow-covered mountains,
 * moving clouds, crevasses, ice bridges, frozen platforms, and snow particles.
 */
export class AlpineIcefield {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.scroll = 0;

    this.clouds = this._createClouds(8);
    this.snowParticles = this._createSnow(110);
    this.configureLevel(1);
  }

  configureLevel(level = 1) {
    this.level = level;
    if (level >= 2) {
      // Level 2: Split lanes, exposed ledges, moving snow cornices, 3 assemblies
      this.platforms = [
        { x: 110, y: 210, w: 150, h: 22, guarded: false, moving: false },
        { x: 460, y: 360, w: 280, h: 22, guarded: false, moving: false }, // Split upper lane
        { x: 860, y: 230, w: 155, h: 22, guarded: false, moving: false },
        { x: 260, y: 460, w: 130, h: 20, guarded: false, moving: true, baseX: 260, range: 95, speed: 1.4 },
        { x: 820, y: 450, w: 130, h: 20, guarded: false, moving: true, baseX: 820, range: 85, speed: 1.7 },
      ];
      this.crevasses = [
        { x: 210, w: 92, bridge: true, narrow: true },
        { x: 590, w: 88, bridge: true, narrow: true },
        { x: 960, w: 96, bridge: true, narrow: true },
      ];
    } else {
      this.platforms = this._createPlatforms();
      this.crevasses = this._createCrevasses();
    }

    this.assemblies = this.crevasses.map(
      (cr) => new CrevasseTachometerAssembly(cr.x, cr.w, this.height - 86)
    );
  }

  _createClouds(count) {
    const clouds = [];
    for (let i = 0; i < count; i++) {
      clouds.push({
        x: Math.random() * this.width,
        y: 45 + Math.random() * 165,
        w: 110 + Math.random() * 130,
        h: 28 + Math.random() * 20,
        speed: 10 + Math.random() * 22,
        alpha: 0.25 + Math.random() * 0.3,
      });
    }
    return clouds;
  }

  _createSnow(count) {
    const flakes = [];
    for (let i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1 + Math.random() * 2.8,
        vy: 35 + Math.random() * 70,
        vx: -22 + Math.random() * 44,
        alpha: 0.3 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return flakes;
  }

  _createPlatforms() {
    return [
      { x: 140, y: 220, w: 180, h: 24, guarded: true },
      { x: 540, y: 390, w: 210, h: 24, guarded: true },
      { x: 920, y: 260, w: 190, h: 24, guarded: true },
    ];
  }

  _createCrevasses() {
    return [
      { x: 260, w: 120, bridge: true },
      { x: 820, w: 145, bridge: true },
    ];
  }

  update(dt, scrollDelta = 0) {
    this.time += dt;
    this.scroll += scrollDelta;

    // Move snow cornices
    for (const p of this.platforms) {
      if (p.moving) {
        p.x = p.baseX + Math.sin(this.time * p.speed) * p.range;
      }
    }

    // Coupled drive-line physics between adjacent assemblies (equal & opposite torque)
    const couplingStiffness = 1.8;
    for (let i = 0; i < this.assemblies.length - 1; i++) {
      const a = this.assemblies[i];
      const b = this.assemblies[i + 1];
      const torqueTransfer = couplingStiffness * (a.angularVelocityA - b.angularVelocityA);
      a.addCouplingTorque(-torqueTransfer);
      b.addCouplingTorque(torqueTransfer);
    }

    for (const a of this.assemblies) {
      a.update(dt);
    }

    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.w > this.width) {
        c.x = -c.w;
      }
    }

    for (const f of this.snowParticles) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(this.time * 1.5 + f.phase) * 15) * dt;
      if (f.y > this.height + 6) {
        f.y = -6;
        f.x = Math.random() * this.width;
      }
      if (f.x < -8) f.x = this.width + 8;
      if (f.x > this.width + 8) f.x = -8;
    }
  }

  render(ctx, playerBounds = null) {
    this._renderSky(ctx);
    this._renderClouds(ctx);
    this._renderParallaxMountains(ctx, 0.15, '#102e47', '#d8f1ff', 210);
    this._renderParallaxMountains(ctx, 0.35, '#0b2236', '#a8dcf5', 310);
    this._renderIcefieldFloorAndCrevasses(ctx);
    this._renderCouplingShafts(ctx);
    for (const a of this.assemblies) {
      const near = playerBounds ? a.isPlayerNear(playerBounds) : false;
      a.render(ctx, near);
    }
    this._renderFrozenPlatforms(ctx);
    this._renderSnow(ctx);
  }

  _renderSky(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#051424');
    grad.addColorStop(0.55, '#0d2d4a');
    grad.addColorStop(1, '#164769');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _renderClouds(ctx) {
    // Coupled drive-line physics between adjacent assemblies (equal & opposite torque)
    const couplingStiffness = 1.8;
    for (let i = 0; i < this.assemblies.length - 1; i++) {
      const a = this.assemblies[i];
      const b = this.assemblies[i + 1];
      const torqueTransfer = couplingStiffness * (a.angularVelocityA - b.angularVelocityA);
      a.addCouplingTorque(-torqueTransfer);
      b.addCouplingTorque(torqueTransfer);
    }

    for (const a of this.assemblies) {
      a.update(dt);
    }

    for (const c of this.clouds) {
      ctx.fillStyle = `rgba(215, 242, 255, ${c.alpha})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.25, c.y + 6, c.w * 0.3, c.h * 0.4, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.25, c.y + 6, c.w * 0.32, c.h * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderParallaxMountains(ctx, factor, bodyColor, snowColor, baseY) {
    const shift = (this.scroll * factor) % this.width;
    const drawRange = (offsetX) => {
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(offsetX, this.height);
      ctx.lineTo(offsetX, baseY + 140);
      ctx.lineTo(offsetX + 180, baseY - 20);
      ctx.lineTo(offsetX + 380, baseY + 110);
      ctx.lineTo(offsetX + 620, baseY - 60);
      ctx.lineTo(offsetX + 860, baseY + 95);
      ctx.lineTo(offsetX + 1080, baseY - 30);
      ctx.lineTo(offsetX + this.width, baseY + 100);
      ctx.lineTo(offsetX + this.width, this.height);
      ctx.closePath();
      ctx.fill();

      // Snow caps
      ctx.fillStyle = snowColor;
      const peaks = [
        [offsetX + 180, baseY - 20, 62],
        [offsetX + 620, baseY - 60, 84],
        [offsetX + 1080, baseY - 30, 68],
      ];
      for (const [px, py, spread] of peaks) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - spread * 0.55, py + spread * 0.55);
        ctx.lineTo(px - spread * 0.12, py + spread * 0.42);
        ctx.lineTo(px + spread * 0.18, py + spread * 0.54);
        ctx.lineTo(px + spread * 0.55, py + spread * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    };

    drawRange(-shift);
    drawRange(this.width - shift);
  }

  _renderCouplingShafts(ctx) {
    for (let i = 0; i < this.assemblies.length - 1; i++) {
      const a = this.assemblies[i];
      const b = this.assemblies[i + 1];
      const y = this.height - 46;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(a.x, y);
      ctx.lineTo(b.x, y);
      ctx.stroke();
    }
  }

  _renderIcefieldFloorAndCrevasses(ctx) {
    const floorY = this.height - 86;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, this.height);
    floorGrad.addColorStop(0, '#1e5273');
    floorGrad.addColorStop(1, '#091f30');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, this.width, 86);

    // Crevasses & Ice Bridges
    for (const cr of this.crevasses) {
      // Deep dark crevasse chasm
      ctx.fillStyle = '#030b12';
      ctx.beginPath();
      ctx.moveTo(cr.x, floorY);
      ctx.lineTo(cr.x + 18, this.height);
      ctx.lineTo(cr.x + cr.w - 18, this.height);
      ctx.lineTo(cr.x + cr.w, floorY);
      ctx.closePath();
      ctx.fill();

      // Glowing icy walls
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Translucent ice bridge spanning the crevasse
      if (cr.bridge) {
        ctx.fillStyle = 'rgba(165, 243, 252, 0.78)';
        ctx.fillRect(cr.x - 8, floorY - 4, cr.w + 16, 12);
        ctx.strokeStyle = '#e0f7ff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cr.x - 8, floorY - 4, cr.w + 16, 12);
      }
    }
  }

  _renderFrozenPlatforms(ctx) {
    for (const p of this.platforms) {
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, '#e0f7ff');
      grad.addColorStop(0.35, '#7dd3fc');
      grad.addColorStop(1, '#1d5c82');

      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      // Protected ledge guard-rails
      if (p.guarded) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(p.x, p.y - 14, 6, 14);
        ctx.fillRect(p.x + p.w - 6, p.y - 14, 6, 14);
      } else if (p.moving) {
        // Snow cornice overhang indicator
        ctx.fillStyle = '#f0f9ff';
        ctx.fillRect(p.x - 4, p.y - 4, p.w + 8, 6);
      }
    }
  }

  _renderSnow(ctx) {
    for (const f of this.snowParticles) {
      ctx.fillStyle = `rgba(236, 248, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
