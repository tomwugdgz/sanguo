/** 22 装备：11 武器 + 8 防具 + 3 书籍
 * 来源：主开发文档 §3
 */

import type { Weapon, Armor, Book } from '@/types';

export const WEAPONS: Weapon[] = [
  { id: 0, name: '无', attackBonus: 0, price: 0 },
  { id: 1, name: '短剑', attackBonus: 2, price: 100 },
  { id: 2, name: '长剑', attackBonus: 4, price: 200 },
  { id: 3, name: '钢剑', attackBonus: 8, price: 500 },
  { id: 4, name: '戟', attackBonus: 12, price: 1000 },
  { id: 5, name: '矛', attackBonus: 16, price: 2000 },
  { id: 6, name: '弓', attackBonus: 20, price: 4000 },
  { id: 7, name: '蛇矛', attackBonus: 24, price: 8000 },
  { id: 8, name: '偃月刀', attackBonus: 28, price: 12000 },
  { id: 9, name: '青釭剑', attackBonus: 32, price: 20000 },
  { id: 10, name: '倚天剑', attackBonus: 36, price: 30000 },
  { id: 11, name: '七星剑', attackBonus: 40, price: 50000 },
];

export const ARMORS: Armor[] = [
  { id: 0, name: '无', defenseBonus: 0, price: 0 },
  { id: 1, name: '纶巾', defenseBonus: 2, price: 50 },
  { id: 2, name: '笼手', defenseBonus: 3, price: 80 },
  { id: 3, name: '兜', defenseBonus: 5, price: 100 },
  { id: 4, name: '硬皮', defenseBonus: 7, price: 150 },
  { id: 5, name: '鹤氅', defenseBonus: 8, price: 200 },
  { id: 6, name: '甲胄', defenseBonus: 10, price: 250 },
  { id: 7, name: '圣者之衣', defenseBonus: 11, price: 350 },
  { id: 8, name: '龙鳞之铠', defenseBonus: 12, price: 0 },  // 特殊事件
];

export const BOOKS: Book[] = [
  { id: 0, name: '无', intelBonus: 0, price: 0 },
  { id: 1, name: '孟德新书', intelBonus: 10, price: 5000 },
  { id: 2, name: '孙子兵法', intelBonus: 20, price: 10000 },
  { id: 3, name: '太平要术', intelBonus: 30, price: 30000 },
];

export const ALL_WEAPONS = WEAPONS;
export const ALL_ARMORS = ARMORS;
export const ALL_BOOKS = BOOKS;

export function getWeapon(id: number | null): Weapon | null {
  if (id === null) return null;
  return WEAPONS.find((w) => w.id === id) ?? null;
}

export function getArmor(id: number | null): Armor | null {
  if (id === null) return null;
  return ARMORS.find((a) => a.id === id) ?? null;
}

export function getBook(id: number | null): Book | null {
  if (id === null) return null;
  return BOOKS.find((b) => b.id === id) ?? null;
}
