import { INTERNAL_ACTIONS, type InternalActionDef } from '@/constants/gameRules';

interface Props {
  type: keyof typeof INTERNAL_ACTIONS;
  disabled?: boolean;
  onClick?: () => void;
}

const ICONS: Record<string, string> = {
  rule: '👑',
  disaster: '🌊',
  land: '🌾',
  commerce: '💰',
  agriculture: '🌱',
  search: '🔍',
  recruit: '🤝',
};

const COLORS: Record<string, string> = {
  rule: '#F1C40F',
  disaster: '#3498DB',
  land: '#8B4513',
  commerce: '#F39C12',
  agriculture: '#27AE60',
  search: '#9B59B6',
  recruit: '#E74C3C',
};

export function ActionCard({ type, disabled, onClick }: Props) {
  const def: InternalActionDef = INTERNAL_ACTIONS[type];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`sk-card-interactive p-3 text-left flex flex-col gap-1 ${disabled ? 'opacity-40' : ''}`}
      style={{ borderLeft: `3px solid ${COLORS[type]}` }}
    >
      <div className="flex items-center justify-between">
        <span className="font-kai text-base" style={{ color: COLORS[type] }}>
          {ICONS[type]} {def.name}
        </span>
        {def.cost > 0 && (
          <span className="text-xs text-sk-gold">💰 {def.cost}</span>
        )}
      </div>
      <span className="text-xs text-sk-muted">{def.description}</span>
    </button>
  );
}
