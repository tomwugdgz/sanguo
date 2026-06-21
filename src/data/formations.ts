/** 4 种基础阵型（P0 简化） */
import type { Formation } from '@/types';

export const FORMATIONS: Formation[] = [
  { id: 0, name: '鱼鳞', attackBonus: 5, defenseBonus: 5, troopType: 'plain', description: '平衡阵型，攻守兼备' },
  { id: 1, name: '锋矢', attackBonus: 15, defenseBonus: -10, troopType: 'plain', description: '突击特化阵型' },
  { id: 2, name: '雁行', attackBonus: 0, defenseBonus: 5, troopType: 'water', description: '远程攻击阵型' },
  { id: 3, name: '方圆', attackBonus: -10, defenseBonus: 15, troopType: 'plain', description: '防御特化阵型' },
];

export function getFormation(id: number | undefined): Formation | null {
  if (id === undefined) return null;
  return FORMATIONS.find((f) => f.id === id) ?? null;
}
