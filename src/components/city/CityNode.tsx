import { memo } from 'react';
import type { City } from '@/types';
import { FACTION_COLORS } from '@/constants';

interface Props {
  city: City;
  isSelected: boolean;
  hasAction: boolean;
  onClick: (city: City) => void;
  onHover: (city: City | null) => void;
}

function CityNodeRaw({ city, isSelected, hasAction, onClick, onHover }: Props) {
  const colors = FACTION_COLORS[city.owner] || FACTION_COLORS[3];
  const isCapital = false;  // 简化
  return (
    <g
      transform={`translate(${city.x},${city.y})`}
      onClick={() => onClick(city)}
      onMouseEnter={() => onHover(city)}
      onMouseLeave={() => onHover(null)}
      style={{ cursor: 'pointer' }}
    >
      {isSelected && (
        <circle r="18" fill="none" stroke="#F1C40F" strokeWidth="2" opacity="0.8">
          <animate attributeName="r" values="18;22;18" dur="2s" repeatCount="indefinite" />
        </circle>
      )}
      <circle
        r="12"
        fill={colors.main}
        stroke={isSelected ? '#F1C40F' : '#fff'}
        strokeWidth={isSelected ? 3 : 1.5}
        opacity={hasAction ? 1 : 0.85}
      />
      <text
        y="3"
        textAnchor="middle"
        fill="#fff"
        fontSize="11"
        fontWeight="bold"
        pointerEvents="none"
      >
        {city.name.length}
      </text>
      <text
        y="28"
        textAnchor="middle"
        fill="#E6E6EA"
        fontSize="12"
        fontWeight="600"
        style={{ paintOrder: 'stroke' }}
        stroke="#1B1B1F"
        strokeWidth="3"
        pointerEvents="none"
      >
        {city.name}
      </text>
    </g>
  );
}

export const CityNode = memo(CityNodeRaw, (prev, next) =>
  prev.city.id === next.city.id &&
  prev.city.owner === next.city.owner &&
  prev.city.x === next.city.x &&
  prev.city.y === next.city.y &&
  prev.isSelected === next.isSelected &&
  prev.hasAction === next.hasAction,
);
