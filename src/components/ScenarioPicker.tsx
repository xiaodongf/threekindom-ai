import { Clock, Compass, Flame, Globe2, Sparkles, Trophy } from 'lucide-react';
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
}

export function ScenarioPicker({
  lang,
  selectedScenarioId,
  onSelectScenario,
  selectedLoadoutTech,
  onSelectLoadoutTech,
  variant = 'classic',
}: ScenarioPickerProps) {
  const zh = lang === 'zh';
  const scenarios = listScenarios();
  const active = getScenarioDefinition(selectedScenarioId);
  const isTheater = active.mode === 'theater_campaign';
  const loadoutChoices = active.features.startingLoadoutChoices;
  const effectiveTech =
    selectedLoadoutTech && loadoutChoices.includes(selectedLoadoutTech)
      ? selectedLoadoutTech
      : loadoutChoices[0] ?? null;

  const containerClass =
    variant === 'river'
      ? 'w-full px-[clamp(18px,3.3vw,70px)] py-3 space-y-2.5'
      : 'relative z-10 w-full max-w-[1260px] mx-auto px-5 sm:px-8 pt-2 pb-1 space-y-2.5';

  return (
    <section className={containerClass} aria-label={zh ? '选择战役剧本' : 'Choose Campaign Scenario'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
          <Compass className="w-3.5 h-3.5" />
          <span>{zh ? '战役模式 · 择局而战' : 'Campaign Mode · Choose Your Stage'}</span>
        </div>
        <span className="text-[11px] text-slate-400">
          {zh
            ? '长局一统天下，或 1–2 小时历史转折决战'
            : 'Full sandbox unification or 1–2 hr Turning Point campaigns'}
        </span>
      </div>

      {/* Scenario Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {scenarios.map((sc) => {
          const isSelected = sc.id === active.id;
          const scTheater = sc.mode === 'theater_campaign';
          const cityCount = sc.activeCityIds ? sc.activeCityIds.length : 32;
          const timeBadge = scTheater
            ? zh
              ? `${sc.estimatedMinutes[0]}–${sc.estimatedMinutes[1]} 分钟`
              : `${sc.estimatedMinutes[0]}–${sc.estimatedMinutes[1]} min`
            : zh
              ? '多回合史诗'
              : 'Multi-Session';

          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc.id)}
              aria-pressed={isSelected}
              className={`text-left rounded-xl px-3.5 py-2.5 border transition cursor-pointer ${
                isSelected
                  ? 'ink-panel gold-border-glow ring-1 ring-amber-400/70'
                  : 'ink-panel opacity-85 hover:opacity-100 hover:border-amber-300/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                    scTheater
                      ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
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
                        ? '历史转折战役'
                        : 'Turning Point'
                      : zh
                        ? '天下长局'
                        : 'Grand Campaign'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200">
                  <Clock className="w-3 h-3" />
                  <span>{timeBadge}</span>
                </span>
              </div>

              <div className="font-display text-[15px] font-bold text-slate-50 leading-snug">
                {tLoc(sc.title, lang)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                {tLoc(sc.subtitle, lang)}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-400">
                <span>
                  {zh ? `${cityCount} 座城池` : `${cityCount} Cities`}
                </span>
                <span>·</span>
                <span>
                  {sc.victory.maxTurns
                    ? zh
                      ? `限 ${sc.victory.maxTurns} 个月`
                      : `${sc.victory.maxTurns} Months`
                    : zh
                      ? '不限回合'
                      : 'Unlimited Turns'}
                </span>
                {sc.victory.objectiveCityIds.length > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-amber-300 font-semibold">
                      ★ {sc.victory.objectiveCityIds.length} {zh ? '处要塞' : 'Strongholds'}
                    </span>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Theater Briefing & Starting Chrono-Loadout Picker */}
      {isTheater && (
        <div className="ink-panel rounded-xl px-4 py-3 border border-amber-400/35 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-200">
              <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{tLoc(active.eraLabel, lang)}</span>
              <span className="text-slate-400 font-normal">·</span>
              <span className="text-slate-200 font-semibold">
                {tLoc(active.victory.summary, lang)}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {tLoc(active.briefing, lang)}
            </p>
          </div>

          {loadoutChoices.length > 0 && (
            <div className="shrink-0 lg:max-w-[440px] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-chrono-200">
                <Sparkles className="w-3.5 h-3.5 text-chrono-300" />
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
                          ? 'bg-chrono-500/20 border-chrono-300 text-slate-50 shadow-sm'
                          : 'bg-slate-950/60 border-slate-700 text-slate-300 hover:border-chrono-400/60'
                      }`}
                    >
                      <div className="text-[11px] font-bold leading-tight">
                        {tLoc(tech.name, lang)}
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-1 max-w-[130px]">
                        {tLoc(tech.desc, lang)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
