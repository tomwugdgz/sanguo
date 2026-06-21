import { useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { useSaveStore } from '@/store/saveStore';
import { useUIStore } from '@/store/uiStore';

/** 每回合结束自动存档 */
export function useAutoSave() {
  const gameState = useGameStore((s) => s.gameState);
  const turn = useGameStore((s) => s.gameState?.turn);
  const autoSave = useSaveStore((s) => s.autoSave);
  const setAutoSaving = useUIStore((s) => s.setAutoSaving);

  useEffect(() => {
    if (!gameState) return;
    if (gameState.isGameOver) return;
    setAutoSaving(true);
    const ok = autoSave(gameState);
    setAutoSaving(false);
    if (!ok) {
      console.error('Autosave failed');
    }
  }, [turn, gameState, autoSave, setAutoSaving]);
}
