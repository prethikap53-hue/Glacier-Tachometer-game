/**
 * Premium ice-themed HUD displaying score, timer, flywheel speed,
 * redline indicators, token status, expedition progress, and objectives.
 */
export class Hud {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.targetDistance = 5000;
  }

  render(ctx, data) {
    const {
      score,
      elapsedTime,
      rpm,
      maxRpm,
      assemblies,
      tokensCollected,
      tokensOnLedges,
      distance,
    } = data;

    this._renderTopLeftPanel(ctx, score, elapsedTime, tokensCollected, tokensOnLedges);
    this._renderTopRightObjectives(ctx, distance, assemblies, tokensCollected);
    this._renderTachometerAndRedline(ctx, rpm, maxRpm, assemblies);
  }

  _renderTopLeftPanel(ctx, score, elapsedTime, tokensCollected, tokensOnLedges) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 19, 31, 0.78)';
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, 18, 16, 260, 102, 10);
    ctx.fill();
    ctx.stroke();

    // Score
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 22px "Segoe UI", sans-serif';
    ctx.fillText(`SCORE: ${score}`, 32, 44);

    // Timer (MM:SS)
    const mins = Math.floor(elapsedTime / 60);
    const secs = Math.floor(elapsedTime % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    ctx.fillStyle = '#9be2ff';
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillText(`TIME: ${timeStr}`, 32, 72);

    // Token status
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText(`TOKENS: ${tokensCollected}  (${tokensOnLedges} on ledges)`, 32, 98);
    ctx.restore();
  }

  _renderTopRightObjectives(ctx, distance, assemblies, tokensCollected) {
    const panelW = 290;
    const panelX = this.width - panelW - 18;
    const panelY = 16;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 19, 31, 0.78)';
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, panelX, panelY, panelW, 112, 10);
    ctx.fill();
    ctx.stroke();

    // Progress bar
    const progress = Math.min(1, distance / this.targetDistance);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`EXPEDITION PROGRESS: ${Math.floor(progress * 100)}%`, panelX + 14, panelY + 26);

    ctx.fillStyle = '#13354f';
    this._roundRect(ctx, panelX + 14, panelY + 34, panelW - 28, 10, 5);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    this._roundRect(ctx, panelX + 14, panelY + 34, (panelW - 28) * progress, 10, 5);
    ctx.fill();

    // Current Objective
    const inRedline = assemblies.some((a) => a.rpm >= a.redlineRpm);
    const objective = inRedline
      ? '⚠ Brake Flywheel [Q] to exit Redline!'
      : tokensCollected < 3
        ? '• Collect Ledge Tokens before Wind Gusts'
        : '• Maintain RPM & Reach 5,000m';

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.fillText('CURRENT OBJECTIVE', panelX + 14, panelY + 68);

    ctx.fillStyle = inRedline ? '#ff6b6b' : '#e0f7ff';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText(objective, panelX + 14, panelY + 90);
    ctx.restore();
  }

  _renderTachometerAndRedline(ctx, rpm, maxRpm, assemblies) {
    const cx = this.width - 110;
    const cy = this.height - 105;
    const radius = 80;
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;

    // Peak flywheel RPM among assemblies
    const peakAssembly = assemblies.reduce(
      (best, a) => (a.rpm > best.rpm ? a : best),
      assemblies[0] || { rpm: 0, maxRpm: 1, redlineRpm: 1, redlineTimer: 0, failureDuration: 1 }
    );

    const ratio = Math.min(1, rpm / maxRpm);
    const needleAngle = startAngle + (endAngle - startAngle) * ratio;
    const redlineStart = startAngle + (endAngle - startAngle) * 0.8;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 19, 31, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Base track
    ctx.strokeStyle = '#1d4d73';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 12, startAngle, endAngle);
    ctx.stroke();

    // Redline zone
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 12, redlineStart, endAngle);
    ctx.stroke();

    // Active RPM arc
    ctx.strokeStyle = ratio > 0.8 ? '#ff4d4d' : '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 12, startAngle, needleAngle);
    ctx.stroke();

    // Needle
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAngle) * (radius - 20), cy + Math.sin(needleAngle) * (radius - 20));
    ctx.stroke();

    // Readouts
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(rpm)} RPM`, cx, cy + 32);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText(`FLYWHEEL: ${Math.round(peakAssembly.rpm)}`, cx, cy + 50);

    // Redline warning badge
    if (peakAssembly.rpm >= peakAssembly.redlineRpm) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.fillText('REDLINE WARNING', cx, cy - radius - 12);
    }

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
