# 《三国志II：霸王的大陆》网页复刻版 — 系统架构设计

> 角色：架构师 高见远
> 输出对象：工程师 寇豆码
> 文档版本：v1.0 / 2026-06
> 上游输入：PRD v1.0（许清楚）

---

## 0. 关键决策摘要（TL;DR）

| 决策项 | 决策 | 依据 |
|--------|------|------|
| 状态管理 | **Zustand**（3 store 拆分：game/ui/save） | PRD 已锁定；轻量 + persist 中间件 |
| 路由 | **React Router v6**（hashRouter） | 纯前端离线 + CloudStudio 静态部署 |
| UI 库 | **MUI v5**（复杂组件）+ **Tailwind**（布局） | PRD 已锁定；MUI 提供 Modal/Tooltip/Tabs |
| 持久化 | **LocalStorage**（5 手动槽 + 1 自动槽） | PRD 已锁定 P0 |
| 构建工具 | **Vite 5** | PRD 已锁定 |
| 语言 | **TypeScript 5.4+**（strict） | PRD 已锁定 |
| 战斗形式 | **回合制数值对撞**（按 §5.5 公式） | PRD §7 已确认 |
| AI | **规则树**（每月 2-3 条指令） | PRD §7 已确认 |
| 剧本 | **仅 189 董卓之乱** | PRD §7 已确认 |
| 武将数据 | **核心 30 人**（P0），全 237 放 P2 | PRD §7 已确认 |
| 地图 | **简化 SVG**（30 节点 + 路径） | PRD §7 已确认 |
| 音效 | **静音**（P0） | PRD §7 已确认 |
| 测试 | **Vitest**（单元）+ **Playwright**（E2E，P1 起） | 工程实践 |
| 部署 | **CloudStudio 静态托管**（`dist/`） | PRD D7 |

---

# Part A: 系统设计

## 1. 实现方案（Implementation Approach）

### 1.1 核心难点分析

| 难点 | 风险 | 解决策略 |
|------|------|----------|
| **回合驱动数据流** | 状态变更 50+ 处易出 bug | Zustand 单向数据流 + 不可变更新 + Reducer 模式 |
| **数值公式繁多**（内政/战斗/登用/单挑/计策） | 公式手抄易错 | 集中到 `src/engine/formulas/*.ts`，配 Vitest 单测 |
| **AI 规则树** | 行为难预测 | 数据驱动（`AI_RULES` 配置表）+ 确定性顺序 |
| **存档序列化** | 旧存档结构变更后不兼容 | 存档带 `version` 字段 + `migrate()` 函数 |
| **30 城市坐标定位** | 视觉布局差 | 用力导向布局算法预计算坐标，存 `cities.ts` |
| **战斗回合日志** | 状态频繁更新导致重渲染 | Zustand selector + 虚拟列表 + 批量更新 |
| **首次加载性能** | 30 城 + 30 将 + 22 装备同时渲染 | React.lazy 拆分页面 + 静态数据 dynamic import |

### 1.2 框架与库选型

```
┌────────────────────────────────────────────┐
│  Vite 5.x  ← 构建/HMR/Tree-shaking         │
├────────────────────────────────────────────┤
│  React 18.x  ← UI 框架（concurrent 渲染）  │
├────────────────────────────────────────────┤
│  TypeScript 5.4+ (strict mode)             │
├────────────────────────────────────────────┤
│  React Router 6.x (HashRouter)             │
├────────────────────────────────────────────┤
│  Zustand 4.x + persist middleware          │
├────────────────────────────────────────────┤
│  MUI 5.x  (Theme + 复杂组件)               │
│  Tailwind CSS 3.x  (布局/原子化)           │
├────────────────────────────────────────────┤
│  Vitest  ← 单元测试                         │
│  ESLint + Prettier  ← 代码规范             │
└────────────────────────────────────────────┘
```

**架构模式**：MVC 变体
- **Model**: `src/data/*`（静态数据） + `src/engine/*`（业务规则）
- **View**: `src/pages/*` + `src/components/*`（React 组件）
- **Controller**: `src/store/*`（Zustand store，封装状态变更与业务调用）

**为什么不用 Redux Toolkit？**
- Zustand API 更轻量（无 Provider）
- 内置 `persist` 中间件直接对接 LocalStorage
- 团队上手成本低，1 周冲刺友好

### 1.3 模块边界

```
┌────────────────┐   ┌────────────────┐   ┌────────────────┐
│   pages/       │   │   components/  │   │   hooks/       │
│   页面级容器   │←──│   可复用视图    │←──│   副作用封装   │
└────────────────┘   └────────────────┘   └────────────────┘
        │                     │                     │
        ↓                     ↓                     ↓
┌─────────────────────────────────────────────────────────┐
│            store/  (Zustand: game / ui / save)          │
└─────────────────────────────────────────────────────────┘
        │                     │                     │
        ↓                     ↓                     ↓
┌────────────────┐   ┌────────────────┐   ┌────────────────┐
│   engine/      │   │   data/        │   │   constants/   │
│   业务规则     │   │   静态数据     │   │   公式与配置   │
└────────────────┘   └────────────────┘   └────────────────┘
```

**依赖方向（严格单向）**：
- `pages` → `components` → `store` → `engine` → `data`/`constants`
- 禁止反向依赖（ESLint 规则 `import/no-restricted-paths` 校验）

### 1.4 性能策略

| 场景 | 优化手段 |
|------|----------|
| 30 城节点重渲染 | `React.memo(CityNode)` + 自定义 `areEqual`（仅 owner/hasAction 变化时重渲） |
| 战斗日志追加 | 虚拟列表 `react-window`（P0 可选，P1 必须） |
| 武将列表筛选 | `useMemo` 缓存筛选结果 |
| 静态数据 | `import` 时即打包；不放在 LocalStorage |
| 首次加载 | 路由级 `React.lazy()` 拆分 BattlePage |
| 频繁 store 订阅 | `useStore(selector, shallow)` 精细订阅 |

### 1.5 错误处理约定

- **UI 错误**：MUI `<Snackbar>` toast + console.error
- **业务校验失败**：返回 `{ ok: false, reason: string }`，UI 内联提示
- **存档损坏**：catch 后标记 `saveSlots[i].corrupted = true`，主菜单显示「存档损坏」
- **致命错误**：ErrorBoundary 兜底，展示「页面出错」+ 重置按钮

---

## 2. 完整文件列表（File List）

> 路径均相对于项目根目录。所有 `.ts`/`.tsx` 均通过 ESLint strict 校验。

### 2.1 根目录配置

```
package.json                       # npm 依赖与脚本
vite.config.ts                     # Vite 构建配置（base: './'）
tsconfig.json                      # TS strict 模式
tsconfig.node.json                 # Node 环境 TS 配置
tailwind.config.js                 # Tailwind 主题（自定义色板）
postcss.config.js                  # PostCSS（Tailwind + autoprefixer）
.eslintrc.cjs                      # ESLint 规则
.prettierrc                        # 格式化
.gitignore                         # 忽略 node_modules / dist
index.html                         # Vite 入口 HTML
README.md                          # 项目说明
```

### 2.2 源码

```
src/
├── main.tsx                       # ReactDOM.createRoot 入口
├── App.tsx                        # Router + ThemeProvider 根
├── index.css                      # Tailwind 指令 + 全局重置
│
├── types/
│   └── index.ts                   # 所有 TypeScript 类型/接口
│
├── data/
│   ├── cities.ts                  # 30 城市静态数据（id, name, x, y, owner, ...）
│   ├── generals.ts                # 30 武将静态数据（五维 + 装备 + 兵种）
│   ├── equipment.ts               # 22 装备（11 武器 + 8 防具 + 3 书籍）
│   ├── factions.ts                # 7 势力（id, name, color, lord, capital）
│   ├── scenarios.ts               # 剧本元数据（189）
│   ├── formations.ts              # 4 阵型配置（P0 占位）
│   ├── tactics.ts                 # 6 计策配置（P0 占位）
│   └── events.ts                  # 历史事件数据（189：桃园结义等）
│
├── store/
│   ├── gameStore.ts               # 主游戏状态（Zustand + immer）
│   ├── uiStore.ts                 # UI 状态（面板/弹窗/Toast）
│   └── saveStore.ts               # 存档管理（5 手动 + 1 自动）
│
├── engine/
│   ├── turn.ts                    # 回合推进 + 月度结算
│   ├── internal.ts                # 内政 7 项公式
│   ├── combat.ts                  # 战斗数值公式
│   ├── recruit.ts                 # 登用公式
│   ├── ai.ts                      # AI 规则树（按 faction 选动作）
│   ├── event.ts                   # 历史事件触发判定
│   ├── victory.ts                 # 胜利条件检查
│   └── random.ts                  # 确定性随机（seeded RNG）
│
├── pages/
│   ├── MainMenu.tsx               # 主菜单（新游戏/继续/退出）
│   ├── LordSelect.tsx             # 君主选择
│   ├── GameOver.tsx               # 胜利/失败结算
│   └── Game/
│       ├── GameLayout.tsx         # 游戏内通用布局（HUD + 主体）
│       ├── StrategyMap.tsx        # 战略地图（30 城节点）
│       ├── CityPanel.tsx          # 内政面板
│       ├── MilitaryPanel.tsx      # 军事/出征配置
│       ├── Battle.tsx             # 战斗界面
│       └── GeneralDetailModal.tsx # 武将详情
│
├── components/
│   ├── common/
│   │   ├── ConfirmDialog.tsx      # 通用确认弹窗
│   │   ├── Toast.tsx              # 全局 Toast
│   │   ├── ErrorBoundary.tsx      # 错误边界
│   │   └── LoadingScreen.tsx      # 加载页
│   ├── city/
│   │   ├── CityNode.tsx           # 地图城市节点
│   │   ├── CityTooltip.tsx        # 悬停浮窗
│   │   └── CityMapSvg.tsx         # 整张 SVG 地图
│   ├── general/
│   │   ├── GeneralCard.tsx        # 武将卡片
│   │   ├── GeneralRadar.tsx       # 五维雷达图（SVG）
│   │   ├── GeneralList.tsx        # 武将列表
│   │   └── EquipmentChip.tsx      # 装备标签
│   ├── hud/
│   │   ├── TopBar.tsx             # 顶部 HUD（年/月/金/米）
│   │   ├── TurnButton.tsx         # 「下一回合」按钮
│   │   └── FactionBadge.tsx       # 势力徽章
│   ├── battle/
│   │   ├── BattleLog.tsx          # 战斗日志
│   │   ├── BattleStats.tsx        # 双方状态条
│   │   └── BattleResultModal.tsx  # 战斗结果弹窗
│   └── internal/
│       ├── ActionCard.tsx         # 内政指令卡片
│       └── ActionQueue.tsx        # 当回合指令队列
│
├── hooks/
│   ├── useAutoSave.ts             # 每回合自动存档
│   ├── useGameLoop.ts             # 回合推进副作用
│   ├── useLocalStorage.ts         # LocalStorage 通用 hook
│   └── useToast.ts                # Toast 调用 hook
│
├── utils/
│   ├── format.ts                  # 数字/日期/属性格式化
│   ├── logger.ts                  # 日志封装（开发态）
│   └── id.ts                      # ID 生成工具
│
├── theme/
│   ├── muiTheme.ts                # MUI 主题（三国色板）
│   └── tailwindColors.ts          # Tailwind 自定义色（与 MUI 对齐）
│
└── constants/
    ├── gameRules.ts               # 内政 7 项定义、回合常量
    ├── factionColors.ts           # 7 势力颜色映射
    ├── equipmentMeta.ts           # 装备 id↔类型映射
    └── storageKeys.ts             # LocalStorage key 常量
```

### 2.3 测试

```
tests/
├── engine/
│   ├── turn.test.ts
│   ├── combat.test.ts
│   ├── recruit.test.ts
│   ├── ai.test.ts
│   └── victory.test.ts
└── store/
    ├── gameStore.test.ts
    └── saveStore.test.ts
```

### 2.4 静态资源

```
public/
├── favicon.ico
├── fonts/                         # 楷体/思源黑体（如需离线）
└── images/                        # 武将头像（占位 SVG）
```

**总计**：约 75 个源文件（含测试与配置）

---

## 3. 数据结构与接口（Data Structures and Interfaces）

> 完整 TypeScript 接口见 `src/types/index.ts`，类图见 `docs/class-diagram.mermaid`。

### 3.1 核心数据模型

```typescript
// === 武将 ===
interface General {
  id: number;                    // 0-29（P0），0-236（P2）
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
  status: 'wild' | 'serve' | 'dead' | 'prisoner';
  troopType: 'plain' | 'water' | 'mountain';
  soldiers: number;              // 0-9999
  hiddenAge: number;             // 隐藏寿命
  compatibility: number;         // 隐藏相性 0-255
}

// === 城市 ===
interface City {
  id: number;                    // 0-29
  name: string;
  owner: number;                 // 君主/势力 id
  x: number; y: number;          // 地图坐标（SVG 视口 0-1600 / 0-900）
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

// === 势力 ===
interface Faction {
  id: number;                    // 0-6
  name: string;                  // 蜀/魏/吴/...
  lord: number;                  // 君主武将 id
  color: string;                 // 主色（#HEX）
  colorSecondary?: string;       // 副色
  capital: number;               // 初始都城 id
  isPlayer: boolean;             // 是否玩家
}

// === 装备（联合类型） ===
type Equipment = Weapon | Armor | Book;
interface Weapon { id: number; name: string; attackBonus: number; price: number; }
interface Armor  { id: number; name: string; defenseBonus: number; price: number; }
interface Book   { id: number; name: string; intelBonus: number; price: number; }

// === 阵型（P1） ===
interface Formation {
  id: number;
  name: string;                  // 鱼鳞/锋矢/雁行/方圆
  attackBonus: number;
  defenseBonus: number;
  troopType: TroopType;
  description: string;
}

// === 计策（P1） ===
interface Tactic {
  id: number;
  name: string;                  // 火计/虚兵/要击/落石/乱水/笼络
  baseSuccessRate: number;       // 40-80
  cost: number;                  // 金/米消耗
  effect: TacticEffect;
  description: string;
}
type TacticEffect =
  | { type: 'fire'; damage: number }
  | { type: 'disrupt'; attackReduce: number }
  | { type: 'snipe'; singleTargetDamage: number }
  | ...
  ;

// === 历史事件 ===
interface HistoricalEvent {
  id: string;
  name: string;                  // 桃园结义
  year: number;
  cityId: number;
  trigger: EventTrigger;
  effect: EventEffect;
  triggered: boolean;            // 是否已触发（防重复）
}
interface EventTrigger {
  // 例如 189 年 1 月 + 玩家是刘备 + 平原属于刘备
  year: number; month: number;
  factionId?: number; cityId?: number;
}
interface EventEffect {
  // 触发后效果
  addGenerals?: number[];        // 加入武将
  modifyCity?: { cityId: number; field: keyof City; delta: number }[];
  modifyGeneral?: { generalId: number; field: keyof General; delta: number }[];
}

// === 游戏状态（核心） ===
interface GameState {
  version: number;               // 存档版本，迁移用
  year: number;                  // 起始 189
  month: number;                 // 1-12
  turn: number;                  // 回合数
  playerFactionId: number;       // 玩家势力 id
  factions: Faction[];           // 7 个
  allCities: City[];             // 30 个
  allGenerals: General[];        // 30 个
  events: HistoricalEvent[];     // 当前剧本事件池
  pendingActions: InternalAction[]; // 本回合指令队列
  battleState: BattleState | null;  // 进行中的战斗
  log: GameLogEntry[];           // 全局日志
  isGameOver: boolean;
  winnerFactionId: number | null;
}

interface InternalAction {
  id: string;
  cityId: number;
  type: 'rule' | 'disaster' | 'land' | 'commerce' | 'agriculture' | 'search' | 'recruit';
  generalId: number;             // 执行武将
  targetGeneralId?: number;      // 登用目标
}

interface BattleState {
  attacker: BattleSide;
  defender: BattleSide;
  turn: number;
  log: BattleLogEntry[];
  status: 'ongoing' | 'attackerWin' | 'defenderWin' | 'retreat';
}
interface BattleSide {
  factionId: number;
  cityId: number;
  generals: { generalId: number; body: number; soldiers: number }[];
  morale: number;                // 0-100
}

interface GameLogEntry {
  year: number; month: number;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}
interface BattleLogEntry {
  round: number;
  text: string;
}
```

### 3.2 存档元数据

```typescript
interface SaveMeta {
  slot: number;                  // 0-4 手动，-1 自动
  timestamp: number;             // Date.now()
  year: number; month: number;
  playerFactionId: number;
  playerLordName: string;
  citiesOwned: number;           // 玩家城市数
  turnsPlayed: number;
  version: number;
  corrupted?: boolean;
}

interface SaveData {
  meta: SaveMeta;
  state: GameState;
}
```

### 3.3 类图（Mermaid）

> 完整版：`docs/class-diagram.mermaid`

```mermaid
classDiagram
    class General {
      +number id
      +string name
      +number body
      +number strength
      +number intel
      +number charm
      +number loyalty
      +number level
      +number exp
      +number~ weapon
      +number~ armor
      +number~ book
      +number~ cityId
      +GeneralStatus status
      +TroopType troopType
      +number soldiers
      +number hiddenAge
      +number compatibility
    }

    class City {
      +number id
      +string name
      +number owner
      +number x
      +number y
      +number defense
      +number land
      +number commerce
      +number agriculture
      +number ruling
      +number disaster
      +number gold
      +number rice
      +number population
      +number treasure
      +number[] generals
    }

    class Faction {
      +number id
      +string name
      +number lord
      +string color
      +number capital
      +boolean isPlayer
    }

    class Weapon {
      +number id
      +string name
      +number attackBonus
      +number price
    }

    class Armor {
      +number id
      +string name
      +number defenseBonus
      +number price
    }

    class Book {
      +number id
      +string name
      +number intelBonus
      +number price
    }

    class Formation {
      +number id
      +string name
      +number attackBonus
      +number defenseBonus
      +TroopType troopType
    }

    class Tactic {
      +number id
      +string name
      +number baseSuccessRate
      +number cost
      +TacticEffect effect
    }

    class HistoricalEvent {
      +string id
      +string name
      +number year
      +number cityId
      +EventTrigger trigger
      +EventEffect effect
      +boolean triggered
    }

    class InternalAction {
      +string id
      +number cityId
      +ActionType type
      +number generalId
      +number~ targetGeneralId
    }

    class BattleState {
      +BattleSide attacker
      +BattleSide defender
      +number turn
      +BattleLogEntry[] log
      +BattleStatus status
    }

    class BattleSide {
      +number factionId
      +number cityId
      +General~[] generals
      +number morale
    }

    class GameState {
      +number version
      +number year
      +number month
      +number turn
      +number playerFactionId
      +Faction[] factions
      +City[] allCities
      +General[] allGenerals
      +HistoricalEvent[] events
      +InternalAction[] pendingActions
      +BattleState~ battleState
      +GameLogEntry[] log
      +boolean isGameOver
      +number~ winnerFactionId
    }

    class SaveData {
      +SaveMeta meta
      +GameState state
    }

    class GameStore {
      -GameState gameState
      -boolean isInitialized
      +initGame(factionId) void
      +executeInternalAction(action) void
      +executeExpedition(config) void
      +processTurn() TurnResult
      +processAITurn(factionId) void
      +recruitGeneral(cityId, generalId) RecruitResult
      +getCity(id) City~
      +getGeneral(id) General~
    }

    class UIStore {
      -number~ selectedCityId
      -boolean isInternalPanelOpen
      -boolean isMilitaryPanelOpen
      -boolean isBattleViewOpen
      -Toast~ toast
      +selectCity(id) void
      +openInternalPanel(cityId) void
      +closePanel() void
      +showToast(msg, severity) void
    }

    class SaveStore {
      -SaveMeta[5] saveSlots
      -SaveMeta~ autoSaveSlot
      +save(slot, gameState) boolean
      +load(slot) GameState~
      +delete(slot) void
      +autoSave(gameState) void
      +loadAutoSave() GameState~
    }

    class TurnEngine {
      +monthlySettlement(state) GameState
      +advanceTurn(state) GameState
      +checkDisaster(city) boolean
    }

    class CombatEngine {
      +calcEffectiveStrength(general) number
      +calcDamage(attacker, defender) number
      +simulateBattle(state) BattleResult
    }

    class RecruitEngine {
      +calcRecruitRate(executor, target, faction) number
      +tryRecruit(general, target, faction) RecruitResult
    }

    class AIEngine {
      +decideActions(faction, state) InternalAction[]
      +decideExpedition(faction, state) ExpeditionConfig~
    }

    class EventEngine {
      +checkTriggers(state) HistoricalEvent[]
      +applyEvent(event, state) GameState
    }

    class VictoryEngine {
      +checkVictory(state) number~
      +checkGameOver(state) boolean
    }

    GameState "1" *-- "30" City : allCities
    GameState "1" *-- "30" General : allGenerals
    GameState "1" *-- "7" Faction : factions
    GameState "1" *-- "0..*" HistoricalEvent : events
    GameState "1" *-- "0..*" InternalAction : pendingActions
    GameState "1" *-- "0..1" BattleState : battleState
    City "1" o-- "0..10" General : generals
    Faction "1" o-- "1" General : lord
    BattleState "1" *-- "2" BattleSide : attacker/defender
    BattleSide "1" o-- "1..10" General : generals

    Weapon ..|> Equipment
    Armor ..|> Equipment
    Book ..|> Equipment

    GameStore --> GameState : manages
    GameStore --> TurnEngine : delegates
    GameStore --> CombatEngine : delegates
    GameStore --> RecruitEngine : delegates
    GameStore --> AIEngine : delegates
    GameStore --> EventEngine : delegates
    GameStore --> VictoryEngine : delegates
    SaveStore --> SaveData : persists
    SaveData "1" *-- "1" GameState : state
    SaveData "1" *-- "1" SaveMeta : meta
```

---

## 4. 程序调用流程（Program Call Flow）

> 完整时序图见 `docs/sequence-diagram.mermaid`。

### 4.1 新游戏流程

```mermaid
sequenceDiagram
    actor User
    participant MainMenu as MainMenu.tsx
    participant LordSelect as LordSelect.tsx
    participant GameStore as gameStore
    participant SaveStore as saveStore
    participant Engine as engine/*

    User->>MainMenu: 点击「新游戏」
    MainMenu->>LordSelect: navigate('/lord-select')
    User->>LordSelect: 选择君主（例：刘备）
    LordSelect->>GameStore: initGame(factionId=0)
    GameStore->>Engine: deepClone(generals/cities/factions)
    GameStore->>GameStore: 设置 playerFactionId、year=189、month=1
    GameStore->>GameStore: 初始化 isInitialized=true
    LordSelect->>GameStore: 自动存档
    GameStore->>SaveStore: autoSave(gameState)
    SaveStore->>SaveStore: 写入 LocalStorage['sanguo.autosave']
    LordSelect->>User: navigate('/game/strategy')
```

### 4.2 回合推进流程

```mermaid
sequenceDiagram
    actor User
    participant StrategyMap as StrategyMap.tsx
    participant TurnButton as TurnButton.tsx
    participant GameStore as gameStore
    participant TurnEngine as turn.ts
    participant AIEngine as ai.ts
    participant EventEngine as event.ts
    participant VictoryEngine as victory.ts
    participant SaveStore as saveStore

    User->>TurnButton: 点击「下一回合」
    TurnButton->>GameStore: processTurn()
    GameStore->>TurnEngine: monthlySettlement(state)
    Note over TurnEngine: 4 月收金/7 月收米/扣俸禄/人口增长/灾荒判定
    TurnEngine-->>GameStore: updated state
    GameStore->>AIEngine: processAllAITurns(state)
    loop 每个非玩家势力
        AIEngine->>AIEngine: decideActions(faction, state)
        AIEngine-->>GameStore: 2-3 条 InternalAction
        GameStore->>TurnEngine: applyInternalAction(...)
    end
    GameStore->>EventEngine: checkTriggers(state)
    EventEngine-->>GameStore: 新触发的事件
    GameStore->>EventEngine: applyEvent(...)
    GameStore->>TurnEngine: advanceTurn(state)
    Note over TurnEngine: month+=1；month=13 → year+=1, month=1
    GameStore->>VictoryEngine: checkGameOver(state)
    alt 胜利或 250 年
        VictoryEngine-->>GameStore: isGameOver=true
        GameStore->>User: navigate('/game-over')
    else 继续
        GameStore->>SaveStore: autoSave(state)
        SaveStore-->>GameStore: OK
    end
```

### 4.3 内政指令流程

```mermaid
sequenceDiagram
    actor User
    participant CityPanel as CityPanel.tsx
    participant ActionCard as ActionCard.tsx
    participant GameStore as gameStore
    participant Internal as internal.ts
    participant RecruitEngine as recruit.ts
    participant UIStore as uiStore

    User->>CityPanel: 打开内政面板
    CityPanel->>GameStore: 读取 city.generals 列出武将
    User->>ActionCard: 点击「统治」卡片
    ActionCard->>GameStore: executeInternalAction({type:'rule', cityId, generalId})
    GameStore->>Internal: calcInternalEffect('rule', general)
    Note over Internal: ruling += 5 + floor(charm/20)，上限 100
    Internal-->>GameStore: delta
    GameStore->>GameStore: applyToCity(cityId, 'ruling', delta)
    GameStore->>UIStore: showToast('统治度 +8', 'success')

    alt 登用指令
        User->>ActionCard: 选目标武将
        ActionCard->>GameStore: executeInternalAction({type:'recruit', targetGeneralId})
        GameStore->>RecruitEngine: tryRecruit(executor, target, faction)
        RecruitEngine-->>GameStore: { ok, probability }
        alt 概率命中
            GameStore->>GameStore: 武将改 status='serve'、cityId、owner
            GameStore->>UIStore: showToast('登用成功！', 'success')
        else 未中
            GameStore->>UIStore: showToast('登用失败', 'warning')
        end
    end
```

### 4.4 出征战斗流程

```mermaid
sequenceDiagram
    actor User
    participant MilitaryPanel as MilitaryPanel.tsx
    participant GameStore as gameStore
    participant CombatEngine as combat.ts
    participant Battle as Battle.tsx
    participant UIStore as uiStore

    User->>MilitaryPanel: 选主帅/副将/兵力/目标
    MilitaryPanel->>GameStore: executeExpedition(config)
    GameStore->>GameStore: 校验：相邻/兵力/有将/无野战
    GameStore->>GameStore: 生成 BattleState
    GameStore->>UIStore: openBattleView()
    GameStore->>Battle: 渲染战斗界面

    loop 战斗回合（最多 20 轮）
        User->>Battle: 点「下一回合」
        Battle->>GameStore: battleNextRound()
        GameStore->>CombatEngine: simulateOneRound(state)
        CombatEngine->>CombatEngine: 双方各出 1-2 名武将
        CombatEngine->>CombatEngine: calcEffectiveStrength / calcDamage
        CombatEngine-->>GameStore: 新 BattleState + log
    end

    alt 攻击方 win
        GameStore->>GameStore: 目标城 owner=attacker.factionId
        GameStore->>GameStore: 主帅经验 += 50
    else 防守方 win / 撤退
        GameStore->>GameStore: 攻击方武将 soldiers 折损 50%
    end
    GameStore->>UIStore: closeBattleView()
    GameStore->>UIStore: showToast(result message)
```

### 4.5 存档/读档流程

```mermaid
sequenceDiagram
    actor User
    participant MainMenu as MainMenu.tsx
    participant SaveStore as saveStore
    participant LocalStorage as LocalStorage
    participant GameStore as gameStore

    User->>MainMenu: 点击「继续游戏」
    MainMenu->>SaveStore: getAllSlots()
    SaveStore->>LocalStorage: getItem('sanguo.saves')
    LocalStorage-->>SaveStore: JSON string
    SaveStore-->>MainMenu: SaveMeta[]

    alt 选手动存档
        User->>MainMenu: 选 slot 2
        MainMenu->>SaveStore: load(2)
        SaveStore->>LocalStorage: getItem('sanguo.save.2')
        LocalStorage-->>SaveStore: SaveData JSON
        SaveStore->>SaveStore: validate + migrate(version)
        SaveStore-->>GameStore: state
        GameStore->>GameStore: setState(state)
        MainMenu->>User: navigate('/game/strategy')
    else 选自动存档
        User->>MainMenu: 选 autoSave
        MainMenu->>SaveStore: loadAutoSave()
        SaveStore-->>GameStore: state
    end

    Note over GameStore,SaveStore: 存档时机：<br/>1) initGame 后<br/>2) 玩家手动点「保存」<br/>3) 每回合 processTurn 结束
```

---

## 5. 待明确事项（Anything UNCLEAR）

| # | 事项 | 影响 | 默认决策 | 建议确认时机 |
|---|------|------|----------|--------------|
| 1 | 战斗是否允许「撤退」按钮？ | UI/战斗引擎 | P0 允许（消耗兵力 50%，不获得经验） | 工程师开工前 |
| 2 | 同一城多个玩家武将同时执行不同内政？ | 数据结构 | 允许（pendingActions 队列按武将拆分） | T-008 编码前 |
| 3 | 灾荒触发后效果？ | 内政 | `population -= population*0.3`，3 月内 `ruling -= 5` | T-011 |
| 4 | 武将死亡/被俘后装备？ | 武将逻辑 | 死亡→装备回到城市 treasure；被俘→保留 | T-013 |
| 5 | 自动存档是否覆盖手动存档？ | 存档 | 否，分两个 key | T-010 |
| 6 | 「继续游戏」按钮何时高亮？ | UI | 任意手动槽 OR 自动存档存在 | T-022 |
| 7 | 跨城征兵如何实现？ | 内政 | P0 仅本城征兵 | T-013 |
| 8 | 武将经验升级阈值？ | 武将 | `level * 100`（0→100, 1→200, ...） | T-011 |
| 9 | 城池归属变更后武将怎么处理？ | 武将 | 武将 stayAtCity=false 视为「无主」/野将，可登用 | T-015 |
| 10 | 4 月/7 月之外是否还有收金/米？ | 结算 | 无；仅 4 月 commerce×10，7 月 agriculture×10 | T-011 |
| 11 | 同势力 AI 城市间是否互相支援？ | AI | 否（独立决策） | T-014 |
| 12 | 玩家 1 月能否直接出征收城？ | 流程 | 可以；不限制 | T-019 |

> 上述默认决策如无异议，工程师按此实现；若主理人/产品有调整，单独通知。

---

# Part B: 任务分解

## 6. 依赖包列表（Required Packages）

### 6.1 运行时依赖（dependencies）

| 包名 | 版本 | 用途 |
|------|------|------|
| `react` | ^18.3.1 | UI 框架 |
| `react-dom` | ^18.3.1 | React 渲染 |
| `react-router-dom` | ^6.26.0 | HashRouter 路由 |
| `@mui/material` | ^5.16.0 | 组件库（Modal/Snackbar/Tooltip） |
| `@mui/icons-material` | ^5.16.0 | 图标 |
| `@emotion/react` | ^11.13.0 | MUI 样式依赖 |
| `@emotion/styled` | ^11.13.0 | MUI 样式依赖 |
| `zustand` | ^4.5.4 | 状态管理 |
| `immer` | ^10.1.1 | Zustand 不可变更新 |
| `clsx` | ^2.1.1 | className 拼接 |
| `nanoid` | ^5.0.7 | ID 生成 |

### 6.2 开发依赖（devDependencies）

| 包名 | 版本 | 用途 |
|------|------|------|
| `vite` | ^5.4.0 | 构建工具 |
| `@vitejs/plugin-react` | ^4.3.1 | React 插件 |
| `typescript` | ^5.5.4 | 类型系统 |
| `@types/react` | ^18.3.3 | React 类型 |
| `@types/react-dom` | ^18.3.0 | React DOM 类型 |
| `@types/node` | ^20.14.10 | Node 类型 |
| `tailwindcss` | ^3.4.7 | 原子化 CSS |
| `postcss` | ^8.4.40 | Tailwind 依赖 |
| `autoprefixer` | ^10.4.19 | 浏览器前缀 |
| `eslint` | ^8.57.0 | 代码检查 |
| `@typescript-eslint/parser` | ^7.16.0 | TS 解析 |
| `@typescript-eslint/eslint-plugin` | ^7.16.0 | TS 规则 |
| `eslint-plugin-react-hooks` | ^4.6.2 | Hooks 规则 |
| `prettier` | ^3.3.3 | 格式化 |
| `vitest` | ^2.0.4 | 单元测试 |
| `@vitest/ui` | ^2.0.4 | 测试 UI |
| `jsdom` | ^24.1.0 | DOM 测试环境 |

> **注意**：**不**引入以下包（避免冗余）：Redux、Axios、Lodash、styled-components、Ant Design

---

## 7. 任务列表（Task List，按依赖排序）

> 总计 **25 个原子任务**，每任务 0.5-1.5 天可完成。优先级标注：P0（必交付）/P1（扩展）/P2（远期）。

| ID | 标题 | 涉及文件 | 依赖 | 优先级 | 估时 |
|----|------|----------|------|--------|------|
| **T-001** | **项目基础设施（脚手架+配置）** | `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `tailwind.config.js`, `postcss.config.js`, `.eslintrc.cjs`, `.prettierrc`, `.gitignore`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css` | — | P0 | 0.5d |
| **T-002** | **TypeScript 类型系统** | `src/types/index.ts` | T-001 | P0 | 0.5d |
| **T-003** | **静态数据：30 城市** | `src/data/cities.ts` | T-002 | P0 | 0.5d |
| **T-004** | **静态数据：30 武将** | `src/data/generals.ts` | T-002 | P0 | 0.5d |
| **T-005** | **静态数据：22 装备 + 4 阵型 + 6 计策** | `src/data/equipment.ts`, `src/data/formations.ts`, `src/data/tactics.ts` | T-002 | P0 | 0.5d |
| **T-006** | **静态数据：7 势力 + 189 剧本 + 历史事件** | `src/data/factions.ts`, `src/data/scenarios.ts`, `src/data/events.ts` | T-002 | P0 | 0.5d |
| **T-007** | **常量/工具/主题** | `src/constants/gameRules.ts`, `src/constants/factionColors.ts`, `src/constants/equipmentMeta.ts`, `src/constants/storageKeys.ts`, `src/utils/format.ts`, `src/utils/logger.ts`, `src/utils/id.ts`, `src/engine/random.ts`, `src/theme/muiTheme.ts`, `src/theme/tailwindColors.ts` | T-001 | P0 | 0.5d |
| **T-008** | **gameStore：游戏核心状态** | `src/store/gameStore.ts` | T-002, T-003, T-004, T-005, T-006 | P0 | 1d |
| **T-009** | **uiStore：UI 状态** | `src/store/uiStore.ts` | T-001 | P0 | 0.5d |
| **T-010** | **saveStore：存档管理** | `src/store/saveStore.ts`, `src/hooks/useLocalStorage.ts` | T-001, T-008 | P0 | 0.5d |
| **T-011** | **回合推进 + 月度结算引擎** | `src/engine/turn.ts`, `src/engine/internal.ts` | T-007, T-008 | P0 | 1d |
| **T-012** | **战斗数值引擎** | `src/engine/combat.ts` | T-007, T-008 | P0 | 1d |
| **T-013** | **登用引擎 + 武将经验升级** | `src/engine/recruit.ts` | T-007, T-008 | P0 | 0.5d |
| **T-014** | **AI 规则树引擎** | `src/engine/ai.ts` | T-008, T-011 | P0 | 1d |
| **T-015** | **历史事件 + 胜利判定引擎** | `src/engine/event.ts`, `src/engine/victory.ts` | T-008 | P0 | 0.5d |
| **T-016** | **主菜单 + 君主选择页** | `src/pages/MainMenu.tsx`, `src/pages/LordSelect.tsx` | T-008, T-009, T-010 | P0 | 0.5d |
| **T-017** | **战略地图页 + 城市节点组件** | `src/pages/Game/GameLayout.tsx`, `src/pages/Game/StrategyMap.tsx`, `src/components/city/CityNode.tsx`, `src/components/city/CityTooltip.tsx`, `src/components/city/CityMapSvg.tsx`, `src/components/hud/TopBar.tsx`, `src/components/hud/TurnButton.tsx`, `src/components/hud/FactionBadge.tsx` | T-008, T-009, T-015 | P0 | 1d |
| **T-018** | **内政面板 + 指令队列** | `src/pages/Game/CityPanel.tsx`, `src/components/internal/ActionCard.tsx`, `src/components/internal/ActionQueue.tsx`, `src/components/general/GeneralList.tsx`, `src/components/general/GeneralCard.tsx` | T-008, T-009, T-011, T-013 | P0 | 1d |
| **T-019** | **军事面板（出征配置）** | `src/pages/Game/MilitaryPanel.tsx` | T-008, T-009, T-012 | P0 | 1d |
| **T-020** | **战斗界面 + 战斗日志** | `src/pages/Game/Battle.tsx`, `src/components/battle/BattleLog.tsx`, `src/components/battle/BattleStats.tsx`, `src/components/battle/BattleResultModal.tsx` | T-008, T-009, T-012 | P0 | 1d |
| **T-021** | **武将详情 + 雷达图 + 装备标签** | `src/pages/Game/GeneralDetailModal.tsx`, `src/components/general/GeneralRadar.tsx`, `src/components/general/EquipmentChip.tsx` | T-018 | P0 | 0.5d |
| **T-022** | **存档读档 UI + GameOver 页** | `src/pages/GameOver.tsx`, `src/hooks/useAutoSave.ts`, `src/components/common/ConfirmDialog.tsx`, `src/components/common/Toast.tsx` | T-010, T-015 | P0 | 0.5d |
| **T-023** | **通用组件 + 错误边界 + 路由集成** | `src/components/common/ErrorBoundary.tsx`, `src/components/common/LoadingScreen.tsx`, `src/App.tsx`(路由), `src/hooks/useGameLoop.ts`, `src/hooks/useToast.ts` | T-016, T-017, T-018, T-019, T-020, T-021, T-022 | P0 | 0.5d |
| **T-024** | **单元测试（核心引擎）** | `tests/engine/turn.test.ts`, `tests/engine/combat.test.ts`, `tests/engine/recruit.test.ts`, `tests/engine/ai.test.ts`, `tests/engine/victory.test.ts`, `tests/store/gameStore.test.ts`, `tests/store/saveStore.test.ts` | T-011~T-015 | P0 | 0.5d |
| **T-025** | **联调 + Bug 修复 + CloudStudio 部署** | `README.md`, `vite.config.ts`(base 调整), 全部源文件 | T-001~T-024 | P0 | 1d |

### 7.1 任务依赖图

```mermaid
graph LR
  T001[T-001 项目脚手架] --> T002[T-002 类型系统]
  T002 --> T003[T-003 城市数据]
  T002 --> T004[T-004 武将数据]
  T002 --> T005[T-005 装备/阵型/计策数据]
  T002 --> T006[T-006 势力/剧本/事件数据]
  T001 --> T007[T-007 常量/工具/主题]
  T003 & T004 & T005 & T006 --> T008[T-008 gameStore]
  T001 --> T009[T-009 uiStore]
  T001 & T008 --> T010[T-010 saveStore]
  T007 & T008 --> T011[T-011 回合/结算]
  T007 & T008 --> T012[T-012 战斗引擎]
  T007 & T008 --> T013[T-013 登用引擎]
  T008 & T011 --> T014[T-014 AI 引擎]
  T008 --> T015[T-015 事件/胜利]
  T008 & T009 & T010 --> T016[T-016 主菜单/君主选择]
  T008 & T009 & T015 --> T017[T-017 战略地图]
  T008 & T009 & T011 & T013 --> T018[T-018 内政面板]
  T008 & T009 & T012 --> T019[T-019 军事面板]
  T008 & T009 & T012 --> T020[T-020 战斗界面]
  T018 --> T021[T-021 武将详情]
  T010 & T015 --> T022[T-022 存档/GameOver]
  T016 & T017 & T018 & T019 & T020 & T021 & T022 --> T023[T-023 路由+通用组件]
  T011 & T012 & T013 & T014 & T015 --> T024[T-024 单元测试]
  T023 & T024 --> T025[T-025 联调+部署]
```

### 7.2 D1-D7 冲刺映射

| Day | 主要任务 | 验收标准 |
|-----|----------|----------|
| **D1** | T-001, T-002, T-003, T-004, T-005, T-006, T-007 | `npm run dev` 启动；TS 编译 0 报错；`/lord-select` 静态数据列表可渲染 |
| **D2** | T-008, T-009, T-010 | `initGame()` 后 store 内 `gameState` 含 30 城 30 将；5 槽存档可保存/读取 |
| **D3** | T-011, T-012, T-013, T-014, T-015 | Vitest 5 个引擎测试全绿；`processTurn()` 月度结算数值正确 |
| **D4** | T-016, T-017, T-018 | 主菜单→选君主→地图；点击城市→内政面板；执行指令后 toast 反馈 |
| **D5** | T-019, T-020, T-021 | 出征配置→战斗界面→回合制推进→结果结算；武将详情弹窗可看五维 |
| **D6** | T-022, T-023 | 存档槽位 UI + 自动存档 + GameOver 弹窗；所有页面路由通 |
| **D7** | T-024, T-025 | 测试全绿；Vite build 通过；CloudStudio 部署成功；端到端走通 1 回合 |

### 7.3 任务验收清单（每任务 Exit Criteria）

- **T-001**：`npm run dev` 成功启动空白页；`npm run build` 0 错误；ESLint/Prettier 0 警告
- **T-002**：`tsc --noEmit` 0 错误；类型导出覆盖 PRD §5 + §3.1 全部接口
- **T-003**：30 条城市数据；id 0-29 唯一；`owner` 字段符合 189 剧本初始分布
- **T-004**：30 条武将数据；五维之和符合 FC 原版（±5 容差）；`status` 全部初始为 `serve` 或 `wild`
- **T-005**：22 条装备 + 4 阵型 + 6 计策；id 唯一
- **T-006**：7 势力；初始都城与原版一致；189 剧本事件 ≥ 2 条
- **T-007**：`formatNumber(12345)` → `"12,345"`；`seededRandom(seed=1)` 第一次返回 0.134…
- **T-008**：`initGame(0)` 后 `gameState` 完整；`executeInternalAction` 后状态变更；selector 订阅精准
- **T-009**：`selectCity(5)` 后 `selectedCityId === 5`；toast 3 秒后自动消失
- **T-010**：5 槽 + 1 自动槽；写读对称；损坏存档返回 `null` 并标记 `corrupted`
- **T-011**：`monthlySettlement(189, 4, city)` 后 `city.gold += city.commerce * 10`；灾荒判定符合公式
- **T-012**：`calcDamage(关羽, 张飞)` 返回 20-60 之间；`simulateBattle` 20 轮内必出胜负
- **T-013**：`calcRecruitRate` 返回 0-100；`tryRecruit` 50% 概率成功（mock）
- **T-014**：`decideActions(曹操, state)` 返回 2-3 条 `InternalAction`；不重复同 type
- **T-015**：`checkVictory(state)` 在玩家拥有 30 城时返回玩家 factionId；`checkGameOver` 在 year≥250 时返回 true
- **T-016**：3 个按钮可见且可点；选刘备后跳 `/game/strategy`
- **T-017**：30 城节点正确显示位置与颜色；点击 → 内政面板弹出；下一回合按钮可用
- **T-018**：7 个指令卡片可点；执行后数值实时变化；指令队列显示
- **T-019**：可选主帅/副将/兵力/目标；出征按钮校验后调起战斗
- **T-020**：战斗回合日志滚动；自动播放/下一回合/撤退 3 按钮；结果弹窗
- **T-021**：五维雷达图 5 边形；装备槽 Chip 显示
- **T-022**：5 槽存档列表 + 读档按钮；GameOver 页面显示胜/负原因
- **T-023**：所有页面路由可达；刷新不丢失状态（自动存档）；ErrorBoundary 兜底
- **T-024**：Vitest 覆盖率 ≥ 80%（engine）
- **T-025**：`npm run build` 产物 < 500KB gzip；CloudStudio URL 可访问；端到端 1 回合无 bug

---

## 8. 共享知识（Shared Knowledge）

### 8.1 命名规范

| 类别 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase.tsx | `CityPanel.tsx` |
| 工具/引擎 | camelCase.ts | `combat.ts`, `recruit.ts` |
| 类型/接口 | PascalCase，I 前缀**禁止** | `interface General` |
| 枚举值 | camelCase 字符串 | `'serve'`, `'wild'` |
| Zustand store | `xxxStore` 后缀 | `gameStore`, `uiStore` |
| 常量 | UPPER_SNAKE_CASE | `STORAGE_KEYS`, `MAX_GENERALS_PER_CITY` |
| CSS class | Tailwind 原子类 + 自定义 `sk-` 前缀 | `sk-card`, `sk-hud` |
| Mermaid 文件 | kebab-case.mermaid | `class-diagram.mermaid` |

### 8.2 颜色 / 样式变量

**势力色板**（`src/constants/factionColors.ts` + Tailwind/MUI 同步）：

| 势力 | 主色 | Tailwind class | MUI palette |
|------|------|----------------|-------------|
| 蜀（刘备） | `#E74C3C` 朱红 | `bg-sk-shu` | `error.main` 邻近 |
| 魏（曹操） | `#2C3E50` 深蓝 | `bg-sk-wei` | `primary.main` |
| 吴（孙策） | `#27AE60` 翠绿 | `bg-sk-wu` | `success.main` 邻近 |
| 群雄（董卓） | `#8E44AD` 紫 | `bg-sk-qunxiong` | `secondary.main` |
| 群雄（袁绍） | `#F39C12` 金黄 | `bg-sk-yuanshao` | `warning.main` 邻近 |
| 群雄（公孙瓒） | `#16A085` 青 | `bg-sk-gongsun` | `info.main` 邻近 |
| 群雄（刘璋） | `#D35400` 橙 | `bg-sk-liuzhang` | — |

**字体**：
- 标题：`"STKaiti", "KaiTi", "STZhongsong", serif`
- 正文：`"PingFang SC", "Source Han Sans CN", system-ui, sans-serif`

**字号**：
- HUD 数值：`text-2xl font-bold`
- 武将姓名：`text-base font-semibold`
- 描述文字：`text-sm text-gray-600`

### 8.3 错误处理约定

```typescript
// 业务结果统一返回 Result 类型
type Result<T = void> = { ok: true; value?: T } | { ok: false; reason: string };

// 引擎函数推荐签名
function calcDamage(att: General, def: General): {
  damage: number;
  breakdown: { base: number; armor: number; morale: number; random: number };
};

// Store action 推荐签名
function executeInternalAction(action: InternalAction): Result;
```

- **绝不**在引擎函数内 throw 业务错误（仅 throw 编程错误）
- 所有 UI 输入必须先经过 store action 校验
- 存档读取失败：标记 `corrupted=true` + console.error，不抛异常到 UI

### 8.4 国际化 / 文案

- **全部简体中文**（PRD 锁定）
- 文案集中到 `src/constants/gameRules.ts` 的 `MESSAGES` 对象
- 武将名 / 城市名 / 装备名 直接用中文，不做 key
- 日志/战斗文本使用模板字符串，例如：`\`${attacker.name} 对 ${defender.name} 造成 ${damage} 点伤害\``

### 8.5 性能约定

- 列表渲染 ≥ 10 项 → `React.memo`
- 复杂计算 → `useMemo([deps])`
- 事件回调 → `useCallback`
- Store 订阅 → `useStore(selector, shallow)`
- 静态数据不放在 store 内

### 8.6 Git 提交规范

- `feat:` 新功能 / `fix:` 修 bug / `refactor:` 重构 / `test:` 测试 / `docs:` 文档 / `chore:` 杂项
- 一个任务一个 commit，commit message 含任务 ID：例如 `feat(T-008): implement gameStore with init/turn/internal actions`

### 8.7 LocalStorage Key 规范

```typescript
// src/constants/storageKeys.ts
export const STORAGE_KEYS = {
  SAVE_SLOT_PREFIX: 'sanguo.save.',     // + slot(0-4)
  AUTOSAVE: 'sanguo.autosave',
  UI_PREFS: 'sanguo.ui',                // 主题/音量
  LAST_SLOT: 'sanguo.lastSlot',         // 继续游戏默认
} as const;
```

总 LocalStorage 占用预估：1 存档 ≈ 30KB（30 城 + 30 将 + 日志），5 槽 + 1 自动 = 180KB < 5MB 限制。

---

## 9. 附录

### 9.1 状态管理结构（Zustand）

```
gameStore (持久化)         uiStore (非持久化)        saveStore (持久化)
  └─ GameState               └─ selectedCityId        └─ saveSlots[5]
  └─ isInitialized           └─ isInternalPanelOpen   └─ autoSaveSlot
  └─ actions:                └─ isBattleViewOpen      └─ actions: save/load/delete
     - initGame              └─ toast                 
     - executeInternal       └─ modal                 
     - executeExpedition     └─ actions: select/open
     - processTurn              close/show
     - processAITurn         
     - recruitGeneral        
     - queries: getCity/General
```

### 9.2 引擎模块依赖

```
turn.ts ──> internal.ts ──> constants
  │                              │
  ├──> recruit.ts                │
  ├──> event.ts                  │
  ├──> ai.ts ──> turn.ts         │
  └──> victory.ts                │
                                 │
combat.ts ──> constants, random.ts
```

### 9.3 路由表

| Path | Component | 说明 |
|------|-----------|------|
| `/` | `MainMenu` | 主菜单 |
| `/lord-select` | `LordSelect` | 君主选择 |
| `/game/strategy` | `GameLayout` + `StrategyMap` | 战略地图（默认） |
| `/game/city/:id` | `GameLayout` + `CityPanel` | 内政面板（叠加在地图上） |
| `/game/military` | `GameLayout` + `MilitaryPanel` | 出征配置 |
| `/game/battle` | `GameLayout` + `Battle` | 战斗界面（独占） |
| `/game/general/:id` | `GeneralDetailModal` | 武将详情（弹窗） |
| `/game-over` | `GameOver` | 胜利/失败页 |

---

## 文档结束

- 主文档：`D:\download\sanguo\architecture_网页复刻版.md`
- 类图：`D:\download\sanguo\docs\class-diagram.mermaid`
- 时序图：`D:\download\sanguo\docs\sequence-diagram.mermaid`

请工程师寇豆码按 T-001 → T-025 顺序实施。每个任务有明确的文件列表、依赖、验收标准；如遇歧义参考 §5 待明确事项的默认决策或向主理人/产品确认。
