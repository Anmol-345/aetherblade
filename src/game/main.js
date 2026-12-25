// ============================================================
// AETHER BLADE — src/main.js  (Phaser 3.80.1)
// ============================================================
import { W, H, initControls } from './config.js';
import { initAudioSettings } from './audio/SoundEngine.js';
import { BootScene } from './scenes/BootScene.js';
import { AffinityPickScene } from './scenes/AffinityPickScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

initControls();
initAudioSettings();

const config = {
  type: Phaser.AUTO,
  width: W,
  height: H,
  backgroundColor: '#050510',
  parent: 'game-container',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: W,
    height: H,
    parent: 'game-container',
    expandParent: true,
  },
  scene: [BootScene, AffinityPickScene, MenuScene, GameScene, SettingsScene, GameOverScene],
  input: {
    activePointers: 3,
  },
  render: {
    pixelArt: true,
    antialias: false,
  }
};

const game = new Phaser.Game(config);
window.__AETHER_GAME = game;

// Resize safety — only refresh the scale manager, never alter logical W/H
function resizeGame() {
  if (game && game.scale) {
    game.scale.refresh();
  }
}
window.addEventListener('resize', resizeGame);
new ResizeObserver(resizeGame).observe(document.documentElement);
