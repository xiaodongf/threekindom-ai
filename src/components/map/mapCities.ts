import { cityTier } from '../../game/cityAspects.js';
import * as THREE from 'three';
import type { City } from '../../game/types.js';
import { cityLayoutOf, citySpecOf, inRect, type Rect } from '../city/cityLayout.js';
import {
  createCityBuildKit,
  frameToWorld,
  hashString,
  ridgeHalfOf,
  seeded,
  type CityKit as BuildKit,
} from '../city/cityParts.js';
import type { DisposeBag } from '../duel/duelGeometry3D.js';
import { cityModelHalf } from './cityFootprint.js';
import { FACTION_PIGMENT } from './mapTerrain.js';

/**
 * Cities are miniatures on the campaign table, made from the same parts and to the same plan as
 * the city the player enters: battered rampart with its parapet, gatehouses with towers, the
 * hall compound to the north, the avenue from the south gate, wards of tiled houses, the market
 * and the barracks. The plan is drawn at the close-up's scale and shrunk onto the map, with the
 * heights raised so the walls and roofs still read from above. A city grows through five tiers
 * with its prosperity; walls rise and gain towers with its defence; the hall's roofs and the
 * banners carry the owner's pigment.
 */
export interface CityKit {
  build(city: City): THREE.Group;
  /** Soft contact shadow that grounds a model on the painted terrain. */
  blob(radius: number): THREE.Mesh;
  hit(radius: number): THREE.Mesh;
}

export { cityTier };

/** Changes whenever the model has to be rebuilt. */
export function citySignature(city: City): string {
  return `${city.owner}:${cityTier(city)}:${Math.round(city.defense)}:${city.isCapital ? 1 : 0}`;
}

/** The tallest point of each city's last-built model, in model units. */
const modelTops = new Map<string, number>();

/** Where a city's plaque sits, for a model drawn at scale 1.35. */
export function cityLabelHeight(city: City): number {
  // High enough that, seen from above, the plaque stands clear of the city's north wall
  const clear = 2.1 + cityTier(city) * 0.56 + (city.isCapital ? 0.6 : 0);
  const top = modelTops.get(city.id);
  return top === undefined ? clear : Math.max(clear, (top + 0.3) * 1.35);
}

/** How much taller than true the miniature is drawn, so walls and roofs read from above. */
const RISE = 1.55;
/** The town's terrace stands this far proud of the ground, in close-up units. */
const TERRACE_TOP = 0.7;

// The close-up's palette, with the walls a step lighter: the map's sun comes from the north-west,
// so the faces the camera sees are in shade, and the walls must still stand out from the town floor
const C = {
  rammed: 0xcdb68a,
  brick: 0xaaa69c,
  walk: 0x8d826b,
  floor: 0x6c604b,
  plaster: 0xd8ccb2,
  plasterDim: 0xbdaf93,
  mudWall: 0xa48f68,
  timber: 0x4a2c1e,
  lacquer: 0x7e2a1e,
  tile: 0x454a4e,
  thatch: 0x9d8a58,
  stone: 0x8e887a,
  pavement: 0xa39b88,
  packed: 0x8a7a5c,
  road: 0xa3916c,
  drill: 0xab9972,
  wood: 0x6b5236,
  gold: 0xc9a04a,
  dark: 0x15120e,
  leaf: 0x3b5532,
};
const HOUSE_TILES = [0x4b4f52, 0x57524b, 0x44494c, 0x514e49];
const CLOTH = [0x8f3a2c, 0xa3823a, 0x3f5a6c, 0x6c4a34, 0x7a6a3a, 0x4a6650];

const mixHex = (a: number, b: number, t: number) =>
  new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

/** A timber hall: lacquered frame, plaster panels, tiled roof with its ridge. Returns its height. */
function hallBlock(
  kit: BuildKit,
  parent: THREE.Object3D,
  o: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    roofH: number;
    roof: THREE.Material;
    rot?: number;
    base?: number;
    double?: boolean;
    lift?: number;
    crest?: THREE.Material;
    /** Full-facet roofs; only the main hall is big enough on the map to need them */
    fine?: boolean;
  }
): number {
  const f = kit.frame(parent, o.x, o.z, o.rot ?? 0);
  const y0 = o.base ?? 0;
  const lacquer = kit.paint(C.lacquer);
  const plaster = kit.paint(C.plaster);
  const crest = o.crest ?? kit.paint(C.tile);
  const lift = o.lift ?? 0.5;
  const coarse = !o.fine;
  const storey = (w: number, d: number, h: number, y: number) => {
    kit.box(f, lacquer, w, h, d, 0, y, 0);
    kit.box(f, plaster, w * 0.84, h * 0.5, d + 0.08, 0, y + h * 0.3, 0);
  };
  const cap = (w: number, d: number, h: number, y: number) => {
    kit.roof(f, o.roof, w, d, h, 0, y, 0, 0, { lift, coarse });
    const half = ridgeHalfOf(w, d);
    kit.box(f, crest, half * 2 + 0.6, 0.45, 0.45, 0, y + h - 0.15, 0);
    for (const s of [-1, 1]) kit.box(f, crest, 0.4, 0.8, 0.4, s * (half + 0.2), y + h - 0.15, 0);
  };
  storey(o.w, o.d, o.h, y0);
  let y = y0 + o.h;
  if (o.double) {
    kit.roof(f, o.roof, o.w + 3.8, o.d + 3.8, o.roofH * 0.5, 0, y, 0, 0, { lift, ridge: 0.8, coarse });
    const w2 = o.w * 0.8;
    const d2 = o.d * 0.74;
    y += o.roofH * 0.26;
    storey(w2, d2, 1.9, y);
    y += 1.9;
    cap(w2 + 3.2, d2 + 3.2, o.roofH, y);
  } else {
    cap(o.w + 3.2, o.d + 3.2, o.roofH, y);
  }
  return y + o.roofH;
}

export function createCityKit(bag: DisposeBag): CityKit {
  const kit = createCityBuildKit(bag);

  const build = (city: City): THREE.Group => {
    // Only the plan matters here: season, river and look do not change the walls or the wards
    const spec = citySpecOf(city, 'spring', false, false);
    const L = cityLayoutOf(spec);
    const H = L.half;
    const { wallH, wallT } = L;
    const tier = spec.tier;
    const def = spec.defense;
    const pigment = FACTION_PIGMENT[city.owner];
    const rnd = seeded(hashString(city.id));
    const town = new THREE.Group();
    let top = 0;

    const officialRoof = kit.paint(mixHex(C.tile, pigment, 0.36), 'roof');
    const palaceRoof = kit.paint(mixHex(C.tile, pigment, 0.58), 'roof');
    const banner = kit.paint(pigment);
    const timber = kit.paint(C.timber);
    const dark = kit.paint(C.dark);
    const wallMat = kit.paint(def >= 5 ? C.brick : C.rammed, 'wall');
    const walkMat = kit.paint(C.walk, 'wall');
    const stone = kit.paint(C.stone, 'wall');
    const roadMat = kit.paint(C.road);

    /** A pole with a banner flying east from its head, in town coordinates. */
    const pennant = (x: number, y: number, z: number, h: number, size: number) => {
      kit.box(town, timber, 0.5, h, 0.5, x, y, z);
      kit.box(town, banner, size, size * 0.62, 0.25, x + size / 2 + 0.2, y + h - size * 0.62 - 0.3, z);
    };

    // The terrace the town stands on; its sides run down into the levelled ground
    const terrace = L.outer + 3.5;
    kit.box(town, kit.paint(C.packed), terrace * 2, 7, terrace * 2, 0, -7, 0);
    kit.box(town, kit.paint(C.floor), H * 2, 0.06, H * 2, 0, 0, 0);

    // =========================================================== walls and gates
    const span = L.outer * 2;
    const wallCentre = H + wallT / 2;
    const merlons = (f: THREE.Object3D, x0: number, x1: number, y: number, z: number) => {
      const n = Math.max(1, Math.floor((x1 - x0) / 2.6));
      for (let i = 0; i < n; i++) kit.box(f, wallMat, 1.5, 1.2, 0.7, x0 + ((i + 0.5) * (x1 - x0)) / n, y, z);
    };
    const run = (f: THREE.Object3D, x0: number, x1: number) => {
      const len = x1 - x0;
      const cx = (x0 + x1) / 2;
      kit.batter(f, wallMat, len, wallH, wallT, cx, 0, 0);
      kit.box(f, walkMat, len, 0.22, wallT * 0.8, cx, wallH, 0);
      if (def >= 2) merlons(f, x0, x1, wallH + 0.22, wallT * 0.4 - 0.35);
      else kit.box(f, wallMat, len, 0.7, 0.5, cx, wallH + 0.22, wallT * 0.4 - 0.25);
      if (def >= 4) {
        // Towers standing out from the face
        const count = Math.floor(len / 22);
        for (let j = 0; j < count; j++) {
          const x = x0 + ((j + 1) * len) / (count + 1);
          const z = wallT * 0.5 + 1.4;
          kit.batter(f, wallMat, 5.6, wallH + 0.6, 3.8, x, 0, z);
          kit.box(f, walkMat, 5.4, 0.22, 3.2, x, wallH + 0.6, z);
          merlons(f, x - 2.7, x + 2.7, wallH + 0.82, z + 1.3);
        }
      }
    };
    const side = (name: 's' | 'n' | 'e' | 'w', x: number, z: number, rot: number) => {
      const f = kit.frame(town, x, z, rot);
      if (!L.gates[name]) {
        run(f, -span / 2, span / 2);
        return;
      }
      const main = name === 's';
      const gw = main ? 12 : 9.6;
      const gd = wallT + 2.8;
      const gh = wallH + 1.7;
      run(f, -span / 2, -gw / 2 + 0.3);
      run(f, gw / 2 - 0.3, span / 2);
      // The gatehouse, pierced by the gateway, and the tower over it
      kit.batter(f, wallMat, gw, gh, gd, 0, 0, 0);
      kit.box(f, walkMat, gw - 0.5, 0.25, gd * 0.8, 0, gh, 0);
      merlons(f, -gw / 2 + 0.3, gw / 2 - 0.3, gh + 0.25, gd * 0.4 - 0.35);
      const dw = main ? 4.6 : 3.6;
      const dh = Math.min(5.4, gh * 0.64);
      kit.box(f, dark, dw, dh, gd + 0.24, 0, 0, 0);
      kit.box(f, stone, dw + 1.4, 0.6, gd + 0.4, 0, dh, 0);
      const storeys = main
        ? def >= 4 || spec.capital ? 2 : def >= 2 ? 1 : 0
        : def >= 5 ? 2 : def >= 3 ? 1 : 0;
      let y = gh + 0.25;
      if (storeys === 0) {
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) kit.box(f, timber, 0.4, 2.4, 0.4, sx * (gw * 0.36), y, sz * (gd * 0.24));
        }
        kit.roof(f, kit.paint(C.thatch), gw * 0.9, gd * 0.9, 1.6, 0, y + 2.4, 0, 0, { lift: 0.1, coarse: true });
        y += 4;
      } else {
        y = hallBlock(kit, f, {
          x: 0,
          z: 0,
          w: gw * 0.74,
          d: gd * 0.5,
          h: 3.1,
          roofH: 2.5,
          roof: officialRoof,
          base: y,
          double: storeys === 2,
        });
      }
      top = Math.max(top, y);
      // The road out across the terrace
      kit.box(f, roadMat, 5.4, 0.1, terrace - L.outer + 0.5, 0, 0, wallT / 2 + (terrace - L.outer) / 2 + 0.2);
      if (main) {
        for (const s of [-1, 1]) {
          const p = frameToWorld(f, s * (gw / 2 - 0.8), 0, gd * 0.3);
          pennant(p.x, gh, p.z, 7.5, 4.2);
        }
      }
    };
    side('s', 0, wallCentre, 0);
    side('n', 0, -wallCentre, Math.PI);
    side('e', wallCentre, 0, Math.PI / 2);
    side('w', -wallCentre, 0, -Math.PI / 2);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = sx * wallCentre;
        const z = sz * wallCentre;
        if (def >= 3) {
          const size = wallT + 3;
          const th = wallH + 1.4;
          kit.box(town, wallMat, size, th, size, x, 0, z);
          kit.box(town, walkMat, size + 0.3, 0.22, size + 0.3, x, th, z);
          kit.box(town, kit.paint(C.lacquer), 3.6, 2.4, 3.6, x, th + 0.22, z);
          kit.roof(town, officialRoof, 6.6, 6.6, 2.6, x, th + 2.62, z, 0, { ridge: 0.06, lift: 0.5, coarse: true });
        } else {
          kit.box(town, wallMat, wallT + 0.8, wallH + 0.4, wallT + 0.8, x, 0, z);
        }
      }
    }

    // =========================================================== streets
    // The cross street meets the east and west gates; the avenue runs from the south gate to the hall
    const paved = tier >= 3;
    const street = paved ? kit.paint(C.pavement) : roadMat;
    const cw = Math.max(26, Math.min(56, H * 0.95));
    const cd = Math.max(21, Math.min(42, H * 0.7));
    const hz = -H * 0.44;
    const hallFront = hz + cd / 2;
    const hallBack = hz - cd / 2;
    kit.box(town, street, 6, 0.1, H - hallFront, 0, 0, (H + hallFront) / 2);
    kit.box(town, street, H * 2, 0.1, 5, 0, 0, 0);
    if (L.gates.n) kit.box(town, street, 4.6, 0.1, hallBack + H, 0, 0, (hallBack - H) / 2);

    // =========================================================== the hall
    {
      const f = kit.frame(town, 0, hz, 0);
      const plaster = kit.paint(C.plaster);
      const cap = kit.paint(C.tile, 'roof');
      const fence = (x: number, z: number, w: number, d: number) => {
        kit.box(f, plaster, w, 2.6, d, x, 0, z);
        kit.box(f, cap, w + 0.6, 0.4, d + 0.6, x, 2.6, z);
      };
      fence(0, -cd / 2, cw, 0.6);
      fence(-cw / 2, 0, 0.6, cd);
      fence(cw / 2, 0, 0.6, cd);
      fence(-(cw / 4 + 1.8), cd / 2, cw / 2 - 3.6, 0.6);
      fence(cw / 4 + 1.8, cd / 2, cw / 2 - 3.6, 0.6);
      hallBlock(kit, f, { x: 0, z: cd / 2, w: 6, d: 2.8, h: 3, roofH: 2.1, roof: officialRoof });
      kit.box(f, kit.paint(C.pavement), cw - 1, 0.12, cd - 1, 0, 0, 0);

      const mw = Math.min(cw - 11, 12 + tier * 1.7 + (spec.capital ? 4 : 0));
      const md = mw * 0.5;
      const mz = -cd * 0.14;
      const th = spec.capital ? 2.2 : 1.2;
      kit.box(f, kit.paint(C.stone), mw + 5.4, th, md + 5.4, 0, 0, mz);
      kit.box(f, kit.paint(C.stone), 4.6, th * 0.5, 1.8, 0, 0, mz + md / 2 + 3.5);
      if (spec.capital) kit.box(f, kit.paint(C.stone), mw + 9, 0.8, md + 9, 0, 0, mz);
      const hallTop = hallBlock(kit, f, {
        x: 0,
        z: mz,
        w: mw,
        d: md,
        h: spec.capital ? 4.4 : 3.6,
        roofH: spec.capital ? 4.2 : 3.5,
        roof: palaceRoof,
        base: th,
        double: tier >= 4 || spec.capital,
        lift: 0.7,
        crest: spec.capital ? kit.paint(C.gold, 'metal') : undefined,
        fine: true,
      });
      top = Math.max(top, hallTop);
      if (tier >= 2) {
        for (const s of [-1, 1]) {
          hallBlock(kit, f, {
            x: s * (cw / 2 - 4.2),
            z: cd * 0.14,
            w: Math.min(9.5, cd * 0.38),
            d: 4,
            h: 2.7,
            roofH: 2.1,
            roof: officialRoof,
            rot: Math.PI / 2,
          });
        }
      }
      if (tier >= 3) {
        hallBlock(kit, f, { x: 0, z: -cd / 2 + 3.8, w: mw * 0.7, d: 3.8, h: 2.7, roofH: 2.2, roof: officialRoof });
      }
      if (spec.capital) {
        for (const s of [-1, 1]) {
          kit.box(f, kit.paint(C.stone, 'wall'), 2.8, 7, 2.8, s * 7.8, 0, cd / 2 + 3.2);
          kit.box(f, kit.paint(C.lacquer), 2.3, 1.8, 2.3, s * 7.8, 7, cd / 2 + 3.2);
          kit.roof(f, officialRoof, 4.6, 4.6, 1.8, s * 7.8, 8.8, cd / 2 + 3.2, 0, { ridge: 0.06, lift: 0.4, coarse: true });
        }
      }
      for (const s of [-1, 1]) {
        const p = frameToWorld(f, s * (mw / 2 + 2), 0, mz + md / 2 + 2.6);
        pennant(p.x, 0, p.z, 9, 4.6);
      }
    }

    // =========================================================== homes, granaries and trees
    const tree = (x: number, z: number, s: number) => {
      kit.cyl(town, kit.paint(C.wood), 0.35 * s, 0.45 * s, 1.4 * s, x, 0, z);
      kit.cyl(town, kit.paint(C.leaf), 0, 2.3 * s, 4.6 * s, x, 1.1 * s, z);
    };
    const houses = (rect: Rect, skip: Rect[] = []) => {
      const density = [0.55, 0.66, 0.78, 0.88, 0.95][tier - 1];
      const wealth = 0.25 + tier * 0.15;
      const cellW = 6.8;
      const cellD = 6.1;
      const cols = Math.floor((rect.x1 - rect.x0) / cellW);
      const rows = Math.floor((rect.z1 - rect.z0) / cellD);
      if (cols < 1 || rows < 1) return;
      const padX = (rect.x1 - rect.x0 - cols * cellW) / 2;
      const padZ = (rect.z1 - rect.z0 - rows * cellD) / 2;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const x = rect.x0 + padX + (c + 0.5) * cellW + (rnd() - 0.5) * 1.2;
          const z = rect.z0 + padZ + (r + 0.5) * cellD + (rnd() - 0.5) * 1.0;
          if (skip.some((s) => inRect(s, x, z, 3))) continue;
          if (rnd() > density) {
            if (rnd() < 0.3) tree(x, z, 0.85 + rnd() * 0.4);
            continue;
          }
          const poor = rnd() > wealth;
          const w = 3.9 + rnd() * 1.6;
          const d = 3.0 + rnd() * 0.9;
          const h = 2.0 + rnd() * 0.5;
          const f = kit.frame(town, x, z, rnd() < 0.75 ? 0 : Math.PI / 2);
          kit.box(f, kit.paint(poor ? C.mudWall : rnd() < 0.5 ? C.plaster : C.plasterDim), w, h, d, 0, 0, 0);
          if (poor) {
            kit.roof(f, kit.paint(C.thatch), w + 1.2, d + 1.3, 1.6, 0, h, 0, 0, { ridge: 0.72, lift: 0.04, coarse: true });
          } else {
            kit.box(f, timber, w + 0.1, 0.22, d + 0.1, 0, h - 0.22, 0);
            const tile = HOUSE_TILES[Math.floor(rnd() * HOUSE_TILES.length)];
            kit.roof(f, kit.paint(tile, 'roof'), w + 1.3, d + 1.4, 1.5, 0, h, 0, 0, { ridge: 0.78, lift: 0.22, coarse: true });
          }
        }
      }
    };
    const granaries = Math.min(1 + spec.farming, 6);
    const granaryRect: Rect = {
      x0: cw / 2 + 6,
      x1: cw / 2 + 6 + Math.ceil(granaries / 2) * 5,
      z0: hz - 5,
      z1: hz + 5,
    };
    for (let i = 0; i < granaries; i++) {
      const x = granaryRect.x0 + 2.5 + Math.floor(i / 2) * 5;
      const z = hz + (i % 2 === 0 ? -2.5 : 2.5);
      kit.cyl(town, kit.paint(C.stone), 2, 2, 0.5, x, 0, z);
      kit.cyl(town, kit.paint(C.mudWall), 1.8, 1.7, 3, x, 0.5, z);
      kit.cyl(town, kit.paint(C.thatch), 0, 2.4, 2, x, 3.5, z);
    }
    houses({ x0: -H + 2.5, x1: -cw / 2 - 2.5, z0: -H + 2.5, z1: -3.6 });
    houses({ x0: cw / 2 + 2.5, x1: H - 2.5, z0: -H + 2.5, z1: -3.6 }, [granaryRect]);
    if (hallBack - 2.5 - (-H + 2.5) >= 6) {
      houses({ x0: -cw / 2, x1: L.gates.n ? -3.6 : cw / 2, z0: -H + 2.5, z1: hallBack - 2.5 });
      if (L.gates.n) houses({ x0: 3.6, x1: cw / 2, z0: -H + 2.5, z1: hallBack - 2.5 });
    }

    // =========================================================== the market, south-east
    {
      const r: Rect = { x0: 4.4, x1: H - 2.5, z0: 3.6, z1: H - 2.5 };
      const w = r.x1 - r.x0;
      const d = Math.min(r.z1 - r.z0, 12 + spec.trade * 5);
      const cx = (r.x0 + r.x1) / 2;
      kit.box(town, paved ? kit.paint(C.pavement) : roadMat, w - 1, 0.12, d - 1, cx, 0, r.z0 + d / 2);
      const shop = (x: number, z: number, len: number, rot: number) => {
        const f = kit.frame(town, x, z, rot);
        kit.box(f, kit.paint(C.plasterDim), len, 2.5, 3.8, 0, 0, 0);
        kit.box(f, timber, len + 0.1, 0.22, 3.9, 0, 2.3, 0);
        kit.roof(f, kit.paint(HOUSE_TILES[Math.floor(rnd() * 4)], 'roof'), len + 1.3, 5.2, 1.6, 0, 2.5, 0, 0, {
          ridge: 0.86,
          lift: 0.2,
          coarse: true,
        });
        kit.box(f, kit.paint(CLOTH[Math.floor(rnd() * CLOTH.length)]), len * 0.8, 0.12, 1.6, 0, 1.9, 2.6);
      };
      if (spec.trade >= 2) {
        const n = Math.max(1, Math.floor((w - 3) / 9));
        for (let i = 0; i < n; i++) shop(r.x0 + 1.5 + ((i + 0.5) * (w - 3)) / n, r.z0 + 2.4, (w - 3) / n - 1, 0);
      }
      if (spec.trade >= 3 && d > 14) {
        const n = Math.max(1, Math.floor((d - 8) / 9));
        for (let i = 0; i < n; i++) {
          shop(r.x1 - 2.4, r.z0 + 6.5 + ((i + 0.5) * (d - 8)) / n, (d - 8) / n - 1, -Math.PI / 2);
        }
      }
      // Stalls under coloured awnings fill the square as trade grows
      const stalls = spec.trade * 3;
      for (let i = 0; i < stalls; i++) {
        const sx = r.x0 + 4 + rnd() * Math.max(1, w - 12);
        const sz = r.z0 + 7.5 + rnd() * Math.max(1, d - 12);
        const f = kit.frame(town, sx, sz, rnd() < 0.5 ? 0 : Math.PI / 2);
        kit.box(f, kit.paint(C.wood), 2.6, 1.2, 1.4, 0, 0, 0);
        kit.roof(f, kit.paint(CLOTH[Math.floor(rnd() * CLOTH.length)]), 3.6, 2.8, 1, 0, 1.6, 0, 0, {
          ridge: 0.7,
          lift: 0.02,
          coarse: true,
        });
      }
      houses({ x0: r.x0, x1: r.x1, z0: r.z0 + d + 0.5, z1: r.z1 });
    }

    // =========================================================== the barracks, south-west
    {
      const r: Rect = { x0: -H + 2.5, x1: -4.4, z0: 3.6, z1: H - 2.5 };
      const w = r.x1 - r.x0;
      const d = r.z1 - r.z0;
      const cx = (r.x0 + r.x1) / 2;
      const cz = (r.z0 + r.z1) / 2;
      const post = kit.paint(C.wood);
      kit.box(town, post, w, 1.8, 0.4, cx, 0, r.z0);
      kit.box(town, post, w, 1.8, 0.4, cx, 0, r.z1);
      kit.box(town, post, 0.4, 1.8, d, r.x0, 0, cz);
      kit.box(town, post, 0.4, 1.8, d / 2 - 2.6, r.x1, 0, r.z0 + (d / 2 - 2.6) / 2);
      kit.box(town, post, 0.4, 1.8, d / 2 - 2.6, r.x1, 0, r.z1 - (d / 2 - 2.6) / 2);
      const rowDepth = 5.6;
      const blocks = Math.max(1, Math.min(Math.floor((d - 2) / rowDepth), Math.ceil(city.troops / 6000)));
      const blockW = Math.min(11, w * 0.38);
      for (let i = 0; i < blocks; i++) {
        const f = kit.frame(town, r.x0 + 1.8 + blockW / 2, r.z0 + 3.2 + i * rowDepth, 0);
        kit.box(f, kit.paint(C.mudWall), blockW, 2.3, 3.8, 0, 0, 0);
        kit.box(f, timber, blockW + 0.1, 0.22, 3.9, 0, 2.1, 0);
        kit.roof(f, kit.paint(0x3a3936, 'roof'), blockW + 1.2, 5.2, 1.5, 0, 2.3, 0, 0, { ridge: 0.88, lift: 0.12, coarse: true });
      }
      // The drill ground beside them; homes fill the ward south of it
      const g0 = r.x0 + blockW + 4.6;
      const gd = Math.min(d - 7, 10 + blocks * 3.5);
      if (r.x1 - 1.8 - g0 > 3) {
        kit.box(town, kit.paint(C.drill), r.x1 - 1.8 - g0, 0.12, gd, (g0 + r.x1 - 1.8) / 2, 0, r.z0 + 1.8 + gd / 2);
      }
      houses({ x0: g0 - 1, x1: r.x1 - 1, z0: r.z0 + gd + 3, z1: r.z1 - 0.5 });
    }

    kit.finish(town);
    const k = cityModelHalf(city) / L.outer;
    town.scale.set(k, k * RISE, k);
    town.position.y = TERRACE_TOP * k * RISE;
    modelTops.set(city.id, (top + TERRACE_TOP) * k * RISE);
    const g = new THREE.Group();
    g.add(town);
    return g;
  };

  // --- shared helpers for markers under and around a city
  const blobCanvas = document.createElement('canvas');
  blobCanvas.width = 64;
  blobCanvas.height = 64;
  const bctx = blobCanvas.getContext('2d')!;
  const grad = bctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.5)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = grad;
  bctx.fillRect(0, 0, 64, 64);
  const blobTex = bag.add(new THREE.CanvasTexture(blobCanvas));
  const blobMat = bag.add(
    new THREE.MeshBasicMaterial({
      map: blobTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const unitPlane = bag.add(new THREE.PlaneGeometry(1, 1));
  unitPlane.rotateX(-Math.PI / 2);

  const blob = (radius: number) => {
    const m = new THREE.Mesh(unitPlane, blobMat);
    m.scale.set(radius * 2, 1, radius * 2);
    m.renderOrder = 1;
    return m;
  };

  const hitGeo = bag.add(new THREE.CylinderGeometry(1, 1, 3.4, 10));
  const hitMat = bag.add(new THREE.MeshBasicMaterial({ visible: false }));
  const hit = (radius: number) => {
    const m = new THREE.Mesh(hitGeo, hitMat);
    m.scale.set(radius, 1, radius);
    return m;
  };

  return { build, blob, hit };
}
