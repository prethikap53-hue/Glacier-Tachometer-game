import { Collision } from '../engine/Collision.js';

export class GameOverState {
  constructor(context) {
    this.ctxInfo = context;
    this.score = 0;
    this.maxRpm = 0;
    this.reason = 'OUT / GAME OVER';
    this.hovered = null;
  }

  enter(params = {}) {
    this.level = params.level || 1;
    this.score = params.score || 0;
    this.highScore = params.highScore || this.score;
    this.maxRpm = params.maxRpm || 0;
    this.reason = params.reason || 'OUT / GAME OVER';
    this.hovered = null;
    this.ctxInfo.audio.playFailure();
  }

  _getButtons() {
    const { width, height } = this.ctxInfo;
    return [
      {
        id: 'restart',
        label: 'RESTART',
        x: width / 2 - 140,
        y: height * 0.58,
        width: 280,
        height: 54,
        primary: true,
      },
      {
        id: 'menu',
        label: 'MAIN MENU',
        x: width / 2 - 140,
        y: height * 0.69,
        width: 280,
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
          states.change(btn.id === 'restart' ? 'playing' : 'menu', { level: this.level });
          return;
        }
      }
    }

    if (input.wasPressed('Space') || input.wasPressed('Enter') || input.wasPressed('KeyR')) {
      states.change('playing', { level: this.level });
    } else if (input.wasPressed('KeyM')) {
      states.change('menu');
    }
  }

  render(ctx) {
    const { width, height } = this.ctxInfo;

    ctx.fillStyle = '#071624';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 54px "Segoe UI", sans-serif';
    ctx.fillText(this.reason, width / 2, height * 0.34);

    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 30px "Segoe UI", sans-serif';
    ctx.fillText(`FINAL SCORE: ${this.score}   |   HIGH SCORE: ${this.highScore}`, width / 2, height * 0.45);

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
