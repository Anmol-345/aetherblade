// ============================================================
// AETHER BLADE — src/scenes/AffinityPickScene.js
// Reworked front page: 4-column layout fitting 800x450, full-card clickability
// ============================================================
import { W, H, USE_PROCEDURAL_ART } from '../config.js';
import { drawCyberBackdrop, drawPanelBox, createCyberButton } from '../ui/UITheme.js';
import { SoundEngine } from '../audio/SoundEngine.js';

export class AffinityPickScene extends Phaser.Scene {
  constructor() { super('AffinityPick'); }

  create() {
    SoundEngine.music('menu');

    drawCyberBackdrop(this, 0x00e5ff);

    this.add.text(W / 2, 38, 'AETHER BLADE', {
      fontSize: '38px', color: '#00ffff', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#002a4d', strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(W / 2, 74, 'CHOOSE YOUR AFFINITY', {
      fontSize: '16px', color: '#ff7722', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5);

    this.add.text(W / 2, 96, 'Select an element card or press Q / W / E / R', {
      fontSize: '11px', color: '#7b93b3', fontFamily: 'Courier New'
    }).setOrigin(0.5);

    const affinities = [
      { key: 'FIRE',  label: 'FIRE',  shortcut: 'Q', fill: 0x220c08, hover: 0x3b150c, color: 0xff5511, textCol: '#ff7733', sub: 'Explosive magma bursts.\nWide burning arc.' },
      { key: 'ICE',   label: 'ICE',   shortcut: 'W', fill: 0x081d29, hover: 0x0e3347, color: 0x44ddff, textCol: '#77eeff', sub: 'Swift freeze dash.\nIcy precision lunge.' },
      { key: 'EARTH', label: 'EARTH', shortcut: 'E', fill: 0x16200a, hover: 0x263810, color: 0x88cc22, textCol: '#aadd44', sub: 'Platform summon.\nHeavy slam crush.' },
      { key: 'WIND',  label: 'WIND',  shortcut: 'R', fill: 0x092116, hover: 0x103b28, color: 0x77ffaa, textCol: '#aaffcc', sub: 'Piercing tornados.\nSwift gust cut.' },
    ];

    const cardW = 166;
    const cardH = 246;
    const gap = 16;
    const totalW = affinities.length * cardW + (affinities.length - 1) * gap;
    const startX = (W - totalW) / 2;
    const cy = 116;

    this._selected = false;

    affinities.forEach((af, i) => {
      const cx = startX + i * (cardW + gap);
      const centerX = cx + cardW / 2;

      const cardGfx = this.add.graphics().setDepth(5);
      drawPanelBox(cardGfx, cx, cy, cardW, cardH, {
        fill: 0x080d1e,
        fillAlpha: 0.94,
        border: af.color,
        borderAlpha: 0.78,
        radius: 10,
      });

      // Top accent strip
      cardGfx.fillStyle(af.color, 0.22).fillRoundedRect(cx + 6, cy + 6, cardW - 12, 34, 6);

      // Shortcut pill
      this.add.text(cx + cardW - 12, cy + 23, '[' + af.shortcut + ']', {
        fontSize: '11px', color: '#8ba4c4', fontFamily: 'Courier New', fontStyle: 'bold'
      }).setOrigin(1, 0.5).setDepth(6);

      // Element name
      this.add.text(cx + 14, cy + 23, af.label, {
        fontSize: '18px', color: af.textCol, fontFamily: 'Courier New',
        fontStyle: 'bold', stroke: '#000', strokeThickness: 3
      }).setOrigin(0, 0.5).setDepth(6);

      // Live character + elemental glow preview
      let previewBody = null;
      let previewAura = null;
      if (USE_PROCEDURAL_ART && this.textures.exists('hd_player')) {
        previewAura = this.add.circle(centerX, cy + 96, 36, af.color, 0.22).setDepth(5.5);
        previewBody = this.add.sprite(centerX, cy + 96, 'hd_player', 0)
          .setScale(0.95).setDepth(6);
        if (this.anims.exists('hd_idle')) previewBody.play('hd_idle');
      } else if (USE_PROCEDURAL_ART && this.textures.exists('player_sheet')) {
        previewBody = this.add.sprite(centerX, cy + 92, 'player_sheet', 0)
          .setScale(1.15).setDepth(6);
        if (this.anims.exists('player_idle')) previewBody.play('player_idle');
      } else {
        previewBody = this.add.image(centerX, cy + 92, 'playerIdle')
          .setScale(0.45).setDepth(6).setTint(af.color);
      }

      // Description
      this.add.text(centerX, cy + 162, af.sub, {
        fontSize: '10px', color: '#bfd0e6', fontFamily: 'Courier New',
        align: 'center', lineSpacing: 3, wordWrap: { width: cardW - 18 }
      }).setOrigin(0.5).setDepth(6);

      // Visual SELECT button at card bottom
      const btnBg = this.add.graphics().setDepth(6);
      const bx = cx + 16, by = cy + cardH - 42, bw = cardW - 32, bh = 30;
      drawPanelBox(btnBg, bx, by, bw, bh, {
        fill: af.fill, border: af.color, borderAlpha: 0.85, radius: 6,
      });
      const btnTxt = this.add.text(centerX, by + bh / 2, 'SELECT', {
        fontSize: '13px', color: af.textCol, fontFamily: 'Courier New',
        fontStyle: 'bold', stroke: '#000', strokeThickness: 2
      }).setOrigin(0.5).setDepth(7);

      // Full-card interactive Zone (centered on card — zero hitArea offset bugs)
      const hitZone = this.add.zone(centerX, cy + cardH / 2, cardW, cardH)
        .setDepth(10)
        .setInteractive({ useHandCursor: true });

      const baseScale = this.textures.exists('hd_player') ? 0.95 : 1.15;
      hitZone.on('pointerover', () => {
        drawPanelBox(cardGfx, cx, cy, cardW, cardH, {
          fill: af.fill, fillAlpha: 0.96, border: af.color, borderAlpha: 1, lineWidth: 2.5, radius: 10,
        });
        cardGfx.fillStyle(af.color, 0.32).fillRoundedRect(cx + 6, cy + 6, cardW - 12, 34, 6);
        drawPanelBox(btnBg, bx, by, bw, bh, {
          fill: af.hover, border: 0xffffff, borderAlpha: 0.95, radius: 6,
        });
        btnTxt.setScale(1.06);
        if (previewBody) previewBody.setScale(baseScale * 1.08);
        if (previewAura) previewAura.setFillStyle(af.color, 0.38).setScale(1.1);
        SoundEngine.sfx('select');
      });

      hitZone.on('pointerout', () => {
        drawPanelBox(cardGfx, cx, cy, cardW, cardH, {
          fill: 0x080d1e, fillAlpha: 0.94, border: af.color, borderAlpha: 0.78, lineWidth: 2, radius: 10,
        });
        cardGfx.fillStyle(af.color, 0.22).fillRoundedRect(cx + 6, cy + 6, cardW - 12, 34, 6);
        drawPanelBox(btnBg, bx, by, bw, bh, {
          fill: af.fill, border: af.color, borderAlpha: 0.85, radius: 6,
        });
        btnTxt.setScale(1);
        if (previewBody) previewBody.setScale(baseScale);
        if (previewAura) previewAura.setFillStyle(af.color, 0.22).setScale(1);
      });

      hitZone.on('pointerup', () => this.selectAffinity(af.key));
    });

    // Keyboard shortcuts Q / W / E / R
    const kmap = { Q: 'FIRE', W: 'ICE', E: 'EARTH', R: 'WIND' };
    Object.entries(kmap).forEach(([k, aff]) => {
      this.input.keyboard.on('keydown-' + k, () => this.selectAffinity(aff));
    });

    // Bottom Settings button & version tag
    createCyberButton(this, W / 2, H - 40, 170, 32, '⚙ SETTINGS', {
      fill: 0x09192e, hoverFill: 0x102c52, border: 0x3388bb,
      textColor: '#77ccff', fontSize: '12px', depth: 12,
      onClick: () => {
        SoundEngine.sfx('click');
        SoundEngine.stopMusic();
        this.scene.start('Settings', { from: 'AffinityPick', returnData: {} });
      },
    });
  }

  selectAffinity(affinity) {
    if (this._selected) return;
    if (
      typeof window !== 'undefined' &&
      window.__AETHER_REQUIRE_WALLET &&
      !window.__AETHER_WALLET_CONNECTED
    ) {
      SoundEngine.sfx('hurt');
      return;
    }
    this._selected = true;
    SoundEngine.sfx('powerup');
    SoundEngine.stopMusic();
    const col = { FIRE: 0xff4400, ICE: 0x44ddff, EARTH: 0x88aa22, WIND: 0x77ffaa }[affinity] || 0xffffff;
    const fl = this.add.graphics().setDepth(200);
    fl.fillStyle(col, 0.35).fillRect(0, 0, W, H);
    this.tweens.add({
      targets: fl,
      alpha: 0,
      duration: 240,
      onComplete: () => {
        this.scene.start('Menu', { affinity });
      }
    });
  }
}
