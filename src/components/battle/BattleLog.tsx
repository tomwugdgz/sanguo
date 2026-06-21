import type { BattleState } from '@/types';
import { useEffect, useRef } from 'react';

export function BattleLog({ battleState }: { battleState: BattleState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [battleState.log.length]);

  return (
    <div ref={ref} className="bg-sk-bg border border-sk-border rounded p-2 h-64 overflow-y-auto font-mono text-sm">
      {battleState.log.map((entry, i) => (
        <div key={i} className="py-0.5">
          <span className="text-sk-muted text-xs">回合 {entry.round} · </span>
          <span className={
            entry.type === 'attack' ? 'text-sk-shu' :
            entry.type === 'tactic' ? 'text-sk-gold' :
            entry.type === 'death' ? 'text-red-400' :
            entry.type === 'retreat' ? 'text-yellow-400' :
            'text-sk-text'
          }>{entry.text}</span>
        </div>
      ))}
    </div>
  );
}
