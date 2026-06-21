/**
 * 计策引擎（P1 增量）
 *
 * 设计：
 *   - 6 种计策（按 team-lead 任务规范）：dissent / false_report / fire / spy / chaos / raid
 *   - 成功率公式：clamp(TACTIC_SUCCESS_BASE + (我智 - 敌智) / TACTIC_SUCCESS_INTELLECT_DIFF_DIVISOR, 0, 1)
 *   - rng 参数统一从外部注入（默认 Math.random），便于单测
 *   - 效果落点全部写入 TacticEffectRecord.metadata，按 type 区分
 *
 * 与 P0 `Tactic.effect`（fire/disrupt/snipe/rock/flood/bribe）共存不冲突：
 *   - P0 走 `Tactic`/`TacticEffect`（旧版字面量联合）
 *   - P1 走 `TacticType`/`TacticEffectRecord`（新规范，嵌入 BattleState.tacticEffects[]）
 *   - calcTacticSuccess / 落点逻辑只服务于 P1 战场
 */

import type { General, TacticEffectRecord, TacticType } from '@/types';
import {
  TACTIC_CHAOS_HIT_RATE_DELTA,
  TACTIC_DISSENT_LOYALTY_DELTA,
  TACTIC_FALSE_REPORT_DURATION,
  TACTIC_FALSE_REPORT_HIT_RATE_DELTA,
  TACTIC_FIRE_SOLDIER_LOSS,
  TACTIC_RAID_MORALE_DELTA,
  TACTIC_SUCCESS_BASE,
  TACTIC_SUCCESS_INTELLECT_DIFF_DIVISOR,
} from '@/constants/gameRules';

/** 默认随机数源（注入式以便单测） */
export type Rng = () => number;
const defaultRng: Rng = Math.random;

/** 钳位 [0, 1] */
function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * 计策施放输入（team-lead 任务规范 §T02 tactic.ts）
 * 注：team-lead 写 `tactic: Tactic`，但 P0 Tactic 字段（effect 的字面量联合）
 * 与 P1 6 计策完全不重叠；为不破坏 P0 schema，采用 P1 新增的 TacticType。
 */
export interface TacticAttemptInput {
  tactic: TacticType;
  caster: General;
  target: General;
  rng?: Rng;
}

/** 计策施放结果 */
export interface TacticAttemptResult {
  success: boolean;
  effect: TacticEffectRecord;
  roll: number;
  threshold: number;
}

/** 计算计策命中率（不实际掷骰） */
export function calcTacticSuccessRate(
  casterIntel: number,
  targetIntel: number,
): number {
  return clamp01(
    TACTIC_SUCCESS_BASE +
      (casterIntel - targetIntel) / TACTIC_SUCCESS_INTELLECT_DIFF_DIVISOR,
  );
}

/**
 * 尝试施放一个计策。
 *
 * 流程：
 *   1. 算 successRate = clamp01(base + (我智 - 敌智) / divisor)
 *   2. rng() < successRate → success
 *   3. 失败：返回 success=false 的 effect，durationTurns=0
 *   4. 成功：根据 type 填入 effect.metadata
 */
export function calcTacticSuccess(input: TacticAttemptInput): TacticAttemptResult {
  const { tactic: tacticType, caster, target } = input;
  const rng: Rng = input.rng ?? defaultRng;

  const threshold = calcTacticSuccessRate(caster.intel, target.intel);
  const roll = rng();
  const success = roll < threshold;

  if (!success) {
    return {
      success: false,
      effect: {
        type: tacticType,
        source: caster.id,
        durationTurns: 0,
        metadata: { failed: true },
      },
      roll,
      threshold,
    };
  }

  const effect = buildTacticEffect(tacticType, caster, target);
  return { success: true, effect, roll, threshold };
}

/**
 * 根据 6 种 type 构造各自的 effect.metadata。
 * 字段名固定为外部约定，UI / combat 引擎按 type + 字段名取值。
 */
function buildTacticEffect(
  type: TacticType,
  caster: General,
  target: General,
): TacticEffectRecord {
  const base = { type, source: caster.id } as const;

  switch (type) {
    case 'dissent':
      // 离间：target 忠诚 -15
      return {
        ...base,
        durationTurns: 0,
        metadata: {
          targetGeneralId: target.id,
          loyaltyDelta: TACTIC_DISSENT_LOYALTY_DELTA,
        },
      };

    case 'false_report':
      // 伪报：target 武将命中率 -0.2，持续 2 回合
      return {
        ...base,
        durationTurns: TACTIC_FALSE_REPORT_DURATION,
        metadata: {
          targetGeneralId: target.id,
          hitRateDelta: TACTIC_FALSE_REPORT_HIT_RATE_DELTA,
        },
      };

    case 'fire':
      // 火攻：target 兵力 -10%
      return {
        ...base,
        durationTurns: 0,
        metadata: {
          targetGeneralId: target.id,
          soldierLossRatio: TACTIC_FIRE_SOLDIER_LOSS,
        },
      };

    case 'spy':
      // 内应：target 武将下一战行动延迟
      return {
        ...base,
        durationTurns: 1,
        metadata: {
          targetGeneralId: target.id,
          actionDelayed: true,
        },
      };

    case 'chaos':
      // 混乱：全体守方命中率 -0.15
      return {
        ...base,
        durationTurns: 1,
        metadata: {
          scope: 'all_defenders',
          hitRateDelta: TACTIC_CHAOS_HIT_RATE_DELTA,
        },
      };

    case 'raid':
      // 袭击：战前守方士气 -10
      return {
        ...base,
        durationTurns: 0,
        metadata: {
          scope: 'defender_side',
          moraleDelta: TACTIC_RAID_MORALE_DELTA,
        },
      };

    default: {
      // 穷举校验：上面已穷尽 6 种
      const _exhaustive: never = type;
      return {
        ...base,
        durationTurns: 0,
        metadata: { _exhaustive },
      };
    }
  }
}
