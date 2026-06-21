/** 历史事件（189 剧本） */
import type { HistoricalEvent } from '@/types';

export const HISTORICAL_EVENTS: HistoricalEvent[] = [
  {
    id: 'taoyuan',
    name: '桃园结义',
    trigger: { year: 189, month: 1, factionId: 0, cityId: 2 },
    effect: {
      // 关张已在玩家势力，无需 add
      message: '桃园结义：刘备、关羽、张飞义结金兰',
      modifyGeneral: [
        { generalId: 1, field: 'loyalty', delta: 0 },  // 关已 100
        { generalId: 2, field: 'loyalty', delta: 0 },  // 张已 100
      ],
    },
    triggered: false,
  },
  {
    id: 'sangvisits',
    name: '三顾茅庐',
    trigger: { year: 208, month: 1, factionId: 0, cityId: 21 },
    effect: {
      addGenerals: [{ generalId: 7, cityId: 21 }],
      message: '三顾茅庐：诸葛亮加入',
    },
    triggered: false,
  },
  {
    id: 'chibi',
    name: '赤壁之战',
    trigger: { year: 208, month: 11 },
    effect: {
      modifyCity: [
        { cityId: 24, field: 'defense', delta: -20 },  // 江陵受创
      ],
      message: '赤壁之战：曹操大败',
    },
    triggered: false,
  },
];
