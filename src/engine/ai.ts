/** AI 规则树（按 faction 选动作） */
import type { GameState, General, City, Faction, InternalAction } from '@/types';
import { applyInternalAction } from './internal';
import { newId } from '@/utils/id';

/** 简单 AI：对每个非玩家城市产生 2-3 条指令 */
export function decideActions(faction: Faction, state: GameState): InternalAction[] {
  const actions: InternalAction[] = [];
  const cities = state.allCities.filter((c) => c.owner === faction.id);
  if (cities.length === 0) return actions;

  // 每个城市产 1-2 条
  for (const city of cities) {
    const generals = state.allGenerals.filter(
      (g) => g.cityId === city.id && g.status === 'serve' && g.id !== faction.lord,
    );
    if (generals.length === 0) continue;

    // 规则树
    const usedGenerals = new Set<number>();
    const usedTypes = new Set<string>();

    // 1) 统治度 < 50 -> 优先统治
    if (city.ruling < 50) {
      const g = pickGeneral(generals, usedGenerals);
      if (g) {
        actions.push(newAction(city.id, g.id, 'rule'));
        usedGenerals.add(g.id);
        usedTypes.add('rule');
      }
    }
    // 2) 防灾 < 40 -> 防灾
    if (city.disaster < 40 && !usedTypes.has('disaster')) {
      const g = pickGeneral(generals, usedGenerals);
      if (g) {
        actions.push(newAction(city.id, g.id, 'disaster'));
        usedGenerals.add(g.id);
        usedTypes.add('disaster');
      }
    }
    // 3) 金 < 500 -> 商业
    if (city.gold < 500 && !usedTypes.has('commerce')) {
      const g = pickGeneral(generals, usedGenerals);
      if (g) {
        actions.push(newAction(city.id, g.id, 'commerce'));
        usedGenerals.add(g.id);
        usedTypes.add('commerce');
      }
    }
    // 4) 米 < 500 -> 农业
    if (city.rice < 500 && !usedTypes.has('agriculture')) {
      const g = pickGeneral(generals, usedGenerals);
      if (g) {
        actions.push(newAction(city.id, g.id, 'agriculture'));
        usedGenerals.add(g.id);
        usedTypes.add('agriculture');
      }
    }
    // 5) 土地 < 200 -> 土地
    if (city.land < 200 && !usedTypes.has('land')) {
      const g = pickGeneral(generals, usedGenerals);
      if (g) {
        actions.push(newAction(city.id, g.id, 'land'));
        usedGenerals.add(g.id);
        usedTypes.add('land');
      }
    }
    // 6) 搜索（智高者）
    if (Math.random() < 0.3 && !usedTypes.has('search')) {
      const smartGeneral = [...generals].sort((a, b) => b.intel - a.intel)[0];
      if (smartGeneral && !usedGenerals.has(smartGeneral.id)) {
        actions.push(newAction(city.id, smartGeneral.id, 'search'));
        usedGenerals.add(smartGeneral.id);
        usedTypes.add('search');
      }
    }
  }
  return actions;
}

function pickGeneral(generals: General[], used: Set<number>): General | null {
  for (const g of generals) {
    if (!used.has(g.id)) return g;
  }
  return null;
}

function newAction(cityId: number, generalId: number, type: InternalAction['type']): InternalAction {
  return { id: newId('act'), cityId, generalId, type };
}

/** 对所有非玩家势力应用 AI 回合 */
export function applyAITurns(state: GameState): GameState {
  let newState = state;
  for (const faction of newState.factions) {
    if (faction.id === newState.playerFactionId) continue;
    const actions = decideActions(faction, newState);
    for (const action of actions) {
      const city = newState.allCities.find((c) => c.id === action.cityId);
      const general = newState.allGenerals.find((g) => g.id === action.generalId);
      if (!city || !general) continue;
      if (general.cityId !== action.cityId) continue;
      if (general.status !== 'serve') continue;
      if (action.type === 'recruit') continue;
      const result = applyInternalAction(city, general, action.type);
      for (const [k, v] of Object.entries(result.cityDelta)) {
        (city as any)[k] = ((city as any)[k] ?? 0) + (v as number);
      }
    }
  }
  return newState;
}
