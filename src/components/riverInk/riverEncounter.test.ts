import { afterEach, describe, expect, it, vi } from 'vitest';
import { createNewGame, createMultiplayerGame } from '../../game/engine.js';
import {
  validateAndHydrateGameState,
  buildSaveEnvelope,
  validateAndHydrateSave,
} from '../../game/saveSystem.js';
import {
  fleetEncounterKey,
  hasSeenFleetIntroduction,
  rememberFleetIntroduction,
  fleetSaveContext,
  restoreFleetSaveContext,
} from './riverEncounter.js';

afterEach(() => vi.unstubAllGlobals());

describe('first River & Ink fleet encounter', () => {
  it('remembers one viewer and campaign when a completed or skipped introduction is saved and reloaded', () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    });
    const campaign = createNewGame('shu');
    const key = fleetEncounterKey(campaign, 'alice');
    expect(hasSeenFleetIntroduction(key)).toBe(false);
    rememberFleetIntroduction(key);
    expect(storage.get(key)).toBe('seen');
    const resumed = validateAndHydrateGameState({ ...campaign, chronicle: [] });
    expect(hasSeenFleetIntroduction(fleetEncounterKey(resumed, 'alice'))).toBe(true);
    expect(hasSeenFleetIntroduction(fleetEncounterKey(resumed, 'bob'))).toBe(false);
    expect(hasSeenFleetIntroduction(fleetEncounterKey(createNewGame('shu'), 'alice'))).toBe(false);
  });

  it('restores portable solo history for the same viewer and accepts earlier saves', () => {
    const campaign = createNewGame('wu');
    const ui = { selectedCityId: 'jianye', activeTab: 'heroes' as const, sheetOpen: false };
    const legacy = buildSaveEnvelope('slot-1', campaign, ui);
    expect(validateAndHydrateSave(legacy).ui.fleetIntroViewer).toBeUndefined();
    expect(fleetSaveContext(campaign, 'alice')).toEqual({});
    // Simulate a save imported on a fresh device, where local playback history is empty.
    const fromOtherDevice = buildSaveEnvelope('slot-1', campaign, { ...ui, fleetIntroViewer: 'alice' });
    const restored = validateAndHydrateSave(JSON.parse(JSON.stringify(fromOtherDevice)));
    restoreFleetSaveContext(restored.state, 'bob', restored.ui.fleetIntroViewer);
    expect(fleetSaveContext(restored.state, 'bob')).toEqual({});
    restoreFleetSaveContext(restored.state, 'alice', restored.ui.fleetIntroViewer);
    expect(fleetSaveContext(restored.state, 'alice')).toEqual({ fleetIntroViewer: 'alice' });
  });

  it('keeps multiplayer viewing history local to the seat', () => {
    const state = createMultiplayerGame({
      roomCode: 'RIVER', roomName: 'Yangtze', humanFactions: ['wu', 'shu'], factionProfiles: {},
    });
    const key = fleetEncounterKey(state, 'alice');
    restoreFleetSaveContext(state, 'alice', 'alice');
    expect(hasSeenFleetIntroduction(key)).toBe(false);
    rememberFleetIntroduction(key);
    expect(fleetSaveContext(state, 'alice')).toEqual({});
    expect(hasSeenFleetIntroduction(fleetEncounterKey(state, 'bob'))).toBe(false);
  });

  it('keeps legacy save identity after its old chronicle entries roll over', () => {
    const legacy = createNewGame('wu');
    delete legacy.campaignId;
    const restored = validateAndHydrateGameState(legacy);
    expect(restored.campaignId).toBe(legacy.chronicle[0].id);
    const later = validateAndHydrateGameState({ ...restored, turn: 150, chronicle: [] });
    expect(fleetEncounterKey(later)).toBe(fleetEncounterKey(restored));
  });

  it('remembers the short cut for the rest of a visit when storage is unavailable', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('storage unavailable');
      },
    });
    const key = fleetEncounterKey(createNewGame('wei'));
    expect(hasSeenFleetIntroduction(key)).toBe(false);
    rememberFleetIntroduction(key);
    expect(hasSeenFleetIntroduction(key)).toBe(true);
  });
});
