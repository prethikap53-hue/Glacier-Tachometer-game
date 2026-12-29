/**
 * Unified keyboard, mouse, and touch input manager.
 * Tracks held, just-pressed, and just-released states per frame.
 */
export class InputManager {
  constructor(canvas, scaler) {
    this.canvas = canvas;
    this.scaler = scaler;

    this._down = new Set();
    this._pressed = new Set();
    this._released = new Set();

    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
      wasPressed: false,
      wasReleased: false,
    };

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this._down.has(e.code)) {
        this._pressed.add(e.code);
      }
      this._down.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this._down.delete(e.code);
      this._released.add(e.code);
    });

    window.addEventListener('blur', () => {
      this._down.clear();
      this.pointer.isDown = false;
    });

    const updatePointerPos = (clientX, clientY) => {
      const pos = this.scaler.screenToLogical(clientX, clientY);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
    };

    this.canvas.addEventListener('mousedown', (e) => {
      updatePointerPos(e.clientX, e.clientY);
      if (!this.pointer.isDown) {
        this.pointer.wasPressed = true;
      }
      this.pointer.isDown = true;
    });

    window.addEventListener('mousemove', (e) => {
      updatePointerPos(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', (e) => {
      updatePointerPos(e.clientX, e.clientY);
      if (this.pointer.isDown) {
        this.pointer.wasReleased = true;
      }
      this.pointer.isDown = false;
    });

    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length > 0) {
          const t = e.touches[0];
          updatePointerPos(t.clientX, t.clientY);
          this.pointer.wasPressed = true;
          this.pointer.isDown = true;
        }
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length > 0) {
          const t = e.touches[0];
          updatePointerPos(t.clientX, t.clientY);
        }
      },
      { passive: true }
    );

    window.addEventListener('touchend', () => {
      if (this.pointer.isDown) {
        this.pointer.wasReleased = true;
      }
      this.pointer.isDown = false;
    });
  }

  isDown(code) {
    return this._down.has(code);
  }

  wasPressed(code) {
    return this._pressed.has(code);
  }

  wasReleased(code) {
    return this._released.has(code);
  }

  /**
   * Clears per-frame transient input flags. Call at the end of each fixed update.
   */
  endFrame() {
    this._pressed.clear();
    this._released.clear();
    this.pointer.wasPressed = false;
    this.pointer.wasReleased = false;
  }
}
