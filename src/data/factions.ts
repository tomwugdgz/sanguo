/**
 * 势力 + 君主 ID 映射
 *
 * 设计要点：
 * - `Faction` 是上层势力概念（蜀/魏/吴/群雄...），id 0-6。
 * - `FACTION_IDS` 是 xlsx"城池数据"君主 ID（16 君主），id 0-15，
 *   用于 `City.owner` 字段（详见 cities.ts 注释）。
 * - 两者语义独立：同一势力可包含多个君主（例：群雄(董) faction 3 下，
 *   长安/洛阳/汜水关/虎牢关 owner=1 董卓）。
 *
 * 注：capital 字段已对齐新版 cities.ts（30 城 ID 0-29）。
 */

import type { Faction } from '@/types';
import { LORDS } from './generals';

/**
 * 君主 ID 映射（用于 City.owner）
 * 与 sanguo.xlsx"城池数据"列 3 十六进制字符串对应
 */
export const FACTION_IDS = {
  CAO_CAO: 0,        // 曹操  -> 陈留
  DONG_ZHUO: 1,      // 董卓  -> 长安/洛阳/汜水关/虎牢关
  GONG_SUN_ZAN: 2,   // 公孙瓒 -> 辽东
  HAN_FU: 3,         // 韩馥  -> 冀州
  KONG_RONG: 4,      // 孔融  -> 北海
  LIU_BEI: 5,        // 刘备  -> 平原
  LIU_BIAO: 6,       // 刘表  -> 襄阳/长沙/衡阳/江夏
  LIU_YAN: 7,        // 刘焉  -> 汉中/成都/涪陵/云南/蜀郡 (xlsx 标注)
  LIU_YU: 8,         // 刘虞  -> 幽州
  MA_TENG: 9,        // 马腾  -> 凉州/天水
  SUN_JIAN: 10,      // 孙坚  -> 建业/吴郡/庐江/桂阳
  TAO_QIAN: 11,      // 陶谦  -> 徐州
  WANG_KUANG: 12,    // 王匡  -> 河内
  YUAN_SHAO: 13,     // 袁绍  -> 渤海
  YUAN_SHU: 14,      // 袁术  -> 淮南
  ZHANG_YANG: 15,    // 张杨  -> 上党
} as const;

/** 君主名 -> FACTION_IDS 数值 */
export const FACTION_ID_BY_LORD_NAME: Record<string, number> = {
  曹操: FACTION_IDS.CAO_CAO,
  董卓: FACTION_IDS.DONG_ZHUO,
  公孙瓒: FACTION_IDS.GONG_SUN_ZAN,
  韩馥: FACTION_IDS.HAN_FU,
  孔融: FACTION_IDS.KONG_RONG,
  刘备: FACTION_IDS.LIU_BEI,
  刘表: FACTION_IDS.LIU_BIAO,
  刘焉: FACTION_IDS.LIU_YAN,
  刘虞: FACTION_IDS.LIU_YU,
  马腾: FACTION_IDS.MA_TENG,
  孙坚: FACTION_IDS.SUN_JIAN,
  陶谦: FACTION_IDS.TAO_QIAN,
  王匡: FACTION_IDS.WANG_KUANG,
  袁绍: FACTION_IDS.YUAN_SHAO,
  袁术: FACTION_IDS.YUAN_SHU,
  张杨: FACTION_IDS.ZHANG_YANG,
};

export const FACTIONS_DATA: Faction[] = [
  { id: 0, name: '蜀',       lord: LORDS.LIU_BEI,      color: '#E74C3C', capital: 2,  isPlayer: false },   // 桃园结义+刘备入平原
  { id: 1, name: '魏',       lord: LORDS.CAO_CAO,      color: '#2C3E50', capital: 14, isPlayer: false },   // 陈留
  { id: 2, name: '吴',       lord: LORDS.SUN_CE,       color: '#27AE60', capital: 16, isPlayer: false },   // 建业
  { id: 3, name: '群雄(董)', lord: LORDS.DONG_ZHUO,    color: '#8E44AD', capital: 8,  isPlayer: false },   // 洛阳
  { id: 4, name: '群雄(袁)', lord: LORDS.YUAN_SHAO,    color: '#F39C12', capital: 3,  isPlayer: false },   // 渤海
  { id: 5, name: '群雄(公)', lord: LORDS.GONG_SUN_ZAN, color: '#16A085', capital: 0,  isPlayer: false },   // 辽东
  { id: 6, name: '群雄(刘)', lord: LORDS.LIU_ZHANG,    color: '#D35400', capital: 26, isPlayer: false },   // 成都
];