import { useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { useUIStore } from '@/store/uiStore';

/** 监听游戏状态，处理 GameOver 跳转 */
export function useGameLoop() {
  const gameState = useGameStore((s) => s.gameState);
  const showToast = useUIStore((s) => s.showToast);

  useEffect(() => {
    if (gameState?.isGameOver) {
      const winner = gameState.winnerFactionId;
      if (winner === gameState.playerFactionId) {
        showToast('一统天下，霸业达成！', 'success', 5000);
      } else {
        showToast('游戏结束', 'error', 5000);
      }
      // 延迟跳转让用户看到 toast
      const t = setTimeout(() => {
        window.location.hash = '/game-over';
      }, 2000);
      return () => clearTimeout(t);
    }
  }, [gameState?.isGameOver, gameState?.winnerFactionId, gameState?.playerFactionId, showToast]);
}
