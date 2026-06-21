import { describe, it, expect } from 'vitest';
import { calcEffectiveStrength, calcDamage, simulateOneRound, retreat } from '@/engine/combat';
import { buildInitialState } from '@/engine/__test_helpers';
import { GENERAL_BY_ID } from '@/data/generals';
import type { BattleState } from '@/types';

describe('Combat engine', () => {
  it('calcEffectiveStrength returns positive value', () => {
    const g = GENERAL_BY_ID[0];  // 刘备
    const v = calcEffectiveStrength(g);
    expect(v).toBeGreaterThan(0);
  });

  it('calcEffectiveStrength scales with strength attribute', () => {
    // 关羽 (STR 97) > 刘备 (STR 71)
    const g1 = GENERAL_BY_ID[0];
    const g2 = GENERAL_BY_ID[1];
    const samples: number[] = [];
    for (let i = 0; i < 100; i++) {
      samples.push(calcEffectiveStrength(g2) - calcEffectiveStrength(g1));
    }
    const avg = samples.reduce((s, x) => s + x, 0) / samples.length;
    expect(avg).toBeGreaterThan(0);
  });

  it('calcDamage returns non-negative number', () => {
    const a = GENERAL_BY_ID[1];  // 关羽
    const d = GENERAL_BY_ID[2];  // 张飞
    const result = calcDamage(a, d, 100, 100);
    expect(result.damage).toBeGreaterThanOrEqual(0);
  });

  it('simulateOneRound advances turn', () => {
    const state: BattleState = {
      attacker: {
        factionId: 0, cityId: 2,
        generals: [
          { generalId: 1, body: 97, soldiers: 2000 },
          { generalId: 2, body: 99, soldiers: 2000 },
        ],
        morale: 100,
      },
      defender: {
        factionId: 3, cityId: 9,
        generals: [
          { generalId: 0, body: 78, soldiers: 1500 },
        ],
        morale: 100,
      },
      turn: 0,
      log: [],
      status: 'ongoing',
      isAutoPlay: false,
    };
    const next = simulateOneRound(state);
    expect(next.turn).toBe(1);
    expect(next.log.length).toBeGreaterThan(0);
  });

  it('simulateOneRound concludes battle within 20 rounds', () => {
    const state: BattleState = {
      attacker: {
        factionId: 0, cityId: 2,
        generals: [{ generalId: 1, body: 97, soldiers: 2000 }],
        morale: 100,
      },
      defender: {
        factionId: 3, cityId: 9,
        generals: [{ generalId: 0, body: 78, soldiers: 200 }],
        morale: 100,
      },
      turn: 0,
      log: [],
      status: 'ongoing',
      isAutoPlay: false,
    };
    let s = state;
    for (let i = 0; i < 25; i++) {
      if (s.status !== 'ongoing') break;
      s = simulateOneRound(s);
    }
    expect(['attackerWin', 'defenderWin']).toContain(s.status);
    expect(s.turn).toBeLessThanOrEqual(20);
  });

  it('retreat reduces attacker soldiers by 50%', () => {
    const state: BattleState = {
      attacker: {
        factionId: 0, cityId: 2,
        generals: [{ generalId: 1, body: 97, soldiers: 2000 }],
        morale: 100,
      },
      defender: {
        factionId: 3, cityId: 9,
        generals: [{ generalId: 0, body: 78, soldiers: 1000 }],
        morale: 100,
      },
      turn: 0,
      log: [],
      status: 'ongoing',
      isAutoPlay: false,
    };
    const r = retreat(state);
    expect(r.status).toBe('retreat');
    expect(r.attacker.generals[0].soldiers).toBe(1000);  // 50% of 2000
  });
});
