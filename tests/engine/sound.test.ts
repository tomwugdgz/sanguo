import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getSoundController,
  __resetSoundControllerForTest,
  __isSoundEnabledForTest,
  __getAudioContextForTest,
} from '@/utils/sound';

/** Mock AudioContext：记录创建次数与 resume 调用 */
class MockOscillatorNode {
  type: OscillatorType = 'sine';
  frequency = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  };
  connect = vi.fn().mockReturnThis();
  start = vi.fn();
  stop = vi.fn();
}

class MockGainNode {
  gain = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  };
  connect = vi.fn().mockReturnThis();
}

class MockAudioContext {
  static createCount = 0;
  static resumeCount = 0;
  currentTime = 0;
  destination = {};
  state: 'running' | 'suspended' | 'closed' = 'running';

  constructor() {
    MockAudioContext.createCount += 1;
  }
  createOscillator(): MockOscillatorNode {
    return new MockOscillatorNode();
  }
  createGain(): MockGainNode {
    return new MockGainNode();
  }
  resume(): Promise<void> {
    MockAudioContext.resumeCount += 1;
    this.state = 'running';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
}

describe('sound controller', () => {
  beforeEach(() => {
    __resetSoundControllerForTest();
    MockAudioContext.createCount = 0;
    MockAudioContext.resumeCount = 0;
    vi.stubGlobal('AudioContext', MockAudioContext);
  });

  it('setEnabled(false) → playBattleRound() 不创建 AudioContext', () => {
    const ctl = getSoundController();
    ctl.setEnabled(false);
    expect(__isSoundEnabledForTest()).toBe(false);
    ctl.playBattleRound();
    ctl.playTurn();
    ctl.playInternalSuccess();
    ctl.playError();
    expect(MockAudioContext.createCount).toBe(0);
    expect(__getAudioContextForTest()).toBeNull();
  });

  it('setEnabled(false) → setEnabled(true) 恢复 play，AudioContext 被创建', () => {
    const ctl = getSoundController();
    ctl.setEnabled(false);
    ctl.playBattleRound();
    expect(MockAudioContext.createCount).toBe(0);

    ctl.setEnabled(true);
    expect(__isSoundEnabledForTest()).toBe(true);
    ctl.playBattleRound();
    expect(MockAudioContext.createCount).toBe(1);
  });

  it('playInternalSuccess() 调用后 AudioContext 被创建（首次 play 触发懒创建）', () => {
    const ctl = getSoundController();
    expect(MockAudioContext.createCount).toBe(0);
    ctl.playInternalSuccess();
    expect(MockAudioContext.createCount).toBe(1);
    expect(__getAudioContextForTest()).not.toBeNull();
  });

  it('多次调用 play 函数不抛错（幂等）', () => {
    const ctl = getSoundController();
    expect(() => {
      ctl.playTurn();
      ctl.playBattleRound();
      ctl.playInternalSuccess();
      ctl.playError();
      ctl.playTurn();
      ctl.playBattleRound();
    }).not.toThrow();
  });

  it('playTurn 第一次触发懒创建后再 play 不会重复创建', () => {
    const ctl = getSoundController();
    ctl.playTurn();
    expect(MockAudioContext.createCount).toBe(1);
    ctl.playTurn();
    ctl.playBattleRound();
    expect(MockAudioContext.createCount).toBe(1); // 单例
  });

  it('音频参数默认值：默认启用', () => {
    expect(__isSoundEnabledForTest()).toBe(true);
  });

  it('setEnabled(false) 调用 close()（释放 context）', () => {
    const ctl = getSoundController();
    ctl.playTurn(); // 创建 ctx
    expect(MockAudioContext.createCount).toBe(1);
    const ctx = __getAudioContextForTest() as unknown as MockAudioContext | null;
    expect(ctx).not.toBeNull();
    const closeSpy = vi.spyOn(ctx!, 'close');
    ctl.setEnabled(false);
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(__getAudioContextForTest()).toBeNull();
  });
});