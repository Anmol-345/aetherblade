// ============================================================
// AETHER BLADE — src/scenes/SettingsScene.js
// Reworked settings panel with full-hit-area badges & buttons
// ============================================================
import { W, H, resetControlsToDefaults, saveControls } from '../config.js';
import { drawCyberBackdrop, drawPanelBox, createCyberButton } from '../ui/UITheme.js';
import { SoundEngine, initAudioSettings, saveAudioSettings } from '../audio/SoundEngine.js';

export class SettingsScene extends Phaser.Scene {
  constructor() { super('Settings'); }

  create(data) {
    this.returnScene = (data && data.from) ? data.from : 'Menu';
    this.returnData  = (data && data.returnData) ? data.returnData : {};
    this.waitingFor  = null;

    drawCyberBackdrop(this, 0x00d8ff);

    this.add.text(W / 2, 30, 'SETTINGS — KEY BINDINGS', {
      fontSize: '24px', color: '#00ffff', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#003366', strokeThickness: 4
    }).setOrigin(0.5);

    this.add.text(W / 2, 56, 'Click a key badge to rebind, then press the new key', {
      fontSize: '11px', color: '#6b85a6', fontFamily: 'Courier New'
    }).setOrigin(0.5);

    const frameG = this.add.graphics();
    drawPanelBox(frameG, 70, 70, W - 140, 246, {
      fill: 0x060b1a, fillAlpha: 0.92, border: 0x183d66, borderAlpha: 0.9, radius: 10
    });

    this.controlDefs = [
      { id: 'jump',  label: 'JUMP' },
      { id: 'dash',  label: 'DASH' },
      { id: 'slash', label: 'SLASH ATTACK' },
      { id: 'kick',  label: 'KICK COMBO' },
      { id: 'cast',  label: 'CAST SPELL' },
      { id: 'fire',  label: 'FIRE ELEMENT' },
      { id: 'ice',   label: 'ICE ELEMENT' },
      { id: 'earth', label: 'EARTH ELEMENT' },
      { id: 'wind',  label: 'WIND ELEMENT' },
    ];

    this.bindingTexts = {};

    // Two clean columns inside the panel (5 left, 4 right)
    this.controlDefs.forEach((def, i) => {
      const col = i < 5 ? 0 : 1;
      const row = col === 0 ? i : i - 5;
      const colX = col === 0 ? 92 : 416;
      const y = 80 + row * 46;

      this.add.text(colX, y + 16, def.label, {
        fontSize: '12px', color: '#b4d0f0', fontFamily: 'Courier New', fontStyle: 'bold'
      }).setOrigin(0, 0.5);

      const bx = colX + 165, bw = 122, bh = 32;
      const badgeG = this.add.graphics();
      drawPanelBox(badgeG, bx, y, bw, bh, {
        fill: 0x08264a, border: 0x0088cc, borderAlpha: 0.9, radius: 6
      });

      const currentKey = window.CONTROLS[def.id];
      const keyTxt = this.add.text(bx + bw / 2, y + bh / 2, currentKey, {
        fontSize: '13px', color: '#00ffcc', fontFamily: 'Courier New', fontStyle: 'bold'
      }).setOrigin(0.5);

      this.bindingTexts[def.id] = { txt: keyTxt, badgeG, bx, bw, bh, y };

      const zone = this.add.zone(bx + bw / 2, y + bh / 2, bw, bh)
        .setInteractive({ useHandCursor: true });

      zone.on('pointerover', () => {
        if (this.waitingFor !== def.id) {
          drawPanelBox(badgeG, bx, y, bw, bh, {
            fill: 0x0d3c73, border: 0x00ffff, borderAlpha: 1, radius: 6
          });
        }
      });
      zone.on('pointerout', () => {
        if (this.waitingFor !== def.id) {
          drawPanelBox(badgeG, bx, y, bw, bh, {
            fill: 0x08264a, border: 0x0088cc, borderAlpha: 0.9, radius: 6
          });
        }
      });
      zone.on('pointerup', () => this.startRebind(def.id));
    });

    // Audio toggles row
    initAudioSettings();
    const musicBtn = createCyberButton(this, W / 2 - 115, 342, 200, 32,
      'MUSIC: ' + (window.AUDIO_SETTINGS.musicEnabled ? 'ON' : 'OFF'), {
        fill: 0x082238, hoverFill: 0x103c62, border: 0x00d8ff,
        textColor: window.AUDIO_SETTINGS.musicEnabled ? '#00ffcc' : '#ff6666',
        fontSize: '13px', depth: 10,
        onClick: () => {
          window.AUDIO_SETTINGS.musicEnabled = !window.AUDIO_SETTINGS.musicEnabled;
          saveAudioSettings();
          SoundEngine.syncVolumes();
          musicBtn.txt.setText('MUSIC: ' + (window.AUDIO_SETTINGS.musicEnabled ? 'ON' : 'OFF'))
            .setColor(window.AUDIO_SETTINGS.musicEnabled ? '#00ffcc' : '#ff6666');
          SoundEngine.sfx('click');
        },
      });

    const sfxBtn = createCyberButton(this, W / 2 + 115, 342, 200, 32,
      'SFX: ' + (window.AUDIO_SETTINGS.sfxEnabled ? 'ON' : 'OFF'), {
        fill: 0x082238, hoverFill: 0x103c62, border: 0x00d8ff,
        textColor: window.AUDIO_SETTINGS.sfxEnabled ? '#00ffcc' : '#ff6666',
        fontSize: '13px', depth: 10,
        onClick: () => {
          window.AUDIO_SETTINGS.sfxEnabled = !window.AUDIO_SETTINGS.sfxEnabled;
          saveAudioSettings();
          SoundEngine.syncVolumes();
          sfxBtn.txt.setText('SFX: ' + (window.AUDIO_SETTINGS.sfxEnabled ? 'ON' : 'OFF'))
            .setColor(window.AUDIO_SETTINGS.sfxEnabled ? '#00ffcc' : '#ff6666');
          SoundEngine.sfx('click');
        },
      });

    this.statusTxt = this.add.text(W / 2, H - 72, '', {
      fontSize: '13px', color: '#ffcc00', fontFamily: 'Courier New',
      stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5);

    this.conflictTxt = this.add.text(W / 2, H - 54, '', {
      fontSize: '11px', color: '#ff5555', fontFamily: 'Courier New'
    }).setOrigin(0.5);

    createCyberButton(this, W / 2, H - 26, 200, 32, 'RESET TO DEFAULTS', {
      fill: 0x261306, hoverFill: 0x42200a, border: 0xff7722,
      textColor: '#ffaa55', fontSize: '12px', depth: 10,
      onClick: () => this.resetDefaults(),
    });

    createCyberButton(this, 84, H - 26, 120, 32, '◄ BACK', {
      fill: 0x091a30, hoverFill: 0x113159, border: 0x3388cc,
      textColor: '#66bbff', fontSize: '13px', depth: 10,
      onClick: () => this.goBack(),
    });

    this.input.keyboard.on('keydown-ESC', () => this.goBack());

    this.input.keyboard.on('keydown', (ev) => {
      if (!this.waitingFor) return;
      ev.preventDefault();
      const keyName = ev.code
        .replace('Key', '').replace('Digit', '')
        .replace('Arrow', '').replace('Space', 'SPACE')
        .replace('ShiftLeft', 'SHIFT').replace('ShiftRight', 'SHIFT')
        .replace('ControlLeft', 'CTRL').replace('ControlRight', 'CTRL')
        .replace('AltLeft', 'ALT').replace('AltRight', 'ALT');
      this.applyRebind(this.waitingFor, keyName.toUpperCase());
    });
  }

  startRebind(id) {
    if (this.waitingFor) this.cancelRebind();
    this.waitingFor = id;
    const info = this.bindingTexts[id];
    if (!info) return;

    drawPanelBox(info.badgeG, info.bx, info.y, info.bw, info.bh, {
      fill: 0x382804, border: 0xffcc00, borderAlpha: 1, radius: 6
    });
    info.txt.setText('[ press key ]').setColor('#ffcc00');

    this.statusTxt.setText('▶ Press a key to bind to: ' + id.toUpperCase()).setColor('#ffcc00');
    this.conflictTxt.setText('');
    SoundEngine.sfx('click');
  }

  cancelRebind() {
    if (!this.waitingFor) return;
    const id = this.waitingFor;
    this.waitingFor = null;
    const info = this.bindingTexts[id];
    if (!info) return;
    drawPanelBox(info.badgeG, info.bx, info.y, info.bw, info.bh, {
      fill: 0x08264a, border: 0x0088cc, borderAlpha: 0.9, radius: 6
    });
    info.txt.setText(window.CONTROLS[id]).setColor('#00ffcc');
    this.statusTxt.setText('');
  }

  applyRebind(id, newKey) {
    if (!newKey || newKey.length === 0) { this.cancelRebind(); return; }

    let conflict = null;
    Object.entries(window.CONTROLS).forEach(([k, v]) => {
      if (k !== id && v === newKey) conflict = k;
    });

    if (conflict) {
      this.conflictTxt.setText('⚠ ' + newKey + ' already used by ' + conflict.toUpperCase() + ' — choose another');
      return;
    }

    window.CONTROLS[id] = newKey;
    saveControls();
    this.waitingFor = null;

    const info = this.bindingTexts[id];
    if (info) {
      drawPanelBox(info.badgeG, info.bx, info.y, info.bw, info.bh, {
        fill: 0x083828, border: 0x00ff88, borderAlpha: 1, radius: 6
      });
      info.txt.setText(newKey).setColor('#00ff88');
      this.time.delayedCall(1000, () => {
        if (!info || !this.scene.isActive('Settings')) return;
        drawPanelBox(info.badgeG, info.bx, info.y, info.bw, info.bh, {
          fill: 0x08264a, border: 0x0088cc, borderAlpha: 0.9, radius: 6
        });
        info.txt.setColor('#00ffcc');
      });
    }

    this.statusTxt.setText('✓ Bound!').setColor('#00ff88');
    this.conflictTxt.setText('');
    this.time.delayedCall(1200, () => {
      if (this.statusTxt && this.statusTxt.scene) this.statusTxt.setText('').setColor('#ffcc00');
    });
    SoundEngine.sfx('coin');
  }

  resetDefaults() {
    resetControlsToDefaults();
    this.controlDefs.forEach(def => {
      const info = this.bindingTexts[def.id];
      if (!info) return;
      info.txt.setText(window.CONTROLS[def.id]).setColor('#00ffcc');
      drawPanelBox(info.badgeG, info.bx, info.y, info.bw, info.bh, {
        fill: 0x08264a, border: 0x0088cc, borderAlpha: 0.9, radius: 6
      });
    });
    this.statusTxt.setText('Controls reset to defaults').setColor('#00ffcc');
    this.conflictTxt.setText('');
    this.time.delayedCall(1500, () => {
      if (this.statusTxt && this.statusTxt.scene) this.statusTxt.setText('');
    });
    SoundEngine.sfx('select');
  }

  goBack() {
    if (this.waitingFor) this.cancelRebind();
    if (this.returnScene === 'Game') {
      const gameScene = this.scene.get('Game');
      this.scene.stop('Settings');
      if (gameScene) {
        gameScene.affinityKeyMap = { FIRE: window.CONTROLS.fire, ICE: window.CONTROLS.ice, EARTH: window.CONTROLS.earth, WIND: window.CONTROLS.wind };
        this.scene.resume('Game');
        gameScene._registerControls();
        if (gameScene.paused) gameScene.togglePause();
      }
    } else {
      this.scene.start(this.returnScene, this.returnData);
    }
  }
}
