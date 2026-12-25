// ============================================================
// AETHER BLADE — src/scenes/GameOverScene.js
// Reworked Game Over screen with styled cyber panel & full-box buttons
// ============================================================
import { W, H } from '../config.js';
import { drawCyberBackdrop, drawPanelBox, createCyberButton } from '../ui/UITheme.js';
import { SoundEngine } from '../audio/SoundEngine.js';

export class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOver'); }

  create(data) {
    SoundEngine.music('menu');
    const affinity = (data && data.affinity) ? data.affinity : 'FIRE';
    const dist = (data && data.score) ? data.score : 0;
    const wave = (data && data.wave) ? data.wave : 1;

    drawCyberBackdrop(this, 0xff2233);

    const cardG = this.add.graphics();
    drawPanelBox(cardG, W / 2 - 220, 44, 440, 232, {
      fill: 0x12060d, fillAlpha: 0.92, border: 0xff2233, borderAlpha: 0.85, radius: 12
    });

    this.add.text(W / 2, 92, 'GAME OVER', {
      fontSize: '48px', color: '#ff3333', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#000', strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(W / 2, 152, 'DISTANCE: ' + dist + 'm', {
      fontSize: '24px', color: '#00ffcc', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#000', strokeThickness: 4
    }).setOrigin(0.5);

    this.add.text(W / 2, 192, 'WAVE REACHED: ' + wave, {
      fontSize: '17px', color: '#ff8822', fontFamily: 'Courier New',
      stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5);

    let rank = 'STREET RUNNER';
    if (dist > 500)  rank = 'AETHER ADEPT';
    if (dist > 1500) rank = 'BLADE MASTER';
    if (dist > 3000) rank = 'CYBER LEGEND';
    this.add.text(W / 2, 236, rank, {
      fontSize: '21px', color: '#ffee44', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#000', strokeThickness: 4
    }).setOrigin(0.5);

    const retryBtn = createCyberButton(this, W / 2, H - 118, 250, 50, '► PLAY AGAIN', {
      fill: 0x063018, hoverFill: 0x0b522a, border: 0x00ff88,
      textColor: '#00ff88', fontSize: '20px', depth: 10,
      onClick: () => {
        SoundEngine.sfx('click');
        SoundEngine.stopMusic();
        this.scene.start('Game', { affinity });
      },
    });

    this.tweens.add({
      targets: retryBtn.txt, alpha: 0.55, duration: 600,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });

    createCyberButton(this, W / 2, H - 52, 200, 34, '◄ MAIN MENU', {
      fill: 0x0d1424, hoverFill: 0x1a2845, border: 0x557799,
      textColor: '#aabbdd', fontSize: '14px', depth: 10,
      onClick: () => {
        SoundEngine.sfx('click');
        SoundEngine.stopMusic();
        this.scene.start('Menu', { affinity });
      },
    });

    this.input.keyboard.on('keydown-SPACE', () => {
      SoundEngine.stopMusic();
      this.scene.start('Game', { affinity });
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      SoundEngine.stopMusic();
      this.scene.start('Game', { affinity });
    });
  }
}
