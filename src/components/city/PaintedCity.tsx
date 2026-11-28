import type { CSSProperties } from 'react';
import { FACTION_CLOTH } from '../../utils/factionPalette.js';
import type { DistrictLabel } from '../CityStage3D.js';
import { DISTRICT_ORDER, type CitySpec, type DistrictId } from './cityLayout.js';
import './paintedCity.css';

type Region = 'jiangling' | 'port' | 'mountain' | 'plains';
type Anchor = [number, number];
const districtAnchors: Record<Region, Record<DistrictId, Anchor>> = {
  jiangling: { hall: [49, 39], market: [61, 59], fields: [58, 93], barracks: [32, 56], walls: [16, 53] },
  port: { hall: [48, 25], market: [65, 56], fields: [48, 89], barracks: [29, 46], walls: [9, 43] },
  mountain: { hall: [55, 24], market: [72, 63], fields: [17, 89], barracks: [32, 53], walls: [9, 49] },
  plains: { hall: [60, 28], market: [67, 61], fields: [55, 87], barracks: [31, 48], walls: [11, 45] },
};

function regionOf(spec: CitySpec): Region {
  if (spec.id === 'jiangling') return 'jiangling';
  if (spec.terrain === 'mountain' || ['jiange', 'chencang', 'tongguan'].includes(spec.id)) return 'mountain';
  return spec.river ? 'port' : 'plains';
}

interface PaintedCityProps {
  spec: CitySpec;
  selected: DistrictId | null;
  labels: Record<DistrictId, DistrictLabel>;
  onSelect: (id: DistrictId) => void;
}

export function PaintedCity({spec, selected, labels, onSelect}: PaintedCityProps) {
  const region = regionOf(spec);
  const cloth = FACTION_CLOTH[spec.owner];
  const anchors = districtAnchors[region];
  const plate = '/art/river-ink/city/' + region;
  return <section className="river-city-stage" data-painted-scene="city" data-city={spec.id}
    data-region={region} data-season={spec.season} data-panel={selected ? 'open' : undefined}
    style={{'--city-owner': cloth.cloth} as CSSProperties}>
    <div className="river-city-landscape">
      <div className="river-city-artboard">
        <img className="river-city-painting" src={plate + '.webp'} srcSet={`${plate}-small.webp 900w, ${plate}.webp 1600w`} sizes="(max-width: 640px) 850px, 100vw" alt="" />
        <div className="river-city-banner" aria-hidden="true" style={{
          left: anchors.hall[0] + 6 + '%', top: anchors.hall[1] - 8 + '%',
        }}><span>{cloth.glyph}</span></div>
        <div className="river-city-districts">
          {DISTRICT_ORDER.map(id => <button type="button" key={id} className="river-city-district" data-district={id}
            style={{'--pin-x': anchors[id][0] + '%', '--pin-y': anchors[id][1] + '%'} as CSSProperties}
            aria-pressed={selected === id} aria-label={labels[id].title + ' · ' + labels[id].value}
            onClick={() => onSelect(id)}>
            <span className="river-city-seal" aria-hidden="true">{labels[id].seal}</span>
            <span className="river-city-label"><strong>{labels[id].title}</strong><small>{labels[id].value}</small></span>
          </button>)}
        </div>
      </div>
    </div>
  </section>;
}
