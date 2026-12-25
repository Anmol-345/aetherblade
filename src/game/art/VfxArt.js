// ============================================================
// AETHER BLADE — src/art/VfxArt.js
// Procedural pixel-art projectiles & pooled particle textures
// ============================================================
import {
  createPixelCanvas, registerSheetFrames, makeScratch,
  stampWithOutline, px, pxEllipse
} from './Palette.js';

function drawFireballFrame(ctx, f) {
  const cx = 16, cy = 16;
  const r = 8 + (f % 2);
  // Flame trail
  pxEllipse(ctx, cx - 7, cy + ((f % 2) ? -1 : 1), 6, 4, '#cc2200');
  // Core orb
  pxEllipse(ctx, cx, cy, r, r, '#ff5500');
  pxEllipse(ctx, cx + 1, cy - 1, 5, 5, '#ffbb22');
  px(ctx, cx, cy - 2, 3, 3, '#fff8cc');
}

function drawTornadoFrame(ctx, f) {
  const cx = 16;
  const shift = (f % 2 === 0) ? -2 : 2;
  for (let i = 0; i < 4; i++) {
    const y = 6 + i * 6;
    const w = 18 - i * 3;
    const ox = ((i + f) % 2 === 0) ? shift : -shift;
    pxEllipse(ctx, cx + ox, y, w / 2, 2, i % 2 === 0 ? '#77ffbb' : '#ccffee');
    px(ctx, cx + ox - 2, y - 1, 4, 1, '#ffffff');
  }
}

function drawEnemyBoltFrame(ctx, f) {
  const cx = 12, cy = 12;
  pxEllipse(ctx, cx, cy, 6 + (f % 2), 6 + (f % 2), '#4466ff');
  pxEllipse(ctx, cx, cy, 3, 3, '#99ddff');
  px(ctx, cx - 1, cy - 1, 2, 2, '#ffffff');
}

export function generateVfxArt(scene) {
  // Animated fireball (32x32 x 4)
  const fb = createPixelCanvas(scene, 'fireball', 32 * 4, 32);
  if (fb) {
    const s = makeScratch(32, 32);
    for (let f = 0; f < 4; f++) {
      s.ctx.clearRect(0, 0, 32, 32);
      drawFireballFrame(s.ctx, f);
      stampWithOutline(s.canvas, fb.ctx, f * 32, 0, '#220600');
    }
    registerSheetFrames(fb.tex, 32, 32, 4);
  }
  if (!scene.anims.exists('fireball_spin')) {
    scene.anims.create({
      key: 'fireball_spin',
      frames: scene.anims.generateFrameNumbers('fireball', { start: 0, end: 3 }),
      frameRate: 14,
      repeat: -1,
    });
  }

  // Faceted Ice Shard (32x32 static crystal lance)
  const ice = createPixelCanvas(scene, 'iceShrd', 32, 32);
  if (ice) {
    const s = makeScratch(32, 32);
    for (let x = 4; x < 28; x++) {
      const t = (x - 4) / 24;
      const halfH = t < 0.7 ? Math.max(1, Math.round(t * 7)) : Math.max(1, Math.round((1 - t) * 16));
      px(s.ctx, x, 16 - halfH, 1, halfH * 2, '#44ddff');
      px(s.ctx, x, 16 - halfH, 1, Math.max(1, halfH), '#aaf4ff');
      if (t > 0.2 && t < 0.85) px(s.ctx, x, 15, 1, 1, '#ffffff');
    }
    stampWithOutline(s.canvas, ice.ctx, 0, 0, '#071b2e');
    ice.tex.refresh();
    ice.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // Animated tornado (32x32 x 4)
  const tor = createPixelCanvas(scene, 'tornado', 32 * 4, 32);
  if (tor) {
    const s = makeScratch(32, 32);
    for (let f = 0; f < 4; f++) {
      s.ctx.clearRect(0, 0, 32, 32);
      drawTornadoFrame(s.ctx, f);
      stampWithOutline(s.canvas, tor.ctx, f * 32, 0, '#09241a');
    }
    registerSheetFrames(tor.tex, 32, 32, 4);
  }
  if (!scene.anims.exists('tornado_spin')) {
    scene.anims.create({
      key: 'tornado_spin',
      frames: scene.anims.generateFrameNumbers('tornado', { start: 0, end: 3 }),
      frameRate: 16,
      repeat: -1,
    });
  }

  // Enemy arcane bolt (24x24 x 4)
  const eb = createPixelCanvas(scene, 'enemyBolt', 24 * 4, 24);
  if (eb) {
    const s = makeScratch(24, 24);
    for (let f = 0; f < 4; f++) {
      s.ctx.clearRect(0, 0, 24, 24);
      drawEnemyBoltFrame(s.ctx, f);
      stampWithOutline(s.canvas, eb.ctx, f * 24, 0, '#0a0f2e');
    }
    registerSheetFrames(eb.tex, 24, 24, 4);
  }
  if (!scene.anims.exists('enemy_bolt_spin')) {
    scene.anims.create({
      key: 'enemy_bolt_spin',
      frames: scene.anims.generateFrameNumbers('enemyBolt', { start: 0, end: 3 }),
      frameRate: 14,
      repeat: -1,
    });
  }

  // Particle textures (square, shard, soft dot)
  const dot = createPixelCanvas(scene, 'fx_dot', 8, 8);
  if (dot) {
    pxEllipse(dot.ctx, 4, 4, 3, 3, '#ffffff');
    dot.tex.refresh();
    dot.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  const sq = createPixelCanvas(scene, 'fx_sq', 6, 6);
  if (sq) {
    px(sq.ctx, 0, 0, 6, 6, '#ffffff');
    sq.tex.refresh();
    sq.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  const shard = createPixelCanvas(scene, 'fx_shard', 10, 6);
  if (shard) {
    px(shard.ctx, 1, 2, 8, 2, '#ffffff');
    px(shard.ctx, 3, 1, 4, 4, '#ffffff');
    shard.tex.refresh();
    shard.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  const softGlow = createPixelCanvas(scene, 'fx_softglow', 64, 64);
  if (softGlow) {
    const grad = softGlow.ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    softGlow.ctx.fillStyle = grad;
    softGlow.ctx.fillRect(0, 0, 64, 64);
    softGlow.tex.refresh();
    softGlow.tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
}
