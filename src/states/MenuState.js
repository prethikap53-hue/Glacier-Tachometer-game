import { Collision } from '../engine/Collision.js';

export class MenuState {
  constructor(context) {
    this.ctxInfo = context;
    this.time = 0;
    this.activeModal = null; // null | 'settings' | 'howto'
    this.hoveredButton = null;

    // Persistent menu settings
    this.settings = {
      snowIntensity: 'High', // 'Low' | 'Medium' | 'High'
      difficulty: 'Normal',  // 'Chill' | 'Normal' | 'Extreme'
      hudGauge: true,
    };

    this.snowflakes = this._createSnowflakes(140);
    this.gears = [
      { x: 160, y: 560, radius: 74, teeth: 12, speed: 0.45, color: '#2b4c65', rim: '#7ec8e3' },
      { x: 268, y: 632, radius: 48, teeth: 9, speed: -0.7, color: '#1f3a4f', rim: '#5bb5d5' },
      { x: 1120, y: 550, radius: 82, teeth: 14, speed: -0.38, color: '#2b4c65', rim: '#7ec8e3' },
      { x: 1010, y: 635, radius: 44, teeth: 8, speed: 0.72, color: '#1f3a4f', rim: '#5bb5d5' },
    ];
  }

  _createSnowflakes(count) {
    const { width, height } = this.ctxInfo;
    const flakes = [];
    for (let i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.2 + Math.random() * 3.2,
        vy: 28 + Math.random() * 65,
        vx: -18 + Math.random() * 36,
        alpha: 0.35 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return flakes;
  }

  _getButtons() {
    const { width, height } = this.ctxInfo;
    const btnW = 280;
    const btnH = 56;
    const cx = width / 2 - btnW / 2;
    const startY = height * 0.48;
    const gap = 74;

    return [
      { id: 'play', label: 'PLAY', x: cx, y: startY, width: btnW, height: btnH, primary: true },
      { id: 'settings', label: 'SETTINGS', x: cx, y: startY + gap, width: btnW, height: btnH, primary: false },
      { id: 'howto', label: 'HOW TO PLAY', x: cx, y: startY + gap * 2, width: btnW, height: btnH, primary: false },
    ];
  }

  enter() {
    this.activeModal = null;
    this.hoveredButton = null;
  }

  update(dt) {
    this.time += dt;
    const { input, states, width, height } = this.ctxInfo;

    // Update falling snow based on settings
    const activeCount =
      this.settings.snowIntensity === 'Low' ? 45 : this.settings.snowIntensity === 'Medium' ? 90 : 140;

    for (let i = 0; i < activeCount; i++) {
      const f = this.snowflakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(this.time * 1.4 + f.phase) * 14) * dt;

      if (f.y > height + 8) {
        f.y = -8;
        f.x = Math.random() * width;
      }
      if (f.x < -10) f.x = width + 10;
      if (f.x > width + 10) f.x = -10;
    }

    // Modal handling
    if (this.activeModal) {
      if (input.wasPressed('Escape')) {
        this.activeModal = null;
        return;
      }

      if (input.pointer.wasPressed) {
        const px = input.pointer.x;
        const py = input.pointer.y;

        // Close button
        const closeRect = { x: width / 2 + 230, y: height / 2 - 195, width: 38, height: 38 };
        if (Collision.pointInRect(px, py, closeRect)) {
          this.activeModal = null;
          return;
        }

        if (this.activeModal === 'settings') {
          this._handleSettingsClick(px, py);
        }
      }
      return;
    }

    // Main menu button hover & click
    const buttons = this._getButtons();
    this.hoveredButton = null;

    for (const btn of buttons) {
      if (Collision.pointInRect(input.pointer.x, input.pointer.y, btn)) {
        this.hoveredButton = btn.id;
        if (input.pointer.wasPressed) {
          this._activateButton(btn.id);
          return;
        }
      }
    }

    // Keyboard shortcut to launch
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      states.change('playing', { difficulty: this.settings.difficulty });
    }
  }

  _activateButton(id) {
    if (id === 'play') {
      this.ctxInfo.states.change('playing', { difficulty: this.settings.difficulty });
    } else if (id === 'settings') {
      this.activeModal = 'settings';
    } else if (id === 'howto') {
      this.activeModal = 'howto';
    }
  }

  _handleSettingsClick(px, py) {
    const { width, height } = this.ctxInfo;
    const rowX = width / 2 - 210;
    const rowW = 420;

    // Snow intensity row
    if (Collision.pointInRect(px, py, { x: rowX, y: height / 2 - 85, width: rowW, height: 48 })) {
      const order = ['Low', 'Medium', 'High'];
      this.settings.snowIntensity = order[(order.indexOf(this.settings.snowIntensity) + 1) % order.length];
    }
    // Difficulty row
    if (Collision.pointInRect(px, py, { x: rowX, y: height / 2 - 20, width: rowW, height: 48 })) {
      const order = ['Chill', 'Normal', 'Extreme'];
      this.settings.difficulty = order[(order.indexOf(this.settings.difficulty) + 1) % order.length];
    }
    // HUD Gauge row
    if (Collision.pointInRect(px, py, { x: rowX, y: height / 2 + 45, width: rowW, height: 48 })) {
      this.settings.hudGauge = !this.settings.hudGauge;
    }
    // Audio Mute row
    if (Collision.pointInRect(px, py, { x: rowX, y: height / 2 + 110, width: rowW, height: 48 })) {
      this.ctxInfo.audio.toggleMute();
    }
  }

  render(ctx) {
    const { width, height } = this.ctxInfo;

    this._renderSkyAndAurora(ctx, width, height);
    this._renderMountains(ctx, width, height);
    this._renderFrozenWaterfalls(ctx);
    this._renderGlaciers(ctx, width, height);
    this._renderMechanicalElements(ctx, width, height);
    this._renderSnow(ctx);
    this._renderTitle(ctx, width, height);
    this._renderButtons(ctx);

    if (this.activeModal) {
      this._renderModal(ctx, width, height);
    }
  }

  _renderSkyAndAurora(ctx, width, height) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#04101d');
    sky.addColorStop(0.5, '#0b2742');
    sky.addColorStop(1, '#154666');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Subtle aurora ribbon
    ctx.save();
    ctx.globalAlpha = 0.22;
    const aurora = ctx.createLinearGradient(0, 40, width, 240);
    aurora.addColorStop(0, '#14b8a6');
    aurora.addColorStop(0.5, '#38bdf8');
    aurora.addColorStop(1, '#818cf8');
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    for (let x = 0; x <= width; x += 80) {
      const y = 110 + Math.sin(x * 0.006 + this.time * 0.7) * 28;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, 220);
    ctx.lineTo(0, 220);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _renderMountains(ctx, width, height) {
    // Far snowy mountain range
    ctx.fillStyle = '#12334d';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, 420);
    ctx.lineTo(180, 220);
    ctx.lineTo(360, 360);
    ctx.lineTo(580, 170);
    ctx.lineTo(790, 350);
    ctx.lineTo(980, 200);
    ctx.lineTo(1160, 330);
    ctx.lineTo(width, 250);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Snow caps on far peaks
    ctx.fillStyle = '#cdeeff';
    const peaks = [
      [180, 220, 75],
      [580, 170, 95],
      [980, 200, 82],
    ];
    for (const [px, py, spread] of peaks) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - spread * 0.55, py + spread * 0.6);
      ctx.lineTo(px - spread * 0.15, py + spread * 0.45);
      ctx.lineTo(px + spread * 0.15, py + spread * 0.58);
      ctx.lineTo(px + spread * 0.55, py + spread * 0.55);
      ctx.closePath();
      ctx.fill();
    }

    // Midground rocky-ice ridge
    ctx.fillStyle = '#0d263b';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, 470);
    ctx.lineTo(240, 340);
    ctx.lineTo(470, 460);
    ctx.lineTo(740, 330);
    ctx.lineTo(1030, 450);
    ctx.lineTo(width, 370);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  _renderFrozenWaterfalls(ctx) {
    const falls = [
      { x: 225, y: 345, w: 34, h: 220 },
      { x: 726, y: 335, w: 42, h: 245 },
    ];

    for (const f of falls) {
      const grad = ctx.createLinearGradient(f.x, f.y, f.x, f.y + f.h);
      grad.addColorStop(0, '#a5f3fc');
      grad.addColorStop(0.5, '#67e8f9');
      grad.addColorStop(1, '#22d3ee');
      ctx.fillStyle = grad;
      ctx.fillRect(f.x, f.y, f.w, f.h);

      // Crystalline vertical ice streaks & shimmer
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        const sx = f.x + (f.w / 4) * i;
        const shimmerY = f.y + ((this.time * 45 + i * 40) % (f.h - 30));
        ctx.beginPath();
        ctx.moveTo(sx, shimmerY);
        ctx.lineTo(sx, shimmerY + 26);
        ctx.stroke();
      }
    }
  }

  _renderGlaciers(ctx, width, height) {
    // Left & right foreground glacier formations
    ctx.fillStyle = '#1b4965';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, 520);
    ctx.lineTo(130, 465);
    ctx.lineTo(290, 575);
    ctx.lineTo(410, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#256388';
    ctx.beginPath();
    ctx.moveTo(width, height);
    ctx.lineTo(width, 500);
    ctx.lineTo(width - 150, 455);
    ctx.lineTo(width - 320, 570);
    ctx.lineTo(width - 430, height);
    ctx.closePath();
    ctx.fill();

    // Ice floor
    const floorGrad = ctx.createLinearGradient(0, height - 120, 0, height);
    floorGrad.addColorStop(0, '#163d57');
    floorGrad.addColorStop(1, '#091e2e');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, height - 95, width, 95);
  }

  _renderMechanicalElements(ctx, width, height) {
    // Rotating frost-encrusted gears
    for (const g of this.gears) {
      this._drawGear(ctx, g.x, g.y, g.radius, g.teeth, this.time * g.speed, g.color, g.rim);
    }

    // Animated mechanical pressure/tachometer dial on the left glacier
    const dialX = 110;
    const dialY = 435;
    const dialR = 34;
    ctx.fillStyle = '#0b1e2d';
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7ec8e3';
    ctx.lineWidth = 3;
    ctx.stroke();

    const needleAngle = -Math.PI * 0.75 + (Math.sin(this.time * 2.1) * 0.5 + 0.5) * Math.PI * 1.4;
    ctx.strokeStyle = '#ff6b4a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + Math.cos(needleAngle) * (dialR - 8), dialY + Math.sin(needleAngle) * (dialR - 8));
    ctx.stroke();

    // Animated piston rod on right glacier
    const pistonOffset = Math.sin(this.time * 2.6) * 14;
    ctx.fillStyle = '#4a6b82';
    ctx.fillRect(width - 135, height - 165 + pistonOffset, 18, 55);
    ctx.fillStyle = '#8ecae6';
    ctx.fillRect(width - 144, height - 172 + pistonOffset, 36, 12);
  }

  _drawGear(ctx, cx, cy, radius, teeth, angle, fillColor, rimColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2;

    const outerR = radius + 10;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;
      ctx.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * radius, Math.sin(a3) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner hub
    ctx.fillStyle = '#091a28';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _renderSnow(ctx) {
    const activeCount =
      this.settings.snowIntensity === 'Low' ? 45 : this.settings.snowIntensity === 'Medium' ? 90 : 140;

    for (let i = 0; i < activeCount; i++) {
      const f = this.snowflakes[i];
      ctx.fillStyle = `rgba(235, 248, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderTitle(ctx, width, height) {
    ctx.save();
    ctx.textAlign = 'center';

    ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#e8f8ff';
    ctx.font = 'bold 64px "Segoe UI", sans-serif';
    ctx.fillText('GLACIER TACHOMETER', width / 2, height * 0.24);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#9be2ff';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText('ICE-ADVENTURE EDITION', width / 2, height * 0.31);
    ctx.restore();
  }

  _renderButtons(ctx) {
    const buttons = this._getButtons();

    for (const btn of buttons) {
      const isHovered = this.hoveredButton === btn.id;
      ctx.save();

      ctx.fillStyle = btn.primary
        ? isHovered ? '#38bdf8' : '#0284c7'
        : isHovered ? 'rgba(30, 78, 112, 0.92)' : 'rgba(13, 39, 61, 0.85)';

      ctx.strokeStyle = isHovered ? '#e0f7ff' : '#5bb5d5';
      ctx.lineWidth = isHovered ? 3 : 2;

      this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);

      ctx.restore();
    }
  }

  _renderModal(ctx, width, height) {
    ctx.fillStyle = 'rgba(4, 12, 20, 0.78)';
    ctx.fillRect(0, 0, width, height);

    const mw = 540;
    const mh = 410;
    const mx = width / 2 - mw / 2;
    const my = height / 2 - mh / 2;

    ctx.fillStyle = '#0c2336';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.5;
    this._roundRect(ctx, mx, my, mw, mh, 14);
    ctx.fill();
    ctx.stroke();

    // Close button
    const closeX = width / 2 + 230;
    const closeY = height / 2 - 195;
    ctx.fillStyle = '#1e3a52';
    this._roundRect(ctx, closeX, closeY, 38, 38, 8);
    ctx.fill();
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', closeX + 19, closeY + 19);

    if (this.activeModal === 'settings') {
      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 30px "Segoe UI", sans-serif';
      ctx.fillText('SETTINGS', width / 2, my + 48);

      const rows = [
        { label: 'Snowfall Intensity', value: this.settings.snowIntensity, y: height / 2 - 85 },
        { label: 'Difficulty', value: this.settings.difficulty, y: height / 2 - 20 },
        { label: 'Tachometer HUD', value: this.settings.hudGauge ? 'On' : 'Off', y: height / 2 + 45 },
        { label: 'Audio', value: this.ctxInfo.audio.muted ? 'Muted' : `${Math.round(this.ctxInfo.audio.volume * 100)}%`, y: height / 2 + 110 },
      ];

      for (const r of rows) {
        ctx.fillStyle = '#13354f';
        this._roundRect(ctx, width / 2 - 210, r.y, 420, 48, 8);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#bae6fd';
        ctx.font = '18px "Segoe UI", sans-serif';
        ctx.fillText(r.label, width / 2 - 190, r.y + 24);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 18px "Segoe UI", sans-serif';
        ctx.fillText(r.value, width / 2 + 190, r.y + 24);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '15px "Segoe UI", sans-serif';
      ctx.fillText('Click any row to cycle options • Press ESC to close', width / 2, my + mh - 32);
    } else if (this.activeModal === 'howto') {
      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 30px "Segoe UI", sans-serif';
      ctx.fillText('HOW TO PLAY', width / 2, my + 48);

      const lines = [
        '• Move: Arrow Keys, WASD, or Drag with Mouse / Touch',
        '• Boost: Hold Space or Shift to rev the Tachometer',
        '• Collect: Grab cyan Thermal Crystals for bonus RPM & score',
        '• Avoid: Dodge falling Glacier Blocks to keep your hull intact',
        '• Pause: Press P or Esc anytime during a run',
      ];

      ctx.textAlign = 'left';
      ctx.fillStyle = '#cfefff';
      ctx.font = '18px "Segoe UI", sans-serif';
      lines.forEach((line, idx) => {
        ctx.fillText(line, mx + 38, my + 120 + idx * 46);
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '15px "Segoe UI", sans-serif';
      ctx.fillText('Press ESC or click ✕ to return', width / 2, my + mh - 32);
    }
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
