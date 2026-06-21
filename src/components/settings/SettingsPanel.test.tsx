/**
 * SettingsPanel 组件测试（P1 增量，T-P1-04）
 *
 * 用例：
 *  1. 渲染 2 个开关
 *  2. 切换 sfxEnabled 触发 setSfxEnabled
 *  3. 关闭触发 onClose
 *  + 验证版本号渲染
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { SettingsPanel, type SettingsPanelProps } from './SettingsPanel';
import { renderWithProviders, resetAllStores } from '../../../tests/_testWrappers';
import { useUIStore } from '@/store/uiStore';
import { getSoundController } from '@/utils/sound';
import packageJson from '../../../package.json';

describe('<SettingsPanel />', () => {
  let onClose: ReturnType<typeof vi.fn>;
  let props: SettingsPanelProps;
  // 观察 store 状态变化
  let setSfxSpy: ReturnType<typeof vi.fn>;
  let setAudioSpy: ReturnType<typeof vi.fn>;
  let playSpy: ReturnType<typeof vi.fn>;
  let setEnabledSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetAllStores();
    onClose = vi.fn();
    // 订阅 store action 调用
    setSfxSpy = vi.spyOn(useUIStore.getState(), 'setSfxEnabled');
    setAudioSpy = vi.spyOn(useUIStore.getState(), 'setAudioEnabled');
    // 拦截 sound controller
    const ctl = getSoundController();
    playSpy = vi.spyOn(ctl, 'playTurn');
    setEnabledSpy = vi.spyOn(ctl, 'setEnabled');
    props = {
      open: true,
      onClose,
    };
  });

  it('渲染 2 个开关', () => {
    renderWithProviders(<SettingsPanel {...props} />);
    // 用 testid 找开关
    const audioSwitch = screen.getByTestId('switch-audio');
    const sfxSwitch = screen.getByTestId('switch-sfx');
    expect(audioSwitch).toBeInTheDocument();
    expect(sfxSwitch).toBeInTheDocument();
    // 默认值都为 true
    expect(audioSwitch).toBeChecked();
    expect(sfxSwitch).toBeChecked();
  });

  it('点击 sfx 开关触发 setSfxEnabled(false) 且播放一次 turn 音', () => {
    renderWithProviders(<SettingsPanel {...props} />);
    const sfxSwitch = screen.getByTestId('switch-sfx');
    fireEvent.click(sfxSwitch);
    // store 状态被翻转
    expect(useUIStore.getState().sfxEnabled).toBe(false);
    // sound controller.setEnabled 同步
    expect(setEnabledSpy).toHaveBeenCalledWith(false);
    // 播放一次 turn 音（用于"听得到反馈"）
    expect(playSpy).toHaveBeenCalledTimes(1);
  });

  it('点击 audio 开关触发 setAudioEnabled(false) 但不播放 sound', () => {
    renderWithProviders(<SettingsPanel {...props} />);
    const audioSwitch = screen.getByTestId('switch-audio');
    fireEvent.click(audioSwitch);
    expect(useUIStore.getState().audioEnabled).toBe(false);
    // audioEnabled 仅预留，不应触发 sound
    expect(playSpy).not.toHaveBeenCalled();
  });

  it('关闭按钮（底部"关闭"）触发 onClose', () => {
    renderWithProviders(<SettingsPanel {...props} />);
    const closeBtn = screen.getByTestId('settings-close-button');
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('关闭按钮（右上角 X）触发 onClose', () => {
    renderWithProviders(<SettingsPanel {...props} />);
    const closeIcon = screen.getByTestId('settings-close-icon');
    fireEvent.click(closeIcon);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('底部显示版本号', () => {
    renderWithProviders(<SettingsPanel {...props} />);
    expect(screen.getByText(`版本 v${packageJson.version}`)).toBeInTheDocument();
  });

  it('setSfxEnabled / setAudioEnabled 是 store 的 action（类型 sanity）', () => {
    // 这条用例保证 spy 安装不抛错，间接验证 store 接口存在
    expect(typeof setSfxSpy).toBe('object');
    expect(typeof setAudioSpy).toBe('object');
  });
});
