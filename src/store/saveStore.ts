/** 存档管理 (5 手动槽 + 1 自动槽) */
import { create } from 'zustand';
import type { GameState, SaveMeta, SaveData } from '@/types';
import { STORAGE_KEYS, SAVE_FORMAT_VERSION } from '@/constants';
import { logger } from '@/utils/logger';

const SLOT_COUNT = 5;
const AUTO_SLOT = -1;

export interface SaveStoreState {
  saveSlots: SaveMeta[];        // 0-4
  autoSaveSlot: SaveMeta | null;
  loadFromStorage: () => void;
  save: (slot: number, gameState: GameState) => boolean;
  load: (slot: number) => GameState | null;
  deleteSave: (slot: number) => void;
  autoSave: (gameState: GameState) => boolean;
  loadAutoSave: () => GameState | null;
  getAllSlots: () => SaveMeta[];
  hasAnySave: () => boolean;
}

function slotKey(slot: number) {
  return slot === AUTO_SLOT ? STORAGE_KEYS.AUTOSAVE : `${STORAGE_KEYS.SAVE_SLOT_PREFIX}${slot}`;
}

function getMetaFromState(gameState: GameState, slot: number): SaveMeta {
  const playerFaction = gameState.factions.find((f) => f.id === gameState.playerFactionId);
  const citiesOwned = gameState.allCities.filter((c) => c.owner === gameState.playerFactionId).length;
  const lord = gameState.allGenerals.find((g) => g.id === playerFaction?.lord);
  return {
    slot,
    timestamp: Date.now(),
    year: gameState.year,
    month: gameState.month,
    playerFactionId: gameState.playerFactionId,
    playerLordName: lord?.name ?? '未知',
    citiesOwned,
    turnsPlayed: gameState.turn,
    version: SAVE_FORMAT_VERSION,
  };
}

export const useSaveStore = create<SaveStoreState>((set, get) => ({
  saveSlots: Array(SLOT_COUNT).fill(null).map((_, i) => ({ slot: i, timestamp: 0, year: 0, month: 0, playerFactionId: 0, playerLordName: '', citiesOwned: 0, turnsPlayed: 0, version: 0, empty: true })),
  autoSaveSlot: null,

  loadFromStorage: () => set(() => {
    const slots: SaveMeta[] = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      const raw = localStorage.getItem(slotKey(i));
      if (raw) {
        try {
          const data: SaveData = JSON.parse(raw);
          slots.push(data.meta);
        } catch (e) {
          logger.error(`Save slot ${i} corrupted`, e);
          slots.push({ slot: i, timestamp: 0, year: 0, month: 0, playerFactionId: 0, playerLordName: '存档损坏', citiesOwned: 0, turnsPlayed: 0, version: 0, corrupted: true, empty: false });
        }
      } else {
        slots.push({ slot: i, timestamp: 0, year: 0, month: 0, playerFactionId: 0, playerLordName: '', citiesOwned: 0, turnsPlayed: 0, version: 0, empty: true });
      }
    }
    let auto: SaveMeta | null = null;
    const autoRaw = localStorage.getItem(slotKey(AUTO_SLOT));
    if (autoRaw) {
      try {
        const data: SaveData = JSON.parse(autoRaw);
        auto = data.meta;
      } catch (e) {
        logger.error('Autosave corrupted', e);
        auto = { slot: AUTO_SLOT, timestamp: 0, year: 0, month: 0, playerFactionId: 0, playerLordName: '自动存档损坏', citiesOwned: 0, turnsPlayed: 0, version: 0, corrupted: true };
      }
    }
    return { saveSlots: slots, autoSaveSlot: auto };
  }),

  save: (slot, gameState) => {
    try {
      const meta = getMetaFromState(gameState, slot);
      const data: SaveData = { meta, state: gameState };
      localStorage.setItem(slotKey(slot), JSON.stringify(data));
      set((s) => {
        const slots = [...s.saveSlots];
        slots[slot] = meta;
        return { saveSlots: slots };
      });
      return true;
    } catch (e) {
      logger.error(`Save failed for slot ${slot}`, e);
      return false;
    }
  },

  load: (slot) => {
    try {
      const raw = localStorage.getItem(slotKey(slot));
      if (!raw) return null;
      const data: SaveData = JSON.parse(raw);
      // 迁移检查
      if (data.state.version !== SAVE_FORMAT_VERSION) {
        logger.warn(`Save version ${data.state.version} differs from current ${SAVE_FORMAT_VERSION}, attempting migration`);
        // migrate 占位
        data.state.version = SAVE_FORMAT_VERSION;
      }
      return data.state;
    } catch (e) {
      logger.error(`Load failed for slot ${slot}`, e);
      return null;
    }
  },

  deleteSave: (slot) => set((s) => {
    try {
      localStorage.removeItem(slotKey(slot));
    } catch (e) {
      logger.error(`Delete failed for slot ${slot}`, e);
    }
    const slots = [...s.saveSlots];
    slots[slot] = { slot, timestamp: 0, year: 0, month: 0, playerFactionId: 0, playerLordName: '', citiesOwned: 0, turnsPlayed: 0, version: 0, empty: true };
    return { saveSlots: slots };
  }),

  autoSave: (gameState) => {
    try {
      const meta = getMetaFromState(gameState, AUTO_SLOT);
      const data: SaveData = { meta, state: gameState };
      localStorage.setItem(slotKey(AUTO_SLOT), JSON.stringify(data));
      set({ autoSaveSlot: meta });
      return true;
    } catch (e) {
      logger.error('AutoSave failed', e);
      return false;
    }
  },

  loadAutoSave: () => {
    try {
      const raw = localStorage.getItem(slotKey(AUTO_SLOT));
      if (!raw) return null;
      const data: SaveData = JSON.parse(raw);
      return data.state;
    } catch (e) {
      logger.error('Load autosave failed', e);
      return null;
    }
  },

  getAllSlots: () => {
    const s = get();
    const all = [...s.saveSlots];
    if (s.autoSaveSlot) all.push(s.autoSaveSlot);
    return all;
  },

  hasAnySave: () => {
    const s = get();
    return s.saveSlots.some((slot) => !slot.empty && !slot.corrupted) || s.autoSaveSlot !== null;
  },
}));
