import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  Crown,
  Flame,
  Globe2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getFactionOrCatalog } from '../game/factions.js';
import {
  getScenarioDefinition,
  listScenarios,
} from '../game/scenarios/registry.js';
import { MODERN_TECHS } from '../game/tech.js';
import type { Language, TechId } from '../game/types.js';
import { tLoc } from '../i18n/translations.js';

interface ScenarioPickerProps {
  lang: Language;
  selectedScenarioId: string;
  onSelectScenario: (scenarioId: string) => void;
  selectedLoadoutTech: TechId | null;
  onSelectLoadoutTech: (techId: TechId) => void;
  variant?: 'classic' | 'river';
  /** 'timeline' = Step 1 (Pick Time Period); 'banner' = Step 2 (Selected Era summary + Back). */
  stepMode?: 'timeline' | 'banner';
  onChangeEra?: () => void;
}

export function ScenarioPicker({
  lang,
  selectedScenarioId,
  onSelectScenario,
  selectedLoadoutTech,
  onSelectLoadoutTech,
  variant = 'classic',
  stepMode = 'timeline',
  onChangeEra,
}: ScenarioPickerProps) {
  const zh = lang === 'zh';
  const river = variant === 'river';
  const scenarios = listScenarios();
  const active = getScenarioDefinition(selectedScenarioId);
  const isTheater = active.mode === 'theater_campaign';
  const loadoutChoices = active.features.startingLoadoutChoices;
  const effectiveTech =
    selectedLoadoutTech && loadoutChoices.includes(selectedLoadoutTech)
      ? selectedLoadoutTech
      : loadoutChoices[0] ?? null;

  const containerClass = river
    ? 'w-full px-[clamp(18px,3.3vw,70px)] py-3 space-y-3'
    : 'relative z-10 w-full max-w-[1320px] mx-auto px-5 sm:px-8 pt-2 pb-1 space-y-3';

  if (stepMode === 'banner') {
    const cityCount = active.activeCityIds ? active.activeCityIds.length : 32;
    return (
      <section className={containerClass} aria-label={zh ? '已选历史年代' : 'Selected Era'}>
        <div
          className={`rounded-xl px-4 py-3 border flex flex-col gap-3 ${
            river
              ? 'border-[#b9ac8f] bg-[#f4edda]/90 text-[#2b2419]'
              : 'ink-panel border-amber-400/35'
          }`}
        >
          {/* Stepper breadcrumb + Change Period button */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {onChangeEra && (
                <button
                  type="button"
                  onClick={onChangeEra}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold transition cursor-pointer ${
                    river
                      ? 'border-[#9e9175] bg-white/75 text-[#2b2419] hover:bg-[#ebe1c6]'
                      : 'border-amber-300/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{zh ? '第一步 · 更换年代' : 'Step 1 · Change Period'}</span>
                </button>
              )}
              <span className={river ? 'text-[#7b705a]' : 'text-slate-500'}>→</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold ${
                  river
                    ? 'bg-[#2b2419] text-[#f7efe0]'
                    : 'bg-amber-400/20 text-amber-100 border border-amber-300/50'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>
                  {zh
                    ? `第二步 · 择诸侯而事（${active.playableFactions.length} 路可选）`
                    : `Step 2 · Choose Your Zhuhou (${active.playableFactions.length} Available)`}
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${
                  isTheater
                    ? river
                      ? 'bg-[#9c4735]/15 text-[#7d2e1e] border border-[#9c4735]/40'
                      : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                    : river
                      ? 'bg-[#426b4f]/15 text-[#284c33] border border-[#426b4f]/40'
                      : 'bg-chrono-500/20 text-chrono-200 border border-chrono-400/40'
                }`}
              >
                {isTheater ? <Flame className="w-3 h-3" /> : <Globe2 className="w-3 h-3" />}
                <span>{tLoc(active.eraLabel, lang)}</span>
              </span>
              <span className={river ? 'text-[#5b513d]' : 'text-slate-400'}>
                {zh ? `${cityCount} 城` : `${cityCount} Cities`}
              </span>
            </div>
          </div>

          {/* Briefing + Victory + optional Chrono-Loadout */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <Trophy className={`w-3.5 h-3.5 shrink-0 ${river ? 'text-[#8c5e18]' : 'text-amber-300'}`} />
                <span className={river ? 'text-[#2b2419]' : 'text-slate-50'}>
                  {tLoc(active.title, lang)}
                </span>
                <span className="opacity-45">·</span>
                <span className={river ? 'text-[#5b4e38] font-semibold' : 'text-amber-200 font-semibold'}>
                  {tLoc(active.victory.summary, lang)}
                </span>
              </div>
              <p className={`text-[12px] leading-relaxed ${river ? 'text-[#4c4230]' : 'text-slate-300'}`}>
                {tLoc(active.briefing, lang)}
              </p>
            </div>

            {loadoutChoices.length > 0 && (
              <div className="shrink-0 lg:max-w-[440px] space-y-1.5">
                <div
                  className={`flex items-center gap-1.5 text-[11px] font-bold ${
                    river ? 'text-[#2b5466]' : 'text-chrono-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {zh
                      ? '开局携行奇器（三选一，开战即刻生效）'
                      : 'Starting Chrono-Loadout (Pick 1 · Active on Turn 1)'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {loadoutChoices.map((tid) => {
                    const tech = MODERN_TECHS[tid];
                    const picked = tid === effectiveTech;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => onSelectLoadoutTech(tid)}
                        aria-pressed={picked}
                        title={tLoc(tech.desc, lang)}
                        className={`px-2.5 py-1.5 rounded-lg border text-left transition cursor-pointer ${
                          picked
                            ? river
                              ? 'bg-[#2b2419] border-[#2b2419] text-[#f7efe0]'
                              : 'bg-chrono-500/20 border-chrono-300 text-slate-50 shadow-sm'
                            : river
                              ? 'bg-white/60 border-[#bfb295] text-[#3a3124] hover:border-[#6e6047]'
                              : 'bg-slate-950/60 border-slate-700 text-slate-300 hover:border-chrono-400/60'
                        }`}
                      >
                        <div className="text-[11px] font-bold leading-tight">
                          {tLoc(tech.name, lang)}
                        </div>
                        <div className="text-[10px] opacity-75 line-clamp-1 max-w-[130px]">
                          {tLoc(tech.desc, lang)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Step 1: Chronological Era Timeline
  return (
    <section className={containerClass} aria-label={zh ? '第一步：选择历史年代' : 'Step 1: Select Time Period'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
          <span
            className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold ${
              river ? 'bg-[#9c4735] text-[#faf4e4]' : 'bg-amber-400 text-slate-950'
            }`}
          >
            1
          </span>
          <Compass className={`w-3.5 h-3.5 ${river ? 'text-[#8c432b]' : 'text-amber-300'}`} />
          <span className={river ? 'text-[#2b2419]' : 'text-amber-200'}>
            {zh ? '第一步 · 择时入世（按历史年代顺序）' : 'Step 1 · Select Time Period (190–219 AD)'}
          </span>
        </div>
        <span className={`text-[11px] ${river ? 'text-[#5b513d]' : 'text-slate-400'}`}>
          {zh
            ? '选定年代后，再从该时期的诸侯中择主投效'
            : 'Pick an era first, then choose any warlord active in that period'}
        </span>
      </div>

      {/* Chronological Era Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {scenarios.map((sc) => {
          const isSelected = sc.id === active.id;
          const scTheater = sc.mode === 'theater_campaign';
          const isEarlyMulti = sc.playableFactions.length > 3;
          const cityCount = sc.activeCityIds ? sc.activeCityIds.length : 32;
          const timeBadge = scTheater
            ? zh
              ? `${sc.estimatedMinutes[0]}–${sc.estimatedMinutes[1]} 分钟`
              : `${sc.estimatedMinutes[0]}–${sc.estimatedMinutes[1]} min`
            : zh
              ? '全图史诗长局'
              : 'Full Sandbox';

          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc.id)}
              aria-pressed={isSelected}
              className={`group text-left rounded-xl px-4 py-3.5 border transition cursor-pointer flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 ${
                river
                  ? isSelected
                    ? 'bg-[#f4edda] border-[#9c4735] ring-1 ring-[#9c4735]/40 text-[#261f16]'
                    : 'bg-[#f7f2e3]/85 border-[#c7ba9c] hover:border-[#8e7f61] text-[#261f16]'
                  : isSelected
                    ? 'ink-panel gold-border-glow ring-1 ring-amber-400/70'
                    : 'ink-panel opacity-92 hover:opacity-100 hover:border-amber-300/60'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                        river
                          ? 'bg-[#2b2419] text-[#f7efe0]'
                          : 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                      }`}
                    >
                      {zh ? `${sc.startYear}年` : `${sc.startYear} AD`}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        scTheater
                          ? river
                            ? 'bg-[#9c4735]/15 text-[#7d2e1e] border border-[#9c4735]/35'
                            : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                          : isEarlyMulti
                            ? river
                              ? 'bg-[#8c5e18]/15 text-[#6b460c] border border-[#8c5e18]/35'
                              : 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                            : river
                              ? 'bg-[#426b4f]/15 text-[#284c33] border border-[#426b4f]/35'
                              : 'bg-chrono-500/20 text-chrono-200 border border-chrono-400/40'
                      }`}
                    >
                      {scTheater ? (
                        <Flame className="w-3 h-3" />
                      ) : (
                        <Globe2 className="w-3 h-3" />
                      )}
                      <span>
                        {scTheater
                          ? zh
                            ? '转折战役'
                            : 'Turning Point'
                          : isEarlyMulti
                            ? zh
                              ? '早期诸侯'
                              : 'Early Zhuhous'
                            : zh
                              ? '三国鼎立'
                              : 'Three Kingdoms'}
                      </span>
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                      river ? 'text-[#6c5e47]' : 'text-amber-200/85'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>{timeBadge}</span>
                  </span>
                </div>

                <div
                  className={`font-display text-[16px] font-bold leading-snug ${
                    river ? 'text-[#1e1810]' : 'text-slate-50'
                  }`}
                >
                  {tLoc(sc.title, lang)}
                </div>

                <div
                  className={`text-[11px] line-clamp-2 leading-relaxed ${
                    river ? 'text-[#4e4332]' : 'text-slate-300'
                  }`}
                >
                  {tLoc(sc.subtitle, lang)}
                </div>
              </div>

              {/* Miniature Zhuhou Seal Preview + CTA */}
              <div className="space-y-2 pt-1 border-t border-current/10">
                <div className="flex flex-wrap items-center gap-1">
                  {sc.playableFactions.map((fid) => {
                    const meta = getFactionOrCatalog(undefined, fid);
                    const ov = sc.factionOverrides?.[fid];
                    const char = ov?.bannerChar ?? meta.bannerChar;
                    const ruler = ov?.rulerName ?? meta.rulerName;
                    return (
                      <span
                        key={fid}
                        title={tLoc(ruler, lang)}
                        className="inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold text-[#faf4e8] shadow-sm"
                        style={{ backgroundColor: meta.color }}
                      >
                        {char}
                      </span>
                    );
                  })}
                  <span className={`ml-1 text-[10px] font-semibold ${river ? 'text-[#5b4f3a]' : 'text-slate-300'}`}>
                    {zh
                      ? `${sc.playableFactions.length} 路诸侯 · ${cityCount} 城`
                      : `${sc.playableFactions.length} Zhuhous · ${cityCount} Cities`}
                  </span>
                </div>

                <div
                  className={`flex items-center justify-between text-[11px] font-bold ${
                    river
                      ? 'text-[#8c3d29] group-hover:text-[#6b2615]'
                      : 'text-amber-300 group-hover:text-amber-200'
                  }`}
                >
                  <span>
                    {zh ? '选此年代，进入择主' : 'Select Era & Choose Zhuhou'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
