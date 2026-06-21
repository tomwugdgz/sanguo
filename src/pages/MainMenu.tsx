import { useNavigate } from 'react-router-dom';
import { useSaveStore } from '@/store/saveStore';
import { useGameStore } from '@/store/gameStore';
import { useEffect } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useState } from 'react';

export function MainMenu() {
  const navigate = useNavigate();
  const loadFromStorage = useSaveStore((s) => s.loadFromStorage);
  const hasAnySave = useSaveStore((s) => s.hasAnySave);
  const saveSlots = useSaveStore((s) => s.saveSlots);
  const autoSaveSlot = useSaveStore((s) => s.autoSaveSlot);
  const loadAutoSave = useSaveStore((s) => s.loadAutoSave);
  const loadSave = useSaveStore((s) => s.load);
  const loadGame = useGameStore((s) => s.loadGame);
  const reset = useGameStore((s) => s.reset);
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const handleNewGame = () => {
    reset();
    navigate('/lord-select');
  };

  const handleContinue = (slot: number) => {
    const state = slot === -1 ? loadAutoSave() : loadSave(slot);
    if (state) {
      loadGame(state);
      navigate('/game/strategy');
    }
  };

  const handleExit = () => setConfirmExit(true);

  const confirmAndExit = () => {
    setConfirmExit(false);
    // Web 环境无真正退出
    window.close();
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden" style={{
      background: 'radial-gradient(ellipse at center, #2C2C36 0%, #1B1B1F 70%)',
    }}>
      {/* 装饰 */}
      <div className="absolute top-10 left-10 text-9xl text-sk-shu opacity-10 font-kai select-none">三</div>
      <div className="absolute bottom-10 right-10 text-9xl text-sk-wei opacity-10 font-kai select-none">国</div>

      <div className="text-center z-10">
        <h1 className="text-6xl font-kai text-sk-gold mb-2">三国志II</h1>
        <h2 className="text-2xl font-kai text-sk-text mb-12">霸王的大陆 · 网页复刻版</h2>

        <div className="flex flex-col gap-3 w-80">
          <button onClick={handleNewGame} className="sk-btn-primary text-xl py-3">
            ⚔ 新游戏
          </button>
          <button
            onClick={() => handleContinue(-1)}
            disabled={!autoSaveSlot}
            className={`sk-btn text-lg py-3 ${autoSaveSlot ? 'bg-sk-card hover:bg-sk-border' : 'bg-sk-card opacity-50'}`}
          >
            📜 继续游戏
            {!autoSaveSlot && saveSlots.every((s) => s.empty) && (
              <span className="text-xs ml-2">(无存档)</span>
            )}
          </button>
          {saveSlots.some((s) => !s.empty) && (
            <div className="flex flex-col gap-1 mt-2">
              <p className="text-xs text-sk-muted text-left">手动存档:</p>
              {saveSlots.map((slot) => (
                !slot.empty && (
                  <button
                    key={slot.slot}
                    onClick={() => handleContinue(slot.slot)}
                    className="text-xs text-left px-3 py-1 bg-sk-card rounded hover:bg-sk-border"
                  >
                    槽 {slot.slot + 1}: {slot.playerLordName} · {slot.year}年{slot.month}月 · 城{slot.citiesOwned}
                  </button>
                )
              ))}
            </div>
          )}
          <button onClick={handleExit} className="sk-btn-secondary text-lg py-3">
            退出
          </button>
        </div>

        <p className="text-xs text-sk-muted mt-12">v1.0 · web复刻版</p>
      </div>

      <ConfirmDialog
        open={confirmExit}
        title="退出游戏"
        message="在网页中无法真正退出，你可以关闭浏览器标签页。是否继续？"
        confirmText="关闭"
        onConfirm={confirmAndExit}
        onCancel={() => setConfirmExit(false)}
      />
    </div>
  );
}
