export class PausedState {
  constructor(context) {
    this.ctxInfo = context;
    this.snapshot = null;
  }

  enter(params = {}) {
    this.snapshot = params.snapshot || null;
  }

  update() {
    const { input, states } = this.ctxInfo;

    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Space')) {
      states.change('playing', { resume: true });
    } else if (input.wasPressed('KeyM')) {
      states.change('menu');
    }
  }

  render(ctx) {
    if (this.snapshot) {
      this.snapshot.render(ctx);
    }

    const { width, height } = this.ctxInfo;
    ctx.fillStyle = 'rgba(4, 13, 21, 0.72)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 52px "Segoe UI", sans-serif';
    ctx.fillText('PAUSED', width / 2, height * 0.44);

    ctx.fillStyle = '#9ad1f5';
    ctx.font = '22px "Segoe UI", sans-serif';
    ctx.fillText('Press P / Esc / Space to Resume   |   M for Menu', width / 2, height * 0.54);
  }
}
