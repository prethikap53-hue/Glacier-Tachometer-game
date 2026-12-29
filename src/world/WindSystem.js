/**
 * Periodic wind gust system with pre-gust warnings, wind streak particles,
 * and directional force output for physics-based token movement.
 */
export class WindSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.phase = 'idle'; // 'idle' | 'warning' | 'gust'
    this.timer = 4.5;
    this.direction = 1; // 1 = right, -1 = left
    this.gustStrength = 420;

    this.streaks = this._createStreaks(36);
  }

  _createStreaks(count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        len: 40 + Math.random() * 80,
        speed: 550 + Math.random() * 450,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }
    return list;
  }

  getWindForce() {
    return this.phase === 'gust' ? this.direction * this.gustStrength : 0;
  }

  update(dt) {
    this.timer -= dt;

    if (this.timer <= 0) {
      if (this.phase === 'idle') {
        this.phase = 'warning';
        this.timer = 1.8 + Math.random() * 0.6;
        this.direction = Math.random() < 0.5 ? -1 : 1;
        this.gustStrength = 380 + Math.random() * 240;
      } else if (this.phase === 'warning') {
        this.phase = 'gust';
        this.timer = 2.2 + Math.random() * 1.6;
      } else {
        this.phase = 'idle';
        this.timer = 3.5 + Math.random() * 3.5;
      }
    }

    if (this.phase === 'warning' || this.phase === 'gust') {
      const speedMult = this.phase === 'gust' ? 1.0 : 0.35;
      for (const s of this.streaks) {
        s.x += this.direction * s.speed * speedMult * dt;
        if (this.direction > 0 && s.x > this.width + s.len) {
          s.x = -s.len;
          s.y = Math.random() * this.height;
        } else if (this.direction < 0 && s.x < -s.len) {
          s.x = this.width + s.len;
          s.y = Math.random() * this.height;
        }
      }
    }
  }

  render(ctx) {
    if (this.phase === 'idle') return;

    // Wind streak particles
    const alphaMult = this.phase === 'gust' ? 1.0 : 0.3;
    ctx.lineWidth = 2;
    for (const s of this.streaks) {
      ctx.strokeStyle = `rgba(200, 244, 255, ${(s.alpha * alphaMult).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.len * this.direction, s.y);
      ctx.stroke();
    }

    // Visible wind warning banner
    if (this.phase === 'warning') {
      const arrow = this.direction > 0 ? '▶▶' : '◀◀';
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${arrow} WIND GUST INCOMING (${this.timer.toFixed(1)}s) ${arrow}`, this.width / 2, 78);
      ctx.restore();
    } else if (this.phase === 'gust') {
      const arrow = this.direction > 0 ? '▶▶' : '◀◀';
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.95)';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${arrow} GALE FORCE WIND ${arrow}`, this.width / 2, 78);
      ctx.restore();
    }
  }
}
