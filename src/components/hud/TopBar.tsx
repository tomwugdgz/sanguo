import { useGameStore } from '@/store/gameStore';
import { FactionBadge } from './FactionBadge';
import { formatNumber } from '@/utils/format';

export function TopBar() {
  const gameState = useGameStore((s) => s.gameState);
  if (!gameState) return null;
  const playerFaction = gameState.factions.find((f) => f.id === gameState.playerFactionId);
  const playerLord = gameState.allGenerals.find((g) => g.id === playerFaction?.lord);
  const playerCities = gameState.allCities.filter((c) => c.owner === gameState.playerFactionId);
  const totalGold = playerCities.reduce((s, c) => s + c.gold, 0);
  const totalRice = playerCities.reduce((s, c) => s + c.rice, 0);
  const totalTroops = gameState.allGenerals
    .filter((g) => g.status === 'serve' && playerCities.find((c) => c.id === g.cityId))
    .reduce((s, g) => s + g.soldiers, 0);

  return (
    <div className="sk-hud flex items-center justify-between px-4 py-2 gap-4">
      <div className="flex items-center gap-3">
        <FactionBadge faction={playerFaction} />
        {playerLord && (
          <div className="text-sm">
            <div className="font-kai text-sk-gold text-lg">{playerLord.name}</div>
            <div className="text-xs text-sk-muted">君主</div>
          </div>
        )}
      </div>
      <div className="flex items-center gap-6">
        <div className="text-center">
          <div className="text-xs text-sk-muted">年份</div>
          <div className="text-xl font-bold font-kai text-sk-gold">{gameState.year} 年 {gameState.month} 月</div>
        </div>
        <Stat label="金" value={formatNumber(totalGold)} color="#F1C40F" />
        <Stat label="米" value={formatNumber(totalRice)} color="#F39C12" />
        <Stat label="城" value={playerCities.length} color="#27AE60" />
        <Stat label="兵力" value={formatNumber(totalTroops)} color="#E74C3C" />
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="text-center">
      <div className="text-xs text-sk-muted">{label}</div>
      <div className="text-lg font-bold" style={{ color }}>{value}</div>
    </div>
  );
}
