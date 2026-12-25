// ============================================================
// AETHER BLADE — src/art/ArtRegistry.js
// Generates all procedural pixel-art assets once at boot
// ============================================================
import { generatePlayerArt } from './PlayerArt.js';
import { generateEnemyArt } from './EnemyArt.js';
import { generateWorldArt } from './WorldArt.js';
import { generateVfxArt } from './VfxArt.js';

export function generateAllArt(scene) {
  generatePlayerArt(scene);
  generateEnemyArt(scene);
  generateWorldArt(scene);
  generateVfxArt(scene);
}
