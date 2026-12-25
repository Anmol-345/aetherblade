// ============================================================
// AETHER BLADE — src/ui/UITheme.js
// Shared cyberpunk UI panels, buttons, and grid backdrop helpers
// ============================================================
import { W, H } from '../config.js';

export function drawCyberBackdrop(scene, accentHex = 0x00ffff) {
  const g = scene.add.graphics();
  g.fillStyle(0x040611, 1).fillRect(0, 0, W, H);

  // Subtle horizon glow
  g.fillStyle(0x0a132c, 0.55).fillRect(0, H * 0.55, W, H * 0.45);
  g.fillStyle(accentHex, 0.05).fillRect(0, H - 140, W, 140);

  // Neon grid
  g.lineStyle(1, 0x0b1c3d, 0.45);
  for (let x = 0; x <= W; x += 40) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.strokePath();
  }
  for (let y = 0; y <= H; y += 40) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.strokePath();
  }

  // Outer frame corners
  g.lineStyle(2, accentHex, 0.35);
  g.strokeRect(10, 10, W - 20, H - 20);
  return g;
}

export function drawPanelBox(g, x, y, w, h, opts = {}) {
  const fillCol   = opts.fill ?? 0x080d1f;
  const fillAlpha = opts.fillAlpha ?? 0.92;
  const borderCol = opts.border ?? 0x00d8ff;
  const borderA   = opts.borderAlpha ?? 0.85;
  const radius    = opts.radius ?? 8;

  g.clear();
  g.fillStyle(fillCol, fillAlpha).fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(opts.lineWidth ?? 2, borderCol, borderA).strokeRoundedRect(x, y, w, h, radius);

  // Top highlight bar
  g.lineStyle(1, 0xffffff, 0.14);
  g.beginPath();
  g.moveTo(x + radius, y + 2);
  g.lineTo(x + w - radius, y + 2);
  g.strokePath();
}

/**
 * Creates a full-hit-area clickable button centered at (cx, cy).
 */
export function createCyberButton(scene, cx, cy, w, h, label, opts = {}) {
  const baseFill   = opts.fill ?? 0x082244;
  const hoverFill  = opts.hoverFill ?? 0x103b70;
  const borderCol  = opts.border ?? 0x00ffff;
  const textCol    = opts.textColor ?? '#00ffff';
  const fontSize   = opts.fontSize ?? '16px';
  const depth      = opts.depth ?? 10;
  const scroll     = opts.scrollFactor ?? 1;

  const x = cx - w / 2;
  const y = cy - h / 2;

  const bg = scene.add.graphics().setDepth(depth).setScrollFactor(scroll);
  drawPanelBox(bg, x, y, w, h, {
    fill: baseFill,
    fillAlpha: opts.fillAlpha ?? 0.92,
    border: borderCol,
    borderAlpha: 0.85,
    radius: opts.radius ?? 7,
  });

  const txt = scene.add.text(cx, cy, label, {
    fontSize,
    color: textCol,
    fontFamily: 'Courier New',
    fontStyle: 'bold',
    stroke: '#000000',
    strokeThickness: 3,
  }).setOrigin(0.5).setDepth(depth + 1).setScrollFactor(scroll);

  // Centered interactive Zone covering the exact button bounds
  const zone = scene.add.zone(cx, cy, w, h)
    .setDepth(depth + 2)
    .setScrollFactor(scroll)
    .setInteractive({ useHandCursor: true });

  zone.on('pointerover', () => {
    drawPanelBox(bg, x, y, w, h, {
      fill: hoverFill,
      fillAlpha: 0.98,
      border: borderCol,
      borderAlpha: 1,
      lineWidth: 2.5,
      radius: opts.radius ?? 7,
    });
    txt.setScale(1.04);
    if (opts.onHover) opts.onHover();
  });

  zone.on('pointerout', () => {
    drawPanelBox(bg, x, y, w, h, {
      fill: baseFill,
      fillAlpha: opts.fillAlpha ?? 0.92,
      border: borderCol,
      borderAlpha: 0.85,
      lineWidth: 2,
      radius: opts.radius ?? 7,
    });
    txt.setScale(1);
  });

  zone.on('pointerdown', () => {
    txt.setScale(0.96);
  });

  zone.on('pointerup', () => {
    txt.setScale(1.04);
    if (opts.onClick) opts.onClick();
  });

  return {
    bg,
    txt,
    zone,
    objects: [bg, txt, zone],
    setVisible(v) {
      bg.setVisible(v);
      txt.setVisible(v);
      zone.setVisible(v);
      if (v) zone.setInteractive({ useHandCursor: true });
      else zone.disableInteractive();
    },
  };
}
