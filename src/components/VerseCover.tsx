import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Castle, Coins, Shield, Swords, Users } from 'lucide-react';
import type { City, FactionState, General, Language, PlayableFactionId } from '../game/types.js';
import { UI_TEXT, tLoc } from '../i18n/translations.js';
import { FACTION_COVER_ART, FACTION_UI } from '../utils/factionPalette.js';
import { parallaxProps } from '../utils/parallax.js';
import { EraTerritoryPreview } from './EraTerritoryPreview.js';
import { Art } from './ui/Art.js';
import { Seal } from './ui/Seal.js';
import './verseCover.css';

/**
 * A Classic front page led by the opening song of the Romance, Yang Shen's "Linjiang xian".
 * Onboarding uses a clean two-step flow:
 *   Step 1 (`step === 'era'`): Pick the historical period chronologically (190 -> 219 AD).
 *   Step 2 (`step === 'zhuhou'`): Inspect that period's territory map and pledge to a zhuhou.
 *
 * The earlier three-scroll page still opens with `?cover=scrolls`.
 */
export function wantsScrollsCover(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('cover') === 'scrolls';
  } catch {
    return false;
  }
}

interface VerseCoverProps {
  lang: Language;
  step: 'era' | 'zhuhou';
  playableFactions: PlayableFactionId[];
  factions: Record<PlayableFactionId, FactionState>;
  cities: City[];
  heroes: General[];
  rulerIds: Record<PlayableFactionId, string>;
  focusedFaction: PlayableFactionId | null;
  onFocusFaction: (fid: PlayableFactionId | null) => void;
  totalHeroes: number;
  wanderingCount: number;
  eraLabel?: string;
  introText?: string;
  scenarioSlot?: ReactNode;
  /** The Classic front page's own option buttons. */
  nav: ReactNode;
  resume: ReactNode;
  /** The traveller's name and portrait controls. */
  traveller: ReactNode;
  pledge: (id: PlayableFactionId) => void;
}

/** Inscription columns, read right to left: two lines carry the poem, three follow smaller. */
const VERSE_MAIN = ['滚滚长江东逝水', '浪花淘尽英雄'];
const VERSE_REST = ['是非成败转头空', '青山依旧在', '几度夕阳红'];

export function VerseCover({
  lang,
  step,
  playableFactions,
  factions,
  cities,
  heroes,
  rulerIds,
  focusedFaction,
  onFocusFaction,
  totalHeroes,
  wanderingCount,
  eraLabel,
  introText,
  scenarioSlot,
  nav,
  resume,
  traveller,
  pledge,
}: VerseCoverProps) {
  const zh = lang === 'zh';
  const isMultiZhuhou = playableFactions.length > 3;

  return (
    <div className={`verse-cover ${step === 'zhuhou' ? 'verse-step-zhuhou' : 'verse-step-era'}`}>
      <div className="verse-stage">
        <div className="verse-painting" aria-hidden="true">
          <Art src="/art/bg_title_hero.jpg" alt="" className="anim-art-drift theme-art-grade" />
        </div>

        <header className="verse-nav">
          <div className="verse-masthead">
            <Seal char="三国" size={38} />
            <span className="font-brush">{tLoc(UI_TEXT.appTitle, lang)}</span>
          </div>
          <div className="verse-nav-options">{nav}</div>
        </header>

        {step === 'era' && resume}

        {step === 'era' && (
          <section className="verse-opening" aria-labelledby="verse-cover-title">
            <div className="verse-copy anim-rise">
              <div className="verse-period">
                <span aria-hidden="true" />
                {zh ? '公元 190–219 年 · 汉末群雄至三国鼎立' : '190–219 AD · From Warlords to Three Kingdoms'}
              </div>
              <h1 id="verse-cover-title" className="font-brush" lang={lang}>
                {zh ? (
                  <>三国志<sup>AI</sup></>
                ) : (
                  <>Three Kingdoms<sup>AI</sup></>
                )}
              </h1>
              <div className="brush-rule verse-rule" aria-hidden="true" />
              {zh ? (
                <p className="verse-lead" lang="zh">
                  古今多少事，都付笑谈中。
                </p>
              ) : (
                <blockquote className="verse-translation">
                  <p className="verse-translation-main">East rolls the Yangtze; its waves sweep heroes away.</p>
                  <p>Right and wrong, triumph and ruin, gone at a turn of the head. The green hills remain, under so many red sunsets.</p>
                </blockquote>
              )}
              <p className="verse-intro">
                {zh
                  ? '自 2026 年穿越汉末乱世：先择历史年代（自初平元年讨董、群雄割据至官渡赤壁），再择该时期诸侯投效，改写天下大势。'
                  : 'Arrive from 2026 into the fracturing Late Han: first choose your historical period (from the 190 AD Coalition & 194 AD Warlords through Guandu, Red Cliffs, and 214 AD), then pledge to any lord of that age.'}
              </p>
            </div>

            <figure className="verse-inscription" lang="zh">
              <blockquote>
                {VERSE_MAIN.map((line) => (
                  <span key={line} className="verse-col verse-col-main">{line}</span>
                ))}
                {VERSE_REST.map((line) => (
                  <span key={line} className="verse-col">{line}</span>
                ))}
              </blockquote>
              <figcaption>
                <span className="verse-col verse-col-sign">杨慎·临江仙</span>
                <Seal char="升庵" size={30} />
              </figcaption>
            </figure>
          </section>
        )}
      </div>

      {scenarioSlot && <div className="verse-scenario-band">{scenarioSlot}</div>}

      {step === 'zhuhou' && (
        <section className="verse-lords" aria-labelledby="verse-lords-title">
          <div className="verse-lords-heading">
            <span className="verse-lords-line" aria-hidden="true" />
            <h2 id="verse-lords-title">
              <span className="font-brush" lang="zh">浪花淘尽英雄</span>
              <span>
                {eraLabel
                  ? `${eraLabel} · ${zh ? '择一诸侯而事' : 'Choose a lord of this era'}`
                  : zh
                    ? '择一主而事，看谁留名于江上'
                    : 'Choose the lord the river will remember'}
              </span>
            </h2>
            <span className="verse-lords-line" aria-hidden="true" />
          </div>

          {introText && (
            <p className="sr-only">{introText}</p>
          )}

          {/* Interactive Territory Mini-Map for this era */}
          <div className="mb-4 max-w-[1320px] mx-auto">
            <EraTerritoryPreview
              cities={cities}
              factions={factions}
              playableFactions={playableFactions}
              focusedFaction={focusedFaction}
              onFocusFaction={onFocusFaction}
              lang={lang}
              variant="classic"
            />
          </div>

          <div className={`verse-lord-row ${isMultiZhuhou ? 'verse-lord-row-multi' : ''}`}>
            {playableFactions.map((fid, idx) => {
              const faction = factions[fid];
              if (!faction) return null;
              const owned = cities.filter((c) => c.owner === fid);
              const troops = owned.reduce((sum, c) => sum + c.troops, 0);
              const court = heroes.filter((h) => h.faction === fid);
              const ruler = court.find((h) => h.id === rulerIds[fid]) ?? court[0];
              const ui = FACTION_UI[fid] ?? FACTION_UI.neutral;
              const isFocused = focusedFaction === fid;

              return (
                <button
                  key={fid}
                  type="button"
                  onClick={() => pledge(fid)}
                  onMouseEnter={() => onFocusFaction(fid)}
                  onFocus={() => onFocusFaction(fid)}
                  {...parallaxProps}
                  className={`verse-lord ${fid} anim-rise group ${isFocused ? 'verse-lord-focused' : ''}`}
                  style={{
                    '--realm': faction.color,
                    '--realm-accent': faction.accent,
                    animationDelay: `${Math.min(idx, 6) * 55}ms`,
                  } as CSSProperties}
                >
                  <span className="verse-lord-portrait" aria-hidden="true">
                    <Art
                      src={FACTION_COVER_ART[fid] ?? '/art/bg_wei.jpg'}
                      alt=""
                      className="verse-lord-realm parallax-far theme-art-grade"
                    />
                    {ruler && <Art src={ruler.portrait} alt="" className="verse-lord-face parallax theme-art-grade" />}
                    <span className="verse-lord-difficulty">{tLoc(UI_TEXT.difficulty[faction.difficulty], lang)}</span>
                    {[0, 1, 2, 3].map((m) => (
                      <span
                        key={m}
                        className="kingdom-mote"
                        style={{
                          left: `${14 + ((m * 23 + idx * 9) % 70)}%`,
                          top: `${20 + ((m * 29 + idx * 13) % 55)}%`,
                          width: `${3 + (m % 2)}px`,
                          height: `${3 + (m % 2)}px`,
                          background: ui.moteColor,
                          boxShadow: ui.moteGlow,
                          '--mote-dx': `${-8 + m * 6}px`,
                          '--mote-dy': `${ui.moteDy}px`,
                          '--mote-dur': `${6.8 + m * 0.9}s`,
                          '--mote-delay': `${-m * 1.4}s`,
                          '--mote-alpha': 0.5,
                        } as CSSProperties}
                      />
                    ))}
                  </span>

                  <span className="verse-lord-body">
                    <span className="verse-lord-top">
                      <Seal char={faction.bannerChar} size={34} color={faction.color} />
                      <span className="verse-lord-name">
                        <strong className="font-brush">{tLoc(faction.name, lang)}</strong>
                        <small>{tLoc(faction.rulerName, lang)} · {tLoc(faction.rulerTitle, lang)}</small>
                      </span>
                    </span>

                    <span className="verse-lord-trait">
                      <Shield aria-hidden="true" />
                      <span><b>{tLoc(faction.traitName, lang)}</b> {tLoc(faction.traitDesc, lang)}</span>
                    </span>

                    <span className="verse-lord-stats">
                      <span title={tLoc(UI_TEXT.cities, lang)}><Castle aria-hidden="true" /><b>{owned.length}</b><span className="verse-stat-label">{tLoc(UI_TEXT.cities, lang)}</span></span>
                      <span title={zh ? '兵力' : 'Troops'}><Swords aria-hidden="true" /><b>{troops.toLocaleString()}</b></span>
                      <span title={zh ? '金' : 'Gold'}><Coins aria-hidden="true" /><b>{faction.gold.toLocaleString()}</b></span>
                      <span title={zh ? '麾下将领' : 'Generals'}><Users aria-hidden="true" /><b>{court.length}</b></span>
                    </span>

                    <span className="verse-lord-pledge">
                      <span>{zh ? `投效${faction.rulerName.zh}` : `Pledge to ${faction.rulerName.en}`}</span>
                      <ArrowRight aria-hidden="true" />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-center text-[11px] text-slate-400">
            {zh
              ? `本年代共收录 ${totalHeroes} 位登场名将（含 ${wanderingCount} 位在野贤才可寻访招揽）`
              : `${totalHeroes} historical officers in this period (${wanderingCount} wandering legends awaiting recruitment)`}
          </p>
        </section>
      )}

      <footer className="verse-traveller">{traveller}</footer>
    </div>
  );
}
