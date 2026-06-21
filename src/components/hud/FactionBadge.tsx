import type { Faction } from '@/types';

export function FactionBadge({ faction }: { faction?: Faction }) {
  if (!faction) return null;
  return (
    <div
      className="w-12 h-12 rounded-full flex items-center justify-center font-kai text-2xl font-bold border-2"
      style={{
        background: faction.color,
        borderColor: '#F1C40F',
        color: '#fff',
        textShadow: '0 0 4px rgba(0,0,0,0.6)',
      }}
    >
      {faction.name === '蜀' ? '蜀' : faction.name === '魏' ? '魏' : faction.name === '吴' ? '吴' : '群'}
    </div>
  );
}
