/** 测试辅助：构造初始 GameState */
import type { GameState } from '@/types';
import { CITIES_DATA } from '@/data/cities';
import { GENERALS_DATA } from '@/data/generals';
import { FACTIONS_DATA } from '@/data/factions';
import { HISTORICAL_EVENTS } from '@/data/events';
import { STARTING_YEAR, STARTING_MONTH } from '@/constants/equipmentMeta';
import { SAVE_FORMAT_VERSION } from '@/constants/storageKeys';

export function buildInitialState(factionId: number): GameState {
  const allCities = JSON.parse(JSON.stringify(CITIES_DATA));
  const allGenerals = JSON.parse(JSON.stringify(GENERALS_DATA));
  const factions = JSON.parse(JSON.stringify(FACTIONS_DATA));

  // 简单分配：玩家势力 = factionId 拥有 city[0..4]
  for (let i = 0; i < 5; i++) {
    allCities[i].owner = factionId;
  }
  // 其余 25 城分配给其他势力
  for (let i = 5; i < 30; i++) {
    allCities[i].owner = (i % 6) + (factionId === 0 ? 1 : 0);
    if (allCities[i].owner === factionId) allCities[i].owner = (factionId + 1) % 7;
  }
  // 给玩家一座城分配 1 名武将
  allGenerals[0].cityId = 0;
  allCities[0].generals = [allGenerals[0].id];
  allGenerals[0].status = 'serve';

  return {
    version: SAVE_FORMAT_VERSION,
    year: STARTING_YEAR,
    month: STARTING_MONTH,
    turn: 1,
    playerFactionId: factionId,
    factions: factions.map((f: any) => ({ ...f, isPlayer: f.id === factionId })),
    allCities,
    allGenerals,
    events: JSON.parse(JSON.stringify(HISTORICAL_EVENTS)),
    pendingActions: [],
    battleState: null,
    log: [],
    isGameOver: false,
    winnerFactionId: null,
    seed: 12345,
  };
}
