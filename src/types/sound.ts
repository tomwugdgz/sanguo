/**
 * 音效控制器类型（P1 增量）
 *
 * 详见 `src/utils/sound.ts` 的实现。
 */

export interface SoundController {
  /** 月结 / 回合切换：短促低频（220Hz / 80ms） */
  playTurn(): void;
  /** 战斗一回合：中频（440Hz / 120ms） */
  playBattleRound(): void;
  /** 内政成功：升调滑音（660→880Hz / 200ms） */
  playInternalSuccess(): void;
  /** 错误：降调滑音（330→110Hz / 250ms） */
  playError(): void;
  /**
   * 总开关。false 时所有 play 函数直接 return，**不**创建 AudioContext。
   * @param b true=启用，false=静音
   */
  setEnabled(b: boolean): void;
}