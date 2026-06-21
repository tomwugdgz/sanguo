/** 游戏核心状态 (Zustand + Immer) */
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { produce } from 'immer';
import type {
  GameState, General, City, Faction, InternalAction, BattleState, ActionType, ExpeditionConfig,
  DuelAction, DuelState,
} from '@/types';
import { CITIES_DATA, CITY_BY_ID } from '@/data/cities';
import { GENERALS_DATA, GENERAL_BY_ID } from '@/data/generals';
import { FACTIONS_DATA } from '@/data/factions';
import { HISTORICAL_EVENTS } from '@/data/events';
import { STARTING_YEAR, STARTING_MONTH, SAVE_FORMAT_VERSION, MAX_GENERALS_PER_CITY, DUEL_CONSTANTS } from '@/constants';
import { processTurn, applyInternalActions } from '@/engine/turn';
import { simulateOneRound, retreat, resolveGeneralFate, gainExp } from '@/engine/combat';
import { checkGameOver, checkVictory } from '@/engine/victory';
import { tryRecruit } from '@/engine/recruit';
import { applyAITurns } from '@/engine/ai';
import { initDuel as engineInitDuel, duelStep, resolveDuelResult } from '@/engine/duel';
import { calcTacticSuccess } from '@/engine/tactic';
import { newId } from '@/utils/id';
import { getAdjacentCities } from '@/data/cities';
import { useUIStore } from '@/store/uiStore';

export interface GameStoreState {
  gameState: GameState | null;
  isInitialized: boolean;

  // ===== 核心 actions =====
  initGame: (factionId: number) => void;
  loadGame: (state: GameState) => void;
  reset: () => void;

  // 内政
  executeInternalAction: (action: Omit<InternalAction, 'id'>) => void;
  clearPendingActions: () => void;
  undoLastAction: () => void;

  // 出征 / 战斗
  startExpedition: (config: ExpeditionConfig) => void;
  battleNextRound: () => void;
  battleRetreat: () => void;
  endBattle: () => void;

  // ===== P1 增量：单挑 + 计策 =====
  /** 发起单挑（攻方在战斗/出征流程中点击"挑单挑"时调用） */
  startDuel: (attackerGeneralId: number, defenderGeneralId: number) => void;
  /** 单挑中每一方选择动作（by 标识哪一方） */
  duelAction: (action: DuelAction) => void;
  /** 战斗中使用计策 */
  useTacticInBattle: (
    tacticId: number,
    executorGeneralId: number,
    side: 'attacker' | 'defender',
  ) => void;

  // 登用 (从内政面板)
  recruitGeneral: (executorId: number, targetId: number, cityId: number) => void;

  // 回合
  processTurn: () => void;

  // 武将
  updateGeneral: (id: number, patch: Partial<General>) => void;
  updateCity: (id: number, patch: Partial<City>) => void;

  // 查询
  getCity: (id: number) => City | undefined;
  getGeneral: (id: number) => General | undefined;
  getFaction: (id: number) => Faction | undefined;
  getPlayerCities: () => City[];
  getPlayerGenerals: () => General[];
}

function buildInitialState(factionId: number): GameState {
  // 深拷贝静态数据
  const allCities: City[] = JSON.parse(JSON.stringify(CITIES_DATA));
  const allGenerals: General[] = JSON.parse(JSON.stringify(GENERALS_DATA));
  const factions: Faction[] = JSON.parse(JSON.stringify(FACTIONS_DATA));
  factions.forEach((f) => (f.isPlayer = f.id === factionId));

  // 重新分配武将到城市
  // 玩家 0 势力(蜀): 刘备/关张 在并州(2) ; 1势力(魏): 曹操+在陈留(10) ; 2势力(吴): 孙策+在建业(17)
  for (const g of allGenerals) {
    g.cityId = null;
    g.status = 'serve';
  }
  // 0蜀(刘备派)在并州(id=2)
  for (const id of [0, 1, 2]) {
    const g = allGenerals.find((x) => x.id === id);
    if (g) {
      g.cityId = 2;
      allCities[2].generals.push(id);
    }
  }
  // 散将：赵云归公孙瓒势力(在幽州id=1)
  for (const id of [3]) {
    const g = allGenerals.find((x) => x.id === id);
    if (g) {
      g.cityId = 1;
      allCities[1].generals.push(id);
    }
  }
  // 1魏(曹操派)在陈留(id=10)  10-19
  for (const id of [10, 11, 12, 15, 16, 17, 18]) {
    const g = allGenerals.find((x) => x.id === id);
    if (g) {
      g.cityId = 10;
      allCities[10].generals.push(id);
    }
  }
  // 曹仁/曹洪 冀州(id=4)
  for (const id of [13, 14]) {
    const g = allGenerals.find((x) => x.id === id);
    if (g) {
      g.cityId = 4;
      allCities[4].generals.push(id);
    }
  }
  // 张郃 冀州
  {
    const g = allGenerals.find((x) => x.id === 19);
    if (g) {
      g.cityId = 4;
      allCities[4].generals.push(19);
    }
  }
  // 2吴(孙策派) 17/18
  for (const id of [20, 21, 22, 23, 25, 26, 27, 28]) {
    const g = allGenerals.find((x) => x.id === id);
    if (g) {
      g.cityId = id === 21 || id === 22 || id === 23 || id === 27 ? 18 : 17;
      allCities[g.cityId].generals.push(id);
    }
  }
  // 太史慈 徐州(13)
  {
    const g = allGenerals.find((x) => x.id === 24);
    if (g) {
      g.cityId = 13;
      allCities[13].generals.push(24);
    }
  }
  // 孙坚 长沙(25)
  {
    const g = allGenerals.find((x) => x.id === 29);
    if (g) {
      g.cityId = 25;
      allCities[25].generals.push(29);
    }
  }
  // 4黄忠、6魏延 长沙(25)
  for (const id of [5, 6]) {
    const g = allGenerals.find((x) => x.id === id);
    if (g) {
      g.cityId = 25;
      allCities[25].generals.push(id);
    }
  }
  // 7诸葛亮 8庞统 9法正 襄阳(21)
  for (const id of [7, 8, 9]) {
    const g = allGenerals.find((x) => x.id === id);
    if (g) {
      g.cityId = 21;
      allCities[21].generals.push(id);
    }
  }
  // 4马超 成都(29)
  {
    const g = allGenerals.find((x) => x.id === 4);
    if (g) {
      g.cityId = 29;
      allCities[29].generals.push(4);
    }
  }

  // 调整城市 owner
  // 0蜀 -> 2 并州
  allCities[2].owner = 0;
  // 1魏 -> 10 陈留
  allCities[10].owner = 1;
  // 2吴 -> 17 建业
  allCities[17].owner = 2;
  allCities[18].owner = 2;
  // 5群雄(董) 洛阳、长安
  allCities[9].owner = 3;
  allCities[5].owner = 3;
  // 4群雄(袁) 冀州
  allCities[4].owner = 4;
  // 5群雄(公) 幽州/辽东
  allCities[1].owner = 5;
  allCities[0].owner = 5;
  // 6群雄(刘璋) 成都
  allCities[29].owner = 6;
  // 其他: 12汝南 15寿春(袁术,189无主) 16扬州(空) 13徐州(陶谦,189空) 18吴(已分给吴) ...

  return {
    version: SAVE_FORMAT_VERSION,
    year: STARTING_YEAR,
    month: STARTING_MONTH,
    turn: 1,
    playerFactionId: factionId,
    factions,
    allCities,
    allGenerals,
    events: JSON.parse(JSON.stringify(HISTORICAL_EVENTS)),
    pendingActions: [],
    battleState: null,
    log: [{ year: STARTING_YEAR, month: STARTING_MONTH, type: 'info', message: '新游戏开始' }],
    isGameOver: false,
    winnerFactionId: null,
    seed: Date.now() % 100000,
  };
}

export const useGameStore = create<GameStoreState>()(
  immer((set, get) => ({
    gameState: null,
    isInitialized: false,

    initGame: (factionId) => set((s) => {
      s.gameState = buildInitialState(factionId);
      s.isInitialized = true;
    }),

    loadGame: (state) => set((s) => {
      s.gameState = state;
      s.isInitialized = true;
    }),

    reset: () => set((s) => {
      s.gameState = null;
      s.isInitialized = false;
    }),

    executeInternalAction: (action) => set((s) => {
      if (!s.gameState) return;
      // 添加到队列(不立即执行)
      const newAction: InternalAction = { id: newId('act'), ...action };
      s.gameState.pendingActions.push(newAction);
      // 立即应用（不等到回合末）
      const result = applyInternalActions(s.gameState, [newAction]);
      s.gameState = result.state;
    }),

    clearPendingActions: () => set((s) => {
      if (s.gameState) s.gameState.pendingActions = [];
    }),

    undoLastAction: () => set((s) => {
      if (!s.gameState) return;
      s.gameState.pendingActions.pop();
    }),

    startExpedition: (config) => set((s) => {
      if (!s.gameState) return;
      const fromCity = s.gameState.allCities.find((c) => c.id === config.fromCityId);
      const toCity = s.gameState.allCities.find((c) => c.id === config.toCityId);
      if (!fromCity || !toCity) return;
      if (fromCity.owner !== s.gameState.playerFactionId) return;
      // 验证相邻
      const adj = getAdjacentCities(fromCity.id);
      if (!adj.includes(toCity.id) && toCity.id !== fromCity.id) return;
      // 收集出征武将
      const generals = config.generalIds
        .map((id) => s.gameState!.allGenerals.find((g) => g.id === id))
        .filter((g): g is General => !!g && g.cityId === fromCity.id);
      if (generals.length === 0) return;
      // 收集守方
      const defGenerals = toCity.generals
        .map((id) => s.gameState!.allGenerals.find((g) => g.id === id))
        .filter((g): g is General => !!g && g.status === 'serve');
      if (defGenerals.length === 0) {
        // 空城直接占领
        toCity.owner = fromCity.owner;
        // 迁武将
        for (const g of generals) {
          fromCity.generals = fromCity.generals.filter((id) => id !== g.id);
          g.cityId = toCity.id;
          toCity.generals.push(g.id);
        }
        s.gameState.log.push({
          year: s.gameState.year, month: s.gameState.month, type: 'success',
          message: `攻占空城 ${toCity.name}`,
        });
        return;
      }
      // 创建战斗状态
      s.gameState.battleState = {
        attacker: {
          factionId: s.gameState.playerFactionId,
          cityId: fromCity.id,
          generals: generals.map((g) => ({ generalId: g.id, body: g.body, soldiers: g.soldiers })),
          morale: 100,
        },
        defender: {
          factionId: toCity.owner,
          cityId: toCity.id,
          generals: defGenerals.map((g) => ({ generalId: g.id, body: g.body, soldiers: g.soldiers })),
          morale: 100,
        },
        turn: 0,
        log: [{ round: 0, type: 'info', text: `${fromCity.name} 出征，目标 ${toCity.name}` }],
        status: 'ongoing',
        formationAttacker: config.formationId,
        isAutoPlay: false,
      };
    }),

    battleNextRound: () => set((s) => {
      if (!s.gameState?.battleState) return;
      // P1：单挑子战斗进行中时不推进主战场回合
      if (s.gameState.battleState.duelState) return;
      const result = simulateOneRound(s.gameState.battleState);
      s.gameState.battleState = result;
      // 战斗结束处理
      if (result.status !== 'ongoing' && result.status !== 'retreat') {
        // 更新武将数据
        for (const g of result.attacker.generals) {
          const orig = s.gameState.allGenerals.find((x) => x.id === g.generalId);
          if (orig) {
            orig.soldiers = g.soldiers;
            orig.body = g.body;
            if (result.status === 'attackerWin') {
              const updated = gainExp(orig, 50);
              Object.assign(orig, updated);
            }
          }
        }
        for (const g of result.defender.generals) {
          const orig = s.gameState.allGenerals.find((x) => x.id === g.generalId);
          if (orig) {
            orig.soldiers = g.soldiers;
            orig.body = g.body;
            if (result.status === 'defenderWin') {
              // 守方主将升级
              if (g.generalId === result.defender.generals[0].generalId) {
                const updated = gainExp(orig, 50);
                Object.assign(orig, updated);
              }
            }
          }
        }
        // 攻方胜：换主
        if (result.status === 'attackerWin') {
          const toCity = s.gameState.allCities.find((c) => c.id === result.defender.cityId);
          if (toCity) {
            // 守方武将处理
            for (const g of result.defender.generals) {
              const orig = s.gameState.allGenerals.find((x) => x.id === g.generalId);
              if (!orig) continue;
              if (g.soldiers <= 0 && g.body <= 5) {
                // 死亡
                orig.status = 'dead';
                orig.cityId = null;
                toCity.generals = toCity.generals.filter((id) => id !== orig.id);
                s.gameState.log.push({ year: s.gameState.year, month: s.gameState.month, type: 'warning', message: `${orig.name} 阵亡` });
              } else {
                // 俘虏
                orig.status = 'prisoner';
                orig.loyalty = Math.max(20, orig.loyalty - 30);
                s.gameState.log.push({ year: s.gameState.year, month: s.gameState.month, type: 'info', message: `${orig.name} 被俘` });
              }
            }
            toCity.owner = s.gameState.playerFactionId;
            // 攻方武将迁入
            const fromCity = s.gameState.allCities.find((c) => c.id === result.attacker.cityId);
            if (fromCity) {
              for (const g of result.attacker.generals) {
                const orig = s.gameState.allGenerals.find((x) => x.id === g.generalId);
                if (!orig) continue;
                fromCity.generals = fromCity.generals.filter((id) => id !== orig.id);
                orig.cityId = toCity.id;
                toCity.generals.push(orig.id);
              }
            }
            s.gameState.log.push({ year: s.gameState.year, month: s.gameState.month, type: 'success', message: `攻占 ${toCity.name}` });
          }
        }
        s.gameState.battleState = null;
      } else if (result.status === 'retreat') {
        // 撤退：更新兵力
        for (const g of result.attacker.generals) {
          const orig = s.gameState.allGenerals.find((x) => x.id === g.generalId);
          if (orig) {
            orig.soldiers = g.soldiers;
            orig.body = g.body;
          }
        }
        s.gameState.battleState = null;
      }
    }),

    battleRetreat: () => set((s) => {
      if (!s.gameState?.battleState) return;
      const result = retreat(s.gameState.battleState);
      s.gameState.battleState = result;
      // 应用兵力减少
      for (const g of result.attacker.generals) {
        const orig = s.gameState.allGenerals.find((x) => x.id === g.generalId);
        if (orig) {
          orig.soldiers = g.soldiers;
        }
      }
      s.gameState.battleState = null;
    }),

    endBattle: () => set((s) => {
      if (s.gameState) s.gameState.battleState = null;
    }),

    // ===== P1 增量：单挑 + 计策 actions =====
    startDuel: (attackerGeneralId, defenderGeneralId) => set((s) => {
      if (!s.gameState?.battleState) {
        useUIStore.getState().showToast('当前无法挑单挑', 'error');
        return;
      }
      if (s.gameState.battleState.status !== 'ongoing') {
        useUIStore.getState().showToast('当前无法挑单挑', 'error');
        return;
      }
      // 已存在单挑则拒绝（避免覆盖进行中的子战斗）
      if (s.gameState.battleState.duelState) {
        useUIStore.getState().showToast('单挑已在进行中', 'warning');
        return;
      }
      try {
        const next = engineInitDuel(
          s.gameState.battleState,
          attackerGeneralId,
          defenderGeneralId,
        );
        s.gameState.battleState = next;
        s.gameState.battleState.log.push({
          round: s.gameState.battleState.turn,
          type: 'duel',
          text: `单挑开始：${GENERAL_BY_ID[attackerGeneralId]?.name ?? '?'} vs ${GENERAL_BY_ID[defenderGeneralId]?.name ?? '?'}`,
        });
      } catch (err) {
        useUIStore.getState().showToast(
          err instanceof Error ? err.message : '单挑初始化失败',
          'error',
        );
      }
    }),

    duelAction: (action) => set((s) => {
      const bs = s.gameState?.battleState;
      if (!bs?.duelState) return;
      if (bs.duelState.duelStatus === 'finished') return;

      let next: BattleState;
      try {
        next = duelStep(bs, action);
      } catch (err) {
        useUIStore.getState().showToast(
          err instanceof Error ? err.message : '单挑动作失败',
          'error',
        );
        return;
      }
      // 替换整个 battleState（duelState 已更新）
      s.gameState!.battleState = next;

      // 若单挑已结束，立即结算并应用结果
      const duel = s.gameState!.battleState.duelState;
      if (duel && duel.duelStatus === 'finished') {
        try {
          const result = resolveDuelResult(s.gameState!.battleState);
          // 累加 battleWinBonus（撤退时为 0）
          s.gameState!.battleState.battleWinBonus =
            (s.gameState!.battleState.battleWinBonus ?? 0) + result.attackerWinBonus;
          // 败方主将 body -= DUEL_CONSTANTS.BODY_LOSS_ON_LOSE
          const loserIsAttacker = result.winner !== 'attacker';
          const loserGeneralId = loserIsAttacker ? duel.attackerId : duel.defenderId;
          const loser = s.gameState!.allGenerals.find((g) => g.id === loserGeneralId);
          if (loser) {
            loser.body = Math.max(0, loser.body - result.losserBodyLoss);
          }
          // 写日志
          const winnerSideName = result.winner === 'attacker' ? '攻方' : '守方';
          const winnerName =
            GENERAL_BY_ID[
              result.winner === 'attacker' ? duel.attackerId : duel.defenderId
            ]?.name ?? '?';
          const loserName = GENERAL_BY_ID[loserGeneralId]?.name ?? '?';
          const fleeTag = duel.isFlee ? '（撤退）' : '';
          s.gameState!.battleState.log.push({
            round: s.gameState!.battleState.turn,
            type: 'duel',
            text: `单挑结束${fleeTag}：${winnerSideName} ${winnerName} 胜 ${loserName}`,
          });
          // 清除 duelState（保留 tacticEffects）
          s.gameState!.battleState.duelState = undefined;
        } catch (err) {
          useUIStore.getState().showToast(
            err instanceof Error ? err.message : '单挑结算失败',
            'error',
          );
        }
      }
    }),

    useTacticInBattle: (tacticId, executorGeneralId, side) => set((s) => {
      if (!s.gameState?.battleState) {
        useUIStore.getState().showToast('当前不在战斗中', 'error');
        return;
      }
      const bs = s.gameState.battleState;
      // executor 从 side 选
      const executor = s.gameState.allGenerals.find((g) => g.id === executorGeneralId);
      // target 从另一侧 generals[0] 选（简化）
      const targetSide = side === 'attacker' ? bs.defender : bs.attacker;
      const targetId = targetSide.generals[0]?.generalId;
      const target = targetId !== undefined
        ? s.gameState.allGenerals.find((g) => g.id === targetId)
        : undefined;
      if (!executor || !target) {
        useUIStore.getState().showToast('施计者或目标不存在', 'error');
        return;
      }

      // 找对应的 P1 TacticType（P0 TACTICS id 与 P1 6 type 一一映射）
      // 映射规则：tacticId 0..5 对应 dissent/false_report/fire/spy/chaos/raid
      const tacticTypes = ['dissent', 'false_report', 'fire', 'spy', 'chaos', 'raid'] as const;
      const tacticType = tacticTypes[tacticId];
      if (tacticType === undefined) {
        useUIStore.getState().showToast('未知计策 id=' + tacticId, 'error');
        return;
      }

      const result = calcTacticSuccess({ tactic: tacticType, caster: executor, target });
      // 写日志
      const logText = result.success
        ? `计策${tacticType}成功！${executor.name} 对 ${target.name}`
        : `计策${tacticType}失败！${executor.name} 对 ${target.name}`;
      bs.log.push({
        round: bs.turn,
        type: result.success ? 'tacticResult' : 'info',
        text: logText,
      });
      // 成功时把 effect 写入 tacticEffects
      if (result.success) {
        const effects = bs.tacticEffects ?? [];
        bs.tacticEffects = [...effects, result.effect];

        // 立即应用部分瞬时效果（设计文档 §3.3 "applyTactic 副作用"）：
        // - fire: target 兵力 -10%
        // - dissent: target 忠诚 -15
        // - raid: 守方士气 -10
        // 其他（false_report/spy/chaos）作为状态效果在后续回合结算时使用
        if (tacticType === 'fire') {
          const ratio = (result.effect.metadata.soldierLossRatio as number) ?? 0;
          const loss = Math.floor(target.soldiers * ratio);
          target.soldiers = Math.max(0, target.soldiers - loss);
        }
        if (tacticType === 'dissent') {
          const delta = (result.effect.metadata.loyaltyDelta as number) ?? 0;
          target.loyalty = Math.max(0, target.loyalty + delta);
        }
        if (tacticType === 'raid') {
          targetSide.morale = Math.max(0, targetSide.morale + ((result.effect.metadata.moraleDelta as number) ?? 0));
        }
      }
    }),

    recruitGeneral: (executorId, targetId, cityId) => set((s) => {
      if (!s.gameState) return;
      const executor = s.gameState.allGenerals.find((g) => g.id === executorId);
      const target = s.gameState.allGenerals.find((g) => g.id === targetId);
      const faction = s.gameState.factions.find((f) => f.id === s.gameState!.playerFactionId);
      const city = s.gameState.allCities.find((c) => c.id === cityId);
      if (!executor || !target || !faction || !city) return;
      if (target.status === 'dead') return;
      const result = tryRecruit(executor, target, faction);
      if (!result.ok) {
        s.gameState.log.push({ year: s.gameState.year, month: s.gameState.month, type: 'warning', message: result.reason });
        return;
      }
      if (result.value!.success) {
        target.status = 'serve';
        target.loyalty = Math.max(50, target.loyalty);
        target.cityId = cityId;
        if (target.cityId !== null) {
          const oldCity = s.gameState.allCities.find((c) => c.id === target.cityId);
          if (oldCity) oldCity.generals = oldCity.generals.filter((id) => id !== target.id);
        }
        city.generals = [...city.generals, target.id];
        s.gameState.log.push({ year: s.gameState.year, month: s.gameState.month, type: 'success', message: `登用成功：${target.name} 加入 ${city.name}` });
      } else {
        s.gameState.log.push({ year: s.gameState.year, month: s.gameState.month, type: 'warning', message: `登用失败：${target.name} 拒绝` });
      }
    }),

    processTurn: () => set((s) => {
      if (!s.gameState) return;
      const { state, report } = processTurn(s.gameState);
      s.gameState = state;
      // 胜负
      const over = checkGameOver(s.gameState);
      if (over.over) {
        s.gameState.isGameOver = true;
        s.gameState.winnerFactionId = over.winner;
      }
    }),

    updateGeneral: (id, patch) => set((s) => {
      if (!s.gameState) return;
      const g = s.gameState.allGenerals.find((x) => x.id === id);
      if (g) Object.assign(g, patch);
    }),

    updateCity: (id, patch) => set((s) => {
      if (!s.gameState) return;
      const c = s.gameState.allCities.find((x) => x.id === id);
      if (c) Object.assign(c, patch);
    }),

    getCity: (id) => get().gameState?.allCities.find((c) => c.id === id),
    getGeneral: (id) => get().gameState?.allGenerals.find((g) => g.id === id),
    getFaction: (id) => get().gameState?.factions.find((f) => f.id === id),
    getPlayerCities: () => {
      const s = get().gameState;
      if (!s) return [];
      return s.allCities.filter((c) => c.owner === s.playerFactionId);
    },
    getPlayerGenerals: () => {
      const s = get().gameState;
      if (!s) return [];
      return s.allGenerals.filter((g) => g.status === 'serve' && s.allCities.find((c) => c.id === g.cityId)?.owner === s.playerFactionId);
    },
  })),
);
