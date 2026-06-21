import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGameStore } from '@/store/gameStore';
import { useUIStore } from '@/store/uiStore';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import type { BattleState } from '@/types';

function makeMinimalBattleState(): BattleState {
  return {
    attacker: {
      factionId: 0,
      cityId: 2,
      generals: [
        { generalId: 1, body: 97, soldiers: 2000 }, // 关羽
        { generalId: 2, body: 99, soldiers: 2000 }, // 张飞
      ],
      morale: 100,
    },
    defender: {
      factionId: 3,
      cityId: 9,
      generals: [{ generalId: 0, body: 78, soldiers: 1500 }], // 刘备
      morale: 100,
    },
    turn: 0,
    log: [],
    status: 'ongoing',
    isAutoPlay: false,
  };
}

describe('gameStore P1 integration', () => {
  beforeEach(() => {
    // 直接重置 store 内部状态
    const s = useGameStore.getState();
    s.reset();
    s.initGame(0);
    // 把 battleState 替换为 minimal
    useGameStore.setState((state) => {
      if (state.gameState) {
        state.gameState.battleState = makeMinimalBattleState();
      }
    });
  });

  it('useGameStore.getState() 暴露 P1 actions', () => {
    const s = useGameStore.getState();
    expect(typeof s.startDuel).toBe('function');
    expect(typeof s.duelAction).toBe('function');
    expect(typeof s.useTacticInBattle).toBe('function');
  });

  it('startDuel 写入 duelState', () => {
    const s = useGameStore.getState();
    s.startDuel(1, 0); // 关羽 vs 刘备
    const after = useGameStore.getState();
    expect(after.gameState?.battleState?.duelState).toBeDefined();
    expect(after.gameState?.battleState?.duelState?.attackerId).toBe(1);
    expect(after.gameState?.battleState?.duelState?.defenderId).toBe(0);
    expect(after.gameState?.battleState?.duelState?.hp.attacker).toBe(100);
    expect(after.gameState?.battleState?.duelState?.hp.defender).toBe(100);
  });

  it('startDuel 在无 battleState 时通过 toast 报错', () => {
    const s = useGameStore.getState();
    useGameStore.setState((state) => {
      if (state.gameState) state.gameState.battleState = null;
    });
    // 清空 toast 计数器
    useUIStore.setState({ toasts: [] });
    s.startDuel(1, 0);
    expect(useGameStore.getState().gameState?.battleState).toBeNull();
    // toast 应被触发
    const toasts = useUIStore.getState().toasts;
    expect(toasts.length).toBeGreaterThan(0);
    expect(toasts[0].message).toContain('无法挑单挑');
  });

  it('battleNextRound 在 duelState 存在时立即 return（不推进 turn）', () => {
    const s = useGameStore.getState();
    const before = useGameStore.getState().gameState?.battleState?.turn;
    s.startDuel(1, 0);
    expect(useGameStore.getState().gameState?.battleState?.duelState).toBeDefined();
    const turnAfterDuel = useGameStore.getState().gameState?.battleState?.turn;
    s.battleNextRound();
    const turnAfterBattleNext = useGameStore.getState().gameState?.battleState?.turn;
    // turn 不变
    expect(turnAfterBattleNext).toBe(turnAfterDuel);
    expect(before).toBe(turnAfterDuel);
  });

  it('useTacticInBattle 写日志 + 把 effect 写入 tacticEffects（fire 成功）', () => {
    const s = useGameStore.getState();
    const initialEffects = useGameStore.getState().gameState?.battleState?.tacticEffects ?? [];
    expect(initialEffects.length).toBe(0);
    // tacticId 2 = fire（按 tacticTypes 数组索引）
    s.useTacticInBattle(2, 1, 'attacker');
    const after = useGameStore.getState();
    expect(after.gameState?.battleState?.tacticEffects?.length).toBe(1);
    expect(after.gameState?.battleState?.tacticEffects?.[0].type).toBe('fire');
    expect(after.gameState?.battleState?.tacticEffects?.[0].source).toBe(1);
    // 日志写入
    expect(after.gameState?.battleState?.log.some((l) => l.type === 'tacticResult')).toBe(true);
  });

  it('useTacticInBattle 失败时只写 info 日志、不写 tacticEffects', () => {
    const s = useGameStore.getState();
    // 武将 intel 改成 0 → 智差 -80 → threshold 0 → 必失败
    useGameStore.setState((state) => {
      const g = state.gameState?.allGenerals.find((x) => x.id === 1);
      if (g) g.intel = 0;
    });
    s.useTacticInBattle(0, 1, 'attacker'); // dissent
    const after = useGameStore.getState();
    expect(after.gameState?.battleState?.tacticEffects?.length ?? 0).toBe(0);
    expect(after.gameState?.battleState?.log.some((l) => l.type === 'info')).toBe(true);
  });

  it('STORAGE_KEYS.AUDIO === "sanguo.audio"', () => {
    expect(STORAGE_KEYS.AUDIO).toBe('sanguo.audio');
  });

  it('useUIStore 暴露 audioEnabled / sfxEnabled / setters', () => {
    const u = useUIStore.getState();
    expect(typeof u.setAudioEnabled).toBe('function');
    expect(typeof u.setSfxEnabled).toBe('function');
    expect(typeof u.audioEnabled).toBe('boolean');
    expect(typeof u.sfxEnabled).toBe('boolean');
  });

  it('setAudioEnabled(true) 写入 localStorage', () => {
    if (typeof window === 'undefined') return; // SSR 兜底
    const writeSpy = vi.spyOn(window.localStorage.__proto__, 'setItem');
    useUIStore.getState().setAudioEnabled(false);
    expect(writeSpy).toHaveBeenCalledWith(
      STORAGE_KEYS.AUDIO,
      expect.stringContaining('"audioEnabled":false'),
    );
    writeSpy.mockRestore();
  });
});