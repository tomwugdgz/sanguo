import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '@/store/gameStore';
import { BattleStats } from '@/components/battle/BattleStats';
import { BattleLog } from '@/components/battle/BattleLog';
import { BattleResultModal } from '@/components/battle/BattleResultModal';
import { DuelArena } from '@/components/duel/DuelArena';
import { Button } from '@mui/material';
import { getSoundController } from '@/utils/sound';

export function Battle() {
  const navigate = useNavigate();
  const gameState = useGameStore((s) => s.gameState);
  const battleNextRound = useGameStore((s) => s.battleNextRound);
  const battleRetreat = useGameStore((s) => s.battleRetreat);
  const duelAction = useGameStore((s) => s.duelAction);
  // P1 增量：单挑子状态独立订阅
  const duelState = useGameStore((s) => s.gameState?.battleState?.duelState ?? null);
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const [attackerWin, setAttackerWin] = useState<boolean | undefined>(undefined);
  const [cityName, setCityName] = useState<string>('');
  const [autoPlay, setAutoPlay] = useState(false);

  // 追踪上次 duelState 状态，用于"进入时/结算时"音效触发
  const prevDuelExistedRef = useRef<boolean>(false);
  const prevBattleStatusRef = useRef<string>('ongoing');
  const soundController = getSoundController();

  useEffect(() => {
    if (!gameState?.battleState) {
      navigate('/game/strategy');
    }
  }, [gameState?.battleState, navigate]);

  useEffect(() => {
    if (gameState?.battleState && gameState.battleState.status !== 'ongoing') {
      const status = gameState.battleState.status;
      if (status === 'attackerWin') {
        setAttackerWin(true);
        const c = gameState.allCities.find((x) => x.id === gameState.battleState!.defender.cityId);
        setCityName(c?.name ?? '');
        // 战斗胜利时播放内政成功音（用 playInternalSuccess 表示结算成功）
        soundController.playInternalSuccess();
      } else if (status === 'defenderWin') {
        setAttackerWin(false);
        soundController.playError();
      } else {
        setAttackerWin(undefined);
      }
      setResultModalOpen(true);
      setAutoPlay(false);
    }
    prevBattleStatusRef.current = gameState?.battleState?.status ?? 'ongoing';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.battleState?.status, gameState]);

  // 单挑子状态变化时：进入 → 战斗回合音；结束（duelState=null）→ 成功/失败音
  useEffect(() => {
    const existed = duelState !== null && duelState !== undefined;
    const wasExisted = prevDuelExistedRef.current;
    if (existed && !wasExisted) {
      // 进入单挑
      soundController.playBattleRound();
    }
    if (!existed && wasExisted) {
      // 单挑结束：根据是否进入主战场结算分支由上一个 effect 处理
      // 这里只播一个"成功"音作为单挑结算反馈
      soundController.playInternalSuccess();
    }
    prevDuelExistedRef.current = existed;
  }, [duelState, soundController]);

  // 自动播放
  useEffect(() => {
    if (!autoPlay) return;
    if (!gameState?.battleState) return;
    if (gameState.battleState.status !== 'ongoing') return;
    // P1 增量：单挑中不自动推进主战场
    if (gameState.battleState.duelState) return;
    const t = setTimeout(() => battleNextRound(), 800);
    return () => clearTimeout(t);
  }, [autoPlay, gameState?.battleState?.turn, gameState?.battleState?.status, gameState?.battleState?.duelState, battleNextRound]);

  if (!gameState?.battleState) return null;

  // P1 增量：单挑子战斗进行中时，渲染 DuelArena 而非其他战斗 UI
  if (duelState) {
    return (
      <div className="w-full h-full flex flex-col p-4 bg-sk-bg/95">
        <h2 className="font-kai text-2xl text-sk-gold mb-3">⚔ 战斗 · 单挑中</h2>
        <DuelArena
          duelState={duelState}
          onAction={(type) => duelAction({ type, by: 'attacker' })}
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col p-4 bg-sk-bg/95">
      <h2 className="font-kai text-2xl text-sk-gold mb-3">⚔ 战斗</h2>
      <BattleStats battleState={gameState.battleState} />
      <BattleLog battleState={gameState.battleState} />
      <div className="flex gap-2 mt-3">
        <Button variant="contained" color="primary" onClick={battleNextRound} disabled={gameState.battleState.status !== 'ongoing'}>
          下一回合
        </Button>
        <Button variant="outlined" color="secondary" onClick={() => setAutoPlay(!autoPlay)} disabled={gameState.battleState.status !== 'ongoing'}>
          {autoPlay ? '⏸ 暂停' : '▶ 自动播放'}
        </Button>
        <Button variant="outlined" color="warning" onClick={battleRetreat} disabled={gameState.battleState.status !== 'ongoing'}>
          ↩ 撤退
        </Button>
        <Button variant="text" onClick={() => navigate('/game/strategy')}>
          返回地图
        </Button>
      </div>
      <BattleResultModal
        open={resultModalOpen}
        attackerWin={attackerWin}
        cityName={cityName}
        onClose={() => {
          setResultModalOpen(false);
          navigate('/game/strategy');
        }}
      />
    </div>
  );
}
