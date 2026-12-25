// ============================================================
// AETHER BLADE — src/art/EnemyArt.js
// Procedural multi-frame pixel-art spritesheets for all 4 enemies
// ============================================================
import {
  createPixelCanvas, registerSheetFrames, makeScratch,
  stampWithOutline, px, pxLine, pxEllipse
} from './Palette.js';

function drawBeetleFrame(ctx, f) {
  const bob = (f % 2 === 0) ? 0 : -1;
  const swell = Math.sin((f / 6) * Math.PI * 2);
  const cx = 24, cy = 28 + bob;

  // 6 animated legs
  for (let i = 0; i < 3; i++) {
    const phase = (f + i * 2) % 6;
    const stepY = phase < 3 ? -2 : 1;
    const lx = cx - 9 + i * 8;
    pxLine(ctx, lx, cy + 5, lx - 3, cy + 12 + stepY, 2, '#4a1218');
    pxLine(ctx, lx + 2, cy + 5, lx + 4, cy + 12 - stepY, 2, '#681a22');
  }

  // Carapace (3-tone crimson + dark obsidian underbelly)
  pxEllipse(ctx, cx, cy + 2, 14, 9, '#7a141c');
  pxEllipse(ctx, cx - 1, cy, 12, 7, '#b8222e');
  pxEllipse(ctx, cx - 3, cy - 2, 8, 4, '#ea4438'); // top-left highlight

  // Glowing pyre core sac on back
  const coreCol = swell > 0 ? '#ffcc33' : '#ff6611';
  pxEllipse(ctx, cx + 2, cy - 4, 5 + (swell > 0.3 ? 1 : 0), 3, coreCol);
  px(ctx, cx + 1, cy - 5, 3, 2, '#fff4b0');

  // Head + mandibles (facing left)
  pxEllipse(ctx, cx - 12, cy + 3, 5, 5, '#46121a');
  px(ctx, cx - 15, cy + 1, 3, 2, '#ffdd33'); // glowing eye
  pxLine(ctx, cx - 16, cy + 5, cx - 20, cy + 7, 2, '#d84830');
}

function drawWaspFrame(ctx, f) {
  const flap = [ -7, -2, 5, 0 ][f % 4];
  const bob = Math.round(Math.sin((f / 4) * Math.PI * 2) * 2);
  const cx = 24, cy = 26 + bob;

  // Translucent cyber wings
  pxEllipse(ctx, cx + 3, cy - 6 + flap, 9, 4, 'rgba(170, 255, 220, 0.72)');
  pxEllipse(ctx, cx + 2, cy - 7 + flap, 5, 2, 'rgba(235, 255, 250, 0.9)');

  // Segmented abdomen (facing left)
  pxEllipse(ctx, cx + 9, cy + 2, 8, 5, '#194d3e');
  pxEllipse(ctx, cx + 8, cy + 1, 6, 4, '#298064');
  px(ctx, cx + 6, cy - 1, 2, 6, '#aaff66'); // hazard stripe
  px(ctx, cx + 11, cy, 2, 5, '#aaff66');
  // Stinger
  pxLine(ctx, cx + 16, cy + 3, cx + 21, cy + 6, 2, '#ccffaa');

  // Thorax & visor head
  pxEllipse(ctx, cx - 2, cy, 7, 6, '#235e50');
  pxEllipse(ctx, cx - 3, cy - 2, 5, 3, '#44b898');
  pxEllipse(ctx, cx - 9, cy + 1, 5, 5, '#1b3e38');
  px(ctx, cx - 13, cy, 4, 2, '#00ffcc'); // visor optic
}

function drawWizardFrame(ctx, f) {
  const bob = Math.round(Math.sin((f / 6) * Math.PI * 2) * 2);
  const cx = 24, cy = 24 + bob;

  // Floating icy aura under robe
  pxEllipse(ctx, cx, cy + 16, 8 + (f % 2), 2, '#33bbff');

  // Robe body (3-tone cobalt)
  for (let row = 0; row < 20; row++) {
    const w = 8 + Math.floor(row * 0.5);
    const x = cx - Math.floor(w / 2);
    px(ctx, x, cy - 4 + row, w, 1, '#182b66');
    px(ctx, x, cy - 4 + row, Math.max(2, Math.floor(w * 0.35)), 1, '#2d4ea8');
  }
  // Glowing frost hem
  px(ctx, cx - 8, cy + 14, 16, 2, '#66eeff');

  // Hooded head + glowing eyes (facing left)
  pxEllipse(ctx, cx, cy - 8, 6, 6, '#223d8a');
  pxEllipse(ctx, cx - 1, cy - 10, 4, 3, '#446ee0');
  px(ctx, cx - 4, cy - 9, 5, 4, '#0c1228'); // shadow face
  px(ctx, cx - 3, cy - 8, 2, 2, '#77f6ff'); // eye

  // Orbiting rune crystal + staff
  const orbY = cy - 4 + Math.round(Math.cos((f / 6) * Math.PI * 2) * 3);
  pxLine(ctx, cx - 9, cy + 12, cx - 9, cy - 8, 2, '#6b7aa0');
  pxEllipse(ctx, cx - 9, orbY - 7, 3, 4, '#44ddff');
  px(ctx, cx - 10, orbY - 8, 2, 2, '#ffffff');
}

function drawGolemFrame(ctx, f) {
  const step = Math.sin((f / 6) * Math.PI * 2);
  const bob = Math.round(Math.abs(step) * -3);
  const cx = 64, cy = 62 + bob;

  // Massive legs
  const lOff = Math.round(step * 6);
  const rOff = -lOff;
  px(ctx, cx - 26, cy + 28 + lOff * 0.4, 18, 26, '#2b2028');
  px(ctx, cx - 26, cy + 28 + lOff * 0.4, 7, 22, '#473640');
  px(ctx, cx + 8,  cy + 28 + rOff * 0.4, 18, 26, '#2b2028');
  px(ctx, cx + 8,  cy + 28 + rOff * 0.4, 7, 22, '#473640');

  // Volcanic rock torso
  pxEllipse(ctx, cx, cy, 34, 32, '#2a1f24');
  pxEllipse(ctx, cx - 4, cy - 4, 28, 26, '#44333b');
  pxEllipse(ctx, cx - 10, cy - 10, 18, 14, '#634c54'); // top-left light

  // Molten lava fissures & core furnace
  pxEllipse(ctx, cx - 4, cy + 2, 11 + (f % 2), 10, '#ff4400');
  pxEllipse(ctx, cx - 5, cy + 1, 7, 6, '#ffaa22');
  px(ctx, cx - 7, cy - 1, 4, 4, '#fff6b8');

  pxLine(ctx, cx - 24, cy - 10, cx - 10, cy - 2, 3, '#ff5500');
  pxLine(ctx, cx + 8, cy - 4, cx + 22, cy - 14, 3, '#ff5500');

  // Head + blazing visor brow (facing left)
  pxEllipse(ctx, cx - 6, cy - 28, 14, 11, '#3b2b32');
  pxEllipse(ctx, cx - 8, cy - 31, 9, 6, '#5c4650');
  px(ctx, cx - 16, cy - 29, 10, 4, '#ffaa00');
  px(ctx, cx - 15, cy - 28, 6, 2, '#ffffff');

  // Heavy swinging fists
  const armY = Math.round(step * 4);
  pxEllipse(ctx, cx - 34, cy + 8 - armY, 13, 16, '#3b2b32');
  pxEllipse(ctx, cx - 36, cy + 4 - armY, 8, 10, '#5c4650');
  px(ctx, cx - 38, cy + 12 - armY, 8, 4, '#ff5500');

  pxEllipse(ctx, cx + 32, cy + 8 + armY, 13, 16, '#2b2028');
  px(ctx, cx + 28, cy + 12 + armY, 8, 4, '#ff4400');
}

export function generateEnemyArt(scene) {
  const specs = [
    { key: 'beetle_sheet', fw: 48,  fh: 48,  count: 6, draw: drawBeetleFrame, anim: 'beetle_scuttle', fps: 12 },
    { key: 'wasp_sheet',   fw: 48,  fh: 48,  count: 4, draw: drawWaspFrame,   anim: 'wasp_hover',     fps: 18 },
    { key: 'wizard_sheet', fw: 48,  fh: 48,  count: 6, draw: drawWizardFrame, anim: 'wizard_float',   fps: 8  },
    { key: 'golem_sheet',  fw: 128, fh: 128, count: 6, draw: drawGolemFrame,  anim: 'golem_walk',     fps: 8  },
  ];

  specs.forEach(s => {
    const c = createPixelCanvas(scene, s.key, s.fw * s.count, s.fh);
    if (c) {
      const scratch = makeScratch(s.fw, s.fh);
      for (let f = 0; f < s.count; f++) {
        scratch.ctx.clearRect(0, 0, s.fw, s.fh);
        s.draw(scratch.ctx, f);
        stampWithOutline(scratch.canvas, c.ctx, f * s.fw, 0, '#070810');
      }
      registerSheetFrames(c.tex, s.fw, s.fh, s.count);
    }

    if (!scene.anims.exists(s.anim)) {
      scene.anims.create({
        key: s.anim,
        frames: scene.anims.generateFrameNumbers(s.key, { start: 0, end: s.count - 1 }),
        frameRate: s.fps,
        repeat: -1,
      });
    }
  });
}
