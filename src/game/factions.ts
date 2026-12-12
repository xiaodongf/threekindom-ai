import type {
  DiplomacyRelation,
  DiplomaticStatus,
  FactionId,
  FactionState,
  GameState,
  PlayableFactionId,
} from './types.js';

/** All playable warlord (zhuhou / 诸侯) IDs across every historical era. */
export const ALL_PLAYABLE_FACTIONS: readonly PlayableFactionId[] = [
  'wei',
  'shu',
  'wu',
  'yuan',
  'dong',
  'lubu',
  'liubiao',
  'yuanshu',
  'mateng',
  'liuzhang',
  'zhanglu',
  'taoqian',
  'kongrong',
] as const;

export const CLASSIC_THREE_FACTIONS: readonly PlayableFactionId[] = ['wei', 'shu', 'wu'] as const;

export function isPlayableFactionId(value: unknown): value is PlayableFactionId {
  return (
    typeof value === 'string' &&
    (ALL_PLAYABLE_FACTIONS as readonly string[]).includes(value)
  );
}

export interface FactionTraitModifiers {
  /** Multiplier on seasonal gold income (1.0 = normal). */
  goldIncomeMult: number;
  /** Multiplier on seasonal food income (1.0 = normal). */
  foodIncomeMult: number;
  /** Multiplier on gold cost of raising levies (0.85 = 15% cheaper). */
  recruitGoldMult: number;
  /** Multiplier on troops yielded by a levy order (1.15 = +15% recruits). */
  levySizeMult: number;
  /** Bonus attack multiplier when a named general leads an attack (e.g., 0.10 = +10% ATK). */
  heroLedAtkBonus: number;
  /** Bonus attack multiplier on Frontal Assault / cavalry strikes (e.g., 0.15 = +15% ATK). */
  cavalryAssaultBonus: number;
  /** Bonus defense multiplier when defending mountain terrain (e.g., 0.12 = +12% DEF). */
  mountainDefBonus: number;
  /** Bonus fire stratagem damage / mastery multiplier (e.g., 0.20 = +20%). */
  fireAttackBonus: number;
  /** Can launch Yangtze / Han River naval strikes without Steamships. */
  navalCapable: boolean;
  /** Multiplier on Night Raid plunder yield. */
  raidPlunderMult: number;
  /** Bonus damage multiplier in 1v1 hero duels (e.g., 0.15 = +15%). */
  duelDamageBonus: number;
  /** Offset to resting city support (e.g., -8 for Dong Zhuo's tyranny). */
  supportRestDelta: number;
  /** Multiplier on seasonal governor works progress (e.g., 1.15 = +15% faster). */
  governorSpeedMult: number;
  /** Bonus encounter score when persuading wandering heroes (e.g., +10 for Yuan Shao prestige). */
  heroRecruitBonus: number;
  /** Default diplomatic score offset in newly generated pairwise diplomacy. */
  initialDiploPenalty: number;
}

const DEFAULT_TRAITS: FactionTraitModifiers = {
  goldIncomeMult: 1.0,
  foodIncomeMult: 1.0,
  recruitGoldMult: 1.0,
  levySizeMult: 1.0,
  heroLedAtkBonus: 0,
  cavalryAssaultBonus: 0,
  mountainDefBonus: 0,
  fireAttackBonus: 0,
  navalCapable: false,
  raidPlunderMult: 1.0,
  duelDamageBonus: 0,
  supportRestDelta: 0,
  governorSpeedMult: 1.0,
  heroRecruitBonus: 0,
  initialDiploPenalty: 0,
};

export const FACTION_TRAIT_MODIFIERS: Record<PlayableFactionId, FactionTraitModifiers> = {
  wei: {
    ...DEFAULT_TRAITS,
    goldIncomeMult: 1.2,
    foodIncomeMult: 1.2,
    recruitGoldMult: 0.85,
  },
  shu: {
    ...DEFAULT_TRAITS,
    heroLedAtkBonus: 0.1,
    mountainDefBonus: 0.12,
  },
  wu: {
    ...DEFAULT_TRAITS,
    goldIncomeMult: 1.1,
    foodIncomeMult: 1.1,
    fireAttackBonus: 0.2,
    navalCapable: true,
  },
  yuan: {
    ...DEFAULT_TRAITS,
    goldIncomeMult: 1.15,
    foodIncomeMult: 1.15,
    levySizeMult: 1.15,
    heroRecruitBonus: 10,
  },
  dong: {
    ...DEFAULT_TRAITS,
    recruitGoldMult: 0.85,
    cavalryAssaultBonus: 0.15,
    supportRestDelta: -8,
    initialDiploPenalty: -15,
  },
  lubu: {
    ...DEFAULT_TRAITS,
    heroLedAtkBonus: 0.18,
    raidPlunderMult: 1.3,
    duelDamageBonus: 0.15,
    initialDiploPenalty: -10,
  },
  liubiao: {
    ...DEFAULT_TRAITS,
    goldIncomeMult: 1.15,
    governorSpeedMult: 1.15,
    navalCapable: true,
  },
  yuanshu: {
    ...DEFAULT_TRAITS,
    goldIncomeMult: 1.25,
    initialDiploPenalty: -5,
  },
  mateng: {
    ...DEFAULT_TRAITS,
    cavalryAssaultBonus: 0.18,
    mountainDefBonus: 0.1,
  },
  liuzhang: {
    ...DEFAULT_TRAITS,
    foodIncomeMult: 1.2,
    mountainDefBonus: 0.15,
  },
  zhanglu: {
    ...DEFAULT_TRAITS,
    foodIncomeMult: 1.18,
    mountainDefBonus: 0.14,
    supportRestDelta: 10,
  },
  taoqian: {
    ...DEFAULT_TRAITS,
    goldIncomeMult: 1.15,
    foodIncomeMult: 1.15,
    governorSpeedMult: 1.12,
    supportRestDelta: 8,
  },
  kongrong: {
    ...DEFAULT_TRAITS,
    goldIncomeMult: 1.15,
    governorSpeedMult: 1.15,
    heroRecruitBonus: 12,
  },
};

export function getFactionModifiers(faction: FactionId): FactionTraitModifiers {
  if (faction === 'neutral') return DEFAULT_TRAITS;
  return FACTION_TRAIT_MODIFIERS[faction] ?? DEFAULT_TRAITS;
}

/** Default ruler hero ID for each playable faction (scenarios can override via `coverRulerIds`). */
export const DEFAULT_RULER_HERO_ID: Record<PlayableFactionId, string> = {
  wei: 'caocao',
  shu: 'liubei',
  wu: 'sunquan',
  yuan: 'yuanshao',
  dong: 'dongzhuo',
  lubu: 'lubu',
  liubiao: 'liubiao',
  yuanshu: 'yuanshu',
  mateng: 'mateng',
  liuzhang: 'liuzhang',
  zhanglu: 'zhanglu',
  taoqian: 'taoqian',
  kongrong: 'kongrong',
};

/** Full catalog of all 10 playable warlord definitions (used for scenario assembly and cross-era lookups). */
export function createAllFactionsCatalog(): Record<PlayableFactionId, FactionState> {
  return {
    wei: {
      id: 'wei',
      name: { en: 'Kingdom of Wei', zh: '曹魏' },
      shortName: { en: 'Wei', zh: '魏' },
      rulerName: { en: 'Cao Cao', zh: '曹操' },
      rulerTitle: { en: 'Chancellor of the Han', zh: '汉丞相 · 魏王' },
      advisorName: { en: 'Sima Yi', zh: '司马懿' },
      advisorTitle: { en: 'Grand Strategist', zh: '大军师' },
      color: '#4c78a8',
      accent: '#b9d0e6',
      bannerChar: '魏',
      traitName: { en: 'Tuntian Agronomy', zh: '屯田强兵' },
      traitDesc: {
        en: '+20% Gold & Food tax income each season; 15% cheaper recruitment.',
        zh: '每季粮饷税收 +20%，募兵耗金减少 15%。',
      },
      difficulty: 'normal',
      gold: 1150,
      food: 1300,
      isEliminated: false,
    },
    shu: {
      id: 'shu',
      name: { en: 'Kingdom of Shu-Han', zh: '蜀汉' },
      shortName: { en: 'Shu', zh: '蜀' },
      rulerName: { en: 'Liu Bei', zh: '刘备' },
      rulerTitle: { en: 'Prince of Hanzhong', zh: '汉中王 · 昭烈帝' },
      advisorName: { en: 'Zhuge Liang', zh: '诸葛亮' },
      advisorTitle: { en: 'Sleeping Dragon', zh: '卧龙军师' },
      color: '#438554',
      accent: '#add4b6',
      bannerChar: '蜀',
      traitName: { en: 'Benevolent Valor', zh: '仁德精兵' },
      traitDesc: {
        en: '+10% combat power led by generals & +12% mountain defense.',
        zh: '名将统军战力 +10%，山地防守防御 +12%。',
      },
      difficulty: 'challenging',
      gold: 880,
      food: 1050,
      isEliminated: false,
    },
    wu: {
      id: 'wu',
      name: { en: 'Kingdom of Eastern Wu', zh: '东吴' },
      shortName: { en: 'Wu', zh: '吴' },
      rulerName: { en: 'Sun Quan', zh: '孙权' },
      rulerTitle: { en: 'Lord of Jiangdong', zh: '江东之主 · 吴王' },
      advisorName: { en: 'Lu Xun', zh: '陆逊' },
      advisorTitle: { en: 'Grand Commander', zh: '大都督' },
      color: '#c2432f',
      accent: '#edb3a5',
      bannerChar: '吴',
      traitName: { en: 'Yangtze Fleet', zh: '长江水师' },
      traitDesc: {
        en: '+20% Fire Attack & Yangtze River strike supremacy; +10% tax income.',
        zh: '火攻威力 +20% 且精通长江水师远袭，江南商农税收 +10%。',
      },
      difficulty: 'hard',
      gold: 980,
      food: 1020,
      isEliminated: false,
    },
    yuan: {
      id: 'yuan',
      name: { en: 'Yuan Shao of Hebei', zh: '河北袁绍' },
      shortName: { en: 'Yuan', zh: '袁' },
      rulerName: { en: 'Yuan Shao', zh: '袁绍' },
      rulerTitle: { en: 'Hegemon of Four Provinces', zh: '四世三公 · 河北盟主' },
      advisorName: { en: 'Tian Feng', zh: '田丰' },
      advisorTitle: { en: 'Chief Counselor', zh: '别驾谋主' },
      color: '#c89428',
      accent: '#f2d99b',
      bannerChar: '袁',
      traitName: { en: 'Four Generations of Prestige', zh: '四世三公' },
      traitDesc: {
        en: '+15% Gold & Food tax income, +15% levy troop yield, and easier wandering hero recruitment.',
        zh: '每季粮饷税收 +15%，征兵兵额 +15%，招揽在野名将更有声望加成。',
      },
      difficulty: 'normal',
      gold: 1200,
      food: 1350,
      isEliminated: false,
    },
    dong: {
      id: 'dong',
      name: { en: 'Dong Zhuo of Sili', zh: '西凉董卓' },
      shortName: { en: 'Dong', zh: '董' },
      rulerName: { en: 'Dong Zhuo', zh: '董卓' },
      rulerTitle: { en: 'Chancellor of State', zh: '太师相国 · 挟天子' },
      advisorName: { en: 'Li Ru', zh: '李儒' },
      advisorTitle: { en: 'Shadow Counselor', zh: '毒士谋主' },
      color: '#6c3f85',
      accent: '#d6b6e6',
      bannerChar: '董',
      traitName: { en: 'Iron Tyranny', zh: '西凉暴威' },
      traitDesc: {
        en: '+15% Frontal Assault power & 15% cheaper recruitment, but harsher public unrest (-8 resting support).',
        zh: '正面强攻战力 +15%、征兵耗金 -15%，然暴政致使治下民心基准降低。',
      },
      difficulty: 'challenging',
      gold: 1300,
      food: 1250,
      isEliminated: false,
    },
    lubu: {
      id: 'lubu',
      name: { en: 'Warlord Lü Bu', zh: '飞将吕布' },
      shortName: { en: 'Lü Bu', zh: '吕' },
      rulerName: { en: 'Lü Bu', zh: '吕布' },
      rulerTitle: { en: 'Flying General · Marquis of Wen', zh: '天下无双 · 温侯' },
      advisorName: { en: 'Chen Gong', zh: '陈宫' },
      advisorTitle: { en: 'Master Strategist', zh: '智囊军师' },
      color: '#a83268',
      accent: '#f0b3ce',
      bannerChar: '吕',
      traitName: { en: 'Unrivaled Martial Might', zh: '天下无双' },
      traitDesc: {
        en: '+18% hero-led combat power, +15% duel strike damage & +30% Night Raid plunder.',
        zh: '名将统军战力 +18%、单挑伤害 +15%、夜袭劫掠收益 +30%。',
      },
      difficulty: 'hard',
      gold: 840,
      food: 960,
      isEliminated: false,
    },
    liubiao: {
      id: 'liubiao',
      name: { en: 'Liu Biao of Jingzhou', zh: '荆州刘表' },
      shortName: { en: 'Liu Biao', zh: '表' },
      rulerName: { en: 'Liu Biao', zh: '刘表' },
      rulerTitle: { en: 'Governor of Jingzhou', zh: '镇南将军 · 荆州牧' },
      advisorName: { en: 'Kuai Liang', zh: '蒯良' },
      advisorTitle: { en: 'Chief Scholar-Advisor', zh: '荆襄首席谋士' },
      color: '#2d8a8a',
      accent: '#a3dfdf',
      bannerChar: '表',
      traitName: { en: 'Jingzhou Academy & Fleet', zh: '荆襄文治' },
      traitDesc: {
        en: '+15% Gold income, +15% faster governor works, and Yangtze/Han River strike capability.',
        zh: '商贸税收 +15%、太守施政效率 +15%，且兼备荆襄长江水师远袭之力。',
      },
      difficulty: 'normal',
      gold: 1080,
      food: 1180,
      isEliminated: false,
    },
    yuanshu: {
      id: 'yuanshu',
      name: { en: 'Yuan Shu of Huainan', zh: '淮南袁术' },
      shortName: { en: 'Yuan Shu', zh: '术' },
      rulerName: { en: 'Yuan Shu', zh: '袁术' },
      rulerTitle: { en: 'Lord of Nanyang & Huainan', zh: '后将军 · 公路' },
      advisorName: { en: 'Ji Ling', zh: '纪灵' },
      advisorTitle: { en: 'Grand Vanguard', zh: '淮南大将' },
      color: '#7d8f32',
      accent: '#d5e0a2',
      bannerChar: '术',
      traitName: { en: 'Aristocratic Coffers', zh: '淮南奢豪' },
      traitDesc: {
        en: '+25% Gold tax income & rich starting treasury to fund mercenaries, bribes, and modern labs.',
        zh: '金银税收 +25%、府库充盈，擅以重金招兵、贿赂外交与兴建工坊。',
      },
      difficulty: 'challenging',
      gold: 1320,
      food: 1120,
      isEliminated: false,
    },
    mateng: {
      id: 'mateng',
      name: { en: 'Ma Teng of Xiliang', zh: '西凉马腾' },
      shortName: { en: 'Ma Teng', zh: '马' },
      rulerName: { en: 'Ma Teng', zh: '马腾' },
      rulerTitle: { en: 'Protector of Liangzhou', zh: '征西将军 · 伏波之后' },
      advisorName: { en: 'Han Sui', zh: '韩遂' },
      advisorTitle: { en: 'Sworn Co-Commander', zh: '西凉盟帅' },
      color: '#c96c2b',
      accent: '#f2c19c',
      bannerChar: '马',
      traitName: { en: 'Xiliang Iron Riders', zh: '西凉羌骑' },
      traitDesc: {
        en: '+18% Frontal Assault shock power & +10% mountain defense along the Silk Road passes.',
        zh: '西凉铁骑强攻战力 +18%，陇右山地防守防御 +10%。',
      },
      difficulty: 'hard',
      gold: 860,
      food: 1020,
      isEliminated: false,
    },
    liuzhang: {
      id: 'liuzhang',
      name: { en: 'Liu Zhang of Yizhou', zh: '益州刘璋' },
      shortName: { en: 'Yizhou', zh: '璋' },
      rulerName: { en: 'Liu Zhang', zh: '刘璋' },
      rulerTitle: { en: 'Governor of Yizhou', zh: '益州牧 · 巴蜀之主' },
      advisorName: { en: 'Fa Zheng', zh: '法正' },
      advisorTitle: { en: 'Strategist of Shu', zh: '益州奇谋' },
      color: '#525c9e',
      accent: '#bcc3eb',
      bannerChar: '璋',
      traitName: { en: 'Land of Abundance', zh: '天府之国' },
      traitDesc: {
        en: '+20% Food harvest & +15% mountain defense across the impenetrable passes of Shu.',
        zh: '巴蜀天府粮产 +20%，剑阁群山防守防御 +15%。',
      },
      difficulty: 'normal',
      gold: 1020,
      food: 1320,
      isEliminated: false,
    },
    zhanglu: {
      id: 'zhanglu',
      name: { en: 'Zhang Lu of Hanzhong', zh: '汉中张鲁' },
      shortName: { en: 'Zhang Lu', zh: '鲁' },
      rulerName: { en: 'Zhang Lu', zh: '张鲁' },
      rulerTitle: { en: 'Celestial Master of Hanzhong', zh: '五斗米道天师 · 汉宁主' },
      advisorName: { en: 'Yan Pu', zh: '阎圃' },
      advisorTitle: { en: 'Counselor of Hanzhong', zh: '汉中谋主' },
      color: '#b89c3a',
      accent: '#f0e0a1',
      bannerChar: '鲁',
      traitName: { en: 'Five Pecks of Rice', zh: '五斗米道' },
      traitDesc: {
        en: '+18% Food harvest, +14% mountain defense, and charitable granaries (+10 resting city support).',
        zh: '义舍济民粮产 +18%、秦巴山地防守 +14%、治下民心基准 +10。',
      },
      difficulty: 'challenging',
      gold: 880,
      food: 1260,
      isEliminated: false,
    },
    taoqian: {
      id: 'taoqian',
      name: { en: 'Tao Qian of Xuzhou', zh: '徐州陶谦' },
      shortName: { en: 'Tao Qian', zh: '陶' },
      rulerName: { en: 'Tao Qian', zh: '陶谦' },
      rulerTitle: { en: 'Governor of Xuzhou', zh: '徐州牧 · 丹阳宿将' },
      advisorName: { en: 'Mi Zhu', zh: '糜竺' },
      advisorTitle: { en: 'Grand Steward of Xuzhou', zh: '徐州别驾 · 富商名士' },
      color: '#a35b43',
      accent: '#ebbaa9',
      bannerChar: '陶',
      traitName: { en: 'Granaries of Xuzhou', zh: '徐州富庶' },
      traitDesc: {
        en: '+15% Gold & Food tax income, +12% faster governor works, and high civic support (+8 resting support).',
        zh: '徐州沃野粮饷 +15%、太守施政效率 +12%、治下民心基准 +8。',
      },
      difficulty: 'challenging',
      gold: 1080,
      food: 1200,
      isEliminated: false,
    },
    kongrong: {
      id: 'kongrong',
      name: { en: 'Kong Rong of Beihai', zh: '北海孔融' },
      shortName: { en: 'Kong Rong', zh: '孔' },
      rulerName: { en: 'Kong Rong', zh: '孔融' },
      rulerTitle: { en: 'Chancellor of Beihai', zh: '北海相 · 建安七子之首' },
      advisorName: { en: 'Taishi Ci', zh: '太史慈' },
      advisorTitle: { en: 'Defender of Beihai', zh: '义烈勇将' },
      color: '#36829c',
      accent: '#a9dce8',
      bannerChar: '孔',
      traitName: { en: 'Sage of Beihai', zh: '孔门遗风' },
      traitDesc: {
        en: '+15% Trade gold, +15% governor work speed, and renowned scholarship (+12 wandering hero recruitment).',
        zh: '商贸税收 +15%、太守治政效率 +15%，海内文名招揽在野名将大增。',
      },
      difficulty: 'hard',
      gold: 940,
      food: 960,
      isEliminated: false,
    },
  };
}

/** Static catalog snapshot for cross-scenario UI lookups (e.g., saved games from another era). */
export const FACTION_CATALOG: Record<PlayableFactionId, FactionState> = createAllFactionsCatalog();

export function getFactionCatalogEntry(fid: PlayableFactionId): FactionState {
  return FACTION_CATALOG[fid] ?? FACTION_CATALOG.wei;
}

/** Returns the active playable factions in a live GameState (in scenario order). */
export function getActiveFactionIds(state: Pick<GameState, 'factions'>): PlayableFactionId[] {
  const keys = Object.keys(state.factions) as PlayableFactionId[];
  return keys.filter((k) => Boolean(state.factions[k]));
}

/** Returns all active rival faction IDs in a live GameState (excluding `self`). */
export function getRivalFactionIds(
  state: Pick<GameState, 'factions' | 'playerFaction'>,
  self: PlayableFactionId = state.playerFaction
): PlayableFactionId[] {
  return getActiveFactionIds(state).filter((fid) => fid !== self);
}

/** Safe lookup for a faction's display state, falling back to the global catalog if cross-scenario. */
export function getFactionOrCatalog(
  factions: Partial<Record<PlayableFactionId, FactionState>> | undefined,
  fid: PlayableFactionId
): FactionState {
  return factions?.[fid] ?? FACTION_CATALOG[fid] ?? FACTION_CATALOG.wei;
}

export function makeDiplomacyKey(a: PlayableFactionId, b: PlayableFactionId): string {
  return [a, b].sort().join('-');
}

function defaultStatusForScore(score: number, truceTurnsLeft: number): DiplomaticStatus {
  if (truceTurnsLeft > 0) return score >= 50 ? 'allied' : 'truce';
  if (score <= -45) return 'war';
  if (score <= -15) return 'hostile';
  if (score >= 50) return 'allied';
  return 'neutral';
}

/**
 * Generates pairwise diplomatic relations for every pair in `playableFactions`, applying any
 * explicit scenario overrides on top of sensible defaults.
 */
export function createDiplomacyForFactions(
  playableFactions: readonly PlayableFactionId[],
  overrides?: Record<string, Partial<DiplomacyRelation>>
): Record<string, DiplomacyRelation> {
  const diplomacy: Record<string, DiplomacyRelation> = {};
  for (let i = 0; i < playableFactions.length; i++) {
    for (let j = i + 1; j < playableFactions.length; j++) {
      const pair = [playableFactions[i], playableFactions[j]].sort() as [
        PlayableFactionId,
        PlayableFactionId,
      ];
      const key = `${pair[0]}-${pair[1]}`;
      const basePenalty =
        getFactionModifiers(pair[0]).initialDiploPenalty +
        getFactionModifiers(pair[1]).initialDiploPenalty;
      const defaultScore = Math.max(-60, Math.min(20, -10 + basePenalty));
      const ov = overrides?.[key];
      const score = ov?.score ?? defaultScore;
      const truceTurnsLeft = ov?.truceTurnsLeft ?? 0;
      diplomacy[key] = {
        pair: key,
        factions: pair,
        score,
        truceTurnsLeft,
        status: ov?.status ?? defaultStatusForScore(score, truceTurnsLeft),
      };
    }
  }
  return diplomacy;
}
