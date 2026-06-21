/** 游戏规则与公式常量 */

import type { ActionType } from '@/types';

/** 内政指令定义 */
export interface InternalActionDef {
  type: ActionType;
  name: string;
  cost: number;             // 金消耗
  description: string;
  requiresTarget?: boolean; // 登用需要 targetGeneralId
}

export const INTERNAL_ACTIONS: Record<ActionType, InternalActionDef> = {
  rule: {
    type: 'rule',
    name: '统治',
    cost: 10,
    description: '提升城市统治度（+5+德/20）',
  },
  disaster: {
    type: 'disaster',
    name: '防灾',
    cost: 20,
    description: '降低灾荒概率（disaster+10+德/10）',
  },
  land: {
    type: 'land',
    name: '土地开发',
    cost: 30,
    description: '增加土地（+3+德/25）',
  },
  commerce: {
    type: 'commerce',
    name: '商业投资',
    cost: 30,
    description: '增加商业（+3+德/25）',
  },
  agriculture: {
    type: 'agriculture',
    name: '农业投资',
    cost: 30,
    description: '增加农业（+3+德/25）',
  },
  search: {
    type: 'search',
    name: '搜索',
    cost: 10,
    description: '探索城市，可能发现武将/宝物/金/米',
  },
  recruit: {
    type: 'recruit',
    name: '登用',
    cost: 0,
    description: '尝试登用在野或俘虏武将',
    requiresTarget: true,
  },
};

/** 战斗公式常量 */
export const COMBAT_CONSTANTS = {
  /** 有效武力因数 A 值表 */
  STRENGTH_FACTOR: [
    { min: 97, factor: 70 },
    { min: 90, factor: 65 },
    { min: 80, factor: 60 },
    { min: 70, factor: 55 },
    { min: 60, factor: 50 },
    { min: 0, factor: 45 },
  ],
  /** 升级武+1 */
  LEVELUP_STR_BONUS: 1,
  /** 升级经验阈值 = level * 100 */
  LEVELUP_EXP_FORMULA: (level: number) => level * 100,
  /** 战斗经验 */
  BATTLE_EXP: 50,
  /** 撤退损失 50% 兵力 */
  RETREAT_LOSS_RATIO: 0.5,
  /** 基础士气 */
  BASE_MORALE: 100,
  /** 最大战斗回合 */
  MAX_BATTLE_ROUNDS: 20,
} as const;

/** 月度结算常量 */
export const TURN_CONSTANTS = {
  /** 4 月收金倍率 */
  APRIL_GOLD_MULTIPLIER: 10,
  /** 7 月收米倍率 */
  JULY_RICE_MULTIPLIER: 10,
  /** 俸禄基数 */
  SALARY_BASE: 10,
  /** 俸禄等级系数 */
  SALARY_LEVEL_MULTIPLIER: 5,
  /** 灾荒系数 */
  DISASTER_PROBABILITY: 0.3,
  /** 灾荒造成人口下降 30% */
  DISASTER_POPULATION_LOSS: 0.3,
  /** 灾荒 3 月内 ruling -5 */
  DISASTER_RULING_PENALTY: 5,
  DISASTER_RULING_MONTHS: 3,
} as const;

// ============================================================
// P1 增量：单挑 / 计策 常量（命名严格按 team-lead 任务规范）
// ============================================================

/** 单挑 HP 上限 */
export const DUEL_HP_MAX = 100;

/** 单挑怒气上限（与 HP 一致） */
export const DUEL_RAGE_MAX = 100;

/** 必杀怒气门槛：rage >= 该值才可使用 critical */
export const DUEL_RAGE_THRESHOLD = 50;

/** 必杀伤害倍率（命中伤害 × 该值） */
export const DUEL_CRIT_MULTIPLIER = 2.5;

/** 防御减伤比例（50%） */
export const DUEL_DEFEND_REDUCE = 0.5;

/** 攻击命中基础命中率 */
export const DUEL_BASE_HIT_RATE = 0.5;

/** 命中率上限 */
export const DUEL_MAX_HIT_RATE = 0.95;

/** 攻击命中怒气 +N */
export const DUEL_RAGE_GAIN_ATTACK = 20;

/** 被击中怒气 +N */
export const DUEL_RAGE_GAIN_HIT = 15;

/** 防御怒气 +N */
export const DUEL_RAGE_GAIN_DEFEND = 10;

/** 基础伤害 */
export const DUEL_BASE_DAMAGE = 10;

/** 伤害随机波动 ±N */
export const DUEL_DAMAGE_RANDOM_RANGE = 5;

/** 单挑胜方对主战场胜率的加成（0.15 = +15%） */
export const DUEL_BATTLE_WIN_BONUS = 0.15;

/** 单挑败方主将 body 损失 */
export const DUEL_BODY_LOSS_ON_LOSE = 30;

/** 计策成功率基础值（智差 0 时） */
export const TACTIC_SUCCESS_BASE = 0.5;

/** 计策成功率智差分母：p = base + (我智 - 敌智) / divisor */
export const TACTIC_SUCCESS_INTELLECT_DIFF_DIVISOR = 2;

/** 离间：忠诚下降 */
export const TACTIC_DISSENT_LOYALTY_DELTA = -15;
/** 伪报：命中率下降、持续回合数 */
export const TACTIC_FALSE_REPORT_HIT_RATE_DELTA = -0.2;
export const TACTIC_FALSE_REPORT_DURATION = 2;
/** 火攻：兵力百分比下降 */
export const TACTIC_FIRE_SOLDIER_LOSS = 0.1;
/** 混乱：全体守方命中率下降 */
export const TACTIC_CHAOS_HIT_RATE_DELTA = -0.15;
/** 袭击：守方战前士气下降 */
export const TACTIC_RAID_MORALE_DELTA = -10;

// ============================================================
// P1 设计文档 §3.4 约定的对象化常量（兼容老调用方 import DUEL_CONSTANTS / TACTIC_CONSTANTS）
// ============================================================

/** 单挑常量对象（P1 设计文档 §3.4 兼容导出） */
export const DUEL_CONSTANTS = {
  HP_MAX: DUEL_HP_MAX,
  RAGE_MAX: DUEL_RAGE_MAX,
  RAGE_GAIN_ATTACK: DUEL_RAGE_GAIN_ATTACK,
  RAGE_GAIN_HIT: DUEL_RAGE_GAIN_HIT,
  RAGE_GAIN_DEFEND: DUEL_RAGE_GAIN_DEFEND,
  ULTIMATE_THRESHOLD: DUEL_RAGE_THRESHOLD,
  ULTIMATE_MULTIPLIER: DUEL_CRIT_MULTIPLIER,
  DEFEND_REDUCE: DUEL_DEFEND_REDUCE,
  BATTLE_WIN_BONUS: DUEL_BATTLE_WIN_BONUS,
  BODY_LOSS_ON_LOSE: DUEL_BODY_LOSS_ON_LOSE,
  BASE_DAMAGE: DUEL_BASE_DAMAGE,
  DAMAGE_RANDOM_RANGE: DUEL_DAMAGE_RANDOM_RANGE,
  BASE_HIT_RATE: DUEL_BASE_HIT_RATE,
  MAX_HIT_RATE: DUEL_MAX_HIT_RATE,
} as const;

/** 计策常量对象（P1 设计文档 §3.4 兼容导出） */
export const TACTIC_CONSTANTS = {
  SUCCESS_BASE: TACTIC_SUCCESS_BASE,
  SUCCESS_INTEL_DIVISOR: TACTIC_SUCCESS_INTELLECT_DIFF_DIVISOR,
  DISSENT_LOYALTY_DELTA: TACTIC_DISSENT_LOYALTY_DELTA,
  FALSE_REPORT_HIT_RATE_DELTA: TACTIC_FALSE_REPORT_HIT_RATE_DELTA,
  FALSE_REPORT_DURATION: TACTIC_FALSE_REPORT_DURATION,
  FIRE_SOLDIER_LOSS: TACTIC_FIRE_SOLDIER_LOSS,
  CHAOS_HIT_RATE_DELTA: TACTIC_CHAOS_HIT_RATE_DELTA,
  RAID_MORALE_DELTA: TACTIC_RAID_MORALE_DELTA,
} as const;

/** UI 文案 */
export const MESSAGES = {
  GOLD_COLLECTED: (amount: number) => `4月征收：+${amount} 金`,
  RICE_COLLECTED: (amount: number) => `7月征收：+${amount} 米`,
  SALARY_PAID: (amount: number) => `本月俸禄：-${amount} 金`,
  POPULATION_GREW: (amount: number) => `人口增长：+${amount}`,
  DISASTER_HIT: (cityName: string) => `${cityName} 发生灾荒！`,
  NEW_TURN: (year: number, month: number) => `进入 ${year} 年 ${month} 月`,
  RECRUIT_SUCCESS: (name: string) => `登用成功：${name}`,
  RECRUIT_FAIL: (name: string) => `登用失败：${name}`,
  BATTLE_WIN: (cityName: string) => `战斗胜利！攻占 ${cityName}`,
  BATTLE_LOSE: () => '战斗失败，部队折返',
  BATTLE_RETREAT: () => '撤退成功，损失 50% 兵力',
  GENERAL_DEAD: (name: string) => `${name} 阵亡`,
  GENERAL_CAPTURED: (name: string) => `${name} 被俘`,
  GAME_WIN: () => '一统天下，霸业达成！',
  GAME_LOSE: () => '时间已至 250 年，霸业未成...',
  GAME_LOSE_NO_CITY: () => '你已失去所有城池，霸业终结。',
} as const;
