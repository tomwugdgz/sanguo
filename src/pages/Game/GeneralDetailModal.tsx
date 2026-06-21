import { Dialog, DialogTitle, DialogContent, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useGameStore } from '@/store/gameStore';
import { GeneralRadar } from '@/components/general/GeneralRadar';
import { WeaponChip, ArmorChip, BookChip } from '@/components/general/EquipmentChip';
import { formatNumber } from '@/utils/format';

interface Props {
  generalId: number;
  open: boolean;
  onClose: () => void;
}

export function GeneralDetailModal({ generalId, open, onClose }: Props) {
  const gameState = useGameStore((s) => s.gameState);
  if (!gameState) return null;
  const general = gameState.allGenerals.find((g) => g.id === generalId);
  if (!general) return null;
  const city = gameState.allCities.find((c) => c.id === general.cityId);
  const faction = city ? gameState.factions.find((f) => f.id === city.owner) : null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="font-kai text-sk-gold text-2xl">{general.name}</span>
        <IconButton onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <div className="flex gap-6">
          <div className="flex-shrink-0">
            <GeneralRadar general={general} size={240} />
          </div>
          <div className="flex-1">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Detail label="君主" value={faction?.name ?? '无'} />
              <Detail label="所在" value={city?.name ?? '无'} />
              <Detail label="等级" value={`Lv.${general.level}`} />
              <Detail label="经验" value={`${general.exp}/${general.level * 100}`} />
              <Detail label="兵种" value={trText(general.troopType)} />
              <Detail label="兵力" value={formatNumber(general.soldiers)} />
              <Detail label="状态" value={statusText(general.status)} />
              <Detail label="相性" value={String(general.compatibility)} />
            </div>
            <div className="mt-4">
              <h4 className="font-kai text-sk-gold text-base mb-2">装备</h4>
              <div className="flex gap-2 flex-wrap">
                <WeaponChip weapon={general.weapon !== null ? { id: general.weapon, name: '已装备', attackBonus: 0, price: 0 } : null} />
                <ArmorChip armor={general.armor !== null ? { id: general.armor, name: '已装备', defenseBonus: 0, price: 0 } : null} />
                <BookChip book={general.book !== null ? { id: general.book, name: '已装备', intelBonus: 0, price: 0 } : null} />
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-sk-muted">{label}</div>
      <div className="text-base text-sk-text">{value}</div>
    </div>
  );
}

function trText(t: string) {
  return { plain: '平军', water: '水军', mountain: '山军' }[t] ?? t;
}

function statusText(s: string) {
  return { serve: '仕官', wild: '在野', prisoner: '俘虏', dead: '阵亡' }[s] ?? s;
}
