import { describe, it, expect } from 'vitest';
import { calcRecruitRate, tryRecruit, checkLevelUp } from '@/engine/recruit';
import { GENERAL_BY_ID } from '@/data/generals';
import { FACTIONS_DATA } from '@/data/factions';

describe('Recruit engine', () => {
  it('calcRecruitRate returns 0-100', () => {
    const ex = GENERAL_BY_ID[0];  // 刘备
    const target = { ...GENERAL_BY_ID[1], status: 'wild' as const, loyalty: 50 };
    const faction = FACTIONS_DATA[0];
    const { rate } = calcRecruitRate(ex, target, faction);
    expect(rate).toBeGreaterThanOrEqual(0);
    expect(rate).toBeLessThanOrEqual(100);
  });

  it('higher charm difference increases rate', () => {
    const ex = GENERAL_BY_ID[0];  // 刘备德99
    const highCharm = { ...GENERAL_BY_ID[1], charm: 30, status: 'wild' as const, loyalty: 50 };
    const lowCharm = { ...GENERAL_BY_ID[1], charm: 90, status: 'wild' as const, loyalty: 50 };
    const faction = FACTIONS_DATA[0];
    const r1 = calcRecruitRate(ex, highCharm, faction);
    const r2 = calcRecruitRate(ex, lowCharm, faction);
    expect(r1.rate).toBeGreaterThan(r2.rate);
  });

  it('tryRecruit rejects dead target', () => {
    const ex = GENERAL_BY_ID[0];
    const dead = { ...GENERAL_BY_ID[1], status: 'dead' as const };
    const faction = FACTIONS_DATA[0];
    const result = tryRecruit(ex, dead, faction);
    expect(result.ok).toBe(false);
  });

  it('checkLevelUp levels up at level*100 exp', () => {
    const g = { ...GENERAL_BY_ID[0], level: 1, exp: 100 };  // 阈值 = 1*100
    const next = checkLevelUp(g);
    expect(next.level).toBe(2);
    expect(next.exp).toBe(0);
  });

  it('checkLevelUp caps at level 8', () => {
    const g = { ...GENERAL_BY_ID[0], level: 8, exp: 9999 };
    const next = checkLevelUp(g);
    expect(next.level).toBe(8);
  });
});
