/**
 * 三国志II 复刻版 - 完整类型系统
 * 与 docs/class-diagram.mermaid 保持一致
 */

// ============================================================
// 基础枚举
// ============================================================

/** 武将状态 */
export type GeneralStatus = 'wild' | 'serve' | 'dead' | 'prisoner';

/** 兵种 */
export type TroopType = 'plain' | 'water' | 'mountain';

/** 内政指令类型 */
export type ActionType =
  | 'rule'       // 统治
  | 'disaster'   // 防灾
  | 'land'       // 土地开发
  | 'commerce'   // 商业
  | 'agriculture'// 农业
  | 'search'     // 搜索
  | 'recruit';   // 登用

/** 战斗状态 */
export type BattleStatus = 'ongoing' | 'attackerWin' | 'defenderWin' | 'retreat';

/** 战斗日志条目 */
export interface BattleLogEntry {
  round: number;
  text: string;
  type?: 'info' | 'attack' | 'tactic' | 'death' | 'retreat' | 'duel' | 'tacticResult';
}

/** 全局日志条目 */
export interface GameLogEntry {
  year: number;
  month: number;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

/** 统一结果类型 */
export type Result<T = void> =
  | { ok: true; value?: T }
  | { ok: false; reason: string };

// ============================================================
// 实体
// ============================================================

/** 武将 */
export interface General {
  id: number;                    // 0-29 (P0)
  name: string;
  body: number;                  // 体 0-100
  strength: number;              // 武 0-100
  intel: number;                 // 智 0-100
  charm: number;                 // 德 0-100
  loyalty: number;               // 忠 0-100
  level: number;                 // 0-8
  exp: number;                   // 0-255
  weapon: number | null;         // 武器 id
  armor: number | null;          // 防具 id
  book: number | null;           // 书籍 id
  cityId: number | null;         // 所在城市
  status: GeneralStatus;
  troopType: TroopType;
  soldiers: number;              // 带兵数
  hiddenAge: number;             // 隐藏寿命
  compatibility: number;         // 隐藏相性 0-255
}

/** 城市 */
export interface City {
  id: number;                    // 0-29
  name: string;
  owner: number;                 // 君主 id
  x: number;
  y: number;
  defense: number;               // 0-100
  land: number;                  // 0-999
  commerce: number;              // 0-999
  agriculture: number;           // 0-999
  ruling: number;                // 0-100
  disaster: number;              // 0-99
  gold: number;                  // 0-9999
  rice: number;                  // 0-9999
  population: number;            // 0-999900
  treasure: number;              // 0-99
  generals: number[];            // 武将 id 列表（上限 10）
}

/** 势力 */
export interface Faction {
  id: number;
  name: string;
  lord: number;                  // 君主武将 id
  color: string;                 // 主色
  colorSecondary?: string;
  capital: number;               // 初始都城 id
  isPlayer: boolean;
}

// ============================================================
// 装备
// ============================================================

export interface Weapon {
  id: number;
  name: string;
  attackBonus: number;
  price: number;
}

export interface Armor {
  id: number;
  name: string;
  defenseBonus: number;
  price: number;
}

export interface Book {
  id: number;
  name: string;
  intelBonus: number;
  price: number;
}

export type Equipment = Weapon | Armor | Book;

// ============================================================
// 阵型 / 计策 / 事件
// ============================================================

export interface Formation {
  id: number;
  name: string;
  attackBonus: number;
  defenseBonus: number;
  troopType: TroopType;
  description: string;
}

export type TacticEffect =
  | { type: 'fire'; damage: number }
  | { type: 'disrupt'; attackReduce: number }
  | { type: 'snipe'; singleTargetDamage: number }
  | { type: 'flood'; damage: number }
  | { type: 'rock'; damage: number }
  | { type: 'bribe'; loyaltyReduce: number };

export interface Tactic {
  id: number;
  name: string;
  baseSuccessRate: number;
  cost: number;
  effect: TacticEffect;
  description: string;
}

export interface EventTrigger {
  year: number;
  month: number;
  factionId?: number;
  cityId?: number;
  generalId?: number;
}

export interface EventEffect {
  addGenerals?: { generalId: number; cityId: number }[];
  modifyCity?: { cityId: number; field: keyof City; delta: number }[];
  modifyGeneral?: { generalId: number; field: keyof General; delta: number }[];
  message?: string;
}

export interface HistoricalEvent {
  id: string;
  name: string;
  trigger: EventTrigger;
  effect: EventEffect;
  triggered: boolean;
}

// ============================================================
// 内政 / 战斗
// ============================================================

export interface InternalAction {
  id: string;
  cityId: number;
  type: ActionType;
  generalId: number;
  targetGeneralId?: number;
}

export interface BattleSide {
  factionId: number;
  cityId: number;
  generals: { generalId: number; body: number; soldiers: number }[];
  morale: number;
}

export interface BattleState {
  attacker: BattleSide;
  defender: BattleSide;
  turn: number;
  log: BattleLogEntry[];
  status: BattleStatus;
  formationAttacker?: number;
  formationDefender?: number;
  isAutoPlay: boolean;
  // ===== P1 增量（全部可选，老存档 ?? 默认值 兜底）=====
  /** 单挑子战斗状态；存在即代表主战场进入单挑子回合 */
  duelState?: DuelState;
  /** 战斗中已生效的计策效果记录 */
  tacticEffects?: TacticEffectRecord[];
  /** 单挑胜方对主战场的胜率加成（0.0 - 1.0；P1 约定 0.15） */
  battleWinBonus?: number;
}

// ============================================================
// 游戏状态 / 存档
// ============================================================

export interface GameState {
  version: number;
  year: number;
  month: number;
  turn: number;
  playerFactionId: number;
  factions: Faction[];
  allCities: City[];
  allGenerals: General[];
  events: HistoricalEvent[];
  pendingActions: InternalAction[];
  battleState: BattleState | null;
  log: GameLogEntry[];
  isGameOver: boolean;
  winnerFactionId: number | null;
  seed: number;
}

export interface SaveMeta {
  slot: number;                  // 0-4 手动，-1 自动
  timestamp: number;
  year: number;
  month: number;
  playerFactionId: number;
  playerLordName: string;
  citiesOwned: number;
  turnsPlayed: number;
  version: number;
  corrupted?: boolean;
  empty?: boolean;
}

export interface SaveData {
  meta: SaveMeta;
  state: GameState;
}

// ============================================================
// P1 增量：单挑 / 计策 类型（嵌入 BattleState）
// 命名约定：与设计文档 §3 + team-lead 任务规范一致
// ============================================================

/** 单挑动作枚举（双方独立选择） */
export type DuelActionType = 'attack' | 'defend' | 'critical' | 'flee';

/** 单挑动作（设计文档 §3.1 / team-lead T03 store API 约定） */
export interface DuelAction {
  type: DuelActionType;
  by: 'attacker' | 'defender';
}

/** 兼容别名：UI 组件历史叫法 */
export type DuelActionChoice = DuelAction;

/**
 * 单挑子状态。
 * - `duelStatus`: 状态机阶段。'idle' 未开始；'attacker_chose' 攻方已选等守方；
 *   'in_progress' 双方已选正在结算；'finished' 已分胜负。
 * - `turns`: 已进行回合数（含当前）。
 * - `logs`: 纯文本战斗日志（每回合 push 2-3 条）。
 * - `rage` / `hp`: 双方独立值，0-100。
 * - `action`: 本回合双方已选动作（结算后清空，回合末保留以便 UI 高亮）。
 */
export interface DuelState {
  attackerId: number;
  defenderId: number;
  /** 0-100 */
  hp: { attacker: number; defender: number };
  /** 0-100，怒气达到 50 才允许必杀 */
  rage: { attacker: number; defender: number };
  /** 已进行回合数（含当前未结算回合） */
  turns: number;
  /** 状态机阶段 */
  duelStatus: 'idle' | 'attacker_chose' | 'in_progress' | 'finished';
  /** 战斗日志 */
  logs: string[];
  /** 本回合双方动作；finished 时为空 */
  action?: {
    attacker: DuelActionType;
    defender: DuelActionType;
  };
  /** 是否有一方撤退（isFlee=true 走撤退结算） */
  isFlee?: boolean;
  /** 胜方（'finished' 时填） */
  winner?: 'attacker' | 'defender';
}

/** 单挑结算结果 */
export interface DuelResult {
  winnerSide: 'attacker' | 'defender';
  /** 胜方武将引用（id 即可，但保留 General 引用便于后续 UI） */
  winnerGeneral: General;
  /** 败方最终 HP（0-100） */
  loserHp: number;
  /** 是否由撤退触发胜负 */
  isFlee: boolean;
  /** 共消耗回合数 */
  roundsUsed: number;
}

/** P1 计策类型字面量联合（6 种） */
export type TacticType =
  | 'dissent'        // 离间：target 忠诚 -15
  | 'false_report'   // 伪报：target 武将命中率 -0.2 / 2 回合
  | 'fire'           // 火攻：target 兵力 -10%
  | 'spy'            // 内应：target 武将下一战行动延迟
  | 'chaos'          // 混乱：全体守方命中率 -0.15
  | 'raid';          // 袭击：战前守方士气 -10

/** 计策效果记录（嵌入 BattleState.tacticEffects[]） */
export interface TacticEffectRecord {
  /** 计策类型（6 种之一） */
  type: TacticType;
  /** 来源武将 id（施计方） */
  source: number;
  /** 持续回合数；0 表示瞬时 */
  durationTurns: number;
  /** 自由元数据：随 type 变化（如 loyaltyDelta / moraleDelta / hitRateDelta） */
  metadata: Record<string, number | string | boolean>;
}

// ============================================================
// 出征配置
// ============================================================

export interface ExpeditionConfig {
  fromCityId: number;
  toCityId: number;
  commanderId: number;
  generalIds: number[];
  formationId?: number;
  tacticId?: number;
}

// ============================================================
// 结算 / 月度
// ============================================================

export interface TurnResult {
  events: GameLogEntry[];
  battleResult?: {
    attackerWin: boolean;
    capturedCityId?: number;
    capturedGenerals: number[];
  };
  monthlyReport: {
    goldDelta: number;
    riceDelta: number;
    populationDelta: number;
    salaryPaid: number;
    disasters: { cityId: number; name: string }[];
  };
  triggeredEvents: string[];
}
