// ============================================================
// AETHER BLADE — src/art/WorldArt.js
// 4 Procedural Biomes matched to b_Seamless_looping_8-s.mp4:
// 1. Cyber Rainy Neon City  2. Frozen Cryo Ruins
// 3. Molten Volcanic Cavern 4. Anemo Sky Sanctum
// ============================================================
import { createPixelCanvas, px, pxLine, pxEllipse, hash2d } from './Palette.js';
import { W, H, TILE_W, TILE_H } from '../config.js';

export const BIOMES = [
  {
    id: 'neon',
    name: 'NEON DUSK CITADEL',
    accent: '#00f0ff',
    accentHex: 0x00f0ff,
    weatherColor: 0x88b4ff,
    weatherType: 'rain',
    skyBands: ['#110a24', '#181036', '#21184c', '#2c2266', '#382e80', '#443b94'],
    horizonGlow: 'rgba(130, 95, 235, 0.14)',
    starColor: '#b5d6ff',
    mtnFar: '#161133',
    mtnNear: '#1d1742',
    mtnRim: '#3f3585',
    towerAccent: '#ff38e8',
    towerAlt: '#00e5ff',
    ruinBody: '#141129',
    ruinRim: '#2e2a54',
    ruinAccent: '#ff38e8',
    ruinAlt: '#00e5ff',
    fogColor: 'rgba(42, 34, 96, 0.36)',
    tileDark: '#0b0c16',
    tileMid: '#1e2236',
    tileHi: '#3d4566',
    tileRim: '#00f0ff',
    tileRimHi: '#b8ffff',
    tileRune: '#ff38e8',
  },
  {
    id: 'cryo',
    name: 'FROZEN CRYO RUINS',
    accent: '#66f2ff',
    accentHex: 0x66f2ff,
    weatherColor: 0xdffbff,
    weatherType: 'snow',
    skyBands: ['#0a1022', '#0f1933', '#152447', '#1c325c', '#254373', '#2e558a'],
    horizonGlow: 'rgba(120, 225, 255, 0.18)',
    starColor: '#e8fcff',
    mtnFar: '#10203a',
    mtnNear: '#193252',
    mtnRim: '#7cd8f5',
    towerAccent: '#66eeff',
    towerAlt: '#d4f8ff',
    ruinBody: '#122238',
    ruinRim: '#5596bf',
    ruinAccent: '#66eeff',
    ruinAlt: '#e6faff',
    fogColor: 'rgba(85, 175, 215, 0.32)',
    tileDark: '#0c1322',
    tileMid: '#1d2b44',
    tileHi: '#b8e8f8',
    tileRim: '#55f0ff',
    tileRimHi: '#ffffff',
    tileRune: '#33d6ff',
  },
  {
    id: 'molten',
    name: 'MOLTEN VOLCANIC CORE',
    accent: '#ff6622',
    accentHex: 0xff6622,
    weatherColor: 0xff8833,
    weatherType: 'embers',
    skyBands: ['#0c0306', '#160609', '#220a0d', '#300f10', '#421612', '#571f13'],
    horizonGlow: 'rgba(255, 88, 16, 0.24)',
    starColor: '#ffcc88',
    mtnFar: '#160709',
    mtnNear: '#240b0e',
    mtnRim: '#7d2814',
    towerAccent: '#ff5511',
    towerAlt: '#ffbb33',
    ruinBody: '#1a0a0c',
    ruinRim: '#4a1b16',
    ruinAccent: '#ff4400',
    ruinAlt: '#ffbb33',
    fogColor: 'rgba(130, 32, 10, 0.36)',
    tileDark: '#120708',
    tileMid: '#261416',
    tileHi: '#4a292b',
    tileRim: '#ff5500',
    tileRimHi: '#ffd866',
    tileRune: '#ff3300',
  },
  {
    id: 'anemo',
    name: 'ANEMO SKY SANCTUM',
    accent: '#66ffaa',
    accentHex: 0x66ffaa,
    weatherColor: 0xc4ffea,
    weatherType: 'wind',
    skyBands: ['#0d1e2b', '#142f3f', '#1c4454', '#265c6b', '#337580', '#428e94'],
    horizonGlow: 'rgba(160, 225, 235, 0.22)',
    starColor: '#e0fff2',
    mtnFar: '#14303c',
    mtnNear: '#1c424d',
    mtnRim: '#8cc0ce',
    towerAccent: '#77ffbb',
    towerAlt: '#ffdd66',
    ruinBody: '#162c38',
    ruinRim: '#487688',
    ruinAccent: '#ffdd55',
    ruinAlt: '#9988ff',
    fogColor: 'rgba(120, 185, 200, 0.28)',
    tileDark: '#101422',
    tileMid: '#222b42',
    tileHi: '#6e7e9e',
    tileRim: '#ffdd55',
    tileRimHi: '#fff6c4',
    tileRune: '#8866ff',
  },
];

function drawSkyForBiome(ctx, b, idx) {
  const ys = [0, 85, 165, 245, 325, 395, 450];
  b.skyBands.forEach((col, i) => {
    px(ctx, 0, ys[i], W, ys[i + 1] - ys[i], col);
  });

  // Soft randomized dither between bands
  for (let band = 1; band < b.skyBands.length; band++) {
    const by = ys[band];
    for (let dy = -6; dy <= 6; dy += 2) {
      const prob = 0.5 - (dy / 12) * 0.45;
      for (let x = 0; x < W; x += 2) {
        if (hash2d(x, by + dy, 31 + idx) < prob) {
          px(ctx, x, by + dy, 2, 2, b.skyBands[band]);
        }
      }
    }
  }

  // Atmospheric mist / cloud glow
  for (let y = 220; y < 444; y += 2) {
    for (let x = (y % 4); x < W; x += 4) {
      if (hash2d(x, y, 40 + idx) > 0.62) {
        px(ctx, x, y, 2, 1, b.horizonGlow);
      }
    }
  }

  // Biome-specific sky features matching video
  if (b.id === 'neon') {
    // Faint vertical city light-shafts in rainy mist
    [90, 260, 480, 670].forEach((lx, k) => {
      px(ctx, lx, 60, 46, H - 60, k % 2 === 0 ? 'rgba(95, 70, 210, 0.08)' : 'rgba(0, 200, 255, 0.06)');
    });
  } else if (b.id === 'cryo') {
    // Soft wintry clouds & ice halo
    for (let x = 0; x < W; x += 2) {
      const u = (x / W) * Math.PI * 2;
      const ay = 105 + Math.round(Math.sin(u * 2) * 20);
      px(ctx, x, ay, 2, 26, 'rgba(120, 235, 255, 0.12)');
    }
  } else if (b.id === 'molten') {
    // Rising volcanic heat-haze streaks
    for (let i = 0; i < 60; i++) {
      const ex = Math.floor(hash2d(i, 4, 88) * W);
      const ey = Math.floor(hash2d(i, 5, 88) * 340) + 60;
      px(ctx, ex, ey, 2, 3, i % 2 === 0 ? '#ff6622' : '#ffcc44');
    }
  } else if (b.id === 'anemo') {
    // Billowing pixel cumulus clouds (matching 00:05.500 - 00:07.000!)
    const cloudCenters = [80, 200, 340, 480, 620, 740];
    cloudCenters.forEach((cx, k) => {
      const cy = 285 + (k % 3) * 22;
      pxEllipse(ctx, cx, cy, 54, 28, '#538699');
      pxEllipse(ctx, cx - 12, cy - 10, 40, 22, '#7db0c2');
      pxEllipse(ctx, cx - 18, cy - 16, 26, 14, '#b8dce8');
    });
    // Distant floating dark islands
    [130, 390, 650].forEach((ix, k) => {
      const iy = 96 + (k % 2) * 34;
      px(ctx, ix - 22, iy, 44, 12, '#132836');
      px(ctx, ix - 14, iy + 12, 28, 12, '#0d1c26');
      px(ctx, ix - 6, iy + 24, 12, 8, '#09141c');
    });
  }

  for (let i = 0; i < 90; i++) {
    const sx = Math.floor(hash2d(i, 1, 7 + idx * 13) * W);
    const sy = Math.floor(hash2d(i, 2, 7 + idx * 13) * 240);
    const bright = hash2d(i, 3, 7 + idx * 13);
    px(ctx, sx, sy, 1, 1, bright > 0.75 ? b.starColor : b.mtnRim);
  }
}

function drawMountainForBiome(ctx, b, idx) {
  if (b.id === 'neon') {
    // Tall blocky cyberpunk megastructures with lit windows + neon vertical signs (matching 00:00.000!)
    const buildings = [
      { x: 10,  w: 92,  h: 310, win: true,  neon: null },
      { x: 112, w: 74,  h: 245, win: false, neon: { x: 20, y: 50, w: 18, h: 48, col: '#ff38e8' } },
      { x: 200, w: 110, h: 340, win: true,  neon: { x: 66, y: 95, w: 22, h: 52, col: '#00e5ff' } },
      { x: 332, w: 86,  h: 270, win: true,  neon: null },
      { x: 432, w: 118, h: 355, win: true,  neon: { x: 38, y: 40, w: 24, h: 58, col: '#ff38e8' } },
      { x: 568, w: 94,  h: 280, win: false, neon: { x: 34, y: 110, w: 22, h: 46, col: '#00e5ff' } },
      { x: 676, w: 114, h: 325, win: true,  neon: { x: 74, y: 58, w: 20, h: 50, col: '#ff38e8' } },
    ];
    buildings.forEach((bd, k) => {
      const ty = H - bd.h;
      px(ctx, bd.x, ty, bd.w, bd.h, k % 2 === 0 ? b.mtnFar : b.mtnNear);
      px(ctx, bd.x, ty, 3, bd.h, b.mtnRim);
      px(ctx, bd.x + 8, ty - 18, 4, 18, b.mtnRim); // rooftop antenna

      // Warm amber/cyan lit windows
      if (bd.win) {
        for (let wy = ty + 24; wy < H - 70; wy += 22) {
          for (let wx = bd.x + 12; wx < bd.x + bd.w - 16; wx += 18) {
            if (hash2d(wx, wy, 11 + k) > 0.52) {
              px(ctx, wx, wy, 8, 10, hash2d(wx, wy, 23) > 0.35 ? '#ffb84d' : '#4de6ff');
            }
          }
        }
      }

      // Glowing hollow neon vertical rectangle billboards
      if (bd.neon) {
        const nx = bd.x + bd.neon.x;
        const ny = ty + bd.neon.y;
        ctx.strokeStyle = bd.neon.col;
        ctx.lineWidth = 3;
        ctx.strokeRect(nx, ny, bd.neon.w, bd.neon.h);
        px(ctx, nx + 5, ny + 8, bd.neon.w - 10, 3, bd.neon.col);
        px(ctx, nx + 5, ny + 18, bd.neon.w - 10, 2, '#ffffff');
      }
    });
  } else if (b.id === 'cryo') {
    // Snow-capped industrial towers in icy fog (matching 00:02.500 - 00:03.500)
    const towers = [24, 150, 290, 440, 585, 705];
    towers.forEach((tx, k) => {
      const tw = 74 + (k % 3) * 18;
      const th = 220 + (k % 3) * 55;
      const ty = H - th;
      px(ctx, tx, ty, tw, th, k % 2 === 0 ? b.mtnFar : b.mtnNear);
      px(ctx, tx, ty, 4, th, b.mtnRim);
      // Thick snow-cap crust + icicle drips on tower roofs
      px(ctx, tx - 3, ty, tw + 6, 12, '#b8efff');
      px(ctx, tx - 3, ty, tw + 6, 4, '#ffffff');
      for (let ix = tx; ix < tx + tw; ix += 10) {
        px(ctx, ix, ty + 12, 3, 6 + (ix % 7), '#8ce2ff');
      }
      // Small cyan telemetry lights
      px(ctx, tx + 14, ty + 34, 10, 4, '#44eeff');
    });
  } else if (b.id === 'molten') {
    // Jagged volcanic cavern ridges & lava falls
    for (let x = 0; x < W; x += 2) {
      const t = (x / W) * Math.PI * 2;
      const ridge = 210 + Math.sin(t * 2 + 0.4) * 44 + Math.cos(t * 5) * 18;
      const yTop = Math.round(ridge);
      px(ctx, x, yTop, 2, H - yTop, b.mtnNear);
      px(ctx, x, yTop, 2, 3, b.mtnRim);
    }
    // Glowing lava veins down cavern wall
    [120, 340, 560, 720].forEach((vx, k) => {
      pxLine(ctx, vx, 240, vx + (k % 2 ? 18 : -18), H - 50, 3, '#ff4400');
      pxLine(ctx, vx, 240, vx + (k % 2 ? 18 : -18), H - 50, 1, '#ffcc44');
    });
  } else {
    // Anemo distant rolling mist mountains & floating sanctuary spires
    for (let x = 0; x < W; x += 2) {
      const t = (x / W) * Math.PI * 2;
      const ridge = 265 + Math.sin(t * 3 + 1.0) * 28 + Math.cos(t * 6) * 12;
      px(ctx, x, Math.round(ridge), 2, H - Math.round(ridge), b.mtnNear);
    }
  }
}

function drawRuinForBiome(ctx, b) {
  if (b.id === 'neon') {
    // Heavy cyber industrial wall structures, pipes, cyan door strips & [□ _ -] neon terminal signs!
    const blocks = [60, 320, 580];
    blocks.forEach((bx, k) => {
      const bw = 135;
      const bh = 230 + (k % 2) * 35;
      const topY = H - bh;
      px(ctx, bx, topY, bw, bh, b.ruinBody);
      px(ctx, bx, topY, 4, bh, b.ruinRim);
      // Pipes along side
      px(ctx, bx - 10, topY + 30, 10, bh - 30, '#1e1b3a');
      px(ctx, bx + bw, topY + 45, 8, bh - 45, '#1e1b3a');
      // Cyan door lintels
      px(ctx, bx + 20, topY + 120, 34, 4, '#00f0ff');
      px(ctx, bx + 84, topY + 120, 30, 4, '#00f0ff');
      // Signature [□ _ -] glowing magenta terminal sign (from 00:00.500!)
      if (k !== 1) {
        const sx = bx + 22, sy = topY + 42, sw = 90, sh = 42;
        px(ctx, sx, sy, sw, sh, '#120b24');
        ctx.strokeStyle = '#ff38e8';
        ctx.lineWidth = 3;
        ctx.strokeRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 12, sy + 13, 14, 14);
        px(ctx, sx + 34, sy + 24, 12, 3, '#ffffff');
        px(ctx, sx + 54, sy + 14, 16, 3, '#ffffff');
      }
    });
  } else if (b.id === 'cryo') {
    // Frozen industrial wall blocks with jagged ceiling icicles & frost crust
    const blocks = [50, 310, 560];
    blocks.forEach((bx, k) => {
      const bw = 130, bh = 210 + (k % 2) * 30;
      const topY = H - bh;
      px(ctx, bx, topY, bw, bh, b.ruinBody);
      px(ctx, bx, topY, 4, bh, b.ruinRim);
      px(ctx, bx - 4, topY, bw + 8, 10, '#d8f8ff');
      for (let ix = bx + 6; ix < bx + bw - 6; ix += 14) {
        px(ctx, ix, topY + 44, 4, 12 + (ix % 9), '#99ecff');
      }
      px(ctx, bx + 24, topY + 24, 24, 5, '#55eeff');
    });
  } else if (b.id === 'molten') {
    // Heavy volcanic basalt pillars & rocky cavern arch frames
    const pillars = [45, 225, 425, 625];
    pillars.forEach((pxX, i) => {
      const pw = 48 + (i % 2) * 18;
      const ph = 180 + (i % 3) * 45;
      const topY = H - ph;
      px(ctx, pxX, topY, pw, ph, b.ruinBody);
      px(ctx, pxX, topY, 5, ph, b.ruinRim);
      px(ctx, pxX + 10, topY + 30, 3, ph - 40, '#ff4400'); // glowing magma crack
    });
  } else {
    // Anemo distant sky monolith pillars & wind lines
    const pillars = [80, 340, 600];
    pillars.forEach((pxX, i) => {
      const pw = 34;
      const ph = 150 + (i % 2) * 30;
      const topY = H - ph;
      px(ctx, pxX, topY, pw, ph, b.ruinBody);
      px(ctx, pxX, topY, 3, ph, b.ruinRim);
      px(ctx, pxX + 14, topY + 20, 4, ph - 30, b.ruinAccent);
    });
  }
}

function drawFogForBiome(ctx, b) {
  for (let y = H - 140; y < H; y += 2) {
    const t = (y - (H - 140)) / 140;
    ctx.fillStyle = b.fogColor;
    ctx.globalAlpha = t * 0.85;
    ctx.fillRect(0, y, W, 2);
  }
  ctx.globalAlpha = 1;
}

function drawTileForBiome(ctx, b, variant, seedOffset) {
  if (b.id === 'molten') {
    // Volcanic rock platform with blazing molten lava glow along bottom/rim!
    px(ctx, 0, 0, TILE_W, TILE_H, '#16090a');
    px(ctx, 0, 2, TILE_W, TILE_H - 10, '#2c1618');
    px(ctx, 0, 0, TILE_W, 4, '#5e2c2a');
    // Glowing molten magma river base underneath
    px(ctx, 0, TILE_H - 7, TILE_W, 7, '#ff3b00');
    px(ctx, 4, TILE_H - 5, TILE_W - 8, 3, '#ffaa22');
    px(ctx, 10, TILE_H - 4, 18, 2, '#fff099');
    px(ctx, 42, TILE_H - 4, 14, 2, '#fff099');
  } else if (b.id === 'cryo') {
    // Steel tech deck with thick snow top crust + cyan light strip + hanging icicles!
    px(ctx, 0, 0, TILE_W, TILE_H, '#0e1628');
    px(ctx, 0, 6, TILE_W, TILE_H - 12, '#1d2d4a');
    // Snow crust on top
    px(ctx, 0, 0, TILE_W, 6, '#aeeeff');
    px(ctx, 0, 0, TILE_W, 3, '#ffffff');
    // Neon cyan strip
    px(ctx, 6, 12, 24, 2, '#44f5ff');
    px(ctx, 38, 12, 18, 2, '#44f5ff');
    // Hanging icicles underneath
    for (let x = 6; x < TILE_W - 4; x += 12) {
      px(ctx, x, TILE_H - 5, 3, 5, '#8ee8ff');
      px(ctx, x + 1, TILE_H - 3, 1, 3, '#ffffff');
    }
  } else if (b.id === 'anemo') {
    // Sleek hover-platform with gold/violet light strip & under-slung thruster bracket
    px(ctx, 0, 0, TILE_W, TILE_H - 4, '#192036');
    px(ctx, 0, 0, TILE_W, 5, '#7e8fad');
    px(ctx, 0, 0, TILE_W, 2, '#dce7f7');
    px(ctx, 6, 11, 28, 3, b.tileRim); // gold energy strip
    px(ctx, 40, 11, 18, 3, b.tileRune); // violet energy strip
    // Under-slung bracket
    px(ctx, 16, TILE_H - 4, TILE_W - 32, 4, '#0c101c');
  } else {
    // Neon Cyber Deck: heavy dark steel deck with glowing cyan/magenta/orange strips!
    px(ctx, 0, 0, TILE_W, TILE_H, '#0c0e18');
    px(ctx, 0, 3, TILE_W, TILE_H - 7, '#1d2236');
    px(ctx, 0, 0, TILE_W, 4, '#3d4666');
    px(ctx, 0, 1, TILE_W, 2, variant === 1 ? '#ff38e8' : variant === 2 ? '#ff7733' : '#00f0ff');
    px(ctx, 0, 1, TILE_W, 1, '#e8ffff');
    const seams = variant === 1 ? [16, 44] : variant === 2 ? [24, 52] : [20, 48];
    seams.forEach(sx => {
      px(ctx, sx, 4, 2, TILE_H - 8, '#0b0d17');
      px(ctx, sx + 2, 5, 1, TILE_H - 10, '#333b59');
    });
    px(ctx, 8, 16, 20, 3, variant === 2 ? '#ff7733' : '#00e5ff');
    px(ctx, 38, 16, 16, 3, '#ff38e8');
  }

  if (variant === 'capL') {
    px(ctx, 0, 0, 3, TILE_H, '#07080f');
    px(ctx, 3, 1, 2, TILE_H - 5, b.tileHi);
  } else if (variant === 'capR') {
    px(ctx, TILE_W - 3, 0, 3, TILE_H, '#07080f');
    px(ctx, TILE_W - 5, 4, 2, TILE_H - 8, '#07080f');
  }
}

function generateBiomeProps(scene) {
  // Neon biome prop: wooden cyber crate (matching 00:00.000 & 00:01.500!)
  const crate = createPixelCanvas(scene, 'prop_neon', 26, 24);
  if (crate) {
    px(crate.ctx, 2, 2, 22, 22, '#4a2e1b');
    px(crate.ctx, 4, 4, 18, 18, '#7a4d2c');
    px(crate.ctx, 4, 4, 18, 3, '#9e683d');
    pxLine(crate.ctx, 4, 4, 21, 21, 2, '#5c381f');
    px(crate.ctx, 2, 2, 22, 2, '#2a180c');
    px(crate.ctx, 2, 22, 22, 2, '#2a180c');
    crate.tex.refresh();
    crate.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // Cryo prop: snow-covered crate / frost crystal
  const cry = createPixelCanvas(scene, 'prop_cryo', 28, 30);
  if (cry) {
    px(cry.ctx, 3, 10, 22, 20, '#5a3b26');
    px(cry.ctx, 3, 7, 22, 5, '#aeeeff');
    px(cry.ctx, 3, 7, 22, 2, '#ffffff');
    pxLine(cry.ctx, 20, 29, 23, 14, 3, '#55eeff');
    cry.tex.refresh();
    cry.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // Molten prop: glowing Aether energy crystal pedestal (matching 00:04.500!)
  const mol = createPixelCanvas(scene, 'prop_molten', 26, 36);
  if (mol) {
    px(mol.ctx, 5, 28, 16, 8, '#3a4254');
    px(mol.ctx, 7, 25, 12, 4, '#70809e');
    // Floating faceted cyan crystal
    pxEllipse(mol.ctx, 13, 13, 5, 9, '#33ddff');
    pxEllipse(mol.ctx, 12, 11, 3, 6, '#b8ffff');
    px(mol.ctx, 12, 8, 2, 6, '#ffffff');
    mol.tex.refresh();
    mol.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // Anemo prop: sleek wind-beacon crate
  const ane = createPixelCanvas(scene, 'prop_anemo', 24, 28);
  if (ane) {
    px(ane.ctx, 4, 8, 16, 20, '#2a334d');
    px(ane.ctx, 4, 8, 16, 3, '#6b7fa8');
    px(ane.ctx, 10, 13, 4, 10, '#66ffaa');
    ane.tex.refresh();
    ane.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

export function generateWorldArt(scene) {
  BIOMES.forEach((b, idx) => {
    const suf = '_' + b.id;

    const tileVariants = [
      { sub: 'tile',       variant: 0 },
      { sub: 'tile_mid_1', variant: 1 },
      { sub: 'tile_mid_2', variant: 2 },
      { sub: 'tile_cap_l', variant: 'capL' },
      { sub: 'tile_cap_r', variant: 'capR' },
    ];
    tileVariants.forEach(tv => {
      const keys = idx === 0 ? [tv.sub, tv.sub + suf] : [tv.sub + suf];
      keys.forEach(k => {
        const c = createPixelCanvas(scene, k, TILE_W, TILE_H);
        if (c) {
          drawTileForBiome(c.ctx, b, tv.variant, idx * 7);
          c.tex.refresh();
          c.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
        }
      });
    });

    const layers = [
      { sub: 'bgSky',  draw: (ctx) => drawSkyForBiome(ctx, b, idx) },
      { sub: 'bgMtn',  draw: (ctx) => drawMountainForBiome(ctx, b, idx) },
      { sub: 'bgRuin', draw: (ctx) => drawRuinForBiome(ctx, b) },
      { sub: 'bgFog',  draw: (ctx) => drawFogForBiome(ctx, b) },
    ];
    layers.forEach(ly => {
      const keys = idx === 0 ? [ly.sub, ly.sub + suf] : [ly.sub + suf];
      keys.forEach(k => {
        const c = createPixelCanvas(scene, k, W, H);
        if (c) {
          ly.draw(c.ctx);
          c.tex.refresh();
          c.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
        }
      });
    });
  });

  generateBiomeProps(scene);
}
