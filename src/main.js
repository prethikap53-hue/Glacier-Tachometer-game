import { CanvasScaler } from './engine/CanvasScaler.js';
import { GameLoop } from './engine/GameLoop.js';
import { InputManager } from './engine/InputManager.js';
import { StateManager } from './engine/StateManager.js';
import { SoundManager } from './audio/SoundManager.js';
import { MenuState } from './states/MenuState.js';
import { PlayingState } from './states/PlayingState.js';
import { PausedState } from './states/PausedState.js';
import { GameOverState } from './states/GameOverState.js';
import { WinState } from './states/WinState.js';

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const container = document.getElementById('game-container');

  if (!canvas || !container) {
    throw new Error('Required #game-canvas or #game-container element not found.');
  }

  const scaler = new CanvasScaler(canvas, container, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const input = new InputManager(canvas, scaler);
  const states = new StateManager();
  const audio = new SoundManager();

  const context = {
    canvas,
    ctx: scaler.ctx,
    scaler,
    input,
    states,
    audio,
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
  };

  states.register('menu', new MenuState(context));
  states.register('playing', new PlayingState(context));
  states.register('paused', new PausedState(context));
  states.register('gameover', new GameOverState(context));
  states.register('win', new WinState(context));

  states.change('menu');

  const loop = new GameLoop({
    fixedStep: 1 / 60,
    maxDelta: 0.1,
    update: (dt) => {
      states.update(dt);
      input.endFrame();
    },
    render: (alpha) => {
      scaler.beginFrame();
      states.render(scaler.ctx, alpha);
    },
  });

  loop.start();
}

window.addEventListener('error', (e) => {
  const canvas = document.getElementById('game-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, canvas.width, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px monospace';
    ctx.fillText(`Error: ${e.message}`, 16, 36);
  }
});

window.addEventListener('DOMContentLoaded', bootstrap);
