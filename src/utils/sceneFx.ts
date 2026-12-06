import { useSyncExternalStore } from 'react';
import { fxOn } from '../components/gfx/toggles.js';
import { getQuality } from './quality.js';

/**
 * The player's switches for the 3D scenes' lens and brush effects.
 *
 * - `dof`: depth of field. The duel and the war theater focus on the generals and soften the
 *   crowd; the campaign map and the city soften their near and far ground like a tilt-shift
 *   photograph of a model.
 * - `rays`: the painted sun's glow, spilling over riders and banners that stand against it.
 * - `ink`: brush outlines drawn where the depth of the picture breaks, which ties the figures
 *   to the painted art around them.
 *
 * All three default to on. They switch live in an open scene, with no rebuild. The Low quality
 * tier leaves out depth of field and the glow whatever the switches say (see `QualitySettings.lens`),
 * and `?fxOff=dof,rays,ink` turns them off for one visit, for captures.
 */
export interface SceneFx {
  dof: boolean;
  rays: boolean;
  ink: boolean;
}

const STORAGE_KEY = 'tk_scene_fx';
const DEFAULTS: SceneFx = { dof: true, rays: true, ink: true };
let current: SceneFx | null = null;
const listeners = new Set<() => void>();

function read(): SceneFx {
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<SceneFx> | null;
    if (saved && typeof saved === 'object') {
      return {
        dof: typeof saved.dof === 'boolean' ? saved.dof : DEFAULTS.dof,
        rays: typeof saved.rays === 'boolean' ? saved.rays : DEFAULTS.rays,
        ink: typeof saved.ink === 'boolean' ? saved.ink : DEFAULTS.ink,
      };
    }
  } catch {
    /* nothing saved, or storage unavailable: keep the defaults */
  }
  return DEFAULTS;
}

/** The player's switches as saved. */
export function getSceneFx(): SceneFx {
  if (current === null) current = read();
  return current;
}

export function setSceneFx(next: Partial<SceneFx>): void {
  current = { ...getSceneFx(), ...next };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable: the choice lasts for this visit */
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useSceneFx(): SceneFx {
  return useSyncExternalStore(subscribe, getSceneFx, getSceneFx);
}

/**
 * What a scene should draw this frame: the switches, less what the tier or the address rules out.
 * Scenes read the tier when they are built (they rebuild when it changes) and pass its `lens`.
 */
export function activeSceneFx(lens: boolean = getQuality().lens): SceneFx {
  const fx = getSceneFx();
  return {
    dof: fx.dof && lens && fxOn('dof'),
    rays: fx.rays && lens && fxOn('rays'),
    ink: fx.ink && fxOn('ink'),
  };
}
