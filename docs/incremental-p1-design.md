# 三国志II 网页复刻版 — P1 增量设计文档

> 作者：software-architect-2（架构师 Bob 分身）
> 接收方：team-lead
> 关联：P0 已交付 `overview.md`、PRD §6.5（单挑）、§6.6（计策）
> 范围：单挑系统 + 计策战斗 + 音效系统
> 项目根：`D:\download\sanguo\`

---

## 1. 增量设计总览

### 一句话目标
在不破坏 P0 既有 Zustand+Immer 状态结构的前提下，新增 1v1 单挑子战斗、6 种计策施放与 Web Audio 极简音效三块能力，并通过设置面板让玩家可静音。

### 影响的现有模块
| 模块 | 现有 | 改动方式 |
|------|------|----------|
| `src/types/index.ts` | `BattleState` / `Tactic` / `TacticEffect` 已存在 | **扩展** `BattleState` 增加 `duelState?: DuelState`；**新增** `DuelState` / `DuelAction` / `TacticApplyResult` |
| `src/engine/combat.ts` | `simulateOneRound` / `retreat` / `calcDamage` | **扩展** `applyTactic(state, tactic)` 纯函数；**不破坏** 既有 round 计算 |
| `src/store/gameStore.ts` | `startExpedition` / `battleNextRound` / `battleRetreat` | **新增** `startDuel` / `duelAction` / `useTacticInBattle`；`battleNextRound` 中加入"先检测是否处于单挑"分支 |
| `src/store/uiStore.ts` | `toasts` / `selectedCityId` 等 | **新增** `audioEnabled` / `sfxEnabled` 字段 |
| `src/constants/gameRules.ts` | `COMBAT_CONSTANTS` | **新增** `DUEL_CONSTANTS` / `TACTIC_CONSTANTS` |
| `src/constants/storageKeys.ts` | 5 存档 key | **新增** `AUDIO_PREFS` |
| `src/pages/Game/MilitaryPanel.tsx` | 4 步出征配置 | **扩展** 第 5 步：选计策；新增"挑单挑"按钮 |
| `src/pages/Game/Battle.tsx` | 战斗渲染 | **新增** 当 `battleState.duelState` 存在时显示 `DuelArena` |
| `src/components/battle/*` | `BattleLog` / `BattleStats` / `BattleResultModal` | **新增** `DuelArena.tsx` / `TacticDialog.tsx` |
| `src/components/common/*` | `Toast` / `ConfirmDialog` | **新增** `SettingsPanel.tsx` |

### 新增模块清单
- `src/engine/duel.ts` —— 单挑胜负计算（伤害/怒气/HP 状态机）
- `src/engine/tactic.ts` —— 计策成功率与效果落地
- `src/utils/sound.ts` —— Web Audio API 极简音效合成（4 种基础音）
- `src/components/battle/DuelArena.tsx` —— 单挑交互 UI
- `src/components/battle/TacticDialog.tsx` —— 计策施放对话框
- `src/components/common/SettingsPanel.tsx` —— 设置面板（含音效开关）
- `tests/engine/duel.test.ts` —— 单挑引擎单测
- `tests/engine/tactic.test.ts` —— 计策引擎单测
- `tests/engine/sound.test.ts` —— 音效 mute 状态单测

---

## 2. 文件清单（相对 `D:\download\sanguo\`）

> 标签：[NEW] 新建 / [MOD] 修改 / [TEST] 测试

### 引擎层
- `[NEW] src/engine/duel.ts` —— 单挑状态机（init/攻击/防御/必杀/撤退/回合推进）
- `[NEW] src/engine/tactic.ts` —— 计策成功率计算与 applyTactic 副作用
- `[MOD] src/engine/combat.ts` —— 增加 `applyTactic(state, tactic, intelDiff)` 纯函数导出（约 +40 行，不动既有函数）

### 类型 / 常量 / Store
- `[MOD] src/types/index.ts` —— 新增 `DuelState`/`DuelAction`/`DuelResult`；扩展 `BattleState.duelState?`
- `[MOD] src/constants/gameRules.ts` —— 新增 `DUEL_CONSTANTS`、`TACTIC_CONSTANTS`
- `[MOD] src/constants/storageKeys.ts` —— 新增 `AUDIO_PREFS: 'sanguo.audio'`
- `[MOD] src/store/gameStore.ts` —— 新增 `startDuel` / `duelAction` / `useTacticInBattle` 三个 action
- `[MOD] src/store/uiStore.ts` —— 新增 `audioEnabled` / `sfxEnabled` 字段 + setter

### 工具 / 组件 / 页面
- `[NEW] src/utils/sound.ts` —— Web Audio API 单例 + 4 个合成音函数
- `[NEW] src/components/battle/DuelArena.tsx` —— 单挑 UI：双方武将、HP 条、怒气条、4 动作按钮
- `[NEW] src/components/battle/TacticDialog.tsx` —— 计策施放对话框：选将 + 选计 + 成功率预览
- `[NEW] src/components/common/SettingsPanel.tsx` —— 设置对话框：总静音 / 音效开关
- `[MOD] src/pages/Game/MilitaryPanel.tsx` —— 第 5 步增加"计策选择"，新增"挑单挑"按钮
- `[MOD] src/pages/Game/Battle.tsx` —— 当 `battleState.duelState` 存在时渲染 `DuelArena` 替代 `BattleStats`
- `[MOD] src/pages/Game/GameLayout.tsx` —— TopBar 加"⚙ 设置"按钮打开 `SettingsPanel`
- `[MOD] src/App.tsx` —— 注入 `<SettingsPanel>` 顶层挂载

### 测试
- `[TEST] tests/engine/duel.test.ts` —— 单挑胜负、怒气、HP 边界
- `[TEST] tests/engine/tactic.test.ts` —— 计策成功率、effect 应用
- `[TEST] tests/engine/sound.test.ts` —— mute 状态不触发 AudioContext
- `[MOD] tests/engine/combat.test.ts` —— 补 1 个 applyTactic 集成用例

### 文档
- `[NEW] docs/incremental-p1-design.md` —— 本文档
- `[MOD] overview.md` —— 追加 P1 完成段落

---

## 3. 数据结构 / 接口变更

### 3.1 新增类型（`src/types/index.ts`）

```ts
/** 单挑动作 */
export type DuelActionType = 'attack' | 'defend' | 'ultimate' | 'retreat';

export interface DuelAction {
  type: DuelActionType;
  by: 'attacker' | 'defender';   // 哪一方发动
}

/** 单挑子状态（嵌入 BattleState.duelState） */
export interface DuelState {
  attackerGeneralId: number;     // 攻方上场武将
  defenderGeneralId: number;     // 守方上场武将
  attackerHp: number;            // 0-100
  defenderHp: number;            // 0-100
  attackerRage: number;          // 怒气 0-100
  defenderRage: number;          // 怒气 0-100
  isDefending: {                 // 本回合是否防御
    attacker: boolean;
    defender: boolean;
  };
  turn: number;                  // 单挑回合（独立计数）
  winner: 'attacker' | 'defender' | null;
  duelBonusApplied: boolean;     // 已否给主战场胜率+15%（防双触发）
}

/** 计策施放结果 */
export interface TacticApplyResult {
  success: boolean;
  tacticId: number;
  executorId: number;            // 执行武将
  side: 'attacker' | 'defender'; // 对哪一侧生效
  effectSummary: string;         // 给人看的简短结果文案
  // effect 副作用通过 patch 后的 BattleState 体现
}
```

### 3.2 现有接口扩展
- `BattleState`（`src/types/index.ts`）：**新增** `duelState?: DuelState; tacticEffects: TacticEffectRecord[]; battleWinBonus: number;`
- `TacticEffectRecord`（同文件）：新 interface，记录已生效的计策 `{ tacticId; side; appliedRound; damageOrDelta }`，用于日志与防重复。
- `GameState`（同文件）：**无需新增顶层字段**，计策/单挑状态全部嵌在 `battleState` 内。
- `BattleLogEntry.type`：**扩展** `'duel' | 'tacticResult'`，仅用于 UI 着色。

### 3.3 关键算法签名

```ts
// src/engine/duel.ts
export function initDuel(
  battleState: BattleState,
  attackerGeneralId: number,
  defenderGeneralId: number,
): BattleState;

export function duelStep(
  state: BattleState,
  action: DuelAction,
): BattleState;
// 注意：单挑回合独立；主战场回合在单挑结束后由 battleNextRound 推进

export function resolveDuelResult(
  state: BattleState,
): { winner: 'attacker' | 'defender'; attackerWinBonus: number; losserBodyLoss: number };

// src/engine/tactic.ts
export function calcTacticSuccessRate(
  tactic: Tactic,
  executorIntel: number,
  defenderIntel: number,
): number; // 0-1

export function applyTactic(
  state: BattleState,
  tacticId: number,
  executorGeneralId: number,
  side: 'attacker' | 'defender',
): { state: BattleState; result: TacticApplyResult };

// src/utils/sound.ts
export interface SoundController {
  playTurn(): void;
  playBattleRound(): void;
  playInternalSuccess(): void;
  playError(): void;
  setEnabled(b: boolean): void;
}
export function getSoundController(): SoundController;
```

### 3.4 新增常量（`src/constants/gameRules.ts`）

```ts
export const DUEL_CONSTANTS = {
  HP_MAX: 100,
  RAGE_MAX: 100,
  RAGE_GAIN_ATTACK: 20,
  RAGE_GAIN_HIT: 15,
  RAGE_GAIN_DEFEND: 10,
  ULTIMATE_THRESHOLD: 50,
  ATTACK_BASE: 10,            // 基础伤害
  ULTIMATE_MULTIPLIER: 2.5,
  DEFEND_REDUCE: 0.5,
  EXECUTION_THRESHOLD: 20,    // 武差 ≥20 概率斩杀（PRD §6.5）
  EXECUTION_PROB: 0.3,
  SURRENDER_LOYALTY: 30,      // 忠<30 概率投降
  BATTLE_WIN_BONUS: 15,       // 单挑胜→主战场胜率 +15
  BODY_LOSS_ON_LOSE: 30,      // 败方体 -30
} as const;

export const TACTIC_CONSTANTS = {
  SUCCESS_INTEL_DIVISOR: 2,   // PRD §6.6: (我智 - 敌智) / 2
  FIRE_SOLDIER_LOSS: 0.20,
  DISRUPT_ATTACK_REDUCE: 0.30,
  SNIPE_TARGET_DAMAGE: 100,
  ROCK_SOLDIER_LOSS: 0.25,
  FLOOD_SOLDIER_LOSS: 0.20,
  BRIBE_LOYALTY_LOSS: 20,
} as const;
```

---

## 4. 时序图（Mermaid）

完整源文件保存至 `docs/sequence-diagram-p1.mermaid`，类图保存至 `docs/class-diagram-p1.mermaid`。

### 4.1 单挑流程（关键路径）

```mermaid
sequenceDiagram
    participant U as User
    participant MP as MilitaryPanel
    participant GS as gameStore
    participant DE as engine/duel
    participant BT as Battle.tsx
    participant DA as DuelArena

    U->>MP: 点击"挑单挑"
    MP->>GS: startDuel(attackerGeneralId, defenderGeneralId)
    GS->>DE: initDuel(battleState, attId, defId)
    DE-->>GS: BattleState{ duelState: {HP100/100, rage 0} }
    GS-->>MP: 更新后的 state
    MP->>BT: navigate('/game/battle')
    BT->>DA: render(duelState)
    loop 直到 duelState.winner !== null
        U->>DA: 选动作(attack/defend/ultimate/retreat)
        DA->>GS: duelAction(action)
        GS->>DE: duelStep(state, action)
        DE-->>GS: 新 state (HP/rage 扣减)
        GS-->>DA: re-render
    end
    GS->>DE: resolveDuelResult(state)
    DE-->>GS: { winner, attackerWinBonus: +15, losserBodyLoss: 30 }
    alt 攻方胜
        GS->>GS: battleState.battleWinBonus += 15
        GS->>GS: 守方武将 body -= 30
        GS->>GS: duelState.duelBonusApplied = true
    else 守方胜 / 平
        GS->>GS: 攻方武将 body -= 30，触发撤退判定
    end
    GS-->>DA: duelState 清除，恢复主战场渲染
    DA-->>U: 显示单挑结算浮层
```

### 4.2 计策施放流程

```mermaid
sequenceDiagram
    participant U as User
    participant MP as MilitaryPanel
    participant GS as gameStore
    participant TE as engine/tactic
    participant BT as Battle.tsx
    participant TD as TacticDialog

    Note over MP: 出征第 5 步：选计策
    U->>MP: 选计策 tacticId
    U->>MP: 点击"出征"
    MP->>GS: startExpedition({commanderId, tacticId, ...})
    GS->>GS: 创建 BattleState，tacticEffects=[]
    MP->>BT: navigate('/game/battle')
    U->>BT: 战斗界面上点击"施计策"
    BT->>TD: openDialog(battleState)
    U->>TD: 选将(executorGeneralId) + 确认
    TD->>GS: useTacticInBattle(tacticId, executorId)
    GS->>TE: calcTacticSuccessRate(tactic, exec.intel, defMaxIntel)
    TE-->>GS: successRate (0-1)
    GS->>TE: applyTactic(state, tacticId, executorId, side)
    TE->>TE: Math.random() < successRate
    alt 成功
        TE->>GS: 修改对应侧 soldiers/body/morale，记录 TacticEffectRecord
        GS-->>BT: 写入 battleState.tacticEffects
        BT->>U: BattleLog 输出 "火计成功！敌兵 -20%"
    else 失败
        TE->>GS: 仅写入日志，effect=null
        GS-->>BT: BattleLog "火计失败"
    end
    GS-->>TD: dialog 关闭
```

---

## 5. 任务列表（按依赖顺序）

> 每条任务至少 3 个文件；第一个必为基础设施。

### T-P1-01  基础设施（P0 前置）
- **文件**：`src/types/index.ts`(MOD) + `src/constants/gameRules.ts`(MOD) + `src/constants/storageKeys.ts`(MOD)
- **依赖**：无
- **优先级**：P0
- **验收**：
  - `npm run typecheck` 0 错误
  - `DUEL_CONSTANTS` / `TACTIC_CONSTANTS` 可被 import
  - `BattleState.duelState?` 与 `tacticEffects` 字段可访问
  - `STORAGE_KEYS.AUDIO_PREFS === 'sanguo.audio'`

### T-P1-02  单挑引擎 + 计策引擎（P0）
- **文件**：`src/engine/duel.ts`(NEW) + `src/engine/tactic.ts`(NEW) + `tests/engine/duel.test.ts`(NEW) + `tests/engine/tactic.test.ts`(NEW)
- **依赖**：T-P1-01
- **优先级**：P0
- **验收**：
  - `npm test` 全绿（27 + 8 = 35 个 case 通过）
  - `duelStep` 在 `ultimate` 且 `rage < 50` 时直接返回原 state
  - `calcTacticSuccessRate` 输出范围 [0, 1]，智差 -50 时仍为正（钳位到 0）
  - `applyTactic` 在 success=false 时不修改 `attacker.soldiers` / `defender.soldiers`

### T-P1-03  Store 集成（P0）
- **文件**：`src/store/gameStore.ts`(MOD) + `src/store/uiStore.ts`(MOD) + `src/utils/sound.ts`(NEW) + `tests/engine/sound.test.ts`(NEW)
- **依赖**：T-P1-01, T-P1-02
- **优先级**：P0
- **验收**：
  - `startDuel` / `duelAction` / `useTacticInBattle` 暴露在 `GameStoreState` 接口
  - 音效 mute 时 `playBattleRound()` 不调用 `AudioContext.resume()`（测试可断言）
  - `battleNextRound` 在 duelState 存在时短路，不推进主战场回合

### T-P1-04  UI 组件（P1）
- **文件**：`src/components/battle/DuelArena.tsx`(NEW) + `src/components/battle/TacticDialog.tsx`(NEW) + `src/components/common/SettingsPanel.tsx`(NEW) + `src/pages/Game/MilitaryPanel.tsx`(MOD) + `src/pages/Game/Battle.tsx`(MOD) + `src/pages/Game/GameLayout.tsx`(MOD) + `src/App.tsx`(MOD)
- **依赖**：T-P1-03
- **优先级**：P1
- **验收**：
  - MilitaryPanel 第 5 步可选计策，点击出征后 tacticId 写入 `ExpeditionConfig`
  - Battle 页面在 `duelState` 存在时渲染 DuelArena 而非 BattleStats
  - TopBar 出现 ⚙ 按钮，点击弹出 SettingsPanel，可切换音效总开关
  - 4 个动作按钮（攻击/防御/必杀/撤退）在怒气 < 50 时必杀置灰

### T-P1-05  测试补全 + 文档（P1）
- **文件**：`tests/engine/combat.test.ts`(MOD) + `docs/incremental-p1-design.md`(NEW) + `overview.md`(MOD)
- **依赖**：T-P1-02, T-P1-03
- **优先级**：P1
- **验收**：
  - `combat.test.ts` 新增 1 个 `applyTactic` 集成用例
  - 全量 `npm test` 至少 36 case 通过
  - `overview.md` 出现 "P1 完成" 段落，列出单挑/计策/音效三大模块

---

## 6. 共享知识（跨文件约定）

### 6.1 命名约定
| 对象 | 命名 | 示例 |
|------|------|------|
| 单挑子状态字段 | `duelState` | `BattleState.duelState` |
| 计策效果记录 | `tacticEffects: TacticEffectRecord[]` | `BattleState.tacticEffects` |
| 单挑动作类型 | `'attack' \| 'defend' \| 'ultimate' \| 'retreat'` | `DuelActionType` |
| 单挑胜率加成 | `battleWinBonus: number` | 直接加到 morale 公式外置变量 |
| 音效 storage key | `STORAGE_KEYS.AUDIO_PREFS` | `'sanguo.audio'` |
| 音效工具函数 | `play*()` 前缀 | `playBattleRound()` |

### 6.2 错误处理约定
- 引擎函数**永远不抛异常**，失败时返回原 state + 一条 `BattleLogEntry.type='info'` 文案说明原因。
- `applyTactic` 失败时 `result.success = false` 且不修改 state。
- `duelAction` 在 `winner !== null` 时直接返回原 state。
- UI 层用 `useUIStore.showToast` 上报玩家错误，不直接 alert。

### 6.3 LocalStorage 扩展约定
- 全部 key 集中在 `STORAGE_KEYS`（`src/constants/storageKeys.ts`）。
- 新增 `AUDIO_PREFS` 保存 `{ audioEnabled: boolean; sfxEnabled: boolean }`，JSON 字符串。
- 默认值：`audioEnabled = true, sfxEnabled = true`。
- `saveStore` **不感知** 音频设置；UI 启动时单独读取。

### 6.4 状态机扩展
- `BattleState.status` 不变（仍是 `'ongoing' | 'attackerWin' | 'defenderWin' | 'retreat'`）。
- 新增隐式状态：`hasDuel: boolean`（通过 `duelState !== undefined` 推导，不入 store）。
- `DuelState.winner` 决定主战场后续：null=进行中，attacker/defender=单挑结束待主战场消化结果。
- 主战场 → 单挑的状态迁移仅发生在 `startDuel` action 内部；单挑 → 主战场通过 `resolveDuelResult` 触发。

### 6.5 战斗日志 type 扩展
| type 值 | 含义 | 颜色 |
|---------|------|------|
| `duel` | 单挑事件 | 紫色 |
| `tacticResult` | 计策结算 | 金色（复用 tactic） |

### 6.6 单测约定
- 文件路径 `tests/engine/*.test.ts` 与 P0 一致。
- 用 `buildInitialState`（`src/engine/__test_helpers.ts`）构造 GameState。
- `applyTactic` / `duelStep` 测试时锁定 `Math.random` mock 避免 flake：
  ```ts
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  ```

---

## 7. 风险与权衡

### 7.1 简化点（P1 与原始文档的差异）
| 原始 | P1 简化 | 影响 |
|------|---------|------|
| 单挑武将完全独立 HP/怒气条 | 复用 `BattleSide.generals[i].body` 作为 HP 上限 100，怒气独立 0-100 | 实现简单，但与原 `body` 字段双义 |
| 计策 14 种 | 沿用 P0 已有的 6 种（PRD §6.6） | 数据零增量 |
| 单挑触发：双方接触 / 手动指令 | 仅在出征面板手动选择"挑单挑"按钮 | 减少 UI 复杂度 |
| 兵种克星 / 地形加成 | 暂不实现，伤害公式沿用 P0 `calcTroopDamage` | 与 PRD §5.5 主公式兼容 |
| 必杀技要求 50% 怒气 | 阈值 = 50，1.5× 伤害（`ULTIMATE_MULTIPLIER=2.5` 系数） | 数值由架构师拍板，UX 验证可调 |
| 音效：Web Audio 合成 | 4 种：月结 / 战斗回合 / 内政成功 / 错误。无 BGM | 体积 0 KB（无外部资源） |

### 7.2 性能边界
- 单挑最多 20 回合（沿用 `MAX_BATTLE_ROUNDS`），每回合仅修改两个 HP/rage 字段，O(1)。
- 计策施放每次 O(1) 数组 push。
- Web Audio 单例懒加载：首次 `playXxx()` 时 `new AudioContext()`，浏览器自动挂起策略下 `resume()` 在用户首次点击后触发。
- LocalStorage 增量：音频设置约 40 字节；存档 schema 不变。

### 7.3 兼容性
- `BattleState` 新增字段对 P0 存档**只增不删**，旧存档加载后这些字段为 `undefined`，使用 `?? 默认值` 兜底：
  ```ts
  const effects = state.tacticEffects ?? [];
  const bonus = state.battleWinBonus ?? 0;
  ```
- `SAVE_FORMAT_VERSION` **不升级**（仍是 1），存档 100% 向后兼容。

---

## 8. 待明确问题

> 需要 PM / 用户决策。工程师可基于**括号内建议默认值**先行实现。

1. **单挑触发权限**：只允许"攻方对守方"挑单挑，还是"守方也可在战斗中选择挑单挑"？
   - 💡 建议：**仅攻方可在出征前主动挑单挑**，简化 UI。
2. **必杀技伤害系数**：`ULTIMATE_MULTIPLIER = 2.5` 是否合理？
   - 💡 建议：暂定 2.5 倍单次伤害（含防御减免），可在 P1.1 微调。
3. **计策施放时机**：仅出征前配置 1 个，还是战斗中可临时施放？
   - 💡 建议：**两者皆可**——出征前选 1 个保底，战斗中可再花金米选将施放（按 PRD §4.3 出征流程 5 步）。
4. **音效总开关粒度**：只有"静音/有声"两态，还是要分"战斗/UI"两路？
   - 💡 建议：**两路**：`audioEnabled`(总) + `sfxEnabled`(战斗音效)；月结/内政走总开关，战斗回合走 sfx。
5. **单挑胜负后的武将处理**：败方武将 body -30 后是否还要继续在主战场出场？
   - 💡 建议：**不可出战**，在 `BattleSide.generals` 中标记 `body <= 0`，主战场跳过该将。
6. **AI 是否会挑单挑**：NPC 攻方是否会在 AI 出征时自动挑单挑？
   - 💡 建议：**P1 不实现**，AI 保持纯数值对撞。P2 再做。
7. **笼络计策对玩家武将生效吗**：笼络会减忠诚，是只对敌方生效还是无差别？
   - 💡 建议：**只对守方武将生效**（攻方施放 → 守方武将 loyalty -= 20）。

---

## 9. 关键决策点（摘要给工程师）

1. **不动 P0 Zustand schema 顶层**，所有新状态嵌在 `BattleState` 内。
2. **复用 P0 测试 helper** `buildInitialState`，单挑/计策单测只需 mock `Math.random`。
3. **音效用 Web Audio 合成音**（OscillatorNode + GainNode），0 KB 外部资源。
4. **单挑为同步子状态机**，不引入 React Context，仅靠 gameStore 驱动重渲染。
5. **必杀怒气门槛 50**，伤害系数 2.5；单挑胜方主战场胜率 +15。
6. **计策成功率**：`baseSuccessRate + (我智-敌智) / 2`，钳位 [0, 1]（PRD §6.6）。
7. **存档版本号不变**，新字段走 `?? 默认值` 兼容。
8. **最大任务数严格 ≤ 5**，本设计落到 5 个任务（已穷尽）。

---

**文档结束。** 摘要请见回传消息。