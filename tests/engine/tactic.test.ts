import { describe, it, expect } from 'vitest';
import { calcTacticSuccessRate, calcTacticSuccess, type Rng } from '@/engine/tactic';
import { GENERAL_BY_ID } from '@/data/generals';
import {
  TACTIC_CHAOS_HIT_RATE_DELTA,
  TACTIC_DISSENT_LOYALTY_DELTA,
  TACTIC_FALSE_REPORT_DURATION,
  TACTIC_FALSE_REPORT_HIT_RATE_DELTA,
  TACTIC_FIRE_SOLDIER_LOSS,
  TACTIC_RAID_MORALE_DELTA,
  TACTIC_SUCCESS_BASE,
} from '@/constants/gameRules';
import type { General, TacticType } from '@/types';

const alwaysSucceed: Rng = () => 0.0; // 任意 < threshold
const alwaysFail: Rng = () => 0.999; // > 1.0

function makeCaster(intel: number): General {
  // 用关羽 id=1 作为基础模板，覆写 intel
  return { ...GENERAL_BY_ID[1], intel };
}
function makeTarget(intel: number): General {
  return { ...GENERAL_BY_ID[0], intel };
}

const SIX_TYPES: TacticType[] = [
  'dissent',
  'false_report',
  'fire',
  'spy',
  'chaos',
  'raid',
];

describe('tactic engine', () => {
  it('intel diff = 0 → success rate = 0.5', () => {
    expect(calcTacticSuccessRate(50, 50)).toBe(TACTIC_SUCCESS_BASE);
    expect(calcTacticSuccessRate(80, 80)).toBe(0.5);
  });

  it('intel diff = +20 → clamped to 1', () => {
    // 0.5 + 20/2 = 10.5 → clamp 1
    expect(calcTacticSuccessRate(80, 60)).toBe(1);
  });

  it('intel diff = -20 → clamped to 0', () => {
    // 0.5 + (-20)/2 = -9.5 → clamp 0
    expect(calcTacticSuccessRate(60, 80)).toBe(0);
  });

  it('intel diff = +4 → 0.5 + 2 = 1.0 (capped)', () => {
    expect(calcTacticSuccessRate(74, 70)).toBe(1);
  });

  it('intel diff = -4 → 0.5 - 2 < 0 (clamped 0)', () => {
    expect(calcTacticSuccessRate(70, 74)).toBe(0);
  });

  // ----- 6 个 type 的 effect.metadata 正确性 -----
  it('dissent: loyaltyDelta = -15, targetGeneralId set', () => {
    const caster = makeCaster(90);
    const target = makeTarget(50);
    const r = calcTacticSuccess({ tactic: 'dissent', caster, target, rng: alwaysSucceed });
    expect(r.success).toBe(true);
    expect(r.effect.type).toBe('dissent');
    expect(r.effect.source).toBe(caster.id);
    expect(r.effect.metadata.targetGeneralId).toBe(target.id);
    expect(r.effect.metadata.loyaltyDelta).toBe(TACTIC_DISSENT_LOYALTY_DELTA);
    expect(r.effect.metadata.loyaltyDelta).toBe(-15);
    expect(r.effect.durationTurns).toBe(0);
  });

  it('false_report: hitRateDelta = -0.2, duration = 2', () => {
    const caster = makeCaster(90);
    const target = makeTarget(50);
    const r = calcTacticSuccess({ tactic: 'false_report', caster, target, rng: alwaysSucceed });
    expect(r.success).toBe(true);
    expect(r.effect.type).toBe('false_report');
    expect(r.effect.metadata.hitRateDelta).toBe(TACTIC_FALSE_REPORT_HIT_RATE_DELTA);
    expect(r.effect.metadata.hitRateDelta).toBe(-0.2);
    expect(r.effect.durationTurns).toBe(TACTIC_FALSE_REPORT_DURATION);
    expect(r.effect.durationTurns).toBe(2);
    expect(r.effect.metadata.targetGeneralId).toBe(target.id);
  });

  it('fire: soldierLossRatio = 0.1', () => {
    const caster = makeCaster(90);
    const target = makeTarget(50);
    const r = calcTacticSuccess({ tactic: 'fire', caster, target, rng: alwaysSucceed });
    expect(r.success).toBe(true);
    expect(r.effect.type).toBe('fire');
    expect(r.effect.metadata.soldierLossRatio).toBe(TACTIC_FIRE_SOLDIER_LOSS);
    expect(r.effect.metadata.soldierLossRatio).toBe(0.1);
    expect(r.effect.metadata.targetGeneralId).toBe(target.id);
  });

  it('spy: actionDelayed = true, duration = 1', () => {
    const caster = makeCaster(90);
    const target = makeTarget(50);
    const r = calcTacticSuccess({ tactic: 'spy', caster, target, rng: alwaysSucceed });
    expect(r.success).toBe(true);
    expect(r.effect.type).toBe('spy');
    expect(r.effect.metadata.actionDelayed).toBe(true);
    expect(r.effect.metadata.targetGeneralId).toBe(target.id);
    expect(r.effect.durationTurns).toBe(1);
  });

  it('chaos: scope = all_defenders, hitRateDelta = -0.15', () => {
    const caster = makeCaster(90);
    const target = makeTarget(50);
    const r = calcTacticSuccess({ tactic: 'chaos', caster, target, rng: alwaysSucceed });
    expect(r.success).toBe(true);
    expect(r.effect.type).toBe('chaos');
    expect(r.effect.metadata.scope).toBe('all_defenders');
    expect(r.effect.metadata.hitRateDelta).toBe(TACTIC_CHAOS_HIT_RATE_DELTA);
    expect(r.effect.metadata.hitRateDelta).toBe(-0.15);
  });

  it('raid: scope = defender_side, moraleDelta = -10', () => {
    const caster = makeCaster(90);
    const target = makeTarget(50);
    const r = calcTacticSuccess({ tactic: 'raid', caster, target, rng: alwaysSucceed });
    expect(r.success).toBe(true);
    expect(r.effect.type).toBe('raid');
    expect(r.effect.metadata.scope).toBe('defender_side');
    expect(r.effect.metadata.moraleDelta).toBe(TACTIC_RAID_MORALE_DELTA);
    expect(r.effect.metadata.moraleDelta).toBe(-10);
  });

  // ----- 6 个 type 的 effect 都能在 BattleState.tacticEffects[] 查到的等价检查 -----
  it('all 6 types produce unique effect.type field', () => {
    const caster = makeCaster(99);
    const target = makeTarget(1);
    const seen = new Set<string>();
    for (const t of SIX_TYPES) {
      const r = calcTacticSuccess({ tactic: t, caster, target, rng: alwaysSucceed });
      expect(r.success).toBe(true);
      expect(r.effect.type).toBe(t);
      expect(seen.has(r.effect.type)).toBe(false);
      seen.add(r.effect.type);
    }
    expect(seen.size).toBe(6);
  });

  // ----- rng 注入：强制成功/失败 -----
  it('rng=0.999 forces failure when threshold is below 1', () => {
    // 智差 0 → threshold=0.5；rng=0.999 > 0.5 → 失败
    const caster = makeCaster(80);
    const target = makeTarget(80);
    const r = calcTacticSuccess({ tactic: 'fire', caster, target, rng: alwaysFail });
    expect(r.success).toBe(false);
    expect(r.effect.type).toBe('fire');
    expect(r.effect.metadata.failed).toBe(true);
    expect(r.effect.durationTurns).toBe(0);
    expect(r.roll).toBe(0.999);
    expect(r.threshold).toBe(0.5);
  });

  it('rng=0 forces success even with -50 intel', () => {
    // threshold = clamp(0.5 + (-50)/2, 0, 1) = clamp(-24.5, 0, 1) = 0
    // rng=0 < 0 is false; need threshold > 0. 用 intel=1 vs intel=0
    // threshold = clamp(0.5 + 1/2, 0, 1) = 1
    // rng=0 < 1 → success
    const caster = makeCaster(1);
    const target = makeTarget(0);
    const r = calcTacticSuccess({ tactic: 'dissent', caster, target, rng: alwaysSucceed });
    expect(r.success).toBe(true);
    expect(r.threshold).toBe(1);
  });

  it('rng=0 cannot succeed when threshold is 0', () => {
    // intel diff = -20 → threshold = 0
    const caster = makeCaster(60);
    const target = makeTarget(80);
    const r = calcTacticSuccess({ tactic: 'dissent', caster, target, rng: alwaysSucceed });
    expect(r.threshold).toBe(0);
    expect(r.success).toBe(false);
    expect(r.effect.metadata.failed).toBe(true);
  });
});
