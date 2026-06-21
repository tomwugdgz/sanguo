/**
 * 单挑弹窗组件（P1 增量，T-P1-04）
 *
 * 设计：
 *  - Modal 形式，嵌入 Battle 页（duelState 非 null 时显示）。
 *  - 双方武将头像 + 名字 + HP/怒气条 + 4 动作按钮 + 回合日志。
 *  - 不能主动关闭（只能等 duelState=null 自动消失）；ESC 也不关闭。
 *  - 4 按钮：攻击 (attack) / 防御 (defend) / 怒气 (critical) / 技能 (critical alt)
 *  - 怒气按钮在攻方 rage < 50 时禁用。
 */
import { useEffect, useMemo, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  LinearProgress,
  Box,
  Typography,
  Stack,
  Divider,
  Tooltip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import type { DuelState } from '@/types';
import { GENERAL_BY_ID } from '@/data/generals';
import {
  DUEL_HP_MAX,
  DUEL_RAGE_MAX,
  DUEL_RAGE_THRESHOLD,
} from '@/constants/gameRules';

/** DuelArena 组件 Props（独立 export 便于测试 import type） */
export interface DuelArenaProps {
  /** 单挑子状态；非空即渲染 */
  duelState: DuelState;
  /** 触发下一步单挑动作（attacker by）；store 层根据内部 state 处理 defender 行动 */
  onAction: (type: 'attack' | 'defend' | 'critical' | 'flee') => void;
  /** 不能主动关闭，传 noop 即可（保留 prop 以便未来扩展） */
  onClose?: () => void;
}

/** 武将头像占位（用首字符 + emoji，无图） */
function GeneralAvatar({ name, side }: { name: string; side: 'attacker' | 'defender' }) {
  const initial = name.slice(0, 1) || '?';
  const emoji = side === 'attacker' ? '⚔️' : '🛡️';
  return (
    <Box
      role="img"
      aria-label={`${name} 头像`}
      sx={{
        width: 64,
        height: 64,
        borderRadius: '50%',
        bgcolor: side === 'attacker' ? 'error.dark' : 'info.dark',
        color: 'common.white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 32,
        fontFamily: '"STKaiti", "KaiTi", serif',
        border: '2px solid',
        borderColor: side === 'attacker' ? 'error.main' : 'info.main',
      }}
    >
      <span aria-hidden="true">{emoji}</span>
      <Typography component="span" sx={{ ml: 0.5, fontSize: 28, fontWeight: 700 }}>
        {initial}
      </Typography>
    </Box>
  );
}

/** 进度条（HP/怒气共用，颜色不同） */
function Bar({
  label,
  value,
  max,
  color,
  thresholdLabel,
}: {
  label: string;
  value: number;
  max: number;
  color: 'success' | 'warning' | 'error' | 'info';
  thresholdLabel?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <Box sx={{ width: '100%' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline">
        <Typography variant="caption" color="text.secondary">{label}</Typography>
        <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
          {Math.round(value)} / {max}
          {thresholdLabel ? `  ${thresholdLabel}` : ''}
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={pct}
        color={color}
        sx={{ height: 10, borderRadius: 1, mt: 0.5 }}
        aria-label={`${label} ${Math.round(value)} / ${max}`}
      />
    </Box>
  );
}

/** 武将单侧面板 */
function SidePanel({
  side,
  generalId,
  hp,
  rage,
}: {
  side: 'attacker' | 'defender';
  generalId: number;
  hp: number;
  rage: number;
}) {
  const name = GENERAL_BY_ID[generalId]?.name ?? `将${generalId}`;
  const sideLabel = side === 'attacker' ? '攻方' : '守方';
  return (
    <Box
      data-testid={`duel-side-${side}`}
      sx={{
        flex: 1,
        p: 2,
        bgcolor: 'background.paper',
        borderRadius: 1,
        border: '1px solid',
        borderColor: side === 'attacker' ? 'error.main' : 'info.main',
      }}
    >
      <Stack direction="row" alignItems="center" spacing={2} mb={1}>
        <GeneralAvatar name={name} side={side} />
        <Box>
          <Typography variant="caption" color="text.secondary">{sideLabel}</Typography>
          <Typography variant="h6" sx={{ fontFamily: '"STKaiti", "KaiTi", serif', color: 'primary.contrastText' }}>
            {name}
          </Typography>
        </Box>
      </Stack>
      <Stack spacing={1.5} mt={1}>
        <Bar label="HP" value={hp} max={DUEL_HP_MAX} color={hp > 30 ? 'success' : 'error'} />
        <Bar
          label="怒气"
          value={rage}
          max={DUEL_RAGE_MAX}
          color="warning"
          thresholdLabel={rage >= DUEL_RAGE_THRESHOLD ? '✓ 可必杀' : ''}
        />
      </Stack>
    </Box>
  );
}

/** DuelArena 主体 */
export function DuelArena({ duelState, onAction, onClose }: DuelArenaProps) {
  const attackerName = GENERAL_BY_ID[duelState.attackerId]?.name ?? `将${duelState.attackerId}`;
  const defenderName = GENERAL_BY_ID[duelState.defenderId]?.name ?? `将${duelState.defenderId}`;

  // 最近 5 条日志（按顺序：最新的在最后）
  const recentLogs = useMemo(() => {
    return duelState.logs.slice(-5);
  }, [duelState.logs]);

  // 日志滚动到底部
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [recentLogs.length]);

  // 关闭拦截：点击遮罩/ESC/右上角 X 都不真正关闭
  const handleClose = (_event: object, reason: 'backdropClick' | 'escapeKeyDown') => {
    // 透传到调用方（可作为日志/埋点）；不调用 onClose
    if (onClose) onClose();
    void reason;
  };

  const isFinished = duelState.duelStatus === 'finished';
  const attackerRage = duelState.rage.attacker;
  const canCritical = attackerRage >= DUEL_RAGE_THRESHOLD && !isFinished;

  return (
    <Dialog
      open
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      aria-labelledby="duel-arena-title"
      aria-describedby="duel-arena-desc"
      data-testid="duel-arena-dialog"
      // 阻止 ESC 真正关闭
      disableEscapeKeyDown
    >
      <DialogTitle id="duel-arena-title" sx={{ fontFamily: '"STKaiti", "KaiTi", serif' }}>
        ⚔ 单挑 · 第 {duelState.turns} 回合
        <IconButton
          aria-label="关闭单挑弹窗（不可关闭，需等待自动结束）"
          onClick={handleClose as unknown as () => void}
          sx={{ position: 'absolute', right: 8, top: 8 }}
          size="small"
          disabled
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers id="duel-arena-desc">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <SidePanel
            side="attacker"
            generalId={duelState.attackerId}
            hp={duelState.hp.attacker}
            rage={attackerRage}
          />
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 60,
            }}
            aria-hidden="true"
          >
            <Typography
              variant="h4"
              sx={{ fontFamily: '"STKaiti", "KaiTi", serif', color: 'warning.main' }}
            >
              VS
            </Typography>
          </Box>
          <SidePanel
            side="defender"
            generalId={duelState.defenderId}
            hp={duelState.hp.defender}
            rage={duelState.rage.defender}
          />
        </Stack>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 2, mb: 1 }}
          data-testid="duel-current-turn"
        >
          当前状态：
          {isFinished
            ? duelState.winner === 'attacker'
              ? `${attackerName} 胜利`
              : duelState.winner === 'defender'
                ? `${defenderName} 胜利`
                : '已结束'
            : `${attackerName} 出招中（守方保留上一回合动作）`}
        </Typography>

        <Divider sx={{ my: 1.5 }} />
        <Typography variant="subtitle2" gutterBottom>回合日志</Typography>
        <Box
          ref={logRef}
          data-testid="duel-log"
          sx={{
            bgcolor: 'background.default',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1,
            p: 1,
            minHeight: 120,
            maxHeight: 200,
            overflowY: 'auto',
            fontFamily: 'monospace',
            fontSize: 13,
          }}
          aria-live="polite"
        >
          {recentLogs.length === 0 ? (
            <Typography variant="caption" color="text.secondary">（尚无日志）</Typography>
          ) : (
            recentLogs.map((line, idx) => (
              <div key={`${idx}-${line}`} data-testid="duel-log-line">
                <span style={{ color: '#9A9AA8' }}>{idx + 1}. </span>
                {line}
              </div>
            ))
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1 }}>
        <Tooltip title="普通攻击：可能命中对手">
          <span>
            <Button
              data-testid="duel-action-attack"
              variant="contained"
              color="error"
              onClick={() => onAction('attack')}
              disabled={isFinished}
              aria-label="攻击"
            >
              🗡 攻击
            </Button>
          </span>
        </Tooltip>
        <Tooltip title="防御：本回合减伤 50%">
          <span>
            <Button
              data-testid="duel-action-defend"
              variant="outlined"
              color="info"
              onClick={() => onAction('defend')}
              disabled={isFinished}
              aria-label="防御"
            >
              🛡 防御
            </Button>
          </span>
        </Tooltip>
        <Tooltip
          title={
            canCritical
              ? '必杀：怒气归 0，伤害 × 2.5'
              : `怒气需 ≥ ${DUEL_RAGE_THRESHOLD} 才能使用（当前 ${attackerRage}）`
          }
        >
          <span>
            <Button
              data-testid="duel-action-rage"
              variant="outlined"
              color="warning"
              onClick={() => onAction('critical')}
              disabled={!canCritical}
              aria-label="怒气（必杀）"
            >
              💢 怒气
            </Button>
          </span>
        </Tooltip>
        <Tooltip title="撤退（特殊技能）：放弃本回合，判负">
          <span>
            <Button
              data-testid="duel-action-skill"
              variant="text"
              color="inherit"
              onClick={() => onAction('flee')}
              disabled={isFinished}
              aria-label="技能（撤退）"
            >
              ✨ 技能
            </Button>
          </span>
        </Tooltip>
      </DialogActions>
    </Dialog>
  );
}

export default DuelArena;
