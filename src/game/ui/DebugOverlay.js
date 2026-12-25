// ============================================================
// AETHER BLADE — src/ui/DebugOverlay.js
// Toggleable baseline debug overlay (F3 or `)
// ============================================================
import { W, H, MAX_BULLETS, MAX_ENEMIES, MAX_TILES, getElement } from '../config.js';

export class DebugOverlay {
  constructor(scene) {
    this.scene = scene;
    this.visible = false;

    const panelX = 12;
    const panelY = H - 152;
    const panelW = 350;
    const panelH = 140;

    this.bg = scene.add.graphics()
      .setDepth(180)
      .setScrollFactor(0)
      .setVisible(false);
    this.bg.fillStyle(0x000814, 0.82).fillRoundedRect(panelX, panelY, panelW, panelH, 6);
    this.bg.lineStyle(1, 0x00ffaa, 0.65).strokeRoundedRect(panelX, panelY, panelW, panelH, 6);

    this.text = scene.add.text(panelX + 10, panelY + 8, '', {
      fontSize: '11px',
      color: '#aaffdd',
      fontFamily: 'Courier New',
      lineSpacing: 3,
    }).setDepth(181).setScrollFactor(0).setVisible(false);

    // Ensure only hudCam renders the overlay
    scene.cameras.main.ignore([this.bg, this.text]);
  }

  toggle() {
    this.visible = !this.visible;
    this.bg.setVisible(this.visible);
    this.text.setVisible(this.visible);
    if (this.visible) this.update();
  }

  update() {
    if (!this.visible) return;
    const s = this.scene;
    const fps = s.game.loop ? s.game.loop.actualFps.toFixed(1) : '0.0';
    const affKey = s.affinityKeyMap ? s.affinityKeyMap[s.affinity] : null;
    const effKeys = s.elemKeys && s.elemKeys.size > 0 ? s.elemKeys : (affKey ? new Set([affKey]) : new Set());
    const elem = getElement(effKeys);
    const texCount = s.textures ? Object.keys(s.textures.list).length : 0;
    const listenerCount = s.input && s.input.keyboard ? s.input.keyboard.eventNames().length : 0;
    const limazeState = window.Limaze ? 'active' : 'none';

    this.text.setText([
      `[DEBUG M0] FPS:${fps}  PAUSE:${s.paused}  LIMAZE:${limazeState}`,
      `PLR worldX:${s.playerWorldX.toFixed(0)} y:${s.player.y.toFixed(0)} vx:${s.playerVX.toFixed(0)} vy:${s.playerVY.toFixed(0)} gnd:${s.onGround}`,
      `CAM x:${s.cameraX.toFixed(0)}  WAVE:${s.wave}  DIST:${s.distance.toFixed(1)}m`,
      `AFF:${s.affinity} ELEM:${elem} AETHER:${s.aether.toFixed(0)} HP:${s.hp}/${s.maxHp}`,
      `POOLS tile:${s.platforms.getLength()}/${MAX_TILES} en:${s.enemies.getLength()}/${MAX_ENEMIES} bul:${s.bullets.getLength()}/${MAX_BULLETS} pt:${s.particles.getLength()}/40`,
      `SYS textures:${texCount} kbEvents:${listenerCount}  [F3 or ~ to hide]`,
    ].join('\n'));
  }

  destroy() {
    if (this.bg) this.bg.destroy();
    if (this.text) this.text.destroy();
  }
}
