/** LocalStorage key 规范 */
export const STORAGE_KEYS = {
  SAVE_SLOT_PREFIX: 'sanguo.save.',     // + slot(0-4)
  AUTOSAVE: 'sanguo.autosave',
  UI_PREFS: 'sanguo.ui',
  LAST_SLOT: 'sanguo.lastSlot',
  SAVE_META: 'sanguo.savemeta',         // 存档元数据
  // ===== P1 增量：音频偏好存储 =====
  /** 音频偏好：JSON.stringify({audioEnabled: true, sfxEnabled: true}) */
  AUDIO: 'sanguo.audio',
} as const;

export const SAVE_FORMAT_VERSION = 1;

/**
 * 音频偏好默认值。T03+ 启动时读取，解析失败兜底到该对象。
 * team-lead 任务规范：`JSON.stringify({audioEnabled: true, sfxEnabled: true})`
 */
export const AUDIO_DEFAULT_PREFS_JSON = JSON.stringify({
  audioEnabled: true,
  sfxEnabled: true,
});
