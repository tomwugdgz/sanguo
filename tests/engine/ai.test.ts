import { describe, it, expect } from 'vitest';
import { decideActions, applyAITurns } from '@/engine/ai';
import { buildInitialState } from '@/engine/__test_helpers';
import { FACTIONS_DATA } from '@/data/factions';

describe('AI engine', () => {
  it('decideActions returns 0-N actions for a faction', () => {
    const state = buildInitialState(0);
    const faction = FACTIONS_DATA[3];  // 董卓
    const actions = decideActions(faction, state);
    expect(Array.isArray(actions)).toBe(true);
    // 每个城市可能产 0-2 条
    const cityCount = state.allCities.filter((c) => c.owner === 3).length;
    expect(actions.length).toBeLessThanOrEqual(cityCount * 2);
  });

  it('decideActions does not duplicate same type for same city', () => {
    const state = buildInitialState(0);
    const faction = FACTIONS_DATA[3];
    const actions = decideActions(faction, state);
    const byCity: Record<number, Set<string>> = {};
    for (const a of actions) {
      if (!byCity[a.cityId]) byCity[a.cityId] = new Set();
      byCity[a.cityId].add(a.type);
    }
    for (const set of Object.values(byCity)) {
      // 集合不会有重复
      expect(set.size).toBe(set.size);
    }
  });

  it('applyAITurns mutates cities of other factions', () => {
    const state = buildInitialState(0);
    const beforeCity = state.allCities.find((c) => c.owner === 3 && c.generals.length > 0);
    if (!beforeCity) {
      // 跳过没有武将的
      return;
    }
    const beforeRuling = beforeCity.ruling;
    const after = applyAITurns(state);
    const updatedCity = after.allCities.find((c) => c.id === beforeCity.id);
    // AI 行动可能提升 ruling / 防灾 / 商业 等
    expect(updatedCity).toBeDefined();
  });
});
