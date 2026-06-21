import type { BattleState } from '@/types';
import { useGameStore } from '@/store/gameStore';

interface Props {
  battleState: BattleState;
}

export function BattleStats({ battleState }: Props) {
  const gameState = useGameStore((s) => s.gameState);
  if (!gameState) return null;

  const renderSide = (side: BattleState['attacker'], title: string) => {
    const generals = side.generals.map((g) => {
      const orig = gameState.allGenerals.find((x) => x.id === g.generalId);
      return { ...g, name: orig?.name ?? `将${g.generalId}`, faction: orig ? gameState.factions.find((f) => f.id === gameState.allCities.find((c) => c.id === orig.cityId)?.owner) : undefined };
    });
    return (
      <div className="flex-1 sk-card p-3">
        <div className="text-sm font-kai text-sk-gold mb-2">{title}</div>
        <div className="mb-2 text-xs">
          士气: <span className="font-mono">{side.morale}</span>
        </div>
        <div className="space-y-2">
          {generals.map((g) => {
            const bodyPct = Math.max(0, Math.min(100, g.body));
            const soldierPct = Math.max(0, Math.min(100, (g.soldiers / 2000) * 100));
            return (
              <div key={g.generalId} className="text-xs">
                <div className="flex justify-between">
                  <span className="font-kai text-base">{g.name}</span>
                  <span className="font-mono text-sk-muted">兵 {g.soldiers}</span>
                </div>
                <div className="h-2 bg-sk-bg rounded overflow-hidden mt-1">
                  <div className="h-full bg-red-500" style={{ width: `${bodyPct}%` }} />
                </div>
                <div className="text-[10px] text-sk-muted mt-0.5">体 {g.body}</div>
                <div className="h-1 bg-sk-bg rounded overflow-hidden mt-1">
                  <div className="h-full bg-blue-500" style={{ width: `${soldierPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex gap-3 mb-3">
      {renderSide(battleState.attacker, '⚔ 攻方')}
      <div className="flex items-center justify-center text-2xl font-kai text-sk-gold">
        VS<br />
        <span className="text-sm text-sk-muted font-sans">第 {battleState.turn} 回合</span>
      </div>
      {renderSide(battleState.defender, '🛡 守方')}
    </div>
  );
}
