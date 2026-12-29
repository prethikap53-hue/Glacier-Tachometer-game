/**
 * Level 1: Frozen Foundations
 * Introduces basic tachometer controls, simple coupled flywheels,
 * protected ledges, and a step-by-step guided tutorial.
 */
export class Level1FrozenFoundations {
  constructor() {
    this.title = 'LEVEL 1: FROZEN FOUNDATIONS';
    this.step = 0;
    this.bannerTimer = 3.0;
  }

  update(dt, input, player, assemblies, tokensCollected) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
    }

    if (this.step === 0) {
      if (input.isDown('KeyA') || input.isDown('KeyD') || input.isDown('ArrowLeft') || input.isDown('ArrowRight')) {
        this.step = 1;
      }
    } else if (this.step === 1) {
      if (!player.onGround) {
        this.step = 2;
      }
    } else if (this.step === 2) {
      const near = assemblies.some((a) => a.isPlayerNear(player.getBounds()));
      if (near && (input.isDown('KeyE') || input.isDown('KeyF') || input.isDown('KeyQ'))) {
        this.step = 3;
      }
    } else if (this.step === 3) {
      if (tokensCollected > 0) {
        this.step = 4;
      }
    }
  }

  getPrompt() {
    switch (this.step) {
      case 0:
        return 'TUTORIAL (1/4): Move left or right using A / D or Arrow Keys';
      case 1:
        return 'TUTORIAL (2/4): Press W, Up Arrow, or Space to jump onto a Protected Ledge';
      case 2:
        return 'TUTORIAL (3/4): Stand by a Flywheel Control Point and hold [E] to rev or [Q] to brake';
      case 3:
        return 'TUTORIAL (4/4): Collect a Golden Token from a Protected Ledge';
      default:
        return 'LEVEL 1 ACTIVE: Keep flywheels below Redline & reach 5,000m!';
    }
  }

  render(ctx, width) {
    // Level title banner on start
    if (this.bannerTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 19, 31, 0.82)';
      ctx.fillRect(width / 2 - 240, 125, 480, 44);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(width / 2 - 240, 125, 480, 44);

      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.title, width / 2, 154);
      ctx.restore();
    }

    // Guided tutorial prompt bar at bottom-left
    ctx.save();
    ctx.fillStyle = 'rgba(6, 19, 31, 0.82)';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.5;
    ctx.fillRect(18, 668, 680, 36);
    ctx.strokeRect(18, 668, 680, 36);

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(this.getPrompt(), 32, 691);
    ctx.restore();
  }
}
