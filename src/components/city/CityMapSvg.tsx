import { useMemo } from 'react';
import type { City, Faction } from '@/types';
import { CITIES_DATA, CITY_ADJACENCY } from '@/data/cities';
import { CityNode } from './CityNode';
import { CityTooltip } from './CityTooltip';

interface Props {
  width?: number;
  height?: number;
  selectedCityId: number | null;
  hoveredCity: City | null;
  pendingCityIds: Set<number>;
  onCityClick: (city: City) => void;
  onCityHover: (city: City | null) => void;
}

const VIEW_W = 1600;
const VIEW_H = 900;

export function CityMapSvg({
  width = 1500, height = 800,
  selectedCityId, hoveredCity, pendingCityIds,
  onCityClick, onCityHover,
}: Props) {
  // 路径连线（淡显示）
  const links = useMemo(() => {
    const out: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (const [from, tos] of Object.entries(CITY_ADJACENCY)) {
      const a = CITIES_DATA[parseInt(from)];
      if (!a) continue;
      for (const t of tos) {
        if (parseInt(from) < t) {
          const b = CITIES_DATA[t];
          if (b) out.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, key: `${from}-${t}` });
        }
      }
    }
    return out;
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-sk-bg">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid meet"
        className="mx-auto"
        style={{ maxWidth: '100%', maxHeight: '100%' }}
      >
        {/* 背景装饰 */}
        <defs>
          <radialGradient id="map-bg" cx="50%" cy="50%">
            <stop offset="0%" stopColor="#26262D" />
            <stop offset="100%" stopColor="#1B1B1F" />
          </radialGradient>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#2A2A33" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width={VIEW_W} height={VIEW_H} fill="url(#map-bg)" />
        <rect width={VIEW_W} height={VIEW_H} fill="url(#grid)" />

        {/* 大区装饰 */}
        <text x="100" y="100" fill="#2A2A33" fontSize="48" fontFamily="STKaiti, KaiTi, serif">北</text>
        <text x="200" y="500" fill="#2A2A33" fontSize="48" fontFamily="STKaiti, KaiTi, serif">西</text>
        <text x="1300" y="700" fill="#2A2A33" fontSize="48" fontFamily="STKaiti, KaiTi, serif">东</text>
        <text x="600" y="850" fill="#2A2A33" fontSize="48" fontFamily="STKaiti, KaiTi, serif">南</text>

        {/* 路径连线 */}
        {links.map((l) => (
          <line
            key={l.key}
            x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
            stroke="#3A3A45" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6"
          />
        ))}

        {/* 城市节点 */}
        {CITIES_DATA.map((city) => (
          <CityNode
            key={city.id}
            city={city}
            isSelected={selectedCityId === city.id}
            hasAction={pendingCityIds.has(city.id)}
            onClick={onCityClick}
            onHover={onCityHover}
          />
        ))}
      </svg>
      {hoveredCity && (
        <div
          className="absolute pointer-events-none z-10"
          style={{ left: '10px', top: '10px' }}
        >
          <CityTooltip city={hoveredCity} />
        </div>
      )}
    </div>
  );
}
