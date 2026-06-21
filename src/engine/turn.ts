/** 回合推进 + 月度结算 (PRD §6.2) */
import type { GameState, GameLogEntry, City, General, InternalAction } from '@/types';
import {
  TURN_CONSTANTS,
} from '@/constants/gameRules';
import {
  STARTING_YEAR,
  TURN_MONTHS_PER_YEAR,
  MAX_YEAR,
} from '@/constants/equipmentMeta';
import { calcMonthlyPopulationGrowth, calcTotalSalary, applyInternalAction } from './internal';
import { tryRecruit } from './recruit';
import { checkTriggers, applyEventEffect } from './event';
import { checkGameOver } from './victory';
import { newId } from '@/utils/id';
import { applyAITurns } from './ai';
import { clamp } from '@/utils/format';

export interface MonthlyReport {
  goldDelta: number;
  riceDelta: number;
  populationDelta: number;
  salaryPaid: number;
  disasters: { cityId: number; name: string }[];
  recruitResults: { generalId: number; success: boolean; name: string }[];
  triggeredEvents: string[];
  logs: GameLogEntry[];
}

/** 单城月度结算 */
export function settleCityMonthly(city: City, generals: General[], year: number, month: number, log: GameLogEntry[]): City {
  let newCity = { ...city };
  // 4 月收金
  if (month === 4) {
    const gold = city.commerce * TURN_CONSTANTS.APRIL_GOLD_MULTIPLIER;
    newCity.gold = Math.min(9999, city.gold + gold);
    log.push({ year, month, type: 'info', message: `${city.name} 4月征收：+${gold} 金` });
  }
  // 7 月收米
  if (month === 7) {
    const rice = city.agriculture * TURN_CONSTANTS.JULY_RICE_MULTIPLIER;
    newCity.rice = Math.min(9999, city.rice + rice);
    log.push({ year, month, type: 'info', message: `${city.name} 7月征收：+${rice} 米` });
  }

  // 每月人口增长
  const popGrowth = calcMonthlyPopulationGrowth(generals);
  newCity.population = Math.min(999900, city.population + popGrowth);

  // 灾荒判定: ruling < 90 时概率触发
  if (city.ruling < 90 && Math.random() < TURN_CONSTANTS.DISASTER_PROBABILITY * (1 - city.ruling / 100)) {
    // 触发灾荒
    const popLoss = Math.floor(city.population * TURN_CONSTANTS.DISASTER_POPULATION_LOSS);
    newCity.population = Math.max(0, newCity.population - popLoss);
    newCity.ruling = Math.max(0, city.ruling - TURN_CONSTANTS.DISASTER_RULING_PENALTY);
    newCity.land = Math.max(0, city.land - Math.floor(Math.random() * 20 + 10));
    newCity.commerce = Math.max(0, city.commerce - Math.floor(Math.random() * 20 + 10));
    newCity.agriculture = Math.max(0, city.agriculture - Math.floor(Math.random() * 20 + 10));
    log.push({ year, month, type: 'warning', message: `${city.name} 发生灾荒！人口 -${popLoss}` });
  }

  return newCity;
}

/** 玩家全势力月度结算 */
export function monthlySettlement(state: GameState): { state: GameState; report: MonthlyReport } {
  const newState: GameState = { ...state, allCities: state.allCities.map((c) => ({ ...c })), log: [...state.log] };
  const logs: GameLogEntry[] = [];
  const disasters: { cityId: number; name: string }[] = [];
  let totalSalary = 0;

  // 玩家势力城市
  const playerFactionCities = newState.allCities.filter((c) => c.owner === newState.playerFactionId);

  for (const city of playerFactionCities) {
    const cityGenerals = newState.allGenerals.filter(
      (g) => g.cityId === city.id && g.status === 'serve' && g.id !== newState.factions.find((f) => f.id === newState.playerFactionId)?.lord,
    );
    const newCity = settleCityMonthly(city, cityGenerals, newState.year, newState.month, logs);
    Object.assign(city, newCity);
    if (logs.some((l) => l.message.includes('灾荒') && l.message.includes(city.name))) {
      disasters.push({ cityId: city.id, name: city.name });
    }
  }

  // 每月俸禄
  const playerGenerals = newState.allGenerals.filter(
    (g) => g.status === 'serve' && newState.allCities.find((c) => c.id === g.cityId)?.owner === newState.playerFactionId,
  );
  totalSalary = calcTotalSalary(playerGenerals);
  // 从玩家都城扣金
  const capital = newState.allCities.find((c) => c.id === newState.factions.find((f) => f.id === newState.playerFactionId)?.capital);
  if (capital && totalSalary > 0) {
    capital.gold = Math.max(0, capital.gold - totalSalary);
    logs.push({ year: newState.year, month: newState.month, type: 'info', message: `本月俸禄：-${totalSalary} 金` });
  }

  return {
    state: newState,
    report: {
      goldDelta: logs.filter((l) => l.message.includes('+') && l.message.includes('金')).reduce((s, l) => {
        const m = l.message.match(/\+(\d+)\s*金/);
        return s + (m ? parseInt(m[1]) : 0);
      }, 0),
      riceDelta: logs.filter((l) => l.message.includes('+') && l.message.includes('米')).reduce((s, l) => {
        const m = l.message.match(/\+(\d+)\s*米/);
        return s + (m ? parseInt(m[1]) : 0);
      }, 0),
      populationDelta: 0,
      salaryPaid: totalSalary,
      disasters,
      recruitResults: [],
      triggeredEvents: [],
      logs,
    },
  };
}

/** 应用本回合内政队列 */
export function applyInternalActions(state: GameState, actions: InternalAction[]): { state: GameState; logs: GameLogEntry[] } {
  const newState: GameState = { ...state, log: [...state.log] };
  const logs: GameLogEntry[] = [];

  for (const action of actions) {
    const city = newState.allCities.find((c) => c.id === action.cityId);
    const general = newState.allGenerals.find((g) => g.id === action.generalId);
    if (!city || !general) continue;
    if (general.cityId !== action.cityId) continue;
    if (general.status !== 'serve') continue;
    if (city.owner !== newState.playerFactionId) continue;

    if (action.type === 'recruit') {
      const target = newState.allGenerals.find((g) => g.id === action.targetGeneralId);
      if (!target) continue;
      const faction = newState.factions.find((f) => f.id === newState.playerFactionId);
      if (!faction) continue;
      const result = tryRecruit(general, target, faction);
      if (!result.ok) {
        logs.push({ year: state.year, month: state.month, type: 'warning', message: result.reason });
        continue;
      }
      if (result.value!.success) {
        // 登用成功
        target.status = 'serve';
        target.cityId = action.cityId;
        target.loyalty = Math.max(50, 70);
        // 从原城市移除
        if (target.cityId !== null) {
          const oldCity = newState.allCities.find((c) => c.id === target.cityId);
          if (oldCity) oldCity.generals = oldCity.generals.filter((id) => id !== target.id);
        }
        // 加入新城市
        city.generals = [...city.generals, target.id];
        logs.push({ year: state.year, month: state.month, type: 'success', message: `登用成功：${target.name} 加入 ${city.name}` });
      } else {
        logs.push({ year: state.year, month: state.month, type: 'warning', message: `登用失败：${target.name} 拒绝` });
      }
    } else {
      const result = applyInternalAction(city, general, action.type);
      // 应用 delta
      for (const [k, v] of Object.entries(result.cityDelta)) {
        (city as any)[k] = ((city as any)[k] ?? 0) + (v as number);
      }
      logs.push({ year: state.year, month: state.month, type: 'success', message: result.logText });
    }
  }

  newState.log.push(...logs);
  return { state: newState, logs };
}

/** 推进回合（月→月） */
export function advanceTurn(state: GameState): GameState {
  let { year, month, turn } = state;
  month += 1;
  if (month > TURN_MONTHS_PER_YEAR) {
    month = 1;
    year += 1;
  }
  turn += 1;
  return { ...state, year, month, turn };
}

/** 完整 processTurn 流程 */
export function processTurn(state: GameState): { state: GameState; report: MonthlyReport } {
  let s = state;
  // 1. 玩家内政
  const internalRes = applyInternalActions(s, s.pendingActions);
  s = internalRes.state;
  // 2. 月度结算
  const monthlyRes = monthlySettlement(s);
  s = monthlyRes.state;
  // 3. 事件检查
  const triggered = checkTriggers(s);
  for (const evt of triggered) {
    s = applyEventEffect(evt, s);
  }
  // 4. AI 行动
  s = applyAITurns(s);
  // 5. 推进回合
  s = advanceTurn(s);
  // 6. 清空 pendingActions
  s = { ...s, pendingActions: [] };
  // 7. 胜负判定
  const gameOver = checkGameOver(s);
  if (gameOver.over) {
    s = { ...s, isGameOver: true, winnerFactionId: gameOver.winner ?? null };
  }
  return { state: s, report: monthlyRes.report };
}
