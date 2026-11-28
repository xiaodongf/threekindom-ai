import { cityTier } from '../../game/cityAspects.js';
import type { City } from '../../game/types.js';

/**
 * How much ground a city miniature covers, shared by the model (which is scaled to it) and the
 * terrain (which levels a terrace under it). Model units; the map draws a model at about 0.94.
 */
const TIER_HALF = [1.0, 1.2, 1.45, 1.7, 2.0];

/** The scale the map draws a city at when the view is down among the cities. */
export const CITY_MODEL_SCALE_NEAR = 0.94;

/** From a city's centre to the outer face of its walls, in model units. */
export function cityModelHalf(city: Pick<City, 'farming' | 'trade' | 'isCapital'>): number {
  return TIER_HALF[cityTier(city) - 1] * (city.isCapital ? 1.08 : 1);
}

/**
 * Half the side of the level terrace a city stands on, in world units. It is cut for the next
 * tier up, so a city that grows still stands on flat ground.
 */
export function cityTerraceHalf(city: Pick<City, 'farming' | 'trade' | 'isCapital'>): number {
  const next = Math.min(TIER_HALF.length, cityTier(city) + 1);
  return TIER_HALF[next - 1] * (city.isCapital ? 1.08 : 1) * CITY_MODEL_SCALE_NEAR + 0.35;
}
