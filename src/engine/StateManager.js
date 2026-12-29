/**
 * Finite state machine for game states (Menu, Playing, Paused, GameOver).
 */
export class StateManager {
  constructor() {
    this._states = new Map();
    this._current = null;
    this._currentName = null;
    this._fadeAlpha = 0;
  }

  register(name, state) {
    this._states.set(name, state);
  }

  change(name, params = {}) {
    const next = this._states.get(name);
    if (!next) {
      throw new Error(`State "${name}" is not registered.`);
    }

    if (this._current && typeof this._current.exit === 'function') {
      this._current.exit();
    }

    this._current = next;
    this._currentName = name;
    this._fadeAlpha = 1.0;

    if (typeof this._current.enter === 'function') {
      this._current.enter(params);
    }
  }

  get currentName() {
    return this._currentName;
  }

  update(dt) {
    if (this._fadeAlpha > 0) {
      this._fadeAlpha = Math.max(0, this._fadeAlpha - dt * 3.2);
    }
    if (this._current && typeof this._current.update === 'function') {
      this._current.update(dt);
    }
  }

  render(ctx, alpha) {
    if (this._current && typeof this._current.render === 'function') {
      this._current.render(ctx, alpha);
    }
    if (this._fadeAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(4, 13, 21, ${this._fadeAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    }
  }
}
