/** 数字格式化 */
export function formatNumber(n: number): string {
  if (n === undefined || n === null || Number.isNaN(n)) return '0';
  return Math.floor(n).toLocaleString('zh-CN');
}

/** 范围限制 */
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** 时间格式化 */
export function formatYearMonth(year: number, month: number): string {
  return `${year}年 ${month}月`;
}

/** 武五维辅助 */
export function statLabel(stat: 'body' | 'strength' | 'intel' | 'charm' | 'loyalty'): string {
  return { body: '体', strength: '武', intel: '智', charm: '德', loyalty: '忠' }[stat];
}

/** 计算人口增长（与德相关） */
export function calcPopulationGrowth(charm: number): number {
  // PRD §4.3: 德 99 ≈ 2300
  // 简化: charm * 23 + 23
  return Math.floor(charm * 23 + 23);
}

/** 概率（0-1） */
export function prob(p: number): boolean {
  return Math.random() < p;
}

/** 深拷贝 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}
