/** 剧本元数据 */
import type { HistoricalEvent } from '@/types';

/** 189 董卓之乱剧本 */
export const SCENARIOS = {
  /** 189 剧本 */
  S189: {
    id: 's189',
    name: '189 董卓之乱',
    description: '公元 189 年，董卓乱政，群雄并起',
    startYear: 189,
    startMonth: 1,
    playerFactions: [0, 1, 2, 3, 4, 5, 6],
    startScenario: true,
  },
} as const;

export type ScenarioId = keyof typeof SCENARIOS;

/** 默认剧本 */
export const DEFAULT_SCENARIO = SCENARIOS.S189;
