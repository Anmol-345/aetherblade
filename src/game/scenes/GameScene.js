// ============================================================
// AETHER BLADE — src/scenes/GameScene.js
// ============================================================
import {
  W, H, GROUND_Y, TILE_W, TILE_H,
  PLAYER_SPEED, JUMP_VEL, GRAVITY, AETHER_MAX,
  MAX_BULLETS, MAX_ENEMIES, MAX_TILES, ELEM_COLORS,
  USE_PROCEDURAL_ART, getElement,
} from '../config.js';
import { DebugOverlay } from '../ui/DebugOverlay.js';
import { drawPanelBox, createCyberButton } from '../ui/UITheme.js';
import { SoundEngine, initAudioSettings, saveAudioSettings } from '../audio/SoundEngine.js';
import { BIOMES } from '../art/WorldArt.js';
import { emitGameEvent, getRankForDistance, hashEventLog, hashEventLogSync } from '../bridge.ts';

export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create(data) {
    this.cameras.main.setBackgroundColor(0x050510);
    initAudioSettings();
    SoundEngine.music('upbeat');

    // ── Affinity (from picker) ──
    this.affinity = (data && data.affinity) ? data.affinity : 'FIRE';
    this.affinityKeyMap = {
      FIRE: window.CONTROLS.fire,
      ICE: window.CONTROLS.ice,
      EARTH: window.CONTROLS.earth,
      WIND: window.CONTROLS.wind,
    };
    this.paused = false;
    this.pauseOverlay = null;
    this._pauseObjects = null;
    this._pauseButtons = null;

    // ── Core State ──
    this.gameOver   = false;
    this.distance   = 0;
    this.wave       = 1;
    this.waveTimer  = 0;
    this.aether     = AETHER_MAX * 0.7;
    this.hp         = 3;
    this.maxHp      = 3;
    this.hurtTimer  = 0;
    this.slashTimer = 0;
    this.kickTimer  = 0;
    this.spellCooldown = 0;
    this.spellImmunity = 0;
    this.iceDashing = false;
    this.iceDashTimer = 0;
    this.cameraX    = 0;
    this.scrollX    = 0;
    this.elemKeys   = new Set();
    this.shiftHeld  = false;
    this.enemySpawnTimer = 0;
    this.earthPlatformCool = 0;

    // ── Movement & Feel State ──
    this.coyoteTimer      = 0;
    this.jumpBufferTimer  = 0;
    this.airJumpsLeft     = 1;
    this.airDashAvailable = true;
    this.dashTimer        = 0;
    this.dashCooldown     = 0;
    this.dropThroughTimer = 0;
    this.dropThroughY     = null;
    this.downHeld         = false;
    this.squashX          = 1;
    this.squashY          = 1;
    this.hitStopTimer     = 0;
    this.windLungeTimer   = 0;
    this.afterimageSpawnT = 0;

    // ── Consecutive Kick Combo State ──
    this.kickComboStep   = 0;   // 0 -> 1 -> 2 -> 0
    this.kickComboWindow = 0;   // time left to chain next kick
    this.kickLungeTimer  = 0;   // forward surge for kick 3

    // ── Run Telemetry (emitted via typed bridge, zero chain code) ──
    this.runElapsedMs     = 0;
    this.maxBiomeReached  = 0;
    this.killsByType      = { beetle: 0, wasp: 0, wizard: 0, golem: 0 };
    this.spellsCastByType = { FIRE: 0, ICE: 0, EARTH: 0, WIND: 0, VOLT: 0, CRYO: 0 };
    this.maxKickCombo     = 0;
    this.damageTaken      = 0;
    this.lastDamageCause  = 'unknown';
    this.runEvents        = [{ t: 0, e: 'start', d: this.affinity }];
    this._lastStatsEmitMs = 0;
    this._runEndedEmitted = false;

    emitGameEvent({
      type: 'run_started',
      payload: { affinity: this.affinity, startedAt: Date.now() },
    });

    // ── Parallax + Fog + Crossfade layers ──
    this.biomeIndex = 0;
    this._biomeTween = null;
    const initBiome = BIOMES[0];
    this.useHdBg = USE_PROCEDURAL_ART && this.textures.exists('hd_bg_' + initBiome.id);

    if (this.useHdBg) {
      const hdBgKey = 'hd_bg_' + initBiome.id;
      const fogKey = this.textures.exists('bgFog_' + initBiome.id) ? 'bgFog_' + initBiome.id : null;
      this.bgSky = this.add.tileSprite(0, 0, W, H, hdBgKey).setOrigin(0, 0).setDepth(0);
      this.bgMtn = null;
      this.bgRuin = null;
      this.bgFog = fogKey ? this.add.tileSprite(0, 0, W, H, fogKey).setOrigin(0, 0).setDepth(3).setAlpha(0.5) : null;

      this.bgSkyNext = this.add.tileSprite(0, 0, W, H, hdBgKey).setOrigin(0, 0).setDepth(0.2).setAlpha(0).setVisible(false);
      this.bgMtnNext = null;
      this.bgRuinNext = null;
      this.bgFogNext = fogKey ? this.add.tileSprite(0, 0, W, H, fogKey).setOrigin(0, 0).setDepth(3.2).setAlpha(0).setVisible(false) : null;
    } else {
      const hasBiomeTex = this.textures.exists('bgSky_' + initBiome.id);
      const skyKey  = hasBiomeTex ? 'bgSky_'  + initBiome.id : 'bgSky';
      const mtnKey  = hasBiomeTex ? 'bgMtn_'  + initBiome.id : 'bgMtn';
      const ruinKey = hasBiomeTex ? 'bgRuin_' + initBiome.id : 'bgRuin';
      const fogKey  = this.textures.exists('bgFog_' + initBiome.id) ? 'bgFog_' + initBiome.id : null;

      this.bgSky  = this.add.tileSprite(0, 0, W, H, skyKey).setOrigin(0, 0).setDepth(0);
      this.bgMtn  = this.add.tileSprite(0, 0, W, H, mtnKey).setOrigin(0, 0).setDepth(1).setAlpha(0.92);
      this.bgRuin = this.add.tileSprite(0, 0, W, H, ruinKey).setOrigin(0, 0).setDepth(2).setAlpha(0.84);
      this.bgFog  = fogKey ? this.add.tileSprite(0, 0, W, H, fogKey).setOrigin(0, 0).setDepth(3) : null;

      this.bgSkyNext  = this.add.tileSprite(0, 0, W, H, skyKey).setOrigin(0, 0).setDepth(0.2).setAlpha(0).setVisible(false);
      this.bgMtnNext  = this.add.tileSprite(0, 0, W, H, mtnKey).setOrigin(0, 0).setDepth(1.2).setAlpha(0).setVisible(false);
      this.bgRuinNext = this.add.tileSprite(0, 0, W, H, ruinKey).setOrigin(0, 0).setDepth(2.2).setAlpha(0).setVisible(false);
      this.bgFogNext  = fogKey ? this.add.tileSprite(0, 0, W, H, fogKey).setOrigin(0, 0).setDepth(3.2).setAlpha(0).setVisible(false) : null;
    }

    // ── Groups ──
    this.platforms  = this.add.group({ maxSize: MAX_TILES });
    this.props      = this.add.group({ maxSize: 30 });
    this.enemies    = this.add.group({ maxSize: MAX_ENEMIES });
    this.bullets    = this.add.group({ maxSize: MAX_BULLETS });
    this.particles  = this.add.group({ maxSize: 40 });
    this.afterimages = [];
    this.weatherParticles = [];
    this.speedGfx = this.add.graphics().setDepth(4);

    // ── Player + Elemental Glow ──
    this.useHdArt = USE_PROCEDURAL_ART && this.textures.exists('hd_player');
    this.useProcArt = USE_PROCEDURAL_ART && this.textures.exists('player_sheet');
    this.hdBaseScale = 0.86;
    if (this.useHdArt) {
      this.player = this.add.sprite(180, GROUND_Y - 52, 'hd_player', 7)
        .setDepth(10).setScale(this.hdBaseScale);
      this.playerBlade = null;
      this.bladeGlow = null;
      this.elemGlow = this.textures.exists('fx_softglow')
        ? this.add.image(180, GROUND_Y - 52, 'fx_softglow')
            .setDepth(9.5).setTint(ELEM_COLORS[this.affinity] || 0xff4400).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.45)
        : null;
      this.player.play('hd_run');

      for (let i = 0; i < 8; i++) {
        const gh = this.add.sprite(0, 0, 'hd_player', 7)
          .setDepth(9).setVisible(false).setAlpha(0);
        gh.life = 0;
        gh.worldX = 0;
        this.afterimages.push(gh);
      }
      this._afterimageIdx = 0;
    } else if (this.useProcArt) {
      this.player = this.add.sprite(180, GROUND_Y - 40, 'player_sheet', 4)
        .setDepth(10).setScale(1.0);
      this.bladeGlow = this.add.sprite(180, GROUND_Y - 40, 'blade_sheet', 4)
        .setDepth(10.5).setScale(1.08).setAlpha(0.38).setBlendMode(Phaser.BlendModes.ADD);
      this.playerBlade = this.add.sprite(180, GROUND_Y - 40, 'blade_sheet', 4)
        .setDepth(11).setScale(1.0);
      this.elemGlow = null;
      this.player.play('player_run');
      this.bladeGlow.play('blade_run');
      this.playerBlade.play('blade_run');

      for (let i = 0; i < 8; i++) {
        const gh = this.add.sprite(0, 0, 'player_sheet', 4)
          .setDepth(9).setVisible(false).setAlpha(0);
        gh.life = 0;
        gh.worldX = 0;
        this.afterimages.push(gh);
      }
      this._afterimageIdx = 0;
    } else {
      this.player = this.add.image(180, GROUND_Y - 64, 'playerRun')
        .setDepth(10).setScale(0.55);
      this.playerBlade = null;
      this.bladeGlow = null;
      this.elemGlow = null;
    }

    this.playerVX = PLAYER_SPEED;
    this.playerVY = 0;
    this.onGround = false;
    this.playerWorldX = 180;
    this.actionAnimTimer = 0;
    this.actionAnimName  = null;
    this.actionLockTimer = 0; // non-cancellable windup

    this.slashGfx = this.add.graphics().setDepth(12);
    this.enemyHpGfx = this.add.graphics().setDepth(18);
    this.cursors = this.input.keyboard.createCursorKeys();

    // ── HUD (fixed camera) ──
    this.hudCam = this.cameras.add(0, 0, W, H);
    const ignoreList = [
      this.bgSky, this.bgSkyNext,
      this.speedGfx, this.slashGfx, this.enemyHpGfx, this.player, ...this.afterimages
    ];
    if (this.bgMtn) ignoreList.push(this.bgMtn);
    if (this.bgRuin) ignoreList.push(this.bgRuin);
    if (this.bgMtnNext) ignoreList.push(this.bgMtnNext);
    if (this.bgRuinNext) ignoreList.push(this.bgRuinNext);
    if (this.bgFog) ignoreList.push(this.bgFog);
    if (this.bgFogNext) ignoreList.push(this.bgFogNext);
    if (this.elemGlow) ignoreList.push(this.elemGlow);
    if (this.bladeGlow) ignoreList.push(this.bladeGlow);
    if (this.playerBlade) ignoreList.push(this.playerBlade);

    // Ambient biome weather particles (18 pooled screen-space sprites)
    if (this.useProcArt && this.textures.exists('fx_dot')) {
      for (let i = 0; i < 18; i++) {
        const wp = this.add.image(
          Math.random() * W,
          Math.random() * H,
          i % 3 === 0 ? 'fx_shard' : 'fx_dot'
        ).setDepth(3.5).setAlpha(0.32).setTint(initBiome.weatherColor).setScale(0.5);
        wp.speedMul = 0.7 + Math.random() * 0.7;
        this.weatherParticles.push(wp);
        ignoreList.push(wp);
      }
    }

    this.hudCam.ignore(ignoreList);

    this.buildHUD();
    this.debugOverlay = new DebugOverlay(this);

    // ── Controls Registration ──
    this._registerControls = () => {
      this.input.keyboard.removeAllListeners();
      this.input.removeAllListeners();

      const C = window.CONTROLS;

      ['fire', 'ice', 'earth', 'wind'].forEach(el => {
        const k = C[el];
        this.input.keyboard.on('keydown-' + k, () => this.elemKeys.add(k));
        this.input.keyboard.on('keyup-' + k,   () => this.elemKeys.delete(k));
      });
      this.affinityKeyMap = { FIRE: C.fire, ICE: C.ice, EARTH: C.earth, WIND: C.wind };

      // Jump (supports buffer, coyote, double jump, drop-through, variable jump)
      const onJumpDown = () => {
        if (this.gameOver || this.paused) return;
        if (this.downHeld && this.onGround) {
          this.dropThroughPlatform();
        } else {
          this.jumpBufferTimer = 0.12;
          this.tryJump();
        }
      };
      const onJumpUp = () => {
        if (this.gameOver || this.paused) return;
        if (this.playerVY < -60) {
          this.playerVY *= 0.45;
        }
      };
      this.input.keyboard.on('keydown-' + C.jump, onJumpDown);
      this.input.keyboard.on('keyup-' + C.jump, onJumpUp);
      this.input.keyboard.on('keydown-UP', onJumpDown);
      this.input.keyboard.on('keyup-UP', onJumpUp);

      // Down (for drop-through)
      this.input.keyboard.on('keydown-DOWN', () => { this.downHeld = true; });
      this.input.keyboard.on('keyup-DOWN',   () => { this.downHeld = false; });
      this.input.keyboard.on('keydown-S',    () => { this.downHeld = true; });
      this.input.keyboard.on('keyup-S',      () => { this.downHeld = false; });

      // Dash
      const dashKey = C.dash || 'C';
      this.input.keyboard.on('keydown-' + dashKey, () => { if (!this.gameOver && !this.paused) this.doDash(); });

      // Consecutive Kick Combo
      this.input.keyboard.on('keydown-' + C.kick, () => { if (!this.gameOver && !this.paused) this.doKick(); });

      // Slash
      this.input.keyboard.on('keydown-' + C.slash, () => { if (!this.gameOver && !this.paused) this.doSlash(); });

      // Cast spell
      this.input.keyboard.on('keydown-' + C.cast, () => {
        this.shiftHeld = true;
        this.doCastSpell();
      });
      this.input.keyboard.on('keyup-' + C.cast, () => { this.shiftHeld = false; });

      // Pause / ESC
      this.input.keyboard.on('keydown-ESC', () => this.togglePause());
      this.input.keyboard.on('keydown-P',   () => this.togglePause());

      // Debug overlay toggle
      this.input.keyboard.on('keydown', (ev) => {
        if (ev.code === 'F3' || ev.code === 'Backquote') {
          ev.preventDefault();
          if (this.debugOverlay) this.debugOverlay.toggle();
        }
      });

      this.input.on('pointerdown', (ptr) => {
        if (this.gameOver || this.paused) return;
        if (ptr.x >= W - 112 && ptr.y <= 54) return;
        if (ptr.y < H * 0.35) {
          this.jumpBufferTimer = 0.12;
          this.tryJump();
          return;
        }
        this.doSlash();
      });
    };
    this._registerControls();

    // ── Build initial terrain ──
    this.nextPlatX = 0;
    this.nextPlatY = GROUND_Y;

    const startLen = 10;
    for (let t = 0; t < startLen; t++) {
      this._createTile(t * TILE_W, GROUND_Y, t, startLen);
    }
    this.nextPlatX = startLen * TILE_W;

    for (let i = 0; i < 20; i++) this.spawnNextPlatform();

    this.lastTime = this.time.now;

    // ── Visibility pause ──
    this._onVisibilityChange = () => {
      if (document.hidden) {
        SoundEngine.setSuspended(true);
        if (this.scene.isActive('Game')) this.scene.pause();
      } else {
        SoundEngine.setSuspended(false);
        if (this.scene.isPaused('Game') && !this.scene.isActive('Settings')) this.scene.resume();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    const onTeardown = () => {
      this._emitExitRunIfNeeded('player_exit');
      if (this._onVisibilityChange) {
        document.removeEventListener('visibilitychange', this._onVisibilityChange);
        this._onVisibilityChange = null;
      }
      if (this.debugOverlay) {
        this.debugOverlay.destroy();
        this.debugOverlay = null;
      }
    };
    this.events.once('shutdown', onTeardown);
    this.events.once('destroy', onTeardown);
  }

  _createTile(worldX, centerY, index, totalLen, tint = null) {
    const b = BIOMES[this.biomeIndex] || BIOMES[0];
    const suf = '_' + b.id;
    let base = 'tile';
    if (this.useHdArt || this.useProcArt) {
      if (index === 0) base = 'tile_cap_l';
      else if (index === totalLen - 1) base = 'tile_cap_r';
      else if (index % 3 === 1) base = 'tile_mid_1';
      else if (index % 3 === 2) base = 'tile_mid_2';
    }
    const hdKey = 'hd_' + base + suf;
    if (this.useHdArt && this.textures.exists(hdKey)) {
      const tile = this.add.image(worldX - this.cameraX, centerY + 6, hdKey)
        .setDepth(5)
        .setDisplaySize(TILE_W, 48);
      if (tint !== null) tile.setTint(tint);
      tile.platTop = centerY - TILE_H / 2;
      tile.worldX  = worldX;
      this.platforms.add(tile);
      if (this.hudCam) this.hudCam.ignore(tile);
      return tile;
    }

    const key = (this.useProcArt && this.textures.exists(base + suf))
      ? base + suf
      : (this.textures.exists(base) ? base : 'tile');
    const tile = this.add.image(worldX - this.cameraX, centerY, key)
      .setDepth(5)
      .setDisplaySize(TILE_W, TILE_H);
    if (tint !== null) tile.setTint(tint);
    tile.platTop = centerY - TILE_H / 2;
    tile.worldX  = worldX;
    this.platforms.add(tile);
    if (this.hudCam) this.hudCam.ignore(tile);
    return tile;
  }

  _spawnPlatformProp(worldX, platTop) {
    if (!this.useProcArt || this.props.getLength() >= 28) return;
    const b = BIOMES[this.biomeIndex] || BIOMES[0];
    const propKey = 'prop_' + b.id;
    if (!this.textures.exists(propKey)) return;
    const prop = this.add.image(worldX - this.cameraX, platTop, propKey)
      .setOrigin(0.5, 1)
      .setDepth(4.5)
      .setAlpha(0.9);
    prop.worldX = worldX;
    this.props.add(prop);
    if (this.hudCam) this.hudCam.ignore(prop);
  }

  _switchBiome(newIdx) {
    if (newIdx === this.biomeIndex) return;
    this.biomeIndex = newIdx;
    if (newIdx > this.maxBiomeReached) this.maxBiomeReached = newIdx;
    this._pushRunEvent('biome', newIdx);
    const b = BIOMES[newIdx];
    const suf = '_' + b.id;

    if (this._biomeTween) {
      this._biomeTween.stop();
      this._biomeTween = null;
    }

    if (this.useHdBg) {
      const hdBgKey = 'hd_bg' + suf;
      const fogKey = this.textures.exists('bgFog' + suf) ? 'bgFog' + suf : null;
      this.bgSkyNext.setTexture(hdBgKey).setAlpha(0).setVisible(true);
      const targets = [this.bgSkyNext];
      if (this.bgFogNext && fogKey) {
        this.bgFogNext.setTexture(fogKey).setAlpha(0).setVisible(true);
        targets.push(this.bgFogNext);
      }
      this._biomeTween = this.tweens.add({
        targets,
        alpha: 1,
        duration: 1600,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.bgSky.setTexture(hdBgKey);
          if (this.bgFog && fogKey) this.bgFog.setTexture(fogKey).setAlpha(0.5);
          targets.forEach(t => t.setAlpha(0).setVisible(false));
          this._biomeTween = null;
        },
      });
    } else {
      const skyKey  = this.textures.exists('bgSky'  + suf) ? 'bgSky'  + suf : 'bgSky';
      const mtnKey  = this.textures.exists('bgMtn'  + suf) ? 'bgMtn'  + suf : 'bgMtn';
      const ruinKey = this.textures.exists('bgRuin' + suf) ? 'bgRuin' + suf : 'bgRuin';
      const fogKey  = this.textures.exists('bgFog'  + suf) ? 'bgFog'  + suf : null;

      this.bgSkyNext.setTexture(skyKey).setAlpha(0).setVisible(true);
      this.bgMtnNext.setTexture(mtnKey).setAlpha(0).setVisible(true);
      this.bgRuinNext.setTexture(ruinKey).setAlpha(0).setVisible(true);
      const targets = [this.bgSkyNext, this.bgMtnNext, this.bgRuinNext];
      if (this.bgFogNext && fogKey) {
        this.bgFogNext.setTexture(fogKey).setAlpha(0).setVisible(true);
        targets.push(this.bgFogNext);
      }

      this._biomeTween = this.tweens.add({
        targets,
        alpha: 1,
        duration: 1600,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.bgSky.setTexture(skyKey);
          this.bgMtn.setTexture(mtnKey);
          this.bgRuin.setTexture(ruinKey);
          if (this.bgFog && fogKey) this.bgFog.setTexture(fogKey);
          targets.forEach(t => t.setAlpha(0).setVisible(false));
          this._biomeTween = null;
        },
      });
    }

    // Re-skin any off-screen platforms & props already buffered ahead of the right viewport edge
    const offRight = this.cameraX + W + 20;
    this.platforms.getChildren().forEach(tile => {
      if (tile.worldX >= offRight) {
        const curKey = tile.texture ? tile.texture.key : 'tile';
        const base = curKey.replace(/_(neon|cryo|molten|anemo)$/, '');
        const nextKey = base + suf;
        if (this.textures.exists(nextKey)) tile.setTexture(nextKey);
      }
    });
    const propKey = 'prop_' + b.id;
    if (this.textures.exists(propKey)) {
      this.props.getChildren().forEach(pr => {
        if (pr.worldX >= offRight) pr.setTexture(propKey);
      });
    }

    // Update ambient weather color
    this.weatherParticles.forEach(wp => wp.setTint(b.weatherColor));

    // Biome announcement banner on HUD camera
    const banner = this.add.text(W / 2, 110, 'BIOME // ' + b.name, {
      fontSize: '15px',
      color: b.accent,
      fontFamily: 'Courier New',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(60).setScrollFactor(0).setAlpha(0);
    this.cameras.main.ignore(banner);

    this.tweens.add({
      targets: banner,
      alpha: 1,
      y: 96,
      duration: 350,
      hold: 1500,
      yoyo: true,
      onComplete: () => banner.destroy(),
    });
  }

  // ── Pause / Settings ────────────────────────────────────────
  togglePause() {
    if (this.gameOver) return;
    this.paused = !this.paused;
    if (this.paused) {
      if (!this.pauseOverlay) {
        this.pauseOverlay = this.add.graphics().setDepth(200).setScrollFactor(0);
        this.pauseOverlay.fillStyle(0x02040e, 0.82).fillRect(0, 0, W, H);
        drawPanelBox(this.pauseOverlay, W / 2 - 170, 56, 340, 336, {
          fill: 0x070d20, fillAlpha: 0.96, border: 0x00e5ff, borderAlpha: 0.8, radius: 12
        });

        this.pauseTitleTxt = this.add.text(W / 2, 98, 'PAUSED', {
          fontSize: '38px', color: '#00ffff', fontFamily: 'Courier New',
          fontStyle: 'bold', stroke: '#003366', strokeThickness: 5
        }).setOrigin(0.5).setDepth(201).setScrollFactor(0);

        const resumeBtn = createCyberButton(this, W / 2, 168, 240, 44, '► RESUME', {
          fill: 0x062d54, hoverFill: 0x0c4a88, border: 0x00ffff,
          textColor: '#00ffff', fontSize: '18px', depth: 201, scrollFactor: 0,
          onClick: () => this.togglePause(),
        });

        const settingsBtn = createCyberButton(this, W / 2, 228, 240, 44, '⚙ SETTINGS', {
          fill: 0x071d38, hoverFill: 0x0f3460, border: 0x3399ee,
          textColor: '#66ccff', fontSize: '17px', depth: 201, scrollFactor: 0,
          onClick: () => {
            SoundEngine.sfx('click');
            SoundEngine.stopMusic();
            this.scene.pause('Game');
            this.scene.launch('Settings', { from: 'Game', returnData: { affinity: this.affinity } });
          },
        });

        const menuBtn = createCyberButton(this, W / 2, 288, 240, 44, '◄ MAIN MENU', {
          fill: 0x1e0b24, hoverFill: 0x351440, border: 0x9966cc,
          textColor: '#cc99ff', fontSize: '16px', depth: 201, scrollFactor: 0,
          onClick: () => {
            SoundEngine.sfx('click');
            SoundEngine.stopMusic();
            this._emitExitRunIfNeeded('player_exit');
            this.scene.start('Menu', { affinity: this.affinity });
          },
        });

        this.pauseHintTxt = this.add.text(W / 2, 356, 'ESC or P to resume', {
          fontSize: '11px', color: '#5b7290', fontFamily: 'Courier New'
        }).setOrigin(0.5).setDepth(201).setScrollFactor(0);

        this._pauseButtons = [resumeBtn, settingsBtn, menuBtn];
        this._pauseObjects = [
          this.pauseOverlay, this.pauseTitleTxt,
          ...resumeBtn.objects, ...settingsBtn.objects, ...menuBtn.objects,
          this.pauseHintTxt,
        ];
        this.cameras.main.ignore(this._pauseObjects);
      } else {
        this.pauseOverlay.setVisible(true);
        this.pauseTitleTxt.setVisible(true);
        this.pauseHintTxt.setVisible(true);
        this._pauseButtons.forEach(b => b.setVisible(true));
      }
      SoundEngine.stopMusic();
      SoundEngine.sfx('click');
    } else {
      if (this._pauseObjects) {
        this.pauseOverlay.setVisible(false);
        this.pauseTitleTxt.setVisible(false);
        this.pauseHintTxt.setVisible(false);
        this._pauseButtons.forEach(b => b.setVisible(false));
      }
      SoundEngine.music('upbeat');
      SoundEngine.sfx('click');
      this.affinityKeyMap = {
        FIRE: window.CONTROLS.fire,
        ICE: window.CONTROLS.ice,
        EARTH: window.CONTROLS.earth,
        WIND: window.CONTROLS.wind,
      };
      this._registerControls();
    }
  }

  // ── HUD ────────────────────────────────────────────────────
  buildHUD() {
    const leftPanel = this.add.graphics().setDepth(48).setScrollFactor(0);
    drawPanelBox(leftPanel, 10, 10, 224, 114, {
      fill: 0x050a18, fillAlpha: 0.78, border: 0x15436e, borderAlpha: 0.85, radius: 8, lineWidth: 1.5
    });

    this.hudDist = this.add.text(20, 18, 'DIST: 0m', {
      fontSize: '14px', color: '#00ffcc', fontFamily: 'Courier New', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3
    }).setDepth(50).setScrollFactor(0);

    this.hudWave = this.add.text(20, 38, 'WAVE: 1', {
      fontSize: '13px', color: '#ff8822', fontFamily: 'Courier New', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3
    }).setDepth(50).setScrollFactor(0);

    this.hudElem = this.add.text(20, 58, 'ELEM: NONE', {
      fontSize: '12px', color: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3
    }).setDepth(50).setScrollFactor(0);

    this.hudHpTxt = this.add.text(20, 78, 'HP: ♥♥♥', {
      fontSize: '14px', color: '#ff4455', fontFamily: 'Courier New',
      stroke: '#000', strokeThickness: 3
    }).setDepth(50).setScrollFactor(0);

    this.hudBiome = this.add.text(20, 100, 'ZONE: NEON DUSK', {
      fontSize: '10px', color: '#77ddff', fontFamily: 'Courier New', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 2
    }).setDepth(50).setScrollFactor(0);

    const rightPanel = this.add.graphics().setDepth(48).setScrollFactor(0);
    drawPanelBox(rightPanel, W - 324, 10, 214, 58, {
      fill: 0x050a18, fillAlpha: 0.78, border: 0x15436e, borderAlpha: 0.85, radius: 8, lineWidth: 1.5
    });

    const bx = W - 314, by = 18;
    const aetherFrame = this.add.graphics().setDepth(49).setScrollFactor(0)
      .fillStyle(0x020610, 0.9).fillRoundedRect(bx, by, 194, 16, 4)
      .lineStyle(1, 0x1e5c8a, 1).strokeRoundedRect(bx, by, 194, 16, 4);

    this.hudAetherBar = this.add.graphics().setDepth(50).setScrollFactor(0);
    const aetherLbl = this.add.text(bx, by + 22, 'AETHER', {
      fontSize: '10px', color: '#00ccff', fontFamily: 'Courier New', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 2
    }).setDepth(50).setScrollFactor(0);

    this.hudSpell = this.add.text(bx + 194, by + 22, '', {
      fontSize: '10px', color: '#ffcc33', fontFamily: 'Courier New',
      stroke: '#000', strokeThickness: 2
    }).setOrigin(1, 0).setDepth(50).setScrollFactor(0);

    const audioMuted = !window.AUDIO_SETTINGS.musicEnabled && !window.AUDIO_SETTINGS.sfxEnabled;
    const muteBtn = createCyberButton(this, W - 80, 30, 40, 38, audioMuted ? '🔇' : '🔊', {
      fill: 0x0b162e, hoverFill: 0x152e5c, border: 0x336699,
      textColor: '#aaccff', fontSize: '16px', depth: 50, scrollFactor: 0,
      onClick: () => {
        const currentlyOn = window.AUDIO_SETTINGS.musicEnabled || window.AUDIO_SETTINGS.sfxEnabled;
        window.AUDIO_SETTINGS.musicEnabled = !currentlyOn;
        window.AUDIO_SETTINGS.sfxEnabled = !currentlyOn;
        saveAudioSettings();
        SoundEngine.syncVolumes();
        muteBtn.txt.setText(currentlyOn ? '🔇' : '🔊');
        if (!currentlyOn) SoundEngine.sfx('click');
      },
    });
    this.hudMuteBtn = muteBtn.txt;

    const pauseBtn = createCyberButton(this, W - 34, 30, 44, 38, '⏸', {
      fill: 0x0b162e, hoverFill: 0x152e5c, border: 0x336699,
      textColor: '#aaccff', fontSize: '17px', depth: 50, scrollFactor: 0,
      onClick: () => this.togglePause(),
    });
    this.hudPauseBtn = pauseBtn.txt;

    this.cameras.main.ignore([
      leftPanel, rightPanel,
      this.hudDist, this.hudWave, this.hudElem, this.hudHpTxt, this.hudBiome,
      aetherFrame, this.hudAetherBar, aetherLbl, this.hudSpell,
      ...muteBtn.objects, ...pauseBtn.objects,
    ]);
  }

  updateHUD() {
    const affinityKey = this.affinityKeyMap[this.affinity];
    const effectiveKeys = this.elemKeys.size > 0 ? this.elemKeys : new Set([affinityKey]);
    const elem = getElement(effectiveKeys);
    const col = {
      FIRE: '#ff6622', ICE: '#44ddff', EARTH: '#99dd33',
      WIND: '#88ffbb', VOLT: '#ffff33', CRYO: '#88eeff', NONE: '#aaaacc'
    };
    this.hudDist.setText('DIST: ' + Math.floor(this.distance) + 'm');
    this.hudWave.setText('WAVE: ' + this.wave);
    const elemLabel = this.elemKeys.size === 0 ? elem + ' (aff)' : elem;
    this.hudElem.setText('ELEM: ' + elemLabel).setColor(col[elem] || '#ffffff');
    const hearts = '♥'.repeat(this.hp) + '♡'.repeat(Math.max(0, this.maxHp - this.hp));
    this.hudHpTxt.setText('HP: ' + hearts);
    const curBiome = BIOMES[this.biomeIndex] || BIOMES[0];
    if (this.hudBiome) {
      this.hudBiome.setText('ZONE: ' + curBiome.name).setColor(curBiome.accent);
    }

    const bx = W - 312, by = 20;
    this.hudAetherBar.clear();
    const pct = Phaser.Math.Clamp(this.aether / AETHER_MAX, 0, 1);
    const barCol = pct > 0.5 ? 0x00ccff : pct > 0.25 ? 0xffcc00 : 0xff4400;
    if (pct > 0) {
      this.hudAetherBar.fillStyle(barCol, 0.92).fillRoundedRect(bx, by, Math.max(4, 190 * pct), 12, 3);
    }

    if (this.spellCooldown > 0) {
      this.hudSpell.setText('CD: ' + this.spellCooldown.toFixed(1) + 's').setColor('#ffaa33');
    } else if (this.aether < 30) {
      this.hudSpell.setText('LOW AETHER').setColor('#ff4444');
    } else {
      this.hudSpell.setText(window.CONTROLS.cast + '+ELEM').setColor('#77eeff');
    }
  }

  // ── Platform Generation ─────────────────────────────────────
  spawnNextPlatform() {
    if (this.platforms.getLength() >= MAX_TILES) return;

    const wave = this.wave;
    // Cap gaps so every gap is reliably clearable by standard jump at 1.35x fall gravity
    const gapMin = 44 + wave * 6;
    const gapMax = 96 + wave * 14;
    const gap = Phaser.Math.Between(gapMin, Math.min(gapMax, 200));

    const lenMin = Math.max(2, 5 - Math.floor(wave * 0.3));
    const lenMax = Math.max(lenMin + 1, 8 - Math.floor(wave * 0.2));
    const len = Phaser.Math.Between(lenMin, lenMax);

    const dyMax = Math.min(72 + wave * 8, 128);
    const dy = Phaser.Math.Between(-dyMax, dyMax);
    this.nextPlatY = Phaser.Math.Clamp(this.nextPlatY + dy, H * 0.35, GROUND_Y + 10);

    this.nextPlatX += gap;
    const startX = this.nextPlatX;

    for (let t = 0; t < len; t++) {
      const tile = this._createTile(startX + t * TILE_W, this.nextPlatY, t, len);
      if (len >= 3 && t === Math.floor(len / 2) && Math.random() < 0.45) {
        this._spawnPlatformProp(tile.worldX, tile.platTop);
      }
    }

    this.nextPlatX = startX + len * TILE_W;
  }

  updateTerrain() {
    const camRight = this.cameraX + W + 200;
    while (this.nextPlatX < camRight + 400) {
      this.spawnNextPlatform();
    }
    const camLeft = this.cameraX - 300;
    const toRemove = [];
    this.platforms.getChildren().forEach(t => {
      if (t.worldX < camLeft) toRemove.push(t);
    });
    toRemove.forEach(t => { this.platforms.remove(t, true, true); });

    const rmProps = [];
    this.props.getChildren().forEach(pr => {
      if (pr.worldX < camLeft) rmProps.push(pr);
    });
    rmProps.forEach(pr => { this.props.remove(pr, true, true); });
  }

  resolvePlatforms(dt) {
    const px = this.playerWorldX;
    const py = this.player.y;
    const pw = 28;
    const ph = this.useHdArt ? 76 : (this.useProcArt ? 50 : 54);
    const prevY = py - this.playerVY * dt;

    let landed = false;
    let landedTop = null;
    this.platforms.getChildren().forEach(tile => {
      if (this.dropThroughTimer > 0 && this.dropThroughY !== null && Math.abs(tile.platTop - this.dropThroughY) < 6) {
        return;
      }
      const tx = tile.worldX;
      const top = tile.platTop;
      if (Math.abs(px - tx) < pw + TILE_W * 0.5) {
        if (prevY + ph / 2 <= top + 6 && py + ph / 2 >= top) {
          if (this.playerVY >= 0) {
            this.player.y = top - ph / 2;
            this.playerVY = 0;
            landed = true;
            landedTop = top;
          }
        }
      }
    });
    this.onGround = landed;
    this.currentPlatTop = landedTop;
  }

  // ── Movement Helpers: Dust, Afterimages, Floating Callouts ──
  _spawnDust(worldX, y, count = 4, color = 0x88bbee) {
    const texKeys = this.useProcArt ? ['fx_dot', 'fx_sq'] : null;
    for (let i = 0; i < count; i++) {
      if (this.particles.getLength() >= 40) break;
      const vx = -30 - Math.random() * 90;
      const vy = -20 - Math.random() * 65;
      let p;
      if (texKeys) {
        p = this.add.image(worldX - this.cameraX, y, texKeys[i % 2])
          .setDepth(14).setTint(color).setScale(0.65 + Math.random() * 0.5).setAlpha(0.75);
      } else {
        p = this.add.graphics().setDepth(14);
        p.fillStyle(color, 0.75).fillCircle(0, 0, 3);
        p.x = worldX - this.cameraX;
        p.y = y;
      }
      p.worldX = worldX;
      p.vx = vx;
      p.vy = vy;
      p.lifeTimer = 0.28;
      p.maxLife = 0.28;
      this.particles.add(p);
      if (this.hudCam) this.hudCam.ignore(p);
    }
  }

  _spawnAfterimage(tint = 0x00e5ff) {
    if ((!this.useHdArt && !this.useProcArt) || this.afterimages.length === 0) return;
    const gh = this.afterimages[this._afterimageIdx];
    this._afterimageIdx = (this._afterimageIdx + 1) % this.afterimages.length;
    const frameName = this.player.frame ? this.player.frame.name : (this.useHdArt ? 1 : 4);
    gh.setTexture(this.useHdArt ? 'hd_player' : 'player_sheet', frameName);
    gh.worldX = this.playerWorldX;
    gh.x = this.player.x;
    gh.y = this.player.y;
    const base = this.useHdArt ? this.hdBaseScale : 1;
    gh.setScale(base * this.squashX, base * this.squashY);
    gh.setTint(tint);
    gh.setAlpha(0.55);
    gh.setVisible(true);
    gh.life = 0.20;
  }

  _spawnCallout(text, color = '#ffcc44') {
    const t = this.add.text(this.player.x + 24, this.player.y - 34, text, {
      fontSize: '12px', color, fontFamily: 'Courier New', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30);
    if (this.hudCam) this.hudCam.ignore(t);
    this.tweens.add({
      targets: t,
      y: t.y - 26,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  _triggerHitStop(sec) {
    this.hitStopTimer = Math.max(this.hitStopTimer, sec);
  }

  // ── Jump / Double Jump / Drop-Through / Dash ────────────────
  dropThroughPlatform() {
    if (!this.onGround) return;
    this.dropThroughY = this.currentPlatTop;
    this.dropThroughTimer = 0.20;
    this.onGround = false;
    this.playerVY = 120;
    this.coyoteTimer = 0;
    this._spawnDust(this.playerWorldX, this.player.y + 22, 3, 0x6699cc);
  }

  tryJump() {
    if (this.gameOver || this.paused) return;

    // Ground or Coyote jump
    if (this.onGround || this.coyoteTimer > 0) {
      this.playerVY = JUMP_VEL;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashX = 0.88;
      this.squashY = 1.14;
      this._spawnDust(this.playerWorldX, this.player.y + 22, 5, 0x99ccff);
      SoundEngine.sfx('jump');
      return true;
    }

    // Double jump in mid-air
    if (this.airJumpsLeft > 0) {
      this.airJumpsLeft--;
      this.playerVY = JUMP_VEL * 0.85;
      this.jumpBufferTimer = 0;
      this.squashX = 0.90;
      this.squashY = 1.12;
      this._spawnDust(this.playerWorldX, this.player.y + 22, 6, 0x00ffff);
      SoundEngine.sfx('jump');
      return true;
    }

    return false;
  }

  doDash() {
    if (this.gameOver || this.paused) return;
    if (this.dashCooldown > 0 || this.dashTimer > 0) return;
    if (!this.onGround && !this.airDashAvailable) return;
    // Cancel attack recovery (not early windup)
    if (this.actionLockTimer > 0) return;

    if (!this.onGround) this.airDashAvailable = false;
    this.dashTimer = 0.15;
    this.dashCooldown = 0.45;
    this.playerVY = 0;
    this.actionAnimTimer = 0.15;
    this.actionAnimName = 'dash';
    this.squashX = 1.18;
    this.squashY = 0.86;

    if (this.useHdArt) {
      this.squashX = 1.24;
      this.squashY = 0.80;
      if (this.anims.exists('hd_dash')) this.player.play('hd_dash', true);
    } else if (this.useProcArt) {
      if (this.anims.exists('player_dash')) this.player.play('player_dash', true);
      if (this.bladeGlow && this.anims.exists('blade_dash')) this.bladeGlow.play('blade_dash', true);
      if (this.playerBlade && this.anims.exists('blade_dash')) this.playerBlade.play('blade_dash', true);
    }

    this._spawnAfterimage(0x00e5ff);
    this._spawnDust(this.playerWorldX - 10, this.player.y + 18, 5, 0x00e5ff);
    SoundEngine.sfx('jump');
  }

  _playActionAnim(actionName, durationSec, lockSec = 0.05) {
    this.actionAnimName = actionName;
    this.actionAnimTimer = durationSec;
    this.actionLockTimer = lockSec;
    if (this.useHdArt) {
      const map = {
        slash: 'hd_slash',
        cast: 'hd_cast',
        kick1: 'hd_kick1',
        kick2: 'hd_kick2',
        kick3: 'hd_kick3',
        land: 'hd_land',
        hurt: 'hd_hurt',
      };
      const hdKey = map[actionName] || 'hd_run';
      if (this.anims.exists(hdKey)) {
        this.player.anims.timeScale = 1;
        this.player.play(hdKey, false);
      }
    } else if (this.useProcArt) {
      const bodyKey = 'player_' + actionName;
      const bladeKey = 'blade_' + actionName;
      if (this.anims.exists(bodyKey)) this.player.play(bodyKey, false);
      if (this.bladeGlow && this.anims.exists(bladeKey)) this.bladeGlow.play(bladeKey, false);
      if (this.playerBlade && this.anims.exists(bladeKey)) this.playerBlade.play(bladeKey, false);
    } else {
      this.player.setTexture('playerSlash');
    }
  }

  // ── Slash ───────────────────────────────────────────────────
  doSlash() {
    if (this.gameOver || this.slashTimer > 0) return;
    const _ak = this.affinityKeyMap[this.affinity];
    const _ek = this.elemKeys.size > 0 ? this.elemKeys : new Set([_ak]);
    const elem = getElement(_ek);
    const range = elem === 'NONE' ? 55 : 75;
    const dmg   = elem === 'NONE' ? 1 : 2;
    const col   = ELEM_COLORS[elem] || 0xffffff;

    this.slashGfx.clear();
    const sx = this.player.x + 18;
    const sy = this.player.y - 4;
    this.slashGfx.lineStyle(5, col, 1);
    this.slashGfx.beginPath();
    this.slashGfx.arc(sx, sy, range * 0.6, -0.8, 1.1, false);
    this.slashGfx.strokePath();
    this.slashGfx.lineStyle(2, 0xffffff, 0.75);
    this.slashGfx.beginPath();
    this.slashGfx.arc(sx, sy, range * 0.45, -0.8, 1.1, false);
    this.slashGfx.strokePath();

    this._playActionAnim('slash', 0.16, 0.05);
    this.slashTimer = 0.12;
    this.time.delayedCall(120, () => { if (this.slashGfx) this.slashGfx.clear(); });
    SoundEngine.sfx('hit');

    let hitAny = false;
    this.enemies.getChildren().forEach(en => {
      if (!en.active) return;
      const dx = en.worldX - this.playerWorldX;
      const dy = en.y - this.player.y;
      if (dx > -20 && dx < range + 16 && Math.abs(dy) < 52) {
        this.damageEnemy(en, dmg, col);
        this.aether = Math.min(AETHER_MAX, this.aether + 5);
        hitAny = true;
      }
    });
    if (hitAny) this._triggerHitStop(0.035);

    if (elem === 'WIND') {
      this.windLungeTimer = 0.12;
    }
  }

  // ── 3-Hit Consecutive Kick Combo ────────────────────────────
  doKick() {
    if (this.gameOver || this.kickTimer > 0) return;

    // Advance combo step if pressed within combo window
    const step = (this.kickComboWindow > 0) ? (this.kickComboStep % 3) + 1 : 1;
    this.kickComboStep = step;
    if (step > this.maxKickCombo) this.maxKickCombo = step;
    this.kickComboWindow = 0.70;

    this.slashGfx.clear();
    let hitAny = false;

    if (step === 1) {
      // ── MOVE 1: Snap Front Kick ──
      this.kickTimer = 0.16;
      this._playActionAnim('kick1', 0.17, 0.05);
      SoundEngine.sfx('kick');

      this.slashGfx.fillStyle(0xff8800, 0.55);
      this.slashGfx.fillCircle(this.player.x + 36, this.player.y + 8, 20);
      this.slashGfx.lineStyle(3, 0xffcc44, 1);
      this.slashGfx.strokeCircle(this.player.x + 36, this.player.y + 8, 20);

      this.enemies.getChildren().forEach(en => {
        if (!en.active) return;
        const dx = en.worldX - this.playerWorldX;
        const dy = en.y - this.player.y;
        if (dx > -20 && dx < 82 && Math.abs(dy) < 58) {
          en.knockback = 240;
          this.damageEnemy(en, 1, 0xff8800);
          hitAny = true;
        }
      });
      if (hitAny) this._triggerHitStop(0.035);

    } else if (step === 2) {
      // ── MOVE 2: Rising Spin Crescent Kick ──
      this.kickTimer = 0.20;
      this._playActionAnim('kick2', 0.22, 0.06);
      SoundEngine.sfx('kick');
      SoundEngine.sfx('jump');

      // Pop player upward in an anti-air / aerial juggle arc
      this.playerVY = this.onGround ? -260 : Math.min(this.playerVY, -290);
      this.onGround = false;
      this.squashX = 0.90;
      this.squashY = 1.14;
      this._spawnDust(this.playerWorldX, this.player.y + 20, 4, 0x66ffff);

      // Upward crescent sweep visual
      this.slashGfx.lineStyle(6, 0x44eeff, 0.95);
      this.slashGfx.beginPath();
      this.slashGfx.arc(this.player.x + 14, this.player.y - 4, 44, 0.7, -1.35, true);
      this.slashGfx.strokePath();
      this.slashGfx.lineStyle(2, 0xffffff, 0.9);
      this.slashGfx.beginPath();
      this.slashGfx.arc(this.player.x + 14, this.player.y - 4, 34, 0.7, -1.35, true);
      this.slashGfx.strokePath();

      this.enemies.getChildren().forEach(en => {
        if (!en.active) return;
        const dx = en.worldX - this.playerWorldX;
        const dy = en.y - this.player.y;
        if (dx > -24 && dx < 92 && Math.abs(dy) < 88) {
          en.knockback = 320;
          if (en.type !== 'golem') en.y -= 16; // juggle pop
          this.damageEnemy(en, 2, 0x44eeff);
          this.aether = Math.min(AETHER_MAX, this.aether + 4);
          hitAny = true;
        }
      });
      if (hitAny) this._triggerHitStop(0.05);
      this._spawnCallout('SPIN KICK!', '#66ffff');

    } else {
      // ── MOVE 3: Hurricane Flying Finisher ──
      this.kickTimer = 0.28;
      this.kickComboStep = 0;
      this.kickComboWindow = 0;
      this.kickLungeTimer = 0.14;
      this._playActionAnim('kick3', 0.24, 0.08);
      SoundEngine.sfx('kick');
      SoundEngine.sfx('explosion');

      this.squashX = 1.20;
      this.squashY = 0.85;
      this._spawnAfterimage(0xff6622);
      this._spawnDust(this.playerWorldX, this.player.y + 18, 6, 0xffaa22);

      // Double impact shockwave rings
      this.slashGfx.fillStyle(0xff4400, 0.45);
      this.slashGfx.fillCircle(this.player.x + 42, this.player.y + 2, 34);
      this.slashGfx.lineStyle(4, 0xffcc22, 1);
      this.slashGfx.strokeCircle(this.player.x + 42, this.player.y + 2, 34);
      this.slashGfx.lineStyle(2, 0xffffff, 0.9);
      this.slashGfx.strokeCircle(this.player.x + 42, this.player.y + 2, 22);

      this.enemies.getChildren().forEach(en => {
        if (!en.active) return;
        const dx = en.worldX - this.playerWorldX;
        const dy = en.y - this.player.y;
        if (dx > -24 && dx < 118 && Math.abs(dy) < 74) {
          en.knockback = 460;
          this.damageEnemy(en, 3, 0xffaa22);
          this.aether = Math.min(AETHER_MAX, this.aether + 8);
          hitAny = true;
        }
      });
      if (hitAny) {
        this._triggerHitStop(0.075);
        this.cameras.main.shake(110, 0.008);
      }
      this._spawnCallout('HURRICANE x3!!', '#ffaa22');
    }

    this.time.delayedCall(150, () => { if (this.slashGfx) this.slashGfx.clear(); });
  }

  // ── Spell Casting ────────────────────────────────────────────
  doCastSpell() {
    if (this.gameOver) return;
    if (this.spellCooldown > 0) return;
    if (this.aether < 30) { SoundEngine.sfx('hurt'); return; }

    const affinityKey2 = this.affinityKeyMap[this.affinity];
    const castKeys = this.elemKeys.size > 0 ? this.elemKeys : new Set([affinityKey2]);
    const elem = getElement(castKeys);
    if (elem === 'NONE') return;

    this.aether -= 35;
    this.spellCooldown = 3.0;
    this.spellImmunity = 0.8;
    if (this.spellsCastByType[elem] !== undefined) this.spellsCastByType[elem] += 1;
    this._pushRunEvent('spell', elem);
    this._playActionAnim('cast', 0.2, 0.06);
    SoundEngine.sfx('powerup');

    switch (elem) {
      case 'FIRE':  this.spellFire();  break;
      case 'ICE':   this.spellIce();   break;
      case 'EARTH': this.spellEarth(); break;
      case 'WIND':  this.spellWind();  break;
      case 'VOLT':  this.spellVolt();  break;
      case 'CRYO':  this.spellCryo();  break;
    }
  }

  spawnBullet(worldX, y, vx, vy, textureKey, tint, dmg, lifeMs, animKey = null) {
    if (this.bullets.getLength() >= MAX_BULLETS) {
      const oldest = this.bullets.getFirstAlive();
      if (oldest) { oldest.setActive(false).setVisible(false); this.bullets.remove(oldest); }
    }
    const b = this.add.sprite(worldX - this.cameraX, y, textureKey)
      .setDepth(15).setDisplaySize(32, 32);
    if (tint && tint !== 0xffffff) b.setTint(tint);
    if (animKey && this.anims.exists(animKey)) b.play(animKey);
    b.worldX = worldX;
    b.vx = vx; b.vy = vy; b.dmg = dmg;
    b.lifeTimer = lifeMs / 1000;
    this.bullets.add(b);
    if (this.hudCam) this.hudCam.ignore(b);
    return b;
  }

  spellFire() {
    const wx = this.playerWorldX;
    const wy = this.player.y;
    for (let i = -1; i <= 1; i++) {
      this.spawnBullet(
        wx + 44, wy + i * 22,
        this.playerVX + 500, i * 55,
        'fireball', 0xffffff, 2, 2200,
        this.useProcArt ? 'fireball_spin' : null
      );
    }
    this.screenFlash(0xff2200, 0.24);
  }

  spellIce() {
    this.iceDashing = true;
    this.iceDashTimer = 0.45;
    this.playerVX = PLAYER_SPEED * 3.5;
    this._spawnAfterimage(0x44ddff);
    this.screenFlash(0x44ddff, 0.22);
    const wx = this.playerWorldX;
    const wy = this.player.y;
    for (let i = 0; i < 5; i++) {
      this.spawnBullet(
        wx + 50 + i * 28, wy + (i % 2 === 0 ? -10 : 10),
        this.playerVX + 520, 0,
        'iceShrd', 0xffffff, 1, 1800
      );
    }
  }

  spellEarth() {
    const tx = this.playerWorldX;
    const ty = this.player.y + 70;
    const biomeId = (BIOMES[this.biomeIndex] || BIOMES[0]).id;
    const hdKey = 'hd_tile_' + biomeId;
    let tile;
    if (this.useHdArt && this.textures.exists(hdKey)) {
      tile = this.add.image(tx - this.cameraX, ty + 6, hdKey)
        .setDepth(5).setDisplaySize(TILE_W * 3, 48).setTint(0xcce688);
    } else {
      tile = this.add.image(tx - this.cameraX, ty, 'tile')
        .setDepth(5).setDisplaySize(TILE_W * 3, TILE_H).setTint(0x88aa22);
    }
    tile.platTop = ty - TILE_H / 2;
    tile.worldX  = tx;
    this.platforms.add(tile);
    if (this.hudCam) this.hudCam.ignore(tile);
    this.time.delayedCall(4000, () => {
      this.platforms.remove(tile, true, true);
    });
    this.screenFlash(0x88aa22, 0.24);
    this.cameras.main.shake(140, 0.008);
    SoundEngine.sfx('explosion');
    this.enemies.getChildren().forEach(en => {
      if (Math.abs(en.worldX - this.playerWorldX) < 180) this.damageEnemy(en, 3, 0x88aa22);
    });
  }

  spellWind() {
    const wx = this.playerWorldX;
    const wy = this.player.y;
    const offsets = [[-12, -60], [0, 0], [12, 60]];
    offsets.forEach(([ox, oy]) => {
      const b = this.spawnBullet(
        wx + 44 + ox, wy + oy,
        this.playerVX + 400, 0,
        'tornado', 0xffffff, 2, 3000,
        this.useProcArt ? 'tornado_spin' : null
      );
      if (b) b.piercing = true;
    });
    this.screenFlash(0xaaffaa, 0.18);
  }

  spellVolt() {
    const startWX = this.playerWorldX;
    const teleportDist = 280;
    const targetWX = startWX + teleportDist;

    // Leave afterimages across blink path and ensure safe landing height above nearby terrain
    this._spawnAfterimage(0xffff00);
    let safeY = this.player.y;
    this.platforms.getChildren().forEach(tile => {
      if (Math.abs(tile.worldX - targetWX) < TILE_W * 0.75) {
        if (safeY + 25 > tile.platTop) {
          safeY = Math.min(safeY, tile.platTop - 30);
        }
      }
    });

    this.playerWorldX = targetWX;
    this.player.y = safeY;
    this.playerVY = Math.min(this.playerVY, 0);
    this.cameraX += teleportDist;
    this.player.x = this.playerWorldX - this.cameraX;

    // Jagged 2-pass lightning line across blink
    const lx0 = startWX - this.cameraX;
    const lx1 = this.player.x;
    const ly = this.player.y;
    this.slashGfx.clear();
    this.slashGfx.lineStyle(5, 0xffff00, 0.9);
    this.slashGfx.beginPath();
    this.slashGfx.moveTo(lx0, ly);
    for (let s = 1; s <= 5; s++) {
      const u = s / 6;
      this.slashGfx.lineTo(lx0 + (lx1 - lx0) * u, ly + ((s % 2 === 0 ? -1 : 1) * 14));
    }
    this.slashGfx.lineTo(lx1, ly);
    this.slashGfx.strokePath();
    this.time.delayedCall(150, () => { if (this.slashGfx) this.slashGfx.clear(); });

    this.screenFlash(0xffff00, 0.35);
    SoundEngine.sfx('powerup');
    this.enemies.getChildren().forEach(en => this.damageEnemy(en, 3, 0xffff00));
  }

  spellCryo() {
    this.enemies.getChildren().forEach(en => {
      en.frozen = true;
      en.frozenTimer = 3.0;
      en.setTint(0x88eeff);
    });
    this.screenFlash(0x88eeff, 0.3);
    SoundEngine.sfx('powerup');
  }

  screenFlash(color, alpha) {
    const fl = this.add.graphics().setDepth(100).setScrollFactor(0);
    fl.fillStyle(color, alpha).fillRect(0, 0, W, H);
    if (this.hudCam) this.hudCam.ignore(fl);
    this.tweens.add({
      targets: fl, alpha: 0, duration: 300,
      onComplete: () => fl.destroy()
    });
  }

  // ── Enemy Spawning ───────────────────────────────────────────
  spawnEnemy(type) {
    if (this.enemies.getLength() >= MAX_ENEMIES) return;
    let spawnX = this.cameraX + W + Phaser.Math.Between(60, 180);

    let nearestTile = null;
    let minDist = Infinity;
    this.platforms.getChildren().forEach(tile => {
      const dist = Math.abs(tile.worldX - spawnX);
      if (dist < minDist) {
        minDist = dist;
        nearestTile = tile;
      }
    });

    let baseTop = GROUND_Y - 16;
    if (nearestTile) {
      spawnX = nearestTile.worldX;
      baseTop = nearestTile.platTop;
    }

    let tex, animKey = null, scaleX, scaleY, hp, speed, yPos;
    if (this.useHdArt && this.textures.exists('hd_' + type)) {
      switch (type) {
        case 'beetle':
          tex = 'hd_beetle'; scaleX = 0.85; scaleY = 0.85; hp = 2; speed = 80; yPos = baseTop - 20;
          break;
        case 'wasp':
          tex = 'hd_wasp'; scaleX = 0.85; scaleY = 0.85; hp = 2; speed = 100; yPos = baseTop - 84 - Phaser.Math.Between(0, 75);
          break;
        case 'wizard':
          tex = 'hd_wizard'; scaleX = 0.90; scaleY = 0.90; hp = 3; speed = 60; yPos = baseTop - 27;
          break;
        case 'golem':
          tex = 'hd_golem'; scaleX = 0.95; scaleY = 0.95; hp = 8; speed = 40; yPos = baseTop - 60;
          break;
        default:
          tex = 'hd_beetle'; scaleX = 0.85; scaleY = 0.85; hp = 2; speed = 80; yPos = baseTop - 20;
      }
    } else if (this.useProcArt) {
      switch (type) {
        case 'beetle':
          tex = 'beetle_sheet'; animKey = 'beetle_scuttle';
          scaleX = 1.0; scaleY = 1.0; hp = 2; speed = 80; yPos = baseTop - 16;
          break;
        case 'wasp':
          tex = 'wasp_sheet'; animKey = 'wasp_hover';
          scaleX = 1.0; scaleY = 1.0; hp = 2; speed = 100; yPos = baseTop - 84 - Phaser.Math.Between(0, 80);
          break;
        case 'wizard':
          tex = 'wizard_sheet'; animKey = 'wizard_float';
          scaleX = 1.0; scaleY = 1.0; hp = 3; speed = 60; yPos = baseTop - 20;
          break;
        case 'golem':
          tex = 'golem_sheet'; animKey = 'golem_walk';
          scaleX = 1.0; scaleY = 1.0; hp = 8; speed = 40; yPos = baseTop - 52;
          break;
        default:
          tex = 'beetle_sheet'; animKey = 'beetle_scuttle';
          scaleX = 1.0; scaleY = 1.0; hp = 2; speed = 80; yPos = baseTop - 16;
      }
    } else {
      switch (type) {
        case 'beetle': tex = 'beetle'; scaleX = 0.55; scaleY = 0.55; hp = 2; speed = 80;  yPos = baseTop - 2; break;
        case 'wasp':   tex = 'wasp';   scaleX = 0.55; scaleY = 0.55; hp = 2; speed = 100; yPos = baseTop - 84 - Phaser.Math.Between(0, 80); break;
        case 'wizard': tex = 'wizard'; scaleX = 0.5;  scaleY = 0.5;  hp = 3; speed = 60;  yPos = baseTop - 32; break;
        case 'golem':  tex = 'golem';  scaleX = 0.55; scaleY = 0.55; hp = 8; speed = 40;  yPos = baseTop - 54; break;
        default:       tex = 'beetle'; scaleX = 0.5;  scaleY = 0.5;  hp = 2; speed = 80;  yPos = baseTop - 2;
      }
    }

    const en = this.add.sprite(spawnX - this.cameraX, yPos, tex)
      .setDepth(8).setScale(scaleX, scaleY);
    if (animKey && this.anims.exists(animKey)) en.play(animKey);
    en.baseScaleX = scaleX;
    en.baseScaleY = scaleY;
    en.hp       = hp;
    en.maxHp    = hp;
    en.displayHp = hp;
    en.wasHit   = false;
    en.speed    = speed;
    en.type     = type;
    en.knockback = 0;
    en.frozen   = false;
    en.frozenTimer = 0;
    en.shootTimer  = (type === 'wizard') ? Phaser.Math.Between(1, 3) : 999;
    en.worldX   = spawnX;
    en.active   = true;
    this.enemies.add(en);
    if (this.hudCam) this.hudCam.ignore(en);
  }

  // ── Damage Enemy ────────────────────────────────────────────
  damageEnemy(en, dmg, col) {
    if (!en || !en.active) return;
    en.hp = Math.max(0, en.hp - dmg);
    en.wasHit = true;
    en.setTint(col || 0xffffff);
    this.time.delayedCall(150, () => { if (en.active) en.clearTint(); });
    SoundEngine.sfx('hit');

    if (en.hp <= 0) {
      if (this.killsByType[en.type] !== undefined) this.killsByType[en.type] += 1;
      this._pushRunEvent('kill', en.type);
      this.aether = Math.min(AETHER_MAX, this.aether + 8);
      this.spawnDeathParticles(en.worldX, en.y, col || 0xff6600);
      SoundEngine.sfx('explosion');
      en.active = false;
      en.setVisible(false);
      this.enemies.remove(en, true, true);
    }
  }

  // ── Death Particles ──────────────────────────────────────────
  spawnDeathParticles(worldX, y, col) {
    const texKeys = this.useProcArt ? ['fx_dot', 'fx_shard', 'fx_sq'] : null;
    for (let i = 0; i < 8; i++) {
      if (this.particles.getLength() >= 40) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 130;
      let p;
      if (texKeys) {
        p = this.add.image(worldX - this.cameraX, y, texKeys[i % texKeys.length])
          .setDepth(20)
          .setTint(col)
          .setScale(0.8 + Math.random() * 0.7);
      } else {
        p = this.add.graphics().setDepth(20);
        p.fillStyle(col, 1);
        p.fillCircle(0, 0, 4 + Math.random() * 4);
        p.x = worldX - this.cameraX;
        p.y = y;
      }
      p.worldX = worldX;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 40;
      p.lifeTimer = 0.55;
      p.maxLife = 0.55;
      this.particles.add(p);
      if (this.hudCam) this.hudCam.ignore(p);
    }
  }

  // ── Enemy Projectile ────────────────────────────────────────
  enemyShoot(en) {
    if (this.bullets.getLength() >= MAX_BULLETS) return;
    const dx = this.playerWorldX - en.worldX;
    const spd = 200;
    const useBolt = this.useProcArt && this.textures.exists('enemyBolt');
    const b = this.add.sprite(en.x, en.y - 10, useBolt ? 'enemyBolt' : 'fireball')
      .setDepth(14).setDisplaySize(22, 22);
    if (useBolt && this.anims.exists('enemy_bolt_spin')) b.play('enemy_bolt_spin');
    else b.setTint(0x4444ff);
    b.worldX = en.worldX;
    b.vx = (dx > 0 ? 1 : -1) * spd;
    b.vy = 0;
    b.dmg = 1;
    b.lifeTimer = 3.0;
    b.enemyBullet = true;
    this.bullets.add(b);
    if (this.hudCam) this.hudCam.ignore(b);
  }

  _pushRunEvent(e, d) {
    if (!this.runEvents || this.runEvents.length >= 256) return;
    this.runEvents.push({ t: Math.round(this.runElapsedMs || 0), e, d });
  }

  _buildStatsPayload() {
    const distM = Math.floor(this.distance);
    return {
      affinity: this.affinity,
      distance_m: distM,
      wave: this.wave,
      rank: getRankForDistance(distM),
      duration_ms: Math.max(0, Math.round(this.runElapsedMs || 0)),
      biome_reached: this.maxBiomeReached,
      kills_by_type: { ...this.killsByType },
      spells_cast_by_type: { ...this.spellsCastByType },
      max_kick_combo: this.maxKickCombo,
      damage_taken: this.damageTaken,
    };
  }

  // ── Damage Player ────────────────────────────────────────────
  damagePlayer(dmg, cause = 'unknown') {
    if (this.hurtTimer > 0) return;
    if (this.spellImmunity > 0) return;
    if (this.iceDashing) return;
    this.hp -= dmg;
    this.damageTaken += dmg;
    this.lastDamageCause = cause;
    this._pushRunEvent('hurt', cause);
    this.hurtTimer = 1.2;
    this._playActionAnim('hurt', 0.22, 0.05);
    this.aether = Math.max(0, this.aether - 10);
    SoundEngine.sfx('hurt');
    this.cameras.main.shake(200, 0.012);
    this.screenFlash(0xff0000, 0.25);
    if (this.hp <= 0) this.triggerGameOver();
  }

  _emitExitRunIfNeeded(cause = 'player_exit') {
    if (this._runEndedEmitted || this.gameOver) return;
    if (this.runElapsedMs < 1000 && Math.floor(this.distance) < 5) return;
    this._runEndedEmitted = true;
    this._pushRunEvent('exit', Math.floor(this.distance));
    const base = this._buildStatsPayload();
    const event_log_hash = hashEventLogSync([...this.runEvents]);
    emitGameEvent({
      type: 'run_ended',
      payload: { ...base, death_cause: cause, event_log_hash },
    });
  }

  // ── Game Over ────────────────────────────────────────────────
  triggerGameOver() {
    if (this.gameOver) return;
    this.gameOver = true;
    SoundEngine.sfx('lose');
    SoundEngine.stopMusic();
    if (window.Limaze) {
      Limaze.postScore(Math.floor(this.distance));
    }
    if (!this._runEndedEmitted) {
      this._runEndedEmitted = true;
      this._pushRunEvent('end', Math.floor(this.distance));
      const base = this._buildStatsPayload();
      const cause = this.lastDamageCause || 'unknown';
      const event_log_hash = hashEventLogSync([...this.runEvents]);
      emitGameEvent({
        type: 'run_ended',
        payload: { ...base, death_cause: cause, event_log_hash },
      });
    }
    this.time.delayedCall(800, () => {
      this.scene.start('GameOver', {
        score: Math.floor(this.distance),
        wave: this.wave,
        affinity: this.affinity,
      });
    });
  }

  // ── Main Update ──────────────────────────────────────────────
  update(time, delta) {
    if (this.gameOver || this.paused) return;
    const dt = Math.min(delta / 1000, 1 / 30);
    this.runElapsedMs += dt * 1000;
    if (this.runElapsedMs - this._lastStatsEmitMs >= 500) {
      this._lastStatsEmitMs = this.runElapsedMs;
      emitGameEvent({ type: 'run_stats', payload: this._buildStatsPayload() });
    }

    // Hit-stop freezes world motion briefly while still allowing buffered inputs
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    // ── Timers ──
    if (this.slashTimer > 0)       this.slashTimer       -= dt;
    if (this.kickTimer  > 0)       this.kickTimer        -= dt;
    if (this.spellCooldown > 0)    this.spellCooldown    -= dt;
    if (this.hurtTimer > 0)        this.hurtTimer        -= dt;
    if (this.spellImmunity > 0)    this.spellImmunity    -= dt;
    if (this.coyoteTimer > 0)      this.coyoteTimer      -= dt;
    if (this.jumpBufferTimer > 0)  this.jumpBufferTimer  -= dt;
    if (this.dashCooldown > 0)     this.dashCooldown     -= dt;
    if (this.dropThroughTimer > 0) this.dropThroughTimer -= dt;
    if (this.actionLockTimer > 0)  this.actionLockTimer  -= dt;
    if (this.windLungeTimer > 0)   this.windLungeTimer   -= dt;
    if (this.kickLungeTimer > 0)   this.kickLungeTimer   -= dt;
    if (this.kickComboWindow > 0) {
      this.kickComboWindow -= dt;
      if (this.kickComboWindow <= 0) this.kickComboStep = 0;
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.afterimageSpawnT -= dt;
      if (this.afterimageSpawnT <= 0) {
        this.afterimageSpawnT = 0.04;
        this._spawnAfterimage(0x00e5ff);
      }
      if (this.dashTimer <= 0) {
        this.dashTimer = 0;
      }
    }

    if (this.iceDashTimer > 0) {
      this.iceDashTimer -= dt;
      this.afterimageSpawnT -= dt;
      if (this.afterimageSpawnT <= 0) {
        this.afterimageSpawnT = 0.055;
        this._spawnAfterimage(0x44ddff);
      }
      if (this.iceDashTimer <= 0) {
        this.iceDashing = false;
        this.playerVX = PLAYER_SPEED;
      }
    }

    if (this.kickLungeTimer > 0) {
      this.afterimageSpawnT -= dt;
      if (this.afterimageSpawnT <= 0) {
        this.afterimageSpawnT = 0.04;
        this._spawnAfterimage(0xff8822);
      }
    }

    this.waveTimer += dt;
    const distForWave = Math.floor(this.distance / 600);
    this.wave = Math.max(1, distForWave + 1);

    this.aether = Math.min(AETHER_MAX, this.aether + dt * 4);

    // ── Player Physics (asymmetric gravity + dash + lunges) ──
    const baseSpeed = PLAYER_SPEED * (1 + (this.wave - 1) * 0.08);
    if (this.iceDashing) {
      this.playerVX = PLAYER_SPEED * 3.5;
    } else if (this.dashTimer > 0) {
      this.playerVX = baseSpeed * 2.45;
      this.playerVY = 0;
    } else if (this.kickLungeTimer > 0) {
      this.playerVX = baseSpeed * 2.05;
    } else if (this.windLungeTimer > 0) {
      this.playerVX = baseSpeed * (1 + 0.55 * (this.windLungeTimer / 0.12));
    } else {
      this.playerVX = baseSpeed;
    }

    if (this.dashTimer <= 0) {
      if (!this.onGround) {
        const grav = this.playerVY > 0 ? GRAVITY * 1.35 : GRAVITY;
        this.playerVY = Math.min(900, this.playerVY + grav * dt);
      } else {
        this.playerVY = Math.max(0, this.playerVY);
      }
    }

    const wasOnGround = this.onGround;
    this.playerWorldX += this.playerVX * dt;
    this.player.y += this.playerVY * dt;

    this.onGround = false;
    this.resolvePlatforms(dt);

    if (this.onGround) {
      this.coyoteTimer = 0.10;
      this.airJumpsLeft = 1;
      this.airDashAvailable = true;

      if (!wasOnGround) {
        // Landing squash + dust
        this.squashX = 1.16;
        this.squashY = 0.84;
        this._spawnDust(this.playerWorldX, this.player.y + 22, 5, 0x77aadd);
        if (this.actionAnimTimer <= 0 && this.useProcArt && this.anims.exists('player_land')) {
          this._playActionAnim('land', 0.09, 0);
        }
      }

      // Execute buffered jump on touchdown
      if (this.jumpBufferTimer > 0) {
        this.tryJump();
      }
    }

    // Spring squash & stretch smoothly back to 1.0
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 16);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 16);

    // Fall-death
    if (this.player.y > H + 80) {
      this.damagePlayer(1, 'fall');
      if (!this.gameOver) {
        let nearestTile = null;
        let minDist = Infinity;
        const targetX = this.cameraX + W * 0.3;
        this.platforms.getChildren().forEach(tile => {
          const dist = Math.abs(tile.worldX - targetX);
          if (dist < minDist) {
            minDist = dist;
            nearestTile = tile;
          }
        });
        if (nearestTile) {
          this.playerWorldX = nearestTile.worldX;
          this.player.y = nearestTile.platTop - (this.useHdArt ? 38 : 50);
        } else {
          this.player.y = GROUND_Y - 64;
        }
        this.playerVY = 0;
        this.airJumpsLeft = 1;
        this.airDashAvailable = true;
      }
    }

    const targetCamX = this.playerWorldX - W * 0.28;
    this.cameraX += (targetCamX - this.cameraX) * 0.15;
    this.scrollX = this.cameraX;

    this.player.x = this.playerWorldX - this.cameraX;
    if (this.useHdArt) {
      const isRunning = this.onGround && this.actionAnimTimer <= 0 && this.dashTimer <= 0 && !this.iceDashing;
      const strideWave = Math.sin(time * 0.022);
      const strideY = isRunning ? (1 + strideWave * 0.035) : 1;
      const strideX = isRunning ? (1 - strideWave * 0.025) : 1;
      this.player.setScale(this.hdBaseScale * this.squashX * strideX, this.hdBaseScale * this.squashY * strideY);
    } else if (this.useProcArt) {
      this.player.setScale(this.squashX, this.squashY);
      if (this.bladeGlow) {
        this.bladeGlow.x = this.player.x;
        this.bladeGlow.y = this.player.y;
        this.bladeGlow.setScale(this.squashX * 1.08, this.squashY * 1.08);
      }
      if (this.playerBlade) {
        this.playerBlade.x = this.player.x;
        this.playerBlade.y = this.player.y;
        this.playerBlade.setScale(this.squashX, this.squashY);
      }
    }

    if (this.useHdBg) {
      this.bgSky.tilePositionX = this.cameraX * 0.28;
      if (this.bgFog) this.bgFog.tilePositionX = this.cameraX * 0.85;
      if (this.bgSkyNext && this.bgSkyNext.visible) {
        this.bgSkyNext.tilePositionX = this.bgSky.tilePositionX;
      }
      if (this.bgFogNext && this.bgFogNext.visible) {
        this.bgFogNext.tilePositionX = this.cameraX * 0.85;
      }
    } else {
      this.bgSky.tilePositionX  = this.cameraX * 0.08;
      if (this.bgMtn)  this.bgMtn.tilePositionX  = this.cameraX * 0.32;
      if (this.bgRuin) this.bgRuin.tilePositionX = this.cameraX * 0.72;
      if (this.bgFog)  this.bgFog.tilePositionX  = this.cameraX * 0.85;
      if (this.bgSkyNext.visible) {
        this.bgSkyNext.tilePositionX  = this.bgSky.tilePositionX;
        if (this.bgMtnNext && this.bgMtn)   this.bgMtnNext.tilePositionX  = this.bgMtn.tilePositionX;
        if (this.bgRuinNext && this.bgRuin) this.bgRuinNext.tilePositionX = this.bgRuin.tilePositionX;
        if (this.bgFogNext) this.bgFogNext.tilePositionX = this.cameraX * 0.85;
      }
    }

    this.platforms.getChildren().forEach(tile => {
      tile.x = tile.worldX - this.cameraX;
    });
    this.props.getChildren().forEach(pr => {
      pr.x = pr.worldX - this.cameraX;
    });

    // Ambient biome weather particles & speedlines
    const curBiome = BIOMES[this.biomeIndex] || BIOMES[0];
    this.weatherParticles.forEach(wp => {
      const m = wp.speedMul;
      if (curBiome.weatherType === 'rain') {
        wp.x -= (140 + this.playerVX * 0.25) * m * dt;
        wp.y += 380 * m * dt;
        wp.setRotation(-0.35);
      } else if (curBiome.weatherType === 'snow') {
        wp.x -= (55 + this.playerVX * 0.15) * m * dt;
        wp.y += 70 * m * dt;
        wp.setRotation(0);
      } else if (curBiome.weatherType === 'embers') {
        wp.x -= (45 + this.playerVX * 0.18) * m * dt;
        wp.y -= 95 * m * dt;
        wp.setRotation(0);
      } else {
        wp.x -= (260 + this.playerVX * 0.4) * m * dt;
        wp.y += Math.sin(time * 0.005 + wp.x * 0.02) * 35 * dt;
        wp.setRotation(0);
      }
      if (wp.x < -12) wp.x = W + 12;
      if (wp.y > H + 12) wp.y = -12;
      if (wp.y < -12) wp.y = H + 12;
    });

    this.speedGfx.clear();
    if (this.playerVX > PLAYER_SPEED * 1.25) {
      const intensity = Phaser.Math.Clamp((this.playerVX / PLAYER_SPEED - 1.25) * 0.6, 0.08, 0.35);
      this.speedGfx.lineStyle(1.5, curBiome.accentHex, intensity);
      for (let i = 0; i < 6; i++) {
        const sy = ((i * 73 + Math.floor(time * 0.3)) % (H - 40)) + 20;
        const sx = W - ((Math.floor(time * 1.4) + i * 160) % (W + 140));
        this.speedGfx.beginPath();
        this.speedGfx.moveTo(sx, sy);
        this.speedGfx.lineTo(sx + 65, sy);
        this.speedGfx.strokePath();
      }
    }

    this.distance += (this.playerVX * dt) / 12;
    if (window.Limaze && Math.floor(this.distance) % 50 === 0 && Math.floor(this.distance) > 0) {
      Limaze.postScore(Math.floor(this.distance));
    }

    // Switch biome/terrain every 350m as game progresses
    const targetBiome = Math.floor(this.distance / 350) % BIOMES.length;
    if (targetBiome !== this.biomeIndex) {
      this._switchBiome(targetBiome);
    }

    this.updateTerrain();

    const affinityKey = this.affinityKeyMap[this.affinity];
    const effectiveKeys = this.elemKeys.size > 0 ? this.elemKeys : new Set([affinityKey]);
    const elem = getElement(effectiveKeys);
    const col  = ELEM_COLORS[elem] || 0xffffff;

    // ── Player & Blade Sprite Animation ──
    if (this.actionAnimTimer > 0) {
      this.actionAnimTimer -= dt;
    } else if (this.useHdArt) {
      let hdKey = 'hd_run';
      if (this.dashTimer > 0 || this.iceDashing) {
        hdKey = 'hd_dash';
      } else if (!this.onGround) {
        hdKey = this.playerVY < 0 ? 'hd_jump_rise' : 'hd_jump_fall';
      }
      this.player.anims.timeScale = hdKey === 'hd_run' ? Phaser.Math.Clamp(this.playerVX / PLAYER_SPEED, 0.9, 1.5) : 1;
      if (this.player.anims.currentAnim?.key !== hdKey && this.anims.exists(hdKey)) {
        this.player.play(hdKey, true);
      }
    } else if (this.useProcArt) {
      let targetState = 'run';
      if (this.dashTimer > 0 || this.iceDashing) {
        targetState = 'dash';
      } else if (!this.onGround) {
        targetState = this.playerVY < 0 ? 'jump_rise' : 'jump_fall';
      }
      const pKey = 'player_' + targetState;
      const bKey = 'blade_' + targetState;
      if (this.player.anims.currentAnim?.key !== pKey) {
        this.player.play(pKey, true);
        if (this.bladeGlow) this.bladeGlow.play(bKey, true);
        if (this.playerBlade) this.playerBlade.play(bKey, true);
      }
    } else {
      if (this.player.texture.key === 'playerSlash') {
        this.player.setTexture(this.onGround ? 'playerRun' : 'playerJump');
      }
      if (!this.onGround) {
        if (this.player.texture.key !== 'playerJump') this.player.setTexture('playerJump');
      } else {
        const runFrame = (Math.floor(time / 180) % 2 === 0) ? 'playerRun' : 'playerIdle';
        if (this.player.texture.key !== runFrame) this.player.setTexture(runFrame);
      }
    }

    if (this.elemGlow) {
      this.elemGlow.x = this.player.x;
      this.elemGlow.y = this.player.y + 4;
      this.elemGlow.setTint(col);
      this.elemGlow.setAlpha(0.38 + Math.sin(time * 0.008) * 0.08);
      this.elemGlow.setScale(1.15 + Math.sin(time * 0.01) * 0.08);
    }

    if (this.useHdArt || (this.useProcArt && this.playerBlade)) {
      if (this.playerBlade) this.playerBlade.setTint(col);
      if (this.bladeGlow) {
        this.bladeGlow.setTint(col);
        this.bladeGlow.setAlpha(0.65 + Math.sin(time * 0.01) * 0.14);
      }
      if (this.hurtTimer > 0 && Math.sin(time * 0.025) > 0) {
        this.player.setTint(0xff4444);
      } else {
        this.player.clearTint();
      }
    } else {
      if (this.hurtTimer > 0 && Math.sin(time * 0.025) > 0) {
        this.player.setTint(0xff4444);
      } else {
        this.player.setTint(col);
      }
    }
    this.player.setFlipX(false);

    // ── Update Afterimages ──
    for (let i = 0; i < this.afterimages.length; i++) {
      const gh = this.afterimages[i];
      if (!gh.visible) continue;
      gh.life -= dt;
      if (gh.life <= 0) {
        gh.setVisible(false);
      } else {
        gh.x = gh.worldX - this.cameraX;
        gh.setAlpha((gh.life / 0.20) * 0.5);
      }
    }

    // ── Enemy spawning ──
    this.enemySpawnTimer -= dt;
    if (this.enemySpawnTimer <= 0) {
      const spawnRate = Math.max(1.0, 3.5 - this.wave * 0.3);
      this.enemySpawnTimer = spawnRate + Math.random() * spawnRate * 0.5;

      const roll = Math.random();
      if (this.wave === 1) {
        this.spawnEnemy(roll < 0.6 ? 'beetle' : 'wasp');
      } else if (this.wave === 2) {
        if (roll < 0.35) this.spawnEnemy('beetle');
        else if (roll < 0.65) this.spawnEnemy('wasp');
        else if (roll < 0.9) this.spawnEnemy('wizard');
        else this.spawnEnemy('golem');
      } else {
        if (roll < 0.25) this.spawnEnemy('beetle');
        else if (roll < 0.5) this.spawnEnemy('wasp');
        else if (roll < 0.75) this.spawnEnemy('wizard');
        else this.spawnEnemy('golem');
      }
    }

    // ── Update enemies ──
    const toKillEn = [];
    this.enemies.getChildren().forEach(en => {
      if (!en.active) { toKillEn.push(en); return; }

      if (en.frozen) {
        en.frozenTimer -= dt;
        if (en.frozenTimer <= 0) { en.frozen = false; en.clearTint(); }
      }

      const frozen = en.frozen;
      const enSpd  = frozen ? en.speed * 0.15 : en.speed;

      if (en.knockback > 0) {
        en.worldX += en.knockback * dt;
        en.knockback = Math.max(0, en.knockback - 600 * dt);
      } else if (!frozen) {
        const dx = this.playerWorldX - en.worldX;
        if (en.type === 'wasp') {
          const targetY = this.player.y;
          const dy = targetY - en.y;
          en.y += Math.sign(dy) * enSpd * 0.5 * dt;
          en.worldX -= enSpd * dt * 0.3;
        } else if (en.type === 'wizard') {
          if (dx < 250) en.worldX -= enSpd * dt;
          else if (dx > 350) en.worldX -= enSpd * 0.3 * dt;
        } else {
          en.worldX -= enSpd * 0.6 * dt;
        }
      }

      if (en.type === 'wizard' && !frozen) {
        en.shootTimer -= dt;
        if (en.shootTimer <= 0) {
          en.shootTimer = 2.5 + Math.random() * 2;
          this.enemyShoot(en);
        }
      }

      en.x = en.worldX - this.cameraX;
      if (this.useHdArt && en.baseScaleX && !frozen) {
        const pulse = Math.sin(time * 0.008 + en.worldX * 0.05);
        if (en.type === 'wasp' || en.type === 'wizard') {
          en.y += pulse * 14 * dt;
          en.setScale(en.baseScaleX, en.baseScaleY * (1 + pulse * 0.03));
        } else {
          en.setScale(en.baseScaleX * (1 + pulse * 0.025), en.baseScaleY * (1 - pulse * 0.025));
        }
      }
      if (en.x < -150) toKillEn.push(en);

      if (this.hurtTimer <= 0 && this.spellImmunity <= 0 && !this.iceDashing && this.dashTimer <= 0) {
        if (Math.abs(en.x - this.player.x) < 32 && Math.abs(en.y - this.player.y) < 38) {
          this.damagePlayer(1, 'enemy:' + (en.type || 'unknown'));
        }
      }
    });
    toKillEn.forEach(en => this.enemies.remove(en, true, true));

    // ── Update bullets (world-space) ──
    const toKillB = [];
    this.bullets.getChildren().forEach(b => {
      b.lifeTimer -= dt;
      if (b.lifeTimer <= 0) { toKillB.push(b); return; }

      b.worldX += b.vx * dt;
      b.y += b.vy * dt;
      b.x = b.worldX - this.cameraX;

      if (b.enemyBullet) {
        if (Math.abs(b.worldX - this.playerWorldX) < 24 && Math.abs(b.y - this.player.y) < 34) {
          this.damagePlayer(1, 'projectile');
          toKillB.push(b);
        }
      } else {
        this.enemies.getChildren().forEach(en => {
          if (!en.active) return;
          const hitW = en.type === 'golem' ? 52 : 36;
          const hitH = en.type === 'golem' ? 52 : 36;
          if (Math.abs(b.worldX - en.worldX) < hitW && Math.abs(b.y - en.y) < hitH) {
            this.damageEnemy(en, b.dmg, 0xffffff);
            if (!b.piercing) toKillB.push(b);
          }
        });
      }

      if (b.x < -80 || b.x > W + 80 || b.y < -80 || b.y > H + 80) toKillB.push(b);
    });
    const uniqueKillB = [...new Set(toKillB)];
    uniqueKillB.forEach(b => this.bullets.remove(b, true, true));

    // ── Update particles (world-space) ──
    const toKillP = [];
    this.particles.getChildren().forEach(p => {
      p.lifeTimer -= dt;
      if (p.lifeTimer <= 0) { toKillP.push(p); return; }
      p.vy += 240 * dt;
      if (p.worldX !== undefined) {
        p.worldX += p.vx * dt;
        p.x = p.worldX - this.cameraX;
      } else {
        p.x = (p.x || 0) + p.vx * dt;
      }
      p.y = (p.y || 0) + p.vy * dt;
      if (p.maxLife) {
        const a = Math.max(0, p.lifeTimer / p.maxLife);
        p.setAlpha(a);
      }
    });
    toKillP.forEach(p => this.particles.remove(p, true, true));

    this._renderEnemyHpBars(dt);

    this.updateHUD();
    if (this.debugOverlay) this.debugOverlay.update();
  }

  _renderEnemyHpBars(dt) {
    if (!this.enemyHpGfx) return;
    this.enemyHpGfx.clear();

    this.enemies.getChildren().forEach(en => {
      if (!en.active || !en.wasHit || en.hp <= 0 || en.maxHp <= 0) return;

      en.displayHp = Math.max(en.hp, (en.displayHp ?? en.hp) - Math.max(en.maxHp * 1.8, 2.5) * dt);

      const isGolem = en.type === 'golem';
      const barW = isGolem ? 68 : 34;
      const barH = isGolem ? 7 : 5;
      const yOff = this.useHdArt
        ? (isGolem ? -68 : en.type === 'wizard' ? -35 : en.type === 'wasp' ? -30 : -28)
        : (isGolem ? -68 : en.type === 'wizard' ? -30 : -24);

      const bx = Math.round(en.x - barW / 2);
      const by = Math.round(en.y + yOff);

      const pct = Phaser.Math.Clamp(en.hp / en.maxHp, 0, 1);
      const drainPct = Phaser.Math.Clamp(en.displayHp / en.maxHp, 0, 1);
      const fillCol = pct > 0.5 ? 0x33ff77 : pct > 0.25 ? 0xffcc22 : 0xff3344;

      // Dark backing
      this.enemyHpGfx.fillStyle(0x050811, 0.9);
      this.enemyHpGfx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

      // White delayed-damage drain
      if (drainPct > pct) {
        this.enemyHpGfx.fillStyle(0xffffff, 0.85);
        this.enemyHpGfx.fillRect(bx, by, Math.max(1, Math.round(barW * drainPct)), barH);
      }

      // Current health fill
      this.enemyHpGfx.fillStyle(fillCol, 1);
      this.enemyHpGfx.fillRect(bx, by, Math.max(1, Math.round(barW * pct)), barH);

      // Crisp 1px border
      this.enemyHpGfx.lineStyle(1, 0x000000, 0.95);
      this.enemyHpGfx.strokeRect(bx - 1, by - 1, barW + 2, barH + 2);
    });
  }
}
