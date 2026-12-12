import { useMemo } from 'react';
import { LAND_PATHS, MAP_HEIGHT, MAP_WIDTH, RIVER_FEATURES } from '../game/mapGeo.js';
import type { City, FactionState, Language, PlayableFactionId } from '../game/types.js';
import { tLoc } from '../i18n/translations.js';
import { FACTION_UI } from '../utils/factionPalette.js';

interface EraTerritoryPreviewProps {
  cities: City[];
  factions: Record<PlayableFactionId, FactionState>;
  playableFactions: PlayableFactionId[];
  focusedFaction: PlayableFactionId | null;
  onFocusFaction?: (fid: PlayableFactionId | null) => void;
  lang: Language;
  variant?: 'classic' | 'river';
}

/**
 * Lightweight SVG map preview shown in Step 2 (Choose Zhuhou) so players immediately see
 * where every warlord in the selected historical era begins across China.
 */
export function EraTerritoryPreview({
  cities,
  factions,
  playableFactions,
  focusedFaction,
  onFocusFaction,
  lang,
  variant = 'classic',
}: EraTerritoryPreviewProps) {
  const zh = lang === 'zh';
  const river = variant === 'river';

  const roads = useMemo(() => {
    const byId = new Map(cities.map((c) => [c.id, c]));
    const seen = new Set<string>();
    const edges: Array<{ key: string; x1: number; y1: number; x2: number; y2: number }> = [];
    for (const c of cities) {
      for (const nid of c.neighbors) {
        const other = byId.get(nid);
        if (!other) continue;
        const key = c.id < nid ? `${c.id}-${nid}` : `${nid}-${c.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push({ key, x1: c.x, y1: c.y, x2: other.x, y2: other.y });
      }
    }
    return edges;
  }, [cities]);

  const focusedInfo = focusedFaction ? factions[focusedFaction] : null;
  const focusedCities = focusedFaction
    ? cities.filter((c) => c.owner === focusedFaction)
    : [];

  return (
    <div
      className={
        river
          ? 'rounded-xl border border-[#c9bda2] bg-[#f4edda]/90 p-3 flex flex-col gap-2'
          : 'ink-panel rounded-xl border border-amber-400/25 p-3 flex flex-col gap-2'
      }
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span
          className={`font-bold uppercase tracking-wider ${
            river ? 'text-[#5b4e38]' : 'text-amber-300'
          }`}
        >
          {zh ? '天下形势图 · 悬停或点选诸侯查看疆域' : 'Era Territory Map · Hover or click a lord'}
        </span>
        {focusedInfo && (
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold"
            style={{
              backgroundColor: `${focusedInfo.color}28`,
              border: `1px solid ${focusedInfo.color}`,
              color: river ? '#2b2419' : '#f8f2e4',
            }}
          >
            <span>{focusedInfo.bannerChar}</span>
            <span>{tLoc(focusedInfo.rulerName, lang)}</span>
            <span className="opacity-75">
              · {focusedCities.length} {zh ? '城' : 'cities'}
            </span>
          </span>
        )}
      </div>

      <div className="relative w-full aspect-[920/640] max-h-[260px] rounded-lg overflow-hidden">
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="w-full h-full block"
          role="img"
          aria-label={zh ? '时代疆域分布预览' : 'Era starting territories preview'}
        >
          <rect
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            fill={river ? '#b8d7d4' : '#0f161b'}
          />
          {LAND_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill={river ? '#e4dec7' : '#1f2321'}
              stroke={river ? '#9d957d' : '#3a423e'}
              strokeWidth="1.4"
            />
          ))}
          {RIVER_FEATURES.map((r) => (
            <path
              key={r.id}
              d={r.d}
              fill="none"
              stroke={river ? '#5c97a3' : '#264f61'}
              strokeWidth={r.id.startsWith('yangtze') ? 3.2 : 1.8}
              strokeOpacity="0.65"
              strokeLinecap="round"
            />
          ))}
          {roads.map((e) => (
            <line
              key={e.key}
              x1={e.x1}
              y1={e.y1}
              x2={e.x2}
              y2={e.y2}
              stroke={river ? '#9c8f73' : '#57534e'}
              strokeWidth="1.2"
              strokeOpacity="0.45"
              strokeDasharray="3 3"
            />
          ))}
          {cities.map((city) => {
            const isNeutral = city.owner === 'neutral';
            const ui = FACTION_UI[city.owner] ?? FACTION_UI.neutral;
            const isFocused = focusedFaction !== null && city.owner === focusedFaction;
            const dimmed = focusedFaction !== null && !isFocused;
            const radius = city.isCapital ? 11.5 : isNeutral ? 6.5 : 8.5;

            return (
              <g
                key={city.id}
                transform={`translate(${city.x}, ${city.y})`}
                opacity={dimmed ? 0.34 : 1}
                className={!isNeutral && onFocusFaction ? 'cursor-pointer' : undefined}
                onMouseEnter={() => {
                  if (!isNeutral && onFocusFaction) onFocusFaction(city.owner as PlayableFactionId);
                }}
                onClick={() => {
                  if (!isNeutral && onFocusFaction) onFocusFaction(city.owner as PlayableFactionId);
                }}
              >
                {isFocused && (
                  <circle
                    r={radius + 7}
                    fill={ui.fill}
                    fillOpacity="0.28"
                    stroke={ui.stroke}
                    strokeWidth="2"
                  />
                )}
                <circle
                  r={radius}
                  fill={ui.fill}
                  stroke={city.isCapital ? '#f5d782' : river ? '#2b2419' : '#0f0d0a'}
                  strokeWidth={city.isCapital ? 2.4 : 1.4}
                />
                {city.isCapital && !isNeutral && (
                  <text
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#fffaf0"
                    pointerEvents="none"
                  >
                    {factions[city.owner as PlayableFactionId]?.bannerChar ?? ui.badge}
                  </text>
                )}
                {(isFocused || (!focusedFaction && city.isCapital)) && (
                  <text
                    y={radius + 13}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={river ? '#1e1912' : '#f8f0dc'}
                    stroke={river ? '#f4edda' : '#0a0907'}
                    strokeWidth="3.2"
                    paintOrder="stroke"
                    pointerEvents="none"
                  >
                    {tLoc(city.name, lang)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Compact interactive legend pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {playableFactions.map((fid) => {
          const f = factions[fid];
          if (!f) return null;
          const active = focusedFaction === fid;
          return (
            <button
              key={fid}
              type="button"
              onMouseEnter={() => onFocusFaction?.(fid)}
              onClick={() => onFocusFaction?.(active ? null : fid)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer border ${
                active
                  ? river
                    ? 'bg-[#2b2419] text-[#f7efe0] border-[#2b2419]'
                    : 'bg-amber-400/20 text-amber-100 border-amber-300'
                  : river
                    ? 'bg-white/60 text-[#3b3226] border-[#c8bc9e] hover:border-[#786a4f]'
                    : 'bg-slate-950/60 text-slate-300 border-white/15 hover:border-amber-300/60'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: f.color }}
              />
              <span>{tLoc(f.rulerName, lang)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
