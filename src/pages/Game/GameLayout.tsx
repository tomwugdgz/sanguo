import { useEffect } from 'react';
import { useNavigate, Routes, Route } from 'react-router-dom';
import { useGameStore } from '@/store/gameStore';
import { useUIStore } from '@/store/uiStore';
import { TopBar } from '@/components/hud/TopBar';
import { TurnButton } from '@/components/hud/TurnButton';
import { StrategyMap } from './StrategyMap';
import { CityPanel } from './CityPanel';
import { MilitaryPanel } from './MilitaryPanel';
import { Battle } from './Battle';
import { useGameLoop } from '@/hooks/useGameLoop';
import { useAutoSave } from '@/hooks/useAutoSave';
import { IconButton, Tooltip } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';

export function GameLayout() {
  const navigate = useNavigate();
  const gameState = useGameStore((s) => s.gameState);
  const isInitialized = useGameStore((s) => s.isInitialized);
  // P1 增量（T-P1-04）：设置面板开关
  const settingsOpen = useUIStore((s) => s.settingsOpen);
  const openSettings = useUIStore((s) => s.openSettings);

  useGameLoop();
  useAutoSave();

  useEffect(() => {
    if (!isInitialized || !gameState) {
      navigate('/');
    }
  }, [isInitialized, gameState, navigate]);

  if (!gameState) {
    return <div className="w-full h-full flex items-center justify-center text-sk-muted">加载中...</div>;
  }

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <TopBar />
        <div className="flex items-center gap-2 px-3 py-2">
          <Tooltip title="设置" arrow>
            <IconButton
              onClick={openSettings}
              aria-label="打开设置"
              data-testid="settings-open-button"
              color={settingsOpen ? 'warning' : 'default'}
              size="small"
            >
              <SettingsIcon />
            </IconButton>
          </Tooltip>
          <button onClick={() => navigate('/')} className="sk-btn-secondary text-sm">
            🏠 主菜单
          </button>
          <TurnButton />
        </div>
      </div>
      <div className="flex-1 relative overflow-hidden">
        <Routes>
          <Route path="strategy" element={<StrategyMap />} />
          <Route path="city/:id" element={<CityPanel />} />
          <Route path="military" element={<MilitaryPanel />} />
          <Route path="battle" element={<Battle />} />
        </Routes>
      </div>
    </div>
  );
}
