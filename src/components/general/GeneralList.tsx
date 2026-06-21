import { useGameStore } from '@/store/gameStore';
import { GeneralCard } from './GeneralCard';

interface Props {
  cityId: number | null;
  selectedGeneralId?: number | null;
  onSelectGeneral?: (id: number) => void;
}

export function GeneralList({ cityId, selectedGeneralId, onSelectGeneral }: Props) {
  const gameState = useGameStore((s) => s.gameState);
  if (!gameState) return null;
  const list = cityId === null
    ? gameState.allGenerals.filter((g) => g.status === 'serve' || g.status === 'prisoner')
    : gameState.allGenerals.filter((g) => g.cityId === cityId);
  if (list.length === 0) {
    return <p className="text-sk-muted text-sm p-4">无武将</p>;
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2 overflow-y-auto">
      {list.map((g) => (
        <GeneralCard
          key={g.id}
          general={g}
          selected={selectedGeneralId === g.id}
          onClick={onSelectGeneral ? (gen) => onSelectGeneral(gen.id) : undefined}
        />
      ))}
    </div>
  );
}
