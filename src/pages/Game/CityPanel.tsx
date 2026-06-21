import { useParams, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { ActionCard } from '@/components/internal/ActionCard';
import { ActionQueue } from '@/components/internal/ActionQueue';
import { GeneralList } from '@/components/general/GeneralList';
import { formatNumber } from '@/utils/format';
import { IconButton, Dialog, DialogTitle, DialogContent, DialogActions, Button, MenuItem, Select, FormControl, InputLabel } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { INTERNAL_ACTIONS } from '@/constants/gameRules';
import { GeneralDetailModal } from './GeneralDetailModal';

export function CityPanel() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const cityId = parseInt(id ?? '0');
  const gameState = useGameStore((s) => s.gameState);
  const executeInternalAction = useGameStore((s) => s.executeInternalAction);
  const showToast = (msg: string, sev: 'success' | 'warning' | 'info' | 'error' = 'success') => {
    // 简单toast调用
    const event = new CustomEvent('sanguo-toast', { detail: { message: msg, severity: sev } });
    window.dispatchEvent(event);
  };

  const [selectedGeneralId, setSelectedGeneralId] = useState<number | null>(null);
  const [recruitOpen, setRecruitOpen] = useState(false);

  if (!gameState) return null;
  const city = gameState.allCities.find((c) => c.id === cityId);
  if (!city) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="sk-card p-4">
          <p>城市不存在</p>
          <Button onClick={() => navigate('/game/strategy')}>返回</Button>
        </div>
      </div>
    );
  }

  const isPlayerCity = city.owner === gameState.playerFactionId;
  const generals = gameState.allGenerals.filter((g) => g.cityId === cityId);

  const handleAction = (type: keyof typeof INTERNAL_ACTIONS) => {
    if (!isPlayerCity) {
      showToast('非己方城市，不可执行内政', 'warning');
      return;
    }
    if (type === 'recruit') {
      setRecruitOpen(true);
      return;
    }
    // 默认使用本城第一个武将
    if (generals.length === 0) {
      showToast('该城无可用武将', 'warning');
      return;
    }
    const general = selectedGeneralId !== null
      ? generals.find((g) => g.id === selectedGeneralId)
      : generals[0];
    if (!general) {
      showToast('请选择武将', 'warning');
      return;
    }
    executeInternalAction({ cityId, type, generalId: general.id });
    showToast(`${INTERNAL_ACTIONS[type].name} 已执行`, 'success');
  };

  return (
    <div className="w-full h-full flex bg-sk-bg/80 backdrop-blur-sm">
      {/* 左侧：武将列表 */}
      <div className="w-1/3 border-r border-sk-border flex flex-col">
        <div className="p-3 border-b border-sk-border flex items-center justify-between">
          <div>
            <h2 className="font-kai text-xl text-sk-gold">{city.name} · 武将</h2>
            <p className="text-xs text-sk-muted">{generals.length} 人</p>
          </div>
          <IconButton onClick={() => navigate('/game/strategy')}>
            <CloseIcon />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto">
          <GeneralList
            cityId={cityId}
            selectedGeneralId={selectedGeneralId}
            onSelectGeneral={setSelectedGeneralId}
          />
        </div>
      </div>

      {/* 右侧：内政 */}
      <div className="flex-1 flex flex-col p-4 overflow-y-auto">
        <div className="sk-card p-3 mb-3">
          <h2 className="font-kai text-2xl text-sk-gold mb-2">{city.name} · 内政</h2>
          <div className="grid grid-cols-4 gap-2 text-sm">
            <Stat label="防御" value={city.defense} />
            <Stat label="土地" value={city.land} />
            <Stat label="商业" value={city.commerce} />
            <Stat label="农业" value={city.agriculture} />
            <Stat label="统治" value={city.ruling} color={city.ruling < 50 ? '#E74C3C' : undefined} />
            <Stat label="防灾" value={city.disaster} />
            <Stat label="金" value={formatNumber(city.gold)} color="#F1C40F" />
            <Stat label="米" value={formatNumber(city.rice)} color="#F39C12" />
            <Stat label="人口" value={formatNumber(city.population)} />
            <Stat label="宝物" value={city.treasure} />
          </div>
        </div>

        <h3 className="font-kai text-lg text-sk-gold mb-2">内政指令</h3>
        <div className="grid grid-cols-2 gap-2 mb-3">
          {(Object.keys(INTERNAL_ACTIONS) as Array<keyof typeof INTERNAL_ACTIONS>).map((type) => (
            <ActionCard
              key={type}
              type={type}
              disabled={!isPlayerCity}
              onClick={() => handleAction(type)}
            />
          ))}
        </div>

        <ActionQueue />
      </div>

      {recruitOpen && (
        <RecruitDialog
          cityId={cityId}
          open={recruitOpen}
          onClose={() => setRecruitOpen(false)}
          executorId={selectedGeneralId ?? generals[0]?.id ?? -1}
        />
      )}

      {selectedGeneralId !== null && (
        <GeneralDetailModal
          generalId={selectedGeneralId}
          open={!!selectedGeneralId}
          onClose={() => setSelectedGeneralId(null)}
        />
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="text-center">
      <div className="text-xs text-sk-muted">{label}</div>
      <div className="text-base font-mono font-bold" style={{ color: color ?? '#E6E6EA' }}>{typeof value === 'number' ? formatNumber(value) : value}</div>
    </div>
  );
}

function RecruitDialog({ open, onClose, cityId, executorId }: { open: boolean; onClose: () => void; cityId: number; executorId: number }) {
  const gameState = useGameStore((s) => s.gameState);
  const recruitGeneral = useGameStore((s) => s.recruitGeneral);
  const [targetId, setTargetId] = useState<number | null>(null);
  if (!gameState) return null;
  const targets = gameState.allGenerals.filter((g) => g.status === 'wild' || g.status === 'prisoner');
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>登用武将</DialogTitle>
      <DialogContent>
        <FormControl fullWidth>
          <InputLabel>选择目标</InputLabel>
          <Select
            value={targetId ?? ''}
            label="选择目标"
            onChange={(e) => setTargetId(Number(e.target.value))}
          >
            {targets.length === 0 && <MenuItem value="">无在野/俘虏武将</MenuItem>}
            {targets.map((g) => (
              <MenuItem key={g.id} value={g.id}>
                {g.name} ({g.status === 'wild' ? '在野' : '俘虏'})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>取消</Button>
        <Button
          variant="contained"
          disabled={targetId === null}
          onClick={() => {
            if (targetId !== null) {
              recruitGeneral(executorId, targetId, cityId);
              onClose();
            }
          }}
        >
          登用
        </Button>
      </DialogActions>
    </Dialog>
  );
}
