import { Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastProvider } from './components/common/Toast';
import { SettingsPanel } from './components/settings/SettingsPanel';
import { MainMenu } from './pages/MainMenu';
import { LordSelect } from './pages/LordSelect';
import { GameLayout } from './pages/Game/GameLayout';
import { GameOver } from './pages/GameOver';
import { useUIStore } from './store/uiStore';

export default function App() {
  // P1 增量（T-P1-04）：顶层挂载全局设置面板
  const settingsOpen = useUIStore((s) => s.settingsOpen);
  const closeSettings = useUIStore((s) => s.closeSettings);

  return (
    <ErrorBoundary>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<MainMenu />} />
          <Route path="/lord-select" element={<LordSelect />} />
          <Route path="/game/*" element={<GameLayout />} />
          <Route path="/game-over" element={<GameOver />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {/* 设置面板与路由解耦：始终在 DOM 中（用 open 控制可见） */}
        <SettingsPanel open={settingsOpen} onClose={closeSettings} />
      </ToastProvider>
    </ErrorBoundary>
  );
}
