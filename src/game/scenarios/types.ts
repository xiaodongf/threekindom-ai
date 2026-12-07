import type {
  City,
  DiplomacyRelation,
  FactionId,
  FactionState,
  GameModeId,
  GameState,
  HeroStatus,
  LocalizedText,
  PlayableFactionId,
  Season,
  StoryEvent,
  TechId,
  TurnUnit,
} from '../types.js';

export interface ScenarioMapFocus {
  /** Initial camera focus in map coordinates (0..MAP_WIDTH, 0..MAP_HEIGHT). */
  centerX: number;
  centerY: number;
  /** Default zoom multiplier (2D) / distance scaling (3D) so the active theater fills the screen. */
  defaultZoom: number;
  /** Soft theater bounds used to frame the map and dim off-theater provinces. */
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

export interface ScenarioHeroPlacement {
  faction: FactionId;
  cityId: string;
  status?: HeroStatus;
  level?: number;
  loyalty?: number;
}

export interface ScenarioReinforcementWave {
  id: string;
  triggerTurn: number;
  faction: PlayableFactionId;
  /** Primary spawn city; falls back to `fallbackCityIds` if captured by another faction. */
  cityId: string;
  fallbackCityIds?: string[];
  troops: number;
  goldBonus?: number;
  foodBonus?: number;
  /** Hero IDs arriving with this wave (created from catalog if not yet present, or moved to cityId). */
  heroIds?: string[];
  headline: LocalizedText;
  description: LocalizedText;
}

export interface ScenarioVpWeights {
  perCity: number;
  perObjectiveCity: number;
  perHeroCaptured: number;
  perBattleWon: number;
}

export interface ScenarioVictoryConfig {
  /** Hard turn cap (`null` = unlimited). */
  maxTurns: number | null;
  /** Immediate victory by holding this many cities (`null` if objective-only). */
  cityCountTarget: number | null;
  /** Key strongholds highlighted on the map and weighted heavily in VP. */
  objectiveCityIds: string[];
  /** Immediate victory when holding `requiredCount` objective cities for `consecutiveTurns` consecutive turns. */
  holdObjectivesToWin?: {
    requiredCount: number;
    consecutiveTurns: number;
  };
  /** Immediate victory when holding every single objective city at once. */
  sweepAllObjectivesToWin?: boolean;
  /** Victory point weights used for live scoreboard and turn-limit resolution. */
  vpWeights?: ScenarioVpWeights;
  /** Short human-readable summary of victory rules. */
  summary: LocalizedText;
}

export interface ScenarioFeatureFlags {
  enableTechResearch: boolean;
  enableCitySpecialties: boolean;
  enableWanderingHeroes: boolean;
  enableGrandCoalition: boolean;
  /** Pre-game Chrono-Gadget choices (players pick `startingLoadoutPickCount` before Turn 1). */
  startingLoadoutChoices: TechId[];
  startingLoadoutPickCount: number;
}

export interface ScenarioStoryResolution {
  state: GameState;
  logText: LocalizedText;
}

export interface ScenarioDefinition {
  id: string;
  mode: GameModeId;
  title: LocalizedText;
  shortTitle: LocalizedText;
  subtitle: LocalizedText;
  eraLabel: LocalizedText;
  briefing: LocalizedText;
  historicalOutcome: LocalizedText;
  estimatedMinutes: [number, number];
  recommendedPlayers: LocalizedText;
  startYear: number;
  /** 1..12 calendar month when `turnUnit === 'month'`. */
  startMonth?: number;
  startSeason: Season;
  turnUnit: TurnUnit;
  playableFactions: PlayableFactionId[];
  /** Active city IDs included in the scenario (`null` means all 32 cities from `createInitialCities`). */
  activeCityIds: string[] | null;
  cityOverrides?: Record<string, Partial<City>>;
  factionOverrides?: Partial<Record<PlayableFactionId, Partial<FactionState>>>;
  /** Curated hero roster (`null` means full hero catalog from `createInitialGenerals`). */
  heroPlacements: Record<string, ScenarioHeroPlacement> | null;
  /** Optional faction-specific ruler portrait ID override on the cover screen. */
  coverRulerIds?: Partial<Record<PlayableFactionId, string>>;
  diplomacyOverrides?: Record<string, Partial<DiplomacyRelation>>;
  /** Fixed AP per turn override (keeps short theater turns crisp). */
  fixedActionPoints?: number;
  /** Initial narrative flags set on `state.scenario.flags`. */
  initialFlags?: Record<string, boolean>;
  mapFocus?: ScenarioMapFocus;
  victory: ScenarioVictoryConfig;
  features: ScenarioFeatureFlags;
  reinforcementWaves: ScenarioReinforcementWave[];
  /** Optional faction-specific intro chronicle text. */
  introChronicle?: (faction: FactionState, chosenTechNames?: LocalizedText[]) => LocalizedText;
  /** Optional scenario-specific turning-point event picker. */
  pickStoryEvent?: (state: GameState) => StoryEvent | null;
  /** Optional scenario-specific turning-point event choice resolver. */
  resolveStoryEvent?: (state: GameState, choiceId: string) => ScenarioStoryResolution | null;
}

export interface ScenarioScoreEntry {
  faction: PlayableFactionId;
  vp: number;
  citiesOwned: number;
  objectivesHeld: number;
  holdStreak: number;
  battlesWon: number;
  prisonersHeld: number;
  totalTroops: number;
  isEliminated: boolean;
}

export interface ScenarioScoreboard {
  entries: ScenarioScoreEntry[];
  leader: PlayableFactionId;
  turnsRemaining: number | null;
  nextWave: ScenarioReinforcementWave | null;
}
