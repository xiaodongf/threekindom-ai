import { VICTORY_CITY_TARGET } from '../data.js';
import type { ScenarioDefinition } from './types.js';

export const GRAND_214_SCENARIO: ScenarioDefinition = {
  id: 'grand_214',
  mode: 'grand_campaign',
  title: {
    en: 'Grand Campaign: Three Kingdoms (214 AD)',
    zh: '天下大势 · 建安十九年（214年）',
  },
  shortTitle: {
    en: 'Grand Campaign',
    zh: '天下大势',
  },
  subtitle: {
    en: 'Full 32-city China sandbox · Build your realm, research modern tech, and unify the land.',
    zh: '三十二城全图大战略 · 兴建州郡、研造格物奇技、招揽天下名将一统华夏。',
  },
  eraLabel: {
    en: '214 AD · Late Han Dynasty',
    zh: '建安十九年 · 公元 214 年',
  },
  briefing: {
    en: `Arrive from 2026 into the fracturing Late Han empire. Guide your chosen lord across all 11 provinces, recruit wandering legends, develop modern technology, and hold ${VICTORY_CITY_TARGET} commanderies to claim the Mandate of Heaven.`,
    zh: `自 2026 年穿越建安十九年乱世。辅佐明主经略十一州三十二城，广纳在野名将，兴办格物工坊，夺取 ${VICTORY_CITY_TARGET} 座城池一统天下。`,
  },
  historicalOutcome: {
    en: 'Historically, the tripartite stalemate endured for decades until Sima Yan unified China under the Jin dynasty in 280 AD.',
    zh: '史实中三国鼎立旷日持久，直至公元 280 年司马炎代魏灭吴，天下始归西晋。',
  },
  estimatedMinutes: [180, 360],
  recommendedPlayers: {
    en: '1 Player (Multi-Session)',
    zh: '单人长局（多回合史诗）',
  },
  startYear: 214,
  startSeason: 'spring',
  turnUnit: 'season',
  playableFactions: ['wei', 'shu', 'wu'],
  activeCityIds: null,
  heroPlacements: null,
  victory: {
    maxTurns: null,
    cityCountTarget: VICTORY_CITY_TARGET,
    objectiveCityIds: [],
    summary: {
      en: `Hold ${VICTORY_CITY_TARGET} of 32 cities or eliminate all rival kingdoms.`,
      zh: `据有 32 城中之 ${VICTORY_CITY_TARGET} 城，或覆灭其余两雄即可一统天下。`,
    },
  },
  features: {
    enableTechResearch: true,
    enableCitySpecialties: true,
    enableWanderingHeroes: true,
    enableGrandCoalition: true,
    startingLoadoutChoices: [],
    startingLoadoutPickCount: 0,
  },
  reinforcementWaves: [],
};
