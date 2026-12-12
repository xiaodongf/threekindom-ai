import type {
  DiplomacyProposalType,
  GameState,
  HeroEncounterRequest,
  Language,
  PlayableFactionId,
} from '../../src/game/types.js';
import { VICTORY_CITY_TARGET } from '../../src/game/data.js';
import { getActiveFactionIds } from '../../src/game/factions.js';
import {
  computeScenarioScoreboard,
  formatScenarioDateLabel,
  getScenarioDefinition,
} from '../../src/game/scenarios/registry.js';

const RULER_PERSONAS: Record<PlayableFactionId, { en: string; zh: string }> = {
  wei: {
    en: 'Cao Cao (曹操): Ambitious, pragmatic, poetic, razor-sharp Realpolitik strategist. Intrigued yet wary of strange modern inventions and uncanny prophecies.',
    zh: '曹操：雄才大略、务实权谋的乱世枭雄。对穿越者的奇器与先知既感惊异又暗存戒心。',
  },
  shu: {
    en: 'Liu Bei (刘备): Benevolent, charismatic, devoted to restoring the Han dynasty and protecting his sworn brothers. Respects righteous foresight.',
    zh: '刘备：仁德宽厚、志在兴复汉室。对能救苍生、护结义兄弟的奇谋深怀敬意。',
  },
  wu: {
    en: 'House of Sun (孙氏江东): Proud, fierce guardians of Jiangdong and the Yangtze riverfront — bold in battle and protective of southern autonomy.',
    zh: '江东孙氏（孙坚/孙策/孙权）：豪迈果决、坐断东南的江东霸主，最重长江水师与江东尊严。',
  },
  yuan: {
    en: 'Yuan Shao (袁绍): Aristocratic Hegemon of Hebei ("Four Generations of Three Excellencies"). Proud of noble lineage, commands vast northern armies, values dignity and grand prestige.',
    zh: '袁绍：四世三公、名满海内的河北盟主。自矜出身尊贵与兵甲天下第一，重名望与大局威仪。',
  },
  dong: {
    en: 'Dong Zhuo (董卓): Ruthless, domineering Xiliang warlord who seized the imperial capital. Respects raw power, harsh realism, and iron control above Confucian moralizing.',
    zh: '董卓：残暴霸道的西凉太师。唯崇铁腕武力与权势实利，轻视儒生空谈，对阴谋刺杀高度警觉。',
  },
  lubu: {
    en: 'Lü Bu (吕布): The peerless Flying General of the age. Boastful, fearless, hungry for martial glory and gold, quick to anger and scornful of weak schemers.',
    zh: '吕布：天下无双的飞将温侯。桀骜狂傲、唯重盖世武勇与眼前厚利，最鄙懦弱鼠辈。',
  },
  liubiao: {
    en: 'Liu Biao (刘表): Cultured Han-clan Governor of Jingzhou. Scholarly, cautious, protective of Jingzhou’s peace and river arteries, preferring measured statecraft over reckless gambles.',
    zh: '刘表：儒雅持重的荆州牧与汉室宗亲。重视荆襄文教与江汉稳固，言谈温文而暗守疆土。',
  },
  yuanshu: {
    en: 'Yuan Shu (袁术): Lavish, haughty aristocratic warlord of Nanyang and Huainan. Proud of his wealth and imperial ambitions, contemptuous of rivals he views as beneath his birth.',
    zh: '袁术：骄奢自负的淮南名门诸侯。仗府库丰盈与玉玺天命自居，言辞倨傲、志在称尊。',
  },
  mateng: {
    en: 'Ma Teng (马腾): Rugged Xiliang cavalry patriarch descended from General Ma Yuan. Blunt, honorable, fiercely loyal to the Han throne and proud of his western iron riders.',
    zh: '马腾：伏波将军之后的西凉铁骑统帅。豪爽刚毅、心怀汉室大义，以关西精骑之勇自豪。',
  },
  liuzhang: {
    en: 'Liu Yan / Liu Zhang (刘焉/刘璋): Protective Han-clan rulers of mountainous Yizhou. Guarded, defensive, deeply attached to Shu’s prosperity and wary of ambitious outsiders.',
    zh: '益州刘氏（刘焉/刘璋）：据守天府之国的巴蜀牧守。性格谨慎守成、重安民固关，对外来强敌深怀戒意。',
  },
  zhanglu: {
    en: 'Zhang Lu (张鲁): Celestial Master of the Five Pecks of Rice Daoist state in Hanzhong. Mystical, benevolent toward commoners through Charity Houses, fiercely protective of Hanzhong’s mountain passes and hostile to Yizhou rivals.',
    zh: '张鲁：据守汉中的五斗米道师君。崇尚政教合一、广设义舍济民，言谈玄远温厚却严防巴蜀与关中强敌觊觎汉中。',
  },
  taoqian: {
    en: 'Tao Qian (陶谦): Venerable elder Governor of wealthy Xuzhou. Gracious, humane, devoted to sheltering refugees and preserving Xuzhou’s peace, eager to befriend honorable allies against aggressive northern warlords.',
    zh: '陶谦：宽厚爱民的徐州老刺史。慈祥仁善、广纳中原流民，最重保全徐州百姓安宁，期盼结交仁义盟友共御强暴。',
  },
  kongrong: {
    en: 'Kong Rong (孔融): Distinguished 20th-generation descendant of Confucius and Chancellor of Beihai. Eloquent, witty, upright, champions Han righteousness and classical scholarship while scorning ruthless tyrants.',
    zh: '孔融：孔子二十世孙、名满海内的北海太守。辞锋犀利、重礼义风骨，常引经据典评点天下，鄙夷奸雄暴虐而倾慕贤才。',
  },
};

export function summarizeGameStateForAI(state: GameState, lang: Language): string {
  const factionLines = getActiveFactionIds(state).map((fid) => {
    const f = state.factions[fid];
    const owned = Object.values(state.cities).filter((c) => c.owner === fid);
    const totalTroops = owned.reduce((s, c) => s + c.troops, 0);
    const cityList = owned
      .map(
        (c) =>
          `${lang === 'zh' ? c.name.zh : c.name.en}(id:${c.id}, province:${c.province}, troops:${c.troops}, def:${c.defense}, farming:${c.farming}, trade:${c.trade}, drill:${c.drill}, support:${c.support}, spec:${c.specialty || 'none'}, terrain:${c.terrain}, neighbors:[${c.neighbors.join(',')}])`
      )
      .join('; ');
    const rivalTechs =
      fid === state.playerFaction
        ? state.chrono.unlockedTechs
        : state.chrono.rivalTechs[fid] || [];
    return `- ${fid.toUpperCase()} (${lang === 'zh' ? f.rulerName.zh : f.rulerName.en}): gold=${f.gold}, food=${f.food}, totalTroops=${totalTroops}, tech=[${rivalTechs.join(',')}], cities(${owned.length}): ${cityList || 'NONE'}`;
  });

  const neutralCities = Object.values(state.cities)
    .filter((c) => c.owner === 'neutral')
    .map(
      (c) =>
        `${lang === 'zh' ? c.name.zh : c.name.en}(id:${c.id}, province:${c.province}, troops:${c.troops}, def:${c.defense}, neighbors:[${c.neighbors.join(',')}])`
    )
    .join('; ');

  const wandering = Object.values(state.generals)
    .filter((g) => g.status === 'wandering')
    .map((g) => `${lang === 'zh' ? g.name.zh : g.name.en}@${g.cityId}`)
    .join(', ');

  const diploLines = Object.values(state.diplomacy)
    .map(
      (d) =>
        `${d.factions[0]}-${d.factions[1]}: status=${d.status}, score=${d.score}, truceTurns=${d.truceTurnsLeft}`
    )
    .join(' | ');

  const recentEvents = state.chronicle
    .slice(0, 5)
    .map((e) => (lang === 'zh' ? e.text.zh : e.text.en))
    .join('\n');

  const scenarioDef = getScenarioDefinition(state.scenario?.scenarioId);
  const isTheater = scenarioDef.mode === 'theater_campaign';
  const dateText = formatScenarioDateLabel(state, lang);
  const scenarioLines: string[] = [];
  if (isTheater) {
    const board = computeScenarioScoreboard(state);
    const objStatus = scenarioDef.victory.objectiveCityIds
      .map((cid) => {
        const c = state.cities[cid];
        return c ? `${lang === 'zh' ? c.name.zh : c.name.en}(id:${cid}, owner:${c.owner}, troops:${c.troops})` : cid;
      })
      .join(', ');
    const vpSummary = board.entries
      .map((e) => `${e.faction.toUpperCase()}=${e.vp}VP(obj:${e.objectivesHeld},streak:${e.holdStreak})`)
      .join(' | ');
    scenarioLines.push(
      `Turning Point Scenario: ${lang === 'zh' ? scenarioDef.title.zh : scenarioDef.title.en} (${board.turnsRemaining ?? 0} turns remaining out of ${scenarioDef.victory.maxTurns}).`,
      `Victory Rule: ${lang === 'zh' ? scenarioDef.victory.summary.zh : scenarioDef.victory.summary.en}`,
      `Key Objective Strongholds: ${objStatus}`,
      `Scoreboard: ${vpSummary}`
    );
    if (board.nextWave) {
      scenarioLines.push(
        `Next Scheduled Reinforcements: Turn ${board.nextWave.triggerTurn} — ${board.nextWave.faction.toUpperCase()} at ${board.nextWave.cityId} (+${board.nextWave.troops} troops).`
      );
    }
  } else {
    scenarioLines.push(
      `Map: ${Object.keys(state.cities).length} cities in 11 Han provinces; a realm that holds ${VICTORY_CITY_TARGET} unifies the land. Armies move only between neighbouring cities.`
    );
  }

  return [
    `Date: ${dateText}. Player is a Time-Traveler ("Chrono-Strategist") advising ${state.playerFaction.toUpperCase()}.`,
    ...scenarioLines,
    `Chrono Status: LordTrust=${state.chrono.trust}/100, CourtSuspicion=${state.chrono.suspicion}/100, TimelineDivergence=${state.chrono.divergence}%, CoalitionActive=${state.chrono.coalitionActive}, PlayerModernTech=[${state.chrono.unlockedTechs.join(',') || 'none'}].`,
    ...(scenarioDef.features.enableWanderingHeroes ? [`Wandering Heroes: ${wandering || 'none'}.`] : []),
    `Factions:`,
    ...factionLines,
    `Neutral cities: ${neutralCities || 'None'}`,
    `Diplomacy: ${diploLines}`,
    `Recent Chronicle:\n${recentEvents}`,
  ].join('\n');
}

export function buildAdvisorPrompt(
  state: GameState,
  question: string,
  lang: Language
): { systemInstruction: string; prompt: string } {
  const faction = state.factions[state.playerFaction];
  const advisorName = lang === 'zh' ? faction.advisorName.zh : faction.advisorName.en;
  const rulerName = lang === 'zh' ? faction.rulerName.zh : faction.rulerName.en;

  const systemInstruction =
    lang === 'zh'
      ? `你是三国顶级军师「${advisorName}」，与来自异世的神秘奇士（玩家，拥有超前格物奇技与先知洞察）共同辅佐${faction.name.zh}主公${rulerName}。请严格根据当前战局、名将动向、朝堂猜忌与历史偏移度，给出简明、具体、富有古风谋略感的建议（3-5句话）。切勿编造不存在的城池。`
      : `You are ${advisorName}, Chief Strategist of ${faction.name.en} serving ${rulerName} alongside the mysterious "Chrono-Strategist" (the player, whose uncanny foresight and bizarre modern inventions awe and unsettle the court). Give concise, actionable strategic counsel (3-5 sentences) referencing exact cities, heroes, wandering legends, Court Suspicion, or Butterfly Effect risks.`;

  const prompt = `${summarizeGameStateForAI(state, lang)}\n\nChrono-Strategist's Question: ${question}`;
  return { systemInstruction, prompt };
}

export const DIPLOMACY_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'In-character diplomatic response from the rival warlord (2-4 sentences).',
    },
    decision: {
      type: 'string',
      enum: ['accept', 'reject', 'acknowledge'],
    },
    relationDelta: {
      type: 'integer',
      description: 'Relationship score change between -30 and +30.',
    },
    truceTurns: {
      type: 'integer',
      description: 'Number of truce turns granted (0 if rejected/war, 3 if alliance accepted).',
    },
  },
  required: ['reply', 'decision', 'relationDelta', 'truceTurns'],
};

export function buildDiplomacyPrompt(
  state: GameState,
  targetFaction: PlayableFactionId,
  proposalType: DiplomacyProposalType,
  message: string,
  giftGold: number | undefined,
  lang: Language
): { systemInstruction: string; prompt: string } {
  const persona = RULER_PERSONAS[targetFaction][lang];
  const playerName =
    lang === 'zh'
      ? state.factions[state.playerFaction].rulerName.zh
      : state.factions[state.playerFaction].rulerName.en;

  const systemInstruction =
    lang === 'zh'
      ? `你正在扮演三国君主：${persona}。${playerName}麾下有一位号称能预知未来、造出奇器的神秘谋士（玩家）。若对方已解锁黑火药、热气球或蒸汽战船，或天下合纵已开启，你的措辞应对此流露警觉或忌惮。根据实力与外交关系返回严格 JSON（reply, decision, relationDelta, truceTurns）。reply 使用中文。`
      : `You are roleplaying a Three Kingdoms warlord: ${persona}. ${playerName} is advised by a mysterious Chrono-Strategist rumored to possess uncanny foresight and unnatural weapons. If they unlocked gunpowder/balloons/steamships or if the Grand Coalition is active, react with alarm or defiance! Return strictly valid JSON (reply, decision, relationDelta, truceTurns) in English.`;

  const prompt = [
    summarizeGameStateForAI(state, lang),
    `\nIncoming Envoy from: ${state.playerFaction.toUpperCase()}`,
    `Proposal Type: ${proposalType}${giftGold ? ` (Gift: ${giftGold} gold)` : ''}`,
    `Envoy Message: "${message || '(Formal diplomatic dispatch)'}"`,
  ].join('\n');

  return { systemInstruction, prompt };
}

export const HERO_ENCOUNTER_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'In-character response from the Three Kingdoms hero (2-4 vivid sentences).',
    },
    outcome: {
      type: 'string',
      enum: ['join', 'impressed', 'refuse', 'bonded'],
      description:
        'For recruit/persuade: "join" if convinced to swear allegiance, "impressed" if moved but hesitant, "refuse" if rejecting. For private chat: always "bonded".',
    },
    loyaltyDelta: {
      type: 'integer',
      description: 'Loyalty shift (-5 to +10).',
    },
    trustDelta: {
      type: 'integer',
      description: 'Lord trust shift (-3 to +6).',
    },
    divergenceDelta: {
      type: 'integer',
      description: 'Timeline divergence increase (0 to 8; higher if player revealed shocking future history).',
    },
  },
  required: ['reply', 'outcome', 'loyaltyDelta', 'trustDelta', 'divergenceDelta'],
};

export function buildHeroEncounterPrompt(
  req: HeroEncounterRequest
): { systemInstruction: string; prompt: string } {
  const { gameState, heroId, envoyHeroId, mode, approach, message, giftGold, language: lang } = req;
  const hero = gameState.generals[heroId];
  const envoy = envoyHeroId ? gameState.generals[envoyHeroId] : undefined;
  const playerFaction = gameState.factions[gameState.playerFaction];
  const hasVendetta = hero.vendettaAgainst.includes(gameState.playerFaction);
  const hasPrinting = gameState.chrono.unlockedTechs.includes('printing');

  const systemInstruction =
    lang === 'zh'
      ? `你正在扮演三国名将「${hero.name.zh}（${hero.title.zh}）」。
人物长处：${hero.dossier.historicalStrength.zh}
人物软肋：${hero.dossier.fatalFlaw.zh}
历史命数：${hero.dossier.fatedDestiny.zh}
当前身份：${hero.status}，忠诚：${hero.loyalty}，对玩家势力是否有血海深仇：${hasVendetta ? '是（誓死不降！）' : '否'}。
对话对象是辅佐${playerFaction.name.zh}${playerFaction.rulerName.zh}的神秘「天命奇士」（来自未来的穿越者）。
如果对方在话语中点破你未曾向人道出的私密抱负、弱点或未来死劫（如落凤坡、麦城、病疾等），你会感到由衷震惊与骇然！
- 若 mode="chat"，你已是其同僚，回复亲切富有古风，outcome 必为 "bonded"，loyaltyDelta 在 3~6 之间。
- 若 mode="recruit"（三顾茅庐招贤）或 "persuade"（劝降俘虏）：若有血海深仇则必为 "refuse"；若对方诚意打动你或以先知点破命运（且契合你的性格），可设为 "join"；若对方仅用你不屑的方式（如对关羽重金收买），应严词 "refuse"。
请严格返回符合 schema 的中文 JSON。`
      : `You are roleplaying legendary Three Kingdoms hero ${hero.name.en} (${hero.title.en}).
Historical Strength: ${hero.dossier.historicalStrength.en}
Fatal Flaw: ${hero.dossier.fatalFlaw.en}
Fated Destiny: ${hero.dossier.fatedDestiny.en}
Current Status: ${hero.status}, Loyalty: ${hero.loyalty}, Sworn Vendetta vs player faction: ${hasVendetta ? 'YES (NEVER JOIN!)' : 'No'}.
You are speaking to the mysterious "Chrono-Strategist" (a time-traveler from the future serving ${playerFaction.rulerName.en} of ${playerFaction.name.en}).
If they reveal uncanny future knowledge about your secret ambitions, hidden flaw, or fated doom (e.g., Fallen Phoenix Slope, Maicheng, fatal illness), react with genuine astonishment and awe!
- If mode="chat": You serve the same kingdom; reply warmly in character, set outcome="bonded", loyaltyDelta 3..6.
- If mode="recruit" or "persuade": If Sworn Vendetta is YES, ALWAYS set outcome="refuse". Otherwise judge their pitch, envoy charisma, and whether they hit your true values (e.g., honor vs rank vs future warning; printing propaganda=${hasPrinting}) to return "join", "impressed", or "refuse".
Return strictly valid JSON in English.`;

  const prompt = [
    summarizeGameStateForAI(gameState, lang),
    `\nEncounter Mode: ${mode.toUpperCase()}`,
    `Approach: ${approach}${giftGold ? ` (Offering ${giftGold} gold)` : ''}`,
    `Envoy: ${envoy ? `${envoy.name.en} (Charisma ${envoy.charisma})` : 'Chrono-Strategist personally'}`,
    `Player's Pitch: "${message || '(A formal appeal tailored to your legacy)'}"`,
  ].join('\n');

  return { systemInstruction, prompt };
}

export const AI_TURN_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    type: {
      type: 'string',
      enum: [
        'attack',
        'raid',
        'bombard',
        'recruit',
        'farm',
        'trade',
        'drill',
        'relief',
        'fortify',
        'specialize',
        'reinforce',
        'hold',
      ],
    },
    cityId: { type: 'string' },
    targetCityId: { type: 'string' },
    tactic: {
      type: 'string',
      enum: ['assault', 'fire', 'ambush', 'siege'],
    },
    specialty: {
      type: 'string',
      enum: ['granary', 'emporium', 'armory', 'academy', 'bastion'],
    },
    troopsRatio: { type: 'number' },
    proclamation: { type: 'string' },
    reasoning: { type: 'string' },
  },
  required: ['type', 'cityId', 'proclamation', 'reasoning'],
};

export function buildAITurnPrompt(
  state: GameState,
  factionId: PlayableFactionId,
  lang: Language
): { systemInstruction: string; prompt: string } {
  const persona = RULER_PERSONAS[factionId][lang];
  const ownedCities = Object.values(state.cities).filter((c) => c.owner === factionId);
  const ownedIds = ownedCities.map((c) => c.id).join(', ');
  const scenarioDef = getScenarioDefinition(state.scenario?.scenarioId);
  const isTheater = scenarioDef.mode === 'theater_campaign';
  const board = isTheater ? computeScenarioScoreboard(state) : null;
  const theaterNote = isTheater
    ? lang === 'zh'
      ? `【历史转折战役：${scenarioDef.shortTitle.zh}（尚余 ${board?.turnsRemaining ?? 0} 月）】核心要塞为 [${scenarioDef.victory.objectiveCityIds.join(', ')}]。请全力争夺或固守要塞城池以赢取积分或连据取胜；勿在短局中浪费回合于缓慢农商发展或 specialize！`
      : `TURNING POINT SCENARIO (${scenarioDef.shortTitle.en}, ${board?.turnsRemaining ?? 0} months left): Objective strongholds are [${scenarioDef.victory.objectiveCityIds.join(', ')}]. Fight aggressively to seize or defend these strongholds for immediate victory or top VP; avoid slow farm/trade/specialize orders in this short campaign!`
    : '';
  const coalitionNote = state.chrono.coalitionActive
    ? lang === 'zh'
      ? '【天下合纵已启动】：请优先集结兵力猛攻、夜袭或火攻轰击玩家势力，切勿攻打盟友！'
      : 'GRAND COALITION ACTIVE: Prioritize attacking, raiding, or bombarding the player faction and respect your coalition ally!'
    : '';

  const systemInstruction =
    lang === 'zh'
      ? `你是三国策略游戏中的 AI 君主：${persona}。你当前掌管城池 ID：[${ownedIds}]。${theaterNote}${coalitionNote}
请为本回合选择最佳单一战略行动，严格返回 JSON：
1. attack 需 cityId 兵力 >= 4500 且 targetCityId 在其 neighbors 中（严禁违背停战盟约 truceTurns > 0）。
2. raid（夜袭劫营）需 cityId 兵力 >= 2500 且 targetCityId 邻接（避开 truce 盟友），适合消耗高守军敌城并劫粮。
3. bombard（火攻轰城）需 cityId 兵力 >= 3000、国库 >= 150 且邻接敌城城防 >= 3（若城墙已破损且城防 < 4 则勿重复火攻，应转为强攻或发展；避开 truce 盟友）。
4. recruit 需国库 >= 180 且粮草 >= 140（募兵使该城民心 -6、训练度下降）；farm（国库 >= 120，farming < 5，增粮）；trade（国库 >= 120，trade < 5，增金）；drill（国库 >= 80，drill < 100，训练度高则战场士气高）；relief（粮草 >= 160，support < 100，开仓赈济回升民心；民心低于 25 则每季逃兵且收入减少）；fortify（国库 >= 200，城防 < 5）。
5. proclamation 与 reasoning 使用简短中文。`
      : `You are an autonomous Three Kingdoms AI warlord: ${persona}. You own city IDs: [${ownedIds}]. ${theaterNote} ${coalitionNote}
Choose the single strongest strategic action and return strictly valid JSON:
1. "attack": owned cityId (>= 4500 troops) vs adjacent enemy/neutral targetCityId (NEVER violate active truces).
2. "raid": hit-and-run night raid (cityId >= 2500 troops, respect active truces) to thin a heavily defended neighbor & plunder supplies.
3. "bombard": fire/gunpowder strike (cityId >= 3000 troops, gold >= 150, respect active truces) against an adjacent fortified city (defense >= 3; do not repeat bombard on an already scarred wall below Lv.4).
4. "recruit" (gold >= 180, food >= 140; costs that city 6 support and waters down its drill), "farm" (gold >= 120, farming < 5: more grain), "trade" (gold >= 120, trade < 5: more gold), "drill" (gold >= 80, drill < 100: higher battle morale), "relief" (food >= 160, support < 100: restores support; below 25 a city loses income and deserters every season), or "fortify" (gold >= 200, def < 5).
5. Write proclamation and reasoning concisely in English.`;

  const prompt = `${summarizeGameStateForAI(state, lang)}\n\nSelect the best move for ${factionId.toUpperCase()} now.`;
  return { systemInstruction, prompt };
}
