/** 历史事件触发 */
import type { GameState, HistoricalEvent, GameLogEntry } from '@/types';

/** 检查并返回本回合触发的事件 */
export function checkTriggers(state: GameState): HistoricalEvent[] {
  const triggered: HistoricalEvent[] = [];
  for (const evt of state.events) {
    if (evt.triggered) continue;
    const t = evt.trigger;
    if (t.year !== state.year) continue;
    if (t.month !== state.month) continue;
    if (t.factionId !== undefined && t.factionId !== state.playerFactionId) continue;
    if (t.cityId !== undefined) {
      const city = state.allCities.find((c) => c.id === t.cityId);
      if (!city) continue;
      if (city.owner !== state.playerFactionId) continue;
    }
    triggered.push(evt);
  }
  return triggered;
}

/** 应用事件效果 */
export function applyEventEffect(evt: HistoricalEvent, state: GameState): GameState {
  let newState = { ...state, events: state.events.map((e) => e.id === evt.id ? { ...e, triggered: true } : e) };
  const logs: GameLogEntry[] = [];

  if (evt.effect.addGenerals) {
    for (const { generalId, cityId } of evt.effect.addGenerals) {
      const g = newState.allGenerals.find((x) => x.id === generalId);
      const c = newState.allCities.find((x) => x.id === cityId);
      if (g && c) {
        g.status = 'serve';
        g.cityId = cityId;
        c.generals.push(generalId);
      }
    }
  }

  if (evt.effect.modifyGeneral) {
    for (const m of evt.effect.modifyGeneral) {
      const g = newState.allGenerals.find((x) => x.id === m.generalId);
      if (g) {
        (g as any)[m.field] = ((g as any)[m.field] ?? 0) + m.delta;
      }
    }
  }

  if (evt.effect.modifyCity) {
    for (const m of evt.effect.modifyCity) {
      const c = newState.allCities.find((x) => x.id === m.cityId);
      if (c) {
        (c as any)[m.field] = ((c as any)[m.field] ?? 0) + m.delta;
      }
    }
  }

  if (evt.effect.message) {
    logs.push({ year: state.year, month: state.month, type: 'info', message: `【${evt.name}】${evt.effect.message}` });
  }

  newState.log = [...newState.log, ...logs];
  return newState;
}
