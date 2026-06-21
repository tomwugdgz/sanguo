/**
 * 30 城市静态数据
 * 来源：sanguo.xlsx"城池数据"工作表 行 3-32（ID 0-29）
 * 坐标采用 SVG 视口 1600 x 900，按三国地理位置大致分布
 *
 * 数值规则：
 * - gold / land / commerce / ruling 直接取自 xlsx
 * - agriculture = round(land × 1.5)（xlsx 无此列，沿用"农业 ≈ 土地 × 1.5"经验公式）
 * - population = xlsx 值 × 100（霸王的大陆规则：人口显示值 = xlsx 值 × 100）
 * - rice = gold（霸王的大陆规则 gold ≈ rice）
 * - defense：汜水关 90、虎牢关 95；长安/洛阳 80；其余按地理位置 30-70
 * - disaster：默认 30；洛阳/长安 50；河内/陈留 45；小城 20-25
 * - treasure：默认 0；长安/洛阳 = 2（xlsx 99 宝石手镯对应 treasure=2）
 *
 * 武将归属（generals）从同 xlsx"城池数据"武将 1-12 列获取，引用
 * @/data/generals 中 general.id（包含 0-29 核心 + 30-123 xlsx 补充）。
 *
 * 注意：xlsx 中汉中、云南等被标记为"刘焉"，但历史上实际由张鲁/孟获控制；
 *       本数据严格按 xlsx 标 owner=7（刘焉），游戏逻辑不应基于 owner 区分
 *       真实控制者（见 LORDS.LIU_ZHANG=45 占位）。
 */

import type { City } from '@/types';

export const CITIES_DATA: City[] = [
  // 0 辽东 - 公孙瓒
  {
    id: 0, name: '辽东', owner: 2,
    x: 1300, y: 180, defense: 30,
    land: 29, commerce: 31, agriculture: 44, ruling: 68,
    disaster: 25, gold: 666, rice: 666,
    population: 2100, treasure: 0,
    generals: [40, 30],
  },
  // 1 幽州 - 刘虞
  {
    id: 1, name: '幽州', owner: 8,
    x: 1100, y: 200, defense: 40,
    land: 31, commerce: 32, agriculture: 47, ruling: 78,
    disaster: 30, gold: 666, rice: 666,
    population: 86000, treasure: 0,
    generals: [31, 33],
  },
  // 2 平原 - 刘备
  {
    id: 2, name: '平原', owner: 5,
    x: 900, y: 330, defense: 35,
    land: 33, commerce: 35, agriculture: 50, ruling: 70,
    disaster: 30, gold: 666, rice: 666,
    population: 18000, treasure: 0,
    generals: [0, 1, 2],
  },
  // 3 渤海 - 袁绍
  {
    id: 3, name: '渤海', owner: 13,
    x: 900, y: 250, defense: 50,
    land: 56, commerce: 50, agriculture: 84, ruling: 76,
    disaster: 35, gold: 666, rice: 666,
    population: 32000, treasure: 0,
    generals: [35, 34, 36, 37, 38, 39, 41],
  },
  // 4 冀州 - 韩馥
  {
    id: 4, name: '冀州', owner: 3,
    x: 800, y: 300, defense: 60,
    land: 78, commerce: 70, agriculture: 117, ruling: 69,
    disaster: 35, gold: 666, rice: 666,
    population: 89000, treasure: 0,
    generals: [42, 43, 44, 46, 47, 48, 49, 50, 51],
  },
  // 5 上党 - 张杨
  {
    id: 5, name: '上党', owner: 15,
    x: 750, y: 350, defense: 35,
    land: 12, commerce: 13, agriculture: 18, ruling: 61,
    disaster: 25, gold: 666, rice: 666,
    population: 25000, treasure: 0,
    generals: [52, 53],
  },
  // 6 凉州 - 马腾
  {
    id: 6, name: '凉州', owner: 9,
    x: 380, y: 360, defense: 40,
    land: 26, commerce: 21, agriculture: 39, ruling: 55,
    disaster: 25, gold: 666, rice: 666,
    population: 22000, treasure: 0,
    generals: [54, 55],
  },
  // 7 长安 - 董卓
  {
    id: 7, name: '长安', owner: 1,
    x: 620, y: 450, defense: 80,
    land: 999, commerce: 999, agriculture: 1499, ruling: 68,
    disaster: 50, gold: 2022, rice: 2022,
    population: 99900, treasure: 2,
    generals: [56, 57, 58, 59, 60, 61, 18, 62],
  },
  // 8 洛阳 - 董卓
  {
    id: 8, name: '洛阳', owner: 1,
    x: 780, y: 470, defense: 80,
    land: 2022, commerce: 2022, agriculture: 3033, ruling: 79,
    disaster: 50, gold: 2022, rice: 2022,
    population: 202200, treasure: 2,
    generals: [32, 63, 64, 65, 66, 67, 68, 69, 70],
  },
  // 9 天水 - 马腾
  {
    id: 9, name: '天水', owner: 9,
    x: 550, y: 400, defense: 35,
    land: 21, commerce: 26, agriculture: 32, ruling: 60,
    disaster: 25, gold: 666, rice: 666,
    population: 35000, treasure: 0,
    generals: [71, 72],
  },
  // 10 徐州 - 陶谦
  {
    id: 10, name: '徐州', owner: 11,
    x: 1100, y: 500, defense: 55,
    land: 93, commerce: 96, agriculture: 140, ruling: 81,
    disaster: 35, gold: 666, rice: 666,
    population: 59000, treasure: 0,
    generals: [73, 74],
  },
  // 11 河内 - 王匡
  {
    id: 11, name: '河内', owner: 12,
    x: 800, y: 400, defense: 50,
    land: 62, commerce: 61, agriculture: 93, ruling: 71,
    disaster: 45, gold: 666, rice: 666,
    population: 38000, treasure: 0,
    generals: [75, 76, 77, 78, 79],
  },
  // 12 汜水关 - 董卓（关隘）
  {
    id: 12, name: '汜水关', owner: 1,
    x: 820, y: 500, defense: 90,
    land: 10, commerce: 12, agriculture: 15, ruling: 98,
    disaster: 20, gold: 666, rice: 666,
    population: 16000, treasure: 0,
    generals: [80, 81],
  },
  // 13 虎牢关 - 董卓（关隘）
  {
    id: 13, name: '虎牢关', owner: 1,
    x: 870, y: 470, defense: 95,
    land: 12, commerce: 13, agriculture: 18, ruling: 99,
    disaster: 20, gold: 666, rice: 666,
    population: 15000, treasure: 0,
    generals: [82, 83, 84],
  },
  // 14 陈留 - 曹操
  {
    id: 14, name: '陈留', owner: 0,
    x: 900, y: 500, defense: 60,
    land: 63, commerce: 68, agriculture: 95, ruling: 86,
    disaster: 45, gold: 666, rice: 666,
    population: 59000, treasure: 0,
    generals: [10, 119, 120, 12, 11, 13, 14, 121, 122, 123],
  },
  // 15 北海 - 孔融
  {
    id: 15, name: '北海', owner: 4,
    x: 1050, y: 400, defense: 50,
    land: 58, commerce: 59, agriculture: 87, ruling: 81,
    disaster: 30, gold: 666, rice: 666,
    population: 42000, treasure: 0,
    generals: [85, 86, 87, 88],
  },
  // 16 建业 - 孙坚
  {
    id: 16, name: '建业', owner: 10,
    x: 1300, y: 580, defense: 55,
    land: 55, commerce: 57, agriculture: 83, ruling: 72,
    disaster: 30, gold: 666, rice: 666,
    population: 39000, treasure: 0,
    generals: [29, 20, 89],
  },
  // 17 吴郡 - 孙坚
  {
    id: 17, name: '吴郡', owner: 10,
    x: 1380, y: 620, defense: 50,
    land: 51, commerce: 55, agriculture: 77, ruling: 80,
    disaster: 30, gold: 666, rice: 666,
    population: 31000, treasure: 0,
    generals: [90, 91, 92],
  },
  // 18 庐江 - 孙坚
  {
    id: 18, name: '庐江', owner: 10,
    x: 1220, y: 580, defense: 45,
    land: 56, commerce: 51, agriculture: 84, ruling: 77,
    disaster: 30, gold: 666, rice: 666,
    population: 32000, treasure: 0,
    generals: [93, 94],
  },
  // 19 长沙 - 刘表
  {
    id: 19, name: '长沙', owner: 6,
    x: 960, y: 720, defense: 50,
    land: 53, commerce: 52, agriculture: 80, ruling: 69,
    disaster: 30, gold: 666, rice: 666,
    population: 40000, treasure: 0,
    generals: [5, 95],
  },
  // 20 淮南 - 袁术
  {
    id: 20, name: '淮南', owner: 14,
    x: 1100, y: 640, defense: 55,
    land: 84, commerce: 86, agriculture: 126, ruling: 73,
    disaster: 35, gold: 666, rice: 666,
    population: 78000, treasure: 0,
    generals: [96, 97, 98, 99, 100, 101, 102],
  },
  // 21 襄阳 - 刘表
  {
    id: 21, name: '襄阳', owner: 6,
    x: 800, y: 620, defense: 65,
    land: 93, commerce: 91, agriculture: 140, ruling: 90,
    disaster: 35, gold: 666, rice: 666,
    population: 92000, treasure: 0,
    generals: [103, 104],
  },
  // 22 衡阳 - 刘表
  {
    id: 22, name: '衡阳', owner: 6,
    x: 900, y: 740, defense: 50,
    land: 59, commerce: 69, agriculture: 89, ruling: 78,
    disaster: 30, gold: 666, rice: 666,
    population: 52000, treasure: 0,
    generals: [105, 106],
  },
  // 23 桂阳 - 孙坚
  {
    id: 23, name: '桂阳', owner: 10,
    x: 990, y: 790, defense: 45,
    land: 61, commerce: 67, agriculture: 92, ruling: 70,
    disaster: 30, gold: 666, rice: 666,
    population: 65000, treasure: 0,
    generals: [26, 107, 27],
  },
  // 24 江夏 - 刘表
  {
    id: 24, name: '江夏', owner: 6,
    x: 950, y: 640, defense: 50,
    land: 66, commerce: 62, agriculture: 99, ruling: 73,
    disaster: 30, gold: 666, rice: 666,
    population: 73000, treasure: 0,
    generals: [108, 109],
  },
  // 25 汉中 - 刘焉（按 xlsx 标 owner=7）
  {
    id: 25, name: '汉中', owner: 7,
    x: 550, y: 560, defense: 55,
    land: 62, commerce: 59, agriculture: 93, ruling: 86,
    disaster: 30, gold: 666, rice: 666,
    population: 32000, treasure: 0,
    generals: [110, 111],
  },
  // 26 成都 - 刘焉
  {
    id: 26, name: '成都', owner: 7,
    x: 500, y: 680, defense: 70,
    land: 69, commerce: 72, agriculture: 104, ruling: 95,
    disaster: 30, gold: 666, rice: 666,
    population: 59000, treasure: 0,
    generals: [45, 112, 113],
  },
  // 27 涪陵 - 刘焉
  {
    id: 27, name: '涪陵', owner: 7,
    x: 620, y: 720, defense: 50,
    land: 62, commerce: 68, agriculture: 93, ruling: 79,
    disaster: 30, gold: 666, rice: 666,
    population: 39000, treasure: 0,
    generals: [114, 115],
  },
  // 28 云南 - 刘焉（按 xlsx 标 owner=7）
  {
    id: 28, name: '云南', owner: 7,
    x: 420, y: 780, defense: 40,
    land: 13, commerce: 19, agriculture: 20, ruling: 52,
    disaster: 25, gold: 666, rice: 666,
    population: 23000, treasure: 0,
    generals: [116, 117],
  },
  // 29 蜀郡 - 刘焉
  {
    id: 29, name: '蜀郡', owner: 7,
    x: 450, y: 720, defense: 55,
    land: 59, commerce: 56, agriculture: 89, ruling: 76,
    disaster: 30, gold: 666, rice: 666,
    population: 45000, treasure: 0,
    generals: [118, 9],
  },
];

/** 城市 ID 字典（便于查询） */
export const CITY_BY_ID: Record<number, City> = CITIES_DATA.reduce(
  (acc, c) => ({ ...acc, [c.id]: c }),
  {} as Record<number, City>,
);

/**
 * 城市相邻关系（按地理+霸王的大陆真实连接规则）
 * 关键连通性约束：
 * - 虎牢关(13)/汜水关(12) 夹 洛阳(8)，控中原通道
 * - 幽州(1)-辽东(0) 北方相连
 * - 汉中(25)-成都(26)-蜀郡(29) 蜀道相连
 * - 襄阳(21)-江夏(24)-长沙(19) 荆州核心相连
 * - 长安(7)-河内(11) 关中通道
 */
export const CITY_ADJACENCY: Record<number, number[]> = {
  0: [1],                       // 辽东-幽州
  1: [0, 3, 2],                 // 幽州-辽东-渤海-平原
  2: [1, 3, 4],                 // 平原-幽州-渤海-冀州
  3: [1, 2, 4, 5],              // 渤海-幽州-平原-冀州-上党
  4: [2, 3, 5, 11],             // 冀州-平原-渤海-上党-河内
  5: [3, 4, 11],                // 上党-渤海-冀州-河内
  6: [9],                       // 凉州-天水
  7: [8, 11],                   // 长安-洛阳-河内（关中通道）
  8: [7, 12, 13, 14],           // 洛阳-长安-汜水关-虎牢关-陈留
  9: [6],                       // 天水-凉州
  10: [15, 16, 18],             // 徐州-北海-建业-庐江
  11: [4, 5, 7, 8, 14],         // 河内-冀州-上党-长安-洛阳-陈留
  12: [8, 13],                  // 汜水关-洛阳-虎牢关
  13: [8, 12, 14],              // 虎牢关-洛阳-汜水关-陈留
  14: [8, 11, 13, 10, 20],      // 陈留-洛阳-河内-虎牢关-徐州-淮南
  15: [10],                     // 北海-徐州
  16: [17, 18],                 // 建业-吴郡-庐江
  17: [16],                     // 吴郡-建业
  18: [16, 20],                 // 庐江-建业-淮南
  19: [22, 24],                 // 长沙-衡阳-江夏
  20: [14, 18, 21],             // 淮南-陈留-庐江-襄阳
  21: [20, 24, 25],             // 襄阳-淮南-江夏-汉中
  22: [19, 23],                 // 衡阳-长沙-桂阳
  23: [22, 19],                 // 桂阳-衡阳-长沙
  24: [19, 21, 23],             // 江夏-长沙-襄阳-桂阳
  25: [21, 26, 29],             // 汉中-襄阳-成都-蜀郡
  26: [25, 27, 29],             // 成都-汉中-涪陵-蜀郡
  27: [26, 28],                 // 涪陵-成都-云南
  28: [27],                     // 云南-涪陵
  29: [25, 26],                 // 蜀郡-汉中-成都
};

/** 获取指定城市的相邻城市 id 列表 */
export function getAdjacentCities(cityId: number): number[] {
  return CITY_ADJACENCY[cityId] ?? [];
}