export class MenuState {
  constructor(context) {
    this.ctxInfo = context;
    this.pulse = 0;
  }

  enter() {
    this.pulse = 0;
  }

  update(dt) {
    this.pulse += dt * 3;
    const { input, states } = this.ctxInfo;

    if (input.wasPressed('Space') || input.wasPressed('Enter') || input.pointer.wasPressed) {
      states.change('playing');
    }
  }

  render(ctx) {
    const { width, height } = this.ctxInfo;

    // Arctic gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#071b2e');
    grad.addColorStop(1, '#0d3250');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 64px "Segoe UI", sans-serif';
    ctx.fillText('GLACIER TACHOMETER', width / 2, height * 0.34);

    ctx.fillStyle = '#7cd4f8';
    ctx.font = '22px "Segoe UI", sans-serif';
    ctx.fillText('Ride the ice currents. Manage your RPM. Dodge glacial hazards.', width / 2, height * 0.43);

    // Controls summary
    ctx.fillStyle = '#a9d6e5';
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText('Move: Arrow Keys / WASD / Drag   |   Boost: Space / Shift   |   Pause: P / Esc', width / 2, height * 0.56);

    // Start prompt
    const alpha = 0.55 + 0.45 * Math.sin(this.pulse);
    ctx.fillStyle = `rgba(110, 231, 255, ${alpha.toFixed(2)})`;
    ctx.font = 'bold 28px "Segoe UI", sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', width / 2, height * 0.72);
  }
}
