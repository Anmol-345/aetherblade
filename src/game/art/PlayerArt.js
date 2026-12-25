// ============================================================
// AETHER BLADE — src/art/PlayerArt.js
// 64x64 Cyber-Samurai matching b_Seamless_looping_8-s.mp4:
// White top-knot ponytail, cream headband, cyan visor, crimson scarf/cape,
// teal tunic, bare tan arms + black wraps, leather hip pouch, gold-tsuba katana
// ============================================================
import {
  createPixelCanvas, registerSheetFrames, makeScratch,
  stampWithOutline, px, pxLine, pxEllipse
} from './Palette.js';

const FW = 64;
const FH = 64;

// Frame layout (38 frames):
// 0-3:   idle (4)
// 4-11:  run (8)
// 12-13: jumpRise (2)
// 14-15: jumpFall (2)
// 16-17: land (2)
// 18-19: dash (2)
// 20-23: slash (4)
// 24-26: kick1 (3)
// 27-30: kick2 (4)
// 31-34: kick3 (4)
// 35-37: cast (3)
const POSES = [
  // idle 0..3 (alert stance, katana angled cleanly below scarf)
  { bob: 0,  lean: 1,  lLeg: [-6, 0],  rLeg: [6, 0],   scarf: 1,  fArm: [7, 0],   bArm: [-5, 4],  sword: [-6, 6,  -27, 17], curve: 2,  kickMode: 0 },
  { bob: 1,  lean: 1,  lLeg: [-6, 0],  rLeg: [6, 0],   scarf: 2,  fArm: [7, 1],   bArm: [-5, 5],  sword: [-6, 7,  -27, 18], curve: 2,  kickMode: 0 },
  { bob: 1,  lean: 1,  lLeg: [-6, 0],  rLeg: [6, 0],   scarf: 3,  fArm: [7, 1],   bArm: [-5, 5],  sword: [-6, 7,  -27, 18], curve: 2,  kickMode: 0 },
  { bob: 0,  lean: 1,  lLeg: [-6, 0],  rLeg: [6, 0],   scarf: 2,  fArm: [7, 0],   bArm: [-5, 4],  sword: [-6, 6,  -27, 17], curve: 2,  kickMode: 0 },

  // run 4..11 (forward sprint lean, katana trailing clearly below scarf, matching 00:00.500)
  { bob: -1, lean: 5,  lLeg: [-11, -2], rLeg: [11, -3], scarf: 6,  fArm: [9, -1],  bArm: [-7, 4],  sword: [-8, 5,  -29, 17], curve: 2,  kickMode: 0 },
  { bob: -2, lean: 5,  lLeg: [-7, -5],  rLeg: [7, -1],  scarf: 7,  fArm: [10, 0],  bArm: [-6, 5],  sword: [-7, 6,  -28, 18], curve: 2,  kickMode: 0 },
  { bob: 0,  lean: 6,  lLeg: [1, -1],   rLeg: [-3, -5], scarf: 8,  fArm: [8, -1],  bArm: [-8, 4],  sword: [-9, 5,  -30, 16], curve: 2,  kickMode: 0 },
  { bob: 1,  lean: 5,  lLeg: [9, -2],   rLeg: [-10, -2],scarf: 7,  fArm: [7, -2],  bArm: [-7, 3],  sword: [-8, 4,  -29, 16], curve: 2,  kickMode: 0 },
  { bob: -1, lean: 5,  lLeg: [11, -3],  rLeg: [-11, -2],scarf: 6,  fArm: [9, -1],  bArm: [-7, 4],  sword: [-8, 5,  -29, 17], curve: 2,  kickMode: 0 },
  { bob: -2, lean: 5,  lLeg: [6, -1],   rLeg: [-7, -5], scarf: 7,  fArm: [10, 0],  bArm: [-6, 5],  sword: [-7, 6,  -28, 18], curve: 2,  kickMode: 0 },
  { bob: 0,  lean: 6,  lLeg: [-2, -5],  rLeg: [2, -1],  scarf: 8,  fArm: [8, -1],  bArm: [-8, 4],  sword: [-9, 5,  -30, 16], curve: 2,  kickMode: 0 },
  { bob: 1,  lean: 5,  lLeg: [-9, -2],  rLeg: [9, -2],  scarf: 7,  fArm: [7, -2],  bArm: [-7, 3],  sword: [-8, 4,  -29, 16], curve: 2,  kickMode: 0 },

  // jumpRise 12..13 (coiled mid-air pose matching 00:01.500 & 00:06.000)
  { bob: -3, lean: 4,  lLeg: [-5, -6],  rLeg: [7, -9],  scarf: 5,  fArm: [9, -5],  bArm: [-6, 1],  sword: [-7, 2,  -26, 15], curve: 2,  kickMode: 0 },
  { bob: -4, lean: 4,  lLeg: [-6, -7],  rLeg: [8, -10], scarf: 6,  fArm: [9, -6],  bArm: [-6, 1],  sword: [-7, 2,  -26, 15], curve: 2,  kickMode: 0 },

  // jumpFall 14..15
  { bob: -1, lean: 1,  lLeg: [-6, 1],   rLeg: [5, -4],  scarf: -4, fArm: [9, -3],  bArm: [-6, 0],  sword: [-7, 1,  -26, 13], curve: 2,  kickMode: 0 },
  { bob: -1, lean: 0,  lLeg: [-7, 2],   rLeg: [6, -3],  scarf: -5, fArm: [9, -2],  bArm: [-6, 1],  sword: [-7, 2,  -26, 14], curve: 2,  kickMode: 0 },

  // land 16..17
  { bob: 4,  lean: 4,  lLeg: [-9, 0],   rLeg: [9, 0],   scarf: 2,  fArm: [8, 3],   bArm: [-6, 3],  sword: [-7, 4,  -25, 13], curve: 2,  kickMode: 0 },
  { bob: 2,  lean: 2,  lLeg: [-7, 0],   rLeg: [7, 0],   scarf: 1,  fArm: [7, 1],   bArm: [-5, 2],  sword: [-6, 3,  -24, 13], curve: 2,  kickMode: 0 },

  // dash 18..19 (low horizontal speed lean matching 00:03.500)
  { bob: 2,  lean: 10, lLeg: [-15, -3], rLeg: [-4, -6], scarf: 10, fArm: [12, -2], bArm: [-9, 1],  sword: [-10, 1, -31, 1],  curve: 1,  kickMode: 0, dash: true },
  { bob: 2,  lean: 11, lLeg: [-16, -4], rLeg: [-5, -5], scarf: 11, fArm: [13, -2], bArm: [-10, 1], sword: [-11, 1, -32, 0],  curve: 1,  kickMode: 0, dash: true },

  // slash 20..23 (high overhead draw -> sweeping forward katana cleave matching 00:04.500-00:05.500)
  { bob: 0,  lean: -1, lLeg: [-6, 0],   rLeg: [6, 0],   scarf: 2,  fArm: [-2, -11],bArm: [-6, 2],  sword: [-2, -12,-24, -22],curve: -2, kickMode: 0, slashPhase: 0 },
  { bob: 1,  lean: 6,  lLeg: [-8, 0],   rLeg: [11, -1], scarf: 7,  fArm: [13, -3], bArm: [-7, 2],  sword: [14, -4,  34, -12],curve: -2, kickMode: 0, slashPhase: 1 },
  { bob: 1,  lean: 7,  lLeg: [-8, 0],   rLeg: [12, 0],  scarf: 8,  fArm: [13, 3],  bArm: [-7, 3],  sword: [14, 4,   34, 14], curve: 2,  kickMode: 0, slashPhase: 2 },
  { bob: 0,  lean: 4,  lLeg: [-5, 0],   rLeg: [8, 0],   scarf: 5,  fArm: [9, 4],   bArm: [-5, 2],  sword: [9, 5,    24, 18], curve: 2,  kickMode: 0, slashPhase: 3 },

  // kick1 24..26 (Snap Front Kick)
  { bob: -1, lean: -3, lLeg: [-4, 0],   rLeg: [4, -7],  scarf: 3,  fArm: [4, -3],  bArm: [-5, 0],  sword: [-6, 1,  -25, 9],  curve: 2,  kickMode: 1 },
  { bob: -2, lean: -5, lLeg: [-5, 0],   rLeg: [19, -8], scarf: 5,  fArm: [2, -4],  bArm: [-6, 1],  sword: [-7, 2,  -26, 10], curve: 2,  kickMode: 1 },
  { bob: 0,  lean: -2, lLeg: [-4, 0],   rLeg: [9, -3],  scarf: 3,  fArm: [3, -3],  bArm: [-5, 1],  sword: [-6, 2,  -24, 9],  curve: 2,  kickMode: 1 },

  // kick2 27..30 (Rising Spin Crescent Kick)
  { bob: -3, lean: -2, lLeg: [-6, -2],  rLeg: [6, -12], scarf: 6,  fArm: [-5, -7], bArm: [-5, -1], sword: [-6, -1, -24, 6],  curve: 2,  kickMode: 2 },
  { bob: -5, lean: 2,  lLeg: [-4, -5],  rLeg: [17, -23],scarf: 8,  fArm: [-7, -5], bArm: [-6, 0],  sword: [-7, 0,  -25, 5],  curve: 2,  kickMode: 2 },
  { bob: -5, lean: 4,  lLeg: [-2, -6],  rLeg: [20, -26],scarf: 9,  fArm: [-6, -4], bArm: [-5, 1],  sword: [-6, 1,  -24, 6],  curve: 2,  kickMode: 2 },
  { bob: -2, lean: 2,  lLeg: [-5, -2],  rLeg: [11, -10],scarf: 5,  fArm: [-3, -3], bArm: [-4, 2],  sword: [-5, 3,  -22, 9],  curve: 2,  kickMode: 2 },

  // kick3 31..34 (Hurricane Flying Dive Kick)
  { bob: -2, lean: 6,  lLeg: [-10, -6], rLeg: [8, -10], scarf: 9,  fArm: [-7, -6], bArm: [-7, 1],  sword: [-8, 2,  -27, 7],  curve: 2,  kickMode: 3 },
  { bob: -1, lean: 11, lLeg: [-14, -7], rLeg: [22, -8], scarf: 11, fArm: [-9, -5], bArm: [-8, 2],  sword: [-9, 3,  -28, 8],  curve: 2,  kickMode: 3 },
  { bob: 0,  lean: 12, lLeg: [-13, -6], rLeg: [23, -6], scarf: 11, fArm: [-8, -4], bArm: [-7, 2],  sword: [-8, 3,  -27, 8],  curve: 2,  kickMode: 3 },
  { bob: 1,  lean: 7,  lLeg: [-9, -2],  rLeg: [14, -3], scarf: 7,  fArm: [-4, -3], bArm: [-5, 3],  sword: [-6, 4,  -24, 9],  curve: 2,  kickMode: 3 },

  // cast 35..37 (channeling stance)
  { bob: -1, lean: -1, lLeg: [-5, 0],   rLeg: [5, 0],   scarf: 4,  fArm: [10, -9], bArm: [-5, 2],  sword: [-6, 3,  -24, 11], curve: 2,  kickMode: 0, cast: true },
  { bob: -2, lean: 1,  lLeg: [-5, 0],   rLeg: [6, 0],   scarf: 6,  fArm: [13, -10],bArm: [-5, 2],  sword: [-6, 3,  -25, 10], curve: 2,  kickMode: 0, cast: true },
  { bob: -1, lean: 2,  lLeg: [-5, 0],   rLeg: [5, 0],   scarf: 5,  fArm: [12, -7], bArm: [-4, 2],  sword: [-5, 3,  -23, 11], curve: 2,  kickMode: 0, cast: true },
];

function drawPlayerBodyFrame(ctx, p) {
  const cx = 31 + p.lean;
  const baseY = 57;
  const hipY = baseY - 16 + p.bob;
  const torsoTop = hipY - 13;
  const headY = torsoTop - 10;

  // ── 1. Crimson-Red Scarf Tail streaming behind (matching video!) ──
  const scarfLen = 14 + Math.max(0, p.scarf);
  const scarfLift = p.scarf < 0 ? p.scarf * 1.8 : 0;
  for (let i = 0; i < scarfLen; i++) {
    const t = i / scarfLen;
    const sx = cx - 6 - i * 1.1;
    const wave = Math.sin(t * 4.5 + p.bob * 0.7) * 1.6;
    const sy = torsoTop - 1 + t * 7 + scarfLift + wave;
    const thick = Math.max(2, Math.round(5 - t * 2.5));
    const col = t < 0.35 ? '#e6242a' : t < 0.7 ? '#b5151c' : '#7a0c12';
    px(ctx, sx, sy, 3, thick, col);
    if (i % 3 === 0 && t < 0.6) px(ctx, sx, sy, 2, 1, '#ff595e');
  }

  // ── 2. Back Sword-Holding Arm (bare tan arm + dark gauntlet wrap) ──
  if (p.bArm) {
    const bhx = cx + p.bArm[0];
    const bhy = torsoTop + 4 + p.bArm[1];
    pxLine(ctx, cx - 3, torsoTop + 3, bhx, bhy, 3, '#b87d56'); // shadowed tan skin
    px(ctx, bhx - 1, bhy - 1, 4, 4, '#1b1e28'); // dark gauntlet grip
  }

  // ── 3. Fluffy White Samurai Top-Knot Ponytail (behind headband) ──
  const tailBob = Math.sin(p.bob * 0.7) * 1.2;
  pxEllipse(ctx, cx - 8, headY + 1 + tailBob, 6.5, 4.2, '#d8cfbe');
  pxEllipse(ctx, cx - 9, headY + tailBob, 5.5, 3.4, '#f7f2e8');
  px(ctx, cx - 15, headY + 1 + tailBob, 4, 3, '#bfb4a2'); // feathered tail tip
  px(ctx, cx - 16, headY + 2 + tailBob, 2, 2, '#f7f2e8');
  px(ctx, cx - 3, headY + 1, 3, 3, '#222633'); // tie band

  // ── 4. Armored Legs + Cyan-Trimmed Boots ──
  const drawLeg = (offX, offY, isFront) => {
    const footX = cx + offX;
    const footY = baseY + offY;
    const kneeX = Math.round((cx + footX) / 2 + 2);
    const kneeY = Math.round((hipY + footY) / 2 - 1);

    const thighCol = isFront ? '#262d3d' : '#181d28';
    const shinCol  = isFront ? '#313b4f' : '#1d2433';
    const kneeCol  = isFront ? '#5a667a' : '#353e4f';

    pxLine(ctx, cx, hipY, kneeX, kneeY, 4, thighCol);
    pxLine(ctx, kneeX, kneeY, footX, footY - 4, 4, shinCol);
    px(ctx, kneeX - 2, kneeY - 2, 4, 4, kneeCol); // metal knee guard
    // Cyber boots with bright cyan sole/ankle trim
    px(ctx, footX - 3, footY - 4, 7, 4, isFront ? '#232938' : '#171b26');
    px(ctx, footX - 2, footY - 1, 6, 1, isFront ? '#36f5ff' : '#168899');
    px(ctx, footX + 1, footY - 3, 3, 2, isFront ? '#36f5ff' : '#168899');
  };

  drawLeg(p.lLeg[0], p.lLeg[1], false);
  drawLeg(p.rLeg[0], p.rLeg[1], true);

  // Kick impact energy accents
  if (p.kickMode === 1 && p.rLeg[0] > 12) {
    pxEllipse(ctx, cx + p.rLeg[0] + 4, baseY + p.rLeg[1] - 3, 4, 3, '#ffaa22');
  } else if (p.kickMode === 2 && p.rLeg[1] < -16) {
    pxEllipse(ctx, cx + p.rLeg[0] + 2, baseY + p.rLeg[1] - 4, 5, 4, '#44f5ff');
    px(ctx, cx + p.rLeg[0] + 1, baseY + p.rLeg[1] - 5, 3, 3, '#ffffff');
  } else if (p.kickMode === 3 && p.rLeg[0] > 16) {
    pxEllipse(ctx, cx + p.rLeg[0] + 4, baseY + p.rLeg[1] - 4, 6, 4, '#ff5511');
    px(ctx, cx + p.rLeg[0] + 3, baseY + p.rLeg[1] - 5, 4, 2, '#ffee66');
  }

  // Dash wake accent
  if (p.dash) {
    pxLine(ctx, cx - 12, hipY + 4, cx - 22, hipY + 4, 2, '#36f5ff');
  }

  // ── 5. Dark Teal-Emerald Cyber Tunic + Brown Leather Hip Pouch ──
  px(ctx, cx - 6, torsoTop, 12, 14, '#135957');
  px(ctx, cx - 6, torsoTop, 5, 11, '#228c83'); // top-left teal highlight
  px(ctx, cx + 2, torsoTop + 2, 4, 11, '#0b3838'); // right shadow
  // Glowing cyan chest emblem line
  px(ctx, cx + 1, torsoTop + 5, 3, 4, '#2af5ff');
  // Brown leather belt & hanging pouch at hip (matching 00:00.000)
  px(ctx, cx - 6, torsoTop + 10, 12, 3, '#6e4c32');
  px(ctx, cx - 7, torsoTop + 11, 6, 6, '#8f6544');
  px(ctx, cx - 7, torsoTop + 11, 4, 2, '#b88860');

  // Gunmetal shoulder pauldron
  px(ctx, cx - 5, torsoTop - 1, 7, 5, '#4b5669');
  px(ctx, cx - 5, torsoTop - 1, 4, 2, '#7d8ca3');

  // ── 6. Crimson-Red Neck Cowl / Mask (wrapped around chin/neck) ──
  px(ctx, cx - 5, torsoTop - 4, 12, 6, '#d92128');
  px(ctx, cx - 5, torsoTop - 4, 6, 2, '#ff4d52');
  px(ctx, cx + 1, torsoTop - 1, 6, 3, '#941218');

  // ── 7. Head: Cream Forehead Band, Dark Mask, Bright Cyan Visor ──
  // Dark face underneath
  pxEllipse(ctx, cx + 1, headY + 5, 6, 5.5, '#191e2b');
  // Bright glowing cyan cyber-visor
  px(ctx, cx, headY + 4, 7, 3, '#22f2ff');
  px(ctx, cx + 2, headY + 4, 4, 1, '#c4ffff');
  // Off-white / cream forehead headband + brown side buckle
  px(ctx, cx - 5, headY + 1, 12, 4, '#e6decb');
  px(ctx, cx - 5, headY + 1, 8, 2, '#faf5ea');
  px(ctx, cx + 3, headY + 1, 3, 2, '#a37b56'); // side metal/leather pin

  // ── 8. Front Bare Muscular Arm + Black Hand Wrap ──
  const handX = cx + p.fArm[0];
  const handY = torsoTop + 4 + p.fArm[1];
  const elbowX = Math.round((cx + 3 + handX) / 2);
  const elbowY = Math.round((torsoTop + 3 + handY) / 2 + 1);
  pxLine(ctx, cx + 3, torsoTop + 3, elbowX, elbowY, 3, '#e0a77e'); // tan skin highlight
  pxLine(ctx, elbowX, elbowY, handX, handY, 3, '#c98d64');
  px(ctx, handX - 1, handY - 1, 4, 4, '#1b1e28'); // fingerless black wrap
  if (p.cast) {
    pxEllipse(ctx, handX + 3, handY - 2, 4, 4, '#36f5ff');
    px(ctx, handX + 2, handY - 3, 3, 3, '#ffffff');
  }
}

function drawPlayerBladeFrame(ctx, p) {
  const cx = 31 + p.lean;
  const hipY = 57 - 16 + p.bob;
  const torsoTop = hipY - 13;
  const [hx, hy, tx, ty] = p.sword;
  const x0 = cx + hx;
  const y0 = torsoTop + 4 + hy;
  const x1 = cx + tx;
  const y1 = torsoTop + 4 + ty;

  // Slightly curved katana spine via quadratic midpoint offset
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2 + (p.curve || 0);

  if (p.slashPhase === 1 || p.slashPhase === 2) {
    const arcY = p.slashPhase === 1 ? y1 - 8 : y1 - 12;
    pxLine(ctx, x0 + 6, y0 - 12, x1 - 4, arcY, 2, 'rgba(255, 255, 255, 0.78)');
  }

  // Outer luminous edge + pure white plasma core (tinted dynamically per element!)
  pxLine(ctx, x0, y0, mx, my, 3, '#d4e8ff');
  pxLine(ctx, mx, my, x1, y1, 3, '#d4e8ff');
  pxLine(ctx, x0, y0, mx, my, 1, '#ffffff');
  pxLine(ctx, mx, my, x1, y1, 1, '#ffffff');
  px(ctx, Math.round(x1) - 1, Math.round(y1) - 1, 2, 2, '#ffffff');

  // Gold circular tsuba (handguard) + dark hilt
  px(ctx, x0 - 2, y0 - 2, 5, 5, '#e8a820');
  px(ctx, x0 - 1, y0 - 1, 3, 3, '#ffe466');
}

export function generatePlayerArt(scene) {
  const count = POSES.length;
  const sheetW = FW * count;

  const body = createPixelCanvas(scene, 'player_sheet', sheetW, FH);
  if (body) {
    const scratch = makeScratch(FW, FH);
    POSES.forEach((p, idx) => {
      scratch.ctx.clearRect(0, 0, FW, FH);
      drawPlayerBodyFrame(scratch.ctx, p);
      stampWithOutline(scratch.canvas, body.ctx, idx * FW, 0, '#090a12');
    });
    registerSheetFrames(body.tex, FW, FH, count);
  }

  const blade = createPixelCanvas(scene, 'blade_sheet', sheetW, FH);
  if (blade) {
    const scratch = makeScratch(FW, FH);
    POSES.forEach((p, idx) => {
      scratch.ctx.clearRect(0, 0, FW, FH);
      drawPlayerBladeFrame(scratch.ctx, p);
      stampWithOutline(scratch.canvas, blade.ctx, idx * FW, 0, '#141824');
    });
    registerSheetFrames(blade.tex, FW, FH, count);
  }

  const animDefs = [
    { key: 'player_idle',      frames: [0, 1, 2, 3],               frameRate: 6,  repeat: -1 },
    { key: 'player_run',       frames: [4, 5, 6, 7, 8, 9, 10, 11], frameRate: 14, repeat: -1 },
    { key: 'player_jump_rise', frames: [12, 13],                   frameRate: 10, repeat: -1 },
    { key: 'player_jump_fall', frames: [14, 15],                   frameRate: 10, repeat: -1 },
    { key: 'player_land',      frames: [16, 17],                   frameRate: 22, repeat: 0  },
    { key: 'player_dash',      frames: [18, 19],                   frameRate: 16, repeat: -1 },
    { key: 'player_slash',     frames: [20, 21, 22, 23],           frameRate: 28, repeat: 0  },
    { key: 'player_kick',      frames: [24, 25, 26],               frameRate: 22, repeat: 0  },
    { key: 'player_kick1',     frames: [24, 25, 26],               frameRate: 22, repeat: 0  },
    { key: 'player_kick2',     frames: [27, 28, 29, 30],           frameRate: 24, repeat: 0  },
    { key: 'player_kick3',     frames: [31, 32, 33, 34],           frameRate: 24, repeat: 0  },
    { key: 'player_cast',      frames: [35, 36, 37],               frameRate: 16, repeat: 0  },
  ];

  animDefs.forEach(def => {
    if (!scene.anims.exists(def.key)) {
      scene.anims.create({
        key: def.key,
        frames: scene.anims.generateFrameNumbers('player_sheet', { frames: def.frames }),
        frameRate: def.frameRate,
        repeat: def.repeat,
      });
    }
    const bKey = def.key.replace('player_', 'blade_');
    if (!scene.anims.exists(bKey)) {
      scene.anims.create({
        key: bKey,
        frames: scene.anims.generateFrameNumbers('blade_sheet', { frames: def.frames }),
        frameRate: def.frameRate,
        repeat: def.repeat,
      });
    }
  });
}
