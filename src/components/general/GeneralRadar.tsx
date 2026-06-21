import type { General } from '@/types';

interface Props {
  general: General;
  size?: number;
}

export function GeneralRadar({ general, size = 200 }: Props) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.4;
  const stats = [
    { label: '体', value: general.body },
    { label: '武', value: general.strength },
    { label: '智', value: general.intel },
    { label: '德', value: general.charm },
    { label: '忠', value: general.loyalty },
  ];
  const angle = (i: number) => (Math.PI * 2 * i) / stats.length - Math.PI / 2;

  // 计算五边形路径
  const polygonPoints = stats.map((s, i) => {
    const r = (s.value / 100) * radius;
    const x = cx + Math.cos(angle(i)) * r;
    const y = cy + Math.sin(angle(i)) * r;
    return `${x},${y}`;
  }).join(' ');

  // 网格
  const gridPolygons = [0.25, 0.5, 0.75, 1].map((scale) => {
    const points = stats.map((_, i) => {
      const r = scale * radius;
      const x = cx + Math.cos(angle(i)) * r;
      const y = cy + Math.sin(angle(i)) * r;
      return `${x},${y}`;
    }).join(' ');
    return points;
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* 网格 */}
      {gridPolygons.map((p, i) => (
        <polygon
          key={i}
          points={p}
          fill="none"
          stroke="#3A3A45"
          strokeWidth="1"
          opacity={0.5 + i * 0.1}
        />
      ))}
      {/* 轴线 */}
      {stats.map((_, i) => {
        const x = cx + Math.cos(angle(i)) * radius;
        const y = cy + Math.sin(angle(i)) * radius;
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#3A3A45" strokeWidth="1" />;
      })}
      {/* 数据 */}
      <polygon
        points={polygonPoints}
        fill="rgba(231,76,60,0.3)"
        stroke="#E74C3C"
        strokeWidth="2"
      />
      {/* 标签 */}
      {stats.map((s, i) => {
        const x = cx + Math.cos(angle(i)) * (radius + 16);
        const y = cy + Math.sin(angle(i)) * (radius + 16);
        return (
          <g key={i}>
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#E6E6EA"
              fontSize="12"
              fontWeight="bold"
            >
              {s.label}
            </text>
            <text
              x={x}
              y={y + 14}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#F1C40F"
              fontSize="11"
              fontFamily="monospace"
            >
              {s.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
