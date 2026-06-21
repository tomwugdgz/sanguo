import { useGameStore } from '@/store/gameStore';
import { useUIStore } from '@/store/uiStore';
import { useSaveStore } from '@/store/saveStore';

export function TurnButton() {
  const processTurn = useGameStore((s) => s.processTurn);
  const gameState = useGameStore((s) => s.gameState);
  const isAutoSaving = useUIStore((s) => s.isAutoSaving);
  const showToast = useUIStore((s) => s.showToast);
  const autoSave = useSaveStore((s) => s.autoSave);

  const handleClick = () => {
    if (!gameState) return;
    processTurn();
    // 自动存档
    const cur = useGameStore.getState().gameState;
    if (cur) {
      autoSave(cur);
    }
    showToast('回合已推进', 'success', 1500);
  };

  return (
    <button
      onClick={handleClick}
      disabled={!gameState || gameState.isGameOver || isAutoSaving}
      className="sk-btn-primary text-base px-6 py-3"
    >
      下一回合 ▶
    </button>
  );
}
