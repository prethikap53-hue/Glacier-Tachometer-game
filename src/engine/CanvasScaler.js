/**
 * Manages responsive HTML5 Canvas scaling with aspect-ratio preservation,
 * HiDPI (devicePixelRatio) support, and screen-to-logical coordinate mapping.
 */
export class CanvasScaler {
  constructor(canvas, container, logicalWidth = 1280, logicalHeight = 720) {
    this.canvas = canvas;
    this.container = container;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.ctx = canvas.getContext('2d');

    this.scale = 1;
    this.dpr = 1;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  /**
   * Recomputes CSS display size and backing store pixel dimensions.
   */
  resize() {
    const rect = this.container.getBoundingClientRect();
    const availW = Math.max(1, rect.width);
    const availH = Math.max(1, rect.height);

    const targetAspect = this.logicalWidth / this.logicalHeight;
    const availAspect = availW / availH;

    let displayW;
    let displayH;

    if (availAspect > targetAspect) {
      displayH = availH;
      displayW = displayH * targetAspect;
    } else {
      displayW = availW;
      displayH = displayW / targetAspect;
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.scale = displayW / this.logicalWidth;

    this.canvas.style.width = `${Math.floor(displayW)}px`;
    this.canvas.style.height = `${Math.floor(displayH)}px`;

    this.canvas.width = Math.floor(this.logicalWidth * this.dpr);
    this.canvas.height = Math.floor(this.logicalHeight * this.dpr);
  }

  /**
   * Resets transform and scales the 2D context to logical coordinates.
   */
  beginFrame() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
  }

  /**
   * Converts client (mouse/touch) coordinates into logical canvas coordinates.
   */
  screenToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * this.logicalWidth;
    const y = ((clientY - rect.top) / rect.height) * this.logicalHeight;
    return { x, y };
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
  }
}
