import { Collision } from '../engine/Collision.js';

/**
 * Interactive crevasse-bridge tachometer assembly with coupled flywheel
 * rotational physics (angular velocity, torque, inertia, damping, gear ratio).
 */
export class CrevasseTachometerAssembly {
  constructor(crevasseX, crevasseWidth, floorY) {
    this.crevasseX = crevasseX;
    this.crevasseWidth = crevasseWidth;
    this.floorY = floorY;

    this.x = crevasseX - 46;
    this.y = floorY - 78;

    // Rotational physics variables (radians/sec)
    this.angularVelocityA = 4.0;
    this.gearRatio = 1.6;
    this.angularVelocityB = -this.angularVelocityA * this.gearRatio;

    this.inertiaA = 2.4;
    this.inertiaB = 1.1;
    this.effectiveInertia = this.inertiaA + this.inertiaB * (this.gearRatio * this.gearRatio);
    this.damping = 0.45;
    this.driveTorque = 28.0;
    this.brakeTorque = 36.0;
    this.maxAngularVelocity = 85.0;

    this.angleA = 0;
    this.angleB = 0;
    this.rpm = this._computeRpm(this.angularVelocityA);
    this.maxRpm = this._computeRpm(this.maxAngularVelocity);
    this.redlineRpm = this.maxRpm * 0.8;
    this.redlineTimer = 0;
    this.failureDuration = 2.5; // seconds in redline before mechanical failure
    this.hasFailed = false;
    this.bridgeDeployed = true;

    this.controlPoint = {
      x: this.x - 18,
      y: floorY - 42,
      width: 28,
      height: 42,
      appliedTorque: 0,
    };
    this.couplingTorque = 0;
    this.sparks = [];
  }

  _computeRpm(omega) {
    return (Math.abs(omega) * 60) / (Math.PI * 2);
  }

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
   * Applies mechanical torque based on player interaction.
   * @param {number} direction +1 to accelerate, -1 to brake, 0 for coasting
   */
  applyMechanicalInput(direction) {
    if (direction > 0) {
      this.controlPoint.appliedTorque = this.driveTorque;
    } else if (direction < 0) {
      this.controlPoint.appliedTorque = -this.brakeTorque;
    } else {
      this.controlPoint.appliedTorque = 0;
    }
  }

  /**
   * Adds external coupling torque from a connected flywheel assembly.
   */
  addCouplingTorque(torque) {
    this.couplingTorque += torque;
  }

  update(dt) {
    // Net torque = applied mechanical torque + coupling torque - viscous damping
    const netTorque =
      this.controlPoint.appliedTorque + this.couplingTorque - this.damping * this.angularVelocityA;
    const angularAccel = netTorque / this.effectiveInertia;

    this.angularVelocityA += angularAccel * dt;
    this.angularVelocityA = Math.max(0, Math.min(this.maxAngularVelocity, this.angularVelocityA));

    // Coupled flywheel B via gear ratio
    this.angularVelocityB = -this.angularVelocityA * this.gearRatio;

    // Integrate angles
    this.angleA += this.angularVelocityA * dt;
    this.angleB += this.angularVelocityB * dt;

    // Update RPM readout
    this.rpm = this._computeRpm(this.angularVelocityA);

    // Redline safety limit check
    if (this.rpm >= this.redlineRpm) {
      this.redlineTimer += dt;
      if (this.redlineTimer >= this.failureDuration) {
        this.hasFailed = true;
      }
    } else {
      this.redlineTimer = Math.max(0, this.redlineTimer - dt * 1.5);
    }

    // Emit mechanical sparks when revving or in redline
    if ((this.controlPoint.appliedTorque > 0 || this.rpm >= this.redlineRpm) && Math.random() < 0.45) {
      this.sparks.push({
        x: this.x + (Math.random() - 0.5) * 14,
        y: this.y + 32 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 160,
        vy: -60 - Math.random() * 120,
        life: 0.25 + Math.random() * 0.2,
      });
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 420 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    // Reset torques for next frame
    this.controlPoint.appliedTorque = 0;
    this.couplingTorque = 0;
  }

  render(ctx, playerNear = false) {
    const cx = this.x;
    const cy = this.y;

    // Rotating horizontal drive shaft
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx + 10, cy + 28, 48, 8);
    const shaftStripe = ((this.angleA * 12) % 12 + 12) % 12;
    ctx.fillStyle = '#94a3b8';
    for (let sx = cx + 12 + shaftStripe; sx < cx + 56; sx += 12) {
      ctx.fillRect(sx, cy + 28, 4, 8);
    }

    // Coupled Flywheel A & B
    this._drawFlywheel(ctx, cx, cy + 32, 22, this.angleA, '#1e3a5f', '#7dd3fc');
    this._drawFlywheel(ctx, cx + 28, cy + 12, 14, this.angleB, '#0f2942', '#38bdf8');

    // Speed Indicator Gauge with Redline Zone
    const gx = cx + 6;
    const gy = cy - 16;
    const gr = 18;
    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    const redlineStartA = startA + (this.redlineRpm / this.maxRpm) * (endA - startA);

    ctx.fillStyle = '#06131f';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();

    // Base arc
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 3, startA, endA);
    ctx.stroke();

    // Redline zone arc
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 3, redlineStartA, endA);
    ctx.stroke();

    const ratio = Math.min(1, this.rpm / this.maxRpm);
    const needleAngle = startA + ratio * (endA - startA);
    const inRedline = this.rpm >= this.redlineRpm;
    ctx.strokeStyle = inRedline ? '#ff4d4d' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleAngle) * (gr - 5), gy + Math.sin(needleAngle) * (gr - 5));
    ctx.stroke();

    // Redline failure countdown bar above gauge
    if (this.redlineTimer > 0) {
      const failRatio = Math.min(1, this.redlineTimer / this.failureDuration);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(gx - 18, gy - gr - 10, 36, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(gx - 18, gy - gr - 10, 36 * failRatio, 5);
    }

    // Mechanical Control Point (lever)
    const cp = this.controlPoint;
    ctx.fillStyle = '#334155';
    ctx.fillRect(cp.x + 6, cp.y + 18, 16, 24);

    ctx.save();
    ctx.translate(cp.x + 14, cp.y + 22);
    const leverTilt = this.rpm > 200 ? 0.45 : -0.45;
    ctx.rotate(leverTilt);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22);
    ctx.stroke();

    ctx.fillStyle = ratio > 0.5 ? '#22d3ee' : '#ff6b4a';
    ctx.beginPath();
    ctx.arc(0, -22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Mechanical sparks
    for (const s of this.sparks) {
      ctx.fillStyle = `rgba(253, 224, 71, ${Math.min(1, s.life * 3).toFixed(2)})`;
      ctx.fillRect(s.x, s.y, 3, 3);
    }

    if (playerNear) {
      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('[E] +RPM  [Q] BRAKE', cp.x + 14, cp.y - 14);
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
