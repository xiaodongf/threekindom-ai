import { memo, useMemo } from 'react';
import { GEO_LABELS, LAKE_FEATURES, LAND_PATHS, MAP_HEIGHT, MAP_WIDTH, RIVER_FEATURES } from '../../game/mapGeo.js';
import { getCityGenerals, getCityWanderingHeroes } from '../../game/engine.js';
import { getInactiveBorderCities, getScenarioDefinition } from '../../game/scenarios/registry.js';
import type { City, GameState, Language } from '../../game/types.js';
import { tLoc } from '../../i18n/translations.js';
import { FACTION_CLOTH } from '../../utils/factionPalette.js';

export interface MapCameraPosition {
  x: number;
  y: number;
  zoom: number;
  azimuth?: number;
  polar?: number;
}

type Point = [number, number];

// The 3D map gives each plot to its nearest city. Clip the same cells in the atlas projection.
function territory(city: City, cities: City[]): Point[] {
  let corners: Point[] = [[0, 0], [MAP_WIDTH, 0], [MAP_WIDTH, MAP_HEIGHT], [0, MAP_HEIGHT]];
  for (const other of cities) {
    if (other.id === city.id) continue;
    const dx = other.x - city.x, dy = other.y - city.y;
    const limit = (other.x ** 2 + other.y ** 2 - city.x ** 2 - city.y ** 2) / 2;
    const clipped: Point[] = [];
    let previous = corners[corners.length - 1];
    let p = previous[0] * dx + previous[1] * dy - limit;
    for (const next of corners) {
      const n = next[0] * dx + next[1] * dy - limit;
      if ((p < 0) !== (n < 0)) {
        const t = p / (p - n);
        clipped.push([previous[0] + t * (next[0] - previous[0]), previous[1] + t * (next[1] - previous[1])]);
      }
      if (n <= 0) clipped.push(next);
      previous = next;
      p = n;
    }
    corners = clipped;
  }
  return corners;
}

export const PaintedAtlasLand = memo(function PaintedAtlasLand({ cities, factions, realms, geography, lang, scenarioId }: {
  cities: GameState['cities']; factions: GameState['factions']; realms: boolean; geography: boolean; lang: Language; scenarioId?: string;
}) {
  const scenarioDef = useMemo(() => getScenarioDefinition(scenarioId), [scenarioId]);
  const borderClips = useMemo(() => getInactiveBorderCities(scenarioId), [scenarioId]);
  const cells = useMemo(() => {
    const activeList = Object.values(cities);
    const clipList = borderClips.length > 0 ? [...activeList, ...borderClips] : activeList;
    return activeList.map(city => {
      const vertices = territory(city, clipList);
      const frontiers: string[] = [];
      vertices.forEach(([x,y], i) => {
        const [x1,y1] = vertices[(i+1) % vertices.length];
        const mx = (x+x1)/2, my = (y+y1)/2;
        const distance = (city.x-mx)**2 + (city.y-my)**2;
        // Two cities are equidistant along their shared cell edge.
        if (activeList.some(other => other.id > city.id && other.owner !== city.owner &&
          Math.abs((other.x-mx)**2 + (other.y-my)**2 - distance) < .1)) {
          frontiers.push(`M${x},${y}L${x1},${y1}`);
        }
      });
      return { city, points: vertices.map(([x,y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' '), frontier: frontiers.join(' ') };
    });
  }, [cities, borderClips]);
  const realmLabels = useMemo(() => {
    const list = Object.values(cities);
    const activeIds = Object.keys(factions) as Array<keyof typeof factions>;
    const minCitiesForLabel =
      scenarioDef.mode === 'theater_campaign' || activeIds.length > 3 ? 2 : 3;
    return activeIds.flatMap(id => {
      const owned = list.filter(city => city.owner === id);
      if (owned.length < minCitiesForLabel) return [];
      const mx = owned.reduce((sum, city) => sum + city.x, 0)/owned.length;
      const my = owned.reduce((sum, city) => sum + city.y, 0)/owned.length;
      let best = -Infinity;
      let point = { x:mx, y:my };
      for (let y=my-45; y<=my+45; y+=15) for (let x=mx-60; x<=mx+60; x+=15) {
        const nearest = list.reduce((a,b) => Math.hypot(x-a.x,y-a.y) < Math.hypot(x-b.x,y-b.y) ? a : b);
        const clearance = Math.min(...list.map(c => Math.hypot(x-c.x,y-c.y)*.95), 60);
        const score = clearance - .16*Math.hypot(x-mx,y-my);
        if (nearest.owner === id && score > best) { best = score; point = {x,y}; }
      }
      return best===-Infinity ? [] : [{id,...point}];
    });
  },[cities, factions, scenarioDef.mode]);
  const bounds = scenarioDef.mapFocus?.bounds;
  return <g pointerEvents="none">
    <defs>
      <clipPath id="river-atlas-land">{LAND_PATHS.map((d, i) => <path key={i} d={d} />)}</clipPath>
      {bounds && (
        <mask id="river-theater-outside-mask">
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="white" />
          <rect x={bounds.minX} y={bounds.minY} width={bounds.maxX - bounds.minX} height={bounds.maxY - bounds.minY} rx="22" fill="black" />
        </mask>
      )}
    </defs>
    <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#a4cecd" />
    {LAND_PATHS.map((d, i) => <path key={i} d={d} fill="#d5daba" />)}
    <image width={MAP_WIDTH} height={MAP_HEIGHT} href="/art/river-ink/map/atlas.webp" preserveAspectRatio="none" />
    {realms && <g clipPath="url(#river-atlas-land)">{cells.map(({city, points}) =>
      <polygon key={city.id} points={points} fill={FACTION_CLOTH[city.owner].cloth} fillOpacity=".15" stroke="#746e49" strokeOpacity=".28" strokeWidth=".55" />
    )}{cells.map(({city, frontier}) => frontier && <path key={'border-'+city.id} d={frontier} fill="none" stroke="#766748" strokeOpacity=".52" strokeWidth="1.1" strokeDasharray="4 2" />)}</g>}
    {LAKE_FEATURES.map(lake => <path key={lake.id} d={lake.d} fill="#73bfc2" stroke="#366d80" strokeWidth=".7" />)}
    {RIVER_FEATURES.map(river => {
      const major = river.id.startsWith('yangtze');
      const width = river.width * (major ? .95 : .55);
      return <g key={river.id} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={river.d} stroke="#f4edce" strokeOpacity=".82" strokeWidth={width + 1.05} />
        <path d={river.d} stroke={major ? '#2b7287' : '#578e99'} strokeWidth={width} />
        {major && <path d={river.d} stroke="#a7d9d3" strokeWidth=".65" />}
      </g>;
    })}
    {bounds && (
      <>
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#e8dfc3" fillOpacity=".46" mask="url(#river-theater-outside-mask)" />
        <rect
          x={bounds.minX}
          y={bounds.minY}
          width={bounds.maxX - bounds.minX}
          height={bounds.maxY - bounds.minY}
          rx="22"
          fill="none"
          stroke="#8a6d3b"
          strokeOpacity=".68"
          strokeWidth="1.4"
          strokeDasharray="7 4"
        />
      </>
    )}
    {realms && realmLabels.map(({id,x,y}) => <text key={id} x={x} y={y} textAnchor="middle" className="river-atlas-realm"
      fill={FACTION_CLOTH[id].cloth}>{tLoc(factions[id].shortName, lang).toLocaleUpperCase()}</text>)}
    {geography && GEO_LABELS.filter(label => label.kind !== 'region').map(label => <text
      key={label.text.en} x={label.x} y={label.y} textAnchor="middle"
      className={'river-atlas-geography ' + label.kind}>{tLoc(label.text, lang)}</text>)}
  </g>;
});

const regionalCities = new Set(['jiangling','changan','hanzhong','yongan','jiangxia','xiangyang','beihai','jinyang','ye','jianning','chaisang','changsha']);
const labelBelow = new Set(['jiangling', 'hanzhong', 'ye', 'changsha', 'chaisang']);
export function PaintedAtlasCities({ state, lang, selected, hovered, zoom, strikeable, attackMode, onHover, onChoose, onEnter, onInspect }: {
  state: GameState; lang: Language; selected: string | null; hovered: string | null; zoom: number;
  strikeable: Set<string>; attackMode: boolean; onHover: (id: string | null) => void;
  onChoose: (id: string, keyboard?: boolean) => void; onEnter?: (id: string) => void; onInspect?: (id: string) => void;
}) {
  const scenarioDef = getScenarioDefinition(state.scenario?.scenarioId);
  const objectiveSet = new Set(scenarioDef.victory.objectiveCityIds);
  const isTheater = scenarioDef.mode === 'theater_campaign';
  // Paint the selected label last so it can never be obscured by an adjacent city.
  const cities = Object.values(state.cities).sort((a,b) => Number(a.id === selected) - Number(b.id === selected));
  return <g>{cities.map(city => {
    const active = selected === city.id;
    const target = attackMode && strikeable.has(city.id);
    const isObjective = objectiveSet.has(city.id);
    const faction = FACTION_CLOTH[city.owner];
    const label = tLoc(city.name,lang);
    const show = isTheater || isObjective || active || hovered === city.id || target || city.isCapital || zoom >= 1.65 || regionalCities.has(city.id);
    const below = active || labelBelow.has(city.id);
    const textY = below ? 18 : -9;
    const people = active && onInspect ? [...getCityGenerals(state,city.id), ...getCityWanderingHeroes(state,city.id)].slice(0,3) : [];
    return <g key={city.id} transform={`translate(${city.x} ${city.y}) scale(${1/Math.sqrt(zoom)})`}>
      <g className="river-atlas-pin" tabIndex={0} role="button" aria-label={label} aria-pressed={active}
        onPointerEnter={e => e.pointerType === 'mouse' && onHover(city.id)} onPointerLeave={() => onHover(null)}
        onFocus={() => onHover(city.id)} onBlur={() => onHover(null)} onClick={() => onChoose(city.id)}
        onDoubleClick={event => { if (!attackMode) { event.stopPropagation(); onEnter?.(city.id); } }}
        onKeyDown={event => { if(event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onChoose(city.id, true); } }}>
        <title>{isObjective ? `★ ${label}` : label} · {faction.glyph}</title>
        <circle r={11} fill="transparent" />
        {isObjective && !active && !target && (
          <circle r={9.5} fill="#f4d06f" fillOpacity=".24" stroke="#b68020" strokeWidth="1.5" />
        )}
        {(active || target) && <circle r={9} fill="#fdf7d9" fillOpacity=".88" stroke={target ? '#9b3624' : '#224d41'} strokeWidth="1.6" strokeDasharray={target ? '3 2' : undefined} />}
        {city.isCapital || isObjective ? <path d="M0-6.5 6.5 0 0 6.5 -6.5 0Z" fill={faction.cloth} stroke={isObjective ? '#f7d87c' : '#fff6d9'} strokeWidth="1.6" /> :
          <circle r={active ? 5.25 : 4.0} fill={faction.cloth} stroke="#fff6d9" strokeWidth="1.4" />}
        {show && <text textAnchor="middle" y={textY} className={'river-atlas-label' + (active ? ' chosen' : '') + (city.isCapital || isObjective ? ' capital' : '')}>{isObjective ? `★ ${label}` : label}</text>}
      </g>
      {people.map((hero,i) => <g key={hero.id} transform={`translate(${(i-(people.length-1)/2)*16} -23)`}
        className="river-atlas-pin" role="button" tabIndex={0} aria-label={tLoc(hero.name,lang)}
        onClick={() => onInspect?.(hero.id)} onKeyDown={e => { if(e.key==='Enter' || e.key===' ') { e.preventDefault(); onInspect?.(hero.id); } }}>
        <title>{tLoc(hero.name,lang)}</title>
        <circle r="8.1" stroke="#ffefc9" strokeWidth="1.4" fill={faction.cloth} />
        <svg x="-6.8" y="-6.8" width="13.6" height="13.6" viewBox="0 0 16 16" style={{borderRadius:'50%',overflow:'hidden'}}>
          <image href={hero.portrait} width="16" height="16" preserveAspectRatio="xMidYMin slice" />
        </svg>
      </g>)}
    </g>;
  })}</g>;
}
