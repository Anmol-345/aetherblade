'use client';

import { useEffect, useRef } from 'react';
import { mountAetherBladeGame, type MountedGameHandle } from '@/game/createGame';

export default function PhaserGame({ active = true }: { active?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<MountedGameHandle | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;

    mountAetherBladeGame(el).then((mounted) => {
      if (cancelled) {
        mounted.destroy();
      } else {
        handleRef.current = mounted;
        mounted.setActive(activeRef.current);
      }
    });

    return () => {
      cancelled = true;
      if (handleRef.current) {
        handleRef.current.destroy();
        handleRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    handleRef.current?.setActive(active);
  }, [active]);

  return (
    <div
      ref={containerRef}
      id="game-container"
      className="relative aspect-[16/9] w-full max-w-[960px] mx-auto border-2 border-[#00d8ff] bg-[#050510] shadow-neon-cyan overflow-hidden select-none"
      style={{ touchAction: 'none' }}
    />
  );
}
