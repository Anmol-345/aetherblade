// ============================================================
// AETHER BLADE — src/scenes/MenuScene.js
// Reworked main menu with full-hit-area cyber buttons & live animated preview
// ============================================================
import { W, H, USE_PROCEDURAL_ART } from '../config.js';
import { drawCyberBackdrop, drawPanelBox, createCyberButton } from '../ui/UITheme.js';
import { SoundEngine } from '../audio/SoundEngine.js';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create(data) {
    this.affinity = (data && data.affinity) ? data.affinity : 'FIRE';
    SoundEngine.music('menu');

    const affinityCol = { FIRE: '#ff7733', ICE: '#77eeff', EARTH: '#aadd44', WIND: '#aaffcc' };
    const affinityHex = { FIRE: 0xff5511, ICE: 0x44ddff, EARTH: 0x88cc22, WIND: 0x77ffaa };
    const col  = affinityCol[this.affinity] || '#ff7733';
    const hcol = affinityHex[this.affinity] || 0xff5511;

    drawCyberBackdrop(this, hcol);

    // Title
    this.add.text(W / 2, 46, 'AETHER BLADE', {
      fontSize: '44px', color: '#00ffff', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#002a4d', strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(W / 2, 82, 'CYBERPUNK INFINITE RUNNER', {
      fontSize: '13px', color: '#ff7722', fontFamily: 'Courier New', fontStyle: 'bold'
    }).setOrigin(0.5);

    // Affinity badge pill
    const badgeG = this.add.graphics();
    drawPanelBox(badgeG, W / 2 - 120, 102, 240, 30, {
      fill: 0x0b1228, border: hcol, borderAlpha: 0.9, radius: 15
    });
    this.add.text(W / 2, 117, 'AFFINITY: ' + this.affinity, {
      fontSize: '13px', color: col, fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#000', strokeThickness: 2
    }).setOrigin(0.5);

    // Controls panel (left) + Live Sprite Preview panel (right)
    const panelG = this.add.graphics();
    drawPanelBox(panelG, 70, 148, 430, 178, {
      fill: 0x070d1f, fillAlpha: 0.92, border: 0x1b4570, borderAlpha: 0.9, radius: 8
    });
    this.add.text(90, 166, 'CONTROLS', {
      fontSize: '12px', color: '#00e5ff', fontFamily: 'Courier New', fontStyle: 'bold'
    }).setOrigin(0, 0.5);

    const ctrlText = [
      window.CONTROLS.jump + ' (x2 / DOWN+' + window.CONTROLS.jump + ') — JUMP / DROP',
      window.CONTROLS.dash + ' — AIR/GROUND DASH',
      window.CONTROLS.slash + ' / CLICK — SLASH  |  ' + window.CONTROLS.kick + ' (x3) — KICK COMBO',
      window.CONTROLS.fire + '=FIRE  ' + window.CONTROLS.ice + '=ICE  ' + window.CONTROLS.earth + '=EARTH  ' + window.CONTROLS.wind + '=WIND',
      window.CONTROLS.cast + ' + ELEMENT — CAST SPELL',
    ];
    ctrlText.forEach((t, i) => {
      this.add.text(90, 194 + i * 25, t, {
        fontSize: '12px', color: '#b8d4f5', fontFamily: 'Courier New'
      }).setOrigin(0, 0.5);
    });

    // Character preview box
    const prevG = this.add.graphics();
    drawPanelBox(prevG, 520, 148, 210, 178, {
      fill: 0x070d1f, fillAlpha: 0.92, border: hcol, borderAlpha: 0.75, radius: 8
    });
    this.add.text(625, 166, 'LOADOUT', {
      fontSize: '12px', color: col, fontFamily: 'Courier New', fontStyle: 'bold'
    }).setOrigin(0.5);

    if (USE_PROCEDURAL_ART && this.textures.exists('hd_player')) {
      this.add.circle(625, 246, 54, hcol, 0.20);
      const hero = this.add.sprite(625, 246, 'hd_player', 7).setScale(1.35);
      if (this.anims.exists('hd_run')) hero.play('hd_run');
    } else if (USE_PROCEDURAL_ART && this.textures.exists('player_sheet')) {
      const pBody = this.add.sprite(625, 244, 'player_sheet', 4).setScale(1.8);
      const pBlade = this.add.sprite(625, 244, 'blade_sheet', 4).setScale(1.8).setTint(hcol);
      if (this.anims.exists('player_run')) pBody.play('player_run');
      if (this.anims.exists('blade_run')) pBlade.play('blade_run');
    } else {
      this.add.image(625, 244, 'playerRun').setScale(0.65).setTint(hcol);
    }

    // Action buttons
    const doStart = () => {
      SoundEngine.sfx('click');
      SoundEngine.stopMusic();
      this.scene.start('Game', { affinity: this.affinity });
    };

    const startBtn = createCyberButton(this, W / 2, H - 86, 260, 48, '► START GAME', {
      fill: 0x06325e, hoverFill: 0x0a4d8f, border: 0x00ffff,
      textColor: '#00ffff', fontSize: '20px', depth: 10,
      onClick: doStart,
    });

    this.tweens.add({
      targets: startBtn.txt, alpha: 0.55, duration: 750,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });

    createCyberButton(this, W / 2 - 115, H - 34, 200, 32, '◄ CHANGE AFFINITY', {
      fill: 0x0a1628, hoverFill: 0x132b4d, border: 0x4477aa,
      textColor: '#88bbff', fontSize: '12px', depth: 10,
      onClick: () => {
        SoundEngine.sfx('click');
        SoundEngine.stopMusic();
        this.scene.start('AffinityPick');
      },
    });

    createCyberButton(this, W / 2 + 115, H - 34, 200, 32, '⚙ SETTINGS', {
      fill: 0x0a1628, hoverFill: 0x132b4d, border: 0x339988,
      textColor: '#66ddcc', fontSize: '12px', depth: 10,
      onClick: () => {
        SoundEngine.sfx('click');
        SoundEngine.stopMusic();
        this.scene.start('Settings', { from: 'Menu', returnData: { affinity: this.affinity } });
      },
    });

    this.input.keyboard.on('keydown-SPACE', doStart);
    this.input.keyboard.on('keydown-ENTER', doStart);
  }
}
