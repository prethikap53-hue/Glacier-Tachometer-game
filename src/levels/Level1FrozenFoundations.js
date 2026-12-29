/**
 * Level 1: Frozen Foundations
 * Introduces basic tachometer controls, simple coupled flywheels,
 * protected ledges, guided tutorial, and progressive speed-control challenges.
 */
export class Level1FrozenFoundations {
  constructor() {
    this.title = 'LEVEL 1: FROZEN FOUNDATIONS';
    this.step = 0;
    this.bannerTimer = 3.0;
    this.challengeTimer = 0;
    this.redlineWarningActive = false;
  }

  update(dt, input, player, assemblies, tokensCollected, windPhase = 'idle') {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
    }

    const bothSafe = assemblies.every((a) => a.rpm < a.redlineRpm);
    this.redlineWarningActive = !bothSafe;

    // Guided Tutorial Steps (0..3)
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
        this.challengeTimer = 0;
      }
    } else if (this.step === 4) {
      // Challenge 1: Keep BOTH flywheels between 400 RPM and Redline for 6s
      const bothInBand = assemblies.every((a) => a.rpm >= 400 && a.rpm < a.redlineRpm);
      if (bothInBand) {
        this.challengeTimer += dt;
        if (this.challengeTimer >= 6.0) {
          this.step = 5;
          this.challengeTimer = 0;
        }
      } else {
        this.challengeTimer = Math.max(0, this.challengeTimer - dt * 0.5);
      }
    } else if (this.step === 5) {
      // Challenge 2: Survive wind gust & collect 3+ tokens while keeping both flywheels below Redline
      if (bothSafe && (windPhase === 'gust' || tokensCollected >= 3)) {
        this.challengeTimer += dt;
        if (this.challengeTimer >= 5.0 && tokensCollected >= 3) {
          this.step = 6;
          this.challengeTimer = 0;
        }
      }
    } else if (this.step === 6) {
      // Challenge 3: High-speed mastery — both flywheels >= 550 RPM & below Redline for 8s
      const highSpeedSafe = assemblies.every((a) => a.rpm >= 550 && a.rpm < a.redlineRpm);
      if (highSpeedSafe) {
        this.challengeTimer += dt;
        if (this.challengeTimer >= 8.0) {
          this.step = 7;
        }
      } else {
        this.challengeTimer = Math.max(0, this.challengeTimer - dt * 0.5);
      }
    }
  }

  getPrompt() {
    if (this.redlineWarningActive) {
      return '⚠ REDLINE ALERT: Hold [Q] near a Flywheel to brake BOTH coupled flywheels below Redline!';
    }

    switch (this.step) {
      case 0:
        return 'TUTORIAL (1/4): Move left or right using A / D or Arrow Keys';
      case 1:
        return 'TUTORIAL (2/4): Press W, Up Arrow, or Space to jump onto a Protected Ledge';
      case 2:
        return 'TUTORIAL (3/4): Stand by a Flywheel Control Point and hold [E] to rev or [Q] to brake';
      case 3:
        return 'TUTORIAL (4/4): Collect a Golden Token from a Protected Ledge';
      case 4:
        return `CHALLENGE 1: Keep BOTH flywheels 400+ RPM & below Redline (${this.challengeTimer.toFixed(1)}/6.0s)`;
      case 5:
        return 'CHALLENGE 2: Protect & collect 3 Tokens through Wind Gusts without hitting Redline';
      case 6:
        return `CHALLENGE 3: Hold BOTH flywheels 550+ RPM & below Redline (${this.challengeTimer.toFixed(1)}/8.0s)`;
      default:
        return 'FROZEN FOUNDATIONS MASTERED! Keep flywheels below Redline & push for 5,000m!';
    }
  }

  render(ctx, width) {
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

    ctx.save();
    ctx.fillStyle = this.redlineWarningActive ? 'rgba(127, 29, 29, 0.88)' : 'rgba(6, 19, 31, 0.82)';
    ctx.strokeStyle = this.redlineWarningActive ? '#ef4444' : '#67e8f9';
    ctx.lineWidth = 1.5;
    ctx.fillRect(18, 668, 720, 36);
    ctx.strokeRect(18, 668, 720, 36);

    ctx.fillStyle = this.redlineWarningActive ? '#fecaca' : '#bae6fd';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(this.getPrompt(), 32, 691);
    ctx.restore();
  }
}
