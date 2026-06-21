import { memo } from 'react';
import type { General } from '@/types';
import { Tooltip } from '@mui/material';
import { getWeapon, getArmor, getBook } from '@/data/equipment';

interface Props {
  general: General;
  selected?: boolean;
  showCity?: boolean;
  onClick?: (general: General) => void;
}

function GeneralCardRaw({ general, selected, showCity, onClick }: Props) {
  const weapon = getWeapon(general.weapon);
  const armor = getArmor(general.armor);
  const book = getBook(general.book);
  const status = general.status;
  return (
    <div
      onClick={() => onClick?.(general)}
      className={`sk-card p-2 ${selected ? 'border-sk-gold' : ''} ${onClick ? 'cursor-pointer hover:border-sk-shu' : ''}`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="font-kai text-base text-sk-gold">{general.name}</span>
        <span className="text-xs text-sk-muted">Lv.{general.level}</span>
      </div>
      <div className="grid grid-cols-5 gap-1 text-xs">
        <Stat label="体" value={general.body} />
        <Stat label="武" value={general.strength} highlight={general.strength >= 90} />
        <Stat label="智" value={general.intel} highlight={general.intel >= 90} />
        <Stat label="德" value={general.charm} highlight={general.charm >= 90} />
        <Stat label="忠" value={general.loyalty} warn={general.loyalty < 30} />
      </div>
      <div className="flex gap-1 mt-1 flex-wrap">
        {weapon && <span className="text-[10px] px-1 bg-red-900/40 rounded">{weapon.name}</span>}
        {armor && <span className="text-[10px] px-1 bg-blue-900/40 rounded">{armor.name}</span>}
        {book && <span className="text-[10px] px-1 bg-purple-900/40 rounded">{book.name}</span>}
      </div>
      <div className="flex items-center justify-between mt-1 text-[10px] text-sk-muted">
        <span>{statusText(status)}</span>
        <span>兵 {general.soldiers}</span>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight, warn }: { label: string; value: number; highlight?: boolean; warn?: boolean }) {
  return (
    <div className="text-center">
      <div className="text-[10px] text-sk-muted">{label}</div>
      <div className={`font-mono ${highlight ? 'text-sk-gold font-bold' : warn ? 'text-sk-shu' : 'text-sk-text'}`}>{value}</div>
    </div>
  );
}

function statusText(s: General['status']) {
  switch (s) {
    case 'serve': return '✓ 仕官';
    case 'wild': return '◯ 在野';
    case 'prisoner': return '⚠ 俘虏';
    case 'dead': return '✗ 阵亡';
  }
}

export const GeneralCard = memo(GeneralCardRaw);
