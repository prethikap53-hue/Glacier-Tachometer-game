/**
 * Animated 2D alpine explorer character with smooth movement physics
 * and procedural animations for idle, walk, run, jump, land, and interact.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 40;
    this.height = 58;

    this.vx = 0;
    this.vy = 0;

    this.walkSpeed = 280;
    this.runSpeed = 460;
    this.accel = 2400;
    this.friction = 2000;
    this.gravity = 1650;
    this.jumpForce = -640;

    this.facing = 1; // 1 = right, -1 = left
    this.onGround = false;
    this.state = 'idle'; // 'idle' | 'walk' | 'run' | 'jump' | 'land' | 'interact'

    this.animTime = 0;
    this.landTimer = 0;
    this.interactTimer = 0;
  }

  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  update(dt, input, boundsWidth, groundY, platforms = []) {
    this.animTime += dt;

    // Horizontal input
    let moveDir = 0;
    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) moveDir -= 1;
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) moveDir += 1;

    const isRunning = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
    const maxSpeed = isRunning ? this.runSpeed : this.walkSpeed;

    if (moveDir !== 0) {
      this.facing = moveDir;
      this.vx += moveDir * this.accel * dt;
      if (Math.abs(this.vx) > maxSpeed) {
        this.vx = Math.sign(this.vx) * maxSpeed;
      }
    } else {
      // Smooth deceleration
      const drop = this.friction * dt;
      if (Math.abs(this.vx) <= drop) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * drop;
      }
    }

    // Jump input
    if (
      this.onGround &&
      (input.wasPressed('ArrowUp') || input.wasPressed('KeyW') || input.wasPressed('Space'))
    ) {
      this.vy = this.jumpForce;
      this.onGround = false;
      this.state = 'jump';
    }

    // Interaction input
    if (input.wasPressed('KeyE') || input.wasPressed('KeyF')) {
      this.interactTimer = 0.35;
    }

    // Gravity
    this.vy += this.gravity * dt;

    // Integrate position
    this.x += this.vx * dt;
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt;

    // Clamp horizontal bounds
    this.x = Math.max(16, Math.min(boundsWidth - this.width - 16, this.x));

    // Platform & ground collision
    let landedNow = false;
    const wasOnGround = this.onGround;
    this.onGround = false;

    // Check frozen platforms when falling
    if (this.vy >= 0) {
      for (const p of platforms) {
        const withinX = this.x + this.width > p.x + 6 && this.x < p.x + p.w - 6;
        if (withinX && prevBottom <= p.y + 8 && this.y + this.height >= p.y) {
          this.y = p.y - this.height;
          this.vy = 0;
          this.onGround = true;
          if (!wasOnGround) landedNow = true;
          break;
        }
      }
    }

    // Check main icefield floor
    if (this.y + this.height >= groundY) {
      this.y = groundY - this.height;
      this.vy = 0;
      this.onGround = true;
      if (!wasOnGround) landedNow = true;
    }

    if (landedNow) {
      this.landTimer = 0.16;
    }

    // Timers
    if (this.landTimer > 0) this.landTimer -= dt;
    if (this.interactTimer > 0) this.interactTimer -= dt;

    // Determine animation state
    if (this.interactTimer > 0) {
      this.state = 'interact';
    } else if (!this.onGround) {
      this.state = 'jump';
    } else if (this.landTimer > 0) {
      this.state = 'land';
    } else if (Math.abs(this.vx) > this.walkSpeed * 1.05) {
      this.state = 'run';
    } else if (Math.abs(this.vx) > 20) {
      this.state = 'walk';
    } else {
      this.state = 'idle';
    }

    return isRunning;
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.width / 2;
    const bottomY = this.y + this.height;

    ctx.translate(cx, bottomY);
    ctx.scale(this.facing, 1);

    // Squash & stretch for landing / jumping
    let scaleX = 1;
    let scaleY = 1;
    if (this.state === 'land') {
      scaleX = 1.16;
      scaleY = 0.84;
    } else if (this.state === 'jump') {
      scaleX = 0.92;
      scaleY = 1.08;
    }
    ctx.scale(scaleX, scaleY);

    // Animation cycle angles
    const speedFactor = this.state === 'run' ? 14 : this.state === 'walk' ? 8 : 2.5;
    const swing =
      this.state === 'run' || this.state === 'walk'
        ? Math.sin(this.animTime * speedFactor) * (this.state === 'run' ? 0.65 : 0.4)
        : 0;

    // Trailing scarf
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -40);
    ctx.quadraticCurveTo(-18, -38 + Math.sin(this.animTime * 8) * 4, -26, -30);
    ctx.stroke();

    // Back leg
    this._drawLimb(ctx, -4, -20, -swing, 20, '#1e3a5f', 6);
    // Front leg
    this._drawLimb(ctx, 4, -20, swing, 20, '#2b5876', 6);

    // Torso (parka)
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.roundRect(-11, -42, 22, 24, 6);
    ctx.fill();

    // Head & Arctic Goggles
    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.arc(0, -50, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(1, -53, 8, 5);

    // Arm (reaches forward during interact)
    if (this.state === 'interact') {
      this._drawLimb(ctx, 4, -36, -1.25, 18, '#ffd166', 5);
      // Interaction pulse ring
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(20, -34, 10 + (0.35 - this.interactTimer) * 35, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      this._drawLimb(ctx, 2, -36, -swing * 0.8, 17, '#ffb703', 5);
    }

    ctx.restore();
  }

  _drawLimb(ctx, ox, oy, angle, length, color, width) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, length);
    ctx.stroke();
    ctx.restore();
  }
}
