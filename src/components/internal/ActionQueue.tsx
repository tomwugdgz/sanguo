import { useGameStore } from '@/store/gameStore';
import { INTERNAL_ACTIONS } from '@/constants/gameRules';
import { IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export function ActionQueue() {
  const gameState = useGameStore((s) => s.gameState);
  const undoLastAction = useGameStore((s) => s.undoLastAction);
  const clearPendingActions = useGameStore((s) => s.clearPendingActions);
  if (!gameState) return null;
  const actions = gameState.pendingActions;
  return (
    <div className="sk-card p-2">
      <div className="flex items-center justify-between mb-1">
        <span className="font-kai text-sm text-sk-gold">本回合指令</span>
        {actions.length > 0 && (
          <button onClick={clearPendingActions} className="text-xs text-sk-muted hover:text-sk-shu">
            清空
          </button>
        )}
      </div>
      {actions.length === 0 ? (
        <p className="text-xs text-sk-muted">尚无指令</p>
      ) : (
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {actions.map((a) => {
            const def = INTERNAL_ACTIONS[a.type];
            const city = gameState.allCities.find((c) => c.id === a.cityId);
            const general = gameState.allGenerals.find((g) => g.id === a.generalId);
            return (
              <div key={a.id} className="flex items-center justify-between text-xs px-1 py-0.5 bg-sk-card rounded">
                <span>
                  <span className="text-sk-gold">{def.name}</span>
                  <span className="text-sk-muted"> · {city?.name} · {general?.name}</span>
                </span>
                <IconButton size="small" onClick={() => undoLastAction()}>
                  <CloseIcon fontSize="inherit" />
                </IconButton>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
