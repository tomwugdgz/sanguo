import { useNavigate } from 'react-router-dom';
import { useGameStore } from '@/store/gameStore';
import { useSaveStore } from '@/store/saveStore';
import { useUIStore } from '@/store/uiStore';
import { FACTIONS_DATA } from '@/data/factions';
import { FACTION_COLORS } from '@/constants';
import { useState } from 'react';

export function LordSelect() {
  const navigate = useNavigate();
  const initGame = useGameStore((s) => s.initGame);
  const autoSave = useSaveStore((s) => s.autoSave);
  const showToast = useUIStore((s) => s.showToast);
  const [selectedFaction, setSelectedFaction] = useState<number | null>(null);

  const handleConfirm = () => {
    if (selectedFaction === null) {
      showToast('请先选择一位君主', 'warning');
      return;
    }
    initGame(selectedFaction);
    const state = useGameStore.getState().gameState;
    if (state) {
      autoSave(state);
    }
    showToast('新游戏开始！', 'success');
    navigate('/game/strategy');
  };

  return (
    <div className="w-full h-full overflow-auto p-8">
      <h1 className="text-4xl font-kai text-sk-gold text-center mb-2">选择你的君主</h1>
      <p className="text-center text-sk-muted mb-8">公元 189 年 · 董卓之乱</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-w-7xl mx-auto">
        {FACTIONS_DATA.map((faction) => {
          const colors = FACTION_COLORS[faction.id];
          const capital = faction.capital;
          const isSelected = selectedFaction === faction.id;
          return (
            <button
              key={faction.id}
              onClick={() => setSelectedFaction(faction.id)}
              className={`sk-card text-left p-4 transition-all ${isSelected ? 'ring-2 ring-sk-gold scale-105' : 'hover:scale-102'}`}
              style={{ borderTop: `4px solid ${colors.main}` }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-kai text-xl font-bold"
                  style={{ background: colors.main, color: '#fff' }}
                >
                  {faction.name === '蜀' ? '蜀' : faction.name === '魏' ? '魏' : faction.name === '吴' ? '吴' : faction.name.substring(faction.name.length - 1)}
                </div>
                <div>
                  <div className="font-kai text-lg text-sk-gold">{faction.name}</div>
                  <div className="text-xs text-sk-muted">ID #{faction.id}</div>
                </div>
              </div>
              <p className="text-sm text-sk-muted mt-2">都城：城#{capital}</p>
              <p className="text-xs text-sk-muted mt-1">点击选择</p>
            </button>
          );
        })}
      </div>

      <div className="text-center mt-8">
        <button
          onClick={handleConfirm}
          disabled={selectedFaction === null}
          className="sk-btn-primary text-lg px-8 py-3"
        >
          {selectedFaction !== null ? '开始游戏' : '请先选择'}
        </button>
        <button
          onClick={() => navigate('/')}
          className="sk-btn-secondary ml-4"
        >
          返回
        </button>
      </div>
    </div>
  );
}
