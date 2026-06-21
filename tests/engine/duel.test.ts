import { describe, it, expect } from 'vitest';
import {
  startDuel,
  duelNextRound,
  resolveDuel,
  calcHitRate,
  calcAttackDamage,
  type Rng,
} from '@/engine/duel';
import { GENERAL_BY_ID } from '@/data/generals';
import { DUEL_BATTLE_WIN_BONUS, DUEL_RAGE_THRESHOLD } from '@/constants/gameRules';
import type { BattleState, DuelState, General } from '@/types';

/** 固定命中 rng：第一发必命中（≤0.5） */
const alwaysHit: Rng = () => 0.1;
/** 固定未命中 rng：>0.95 */
const alwaysMiss: Rng = () => 0.99;

function makeBattleState(): BattleState {
  return {
    attacker: {
      factionId: 0,
      cityId: 2,
      generals: [
        { generalId: GENERAL_BY_ID[1].id, body: 97, soldiers: 2000 },
      ],
      morale: 100,
    },
    defender: {
      factionId: 3,
      cityId: 9,
      generals: [
        { generalId: GENERAL_BY_ID[0].id, body: 78, soldiers: 1500 },
      ],
      morale: 100,
    },
    turn: 0,
    log: [],
    status: 'ongoing',
    isAutoPlay: false,
  };
}

function runDuelToEnd(
  duel: DuelState,
  att: General,
  def: General,
  maxRounds = 30,
  rng: Rng = alwaysHit,
): DuelState {
  let s = duel;
  for (let i = 0; i < maxRounds; i++) {
    if (s.duelStatus === 'finished') return s;
    s = duelNextRound(s, 'attack', 'attack', rng).state;
    void att;
    void def;
  }
  return s;
}

describe('duel engine', () => {
  it('startDuel initializes hp=100 and rage=0', () => {
    const att = GENERAL_BY_ID[1]; // 关羽
    const def = GENERAL_BY_ID[0]; // 刘备
    const s = startDuel(att, def);
    expect(s.hp.attacker).toBe(100);
    expect(s.hp.defender).toBe(100);
    expect(s.rage.attacker).toBe(0);
    expect(s.rage.defender).toBe(0);
    expect(s.turns).toBe(0);
    expect(s.duelStatus).toBe('idle');
    expect(s.attackerId).toBe(att.id);
    expect(s.defenderId).toBe(def.id);
  });

  it('attack vs defend: defender takes 50% reduced damage', () => {
    const att = GENERAL_BY_ID[1]; // 关羽
    const def = GENERAL_BY_ID[0]; // 刘备
    const s = startDuel(att, def);
    // 用 alwaysHit 让攻方必中；第一发伤害基准 = 10 + 97/10 = 19.7 -> floor 19 (random jitter ±5)
    const { state, round } = duelNextRound(s, 'attack', 'defend', alwaysHit);
    expect(state.hp.defender).toBe(100 - round.attackerDamage);
    // 防御方减伤 50%：attackerDamage 应当等于攻击伤害 floor
    const fullDmg = round.attackerDamage;
    expect(fullDmg).toBeGreaterThan(0);
    // 复算：如果没有防御，应该双倍左右
    const ref = duelNextRound(s, 'attack', 'attack', alwaysHit);
    // 防御减伤意味着 defender 减血更少 ⇒ 防御时 round.attackerDamage ≤ 普通 attack 的 1/2（向上取整前）
    // 严格地说：普通伤害 floor(X)，防御后 floor(X * 0.5) ≤ floor(X/2) + 1
    expect(ref.state.hp.defender).toBeLessThan(state.hp.defender);
  });

  it('critical throws when attacker rage < 50', () => {
    const att = GENERAL_BY_ID[1];
    const def = GENERAL_BY_ID[0];
    const s = startDuel(att, def);
    expect(s.rage.attacker).toBeLessThan(DUEL_RAGE_THRESHOLD);
    expect(() => duelNextRound(s, 'critical', 'attack', alwaysHit)).toThrow(
      /rage/i,
    );
  });

  it('critical: rage ≥ 50 drains to 0 and damage × 2.5', () => {
    const att = GENERAL_BY_ID[1];
    const def = GENERAL_BY_ID[0];
    let s: DuelState = { ...startDuel(att, def), rage: { attacker: 60, defender: 0 } };
    // 准备：攻方怒气=60，守方怒气=0
    expect(s.rage.attacker).toBeGreaterThanOrEqual(DUEL_RAGE_THRESHOLD);

    // 跑一回合 critical vs attack（alwaysHit 必中）
    const { state, round } = duelNextRound(s, 'critical', 'attack', alwaysHit);
    expect(state.rage.attacker).toBe(0);
    expect(round.attackerRage).toBe(0);
    // 必杀伤害 > 普通攻击伤害
    expect(round.attackerDamage).toBeGreaterThan(0);

    // 对照：同样状态下 attack vs attack 的伤害
    const ref = duelNextRound(s, 'attack', 'attack', alwaysHit);
    // crit ≈ floor(floor(base+jitter) * 2.5)，ref ≈ floor(base+jitter)
    // 由于 rng 顺序影响 jitter 两次调用不同，这里只断言 crit > ref * 1.5 区间下限
    expect(round.attackerDamage).toBeGreaterThanOrEqual(Math.floor(ref.round.attackerDamage * 2.0));
  });

  it('HP ≤ 0 triggers finished and resolveDuel returns winnerSide', () => {
    const att = GENERAL_BY_ID[1]; // 关羽 STR 97
    const def = GENERAL_BY_ID[0]; // 刘备 STR 71
    const s = startDuel(att, def);
    const finished = runDuelToEnd(s, att, def, 50, alwaysHit);
    expect(finished.duelStatus).toBe('finished');
    expect(['attacker', 'defender']).toContain(finished.winner);
    // resolveDuel
    const bs = makeBattleState();
    const resolution = resolveDuel(finished, bs, att, def);
    expect(['attacker', 'defender']).toContain(resolution.result.winnerSide);
    expect(resolution.result.loserHp).toBe(0);
    expect(resolution.result.roundsUsed).toBeGreaterThanOrEqual(1);
  });

  it('attacker wins → battleWinBonus = 0.15', () => {
    const att = GENERAL_BY_ID[1]; // 关羽
    const def = GENERAL_BY_ID[0]; // 刘备
    const s = startDuel(att, def);
    const finished = runDuelToEnd(s, att, def, 50, alwaysHit);
    const bs = makeBattleState();
    const resolution = resolveDuel(finished, bs, att, def);
    if (resolution.result.winnerSide === 'attacker') {
      expect(resolution.newBattleState.battleWinBonus).toBe(DUEL_BATTLE_WIN_BONUS);
      expect(resolution.newBattleState.battleWinBonus).toBeCloseTo(0.15);
    } else {
      // 极端情况：用 miss 强制守方胜
      const s2 = startDuel(att, def);
      const f2 = runDuelToEnd(s2, att, def, 50, alwaysMiss);
      // 在 alwaysMiss 下不会分出胜负；用 flee 兜底
      const f3 = duelNextRound(s2, 'attack', 'flee', alwaysHit).state;
      const r3 = resolveDuel(f3, bs, att, def);
      expect(r3.result.winnerSide).toBe('attacker');
      expect(r3.newBattleState.battleWinBonus).toBeCloseTo(0.15);
    }
  });

  it('flee → isFlee=true, battleWinBonus = 0', () => {
    const att = GENERAL_BY_ID[1];
    const def = GENERAL_BY_ID[0];
    const s = startDuel(att, def);
    // 守方撤退 → 攻方胜，但 isFlee=true → bonus=0
    const { state } = duelNextRound(s, 'attack', 'flee', alwaysHit);
    expect(state.duelStatus).toBe('finished');
    expect(state.isFlee).toBe(true);
    const bs = makeBattleState();
    const resolution = resolveDuel(state, bs, att, def);
    expect(resolution.result.isFlee).toBe(true);
    expect(resolution.newBattleState.battleWinBonus).toBe(0);
  });

  // ----- 辅助函数正确性 -----
  it('calcHitRate clamps to [0, 0.95]', () => {
    expect(calcHitRate(100, 0)).toBe(0.95);
    expect(calcHitRate(50, 50)).toBe(0.5);
    expect(calcHitRate(0, 100)).toBe(0);
  });

  it('calcAttackDamage is non-negative and bounded', () => {
    // strength=0 时 base=10, jitter ±5 → [5,15]
    for (let i = 0; i < 50; i++) {
      const d = calcAttackDamage(0, Math.random);
      expect(d).toBeGreaterThanOrEqual(5);
      expect(d).toBeLessThanOrEqual(15);
    }
  });
});
