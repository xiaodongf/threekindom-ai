import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Castle, Coins, Shield, Swords, Users } from 'lucide-react';
import type { City, FactionState, General, Language, PlayableFactionId } from '../game/types.js';
import { UI_TEXT, tLoc } from '../i18n/translations.js';
import { parallaxProps } from '../utils/parallax.js';
import { Art } from './ui/Art.js';
import { Seal } from './ui/Seal.js';
import './verseCover.css';

/**
 * A Classic front page led by the opening song of the Romance, Yang Shen's "Linjiang xian".
 * The poem is inscribed on the key painting the way a colophon sits in the empty sky of a
 * landscape scroll; the three lords stand in one row below it, the heroes its waves will judge.
 *
 * This is the Classic front page. The earlier one, three hanging scrolls with a lord on each,
 * still opens with `?cover=scrolls`.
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
  factions: Record<PlayableFactionId, FactionState>;
  cities: City[];
  heroes: General[];
  rulerIds: Record<PlayableFactionId, string>;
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

const MOTE: Record<PlayableFactionId, { color: string; glow: string; dy: number }> = {
  wei: { color: 'rgba(216, 232, 255, 0.85)', glow: '0 0 6px rgba(130, 180, 240, 0.7)', dy: 40 },
  shu: { color: 'rgba(182, 236, 198, 0.8)', glow: '0 0 7px rgba(105, 198, 136, 0.65)', dy: -42 },
  wu: { color: 'rgba(255, 174, 120, 0.85)', glow: '0 0 7px rgba(235, 98, 60, 0.75)', dy: -42 },
};

export function VerseCover({
  lang,
  factions,
  cities,
  heroes,
  rulerIds,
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

  return (
    <div className="verse-cover">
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

      {resume}

      <section className="verse-opening" aria-labelledby="verse-cover-title">
        <div className="verse-copy anim-rise">
          <div className="verse-period">
            <span aria-hidden="true" />
            {eraLabel || (zh ? '建安十九年 · 公元 214 年' : '214 AD · Late Han dynasty')}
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
            {introText ||
              (zh
                ? `公元 214 年，汉室倾颓。你自 2026 年而来，携后世之学与 ${totalHeroes} 位名将的史书档案（${wanderingCount} 位尚在野）——择一主而事之，改写天下。`
                : `214 AD: the Han is falling. You arrive from 2026 with tomorrow's science and the histories of ${totalHeroes} heroes (${wanderingCount} still unsworn). Choose a lord, and rewrite the age.`)}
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
      </div>

      {scenarioSlot && <div className="verse-scenario-band">{scenarioSlot}</div>}

      <section className="verse-lords" aria-labelledby="verse-lords-title">
        <div className="verse-lords-heading">
          <span className="verse-lords-line" aria-hidden="true" />
          <h2 id="verse-lords-title">
            <span className="font-brush" lang="zh">浪花淘尽英雄</span>
            <span>{zh ? '择一主而事，看谁留名于江上' : 'Choose the lord the river will remember'}</span>
          </h2>
          <span className="verse-lords-line" aria-hidden="true" />
        </div>

        <div className="verse-lord-row">
          {(['wei', 'shu', 'wu'] as PlayableFactionId[]).map((fid, idx) => {
            const faction = factions[fid];
            const owned = cities.filter((c) => c.owner === fid);
            const troops = owned.reduce((sum, c) => sum + c.troops, 0);
            const court = heroes.filter((h) => h.faction === fid);
            const ruler = court.find((h) => h.id === rulerIds[fid]) ?? court[0];
            return (
              <button
                key={fid}
                type="button"
                onClick={() => pledge(fid)}
                {...parallaxProps}
                className={`verse-lord ${fid} anim-rise group`}
                style={{ '--realm': faction.color, '--realm-accent': faction.accent, animationDelay: `${160 + idx * 90}ms` } as CSSProperties}
              >
                <span className="verse-lord-portrait" aria-hidden="true">
                  <Art src={`/art/bg_${fid}.jpg`} alt="" className="verse-lord-realm parallax-far theme-art-grade" />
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
                        background: MOTE[fid].color,
                        boxShadow: MOTE[fid].glow,
                        '--mote-dx': `${-8 + m * 6}px`,
                        '--mote-dy': `${MOTE[fid].dy}px`,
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
      </section>

      <footer className="verse-traveller">{traveller}</footer>
    </div>
  );
}
