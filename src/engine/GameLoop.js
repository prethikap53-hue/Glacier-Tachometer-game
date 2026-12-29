/**
 * Fixed-timestep game loop powered by requestAnimationFrame.
 * Separates deterministic physics/logic updates from rendering.
 */
export class GameLoop {
  constructor({ fixedStep = 1 / 60, maxDelta = 0.1, update, render }) {
    this.fixedStep = fixedStep;
    this.maxDelta = maxDelta;
    this.update = update;
    this.render = render;

    this._running = false;
    this._rafId = null;
    this._lastTime = 0;
    this._accumulator = 0;

    this._tick = (now) => this._frame(now);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._accumulator = 0;
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _frame(now) {
    if (!this._running) return;

    const rawDelta = (now - this._lastTime) / 1000;
    this._lastTime = now;

    // Clamp delta to avoid spiral of death after tab switch or hiccups
    const delta = Math.min(Math.max(rawDelta, 0), this.maxDelta);
    this._accumulator += delta;

    while (this._accumulator >= this.fixedStep) {
      this.update(this.fixedStep);
      this._accumulator -= this.fixedStep;
    }

    const alpha = this._accumulator / this.fixedStep;
    this.render(alpha);

    this._rafId = requestAnimationFrame(this._tick);
  }
}
