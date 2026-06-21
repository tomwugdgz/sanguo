/**
 * 单挑子战斗引擎（P1 增量）
 *
 * 设计：
 *   - 状态机由 DuelState.duelStatus 驱动：
 *       'idle'            → 未开始
 *       'attacker_chose'  → 攻方已选动作，等守方选
 *       'in_progress'     → 双方已选，等待结算
 *       'finished'        → 已分胜负
 *   - 双方 HP / 怒气独立，HP 0-100、怒气 0-100。
 *   - 命中率 = clamp(0.5 + (武力差)/100, 0, 0.95)。
 *   - 普通攻击伤害 = 10 + 武力/10 ± random*5。
 *   - 防御本回合减伤 50%。
 *   - 必杀（critical）要求怒气 ≥ 50；命中伤害 × 2.5，使用后怒气归 0。
 *   - 攻击命中怒气 +20、被击中怒气 +15、防御怒气 +10。
 *   - 任一 HP ≤ 0 → 单挑结束。
 *   - 撤退（flee）→ isFlee=true，胜方 battleWinBonus=0。
 *
 * 工程约定：
 *   - 所有函数为纯函数（不修改入参，返回新对象）。
 *   - rng 参数统一从外部注入（默认 Math.random），便于单测。
 *   - critical 在怒气不足时**抛错**（与设计文档 §6.2 "引擎不抛异常" 冲突，
 *     按 team-lead 任务规范以"抛错"为准，由调用方在 UI 层 try/catch）。
 */

import type {
  BattleState,
  DuelAction,
  DuelActionType,
  DuelResult,
  DuelState,
  General,
} from '@/types';
import {
  DUEL_BASE_DAMAGE,
  DUEL_BASE_HIT_RATE,
  DUEL_CONSTANTS,
  DUEL_BATTLE_WIN_BONUS,
  DUEL_CRIT_MULTIPLIER,
  DUEL_DAMAGE_RANDOM_RANGE,
  DUEL_DEFEND_REDUCE,
  DUEL_HP_MAX,
  DUEL_MAX_HIT_RATE,
  DUEL_RAGE_GAIN_ATTACK,
  DUEL_RAGE_GAIN_DEFEND,
  DUEL_RAGE_GAIN_HIT,
  DUEL_RAGE_MAX,
  DUEL_RAGE_THRESHOLD,
} from '@/constants/gameRules';

/** 默认随机数源（注入式以便单测） */
export type Rng = () => number;
const defaultRng: Rng = Math.random;

/** 单挑双方动作输入 */
export interface DuelActionInput {
  action: DuelActionType;
}

/** 单挑单回合结算结果 */
export interface DuelRoundResult {
  /** 当前回合数（1-based） */
  round: number;
  attackerAction: DuelActionType;
  defenderAction: DuelActionType;
  /** 攻方→守方造成的实际伤害（已应用防御/必杀/命中率） */
  attackerDamage: number;
  /** 守方→攻方造成的实际伤害 */
  defenderDamage: number;
  /** 结算后攻方怒气 */
  attackerRage: number;
  /** 结算后守方怒气 */
  defenderRage: number;
  /** 结算后攻方 HP */
  attackerHp: number;
  /** 结算后守方 HP */
  defenderHp: number;
  /** 本回合的日志条目 */
  log: string[];
}

/** resolveDuel 的完整返回（含写入 battleWinBonus 的新 BattleState） */
export interface DuelResolution {
  result: DuelResult;
  rounds: DuelRoundResult[];
  newBattleState: BattleState;
}

/** 钳位 [lo, hi] */
function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

/** 计算单次命中率。武力差以"攻方-守方"计算。 */
export function calcHitRate(attackerStrength: number, defenderStrength: number): number {
  return clamp(
    DUEL_BASE_HIT_RATE + (attackerStrength - defenderStrength) / 100,
    0,
    DUEL_MAX_HIT_RATE,
  );
}

/** 计算普通攻击伤害（不含必杀、防御） */
export function calcAttackDamage(strength: number, rng: Rng = defaultRng): number {
  const base = DUEL_BASE_DAMAGE + strength / 10;
  const jitter = (rng() * 2 - 1) * DUEL_DAMAGE_RANDOM_RANGE;
  return Math.max(0, Math.floor(base + jitter));
}

/**
 * 初始化单挑状态。
 * @param attacker 攻方上场武将
 * @param defender 守方上场武将
 * @returns 初始 DuelState：双方 HP=100、怒气=0、turns=0、状态='idle'、action=undefined
 */
export function startDuel(attacker: General, defender: General): DuelState {
  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    hp: { attacker: DUEL_HP_MAX, defender: DUEL_HP_MAX },
    rage: { attacker: 0, defender: 0 },
    turns: 0,
    duelStatus: 'idle',
    logs: [],
    action: undefined,
    isFlee: false,
    winner: undefined,
  };
}

/**
 * P1 store 适配：根据 battleState + 两个 generalId 在 BattleState 上挂上初始 duelState。
 * 设计文档 §1 + team-lead T03 store API 约定。
 *
 * @param battleState 当前战斗状态
 * @param attackerGeneralId 攻方上场武将 id
 * @param defenderGeneralId 守方上场武将 id
 * @returns 挂好 duelState 的 BattleState
 * @throws 若任意 generalId 找不到对应武将
 */
export function initDuel(
  battleState: BattleState,
  attackerGeneralId: number,
  defenderGeneralId: number,
): BattleState {
  const attacker = GENERAL_BY_ID[attackerGeneralId];
  const defender = GENERAL_BY_ID[defenderGeneralId];
  if (!attacker) throw new Error(`general not found: id=${attackerGeneralId}`);
  if (!defender) throw new Error(`general not found: id=${defenderGeneralId}`);
  return {
    ...battleState,
    duelState: startDuel(attacker, defender),
  };
}

/**
 * P1 store 适配：单步推进 duel。
 * 依据 DuelAction.by 决定本次动作是攻方/守方，未指定的一方随机或保持上一回合动作。
 * 简化实现：未指定动作的一方默认 attack（保持战斗持续）。
 *
 * @throws 若 battleState.duelState 未定义或已 finished
 */
export function duelStep(battleState: BattleState, action: DuelAction): BattleState {
  if (!battleState.duelState) {
    throw new Error('no duel in progress');
  }
  if (battleState.duelState.duelStatus === 'finished') {
    throw new Error('duel already finished');
  }

  const prev = battleState.duelState;
  // 沿用本回合已选动作作为默认值
  const attAction = action.by === 'attacker' ? action.type : (prev.action?.attacker ?? 'attack');
  const defAction = action.by === 'defender' ? action.type : (prev.action?.defender ?? 'attack');

  // 若两边都已选过（in_progress）或这是第一回合，直接结算
  const { state: nextState } = duelNextRound(prev, attAction, defAction);

  return {
    ...battleState,
    duelState: nextState,
  };
}

/**
 * P1 store 适配：终结单挑，返回 {
 *   winner: 'attacker' | 'defender',
 *   attackerWinBonus: number,  // 加到 battleWinBonus
 *   losserBodyLoss: number,
 *   updatedDuelState: DuelState,
 * }
 *
 * @throws 若 duel 未结束或双方均 HP<=0
 */
export function resolveDuelResult(
  battleState: BattleState,
): {
  winner: 'attacker' | 'defender';
  attackerWinBonus: number;
  losserBodyLoss: number;
  updatedDuelState: DuelState;
} {
  if (!battleState.duelState || battleState.duelState.duelStatus !== 'finished') {
    throw new Error('duel not finished');
  }
  const duel = battleState.duelState;
  const attacker = GENERAL_BY_ID[duel.attackerId];
  const defender = GENERAL_BY_ID[duel.defenderId];
  if (!attacker || !defender) {
    throw new Error('duel general missing');
  }

  const resolution = resolveDuel(duel, battleState, attacker, defender);
  const bonus = resolution.newBattleState.battleWinBonus ?? 0;
  return {
    winner: resolution.result.winnerSide,
    attackerWinBonus: bonus,
    losserBodyLoss: DUEL_CONSTANTS.BODY_LOSS_ON_LOSE,
    updatedDuelState: duel, // 保留，让 store 决定何时清除
  };
}

/**
 * 推进一步：把"双方动作"灌入状态，但不结算伤害。
 * 用于 UI 异步选招的中间态。
 *
 * @throws 若 state 已 finished
 */
export function duelCommitActions(
  state: DuelState,
  attackerAction: DuelActionType,
  defenderAction: DuelActionType,
): DuelState {
  if (state.duelStatus === 'finished') {
    throw new Error('duel already finished');
  }
  return {
    ...state,
    action: { attacker: attackerAction, defender: defenderAction },
    duelStatus: 'in_progress',
  };
}

/**
 * 单回合结算：根据 state.action 推演伤害/怒气/HP，返回新 state + 回合结果。
 * 不接受 rng 时内部用 Math.random。
 *
 * @throws 若 state.action 为空（非 in_progress），或 critical 时怒气 < DUEL_RAGE_THRESHOLD
 */
export function duelNextRound(
  state: DuelState,
  attackerAction: DuelActionType,
  defenderAction: DuelActionType,
  rng: Rng = defaultRng,
): { state: DuelState; round: DuelRoundResult } {
  // 必杀怒气门槛校验
  if (attackerAction === 'critical' && state.rage.attacker < DUEL_RAGE_THRESHOLD) {
    throw new Error(
      `critical requires attacker rage >= ${DUEL_RAGE_THRESHOLD}, got ${state.rage.attacker}`,
    );
  }
  if (defenderAction === 'critical' && state.rage.defender < DUEL_RAGE_THRESHOLD) {
    throw new Error(
      `critical requires defender rage >= ${DUEL_RAGE_THRESHOLD}, got ${state.rage.defender}`,
    );
  }

  const attStr = getStrengthById(state.attackerId);
  const defStr = getStrengthById(state.defenderId);
  const attHit = calcHitRate(attStr, defStr);
  const defHit = calcHitRate(defStr, attStr);

  const log: string[] = [];
  const newTurn = state.turns + 1;

  // 怒气增减预处理
  let attRage = state.rage.attacker;
  let defRage = state.rage.defender;
  let attHp = state.hp.attacker;
  let defHp = state.hp.defender;

  // 是否使用必杀（决定怒气最终强制归零）
  const attUsedCrit = attackerAction === 'critical';
  const defUsedCrit = defenderAction === 'critical';

  // 防御怒气 +10
  if (attackerAction === 'defend') attRage = clamp(attRage + DUEL_RAGE_GAIN_DEFEND, 0, DUEL_RAGE_MAX);
  if (defenderAction === 'defend') defRage = clamp(defRage + DUEL_RAGE_GAIN_DEFEND, 0, DUEL_RAGE_MAX);

  // 计算攻方对守方伤害
  let attackerDamage = 0;
  if (attackerAction === 'attack' || attUsedCrit) {
    const isCrit = attUsedCrit;
    const hitRoll = rng();
    if (hitRoll <= attHit) {
      attackerDamage = calcAttackDamage(attStr, rng);
      if (isCrit) attackerDamage = Math.floor(attackerDamage * DUEL_CRIT_MULTIPLIER);
      // 防御减伤
      if (defenderAction === 'defend') {
        attackerDamage = Math.floor(attackerDamage * (1 - DUEL_DEFEND_REDUCE));
      }
      attackerDamage = Math.max(0, attackerDamage);
      defHp = Math.max(0, defHp - attackerDamage);
      // 怒气：攻击命中 +20（非必杀）
      if (!isCrit) {
        attRage = clamp(attRage + DUEL_RAGE_GAIN_ATTACK, 0, DUEL_RAGE_MAX);
      }
      // 被击中也 +15
      defRage = clamp(defRage + DUEL_RAGE_GAIN_HIT, 0, DUEL_RAGE_MAX);
      log.push(
        isCrit
          ? `攻方发动必杀！造成 ${attackerDamage} 伤害`
          : `攻方命中守方，造成 ${attackerDamage} 伤害`,
      );
    } else {
      log.push('攻方攻击未命中');
    }
  }

  // 计算守方对攻方伤害
  let defenderDamage = 0;
  if (defenderAction === 'attack' || defUsedCrit) {
    const isCrit = defUsedCrit;
    const hitRoll = rng();
    if (hitRoll <= defHit) {
      defenderDamage = calcAttackDamage(defStr, rng);
      if (isCrit) defenderDamage = Math.floor(defenderDamage * DUEL_CRIT_MULTIPLIER);
      if (attackerAction === 'defend') {
        defenderDamage = Math.floor(defenderDamage * (1 - DUEL_DEFEND_REDUCE));
      }
      defenderDamage = Math.max(0, defenderDamage);
      attHp = Math.max(0, attHp - defenderDamage);
      if (!isCrit) {
        defRage = clamp(defRage + DUEL_RAGE_GAIN_ATTACK, 0, DUEL_RAGE_MAX);
      }
      attRage = clamp(attRage + DUEL_RAGE_GAIN_HIT, 0, DUEL_RAGE_MAX);
      log.push(
        isCrit
          ? `守方发动必杀！造成 ${defenderDamage} 伤害`
          : `守方命中攻方，造成 ${defenderDamage} 伤害`,
      );
    } else {
      log.push('守方攻击未命中');
    }
  }

  // 必杀的最终强制怒气归零（覆盖本回合任何后续怒气增减）
  if (attUsedCrit) attRage = 0;
  if (defUsedCrit) defRage = 0;

  // 防御/撤退无伤害时的日志
  if (attackerAction === 'defend' && !log.some((l) => l.includes('攻方'))) {
    log.push('攻方防御');
  }
  if (defenderAction === 'defend' && !log.some((l) => l.includes('守方'))) {
    log.push('守方防御');
  }

  // 撤退立即结束
  let isFlee = false;
  let duelStatus: DuelState['duelStatus'] = 'in_progress';
  let winner: 'attacker' | 'defender' | undefined;
  if (attackerAction === 'flee' || defenderAction === 'flee') {
    isFlee = true;
    duelStatus = 'finished';
    // 行动方撤退 → 对手为胜方
    winner = attackerAction === 'flee' ? 'defender' : 'attacker';
  } else if (attHp <= 0 || defHp <= 0) {
    duelStatus = 'finished';
    // 谁的 HP 还在场上谁胜
    if (attHp <= 0 && defHp <= 0) {
      // 同归于尽：默认守方胜（与主战场一致）
      winner = 'defender';
    } else if (attHp <= 0) {
      winner = 'defender';
    } else {
      winner = 'attacker';
    }
  }

  const round: DuelRoundResult = {
    round: newTurn,
    attackerAction,
    defenderAction,
    attackerDamage,
    defenderDamage,
    attackerRage: attRage,
    defenderRage: defRage,
    attackerHp: attHp,
    defenderHp: defHp,
    log,
  };

  const next: DuelState = {
    ...state,
    hp: { attacker: attHp, defender: defHp },
    rage: { attacker: attRage, defender: defRage },
    turns: newTurn,
    duelStatus,
    logs: [...state.logs, `[回合${newTurn}]`, ...log],
    isFlee,
    winner,
    // 下一轮重置 action；finished 时 action 也保留以便 UI 渲染
    action: duelStatus === 'finished' ? state.action : undefined,
  };

  return { state: next, round };
}

/**
 * 终结单挑：根据当前 state 算出胜负、败方 HP、是否撤退、回合数，
 * 并把 battleWinBonus 写入返回的 BattleState。
 *
 * @throws 若 state.duelStatus !== 'finished' 或双方均 HP<=0
 */
export function resolveDuel(
  state: DuelState,
  battleState: BattleState,
  attacker: General,
  defender: General,
): DuelResolution {
  if (state.duelStatus !== 'finished') {
    throw new Error('duel not finished');
  }
  if (state.hp.attacker <= 0 && state.hp.defender <= 0) {
    throw new Error('both sides dead; cannot resolve');
  }

  let winnerSide: 'attacker' | 'defender';
  let loserHp: number;
  if (state.isFlee) {
    // 撤退：行动方为败方，对手胜
    // 我们约定 attacker 选 flee ⇒ defender 胜；反之亦然
    // （state.action 在 flee 时已保存；这里以 hp/状态为准：取仍在场上的那方为胜）
    if (state.hp.attacker > state.hp.defender) {
      winnerSide = 'attacker';
      loserHp = state.hp.defender;
    } else if (state.hp.defender > state.hp.attacker) {
      winnerSide = 'defender';
      loserHp = state.hp.attacker;
    } else {
      // 平 hp → 以最后一回合 action 决定
      if (state.action?.attacker === 'flee') {
        winnerSide = 'defender';
        loserHp = state.hp.attacker;
      } else {
        winnerSide = 'attacker';
        loserHp = state.hp.defender;
      }
    }
  } else {
    if (state.hp.defender <= 0) {
      winnerSide = 'attacker';
      loserHp = state.hp.defender;
    } else {
      winnerSide = 'defender';
      loserHp = state.hp.attacker;
    }
  }

  const winnerGeneral = winnerSide === 'attacker' ? attacker : defender;

  const result: DuelResult = {
    winnerSide,
    winnerGeneral,
    loserHp,
    isFlee: state.isFlee === true,
    roundsUsed: state.turns,
  };

  // 撤退 → 不加胜率加成
  const bonus = state.isFlee ? 0 : DUEL_BATTLE_WIN_BONUS;

  const newBattleState: BattleState = {
    ...battleState,
    battleWinBonus: bonus,
  };

  return {
    result,
    rounds: [], // 详细 round 数据由调用方通过 duelNextRound 自行收集
    newBattleState,
  };
}

// ----------------------------------------------------------------
// 内部：根据 generalId 查 strength（避免循环依赖 store/data）
// ----------------------------------------------------------------
import { GENERAL_BY_ID } from '@/data/generals';

function getStrengthById(id: number): number {
  const g = GENERAL_BY_ID[id];
  if (!g) {
    throw new Error(`general not found: id=${id}`);
  }
  return g.strength;
}
