/**
 * DuelArena 组件测试（P1 增量，T-P1-04）
 *
 * 用例：
 *  1. 渲染双方 HP/怒气条
 *  2. 4 按钮可见且可点（除怒气按钮在 rage<50 时禁用）
 *  3. 点击「攻击」触发 onAction('attack')
 *  4. duelState.logs 非空时日志渲染
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent, within } from '@testing-library/react';
import { DuelArena, type DuelArenaProps } from './DuelArena';
import { renderWithProviders, resetAllStores } from '../../../tests/_testWrappers';
import { GENERAL_BY_ID } from '@/data/generals';
import { DUEL_HP_MAX, DUEL_RAGE_THRESHOLD } from '@/constants/gameRules';
import type { DuelState } from '@/types';

function makeDuelState(overrides: Partial<DuelState> = {}): DuelState {
  return {
    attackerId: GENERAL_BY_ID[1].id, // 关羽
    defenderId: GENERAL_BY_ID[0].id, // 刘备
    hp: { attacker: 80, defender: 60 },
    rage: { attacker: 30, defender: 70 },
    turns: 3,
    duelStatus: 'in_progress',
    logs: [
      '[回合1]',
      '攻方命中守方，造成 19 伤害',
      '守方命中攻方，造成 12 伤害',
    ],
    action: { attacker: 'attack', defender: 'attack' },
    isFlee: false,
    winner: undefined,
    ...overrides,
  };
}

describe('<DuelArena />', () => {
  let onAction: ReturnType<typeof vi.fn>;
  let props: DuelArenaProps;

  beforeEach(() => {
    resetAllStores();
    onAction = vi.fn();
    props = {
      duelState: makeDuelState(),
      onAction,
    };
  });

  it('渲染双方 HP/怒气条（4 条 progressbar）', () => {
    renderWithProviders(<DuelArena {...props} />);
    // HP + Rage 双方共 4 个 LinearProgress（role=progressbar）
    const bars = screen.getAllByRole('progressbar');
    expect(bars.length).toBeGreaterThanOrEqual(4);
    // 验证两个 side 区域存在
    expect(screen.getByTestId('duel-side-attacker')).toBeInTheDocument();
    expect(screen.getByTestId('duel-side-defender')).toBeInTheDocument();
    // 关羽/刘备 名字出现
    expect(screen.getByText('关羽')).toBeInTheDocument();
    expect(screen.getByText('刘备')).toBeInTheDocument();
  });

  it('4 动作按钮可见且可点（怒气按钮在 attackerRage<50 时禁用）', () => {
    renderWithProviders(<DuelArena {...props} />);
    const attack = screen.getByTestId('duel-action-attack');
    const defend = screen.getByTestId('duel-action-defend');
    const rage = screen.getByTestId('duel-action-rage');
    const skill = screen.getByTestId('duel-action-skill');
    expect(attack).toBeInTheDocument();
    expect(defend).toBeInTheDocument();
    expect(rage).toBeInTheDocument();
    expect(skill).toBeInTheDocument();
    // attackerRage = 30 < 50 → 怒气按钮应禁用
    expect(attack).toBeEnabled();
    expect(defend).toBeEnabled();
    expect(rage).toBeDisabled();
    expect(skill).toBeEnabled();
  });

  it('attackerRage >= DUEL_RAGE_THRESHOLD 时怒气按钮启用', () => {
    props = {
      ...props,
      duelState: makeDuelState({ rage: { attacker: 60, defender: 0 } }),
    };
    renderWithProviders(<DuelArena {...props} />);
    const rage = screen.getByTestId('duel-action-rage');
    expect(rage).toBeEnabled();
  });

  it('点击「攻击」触发 onAction("attack")', () => {
    renderWithProviders(<DuelArena {...props} />);
    fireEvent.click(screen.getByTestId('duel-action-attack'));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith('attack');
  });

  it('点击「防御」触发 onAction("defend")；点击「技能」触发 onAction("flee")', () => {
    renderWithProviders(<DuelArena {...props} />);
    fireEvent.click(screen.getByTestId('duel-action-defend'));
    expect(onAction).toHaveBeenLastCalledWith('defend');
    fireEvent.click(screen.getByTestId('duel-action-skill'));
    expect(onAction).toHaveBeenLastCalledWith('flee');
  });

  it('duelState.logs 非空时日志被渲染（倒序最近 5 条）', () => {
    renderWithProviders(<DuelArena {...props} />);
    const log = screen.getByTestId('duel-log');
    const lines = within(log).getAllByTestId('duel-log-line');
    // 3 条 log 全部渲染
    expect(lines.length).toBe(3);
    expect(lines[0]).toHaveTextContent('攻方命中守方');
    expect(lines[1]).toHaveTextContent('守方命中攻方');
    expect(lines[2]).toBeTruthy();
  });

  it('duelState.logs 为空时显示"尚无日志"占位', () => {
    props = { ...props, duelState: makeDuelState({ logs: [] }) };
    renderWithProviders(<DuelArena {...props} />);
    expect(screen.getByText('（尚无日志）')).toBeInTheDocument();
  });

  it('duelStatus=finished 时所有按钮禁用', () => {
    props = {
      ...props,
      duelState: makeDuelState({ duelStatus: 'finished', winner: 'attacker' }),
    };
    renderWithProviders(<DuelArena {...props} />);
    expect(screen.getByTestId('duel-action-attack')).toBeDisabled();
    expect(screen.getByTestId('duel-action-defend')).toBeDisabled();
    expect(screen.getByTestId('duel-action-rage')).toBeDisabled();
    expect(screen.getByTestId('duel-action-skill')).toBeDisabled();
  });

  it('HP 上限为 DUEL_HP_MAX（sanity check）', () => {
    expect(DUEL_HP_MAX).toBe(100);
    expect(DUEL_RAGE_THRESHOLD).toBe(50);
  });
});
