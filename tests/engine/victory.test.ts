import { describe, it, expect } from 'vitest';
import { checkVictory, checkGameOver } from '@/engine/victory';
import { buildInitialState } from '@/engine/__test_helpers';
import { MAX_CITIES } from '@/constants/equipmentMeta';

describe('Victory engine', () => {
  it('checkVictory returns null when no one unified', () => {
    const state = buildInitialState(0);
    expect(checkVictory(state)).toBeNull();
  });

  it('checkVictory returns player faction when all 30 cities owned', () => {
    const state = buildInitialState(0);
    const newCities = state.allCities.map((c) => ({ ...c, owner: 0 }));
    const next = { ...state, allCities: newCities };
    expect(checkVictory(next)).toBe(0);
  });

  it('checkGameOver triggers timeout at year >= 250', () => {
    const state = { ...buildInitialState(0), year: 250, month: 1 };
    const result = checkGameOver(state);
    expect(result.over).toBe(true);
    expect(result.reason).toBe('timeout');
  });

  it('checkGameOver triggers unified', () => {
    const state = buildInitialState(0);
    const newCities = state.allCities.map((c) => ({ ...c, owner: 0 }));
    const next = { ...state, allCities: newCities };
    const result = checkGameOver(next);
    expect(result.over).toBe(true);
    expect(result.reason).toBe('unified');
  });

  it('checkGameOver triggers no-city when player has 0 cities', () => {
    const state = buildInitialState(0);
    const newCities = state.allCities.map((c) => (c.owner === 0 ? { ...c, owner: 3 } : c));
    const next = { ...state, allCities: newCities };
    const result = checkGameOver(next);
    expect(result.over).toBe(true);
    expect(result.reason).toBe('no-city');
  });

  it('checkGameOver returns over=false in normal game', () => {
    const state = buildInitialState(0);
    const result = checkGameOver(state);
    expect(result.over).toBe(false);
  });

  it('MAX_CITIES is 30', () => {
    expect(MAX_CITIES).toBe(30);
  });
});
