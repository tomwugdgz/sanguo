/** 内政 7 项公式 (PRD §6.1) */
import type { General, City, ActionType } from '@/types';
import { clamp } from '@/utils/format';
import { TURN_CONSTANTS } from '@/constants/gameRules';

/** 统治: ruling += 5 + floor(charm/20), cap 100 */
export function calcRuleEffect(general: General): number {
  return 5 + Math.floor(general.charm / 20);
}

/** 防灾: disaster += 10 + floor(charm/10), cap 99 */
export function calcDisasterEffect(general: General): number {
  return 10 + Math.floor(general.charm / 10);
}

/** 土地/商业/农业: value += 3 + floor(charm/25), cap 999 */
export function calcIndustryEffect(general: General): number {
  return 3 + Math.floor(general.charm / 25);
}

/** 搜索: 发现概率 = base + intel*0.3 + charm*0.2 */
export function calcSearchSuccess(general: General): number {
  // base 30% + intel 30% + charm 20% = cap 100%
  return Math.min(1, 0.3 + general.intel * 0.003 + general.charm * 0.002);
}

export function applyInternalAction(
  city: City,
  general: General,
  type: ActionType,
): { cityDelta: Partial<City>; logText: string } {
  const def = type;
  let logText = '';

  switch (def) {
    case 'rule': {
      const delta = calcRuleEffect(general);
      const newVal = clamp(city.ruling + delta, 0, 100);
      const actual = newVal - city.ruling;
      logText = `${general.name} 治理 ${city.name}，统治度 +${actual}`;
      return { cityDelta: { ruling: actual }, logText };
    }
    case 'disaster': {
      const delta = calcDisasterEffect(general);
      const newVal = clamp(city.disaster + delta, 0, 99);
      const actual = newVal - city.disaster;
      logText = `${general.name} 防灾 ${city.name}，防灾 +${actual}`;
      return { cityDelta: { disaster: actual }, logText };
    }
    case 'land': {
      const delta = calcIndustryEffect(general);
      const newVal = clamp(city.land + delta, 0, 999);
      const actual = newVal - city.land;
      logText = `${general.name} 开发 ${city.name} 土地，土地 +${actual}`;
      return { cityDelta: { land: actual }, logText };
    }
    case 'commerce': {
      const delta = calcIndustryEffect(general);
      const newVal = clamp(city.commerce + delta, 0, 999);
      const actual = newVal - city.commerce;
      logText = `${general.name} 投资 ${city.name} 商业，商业 +${actual}`;
      return { cityDelta: { commerce: actual }, logText };
    }
    case 'agriculture': {
      const delta = calcIndustryEffect(general);
      const newVal = clamp(city.agriculture + delta, 0, 999);
      const actual = newVal - city.agriculture;
      logText = `${general.name} 投资 ${city.name} 农业，农业 +${actual}`;
      return { cityDelta: { agriculture: actual }, logText };
    }
    case 'search': {
      // 搜索特殊处理：随机可能发现金/米/宝物
      const prob = calcSearchSuccess(general);
      const success = Math.random() < prob;
      if (success) {
        const r = Math.random();
        if (r < 0.4) {
          const found = 200 + Math.floor(Math.random() * 300);
          logText = `${general.name} 在 ${city.name} 搜索到 ${found} 金！`;
          return { cityDelta: { gold: found }, logText };
        } else if (r < 0.7) {
          const found = 300 + Math.floor(Math.random() * 500);
          logText = `${general.name} 在 ${city.name} 搜索到 ${found} 米！`;
          return { cityDelta: { rice: found }, logText };
        } else if (r < 0.9) {
          const found = 1;
          logText = `${general.name} 在 ${city.name} 发现宝物！`;
          return { cityDelta: { treasure: found }, logText };
        } else {
          logText = `${general.name} 搜索 ${city.name} 但未发现特别之物。`;
          return { cityDelta: {}, logText };
        }
      } else {
        logText = `${general.name} 搜索 ${city.name} 无果。`;
        return { cityDelta: {}, logText };
      }
    }
    case 'recruit':
      // 登用由 recruit.ts 单独处理
      return { cityDelta: {}, logText: '' };
  }
}

/** 月度人口增长 */
export function calcMonthlyPopulationGrowth(generals: General[]): number {
  // 每月每位武将带来 charm 相关人口增长
  if (generals.length === 0) return 0;
  const avgCharm = generals.reduce((s, g) => s + g.charm, 0) / generals.length;
  return Math.floor(avgCharm * 23 + 23);
}

/** 计算俸禄: 10 + level * 5 */
export function calcSalary(general: General): number {
  return TURN_CONSTANTS.SALARY_BASE + general.level * TURN_CONSTANTS.SALARY_LEVEL_MULTIPLIER;
}

/** 总俸禄 */
export function calcTotalSalary(generals: General[]): number {
  return generals.reduce((s, g) => s + calcSalary(g), 0);
}
