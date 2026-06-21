/** 登用公式 (PRD §6.4) */
import type { General, Faction, Result } from '@/types';
import { clamp } from '@/utils/format';

/** 计算登用基础率 */
export function calcRecruitRate(
  executor: General,
  target: General,
  executorFaction: Faction,
): { rate: number; breakdown: { base: number; loyalty: number; compatibility: number } } {
  // 基础率 = 50 + (执行者德 - 目标德) × 0.5
  const base = 50 + (executor.charm - target.charm) * 0.5;
  // 忠诚修正 = (100 - 目标忠) × 0.3
  const loyalty = (100 - target.loyalty) * 0.3;
  // 相性修正 = ±20
  // 君主相性 vs 武将相性，越接近越高
  const diff = Math.abs(executorFaction.lord - target.compatibility);
  const compatibility = 20 - (diff / 255) * 40;  // [-20, +20]
  const rate = clamp(base + loyalty + compatibility, 0, 100);
  return { rate, breakdown: { base, loyalty, compatibility } };
}

/** 尝试登用 */
export function tryRecruit(
  executor: General,
  target: General,
  executorFaction: Faction,
): Result<{ rate: number; success: boolean }> {
  if (target.status === 'serve') {
    return { ok: false, reason: '该武将已仕官，不可登用' };
  }
  if (target.status === 'dead') {
    return { ok: false, reason: '该武将已阵亡' };
  }
  if (target.cityId === null && target.status === 'wild') {
    // 在野武将可登用
  }

  const { rate } = calcRecruitRate(executor, target, executorFaction);
  const roll = Math.random() * 100;
  const success = roll < rate;
  return { ok: true, value: { rate, success } };
}

/** 武将升级：level * 100 经验阈值 */
export function checkLevelUp(general: General): General {
  let { level, exp, strength } = general;
  let threshold = level * 100;
  while (exp >= threshold && level < 8) {
    exp -= threshold;
    level += 1;
    strength = Math.min(99, strength + 1);
    threshold = level * 100;
  }
  return { ...general, level, exp, strength };
}
