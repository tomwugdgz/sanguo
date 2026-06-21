/** 7 势力颜色映射 (与 Tailwind / MUI 同步) */
export const FACTION_COLORS: Record<number, { main: string; secondary: string; bg: string }> = {
  0: { main: '#E74C3C', secondary: '#F1948A', bg: 'rgba(231,76,60,0.15)' },  // 蜀 - 朱红
  1: { main: '#2C3E50', secondary: '#5D6D7E', bg: 'rgba(44,62,80,0.15)' },  // 魏 - 深蓝
  2: { main: '#27AE60', secondary: '#82E0AA', bg: 'rgba(39,174,96,0.15)' },  // 吴 - 翠绿
  3: { main: '#8E44AD', secondary: '#BB8FCE', bg: 'rgba(142,68,173,0.15)' }, // 群雄(董卓) - 紫
  4: { main: '#F39C12', secondary: '#F8C471', bg: 'rgba(243,156,18,0.15)' }, // 群雄(袁绍) - 金黄
  5: { main: '#16A085', secondary: '#76D7C4', bg: 'rgba(22,160,133,0.15)' }, // 群雄(公孙瓒) - 青
  6: { main: '#D35400', secondary: '#E59866', bg: 'rgba(211,84,0,0.15)' },  // 群雄(刘璋) - 橙
};

export const FACTION_NAMES: Record<number, string> = {
  0: '蜀',
  1: '魏',
  2: '吴',
  3: '群雄',
  4: '群雄',
  5: '群雄',
  6: '群雄',
};
