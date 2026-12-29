/**
 * Lightweight physics-driven token resting on unguarded ledges.
 * Responds to wind force, ledge friction, and gravity when pushed off-edge.
 */
export class Token {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 11;
    this.mass = 1.2;
    this.vx = 0;
    this.vy = 0;
    this.gravity = 980;
    this.ledgeFriction = 140;
    this.onLedge = false;
  }

  update(dt, windForce, platforms) {
    // Apply wind acceleration (F = ma -> a = F / m)
    const ax = windForce / this.mass;
    this.vx += ax * dt;

    // Apply ledge friction when resting on a platform
    if (this.onLedge && Math.abs(windForce) < 1) {
      const drop = this.ledgeFriction * dt;
      if (Math.abs(this.vx) <= drop) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * drop;
      }
    }

    // Gravity when not supported by a ledge
    if (!this.onLedge) {
      this.vy += this.gravity * dt;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Check if still supported by any unguarded ledge
    this.onLedge = false;
    for (const p of platforms) {
      const withinX = this.x >= p.x && this.x <= p.x + p.w;
      const atTop = Math.abs(this.y + this.radius - p.y) <= 8 && this.vy >= 0;
      if (withinX && atTop) {
        this.y = p.y - this.radius;
        this.vy = 0;
        this.onLedge = true;
        if (p.guarded) {
          if (this.x - this.radius < p.x + 6) {
            this.x = p.x + 6 + this.radius;
            this.vx = Math.abs(this.vx) * 0.4;
          } else if (this.x + this.radius > p.x + p.w - 6) {
            this.x = p.x + p.w - 6 - this.radius;
            this.vx = -Math.abs(this.vx) * 0.4;
          }
        }
        break;
      }
    }
  }

  render(ctx) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
