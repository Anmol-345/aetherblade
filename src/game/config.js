// ============================================================
// AETHER BLADE — src/config.js
// Shared constants, asset manifest, controls, element lookup
// ============================================================

export const USE_PROCEDURAL_ART = true;

export const ASSETS = {
  playerIdle  : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_ea1e5cf261bb7e1a/Orange-cloaked-cyberpunk-sci-fi-swordsma-1781508713876.png',
  playerRun   : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_4a1927bce9809c7b/Orange-cloaked-cyberpunk-sci-fi-swordsma-1781508636876.png',
  playerJump  : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_4077f439cdd4b7ed/Orange-cloaked-cyberpunk-sci-fi-swordsma-1781508651535.png',
  playerSlash : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_6c17c5fc99bb1b08/Orange-cloaked-cyberpunk-sci-fi-swordsma-1781508655947.png',
  player      : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_a7de4e0a5b384a4e/Orange-cloaked-sci-fi-swordsman-warrior--1781473798736.png',
  beetle      : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_40b40a2e7abcffa3/Red-ground-beetle-enemy-side-view-pixel--1781473773601.png',
  wasp        : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_12088db71573602d/Hover-wasp-drone-enemy-side-view-pixel-a-1781473788579.png',
  wizard      : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_02c8032130130eff/Blue-robed-wizard-mage-enemy-side-view-p-1781473832859.png',
  golem       : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_bff9872a3b414ac2/Massive-molten-lava-rock-golem-boss-fron-1781473826868.png',
  tile        : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_4a01dfd24fdc02f4/Stone-platform-tile-block-pixel-art-16-b-1781473845994.png',
  bgSky       : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_f50aab88ba3338b5/Deep-indigo-starry-night-sky-background--1781473899110.png',
  bgMtn       : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_28e8e5fbf6a04339/Dark-volcanic-mountain-silhouettes-backg-1781473874183.png',
  bgRuin      : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_12f6b18758c43d24/Ruined-rocky-foreground-ruins-background-1781473907360.png',
  fireball    : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_3ea4ed50b16e0cd7/Fire-explosion-magma-ball-projectile-pix-1781473920372.png',
  iceShrd     : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_b6387c90320304a2/Ice-freeze-dash-projectile-crystal-shard-1781473925667.png',
  tornado     : 'https://api.gamenest.ai/asset-cdn/user_ss0hupcn/asset_36ea511b55bb1062/Wind-tornado-piercing-vortex-projectile--1781473940111.png',
};

export const W = 800;
export const H = 450;
export const GROUND_Y = H - 60;
export const TILE_W = 64;
export const TILE_H = 32;
export const PLAYER_SPEED = 220;
export const JUMP_VEL = -600;
export const GRAVITY = 1400;
export const AETHER_MAX = 100;
export const MAX_BULLETS = 30;
export const MAX_ENEMIES = 20;
export const MAX_TILES = 80;

export const ELEM_COLORS = {
  FIRE:  0xff4400,
  ICE:   0x44ddff,
  EARTH: 0x88aa22,
  WIND:  0xaaffaa,
  VOLT:  0xffff00,
  CRYO:  0x88eeff,
  NONE:  0xffffff,
};

export const DEFAULT_CONTROLS = {
  jump:  'SPACE',
  dash:  'C',
  slash: 'F',
  kick:  'D',
  fire:  'Q',
  ice:   'W',
  earth: 'E',
  wind:  'R',
  cast:  'SHIFT',
};

const CONTROLS_STORAGE_KEY = 'aether_blade_controls';

export function saveControls() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(window.CONTROLS || DEFAULT_CONTROLS));
  } catch {
    // ignore storage quota errors
  }
}

// Stores rebindable controls globally so GameScene and SettingsScene can read/write them
export function initControls() {
  if (typeof window === 'undefined') return;
  let saved = {};
  try {
    const raw = window.localStorage?.getItem(CONTROLS_STORAGE_KEY);
    if (raw) saved = JSON.parse(raw) || {};
  } catch {
    saved = {};
  }
  window.CONTROLS = { ...DEFAULT_CONTROLS, ...saved, ...(window.CONTROLS || {}) };
}

export function resetControlsToDefaults() {
  if (typeof window === 'undefined') return;
  window.CONTROLS = { ...DEFAULT_CONTROLS };
  saveControls();
}

// keys is a Set of bound key strings (reads from CONTROLS at call time)
export function getElement(keys) {
  const C = window.CONTROLS || DEFAULT_CONTROLS;
  const f = keys.has(C.fire);
  const i = keys.has(C.ice);
  const e = keys.has(C.earth);
  const w = keys.has(C.wind);
  if (f && i) return 'VOLT';
  if (i && w) return 'CRYO';
  if (f && w) return 'FIRE';
  if (e && w) return 'WIND';
  if (f) return 'FIRE';
  if (i) return 'ICE';
  if (e) return 'EARTH';
  if (w) return 'WIND';
  return 'NONE';
}
