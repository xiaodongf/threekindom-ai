import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  Archive,
  Castle,
  Coins,
  Cpu,
  Globe,
  Languages,
  Play,
  Shield,
  Swords,
  UserCheck,
} from 'lucide-react';
import { createDefaultPlayerProfile, type NewGameOptions } from '../game/engine.js';
import { DEFAULT_RULER_HERO_ID, getFactionOrCatalog } from '../game/factions.js';
import {
  DEFAULT_SCENARIO_ID,
  buildScenarioInitialWorld,
  formatMonthName,
  getScenarioDefinition,
} from '../game/scenarios/registry.js';
import type { SaveSlotSummary } from '../game/saveSystem.js';
import type {
  AIProviderStatus,
  Language,
  PlayableFactionId,
  PlayerProfile,
  TechId,
  TravelerAvatarId,
} from '../game/types.js';
import { SEASONS_TEXT, UI_TEXT, tLoc } from '../i18n/translations.js';
import type { ClientUser, MultiplayerRoomSummary } from '../services/persistenceClient.js';
import { FACTION_COVER_ART, FACTION_UI } from '../utils/factionPalette.js';
import { parallaxProps } from '../utils/parallax.js';
import { useVisualTheme } from '../utils/artLook.js';
import { EraTerritoryPreview } from './EraTerritoryPreview.js';
import { HeroAvatar } from './HeroAvatar.js';
import { RiverCover } from './RiverCover.js';
import { ScenarioPicker } from './ScenarioPicker.js';
import { VerseCover, wantsScrollsCover } from './VerseCover.js';
import { Art } from './ui/Art.js';
import { Seal } from './ui/Seal.js';
import { VisualThemeSwitch } from './ui/VisualThemeSwitch.js';

interface FactionSelectProps {
  lang: Language;
  onToggleLang: () => void;
  onSelectFaction: (
    faction: PlayableFactionId,
    profile: PlayerProfile,
    options?: NewGameOptions
  ) => void;
  onOpenSettings: () => void;
  providers: AIProviderStatus[];
  selectedProviderMode: string;
  user?: ClientUser | null;
  resumeSoloSummary?: SaveSlotSummary | null;
  resumeMpRoom?: MultiplayerRoomSummary | null;
  totalSaveCount?: number;
  activeMpCount?: number;
  onResumeSolo?: () => void;
  onResumeMpRoom?: (room: MultiplayerRoomSummary) => void;
  onOpenSaves?: () => void;
  onOpenMultiplayer?: () => void;
  onOpenAuth?: () => void;
}

export function FactionSelect({
  lang,
  onToggleLang,
  onSelectFaction,
  onOpenSettings,
  providers,
  selectedProviderMode,
  user,
  resumeSoloSummary,
  resumeMpRoom,
  totalSaveCount = 0,
  activeMpCount = 0,
  onResumeSolo,
  onResumeMpRoom,
  onOpenSaves,
  onOpenMultiplayer,
  onOpenAuth,
}: FactionSelectProps) {
  const [avatar, setAvatar] = useState<TravelerAvatarId>(() => user?.avatar ?? 'male');
  const [playerName, setPlayerName] = useState(() =>
    user && !user.isGuest ? user.displayName : ''
  );

  // Two-step onboarding: Step 1 = Select Time Period ('era'), Step 2 = Select Zhuhou ('zhuhou')
  const [step, setStep] = useState<'era' | 'zhuhou'>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('scenario');
      if (param) return 'zhuhou';
    } catch {
      // ignore
    }
    return 'era';
  });
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('scenario');
      if (param) return getScenarioDefinition(param).id;
    } catch {
      // ignore
    }
    return DEFAULT_SCENARIO_ID;
  });
  const [selectedLoadoutTech, setSelectedLoadoutTech] = useState<TechId | null>(null);
  const [focusedFaction, setFocusedFaction] = useState<PlayableFactionId | null>(null);

  const zh = lang === 'zh';
  const theme = useVisualTheme();

  useEffect(() => {
    if (!user) return;
    setAvatar(user.avatar);
    if (!user.isGuest && !playerName) {
      setPlayerName(user.displayName);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.isGuest]);

  const previewWorld = useMemo(
    () => buildScenarioInitialWorld(selectedScenarioId),
    [selectedScenarioId]
  );
  const activeScenario = previewWorld.scenario;
  const playableFactions = activeScenario.playableFactions;
  const factions = previewWorld.factions;
  const cities = useMemo(() => Object.values(previewWorld.cities), [previewWorld.cities]);
  const heroes = useMemo(() => Object.values(previewWorld.generals), [previewWorld.generals]);

  const rulerIds = useMemo(() => {
    const map = {} as Record<PlayableFactionId, string>;
    for (const fid of playableFactions) {
      map[fid] = activeScenario.coverRulerIds?.[fid] ?? DEFAULT_RULER_HERO_ID[fid];
    }
    return map;
  }, [playableFactions, activeScenario.coverRulerIds]);

  const loadoutChoices = activeScenario.features.startingLoadoutChoices;
  const effectiveLoadoutTech =
    selectedLoadoutTech && loadoutChoices.includes(selectedLoadoutTech)
      ? selectedLoadoutTech
      : loadoutChoices[0] ?? null;

  const currentProfile = createDefaultPlayerProfile(avatar, playerName);

  const handleSelectEra = (sid: string) => {
    setSelectedScenarioId(sid);
    setSelectedLoadoutTech(null);
    setFocusedFaction(null);
    setStep('zhuhou');
  };

  const handlePledge = (fid: PlayableFactionId) => {
    onSelectFaction(fid, currentProfile, {
      scenarioId: activeScenario.id,
      ...(effectiveLoadoutTech ? { startingTechs: [effectiveLoadoutTech] } : {}),
    });
  };

  const configuredCount = providers.filter((p) => p.id !== 'heuristic' && p.configured).length;
  const totalHeroes = heroes.length;
  const wanderingCount = heroes.filter((h) => h.status === 'wandering').length;

  const resumeScenarioDef = resumeSoloSummary?.scenarioId
    ? getScenarioDefinition(resumeSoloSummary.scenarioId)
    : null;
  const resumeIsTheater = resumeScenarioDef?.mode === 'theater_campaign';
  const resumeSoloFaction = resumeSoloSummary
    ? getFactionOrCatalog(undefined, resumeSoloSummary.playerFaction)
    : null;
  const resumeMpFaction = resumeMpRoom?.myFaction
    ? getFactionOrCatalog(undefined, resumeMpRoom.myFaction)
    : null;

  const resumeBar = (resumeSoloSummary || resumeMpRoom) && (
    <div className="relative z-10 shrink-0 px-5 sm:px-8 pb-1 flex flex-wrap gap-2.5">
      {resumeSoloSummary && resumeSoloFaction && onResumeSolo && (
        <div className="flex-1 min-w-[290px] ink-panel gold-border-glow rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Seal
              char={resumeSoloFaction.bannerChar}
              size={34}
              color={resumeSoloFaction.color}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <span>{tLoc(UI_TEXT.continueChronicle, lang)}</span>
                {resumeScenarioDef && (
                  <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-200 border border-rose-400/40 text-[10px]">
                    {tLoc(resumeScenarioDef.shortTitle, lang)}
                  </span>
                )}
                {resumeSoloSummary.hasActiveBattle && (
                  <span className="px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-200 border border-rose-400/40 text-[10px]">
                    {zh ? '⚔️ 8×8 沙盘激战中' : '⚔️ Mid-8×8 Battle'}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-200 truncate">
                <span className="font-bold text-slate-50">
                  {tLoc(resumeSoloFaction.name, lang)}
                </span>{' '}
                ·{' '}
                {resumeIsTheater && typeof resumeSoloSummary.month === 'number'
                  ? zh
                    ? `${resumeSoloSummary.year}年${formatMonthName(resumeSoloSummary.month, 'zh')}（第 ${resumeSoloSummary.turn}/${resumeSoloSummary.maxTurns ?? '?'} 月）· ${resumeSoloSummary.citiesOwned}/${resumeSoloSummary.totalCities} 城`
                    : `${formatMonthName(resumeSoloSummary.month, 'en')} ${resumeSoloSummary.year} AD (M${resumeSoloSummary.turn}/${resumeSoloSummary.maxTurns ?? '?'}) · ${resumeSoloSummary.citiesOwned}/${resumeSoloSummary.totalCities} Cities`
                  : zh
                    ? `${resumeSoloSummary.year}年${SEASONS_TEXT[resumeSoloSummary.season].zh}（第 ${resumeSoloSummary.turn} 季）· ${resumeSoloSummary.citiesOwned}/${resumeSoloSummary.totalCities} 城`
                    : `${resumeSoloSummary.year} AD ${SEASONS_TEXT[resumeSoloSummary.season].en} (T${resumeSoloSummary.turn}) · ${resumeSoloSummary.citiesOwned}/${resumeSoloSummary.totalCities} Cities`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResumeSolo}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg btn-gold text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{tLoc(UI_TEXT.resumeCampaign, lang)}</span>
            </button>
          </div>
        </div>
      )}

      {resumeMpRoom && onResumeMpRoom && (
        <div className="flex-1 min-w-[290px] ink-panel rounded-xl border border-chrono-400/40 px-4 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {resumeMpFaction && (
              <Seal
                char={resumeMpFaction.bannerChar}
                size={34}
                color={resumeMpFaction.color}
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-chrono-200">
                <span>
                  {zh ? `联机战局 #${resumeMpRoom.code}` : `Multiplayer #${resumeMpRoom.code}`}
                </span>
                <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-200 border border-rose-400/40 text-[10px]">
                  {tLoc(getScenarioDefinition(resumeMpRoom.scenarioId).shortTitle, lang)}
                </span>
                {resumeMpRoom.myFaction === resumeMpRoom.activeFaction &&
                  resumeMpRoom.status === 'active' && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-400/25 text-amber-100 border border-amber-300/60 text-[10px]">
                      {zh ? '⚡ 轮到你下令' : '⚡ YOUR TURN'}
                    </span>
                  )}
              </div>
              <div className="text-xs text-slate-200 truncate">
                <span className="font-bold text-slate-50">{resumeMpRoom.name}</span> ·{' '}
                {resumeMpRoom.mode === 'theater_campaign' && typeof resumeMpRoom.month === 'number'
                  ? zh
                    ? `${resumeMpRoom.year}年${formatMonthName(resumeMpRoom.month, 'zh')}（第 ${resumeMpRoom.turn}/${resumeMpRoom.maxTurns ?? '?'} 月）`
                    : `${formatMonthName(resumeMpRoom.month, 'en')} ${resumeMpRoom.year} AD (M${resumeMpRoom.turn}/${resumeMpRoom.maxTurns ?? '?'})`
                  : zh
                    ? `${resumeMpRoom.year}年${SEASONS_TEXT[resumeMpRoom.season].zh}（第 ${resumeMpRoom.turn} 季）`
                    : `${resumeMpRoom.year} AD ${SEASONS_TEXT[resumeMpRoom.season].en} (T${resumeMpRoom.turn})`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResumeMpRoom(resumeMpRoom)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg btn-gold text-xs font-bold cursor-pointer shrink-0"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{zh ? '进入联机' : 'Enter Room'}</span>
          </button>
        </div>
      )}
    </div>
  );

  const navButtons = (
    <>
      <VisualThemeSwitch lang={lang} showArt />
      {onOpenMultiplayer && (
        <button
          type="button"
          onClick={onOpenMultiplayer}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md ink-panel text-xs font-semibold text-amber-100 hover:border-amber-300/60 cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-amber-300" />
          <span>{tLoc(UI_TEXT.multiplayer, lang)}</span>
          {activeMpCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-amber-400/25 text-amber-200 text-[10px] font-bold">
              {activeMpCount}
            </span>
          )}
        </button>
      )}
      {onOpenSaves && (
        <button
          type="button"
          onClick={onOpenSaves}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md ink-panel text-xs font-semibold text-slate-200 hover:border-amber-300/50 cursor-pointer"
        >
          <Archive className="w-3.5 h-3.5 text-amber-300" />
          <span>{tLoc(UI_TEXT.archives, lang)}</span>
          {totalSaveCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-white/10 text-slate-300 text-[10px] font-bold">
              {totalSaveCount}
            </span>
          )}
        </button>
      )}
      {onOpenAuth && user && (
        <button
          type="button"
          onClick={onOpenAuth}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md ink-panel text-xs font-semibold text-chrono-200 hover:border-chrono-400/60 cursor-pointer"
        >
          <UserCheck className="w-3.5 h-3.5 text-chrono-300" />
          <span>
            {user.isGuest ? (zh ? '游客 · 登录/绑定' : 'Guest · Sign In') : `@${user.username}`}
          </span>
        </button>
      )}
      <button
        onClick={onOpenSettings}
        className="flex items-center gap-2 px-3 py-1.5 rounded-md ink-panel text-xs text-slate-200 hover:border-amber-300/50 cursor-pointer"
      >
        <Cpu className="w-3.5 h-3.5 text-chrono-300" />
        <span>{zh ? '设置' : 'Settings'}</span>
        <span className="text-chrono-200 uppercase font-semibold">{selectedProviderMode}</span>
        <span className="text-slate-400 hidden sm:inline">
          ({configuredCount > 0 ? `${configuredCount} LLM` : zh ? '离线' : 'offline'})
        </span>
      </button>
      <button
        onClick={onToggleLang}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md ink-panel text-xs font-semibold text-slate-200 hover:border-amber-300/50 cursor-pointer"
      >
        <Languages className="w-3.5 h-3.5" />
        <span>{lang === 'en' ? '中文' : 'EN'}</span>
      </button>
    </>
  );

  const travellerControls = (
    <>
      <Art
        thumb
        src={currentProfile.portrait}
        alt=""
        className="w-10 h-10 rounded-md object-cover object-top border border-chrono-400/80 shadow-[0_0_14px_rgba(34,211,238,0.3)]"
      />
      <span className="text-chrono-200 font-semibold tracking-wide">
        {zh ? '穿越者 · 2026' : 'The traveller · 2026'}
      </span>
      <input
        type="text"
        value={playerName}
        onChange={(e) => setPlayerName(e.target.value)}
        placeholder={zh ? '你的名字（默认：天命奇士）' : 'Your name (default: Chrono-Strategist)'}
        className="w-64 rounded-md bg-slate-950/80 border border-slate-600 focus:border-chrono-400 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
      />
      <div className="flex items-center rounded-md border border-slate-600 overflow-hidden">
        {(['male', 'female'] as TravelerAvatarId[]).map((av) => (
          <button
            key={av}
            type="button"
            onClick={() => setAvatar(av)}
            className={`flex items-center gap-1.5 py-1.5 px-2.5 font-semibold cursor-pointer ${
              avatar === av
                ? 'bg-chrono-400/15 text-chrono-100'
                : 'bg-slate-950/70 text-slate-400 hover:text-slate-100'
            }`}
          >
            <Art
              thumb
              src={av === 'female' ? '/portraits/traveler_female.jpg' : '/portraits/traveler_male.jpg'}
              alt=""
              className="w-5 h-5 rounded-full object-cover object-top"
            />
            <span>{av === 'male' ? (zh ? '男' : 'Male') : zh ? '女' : 'Female'}</span>
          </button>
        ))}
      </div>
    </>
  );

  const scenarioSlot = (
    <ScenarioPicker
      lang={lang}
      selectedScenarioId={activeScenario.id}
      onSelectScenario={handleSelectEra}
      selectedLoadoutTech={effectiveLoadoutTech}
      onSelectLoadoutTech={setSelectedLoadoutTech}
      variant={theme === 'river-ink' ? 'river' : 'classic'}
      stepMode={step === 'era' ? 'timeline' : 'banner'}
      onChangeEra={() => {
        setStep('era');
        setFocusedFaction(null);
      }}
    />
  );

  if (theme === 'river-ink') {
    return (
      <RiverCover
        lang={lang}
        step={step}
        playableFactions={playableFactions}
        factions={factions}
        cities={cities}
        focusedFaction={focusedFaction}
        onFocusFaction={setFocusedFaction}
        onToggleLang={onToggleLang}
        onSettings={onOpenSettings}
        onArchives={onOpenSaves}
        onMultiplayer={onOpenMultiplayer}
        onAccount={user ? onOpenAuth : undefined}
        accountName={user?.isGuest ? undefined : user?.displayName}
        eraLabel={tLoc(activeScenario.eraLabel, lang)}
        scenarioSlot={scenarioSlot}
        playerName={playerName}
        setPlayerName={setPlayerName}
        avatar={avatar}
        setAvatar={setAvatar}
        resume={resumeBar}
        pledge={handlePledge}
      />
    );
  }

  // Classic opens on the poem; the earlier scrolls page below stays reachable via ?cover=scrolls
  if (!wantsScrollsCover()) {
    return (
      <VerseCover
        lang={lang}
        step={step}
        playableFactions={playableFactions}
        factions={factions}
        cities={cities}
        heroes={heroes}
        rulerIds={rulerIds}
        focusedFaction={focusedFaction}
        onFocusFaction={setFocusedFaction}
        totalHeroes={totalHeroes}
        wanderingCount={wanderingCount}
        eraLabel={tLoc(activeScenario.eraLabel, lang)}
        introText={tLoc(activeScenario.briefing, lang)}
        scenarioSlot={scenarioSlot}
        nav={navButtons}
        resume={resumeBar}
        traveller={travellerControls}
        pledge={handlePledge}
      />
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden">
      {/* Key art */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <Art
          src="/art/bg_title_hero.jpg"
          alt=""
          className="anim-art-drift w-full h-full object-cover object-center opacity-30 theme-art-grade"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-950/55 to-slate-950/95" />
      </div>

      {/* Title strip */}
      <header className="relative z-10 shrink-0 px-5 sm:px-8 pt-5 pb-3 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-end gap-4">
          <Seal char="三国" size={60} stamped className="mb-1" />
          <div>
            <h1 className="brush-heading font-brush text-4xl sm:text-5xl font-bold text-slate-50 leading-none">
              {tLoc(UI_TEXT.appTitle, lang)}
            </h1>
            <p className="mt-3 text-[13px] text-slate-300 max-w-2xl leading-relaxed">
              {step === 'era'
                ? zh
                  ? '先择历史年代（190–219 年），再从该年代诸侯中择主投效，以现代格物奇技改写天下。'
                  : 'First choose a historical period (190–219 AD), then pledge to any warlord of that age.'
                : tLoc(activeScenario.briefing, lang)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">{navButtons}</div>
      </header>

      {step === 'era' && resumeBar}
      {scenarioSlot}

      {step === 'zhuhou' && (
        <div className="relative z-10 px-5 sm:px-8 pt-2 space-y-4 flex-1">
          <div className="max-w-[1320px] mx-auto">
            <EraTerritoryPreview
              cities={cities}
              factions={factions}
              playableFactions={playableFactions}
              focusedFaction={focusedFaction}
              onFocusFaction={setFocusedFaction}
              lang={lang}
              variant="classic"
            />
          </div>

          <main
            className={`grid gap-4 pb-4 ${
              playableFactions.length <= 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {playableFactions.map((fid, idx) => {
              const faction = factions[fid];
              if (!faction) return null;
              const ownedCities = cities.filter((c) => c.owner === fid);
              const totalTroops = ownedCities.reduce((sum, c) => sum + c.troops, 0);
              const factionHeroes = heroes.filter((h) => h.faction === fid);
              const ruler = factionHeroes.find((h) => h.id === rulerIds[fid]) ?? factionHeroes[0];
              const featured = factionHeroes.filter((h) => h.id !== ruler?.id).slice(0, 4);
              const ui = FACTION_UI[fid] ?? FACTION_UI.neutral;

              return (
                <button
                  key={fid}
                  type="button"
                  onClick={() => handlePledge(fid)}
                  onMouseEnter={() => setFocusedFaction(fid)}
                  {...parallaxProps}
                  style={{ animationDelay: `${Math.min(idx, 6) * 65}ms` }}
                  className="anim-rise group scroll-mount relative min-h-[460px] overflow-hidden text-left cursor-pointer hover:-translate-y-1 hover:border-amber-300/80 focus-visible:-translate-y-1"
                >
                  <Art
                    src={FACTION_COVER_ART[fid] ?? '/art/bg_wei.jpg'}
                    alt=""
                    className="parallax-far absolute inset-0 w-full h-full object-cover object-center opacity-40 theme-art-grade"
                  />
                  {ruler && (
                    <Art
                      src={ruler.portrait}
                      alt={tLoc(ruler.name, lang)}
                      className="parallax absolute inset-x-0 top-0 w-full h-[64%] object-cover object-top theme-art-grade"
                      style={{
                        maskImage: 'linear-gradient(to bottom, #000 58%, transparent 100%)',
                        WebkitMaskImage: 'linear-gradient(to bottom, #000 58%, transparent 100%)',
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/20 to-slate-950/95" />
                  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                    {[0, 1, 2, 3, 4, 5].map((m) => (
                      <span
                        key={m}
                        className="kingdom-mote absolute rounded-full"
                        style={
                          {
                            left: `${12 + ((m * 17 + idx * 11) % 76)}%`,
                            top: `${16 + ((m * 23 + idx * 7) % 52)}%`,
                            width: `${2.5 + (m % 3)}px`,
                            height: `${2.5 + (m % 3)}px`,
                            background: ui.moteColor,
                            boxShadow: ui.moteGlow,
                            '--mote-dx': `${ui.moteDy > 0 ? -14 + m * 5 : 12 + m * 4}px`,
                            '--mote-dy': `${ui.moteDy}px`,
                            '--mote-dur': `${6.4 + m * 0.85}s`,
                            '--mote-delay': `${-m * 1.15}s`,
                            '--mote-alpha': 0.5,
                          } as CSSProperties
                        }
                      />
                    ))}
                  </div>
                  <div
                    className="absolute inset-x-0 top-0 h-1.5"
                    style={{ background: faction.color }}
                  />

                  <div className="absolute top-4 left-4 flex items-start gap-2">
                    <Seal char={faction.bannerChar} size={46} color={faction.color} />
                  </div>
                  <span
                    className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-sm bg-slate-950/75 border"
                    style={{ color: faction.accent, borderColor: `${faction.color}aa` }}
                  >
                    {tLoc(UI_TEXT.difficulty[faction.difficulty], lang)}
                  </span>

                  <div className="absolute inset-x-0 bottom-0 p-5 space-y-3">
                    <div>
                      <h2 className="font-brush text-2xl font-bold text-slate-50 leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                        {tLoc(faction.name, lang)}
                      </h2>
                      <p className="text-[13px] text-amber-200">
                        {tLoc(faction.rulerName, lang)} · {tLoc(faction.rulerTitle, lang)}
                      </p>
                    </div>

                    <div className="gold-rule" />

                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100 mb-0.5">
                        <Shield className="w-3.5 h-3.5 text-amber-300" />
                        <span>{tLoc(faction.traitName, lang)}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {tLoc(faction.traitDesc, lang)}
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {featured.map((h) => (
                          <div key={h.id} className="flex flex-col items-center gap-1 w-12">
                            <HeroAvatar hero={h} size="sm" className="!w-10 !h-10" />
                            <span className="text-[10px] text-slate-300 truncate max-w-full">
                              {tLoc(h.name, lang)}
                            </span>
                          </div>
                        ))}
                        {factionHeroes.length - featured.length - 1 > 0 && (
                          <span className="text-[11px] text-slate-400 self-center pb-4">
                            +{factionHeroes.length - featured.length - 1}
                          </span>
                        )}
                      </div>
                      <div className="text-right text-[11px] text-slate-300 space-y-0.5 pb-2 shrink-0">
                        <div className="flex items-center justify-end gap-1">
                          <Castle className="w-3 h-3 text-amber-300" />
                          <span className="font-semibold text-slate-50">{ownedCities.length}</span>
                          <span>{tLoc(UI_TEXT.cities, lang)}</span>
                        </div>
                        <div className="flex items-center justify-end gap-1">
                          <Swords className="w-3 h-3 text-amber-300" />
                          <span className="font-semibold text-slate-50">
                            {totalTroops.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-end gap-1">
                          <Coins className="w-3 h-3 text-amber-300" />
                          <span className="font-semibold text-slate-50">
                            {faction.gold.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className="w-full py-2.5 rounded-md text-sm font-bold flex items-center justify-center gap-2 border transition group-hover:brightness-125"
                      style={{
                        background: `linear-gradient(180deg, ${faction.color}, color-mix(in srgb, ${faction.color} 62%, #000))`,
                        borderColor: faction.accent,
                        color: '#f5eddc',
                      }}
                    >
                      <Swords className="w-4 h-4" />
                      <span>
                        {zh ? `投效${faction.rulerName.zh}` : `Pledge to ${faction.rulerName.en}`}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </main>
        </div>
      )}

      {/* The traveller */}
      <footer className="relative z-10 shrink-0 px-5 sm:px-8 pb-5 pt-3 flex flex-wrap items-center justify-center gap-3 text-xs">
        {travellerControls}
      </footer>
    </div>
  );
}
