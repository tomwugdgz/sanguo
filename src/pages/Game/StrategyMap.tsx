import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CityMapSvg } from '@/components/city/CityMapSvg';
import { useGameStore } from '@/store/gameStore';
import type { City } from '@/types';
import { useUIStore } from '@/store/uiStore';

export function StrategyMap() {
  const navigate = useNavigate();
  const gameState = useGameStore((s) => s.gameState);
  const [hoveredCity, setHoveredCity] = useState<City | null>(null);
  const selectedCityId = useUIStore((s) => s.selectedCityId);
  const openInternalPanel = useUIStore((s) => s.openInternalPanel);

  const pendingCityIds = useMemo(() => {
    if (!gameState) return new Set<number>();
    return new Set(gameState.pendingActions.map((a) => a.cityId));
  }, [gameState?.pendingActions]);

  if (!gameState) return null;

  return (
    <div className="w-full h-full relative">
      <CityMapSvg
        hoveredCity={hoveredCity}
        selectedCityId={selectedCityId}
        pendingCityIds={pendingCityIds}
        onCityClick={(city) => {
          if (city.owner === gameState.playerFactionId) {
            openInternalPanel(city.id);
            navigate(`/game/city/${city.id}`);
          } else {
            // 敌方城市：可出征
            setHoveredCity(null);
            navigate('/game/military', { state: { targetCityId: city.id } });
          }
        }}
        onCityHover={setHoveredCity}
      />
      <div className="absolute bottom-4 left-4 sk-card p-2 text-xs">
        <div className="text-sk-muted">点击己方城市 → 内政</div>
        <div className="text-sk-muted">点击敌方城市 → 出征</div>
      </div>
    </div>
  );
}
