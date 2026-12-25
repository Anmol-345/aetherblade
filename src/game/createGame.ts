'use client';

export interface MountedGameHandle {
  setActive: (active: boolean) => void;
  destroy: () => void;
}

export async function mountAetherBladeGame(container: HTMLElement): Promise<MountedGameHandle> {
  const PhaserModule = await import('phaser');
  const Phaser = (PhaserModule.default ?? PhaserModule) as typeof import('phaser');
  (window as unknown as { Phaser: typeof Phaser }).Phaser = Phaser;

  const [
    { W, H, initControls },
    { SoundEngine, initAudioSettings },
    { BootScene },
    { AffinityPickScene },
    { MenuScene },
    { GameScene },
    { SettingsScene },
    { GameOverScene },
  ] = await Promise.all([
    import('./config.js'),
    import('./audio/SoundEngine.js'),
    import('./scenes/BootScene.js'),
    import('./scenes/AffinityPickScene.js'),
    import('./scenes/MenuScene.js'),
    import('./scenes/GameScene.js'),
    import('./scenes/SettingsScene.js'),
    import('./scenes/GameOverScene.js'),
  ]);

  initControls();
  initAudioSettings();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    width: W,
    height: H,
    backgroundColor: '#050510',
    parent: container,
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: W,
      height: H,
      parent: container,
      expandParent: true,
    },
    scene: [BootScene, AffinityPickScene, MenuScene, GameScene, SettingsScene, GameOverScene],
    input: {
      activePointers: 3,
    },
    render: {
      pixelArt: true,
      antialias: false,
    },
  });

  (window as unknown as { __AETHER_GAME?: import('phaser').Game }).__AETHER_GAME = game;

  const resizeGame = () => {
    if (game && game.scale) {
      game.scale.refresh();
    }
  };
  window.addEventListener('resize', resizeGame);
  const observer = new ResizeObserver(resizeGame);
  observer.observe(container);

  let destroyed = false;
  let currentActive = true;
  let isSleeping = false;
  let sleepTimer: ReturnType<typeof setTimeout> | null = null;

  const setActive = (active: boolean) => {
    if (destroyed) return;
    currentActive = active;
    if (sleepTimer) {
      clearTimeout(sleepTimer);
      sleepTimer = null;
    }
    try {
      SoundEngine.setSuspended(!active);
    } catch {
      // ignore audio state error
    }
    if (game.input?.keyboard) {
      game.input.keyboard.enabled = active;
    }
    if (active) {
      if (isSleeping) {
        game.loop?.wake();
        isSleeping = false;
      }
      if (game.scale) {
        game.scale.refresh();
      }
    } else {
      const trySleep = () => {
        if (destroyed || currentActive) return;
        // Let Boot finish into AffinityPick first so frame 1 is painted and ready
        if (game.scene?.isActive('Boot')) {
          sleepTimer = setTimeout(trySleep, 120);
          return;
        }
        sleepTimer = setTimeout(() => {
          if (!destroyed && !currentActive && game.loop && !isSleeping) {
            game.loop.sleep();
            isSleeping = true;
          }
        }, 80);
      };
      trySleep();
    }
  };

  return {
    setActive,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      if (sleepTimer) {
        clearTimeout(sleepTimer);
        sleepTimer = null;
      }
      window.removeEventListener('resize', resizeGame);
      observer.disconnect();
      try {
        const gameScene = game.scene?.getScene('Game') as
          | { _emitExitRunIfNeeded?: (cause: string) => void }
          | null;
        gameScene?._emitExitRunIfNeeded?.('player_exit');
      } catch {
        // ignore exit emit error
      }
      try {
        SoundEngine.destroy();
      } catch {
        // ignore audio cleanup error
      }
      try {
        game.destroy(true);
      } catch {
        // ignore game destroy error
      }
      const w = window as unknown as { __AETHER_GAME?: unknown };
      if (w.__AETHER_GAME === game) {
        delete w.__AETHER_GAME;
      }
    },
  };
}
