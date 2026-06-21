/**
 * 测试公共工具
 * - renderWithProviders: 包装 ThemeProvider + HashRouter，让 MUI 组件能正常渲染
 * - resetStores: 重置 gameStore + uiStore + sound controller（test-only 钩子）
 */
import type { ReactNode, ReactElement } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { HashRouter } from 'react-router-dom';
import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import { useGameStore } from '@/store/gameStore';
import { useUIStore } from '@/store/uiStore';
import {
  __resetSoundControllerForTest,
  __isSoundEnabledForTest,
} from '@/utils/sound';

const testTheme = createTheme({
  palette: { mode: 'dark' },
});

function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={testTheme}>
      <CssBaseline />
      <HashRouter>{children}</HashRouter>
    </ThemeProvider>
  );
}

export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
): RenderResult {
  return render(ui, { wrapper: Providers, ...options });
}

/** 重置所有全局状态（每个 test 顶部调用） */
export function resetAllStores(): void {
  // gameStore
  const gs = useGameStore.getState();
  gs.reset();
  // uiStore
  useUIStore.setState({
    settingsOpen: false,
    audioEnabled: true,
    sfxEnabled: true,
    toasts: [],
    isInternalPanelOpen: false,
    isBattleViewOpen: false,
    selectedGeneralId: null,
    selectedCityId: null,
    isAutoSaving: false,
  });
  // sound
  __resetSoundControllerForTest();
  // 保留音频启用状态以保证测试可预期
  void __isSoundEnabledForTest;
}
