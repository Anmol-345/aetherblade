// ============================================================
// AETHER BLADE — src/scenes/BootScene.js
// ============================================================
import { ASSETS, W, H, USE_PROCEDURAL_ART } from '../config.js';
import { generateAllArt } from '../art/ArtRegistry.js';
import { BIOMES } from '../art/WorldArt.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const g = this.add.graphics();
    g.fillStyle(0x050712, 1); g.fillRect(0, 0, W, H);
    g.fillStyle(0x111a33, 1); g.fillRoundedRect(W / 2 - 200, H / 2 - 18, 400, 36, 6);
    g.lineStyle(2, 0x00d8ff, 0.7).strokeRoundedRect(W / 2 - 200, H / 2 - 18, 400, 36, 6);

    const bar = this.add.graphics();
    this.add.text(W / 2, H / 2 - 54, 'AETHER BLADE', {
      fontSize: '34px', color: '#00ffff', fontFamily: 'Courier New',
      fontStyle: 'bold', stroke: '#003366', strokeThickness: 5
    }).setOrigin(0.5);
    this.add.text(W / 2, H / 2 + 40, 'LOADING ASSETS...', {
      fontSize: '13px', color: '#7799bb', fontFamily: 'Courier New'
    }).setOrigin(0.5);

    this.load.on('progress', v => {
      bar.clear();
      bar.fillStyle(0x00ffcc, 1);
      bar.fillRoundedRect(W / 2 - 196, H / 2 - 14, 392 * v, 28, 4);
    });

    if (USE_PROCEDURAL_ART) {
      // Load real painted 2.5D sprites, enemies, platforms & seamless biome backgrounds
      this.load.spritesheet('hd_player', '/assets/sprites/player_sheet.png', {
        frameWidth: 96,
        frameHeight: 96,
      });
      this.load.image('hd_beetle', '/assets/sprites/enemy_beetle.png');
      this.load.image('hd_wasp',   '/assets/sprites/enemy_wasp.png');
      this.load.image('hd_wizard', '/assets/sprites/enemy_wizard.png');
      this.load.image('hd_golem',  '/assets/sprites/enemy_golem.png');

      BIOMES.forEach(b => {
        const id = b.id;
        this.load.image('hd_bg_' + id,          '/assets/sprites/bg_' + id + '.png');
        this.load.image('hd_tile_' + id,        '/assets/sprites/tile_' + id + '.png');
        this.load.image('hd_tile_cap_l_' + id,  '/assets/sprites/tile_cap_l_' + id + '.png');
        this.load.image('hd_tile_mid_1_' + id,  '/assets/sprites/tile_mid_1_' + id + '.png');
        this.load.image('hd_tile_mid_2_' + id,  '/assets/sprites/tile_mid_2_' + id + '.png');
        this.load.image('hd_tile_cap_r_' + id,  '/assets/sprites/tile_cap_r_' + id + '.png');
      });
    } else {
      Object.entries(ASSETS).forEach(([k, url]) => this.load.image(k, url));
    }
  }

  create() {
    if (USE_PROCEDURAL_ART) {
      generateAllArt(this);

      // Apply smooth linear filtering on high-detail painted 2.5D textures
      Object.keys(this.textures.list).forEach(key => {
        if (key.startsWith('hd_')) {
          this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
        }
      });

      const hdAnims = [
        { key: 'hd_idle',      frames: [0, 1, 2, 1],          frameRate: 6,  repeat: -1 },
        { key: 'hd_jump_rise', frames: [3, 4],                frameRate: 10, repeat: 0  },
        { key: 'hd_jump_fall', frames: [5],                   frameRate: 1,  repeat: 0  },
        { key: 'hd_jump',      frames: [3, 4, 5],             frameRate: 8,  repeat: 0  },
        { key: 'hd_land',      frames: [6, 0],                frameRate: 18, repeat: 0  },
        { key: 'hd_run',       frames: [7, 8, 9, 10, 11, 12], frameRate: 13, repeat: -1 },
        { key: 'hd_dash',      frames: [13, 14],              frameRate: 16, repeat: -1 },
        { key: 'hd_slash',     frames: [15, 16, 17, 18],      frameRate: 24, repeat: 0  },
        { key: 'hd_kick1',     frames: [19, 20, 21],          frameRate: 18, repeat: 0  },
        { key: 'hd_kick2',     frames: [22, 23, 24],          frameRate: 15, repeat: 0  },
        { key: 'hd_kick3',     frames: [25, 26, 27],          frameRate: 14, repeat: 0  },
        { key: 'hd_cast',      frames: [28, 29],              frameRate: 12, repeat: 0  },
        { key: 'hd_hurt',      frames: [30, 31],              frameRate: 10, repeat: 0  },
      ];
      hdAnims.forEach(a => {
        if (!this.anims.exists(a.key) && this.textures.exists('hd_player')) {
          this.anims.create({
            key: a.key,
            frames: a.frames.map(f => ({ key: 'hd_player', frame: f })),
            frameRate: a.frameRate,
            repeat: a.repeat,
          });
        }
      });
    }
    this.scene.start('AffinityPick');
  }
}
