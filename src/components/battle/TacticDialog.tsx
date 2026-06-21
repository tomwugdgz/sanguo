/**
 * 计策选择弹窗（P1 增量，T-P1-04）
 *
 * 设计：
 *  - Modal 形式（Dialog）。
 *  - 展示 6 张计策卡（从 TACTICS 数组遍历，不写死）。
 *  - 每张卡显示：名称、描述、消耗（cost）、成功率（成功概率条）。
 *  - hover 显示详细 effects 预览（Tooltip）。
 *  - 选完调 onSelect(tacticId)，由调用方决定如何触发 useTacticInBattle。
 *  - 关闭：右上角 X + 点击遮罩关闭。
 */
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Card,
  CardActionArea,
  CardContent,
  Typography,
  Box,
  LinearProgress,
  Tooltip,
  Stack,
  Chip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { TACTICS } from '@/data/tactics';
import type { Tactic, TacticEffect } from '@/types';

/** TacticDialog 组件 Props（独立 export 便于测试 import type） */
export interface TacticDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (tacticId: number) => void;
  /** 施计方；目前仅用于展示在标题 */
  side?: 'attack' | 'defense';
}

/** 把 TacticEffect 翻译成中文描述 */
function describeEffect(effect: TacticEffect): string {
  switch (effect.type) {
    case 'fire':
      return `造成 ${(effect.damage * 100).toFixed(0)}% 兵力伤害`;
    case 'disrupt':
      return `敌方攻击 -${(effect.attackReduce * 100).toFixed(0)}%（1 回合）`;
    case 'snipe':
      return `对单一武将造成 ${effect.singleTargetDamage} 固定伤害`;
    case 'flood':
      return `造成 ${(effect.damage * 100).toFixed(0)}% 兵力伤害（水上专用）`;
    case 'rock':
      return `造成 ${(effect.damage * 100).toFixed(0)}% 兵力伤害（山地专用）`;
    case 'bribe':
      return `目标忠诚 -${effect.loyaltyReduce}`;
    default: {
      // 兜底：未穷尽时打印 type
      const _exhaustive: never = effect;
      return String(_exhaustive);
    }
  }
}

function TacticCard({
  tactic,
  onSelect,
}: {
  tactic: Tactic;
  onSelect: (id: number) => void;
}) {
  const successPct = Math.round(tactic.baseSuccessRate * 10) / 10;
  return (
    <Card
      variant="outlined"
      sx={{ height: '100%' }}
      data-testid={`tactic-card-${tactic.id}`}
    >
      <CardActionArea
        onClick={() => onSelect(tactic.id)}
        aria-label={`选择计策 ${tactic.name}`}
        sx={{ height: '100%' }}
        data-testid={`tactic-card-action-${tactic.id}`}
      >
        <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" alignItems="baseline" justifyContent="space-between" mb={0.5}>
            <Typography variant="h6" sx={{ fontFamily: '"STKaiti", "KaiTi", serif' }}>
              {tactic.name}
            </Typography>
            <Chip
              size="small"
              label={`金 ${tactic.cost}`}
              color="warning"
              variant="outlined"
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ minHeight: 40 }}>
            {tactic.description}
          </Typography>
          <Box sx={{ mt: 1 }}>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" color="text.secondary">成功率</Typography>
              <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                {successPct}%
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={Math.min(100, successPct * 10)}
              color={successPct >= 70 ? 'success' : successPct >= 50 ? 'warning' : 'error'}
              sx={{ height: 6, borderRadius: 1, mt: 0.5 }}
              aria-label={`成功率 ${successPct}%`}
            />
          </Box>
          <Tooltip
            title={<Box sx={{ p: 0.5 }}>{describeEffect(tactic.effect)}</Box>}
            placement="top"
            arrow
          >
            <Typography
              variant="caption"
              color="primary"
              sx={{ mt: 1, textAlign: 'right' }}
            >
              详细效果 ▾
            </Typography>
          </Tooltip>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export function TacticDialog({ open, onClose, onSelect, side = 'attack' }: TacticDialogProps) {
  // 关键：所有 6 张卡均从 TACTICS 数组遍历（不自写列表）
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      aria-labelledby="tactic-dialog-title"
      data-testid="tactic-dialog"
    >
      <DialogTitle id="tactic-dialog-title" sx={{ fontFamily: '"STKaiti", "KaiTi", serif' }}>
        🎯 选择计策（{side === 'attack' ? '攻方' : '守方'}）
        <IconButton
          aria-label="关闭计策选择"
          onClick={onClose}
          sx={{ position: 'absolute', right: 8, top: 8 }}
          size="small"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Box
          data-testid="tactic-grid"
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: '1fr 1fr',
              md: '1fr 1fr 1fr',
            },
            gap: 2,
          }}
        >
          {TACTICS.map((tactic) => (
            <TacticCard key={tactic.id} tactic={tactic} onSelect={onSelect} />
          ))}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">取消</Button>
      </DialogActions>
    </Dialog>
  );
}

export default TacticDialog;
