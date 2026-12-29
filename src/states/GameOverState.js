export class GameOverState {
  constructor(context) {
    this.ctxInfo = context;
    this.score = 0;
    this.maxRpm = 0;
  }

  enter(params = {}) {
    this.score = params.score || 0;
    this.maxRpm = params.maxRpm || 0;
    this.reason = params.reason || 'HULL BREACHED';
  }

  update() {
    const { input, states } = this.ctxInfo;

    if (input.wasPressed('Space') || input.wasPressed('Enter') || input.pointer.wasPressed) {
      states.change('playing');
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
    ctx.fillText(this.reason, width / 2, height * 0.35);

    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 30px "Segoe UI", sans-serif';
    ctx.fillText(`FINAL SCORE: ${this.score}`, width / 2, height * 0.48);

    ctx.fillStyle = '#7cd4f8';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText('Press SPACE or Click to Retry   |   M for Menu', width / 2, height * 0.64);
  }
}
