import type {
  DuelStance,
  FactionId,
  General,
  HeroArchetype,
  HeroSkillEffect,
  LocalizedText,
  TacticId,
} from './types.js';

/**
 * Early-stage Three Kingdoms warlords (诸侯) and their signature commanders & counselors
 * (190 AD Coalition Against Dong Zhuo, 194 AD Age of Warlords, 200 AD Battle of Guandu).
 * Kept separate from the 214 AD roster so deceased early-era figures never leak into `grand_214`.
 */

type Loc = [en: string, zh: string];

interface EarlyHeroSeed {
  id: string;
  name: Loc;
  title: Loc;
  faction: FactionId;
  archetype: HeroArchetype;
  /** war, intellect, command, politics, charisma */
  stats: [number, number, number, number, number];
  specialty: TacticId;
  cityId: string;
  seal: string;
  level?: number;
  loyalty: number;
  skill: {
    id: string;
    name: Loc;
    desc: Loc;
    cry: Loc;
    effect: HeroSkillEffect;
    power: number;
    duel: number;
  };
  strength: Loc;
  flaw: Loc;
  destiny: Loc;
  weakTo: TacticId;
  counter: Exclude<DuelStance, 'skill' | 'chrono_counter'>;
  hook: Loc;
}

const loc = ([en, zh]: Loc): LocalizedText => ({ en, zh });

const EARLY_SEEDS: EarlyHeroSeed[] = [
  // ===================== YUAN SHAO (袁绍) =====================
  {
    id: 'yuanshao',
    name: ['Yuan Shao', '袁绍'],
    title: ['Hegemon of Four Provinces', '四世三公 · 河北盟主'],
    faction: 'yuan',
    archetype: 'marshal',
    stats: [74, 72, 86, 78, 93],
    specialty: 'siege',
    cityId: 'ye',
    seal: '袁',
    level: 3,
    loyalty: 100,
    skill: {
      id: 'hebei_grand_banner',
      name: ['Banner of Four Generations', '四世三公大纛'],
      desc: ['Calls upon Hebei’s noble houses: +22% command attack & rallies allied morale.', '号令河北世家大军云集：全军战力 +22%，士气高昂。'],
      cry: ['By the prestige of four generations of Grand Excellencies, march as one!', '吾乃四世三公袁本初！河北十万义师，齐驱并进！'],
      effect: 'mandate_rally',
      power: 0.22,
      duel: 26,
    },
    strength: [
      'Unmatched aristocratic prestige across northern China; rallied eighteen warlords against Dong Zhuo and united the four northern provinces.',
      '名满海内、四世三公，首倡讨董联盟并尽据河北四州，兵甲天下第一。',
    ],
    flaw: [
      'Indecisive in counsel and vain toward blunt advisors; ignores Tian Feng and Ju Shou, leaving Wuchao granaries vulnerable to fire.',
      '外宽内忌、好谋无断，疏远田丰沮授，致使乌巢粮草遭奇袭焚毁。',
    ],
    destiny: [
      'Historically defeated by Cao Cao at Guandu in 200 AD and dies of grief in 202 AD.',
      '正史建安五年败于官渡，七年呕血而亡，河北基业尽归曹魏。',
    ],
    weakTo: 'fire',
    counter: 'guard',
    hook: [
      'Honor his noble lineage while framing decisive strikes as worthy of a true Hegemon of the Han.',
      '推崇其名门望族之威望，以「顺天应人、一举定鼎」激其决断。',
    ],
  },
  {
    id: 'yanliang',
    name: ['Yan Liang', '颜良'],
    title: ['Fierce Vanguard of Hebei', '河北庭柱 · 勇冠三军'],
    faction: 'yuan',
    archetype: 'vanguard',
    stats: [95, 52, 85, 42, 74],
    specialty: 'assault',
    cityId: 'ye',
    seal: '良',
    level: 3,
    loyalty: 95,
    skill: {
      id: 'baima_breaker',
      name: ['Baima Vanguard Charge', '白马破阵斩'],
      desc: ['Crushing shock assault that breaks frontline formations: +26% assault power.', '单骑突阵锐不可当：正面强攻战力 +26%。'],
      cry: ['Who among Cao Cao’s camp dares step before Yan Liang’s blade?!', '河北颜良在此，曹营诸将谁敢出马一战？！'],
      effect: 'assault_boost',
      power: 0.26,
      duel: 38,
    },
    strength: [
      'Routed Song Xian, Wei Xu, and Xu Huang in rapid succession at Baima; dreaded across the Central Plains.',
      '白马坡连斩宋宪魏续、二十合败徐晃，曹营诸将粟然色变。',
    ],
    flaw: [
      'Hot-headed and narrow-minded (Ju Shou warned against giving him sole command); fatal hesitation when ambushed by fast cavalry.',
      '性情促狭、有勇无谋，沮授曾谏不可独任；遇奇兵突袭易措手不及。',
    ],
    destiny: [
      'Historically slain in a single lightning charge by Guan Yu atop Red Hare at Baima in 200 AD.',
      '正史建安五年于白马坡遭关羽策赤兔骤袭，措手不及而亡。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Praise his unmatched blade and promise the vanguard banner in the decisive battle against the Central Plains.',
      '赞其河北第一猛将之威，许以先登破阵头功。',
    ],
  },
  {
    id: 'wenchou',
    name: ['Wen Chou', '文丑'],
    title: ['Twin Pillar of Hebei', '河北双雄 · 铁骑骁将'],
    faction: 'yuan',
    archetype: 'vanguard',
    stats: [94, 58, 86, 44, 72],
    specialty: 'assault',
    cityId: 'ye',
    seal: '丑',
    level: 3,
    loyalty: 95,
    skill: {
      id: 'yanjin_arrow_charge',
      name: ['Yanjin Cavalry Barrage', '延津铁骑突'],
      desc: ['Mounted archery and spear charge shatters enemy discipline: +24% attack & morale shock.', '弯弓纵马破敌胆魄：突击战力 +24%，震慑敌军士气。'],
      cry: ['For Yan Liang and Hebei! Ride them down into the Yellow River!', '河北文丑来也！踏平延津，血债血偿！'],
      effect: 'morale_shatter',
      power: 0.24,
      duel: 37,
    },
    strength: [
      'Fought young Zhao Yun to a standstill and drove back Zhang Liao and Xu Huang at Yanjin.',
      '磐河大战赵云不分胜负，延津箭射张辽、力退徐晃，勇冠河北。',
    ],
    flaw: [
      'Reckless when lured by abandoned baggage trains; discipline collapses if his men break formation to loot.',
      '遇饵轻进，曾因曹军弃辎重诱敌而致军阵散乱遭伏。',
    ],
    destiny: [
      'Historically cut down during Cao Cao’s baggage-bait ambush at Yanjin in 200 AD.',
      '正史建安五年追击曹军至延津，中弃辎重诱敌之计而阵亡。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Vow never to leave him unsupported in enemy traps and pair him beside Yan Liang on the front line.',
      '誓以严明军纪相辅、令其与颜良并辔冲阵。',
    ],
  },
  {
    id: 'tianfeng',
    name: ['Tian Feng', '田丰'],
    title: ['Iron-Spined Counselor of Jizhou', '冀州直臣 · 刚直奇谋'],
    faction: 'yuan',
    archetype: 'strategist',
    stats: [46, 94, 80, 91, 76],
    specialty: 'ambush',
    cityId: 'ye',
    seal: '丰',
    level: 3,
    loyalty: 92,
    skill: {
      id: 'attrition_grand_plan',
      name: ['Northern War of Attrition', '持久疲曹之策'],
      desc: ['Reads enemy logistics & turns their own aggression against them: +24% ambush counter.', '洞悉敌军粮草命脉、以逸待劳：伏击与反制战力 +24%。'],
      cry: ['Strike Cao Cao’s rear while he is stretched thin — why hesitate?!', '曹公远征、后方空虚，此时不袭更待何时！'],
      effect: 'ambush_reflect',
      power: 0.24,
      duel: 18,
    },
    strength: [
      'Foremost strategist of Hebei; predicted both the golden moment to raid Xuchang and the disaster of a rash frontal push at Guandu.',
      '河北第一谋士，料事如神，曾力谏趁虚袭许昌、以持久疲敌破曹。',
    ],
    flaw: [
      'Painfully blunt and uncompromising; alienates proud lords who dislike hearing hard truths.',
      '刚直犯颜、不知变通，屡触袁绍逆鳞反遭下狱。',
    ],
    destiny: [
      'Historically imprisoned before Guandu and executed out of shame by Yuan Shao after his dire prophecy proved right.',
      '正史因死谏被下狱，官渡败后反被袁绍羞愤赐死。',
    ],
    weakTo: 'assault',
    counter: 'feint',
    hook: [
      'Promise to listen to unwelcome truth — a lord who rewards candor earns Tian Feng’s lifelong brilliance.',
      '许以纳谏如流、绝不因逆耳忠言罪责谋臣，田元皓必倾心献策。',
    ],
  },

  // ===================== DONG ZHUO (董卓) =====================
  {
    id: 'dongzhuo',
    name: ['Dong Zhuo', '董卓'],
    title: ['Tyrant Chancellor of the Han', '相国太师 · 西凉枭雄'],
    faction: 'dong',
    archetype: 'marshal',
    stats: [86, 65, 88, 42, 40],
    specialty: 'assault',
    cityId: 'luoyang',
    seal: '董',
    level: 3,
    loyalty: 100,
    skill: {
      id: 'xiliang_reign_of_terror',
      name: ['Xiliang Reign of Terror', '西凉铁骑威慑'],
      desc: ['Overwhelming frontier terror breaks enemy nerves: +24% shock & morale shatter.', '西凉铁骑纵横京畿，震慑群雄：战力 +24%，敌军士气崩解。'],
      cry: ['Eighteen puny warlords? Let Luoyang burn before they touch my throne!', '区区十八路诸侯何足道哉！西凉铁骑所过，寸草不留！'],
      effect: 'morale_shatter',
      power: 0.24,
      duel: 34,
    },
    strength: [
      'Veteran border general hardened against the Qiang; seized the Imperial Capital, Emperor Xian, and commanded Lü Bu and Jia Xu.',
      '久历凉州边战、统御西凉精骑，挟天子据两京，麾下猛将如云。',
    ],
    flaw: [
      'Cruel, paranoid, and indulgent; his brutality united the empire against him and drove Wang Yun and Lü Bu into conspiracy.',
      '残暴猜忌、纵情享乐，倒行逆施惹天下共愤，终死于王允吕布连环计。',
    ],
    destiny: [
      'Historically assassinated at the palace gates in Chang’an in 192 AD by Lü Bu and Wang Yun.',
      '正史初平三年（192年）于长安宫门遭吕布手刃伏诛。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Only raw strength, ruthless realism, and warning him of palace conspiracies can command his attention.',
      '唯以铁腕实利与揭破长安宫廷密谋，方能折服这位西凉霸主。',
    ],
  },
  {
    id: 'huaxiong',
    name: ['Hua Xiong', '华雄'],
    title: ['Warden of Sishui Pass', '汜水关悍将 · 关西猛士'],
    faction: 'dong',
    archetype: 'vanguard',
    stats: [92, 50, 82, 38, 65],
    specialty: 'assault',
    cityId: 'tongguan',
    seal: '雄',
    level: 2,
    loyalty: 94,
    skill: {
      id: 'sishui_cleaver',
      name: ['Sishui Pass Rampage', '汜水耀武斩'],
      desc: ['Ferocious pass-breaking charge: +24% vanguard attack power.', '关前耀武连斩敌将：突击战力 +24%。'],
      cry: ['Send out your coalition champions — my blade still thirsts!', '关东鼠辈，谁敢出关受死！'],
      effect: 'assault_boost',
      power: 0.24,
      duel: 35,
    },
    strength: [
      'Six-foot-tall Xiliang powerhouse who shattered Sun Jian’s vanguard and slew coalition champions outside Sishui Pass.',
      '身长九尺、虎体狼腰，镇守汜水关大破孙坚先锋，震慑十八路诸侯。',
    ],
    flaw: [
      'Arrogant after early victories; rushes recklessly into single combat against unknown challengers.',
      '骄横轻敌，易被敌军奇袭猛将一击致命。',
    ],
    destiny: [
      'Historically killed in 191 AD during Sun Jian’s counterattack at Yangren (and immortalized in the Romance as Guan Yu’s warm-wine duel).',
      '正史于阳人被孙坚大破斩首，演义则传为关羽温酒斩华雄。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Offer him frontline glory and warn him never to underestimate an obscure green-robed archer or bearded swordsman.',
      '许以镇关先锋重任，并诫其切莫轻视无名骁将。',
    ],
  },
  {
    id: 'liru',
    name: ['Li Ru', '李儒'],
    title: ['Poison Counselor of the Capital', '太师谋主 · 鸩杀毒士'],
    faction: 'dong',
    archetype: 'strategist',
    stats: [38, 93, 76, 86, 48],
    specialty: 'fire',
    cityId: 'luoyang',
    seal: '儒',
    level: 3,
    loyalty: 98,
    skill: {
      id: 'scorched_capital_ploy',
      name: ['Scorched Earth Stratagem', '焚城绝户计'],
      desc: ['Ruthless arson & poison schemes ignore enemy fortifications: +25% Fire Attack power.', '狠辣火攻与毒计无视城防：火攻威力 +25%。'],
      cry: ['Burn the granaries, trap the coalition in ashes — mercy is for the dead!', '纵火焚城、绝其粮道，乱世岂容妇人之仁！'],
      effect: 'fire_ignore_def',
      power: 0.25,
      duel: 16,
    },
    strength: [
      'Dong Zhuo’s razor-sharp chief strategist; saw straight through Wang Yun’s beauty trap and urged Dong Zhuo to gift Diaochan to Lü Bu.',
      '董卓首席智囊，一眼看破王允连环计，力劝以貂蝉赐吕布收其死心。',
    ],
    flaw: [
      'Utterly ruthless and reviled by traditional Confucians; lacks personal charisma to win popular support.',
      '手段阴毒招致士林痛恨，难得民心拥护。',
    ],
    destiny: [
      'Historically vanishes from the chronicles after Dong Zhuo’s fall in 192 AD.',
      '正史董卓伏诛后不知所终，演义随董氏一门覆灭。',
    ],
    weakTo: 'assault',
    counter: 'feint',
    hook: [
      'Speak purely of survival, leverage, and preemptive strikes — he respects cold intelligence above moralizing.',
      '摒弃空谈仁义，直言破局奇计与权衡利害，李文优必视为知己。',
    ],
  },

  // ===================== LÜ BU'S CAMP (吕布麾下) =====================
  {
    id: 'chengong',
    name: ['Chen Gong', '陈宫'],
    title: ['Defiant Strategist of Yanzhou', '公台奇谋 · 宁死不屈'],
    faction: 'lubu',
    archetype: 'strategist',
    stats: [55, 92, 82, 84, 78],
    specialty: 'fire',
    cityId: 'puyang',
    seal: '宫',
    level: 3,
    loyalty: 92,
    skill: {
      id: 'puyang_fire_trap',
      name: ['Puyang Inferno Trap', '濮阳火阵奇谋'],
      desc: ['Springs a devastating city-gate fire ambush: +25% Fire Attack & pierces defenses.', '巧设濮阳火阵诱敌深入：火攻威力 +25%，破敌铁壁。'],
      cry: ['Come closer, Cao Cao — Puyang’s gates will close in flames behind you!', '曹操休走！濮阳城中烈火已备，请君入瓮！'],
      effect: 'fire_ignore_def',
      power: 0.25,
      duel: 20,
    },
    strength: [
      'Engineered the Yanzhou rebellion that nearly burned Cao Cao alive at Puyang; fierce intellect and unbending personal honor.',
      '策动兖州之变险些火焚曹操于濮阳，智谋深沉、气节刚烈。',
    ],
    flaw: [
      'Trapped serving the fickle, suspicion-prone Lü Bu, who repeatedly rejected Chen Gong’s soundest plans at Xiapi.',
      '所托非人，虽屡献良策却为多疑刚愎的吕布所拒，终致下邳覆败。',
    ],
    destiny: [
      'Historically captured at Xiapi in 199 AD and calmly walked to execution rather than bow again to Cao Cao.',
      '正史建安三年下邳城破被擒，宁死不降，慷慨就义。',
    ],
    weakTo: 'siege',
    counter: 'guard',
    hook: [
      'Treat his counsel as decisive law rather than decoration — give him a lord who actually executes his grand traps!',
      '言听计从、绝不半途动摇，陈公台必为你设下惊世奇局！',
    ],
  },
  {
    id: 'gaoshun',
    name: ['Gao Shun', '高顺'],
    title: ['Commander of the Camp-Breakers', '陷阵营统领 · 百战无前'],
    faction: 'lubu',
    archetype: 'marshal',
    stats: [89, 72, 92, 62, 74],
    specialty: 'siege',
    cityId: 'puyang',
    seal: '顺',
    level: 3,
    loyalty: 98,
    skill: {
      id: 'camp_breaker_phalanx',
      name: ['Camp-Breaker Formation', '陷阵之志'],
      desc: ['Seven hundred iron-disciplined elites smash any line: +24% siege/assault & -25% losses.', '七百陷阵精兵所向无前：攻城突阵 +24%，全军战损大减。'],
      cry: ['Form ranks! Seven hundred Camp-Breakers are enough to shatter ten thousand!', '陷阵之志，有死无生！随我破阵！'],
      effect: 'siege_breaker',
      power: 0.24,
      duel: 33,
    },
    strength: [
      'Forged the legendary 700-man Camp-Breaker Corps (陷阵营); defeated Xiahou Dun and Liu Bei cleanly whenever unleashed.',
      '练就天下第一精兵「陷阵营」，每战必破，曾大败夏侯惇与刘备。',
    ],
    flaw: [
      'Too austere and loyal to play court politics; sidelined by Lü Bu in favor of sycophantic relatives.',
      '清白严明、不善逢迎，竟遭吕布猜疏夺兵。',
    ],
    destiny: [
      'Historically captured at Xiapi in 199 AD and executed in dignified silence beside Chen Gong.',
      '正史建安三年下邳城破被俘，默然就戮，忠烈名传千古。',
    ],
    weakTo: 'fire',
    counter: 'guard',
    hook: [
      'Entrust him with independent command of elite infantry and never strip his authority — he will never betray you.',
      '委以精锐铁军之权、绝不猜忌掣肘，高顺必以死相报。',
    ],
  },

  // ===================== SUN CLAN EARLY (江东虎父子) =====================
  {
    id: 'sunjian',
    name: ['Sun Jian', '孙坚'],
    title: ['Tiger of Jiangdong', '破虏将军 · 江东猛虎'],
    faction: 'wu',
    archetype: 'vanguard',
    stats: [94, 78, 93, 74, 91],
    specialty: 'assault',
    cityId: 'changsha',
    seal: '坚',
    level: 3,
    loyalty: 100,
    skill: {
      id: 'jiangdong_tiger_roar',
      name: ['Roar of the Jiangdong Tiger', '猛虎破虏冲'],
      desc: ['Fearless spearhead breaks Dong Zhuo’s best troops: +25% assault power & morale boost.', '破虏先锋一往无前：正面强攻战力 +25%，士气大振。'],
      cry: ['Dong Zhuo’s legions cannot stop the Tiger of Jiangdong! Forward to Luoyang!', '江东猛虎孙文台在此！直捣洛阳，斩董卓以安汉室！'],
      effect: 'assault_boost',
      power: 0.25,
      duel: 37,
    },
    strength: [
      'The one coalition warlord who genuinely smashed Dong Zhuo’s armies, slew Hua Xiong, and entered Luoyang first.',
      '讨董联军中唯一血战建功之雄主，斩华雄、破吕布、率先入洛阳！',
    ],
    flaw: [
      'Charges personally at the very front without scouts — fatally vulnerable to mountain ambushes when pursuing beaten foes.',
      '轻骑冒进、身先士卒，追击溃敌时易中伏兵暗箭。',
    ],
    destiny: [
      'Historically killed in an arrow ambush by Huang Zu’s scouts outside Xiangyang in 191 AD at age 36.',
      '正史初平二年（191年）征讨刘表时于岘山中黄祖伏箭殒命。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Appeal to his blazing loyalty to the Han and his sons’ future — and warn him to never ride ahead of scouts near Xiangyang!',
      '以兴复汉室大义与江东百年基业相许，切记劝其莫在岘山单骑冒进！',
    ],
  },
  {
    id: 'sunce',
    name: ['Sun Ce', '孙策'],
    title: ['The Little Conqueror of Jiangdong', '江东小霸王 · 讨逆将军'],
    faction: 'wu',
    archetype: 'vanguard',
    stats: [95, 76, 93, 72, 94],
    specialty: 'assault',
    cityId: 'jianye',
    seal: '策',
    level: 3,
    loyalty: 100,
    skill: {
      id: 'little_conqueror_blitz',
      name: ['Little Conqueror’s Blitz', '霸王扫江东'],
      desc: ['Electrifying shock conquest sweeps Jiangdong: +26% assault power & unstoppable duel fury.', '如项羽再世席卷江东六郡：突击战力 +26%，单挑威压群雄。'],
      cry: ['Give me three thousand men and a river crossing — all Jiangdong will bow!', '借父旧部三千精锐，扫平江东六郡不过弹指之间！'],
      effect: 'assault_boost',
      power: 0.26,
      duel: 38,
    },
    strength: [
      'Conquered all of Jiangdong before age 25 alongside Zhou Yu; charismatic warrior-prince who turned enemies like Taishi Ci into sworn brothers.',
      '年少英发、与周瑜扫平江东六郡，气度豪迈，连太史慈亦折节归心。',
    ],
    flaw: [
      'Rides out hunting alone without guards, making harsh local gentry enemies who plot his assassination.',
      '恃勇轻出、常单骑狩猎，终致许贡门客设伏行刺。',
    ],
    destiny: [
      'Historically assassinated by Xu Gong’s retainers in 200 AD at just 25, passing Jiangdong to Sun Quan.',
      '正史建安五年（200年）年仅二十六岁遇刺身亡，临终托付江东于孙权。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Challenge him with bold dreams of crossing the Yangtze north while insisting on tight bodyguards against assassins!',
      '以北上中原问鼎天下激其壮志，并严防江东士族刺客暗害！',
    ],
  },

  // ===================== LIU BIAO (荆州刘表) =====================
  {
    id: 'liubiao',
    name: ['Liu Biao', '刘表'],
    title: ['Scholar-Governor of Jingzhou', '镇南将军 · 荆州牧'],
    faction: 'liubiao',
    archetype: 'statesman',
    stats: [58, 82, 78, 88, 89],
    specialty: 'siege',
    cityId: 'xiangyang',
    seal: '表',
    level: 2,
    loyalty: 100,
    skill: {
      id: 'jingzhou_han_haven',
      name: ['Haven of Eight Scholars', '荆襄文教安民'],
      desc: ['Turns Jingzhou’s prosperity and river citadels into a shield: -30% losses & +20% defense.', '以荆襄富庶与江汉天险稳固军阵：战损 -30%，守备大增。'],
      cry: ['While the Central Plains burn, Jingzhou preserves the light of the Han!', '中原板荡，唯我荆襄礼乐犹存，岂容宵小犯境！'],
      effect: 'casualty_shield',
      power: 0.2,
      duel: 20,
    },
    strength: [
      'Rode alone into rebel-torn Jingzhou and pacified it by diplomacy; turned Xiangyang into the richest cultural haven of the Late Han.',
      '单骑入荆州平定宗贼，坐拥江汉千里膏腴，海内名士多往依之。',
    ],
    flaw: [
      'Content to guard his own borders; missed his golden chance to strike Xuchang during Guandu and let factional succession ruin Jingzhou.',
      '坐谈自守、缺乏进取之心，官渡坐观成败，晚年又因废长立幼致荆州内裂。',
    ],
    destiny: [
      'Historically dies of illness in 208 AD as Cao Cao marches south, whereupon his son Liu Cong surrenders Jingzhou.',
      '正史建安十三年病逝，次子刘琮举荆州降曹。',
    ],
    weakTo: 'fire',
    counter: 'guard',
    hook: [
      'Appeal to Han imperial legitimacy and Jingzhou’s scholarly prestige — show him that defending the Han requires marching north.',
      '以汉室宗亲大义与荆襄文脉相劝，令其悟「唯进取乃能自保」。',
    ],
  },
  {
    id: 'kuailiang',
    name: ['Kuai Liang', '蒯良'],
    title: ['Sage of Xiangyang', '荆襄雍季 · 首席谋士'],
    faction: 'liubiao',
    archetype: 'strategist',
    stats: [40, 91, 76, 90, 84],
    specialty: 'ambush',
    cityId: 'xiangyang',
    seal: '良',
    level: 2,
    loyalty: 94,
    skill: {
      id: 'benevolent_pacification',
      name: ['Pacification of the Nine Commanderies', '仁义抚荆策'],
      desc: ['Turns enemy aggression back upon itself while preserving armies: +22% ambush & shield.', '以仁义安民、奇谋退敌：伏击反制 +22%。'],
      cry: ['Win the gentry’s hearts first, and no northern army can hold Jingzhou!', '仁义为本、权谋为辅，荆襄固若金汤！'],
      effect: 'ambush_reflect',
      power: 0.22,
      duel: 16,
    },
    strength: [
      'Architect of Liu Biao’s peaceful takeover of Jingzhou; praised by Liu Biao as his own Yong Ji (sage counselor).',
      '助刘表单骑定荆州之首功谋士，被刘表赞为「子柔之言，雍季之论也」。',
    ],
    flaw: [
      'Prefers methodical statecraft over high-risk blitz campaigns.',
      '重王道教化与稳健守成，少行孤注一掷之险招。',
    ],
    destiny: [
      'Historically served Jingzhou faithfully until joining Cao Cao’s court as a revered elder statesman.',
      '正史辅佐刘表经略荆州多年，后入曹魏位列高位。',
    ],
    weakTo: 'assault',
    counter: 'guard',
    hook: [
      'Speak of orderly governance, relief for the common people, and preserving Han civilization.',
      '以安民兴学、保境安邦之治道相商，蒯子柔必倾力辅佐。',
    ],
  },

  // ===================== YUAN SHU (淮南袁术) =====================
  {
    id: 'yuanshu',
    name: ['Yuan Shu', '袁术'],
    title: ['Pretender of Huainan', '后将军 · 淮南公路'],
    faction: 'yuanshu',
    archetype: 'statesman',
    stats: [66, 68, 76, 62, 74],
    specialty: 'siege',
    cityId: 'hefei',
    seal: '术',
    level: 2,
    loyalty: 100,
    skill: {
      id: 'imperial_seal_decree',
      name: ['Decree of the Imperial Seal', '玉玺号令'],
      desc: ['Lavishes gold and imperial titles to drive his host forward: +20% attack & morale.', '仗传国玉玺与万金赏赐督军进击：全军战力 +20%。'],
      cry: ['The Imperial Seal is in my palm — all China shall kneel before the House of Yuan!', '传国玉玺在吾掌中，天下英雄谁敢不从！'],
      effect: 'mandate_rally',
      power: 0.2,
      duel: 22,
    },
    strength: [
      'Commanded rich Nanyang and Huainan, backed Sun Jian’s early triumphs, and briefly held the Imperial Seal of the Han.',
      '早年据南阳、淮南富庶之地，兵粮充盈，更一度得传国玉玺。',
    ],
    flaw: [
      'Extravagant, jealous of Yuan Shao, and disastrously hasty — declaring himself Emperor in 197 AD united every warlord against him.',
      '骄奢嫉妒、急功近利，贸然僭号称帝反招天下诸侯共讨。',
    ],
    destiny: [
      'Historically ruined after claiming the throne in 197 AD, dying penniless seeking honey-water in 199 AD.',
      '正史建安二年称帝后众叛亲离，建安四年求蜜水不得呕血而亡。',
    ],
    weakTo: 'fire',
    counter: 'guard',
    hook: [
      'Flatter his royal birthright while warning him to conquer the Central Plains BEFORE ever putting on an imperial crown!',
      '顺其名门骄心，力谏「先平中原、后正大位」，切忌过早称帝招祸！',
    ],
  },
  {
    id: 'jiling',
    name: ['Ji Ling', '纪灵'],
    title: ['Trident General of Huainan', '三尖两刃刀 · 淮南大将'],
    faction: 'yuanshu',
    archetype: 'vanguard',
    stats: [88, 62, 83, 52, 72],
    specialty: 'assault',
    cityId: 'hefei',
    seal: '灵',
    level: 2,
    loyalty: 95,
    skill: {
      id: 'fifty_catty_trident',
      name: ['Three-Pointed Trident Cleave', '三尖两刃破军'],
      desc: ['Heavy fifty-catty polearm breaks vanguard ranks: +22% assault power.', '五十斤三尖两刃刀势大力沉：正面强攻战力 +22%。'],
      cry: ['Thirty bouts with Guan Yu and I still stood! Come taste Huainan’s steel!', '吾曾大战关羽三十合！三尖刀下岂容鼠辈猖狂！'],
      effect: 'assault_boost',
      power: 0.22,
      duel: 32,
    },
    strength: [
      'Yuan Shu’s steadfast chief general; fought Guan Yu thirty bouts and led the thirty-thousand-strong campaign against Xuzhou.',
      '袁术麾下第一大将，曾与关羽大战三十合，统领淮南主力征战四方。',
    ],
    flaw: [
      'Outclassed against apex peerless warriors like Lü Bu or Zhang Fei in decisive duels.',
      '面对吕布、张飞等绝世猛将时力有未逮。',
    ],
    destiny: [
      'Historically stayed loyal to Yuan Shu to the end (slain by Zhang Fei in the Romance during Yuan Shu’s flight north).',
      '正史忠于袁术至终，演义于袁术北逃途中死于张飞矛下。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Respect his veteran loyalty and guarantee regular pay and disciplined support for his Huainan army.',
      '重其忠勇宿将之风，许以军饷充盈、后勤无忧。',
    ],
  },

  // ===================== MA TENG (西凉马腾) =====================
  {
    id: 'mateng',
    name: ['Ma Teng', '马腾'],
    title: ['Patriarch of Xiliang Iron Riders', '征西将军 · 伏波之后'],
    faction: 'mateng',
    archetype: 'marshal',
    stats: [87, 68, 89, 64, 86],
    specialty: 'assault',
    cityId: 'tianshui',
    seal: '腾',
    level: 3,
    loyalty: 100,
    skill: {
      id: 'fubo_legacy_charge',
      name: ['Charge of General Fubo’s Heir', '伏波铁骑冲锋'],
      desc: ['Thundering Xiliang lancers crush plains & mountain passes alike: +24% assault power.', '西凉铁骑雷霆奔袭，平原山地皆锐不可当：突击战力 +24%。'],
      cry: ['Blood of General Ma Yuan runs in our veins! Ride for the Han and Xiliang!', '伏波将军之后岂肯屈居人下！西凉儿郎，随我冲阵！'],
      effect: 'assault_boost',
      power: 0.24,
      duel: 34,
    },
    strength: [
      'Descendant of Han hero Ma Yuan; commanded the fierce Xiliang cavalry alongside Han Sui and raised Ma Chao and Pang De.',
      '伏波将军马援之后，统御西凉铁骑威震关右，更培育出马超、庞德等绝世猛将。',
    ],
    flaw: [
      'Volatile rivalry with sworn brother Han Sui and dangerously trusting when summoned to Cao Cao’s court.',
      '与结义兄弟韩遂时有龃龉，后轻信入朝为质终致满门遭戮。',
    ],
    destiny: [
      'Historically summoned to Ye as hostage and executed by Cao Cao in 212 AD after Ma Chao’s Tong Pass uprising.',
      '正史入邺城为质，建安十七年因马超反曹被诛连满门。',
    ],
    weakTo: 'ambush',
    counter: 'strike',
    hook: [
      'Appeal to Han loyalty and Xiliang honor — and warn him NEVER to enter Ye as a hostage!',
      '以兴复汉室与西凉铁骑之荣相结，更须警其万勿入邺为质！',
    ],
  },
  {
    id: 'pangde',
    name: ['Pang De', '庞德'],
    title: ['White-Horse Iron General', '白马将军 · 抬棺决死'],
    faction: 'mateng',
    archetype: 'vanguard',
    stats: [94, 68, 88, 56, 78],
    specialty: 'assault',
    cityId: 'wuwei',
    seal: '德',
    level: 3,
    loyalty: 96,
    skill: {
      id: 'coffin_vow_charge',
      name: ['Vow of the Carried Coffin', '抬棺死战'],
      desc: ['Unbreakable resolve shatters morale and slashes casualties: +25% attack & morale shock.', '抬棺决死、不胜不归：战力 +25%，震慑敌胆。'],
      cry: ['Either my blade takes their commander, or this coffin carries me home!', '今日抬棺出战，不斩敌酋誓不生还！'],
      effect: 'morale_shatter',
      power: 0.25,
      duel: 36,
    },
    strength: [
      'Peerless Xiliang warrior who slew Yuan Shao’s Guo Yuan in single combat and later fought Guan Yu to a bloody draw at Fancheng.',
      '西凉第一猛士，阵斩郭援，后于樊城抬棺死战关羽百余合，箭中关公额头。',
    ],
    flaw: [
      'Fierce stubbornness makes him refuse retreat even when floods or encirclement doom his position.',
      '性情刚烈宁折不弯，纵陷绝境水围亦不肯退避。',
    ],
    destiny: [
      'Historically served Ma Teng and Ma Chao, joined Wei after Hanzhong, and died unyielding after Guan Yu’s flood at Fancheng in 219 AD.',
      '正史先从马氏，后归曹魏，建安二十四年水淹七军被擒不屈壮烈殉节。',
    ],
    weakTo: 'fire',
    counter: 'strike',
    hook: [
      'Honor his iron oath of loyalty and reward valor openly — Pang De despises double-dealers.',
      '敬其忠烈死志、以国士之礼相待，庞令明最鄙背信弃义之徒。',
    ],
  },

  // ===================== LIU ZHANG / LIU YAN (益州刘氏) =====================
  {
    id: 'liuzhang',
    name: ['Liu Zhang', '刘璋'],
    title: ['Protector of Yizhou', '益州牧 · 巴蜀守主'],
    faction: 'liuzhang',
    archetype: 'statesman',
    stats: [50, 72, 72, 82, 80],
    specialty: 'siege',
    cityId: 'chengdu',
    seal: '璋',
    level: 2,
    loyalty: 100,
    skill: {
      id: 'shu_passes_bastion',
      name: ['Bastion of the Shu Passes', '剑阁天府固守'],
      desc: ['Fortifies the mountain gates of Yizhou: -30% defender losses & +20% wall resilience.', '凭巴蜀天险与天府粮仓固守待敌：全军战损 -30%。'],
      cry: ['Yizhou’s passes are carved by Heaven itself — hold the gates of Shu!', '蜀道之难难于上青天！坚守关隘，护我巴蜀百姓！'],
      effect: 'casualty_shield',
      power: 0.2,
      duel: 18,
    },
    strength: [
      'Inherited wealthy, self-sufficient Yizhou with natural mountain fortresses and capable officers like Yan Yan, Fa Zheng, and Zhang Ren.',
      '坐拥天府之国与剑阁天险，麾下尚有严颜、法正、李严、霍峻等良材。',
    ],
    flaw: [
      'Overly gentle and indecisive; famously invited Liu Bei into Yizhou to fight Zhang Lu — handing away his own realm.',
      '仁弱寡断、不知用人，竟引刘备入川拒张鲁，终致益州易主。',
    ],
    destiny: [
      'Historically surrendered Chengdu to Liu Bei in 214 AD to spare the citizens of Shu from further siege.',
      '正史建安十九年为免益州生灵涂炭，开成都城门归降刘备。',
    ],
    weakTo: 'ambush',
    counter: 'guard',
    hook: [
      'Promise to protect Yizhou’s peace and warn him never to invite ambitious outsiders through Jiameng Pass!',
      '以保境安民之愿相劝，更须告诫切莫「引狼入室」轻放外军入蜀！',
    ],
  },

  // ===================== ZHANG LU (汉中张鲁) =====================
  {
    id: 'zhanglu',
    name: ['Zhang Lu', '张鲁'],
    title: ['Celestial Master of Hanzhong', '五斗米道天师 · 汉宁主'],
    faction: 'zhanglu',
    archetype: 'statesman',
    stats: [62, 82, 80, 87, 88],
    specialty: 'ambush',
    cityId: 'hanzhong',
    seal: '鲁',
    level: 2,
    loyalty: 100,
    skill: {
      id: 'five_pecks_sanctuary',
      name: ['Sanctuary of the Five Pecks', '五斗米义舍阵'],
      desc: ['Charitable granaries & mountain faithful fortify every pass: -32% losses & +20% defense.', '义舍济民、道众同心死守秦巴：全军战损 -32%。'],
      cry: ['Feed the travelers, guard the passes of Hanzhong — Heaven watches over the faithful!', '义舍布施、道兵齐心，汉中天险岂容侵犯！'],
      effect: 'casualty_shield',
      power: 0.2,
      duel: 22,
    },
    strength: [
      'Ruled Hanzhong peacefully for nearly thirty years through charitable inns and the Way of Five Pecks of Rice; kept the imperial seal untouched and granaries full.',
      '据汉中近三十年，设义舍济民、道政合一，仓廪充实而百姓乐业。',
    ],
    flaw: [
      'Reluctant to wage aggressive campaigns beyond the Qinling passes; wavered when Cao Cao marched over Yangping Pass.',
      '偏安汉中、缺乏北出争雄之志，曹操攻破阳平关后便举郡归降。',
    ],
    destiny: [
      'Historically surrendered Hanzhong intact to Cao Cao in 215 AD rather than burn the people’s granaries, earning noble rank.',
      '正史建安二十年封库归降曹操，宁保百姓粮仓不焚，受封阆中侯。',
    ],
    weakTo: 'siege',
    counter: 'guard',
    hook: [
      'Speak of protecting the common folk’s granaries and turning Hanzhong into a sanctuary strong enough to pacify the realm.',
      '以保全汉中义舍百姓、止戈安民之大愿相劝，张天师必深表赞同。',
    ],
  },
  {
    id: 'yanpu',
    name: ['Yan Pu', '阎圃'],
    title: ['Clear-Eyed Counselor of Hanzhong', '汉中谋主 · 功曹智囊'],
    faction: 'zhanglu',
    archetype: 'strategist',
    stats: [42, 89, 76, 88, 78],
    specialty: 'ambush',
    cityId: 'hanzhong',
    seal: '圃',
    level: 2,
    loyalty: 95,
    skill: {
      id: 'yangping_pass_trap',
      name: ['Yangping Pass Counsel', '阳平奇谋'],
      desc: ['Reads mountain defiles to turn invaders back: +22% ambush reflection.', '借阳平关险道设伏反制强敌：伏击战力 +22%。'],
      cry: ['Do not grasp at hollow royal titles — hold the passes and let the invaders bleed!', '切忌虚名招祸，稳守阳平关以逸待劳方为上策！'],
      effect: 'ambush_reflect',
      power: 0.22,
      duel: 16,
    },
    strength: [
      'Zhang Lu’s most level-headed advisor; talked Zhang Lu out of prematurely declaring himself King of Hanzhong, sparing Hanzhong from joint invasion.',
      '张鲁首席智囊，力谏勿称汉宁王以免招致天下共讨，深明进退之机。',
    ],
    flaw: [
      'Conservative strategist who favors negotiated survival over bold conquest.',
      '谋略稳健偏保守，面对压倒性兵力时倾向议和保全。',
    ],
    destiny: [
      'Historically guided Zhang Lu’s orderly surrender in 215 AD and was enfeoffed by Cao Cao for his wisdom.',
      '正史辅张鲁全城归降免遭屠戮，获曹操赞赏封侯。',
    ],
    weakTo: 'assault',
    counter: 'feint',
    hook: [
      'Reward pragmatic foresight and promise not to chase empty vanity titles before securing the border passes.',
      '赞其深谋远虑、务实弃虚，阎功曹必竭诚筹划。',
    ],
  },

  // ===================== TAO QIAN (徐州陶谦) =====================
  {
    id: 'taoqian',
    name: ['Tao Qian', '陶谦'],
    title: ['Venerable Governor of Xuzhou', '徐州牧 · 丹阳老帅'],
    faction: 'taoqian',
    archetype: 'statesman',
    stats: [64, 76, 80, 84, 86],
    specialty: 'siege',
    cityId: 'xiapi',
    seal: '陶',
    level: 2,
    loyalty: 100,
    skill: {
      id: 'danyang_elite_stand',
      name: ['Danyang Veteran Guard', '丹阳精兵固守'],
      desc: ['Seasoned Danyang infantry lock the walls of Xuzhou: -30% defender losses & rally morale.', '丹阳精卒死守徐州坚城：战损 -30%，士气大振。'],
      cry: ['Xuzhou feeds half the refugees of the empire — Danyang veterans, hold the gates!', '徐州乃中原百姓避难乐土，丹阳将士随老夫誓死守城！'],
      effect: 'casualty_shield',
      power: 0.2,
      duel: 20,
    },
    strength: [
      'Veteran commander of elite Danyang troops who turned Xuzhou into a rich, populous refuge during the collapse of the Han.',
      '昔年领丹阳精兵屡立战功，主政徐州富甲东土，收容无数中原流民。',
    ],
    flaw: [
      'Aging and occasionally fooled by unruly subordinates like Zhang Kai — whose murder of Cao Cao’s father brought Cao’s vengeful invasion upon Xuzhou.',
      '年迈用人不察，部将张闿劫杀曹嵩竟为徐州招来曹操血洗大祸。',
    ],
    destiny: [
      'Historically died of illness in 194 AD, bequeathing Xuzhou to Liu Bei to save the province from Cao Cao.',
      '正史兴平元年（194年）病逝，临终三让徐州予刘备以安百姓。',
    ],
    weakTo: 'assault',
    counter: 'guard',
    hook: [
      'Appeal to the safety of Xuzhou’s civilians — and warn him to keep tight leash on escorts like Zhang Kai!',
      '以保徐州数百万生灵免遭兵燹为念，更须提醒严束部下切莫酿祸！',
    ],
  },
  {
    id: 'mizhu',
    name: ['Mi Zhu', '糜竺'],
    title: ['Merchant-Steward of Xuzhou', '徐州别驾 · 安汉将军'],
    faction: 'taoqian',
    archetype: 'statesman',
    stats: [40, 82, 68, 93, 91],
    specialty: 'siege',
    cityId: 'xiapi',
    seal: '竺',
    level: 2,
    loyalty: 96,
    skill: {
      id: 'xuzhou_merchant_coffers',
      name: ['Grand Merchant Munitions', '万金济军'],
      desc: ['Opens vast family granaries and silver vaults to sustain the army: -28% losses & morale boost.', '倾尽徐州巨富家资犒军供械：全军战损 -28%，军心大稳。'],
      cry: ['Gold can be earned again — bring up the wagons and arm every soldier!', '家财散尽可复来，速运粮械犒赏三军！'],
      effect: 'casualty_shield',
      power: 0.18,
      duel: 14,
    },
    strength: [
      'Wealthiest noble-merchant of Xuzhou with ten thousand retainers; financed Tao Qian and famously gave his entire fortune to rescue Liu Bei at his lowest ebb.',
      '徐州首富、僮客万人，辅陶谦治徐州，后倾尽家财助刘备东山再起，位列蜀汉众臣之首。',
    ],
    flaw: [
      'Civilian administrator and financier, never meant for frontline single combat.',
      '文臣商贾出身，不擅沙场临阵厮杀。',
    ],
    destiny: [
      'Historically honored as General Who Pacifies the Han under Liu Bei, dying in 221 AD.',
      '正史深得刘备敬重，拜安汉将军，章武元年卒。',
    ],
    weakTo: 'assault',
    counter: 'guard',
    hook: [
      'Show visionary stewardship and genuine care for Xuzhou’s merchants and refugees — Mi Zhu invests his all in a worthy lord.',
      '以兴商安民、匡扶汉室之远见相托，糜子仲必倾家相助。',
    ],
  },

  // ===================== KONG RONG (北海孔融) =====================
  {
    id: 'kongrong',
    name: ['Kong Rong', '孔融'],
    title: ['Scholar-Chancellor of Beihai', '北海相 · 建安七子之首'],
    faction: 'kongrong',
    archetype: 'statesman',
    stats: [42, 86, 68, 86, 94],
    specialty: 'ambush',
    cityId: 'beihai',
    seal: '孔',
    level: 2,
    loyalty: 100,
    skill: {
      id: 'beihai_righteous_call',
      name: ['Call of the Sage’s Heir', '北海礼贤令'],
      desc: ['Inspires heroes and scholars across the realm to rally: +22% morale & defensive grit.', '以圣门清誉感召天下义士赴援：全军士气与战力 +22%。'],
      cry: ['Though Beihai’s walls be thin, righteousness summons heroes from ten thousand li!', '北海城虽小，然大义所召，天下英雄必来相援！'],
      effect: 'mandate_rally',
      power: 0.22,
      duel: 16,
    },
    strength: [
      'Twentieth-generation descendant of Confucius and leader of the Seven Scholars of Jian’an; his fame drew Taishi Ci and Liu Bei to rescue Beihai.',
      '孔子二十世孙、建安七子之首，清誉满天下，太史慈与刘备皆曾千里赴援北海。',
    ],
    flaw: [
      'Lofty scholar with sharp tongue and weak grasp of military logistics; mocked Cao Cao openly until executed.',
      '志大才疏、不谙军务，更因屡次讥讽曹操终招杀身之祸。',
    ],
    destiny: [
      'Historically driven from Beihai by Yuan Tan in 196 AD and executed by Cao Cao in 208 AD for outspoken dissent.',
      '正史建安元年为袁谭攻破北海，后入许都因讥议曹操于建安十三年遇害。',
    ],
    weakTo: 'siege',
    counter: 'feint',
    hook: [
      'Engage him in literary wit and pledge to pair his moral prestige with practical military and scientific rigor!',
      '以经世致用之新学与礼贤下士之诚相交，辅以实务军略补其所短。',
    ],
  },
];

function buildEarlyHero(seed: EarlyHeroSeed): General {
  const [war, intellect, command, politics, charisma] = seed.stats;
  return {
    id: seed.id,
    name: loc(seed.name),
    title: loc(seed.title),
    faction: seed.faction,
    originalFaction: seed.faction,
    portrait: `/portraits/${seed.id}.jpg`,
    archetype: seed.archetype,
    war,
    intellect,
    command,
    politics,
    charisma,
    specialty: seed.specialty,
    cityId: seed.cityId,
    seal: seed.seal,
    level: seed.level ?? 2,
    xp: 0,
    loyalty: seed.loyalty,
    status: 'active',
    woundedTurns: 0,
    skillCooldown: 0,
    vendettaAgainst: [],
    bondIds: [],
    signatureSkill: {
      id: seed.skill.id,
      name: loc(seed.skill.name),
      desc: loc(seed.skill.desc),
      battleCry: loc(seed.skill.cry),
      effect: seed.skill.effect,
      powerBonus: seed.skill.power,
      duelDamage: seed.skill.duel,
      cooldownTurns: 2,
    },
    dossier: {
      historicalStrength: loc(seed.strength),
      fatalFlaw: loc(seed.flaw),
      fatedDestiny: loc(seed.destiny),
      weakToTactic: seed.weakTo,
      counterStance: seed.counter,
      persuasionHook: loc(seed.hook),
    },
  };
}

export const EARLY_HERO_IDS: readonly string[] = EARLY_SEEDS.map((s) => s.id);

export function createEarlyEraHeroes(): Record<string, General> {
  return Object.fromEntries(EARLY_SEEDS.map((seed) => [seed.id, buildEarlyHero(seed)]));
}
