import { describe, it, expect } from 'vitest';
import { processTurn, monthlySettlement, advanceTurn, applyInternalActions } from '@/engine/turn';
import { buildInitialState } from '@/engine/__test_helpers';
import { STARTING_YEAR, STARTING_MONTH } from '@/constants/equipmentMeta';

describe('Turn engine', () => {
  it('advanceTurn increments month', () => {
    const state = buildInitialState(0);
    const next = advanceTurn(state);
    expect(next.month).toBe(STARTING_MONTH + 1);
    expect(next.year).toBe(STARTING_YEAR);
  });

  it('advanceTurn rolls over year', () => {
    const state = { ...buildInitialState(0), month: 12 };
    const next = advanceTurn(state);
    expect(next.month).toBe(1);
    expect(next.year).toBe(STARTING_YEAR + 1);
  });

  it('monthlySettlement April collects gold = commerce * 10', () => {
    const state = buildInitialState(0);
    const playerCity = state.allCities.find((c) => c.owner === 0)!;
    playerCity.commerce = 50;
    const beforeGold = playerCity.gold;
    const newState = { ...state, month: 4 };
    const { state: after, report } = monthlySettlement(newState);
    const updatedCity = after.allCities.find((c) => c.id === playerCity.id)!;
    expect(updatedCity.gold).toBeGreaterThanOrEqual(beforeGold + 50 * 10);
    expect(report.goldDelta).toBeGreaterThan(0);
  });

  it('monthlySettlement July collects rice = agriculture * 10', () => {
    const state = buildInitialState(0);
    const playerCity = state.allCities.find((c) => c.owner === 0)!;
    playerCity.agriculture = 30;
    const beforeRice = playerCity.rice;
    const newState = { ...state, month: 7 };
    const { state: after, report } = monthlySettlement(newState);
    const updatedCity = after.allCities.find((c) => c.id === playerCity.id)!;
    expect(updatedCity.rice).toBeGreaterThanOrEqual(beforeRice + 30 * 10);
    expect(report.riceDelta).toBeGreaterThan(0);
  });

  it('processTurn advances year and applies AI turns', () => {
    const state = buildInitialState(0);
    const { state: after } = processTurn(state);
    expect(after.turn).toBe(state.turn + 1);
    expect(after.pendingActions.length).toBe(0);
  });

  it('applyInternalActions rule action increases ruling', () => {
    const state = buildInitialState(0);
    const city = state.allCities.find((c) => c.owner === 0)!;
    const general = state.allGenerals.find((g) => g.cityId === city.id && g.status === 'serve')!;
    const beforeRuling = city.ruling;
    const { state: after } = applyInternalActions(state, [{
      id: 'a1', cityId: city.id, generalId: general.id, type: 'rule',
    }]);
    const updatedCity = after.allCities.find((c) => c.id === city.id)!;
    expect(updatedCity.ruling).toBeGreaterThan(beforeRuling);
  });
});
