/**
 * Finite state machine for game states (Menu, Playing, Paused, GameOver).
 */
export class StateManager {
  constructor() {
    this._states = new Map();
    this._current = null;
    this._currentName = null;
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

    if (typeof this._current.enter === 'function') {
      this._current.enter(params);
    }
  }

  get currentName() {
    return this._currentName;
  }

  update(dt) {
    if (this._current && typeof this._current.update === 'function') {
      this._current.update(dt);
    }
  }

  render(ctx, alpha) {
    if (this._current && typeof this._current.render === 'function') {
      this._current.render(ctx, alpha);
    }
  }
}
