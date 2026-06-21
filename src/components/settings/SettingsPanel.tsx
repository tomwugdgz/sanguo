/**
 * 全局设置面板（P1 增量，T-P1-04）
 *
 * - Drawer 形式，从右上角齿轮按钮打开。
 * - 2 个开关：背景音乐（audioEnabled，P1 阶段为预留）；音效（sfxEnabled，真实生效）。
 * - 每次切换 sfxEnabled 时播放一次 `turn` 音效（用于"听得到反馈"）。
 * - 底部附版本号 + 关闭按钮。
 */
import { useCallback, useEffect } from 'react';
import {
  Drawer,
  Box,
  Typography,
  Switch,
  FormControlLabel,
  Divider,
  Button,
  Stack,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useUIStore } from '@/store/uiStore';
import { getSoundController } from '@/utils/sound';
import packageJson from '../../../package.json';

/** SettingsPanel 组件 Props（独立 export 便于测试 import type） */
export interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const audioEnabled = useUIStore((s) => s.audioEnabled);
  const sfxEnabled = useUIStore((s) => s.sfxEnabled);
  const setAudioEnabled = useUIStore((s) => s.setAudioEnabled);
  const setSfxEnabled = useUIStore((s) => s.setSfxEnabled);

  /**
   * 同步 sfxEnabled 到 SoundController（每次打开 / 关闭抽屉 / sfxEnabled 变化时）
   * - 当 setSfxEnabled(false) 时 controller.setEnabled(false) → 不创建 AudioContext
   * - 当 setSfxEnabled(true)  时 controller.setEnabled(true)  → 后续 play 才会触发
   */
  useEffect(() => {
    getSoundController().setEnabled(sfxEnabled);
  }, [sfxEnabled]);

  /**
   * 切换 sfxEnabled 时播放一次 turn 音
   */
  const handleToggleSfx = useCallback(
    (_event: unknown, checked: boolean) => {
      setSfxEnabled(checked);
      // 切换后立刻播一次：开 → 有声；关 → 仍尝试 play（被 setEnabled(false) 拦截）
      getSoundController().playTurn();
    },
    [setSfxEnabled],
  );

  const handleToggleAudio = useCallback(
    (_event: unknown, checked: boolean) => {
      setAudioEnabled(checked);
    },
    [setAudioEnabled],
  );

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      data-testid="settings-drawer"
      PaperProps={{
        sx: { width: { xs: '85vw', sm: 360 }, p: 2, bgcolor: 'background.paper' },
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
        <Typography
          variant="h6"
          sx={{ fontFamily: '"STKaiti", "KaiTi", serif' }}
        >
          ⚙ 设置
        </Typography>
        <IconButton
          onClick={onClose}
          aria-label="关闭设置"
          size="small"
          data-testid="settings-close-icon"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Stack>
      <Divider sx={{ my: 1 }} />

      <Stack spacing={2} mt={1}>
        <FormControlLabel
          control={
            <Switch
              checked={audioEnabled}
              onChange={handleToggleAudio}
              inputProps={{ 'aria-label': '背景音乐', 'data-testid': 'switch-audio' } as object}
              data-testid="switch-audio"
            />
          }
          label={
            <Box>
              <Typography>背景音乐</Typography>
              <Typography variant="caption" color="text.secondary">
                P1 阶段仅预留开关位
              </Typography>
            </Box>
          }
        />
        <FormControlLabel
          control={
            <Switch
              checked={sfxEnabled}
              onChange={handleToggleSfx}
              inputProps={{ 'aria-label': '音效', 'data-testid': 'switch-sfx' } as object}
              data-testid="switch-sfx"
            />
          }
          label={
            <Box>
              <Typography>音效</Typography>
              <Typography variant="caption" color="text.secondary">
                关闭后所有 play 调用静默
              </Typography>
            </Box>
          }
        />
      </Stack>

      <Box sx={{ flex: 1 }} />
      <Divider sx={{ my: 2 }} />
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary">
          版本 v{packageJson.version}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={onClose}
          data-testid="settings-close-button"
        >
          关闭
        </Button>
      </Stack>
    </Drawer>
  );
}

export default SettingsPanel;
