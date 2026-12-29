import { Collision } from '../engine/Collision.js';

/**
 * Interactive crevasse-bridge tachometer assembly with coupled flywheels,
 * rotating shafts, speed indicator, and a mechanical control point.
 */
export class CrevasseTachometerAssembly {
  constructor(crevasseX, crevasseWidth, floorY) {
    this.crevasseX = crevasseX;
    this.crevasseWidth = crevasseWidth;
    this.floorY = floorY;

    // Assembly base positioned on the left edge of the crevasse
    this.x = crevasseX - 46;
    this.y = floorY - 78;

    this.rpm = 600;
    this.targetRpm = 600;
    this.maxRpm = 4800;
    this.angleA = 0;
    this.angleB = 0;
    this.bridgeDeployed = true;

    // Mechanical control point (lever/valve)
    this.controlPoint = {
      x: this.x - 18,
      y: floorY - 42,
      width: 28,
      height: 42,
      engaged: false,
      cooldown: 0,
    };
  }

  /**
   * Checks if player is within interaction range of the mechanical control point.
   */
  isPlayerNear(playerBounds) {
    const zone = {
      x: this.controlPoint.x - 28,
      y: this.controlPoint.y - 24,
      width: this.controlPoint.width + 56,
      height: this.controlPoint.height + 34,
    };
    return Collision.rectRect(playerBounds, zone);
  }

  /**
   * Toggles or boosts the mechanical control point.
   */
  activate() {
    if (this.controlPoint.cooldown > 0) return false;
    this.controlPoint.engaged = !this.controlPoint.engaged;
    this.controlPoint.cooldown = 0.25;
    this.targetRpm = this.controlPoint.engaged ? 4200 : 900;
    this.bridgeDeployed = this.controlPoint.engaged;
    return true;
  }

  update(dt) {
    if (this.controlPoint.cooldown > 0) {
      this.controlPoint.cooldown -= dt;
    }

    // Smooth RPM interpolation
    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, 3.5 * dt);

    // Coupled flywheel angular velocities (1 : -1.6 gear ratio)
    const omega = (this.rpm / 60) * Math.PI * 0.12;
    this.angleA += omega * dt;
    this.angleB -= omega * 1.6 * dt;
  }

  render(ctx, playerNear = false) {
    const cx = this.x;
    const cy = this.y;

    // Rotating horizontal drive shaft connecting assembly to bridge
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx + 10, cy + 28, 48, 8);
    const shaftStripe = ((this.angleA * 12) % 12 + 12) % 12;
    ctx.fillStyle = '#94a3b8';
    for (let sx = cx + 12 + shaftStripe; sx < cx + 56; sx += 12) {
      ctx.fillRect(sx, cy + 28, 4, 8);
    }

    // Coupled Flywheel A (primary)
    this._drawFlywheel(ctx, cx, cy + 32, 22, this.angleA, '#1e3a5f', '#7dd3fc');
    // Coupled Flywheel B (secondary, geared)
    this._drawFlywheel(ctx, cx + 28, cy + 12, 14, this.angleB, '#0f2942', '#38bdf8');

    // Speed Indicator Gauge
    const gx = cx + 6;
    const gy = cy - 16;
    const gr = 16;
    ctx.fillStyle = '#06131f';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2;
    ctx.stroke();

    const ratio = Math.min(1, this.rpm / this.maxRpm);
    const needleAngle = Math.PI * 0.75 + ratio * Math.PI * 1.5;
    ctx.strokeStyle = ratio > 0.7 ? '#ff595e' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleAngle) * (gr - 4), gy + Math.sin(needleAngle) * (gr - 4));
    ctx.stroke();

    // Mechanical Control Point (lever)
    const cp = this.controlPoint;
    ctx.fillStyle = '#334155';
    ctx.fillRect(cp.x + 6, cp.y + 18, 16, 24);

    ctx.save();
    ctx.translate(cp.x + 14, cp.y + 22);
    ctx.rotate(cp.engaged ? 0.55 : -0.45);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22);
    ctx.stroke();

    ctx.fillStyle = cp.engaged ? '#22d3ee' : '#ff6b4a';
    ctx.beginPath();
    ctx.arc(0, -22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Interaction prompt when player is near
    if (playerNear) {
      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('[E] CONTROL', cp.x + 14, cp.y - 14);
    }
  }

  _drawFlywheel(ctx, cx, cy, r, angle, fill, rim) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }

    ctx.restore();
  }
}
