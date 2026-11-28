import type { GameState } from '../../game/types.js';

export const SHORT_BATTLE_SECONDS = 5.4;
export const FIRST_FLEET_SECONDS = 11.5;

const seenThisVisit = new Set<string>();

/** Local presentation history belongs to one viewer, even when two people share a campaign. */
export function fleetEncounterKey(state: GameState, viewer?: string): string {
  return (
    'tk_fleet_intro:' +
    JSON.stringify([
      state.campaignId ??
        state.multiplayer?.roomCode ??
        state.chronicle[state.chronicle.length - 1]?.id ??
        'legacy',
      viewer ?? 'local',
      state.playerFaction,
    ])
  );
}

export function hasSeenFleetIntroduction(key: string): boolean {
  try {
    return seenThisVisit.has(key) || window.localStorage.getItem(key) === 'seen';
  } catch {
    return seenThisVisit.has(key);
  }
}

export function rememberFleetIntroduction(key: string): boolean {
  if (hasSeenFleetIntroduction(key)) return false;
  seenThisVisit.add(key);
  try {
    window.localStorage.setItem(key, 'seen');
  } catch {
    // In private or storage-limited sessions the in-memory flag still works.
  }
  return true;
}

export function fleetSaveContext(state: GameState, viewer: string): { fleetIntroViewer?: string } {
  if (state.multiplayer || !hasSeenFleetIntroduction(fleetEncounterKey(state, viewer))) return {};
  return { fleetIntroViewer: viewer };
}

export function restoreFleetSaveContext(state: GameState, viewer: string, seenBy?: string): void {
  if (!state.multiplayer && seenBy === viewer) rememberFleetIntroduction(fleetEncounterKey(state, viewer));
}
