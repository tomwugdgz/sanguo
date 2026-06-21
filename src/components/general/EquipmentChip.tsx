import { Chip } from '@mui/material';
import type { Weapon, Armor, Book } from '@/types';

export function WeaponChip({ weapon, onDelete }: { weapon: Weapon | null; onDelete?: () => void }) {
  if (!weapon) return <Chip label="无武器" size="small" variant="outlined" />;
  return (
    <Chip
      label={`⚔ ${weapon.name} +${weapon.attackBonus}`}
      color="error"
      size="small"
      onDelete={onDelete}
      variant="outlined"
    />
  );
}

export function ArmorChip({ armor, onDelete }: { armor: Armor | null; onDelete?: () => void }) {
  if (!armor) return <Chip label="无防具" size="small" variant="outlined" />;
  return (
    <Chip
      label={`🛡 ${armor.name} +${armor.defenseBonus}`}
      color="info"
      size="small"
      onDelete={onDelete}
      variant="outlined"
    />
  );
}

export function BookChip({ book, onDelete }: { book: Book | null; onDelete?: () => void }) {
  if (!book) return <Chip label="无书籍" size="small" variant="outlined" />;
  return (
    <Chip
      label={`📖 ${book.name} +${book.intelBonus}`}
      color="secondary"
      size="small"
      onDelete={onDelete}
      variant="outlined"
    />
  );
}
