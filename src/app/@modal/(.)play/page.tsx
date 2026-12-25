'use client';

import { useRouter } from 'next/navigation';
import { GameModal } from '@/components/GameModal';

export default function PlayModalPage() {
  const router = useRouter();
  return <GameModal onClose={() => router.back()} />;
}
