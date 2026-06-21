import type { City } from '@/types';
import { formatNumber } from '@/utils/format';
import { FACTION_COLORS } from '@/constants';

export function CityTooltip({ city }: { city: City | null }) {
  if (!city) return null;
  const colors = FACTION_COLORS[city.owner];
  return (
    <div className="sk-card p-2 text-xs min-w-[160px]">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-3 h-3 rounded-full" style={{ background: colors.main }} />
        <span className="font-bold text-base">{city.name}</span>
      </div>
      <div className="sk-stat"><span className="sk-stat-label">武将</span><span className="sk-stat-value">{city.generals.length}</span></div>
      <div className="sk-stat"><span className="sk-stat-label">金</span><span className="sk-stat-value">{formatNumber(city.gold)}</span></div>
      <div className="sk-stat"><span className="sk-stat-label">米</span><span className="sk-stat-value">{formatNumber(city.rice)}</span></div>
      <div className="sk-stat"><span className="sk-stat-label">统治</span><span className="sk-stat-value">{city.ruling}</span></div>
    </div>
  );
}
