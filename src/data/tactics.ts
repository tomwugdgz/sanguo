/** 6 种基础计策 */
import type { Tactic } from '@/types';

export const TACTICS: Tactic[] = [
  { id: 0, name: '火计', baseSuccessRate: 80, cost: 100, effect: { type: 'fire', damage: 0.2 }, description: '敌方兵力-20%' },
  { id: 1, name: '虚兵', baseSuccessRate: 75, cost: 80, effect: { type: 'disrupt', attackReduce: 0.3 }, description: '敌方攻击-30%一回合' },
  { id: 2, name: '要击', baseSuccessRate: 65, cost: 60, effect: { type: 'snipe', singleTargetDamage: 100 }, description: '对单一武将造成 100 伤害' },
  { id: 3, name: '落石', baseSuccessRate: 75, cost: 80, effect: { type: 'rock', damage: 0.25 }, description: '山地专用，敌方兵力-25%' },
  { id: 4, name: '乱水', baseSuccessRate: 70, cost: 80, effect: { type: 'flood', damage: 0.2 }, description: '水上专用，敌方兵力-20%' },
  { id: 5, name: '笼络', baseSuccessRate: 40, cost: 50, effect: { type: 'bribe', loyaltyReduce: 20 }, description: '敌方武将忠诚-20' },
];

export function getTactic(id: number | undefined): Tactic | null {
  if (id === undefined) return null;
  return TACTICS.find((t) => t.id === id) ?? null;
}
