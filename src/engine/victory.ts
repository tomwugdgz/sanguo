/** 胜利条件 */
import type { GameState } from '@/types';
import { MAX_YEAR, MAX_CITIES } from '@/constants/equipmentMeta';

export interface GameOverCheck {
  over: boolean;
  winner: number | null;
  reason: 'unified' | 'timeout' | 'no-city';
}

/** 检查胜利 */
export function checkVictory(state: GameState): number | null {
  // 玩家拥有 30 城 -> 玩家胜
  const playerCities = state.allCities.filter((c) => c.owner === state.playerFactionId).length;
  if (playerCities >= MAX_CITIES) return state.playerFactionId;

  // 任一 AI 势力统一 30 城 -> 玩家负
  for (const f of state.factions) {
    if (f.id === state.playerFactionId) continue;
    const count = state.allCities.filter((c) => c.owner === f.id).length;
    if (count >= MAX_CITIES) return f.id;
  }
  return null;
}

/** 检查游戏是否结束 */
export function checkGameOver(state: GameState): GameOverCheck {
  // 1. 任一势力统一
  const winner = checkVictory(state);
  if (winner !== null) {
    return { over: true, winner, reason: 'unified' };
  }
  // 2. 时间到
  if (state.year >= MAX_YEAR) {
    return { over: true, winner: null, reason: 'timeout' };
  }
  // 3. 玩家无城
  const playerCities = state.allCities.filter((c) => c.owner === state.playerFactionId).length;
  if (playerCities === 0) {
    return { over: true, winner: null, reason: 'no-city' };
  }
  return { over: false, winner: null, reason: 'unified' };
}
