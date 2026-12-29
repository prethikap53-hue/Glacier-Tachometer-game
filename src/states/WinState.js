import { Collision } from '../engine/Collision.js';

/**
 * Level 1 Complete / You Win screen displaying score, flywheel statistics,
 * and a Continue to Level 2 button.
 */
export class WinState {
  constructor(context) {
    this.ctxInfo = context;
    this.score = 0;
    this.elapsedTime = 0;
    this.tokensCollected = 0;
    this.peakFlywheelRpm = 0;
    this.hovered = null;
  }

  enter(params = {}) {
    this.level = params.level || 1;
    this.score = params.score || 0;
    this.highScore = params.highScore || this.score;
    this.elapsedTime = params.elapsedTime || 0;
    this.tokensCollected = params.tokensCollected || 0;
    this.peakFlywheelRpm = params.peakFlywheelRpm || 0;
    this.hovered = null;
    this.ctxInfo.audio.playVictory();
  }

  _getButtons() {
    const { width, height } = this.ctxInfo;
    return [
      {
        id: 'next',
        label: 'CONTINUE TO LEVEL 2',
        x: width / 2 - 170,
        y: height * 0.68,
        width: 340,
        height: 54,
        primary: true,
      },
      {
        id: 'restart',
        label: 'REPLAY LEVEL 1',
        x: width / 2 - 170,
        y: height * 0.78,
        width: 340,
        height: 46,
        primary: false,
      },
    ];
  }

  update() {
    const { input, states } = this.ctxInfo;
    const buttons = this._getButtons();
    this.hovered = null;

    for (const btn of buttons) {
      if (Collision.pointInRect(input.pointer.x, input.pointer.y, btn)) {
        this.hovered = btn.id;
        if (input.pointer.wasPressed) {
          if (btn.id === 'next') {
            states.change('playing', { level: 2 });
          } else {
            states.change('playing', { level: 1 });
          }
          return;
        }
      }
    }

    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      states.change('playing', { level: 2 });
    } else if (input.wasPressed('KeyM')) {
      states.change('menu');
    }
  }

  render(ctx) {
    const { width, height } = this.ctxInfo;

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#041a2b');
    grad.addColorStop(1, '#0d3b5c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4ef2d2';
    ctx.font = 'bold 48px "Segoe UI", sans-serif';
    const title = this.level >= 2 ? 'EXPEDITION COMPLETE — FINAL VICTORY!' : 'LEVEL 1 COMPLETE — YOU WIN!';
    ctx.fillText(title, width / 2, height * 0.22);

    // Stats card
    const cardW = 480;
    const cardH = 210;
    const cardX = width / 2 - cardW / 2;
    const cardY = height * 0.31;

    ctx.fillStyle = 'rgba(6, 19, 31, 0.84)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    const mins = Math.floor(this.elapsedTime / 60);
    const secs = Math.floor(this.elapsedTime % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const rows = [
      ['FINAL SCORE', `${this.score}`],
      ['HIGH SCORE (LOCAL)', `${this.highScore}`],
      ['ELAPSED TIME', timeStr],
      ['TOKENS COLLECTED', `${this.tokensCollected}`],
      ['PEAK FLYWHEEL SPEED', `${Math.round(this.peakFlywheelRpm)} RPM`],
    ];

    rows.forEach(([label, value], i) => {
      const ry = cardY + 34 + i * 36;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9be2ff';
      ctx.font = '18px "Segoe UI", sans-serif';
      ctx.fillText(label, cardX + 28, ry);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.fillText(value, cardX + cardW - 28, ry);
    });

    // Buttons
    for (const btn of this._getButtons()) {
      const isHovered = this.hovered === btn.id;
      ctx.fillStyle = btn.primary
        ? isHovered ? '#38bdf8' : '#0284c7'
        : isHovered ? '#1e4e70' : '#0d273d';
      ctx.strokeStyle = isHovered ? '#e0f7ff' : '#5bb5d5';
      ctx.lineWidth = 2;
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
      ctx.strokeRect(btn.x, btn.y, btn.width, btn.height);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);
    }
    ctx.textBaseline = 'alphabetic';
  }
}
