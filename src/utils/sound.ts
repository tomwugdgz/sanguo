/**
 * 音效工具（P1 增量）
 *
 * 设计：
 *   - 单例 SoundController + 单例 AudioContext（懒创建）。
 *   - 首次调用 playXxx() 时才 new AudioContext()，避免浏览器 autoplay 警告。
 *   - setEnabled(false) 后所有 play 函数直接 return，不创建 AudioContext。
 *   - 4 个音用 OscillatorNode 合成（纯音/滑音）。
 *   - 全部 try/catch 包裹，失败时静默（部分环境 AudioContext 不存在）。
 *
 * 与 P0 兼容：
 *   - 仅导入通用类型，无 React / Zustand 依赖。
 *   - 不导出 AudioContext 实例（避免外部误用）。
 */

import type { SoundController } from '@/types/sound';

interface OscillatorSpec {
  /** 起始频率 Hz（滑音时为起点） */
  start: number;
  /** 终止频率 Hz（与 start 相等时为纯音） */
  end: number;
  /** 时长 ms */
  durationMs: number;
  /** 增益峰值 0-1 */
  peakGain: number;
  /** 波形类型 */
  type: OscillatorType;
}

/** 4 个音的合成规格 */
const SPEC: Record<keyof Omit<SoundController, 'setEnabled'>, OscillatorSpec> = {
  playTurn: {
    start: 220,
    end: 220,
    durationMs: 80,
    peakGain: 0.08,
    type: 'sine',
  },
  playBattleRound: {
    start: 440,
    end: 440,
    durationMs: 120,
    peakGain: 0.1,
    type: 'triangle',
  },
  playInternalSuccess: {
    start: 660,
    end: 880,
    durationMs: 200,
    peakGain: 0.12,
    type: 'sine',
  },
  playError: {
    start: 330,
    end: 110,
    durationMs: 250,
    peakGain: 0.1,
    type: 'sawtooth',
  },
};

/** 内部状态 */
interface InternalState {
  enabled: boolean;
  ctx: AudioContext | null;
}

const state: InternalState = {
  enabled: true,
  ctx: null,
};

/** 获取或懒创建 AudioContext。失败时返回 null。 */
function getOrCreateCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (state.ctx) return state.ctx;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    state.ctx = new Ctor();
    return state.ctx;
  } catch {
    return null;
  }
}

/** 通用 play 函数：按 spec 播放一次短音/滑音。 */
function play(spec: OscillatorSpec): void {
  if (!state.enabled) return;
  const ctx = getOrCreateCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = spec.type;
    const t0 = ctx.currentTime;
    const dur = spec.durationMs / 1000;
    osc.frequency.setValueAtTime(spec.start, t0);
    if (spec.end !== spec.start) {
      // 线性滑音
      osc.frequency.linearRampToValueAtTime(spec.end, t0 + dur);
    }
    // 包络：缓升 + 缓降，避免 click 噪音
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(spec.peakGain, t0 + dur * 0.2);
    gain.gain.linearRampToValueAtTime(0, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  } catch {
    // 静默失败（SSR / 无权限 / AudioContext suspended 等）
  }
}

/** 单例 SoundController */
const controller: SoundController = {
  playTurn: () => play(SPEC.playTurn),
  playBattleRound: () => play(SPEC.playBattleRound),
  playInternalSuccess: () => play(SPEC.playInternalSuccess),
  playError: () => play(SPEC.playError),
  setEnabled(b: boolean) {
    state.enabled = b;
    if (!b) {
      // 静音时释放 context（部分浏览器会省电）
      try {
        state.ctx?.close();
      } catch {
        /* ignore */
      }
      state.ctx = null;
    }
  },
};

/**
 * 获取 SoundController 单例。
 * 全局共用一个实例；多次调用返回同一个对象。
 */
export function getSoundController(): SoundController {
  return controller;
}

/**
 * 内部：重置单例状态。**仅供测试使用**——生产代码不要调用。
 * @internal
 */
export function __resetSoundControllerForTest(): void {
  state.enabled = true;
  try {
    state.ctx?.close();
  } catch {
    /* ignore */
  }
  state.ctx = null;
}

/**
 * 内部：获取当前是否启用。**仅供测试使用**。
 * @internal
 */
export function __isSoundEnabledForTest(): boolean {
  return state.enabled;
}

/**
 * 内部：获取 AudioContext 实例或 null。**仅供测试使用**。
 * @internal
 */
export function __getAudioContextForTest(): AudioContext | null {
  return state.ctx;
}