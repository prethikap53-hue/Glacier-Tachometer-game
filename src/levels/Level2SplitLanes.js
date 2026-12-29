/**
 * Level 2: Split Lanes & Dual-Target Flywheel Challenges
 * Requires managing both upper and lower lanes simultaneously under
 * stricter wind gusts, stronger coupling, and dual-target RPM bands.
 */
export class Level2SplitLanes {
  constructor() {
    this.title = 'LEVEL 2: SPLIT LANES';
    this.step = 0;
    this.bannerTimer = 3.0;
    this.challengeTimer = 0;
    this.redlineWarningActive = false;
  }

  update(dt, _input, _player, assemblies, tokensCollected) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
    }

    const anyRedline = assemblies.some((a) => a.rpm >= a.redlineRpm);
    this.redlineWarningActive = anyRedline;

    if (this.step === 0) {
      // Dual-Target Challenge 1: Left & Right assemblies both 450+ RPM & below Redline for 6s
      const first = assemblies[0];
      const last = assemblies[assemblies.length - 1];
      const dualOk =
        first &&
        last &&
        first.rpm >= 450 &&
        first.rpm < first.redlineRpm &&
        last.rpm >= 450 &&
        last.rpm < last.redlineRpm;

      if (dualOk) {
        this.challengeTimer += dt;
        if (this.challengeTimer >= 6.0) {
          this.step = 1;
          this.challengeTimer = 0;
        }
      } else {
        this.challengeTimer = Math.max(0, this.challengeTimer - dt * 0.75);
      }
    } else if (this.step === 1) {
      // Challenge 2: Collect 4 tokens across upper/lower lanes while keeping all 3 assemblies below Redline
      if (!anyRedline && tokensCollected >= 4) {
        this.step = 2;
        this.challengeTimer = 0;
      }
    } else if (this.step === 2) {
      // Challenge 3: All 3 coupled assemblies 550+ RPM & below Redline for 7s
      const allHighSafe = assemblies.every((a) => a.rpm >= 550 && a.rpm < a.redlineRpm);
      if (allHighSafe) {
        this.challengeTimer += dt;
        if (this.challengeTimer >= 7.0) {
          this.step = 3;
          this.challengeTimer = 0;
        }
      } else {
        this.challengeTimer = Math.max(0, this.challengeTimer - dt * 0.85);
      }
    } else if (this.step === 3) {
      // Challenge 4: Synchronize all 3 coupled flywheels within 120 RPM of each other above 480 RPM for 5s
      const rpms = assemblies.map((a) => a.rpm);
      const spread = Math.max(...rpms) - Math.min(...rpms);
      const synced = !anyRedline && rpms.every((r) => r >= 480) && spread <= 120;
      if (synced) {
        this.challengeTimer += dt;
        if (this.challengeTimer >= 5.0) {
          this.step = 7; // Triggers WinState
        }
      } else {
        this.challengeTimer = Math.max(0, this.challengeTimer - dt * 0.7);
      }
    }
  }

  getPrompt() {
    if (this.redlineWarningActive) {
      return '⚠ REDLINE ALERT: Brake [Q] immediately! Coupling will surge adjacent flywheels!';
    }

    switch (this.step) {
      case 0:
        return `DUAL-TARGET (1/4): Hold Left & Right flywheels 450+ RPM & safe (${this.challengeTimer.toFixed(1)}/6.0s)`;
      case 1:
        return 'SPLIT LANES (2/4): Collect 4 Tokens across upper & lower exposed ledges';
      case 2:
        return `FINAL SURGE (3/4): Hold ALL 3 flywheels 550+ RPM & below Redline (${this.challengeTimer.toFixed(1)}/7.0s)`;
      case 3:
        return `SYNC CHALLENGE (4/4): Keep all 3 flywheels within 120 RPM of each other (${this.challengeTimer.toFixed(1)}/5.0s)`;
      default:
        return 'LEVEL 2 COMPLETE!';
    }
  }

  render(ctx, width) {
    if (this.bannerTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 19, 31, 0.85)';
      ctx.fillRect(width / 2 - 220, 125, 440, 44);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(width / 2 - 220, 125, 440, 44);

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
