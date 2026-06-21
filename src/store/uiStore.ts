/** UI 状态 */
import { create } from 'zustand';
import { STORAGE_KEYS, AUDIO_DEFAULT_PREFS_JSON } from '@/constants/storageKeys';

export type ToastSeverity = 'success' | 'info' | 'warning' | 'error';

export interface Toast {
  id: number;
  message: string;
  severity: ToastSeverity;
  duration?: number;
}

interface AudioPrefs {
  audioEnabled: boolean;
  sfxEnabled: boolean;
}

/** 从 localStorage 读取音频偏好，失败则返回 null（调用方用默认值兜底） */
function readAudioPrefs(): AudioPrefs | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.AUDIO);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      audioEnabled: parsed.audioEnabled !== false, // 默认 true
      sfxEnabled: parsed.sfxEnabled !== false,
    };
  } catch {
    return null;
  }
}

/** 写回 localStorage，失败时静默 */
function writeAudioPrefs(prefs: AudioPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.AUDIO, JSON.stringify(prefs));
  } catch {
    /* ignore quota / privacy mode */
  }
}

const stored = readAudioPrefs();

export interface UIState {
  selectedCityId: number | null;
  isInternalPanelOpen: boolean;
  isBattleViewOpen: boolean;
  isGameOverViewOpen: boolean;
  selectedGeneralId: number | null;
  toasts: Toast[];
  toastCounter: number;
  isAutoSaving: boolean;
  // ===== P1 增量：音效偏好 =====
  /** 总开关（月结 / 内政 / 错误 等通用音效） */
  audioEnabled: boolean;
  /** 战斗音效开关（playBattleRound 等） */
  sfxEnabled: boolean;
  // ===== P1 增量：设置面板开关（T-P1-04）=====
  /** 全局设置面板（音效开关）是否打开 */
  settingsOpen: boolean;
  // actions
  selectCity: (id: number | null) => void;
  openInternalPanel: (cityId: number) => void;
  openMilitaryPanel: () => void;
  openBattleView: () => void;
  closePanel: () => void;
  selectGeneral: (id: number | null) => void;
  showToast: (message: string, severity?: ToastSeverity, duration?: number) => void;
  removeToast: (id: number) => void;
  setAutoSaving: (saving: boolean) => void;
  /** P1：设置总开关 */
  setAudioEnabled: (b: boolean) => void;
  /** P1：设置战斗音效开关 */
  setSfxEnabled: (b: boolean) => void;
  /** P1：打开设置面板 */
  openSettings: () => void;
  /** P1：关闭设置面板 */
  closeSettings: () => void;
  /** P1：直接设置 settingsOpen */
  setSettingsOpen: (b: boolean) => void;
}

let toastIdCounter = 0;

export const useUIStore = create<UIState>((set, get) => ({
  selectedCityId: null,
  isInternalPanelOpen: false,
  isBattleViewOpen: false,
  isGameOverViewOpen: false,
  selectedGeneralId: null,
  toasts: [],
  toastCounter: 0,
  isAutoSaving: false,
  // P1 默认值（与 AUDIO_DEFAULT_PREFS_JSON 保持一致）
  audioEnabled: stored?.audioEnabled ?? true,
  sfxEnabled: stored?.sfxEnabled ?? true,
  // P1 增量：设置面板默认关闭
  settingsOpen: false,

  selectCity: (id) => set({ selectedCityId: id }),
  openInternalPanel: (cityId) => set({ selectedCityId: cityId, isInternalPanelOpen: true }),
  openMilitaryPanel: () => set({ isInternalPanelOpen: false }),
  openBattleView: () => set({ isBattleViewOpen: true }),
  closePanel: () => set({
    isInternalPanelOpen: false,
    selectedGeneralId: null,
  }),
  selectGeneral: (id) => set({ selectedGeneralId: id }),
  showToast: (message, severity = 'info', duration = 3000) => {
    const id = ++toastIdCounter;
    set((s) => ({ toasts: [...s.toasts, { id, message, severity, duration }] }));
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setAutoSaving: (saving) => set({ isAutoSaving: saving }),

  setAudioEnabled: (b) => {
    set({ audioEnabled: b });
    const s = get();
    writeAudioPrefs({ audioEnabled: s.audioEnabled, sfxEnabled: s.sfxEnabled });
  },
  setSfxEnabled: (b) => {
    set({ sfxEnabled: b });
    const s = get();
    writeAudioPrefs({ audioEnabled: s.audioEnabled, sfxEnabled: s.sfxEnabled });
  },

  // ===== P1 增量：设置面板 actions =====
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  setSettingsOpen: (b) => set({ settingsOpen: b }),
}));

// 调试日志：确认默认值生效
if (typeof window !== 'undefined' && !(window as unknown as { __sanguo_ui_audio_init__?: boolean }).__sanguo_ui_audio_init__) {
  (window as unknown as { __sanguo_ui_audio_init__?: boolean }).__sanguo_ui_audio_init__ = true;
  // 保留 AUDIO_DEFAULT_PREFS_JSON 引用，防止 tree-shaking 误删（同时校验默认值常量）
  if (!AUDIO_DEFAULT_PREFS_JSON) {
    console.warn('[uiStore] AUDIO_DEFAULT_PREFS_JSON missing');
  }
}