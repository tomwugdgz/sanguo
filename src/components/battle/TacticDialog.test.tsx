/**
 * TacticDialog 组件测试（P1 增量，T-P1-04）
 *
 * 用例：
 *  1. 渲染 6 张计策卡
 *  2. 点击卡片触发 onSelect(id)
 *  3. 关闭按钮触发 onClose
 *  + 验证卡片信息来自 TACTICS 数组（不写死）
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { TacticDialog, type TacticDialogProps } from './TacticDialog';
import { renderWithProviders, resetAllStores } from '../../../tests/_testWrappers';
import { TACTICS } from '@/data/tactics';

describe('<TacticDialog />', () => {
  let onSelect: ReturnType<typeof vi.fn>;
  let onClose: ReturnType<typeof vi.fn>;
  let props: TacticDialogProps;

  beforeEach(() => {
    resetAllStores();
    onSelect = vi.fn();
    onClose = vi.fn();
    props = {
      open: true,
      onClose,
      onSelect,
      side: 'attack',
    };
  });

  it('渲染 6 张计策卡（数量 = TACTICS.length）', () => {
    renderWithProviders(<TacticDialog {...props} />);
    for (const t of TACTICS) {
      expect(screen.getByTestId(`tactic-card-${t.id}`)).toBeInTheDocument();
      expect(screen.getByText(t.name)).toBeInTheDocument();
    }
    // 数据驱动：6 张
    expect(TACTICS.length).toBe(6);
  });

  it('点击计策卡触发 onSelect(id)', () => {
    renderWithProviders(<TacticDialog {...props} />);
    const firstCardAction = screen.getByTestId('tactic-card-action-0');
    fireEvent.click(firstCardAction);
    expect(onSelect).toHaveBeenCalledWith(0);
    const thirdCardAction = screen.getByTestId('tactic-card-action-2');
    fireEvent.click(thirdCardAction);
    expect(onSelect).toHaveBeenLastCalledWith(2);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('点击右上角关闭 IconButton 触发 onClose', () => {
    renderWithProviders(<TacticDialog {...props} />);
    // 用 aria-label 找到关闭按钮
    const closeBtn = screen.getByLabelText('关闭计策选择');
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('点击底部"取消"按钮触发 onClose', () => {
    renderWithProviders(<TacticDialog {...props} />);
    const cancelBtn = screen.getByText('取消');
    fireEvent.click(cancelBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('标题展示"攻方"对应 side=attack', () => {
    renderWithProviders(<TacticDialog {...props} />);
    expect(screen.getByText(/选择计策（攻方）/)).toBeInTheDocument();
  });

  it('side=defense 时标题展示"守方"', () => {
    props = { ...props, side: 'defense' };
    renderWithProviders(<TacticDialog {...props} />);
    expect(screen.getByText(/选择计策（守方）/)).toBeInTheDocument();
  });
});
