import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';

interface Props {
  open: boolean;
  attackerWin?: boolean;
  cityName?: string;
  onClose: () => void;
}

export function BattleResultModal({ open, attackerWin, cityName, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle className="font-kai text-center">
        {attackerWin ? '⚔ 战斗胜利' : attackerWin === false ? '🛡 战斗失败' : '↩ 撤退'}
      </DialogTitle>
      <DialogContent>
        <DialogContentText className="text-center">
          {attackerWin
            ? `成功攻占 ${cityName}！`
            : attackerWin === false
              ? '战斗失败，部队折返。'
              : '撤退成功，损失 50% 兵力。'}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center' }}>
        <Button onClick={onClose} variant="contained" color="primary">确定</Button>
      </DialogActions>
    </Dialog>
  );
}
