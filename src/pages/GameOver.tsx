import { useNavigate } from 'react-router-dom';
import { useGameStore } from '@/store/gameStore';
import { useSaveStore } from '@/store/saveStore';
import { useEffect } from 'react';
import { Button } from '@mui/material';

export function GameOver() {
  const navigate = useNavigate();
  const gameState = useGameStore((s) => s.gameState);
  const reset = useGameStore((s) => s.reset);
  const save = useSaveStore((s) => s.save);
  const loadFromStorage = useSaveStore((s) => s.loadFromStorage);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  if (!gameState) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Button variant="contained" onClick={() => navigate('/')}>返回主菜单</Button>
      </div>
    );
  }

  const winner = gameState.winnerFactionId;
  const isPlayerWin = winner === gameState.playerFactionId;
  const playerCities = gameState.allCities.filter((c) => c.owner === gameState.playerFactionId).length;

  const reason = isPlayerWin ? '统一天下，霸业达成！' :
    !winner ? (playerCities === 0 ? '失去所有城池' : '时间已至 250 年') :
    '被其他势力统一';

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8">
      <h1 className={`text-6xl font-kai mb-4 ${isPlayerWin ? 'text-sk-gold' : 'text-sk-shu'}`}>
        {isPlayerWin ? '🏆 霸业达成' : '☠ 霸业未成'}
      </h1>
      <p className="text-2xl text-sk-text mb-2">{reason}</p>
      <p className="text-sk-muted mb-8">
        {gameState.year} 年 {gameState.month} 月 · 历经 {gameState.turn} 回合 · 城 {playerCities}/30
      </p>

      <div className="flex gap-2">
        <Button variant="contained" onClick={() => { reset(); navigate('/'); }}>返回主菜单</Button>
        {!isPlayerWin && (
          <Button variant="outlined" onClick={() => navigate('/')}>继续游戏（载入）</Button>
        )}
      </div>
    </div>
  );
}
