import { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useGameStore } from '@/store/gameStore';
import { GeneralCard } from '@/components/general/GeneralCard';
import { TacticDialog } from '@/components/battle/TacticDialog';
import { getAdjacentCities } from '@/data/cities';
import { Button, IconButton, Slider } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { formatNumber } from '@/utils/format';

export function MilitaryPanel() {
  const navigate = useNavigate();
  const location = useLocation();
  const gameState = useGameStore((s) => s.gameState);
  const startExpedition = useGameStore((s) => s.startExpedition);
  const useTacticInBattle = useGameStore((s) => s.useTacticInBattle);
  const startDuel = useGameStore((s) => s.startDuel);
  const showToast = (msg: string, sev: 'success' | 'warning' | 'info' | 'error' = 'info') => {
    window.dispatchEvent(new CustomEvent('sanguo-toast', { detail: { message: msg, severity: sev } }));
  };

  const initialTarget = (location.state as { targetCityId?: number } | null)?.targetCityId;
  const playerCities = gameState?.allCities.filter((c) => c.owner === gameState.playerFactionId) ?? [];
  const [fromCityId, setFromCityId] = useState<number>(playerCities[0]?.id ?? 0);
  const [toCityId, setToCityId] = useState<number | null>(initialTarget ?? null);
  const [commanderId, setCommanderId] = useState<number | null>(null);
  const [troops, setTroops] = useState<number>(1000);
  // P1 增量（T-P1-04）：计策弹窗状态
  const [tacticDialogOpen, setTacticDialogOpen] = useState<boolean>(false);

  if (!gameState) return null;
  const fromCity = gameState.allCities.find((c) => c.id === fromCityId);
  const candidates = useMemo(() => {
    if (!fromCity) return [];
    return getAdjacentCities(fromCity.id)
      .map((id) => gameState.allCities.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => !!c);
  }, [fromCity, gameState]);

  const cityGenerals = gameState.allGenerals.filter((g) => g.cityId === fromCityId);
  const commander = commanderId !== null ? cityGenerals.find((g) => g.id === commanderId) : null;
  // 敌方主将：目标城首位武将（必须存在且与 playerFactionId 不同势力）
  const toCity = toCityId !== null ? gameState.allCities.find((c) => c.id === toCityId) : null;
  const enemyGeneral = toCity && toCity.generals.length > 0
    ? gameState.allGenerals.find((g) => g.id === toCity.generals[0]) ?? null
    : null;
  // 是否处于战斗中（用于启用挑单挑按钮）
  const inBattle = gameState.battleState !== null && gameState.battleState.status === 'ongoing';
  // 挑单挑启用条件：双方都有主将 + 处于战斗中
  const canDuel = inBattle && commander !== null && enemyGeneral !== null
    && gameState.battleState?.duelState === undefined;

  const handleExpedition = () => {
    if (!toCityId) {
      showToast('请选择目标城市', 'warning');
      return;
    }
    if (!commander) {
      showToast('请选择主帅', 'warning');
      return;
    }
    if (troops <= 0) {
      showToast('请分配兵力', 'warning');
      return;
    }
    if (commander.soldiers < troops) {
      showToast(`主帅兵力不足，最多可带 ${commander.soldiers}`, 'warning');
      return;
    }
    startExpedition({
      fromCityId,
      toCityId,
      commanderId: commander.id,
      generalIds: [commander.id],
    });
    navigate('/game/battle');
  };

  return (
    <div className="w-full h-full flex flex-col bg-sk-bg/95 p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-kai text-2xl text-sk-gold">⚔ 出征配置</h2>
        <IconButton onClick={() => navigate('/game/strategy')}>
          <CloseIcon />
        </IconButton>
      </div>

      {/* 步骤 1：选出发城 */}
      <Step n={1} title="选择出发城市">
        <div className="flex gap-2 flex-wrap">
          {playerCities.map((c) => (
            <button
              key={c.id}
              onClick={() => { setFromCityId(c.id); setToCityId(null); setCommanderId(null); }}
              className={`sk-btn ${fromCityId === c.id ? 'bg-sk-shu text-white' : 'bg-sk-card'}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </Step>

      {/* 步骤 2：选目标 */}
      <Step n={2} title="选择目标城市">
        {candidates.length === 0 ? (
          <p className="text-sm text-sk-muted">该城无相邻城市可攻</p>
        ) : (
          <div className="flex gap-2 flex-wrap">
            {candidates.map((c) => (
              <button
                key={c.id}
                onClick={() => setToCityId(c.id)}
                className={`sk-btn ${toCityId === c.id ? 'bg-sk-shu text-white' : 'bg-sk-card'}`}
              >
                {c.name} ({c.owner === gameState.playerFactionId ? '己方' : '敌方'})
              </button>
            ))}
          </div>
        )}
      </Step>

      {/* 步骤 3：选主帅 */}
      <Step n={3} title="选择主帅">
        {cityGenerals.length === 0 ? (
          <p className="text-sm text-sk-muted">该城无武将</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {cityGenerals.map((g) => (
              <div
                key={g.id}
                onClick={() => setCommanderId(g.id)}
                className={`cursor-pointer ${commanderId === g.id ? 'ring-2 ring-sk-gold' : ''}`}
              >
                <GeneralCard general={g} />
              </div>
            ))}
          </div>
        )}
      </Step>

      {/* 步骤 4：兵力 */}
      {commander && (
        <Step n={4} title={`分配兵力 (主帅最多 ${formatNumber(commander.soldiers)})`}>
          <Slider
            value={Math.min(troops, commander.soldiers)}
            min={100}
            max={commander.soldiers}
            step={100}
            onChange={(_, v) => setTroops(v as number)}
            valueLabelDisplay="auto"
            sx={{ color: '#E74C3C' }}
          />
          <p className="text-sm text-sk-muted mt-1">当前：{formatNumber(troops)} 兵</p>
        </Step>
      )}

      <div className="mt-4 flex gap-2 flex-wrap">
        <Button variant="contained" color="secondary" onClick={handleExpedition}>
          出征
        </Button>
        {/* P1 增量（T-P1-04）：第 5 步攻打阶段的两个新增按钮 */}
        <Button
          variant="outlined"
          color="warning"
          onClick={() => setTacticDialogOpen(true)}
          disabled={commander === null}
          data-testid="military-use-tactic"
        >
          🎯 使用计策
        </Button>
        <Button
          variant="outlined"
          color="error"
          onClick={() => {
            if (commander && enemyGeneral) {
              startDuel(commander.id, enemyGeneral.id);
            } else {
              showToast('需要选将 + 战斗已开始', 'warning');
            }
          }}
          disabled={!canDuel}
          data-testid="military-start-duel"
        >
          ⚔ 挑单挑
        </Button>
        <Button variant="outlined" onClick={() => navigate('/game/strategy')}>
          取消
        </Button>
      </div>

      <TacticDialog
        open={tacticDialogOpen}
        onClose={() => setTacticDialogOpen(false)}
        side="attack"
        onSelect={(tacticId) => {
          setTacticDialogOpen(false);
          if (!commander) {
            showToast('请先选择主帅', 'warning');
            return;
          }
          if (!gameState.battleState) {
            showToast('当前不在战斗中，请先出征', 'warning');
            return;
          }
          useTacticInBattle(tacticId, commander.id, 'attacker');
          showToast(`已使用计策 id=${tacticId}`, 'info');
        }}
      />
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="sk-card p-3 mb-3">
      <h3 className="font-kai text-lg text-sk-gold mb-2">
        <span className="inline-block w-6 h-6 rounded-full bg-sk-shu text-white text-center mr-2 text-sm leading-6">{n}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}
