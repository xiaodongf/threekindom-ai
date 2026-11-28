import { memo, type CSSProperties } from 'react';
import type { GridCoord, TacticalTile, TacticalUnit } from '../../game/tacticalTypes.js';
import type { Language } from '../../game/types.js';
import { tLoc } from '../../i18n/translations.js';
import { FACTION_CLOTH } from '../../utils/factionPalette.js';
import { Art } from '../ui/Art.js';
import { tacticalPortrait } from './UnitToken.js';

const COLUMNS = 'ABCDEFGH';

export const tileAddress = (row: number, col: number) => `${COLUMNS[col]}${row + 1}`;

export function RiverBoardAxes() {
  return (
    <div className="river-board-axes" aria-hidden="true">
      <div>{[...COLUMNS].map((letter) => <span key={letter}>{letter}</span>)}</div>
      <div>{[...COLUMNS].map((letter, index) => <span key={letter}>{index + 1}</span>)}</div>
    </div>
  );
}

const onRiver = (tile?: TacticalTile) =>
  tile?.type === 'water' || tile?.type === 'bridge' || tile?.type === 'ford';

export const RiverBoardTerrain = memo(function RiverBoardTerrain({ grid }: { grid: TacticalTile[][] }) {
  return (
    <div className="river-board-terrain" aria-hidden="true">
      {grid.flatMap((row) => row.map((tile) => {
        const { row: r, col: c, type } = tile;
        const breached = type === 'gate' && (tile.gateHp ?? 0) === 0;
        const art = breached ? 'plains' : type;
        // The reviewed bridge crosses a north–south river. Turn it for east–west channels.
        const across = (type === 'bridge' || type === 'ford') &&
          (onRiver(grid[r][c - 1]) || onRiver(grid[r][c + 1])) &&
          !onRiver(grid[r - 1]?.[c]) && !onRiver(grid[r + 1]?.[c]);
        return (
          <i key={tileAddress(r, c)} data-terrain={art} className={across ? 'river-crosswise' : undefined}
            style={{ backgroundImage: `url(/art/river-ink/tactical/${art}.webp)` }} />
        );
      }))}
    </div>
  );
});

export function MoveRoute({ route }: { route: GridCoord[] }) {
  const last = route[route.length - 1];
  const points = route.map(({ row, col }) => `${col + .5},${row + .5}`).join(' ');
  return (
    <svg className="river-move-route" viewBox="0 0 8 8" aria-hidden="true">
      <polyline points={points} fill="none" stroke="#fff5d9" strokeWidth=".082" strokeLinejoin="round" />
      <polyline points={points} fill="none" stroke="#204e48" strokeWidth=".044" strokeDasharray=".1 .065" strokeLinejoin="round" />
      <circle cx={last.col + .5} cy={last.row + .5} r=".112" fill="#fff5d9" stroke="#204e48" strokeWidth=".034" />
      <circle cx={last.col + .5} cy={last.row + .5} r=".041" fill="#204e48" />
    </svg>
  );
}

export function RiverUnitSummary({ unit, lang, faction, unitClass, move, range }: {
  unit: TacticalUnit;
  lang: Language;
  faction: string;
  unitClass: string;
  move: number;
  range: number;
}) {
  return (
    <div className="river-unit-summary">
      <div className="river-unit-heading">
        <span>{lang === 'zh' ? '所选部队' : 'Selected unit'}</span>
        <span>{tileAddress(unit.row, unit.col)}</span>
      </div>
      <div className="river-unit-portrait" style={{ '--cloth': FACTION_CLOTH[unit.faction].cloth } as CSSProperties}>
        <Art src={tacticalPortrait(unit, true)} alt="" />
        <div>
          <span className="river-unit-faction">{faction} · {unit.side === 'attacker'
            ? (lang === 'zh' ? '攻方' : 'Attacker') : (lang === 'zh' ? '守方' : 'Defender')}</span>
          <div><h3>{tLoc(unit.name, lang)}</h3><p>{unitClass}</p></div>
        </div>
      </div>
      <dl className="river-unit-facts">
        <div><dt>{lang === 'zh' ? '兵力' : 'Troops'}</dt><dd title={`${unit.troops} / ${unit.maxTroops}`}>{unit.troops.toLocaleString()}</dd></div>
        <div><dt>{lang === 'zh' ? '士气' : 'Morale'}</dt><dd>{unit.morale}%</dd></div>
        <div><dt>{lang === 'zh' ? '移动' : 'Move'}</dt><dd>{move}</dd></div>
        <div><dt>{lang === 'zh' ? '射程' : 'Range'}</dt><dd>{range}</dd></div>
      </dl>
      <p className="river-unit-attributes">{lang === 'zh' ? '武' : 'WAR'} {unit.war} · {lang === 'zh' ? '智' : 'INT'} {unit.intellect} · {lang === 'zh' ? '统' : 'CMD'} {unit.command}</p>
    </div>
  );
}
