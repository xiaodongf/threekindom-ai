import { useEffect, useRef } from 'react';
import type { FactionId, Language } from '../../game/types.js';
import { FACTION_CLOTH } from '../../utils/factionPalette.js';
import { prefersReducedMotion } from '../../utils/motion.js';
import { useQualityTier } from '../../utils/quality.js';
import type { WarSceneConfig } from '../WarSceneModal.js';
import { FIRST_FLEET_SECONDS, SHORT_BATTLE_SECONDS } from './riverEncounter.js';
import './battle.css';

export const BATTLE_ART = '/art/river-ink/battle/';
const W = 1280,
  H = 720;

function path(ctx: CanvasRenderingContext2D, points: number[], color: string, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function banner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  faction: FactionId,
  t: number,
) {
  const { cloth, trim, glyph } = FACTION_CLOTH[faction];
  const flap = Math.sin(t * 5 + x * 0.03) * size * 0.045;
  path(ctx, [x, y - size * 0.05, x, y + size * 0.63], '#805b37', Math.max(1, size * 0.035));
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size, y + size * 0.15 + flap);
  ctx.lineTo(x + size * 0.73, y + size * 0.28 + flap);
  ctx.lineTo(x, y + size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  if (size >= 28) {
    ctx.fillStyle = '#fff0bd';
    ctx.font = `bold ${Math.round(size * 0.36)}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText(glyph, x + size * 0.27, y + size * 0.36);
  }
}

type Ship = { side: 0 | 1; main?: boolean; x: number; end: number; y: number; width: number };
const formation: Ship[] = [
  { side: 0, x: 90, end: 385, y: 310, width: 88 },
  { side: 1, x: 1090, end: 792, y: 323, width: 104 },
  { side: 1, x: 1260, end: 916, y: 357, width: 145 },
  { side: 0, x: 170, end: 553, y: 387, width: 162 },
  { side: 1, main: true, x: 1040, end: 483, y: 446, width: 313 },
  { side: 0, x: -95, end: 287, y: 474, width: 218 },
  { side: 1, x: 1382, end: 935, y: 510, width: 239 },
  { side: 0, main: true, x: 131, end: 775, y: 600, width: 423 },
];

type Sources = Map<string, HTMLImageElement>;
function riverPlate(scene: WarSceneConfig) {
  return scene.toCityId === 'jiangling' ? 'jiangling' : 'river';
}
function shipAsset(faction: FactionId, main: boolean) {
  return faction + (main ? '-flag' : '-escort');
}

function ship(
  ctx: CanvasRenderingContext2D,
  craft: Ship,
  faction: FactionId,
  progress: number,
  t: number,
  art: Sources,
) {
  const direction = craft.side === 0 ? 1 : -1;
  const width = craft.width;
  const image = art.get(shipAsset(faction, Boolean(craft.main)));
  const height =
    width * (image?.naturalHeight && image?.naturalWidth ? image.naturalHeight / image.naturalWidth : 0.39);
  const cx = craft.x + (craft.end - craft.x) * progress;
  const cy = craft.y + Math.sin(cx * 0.012 + t * 2.1) * width * 0.004;
  const left = cx - width / 2;
  const sx = (fraction: number) => left + width * (direction > 0 ? fraction : 1 - fraction);
  ctx.save();
  // Broken brushstrokes spread from the stern and fold back into the current.
  for (let i = 0; i < 43; i++) {
    const u = (i * 0.61803 + t * 0.42) % 1;
    const spread = Math.sin(i * 52.8) * (0.01 + u * 0.04);
    const x = sx(0.15 - u * 0.58);
    const y = cy + (spread + u * 0.023) * width;
    path(
      ctx,
      [x, y, x - direction * width * 0.036, y + width * 0.002, x - direction * width * 0.064, y],
      `rgba(225,242,217,${(0.14 + 0.52 * (1 - u)).toFixed(2)})`,
      Math.max(1, width * 0.005),
    );
  }
  if (image?.naturalWidth) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(direction, 1);
    ctx.drawImage(image, -width / 2, -height, width, height);
    ctx.restore();
  } else {
    ctx.fillStyle = '#785337';
    ctx.beginPath();
    ctx.moveTo(sx(0), cy - height * 0.28);
    ctx.lineTo(sx(1), cy - height * 0.35);
    ctx.lineTo(sx(0.86), cy);
    ctx.lineTo(sx(0.15), cy);
    ctx.closePath();
    ctx.fill();
  }
  const scale = craft.main ? 0.21 : 0.155;
  const staff = height * (craft.main ? 0.95 : 0.99);
  const top = cy - staff - width * 0.055;
  banner(ctx, sx(0.064), top, width * scale, faction, t);
  // Faction-colored hull pennons also identify ships at distances where glyphs are small.
  path(
    ctx,
    [sx(0.21), cy - height * 0.3, sx(0.76), cy - height * 0.3],
    FACTION_CLOTH[faction].cloth,
    Math.max(1, width * 0.007),
  );
  for (let i = 0; i < (craft.main ? 5 : 4); i++) {
    const x = sx(0.32 + i * 0.096);
    const y = cy - height * 0.157;
    const theta = (t * Math.PI * 2) / 1.4 + (craft.side ? Math.PI : 0) + i * 0.05;
    const bx = x + direction * width * (0.09 * Math.cos(theta) - 0.018);
    const by = y + width * (0.075 + 0.022 * Math.sin(theta));
    path(ctx, [x, y, bx, by], '#6d5138', Math.max(1.2, width * 0.006));
    path(ctx, [x, y, bx, by], '#c4a073', Math.max(0.6, width * 0.003));
    if (Math.sin(theta) > 0.55)
      path(ctx, [bx - width * 0.022, by + 1, bx, by, bx + width * 0.022, by + 1], '#d2e6db', 1.3);
  }
  for (let i = 0; i < 34; i++) {
    const u = (i / 34 + t * 0.011) % 1;
    const bow = Math.max(0, (u - 0.74) * 5.9);
    const x = sx(0.12 + u * 0.82),
      y = cy - width * 0.006 - width * bow * bow * 0.023 + Math.sin(u * 40 + t * 3) * 1.3;
    path(
      ctx,
      [x, y, x + direction * width * 0.017, y - 0.4, x + direction * width * 0.028, y + 0.5],
      i % 4 ? '#cde2d8' : '#f5f0cf',
      Math.max(0.8, width * 0.0034),
    );
  }
  ctx.restore();
}

function splash(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, size: number) {
  if (t < 0 || t > 1.1) return;
  ctx.save();
  ctx.strokeStyle = `rgba(225,246,221,${(1 - t / 1.1) * 0.88})`;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(x, y, 3 + size * t * 0.8, 1 + size * t * 0.13, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 64; i++) {
    const delay = ((i * 13) % 11) * 0.008;
    const u = t - delay;
    if (u <= 0) continue;
    const vx = Math.sin(i * 17.3) * size * (0.24 + (i % 5) * 0.17);
    const vy = -size * (0.57 + ((i * 43) % 35) / 25);
    const yy = vy * u + size * 2.6 * u * u;
    if (yy > 0) continue;
    path(
      ctx,
      [x + vx * u, y + yy, x + vx * (u + 0.012), y + yy + (vy + 5.2 * size * u) * 0.015],
      '#ecf3dc',
      i % 4 ? 1 : 2.1,
    );
  }
  ctx.restore();
}

function backdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  t: number,
  close: boolean,
) {
  if (!img?.naturalWidth) {
    const wash = ctx.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, '#c3dcda');
    wash.addColorStop(0.36, '#94bec1');
    wash.addColorStop(1, '#38829b');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  ctx.drawImage(img, 0, 0, W, H);
  // Refract only the river. The near railing and pennants stay anchored in the deck painting.
  for (let y = close ? 330 : 277; y < H; y += 8) {
    const strength = (y - 230) / H;
    const offset = Math.sin(y * 0.034 + t * 1.8) * strength * 3.2;
    const left = close ? Math.max(720, y * 1.05) : 0;
    const sy = (y / H) * img.naturalHeight,
      sx = (left / W) * img.naturalWidth;
    ctx.drawImage(
      img,
      sx,
      sy,
      img.naturalWidth - sx,
      (8 / H) * img.naturalHeight,
      left + offset,
      y,
      W - left,
      8.3,
    );
  }
}

export function RiverWarStage({
  scene,
  progress,
  long,
  lang,
  attackerFromRight,
}: {
  scene: WarSceneConfig;
  progress: number;
  long: boolean;
  lang: Language;
  attackerFromRight: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const images = useRef<Sources>(new Map());
  const tier = useQualityTier();
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const redraw = useRef<() => void>(() => {});
  const calm = prefersReducedMotion();
  const atJiangling = scene.toCityId === 'jiangling';
  const isHistoricPair =
    atJiangling &&
    [scene.attackerFaction, scene.defenderFaction].includes('shu') &&
    [scene.attackerFaction, scene.defenderFaction].includes('wu');
  const seconds = long ? FIRST_FLEET_SECONDS : SHORT_BATTLE_SECONDS;
  useEffect(() => {
    let mounted = true;
    images.current = new Map();
    const plate = riverPlate(scene);
    const names = new Set([
      plate,
      shipAsset(scene.attackerFaction, true),
      shipAsset(scene.attackerFaction, false),
      shipAsset(scene.defenderFaction, true),
      shipAsset(scene.defenderFaction, false),
    ]);
    if (isHistoricPair && long && !calm) names.add('deck');
    for (const name of names) {
      const image = new Image();
      image.onload = () => {
        if (mounted) redraw.current();
      };
      image.src = BATTLE_ART + name + '.webp';
      images.current.set(name, image);
    }
    const paint = () => {
      const canvas = ref.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      const p = Math.min(1, progressRef.current);
      const t = p * seconds;
      const at = calm ? 0 : t;
      const cut = long && t >= 5.25 && t < 7.625 && !calm;
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ctx.save();
      const zoom = calm ? 1 : cut ? 1.035 + 0.025 * Math.sin(t * 0.6) : 1 + p * 0.036;
      ctx.translate(W * (1 - zoom) * 0.5, H * (1 - zoom) * 0.5);
      ctx.scale(zoom, zoom);
      const actualDeck = cut && isHistoricPair && Boolean(images.current.get('deck')?.naturalWidth);
      backdrop(ctx, images.current.get(actualDeck ? 'deck' : plate), at, actualDeck);
      if (!actualDeck) {
        if (cut) {
          ctx.translate(-W * 0.18, -H * 0.2);
          ctx.scale(1.32, 1.32);
        }
        const course = calm ? (p < 0.48 ? 0.28 : 0.74) : p;
        for (const craft of formation)
          ship(
            ctx,
            craft,
            (craft.side === 1) === attackerFromRight ? scene.attackerFaction : scene.defenderFaction,
            course,
            at,
            images.current,
          );
      }
      if (!calm) {
        const first = long ? 6.18 : 2.12;
        for (const [x, y, delta, size] of [
          [827, 416, 0, 65],
          [1061, 452, 0.25, 88],
          [973, 560, 0.58, 110],
        ]) {
          splash(ctx, x, y, t - first - delta, size);
        }
      }
      ctx.restore();
    };
    redraw.current = paint;
    paint();
    return () => {
      mounted = false;
      redraw.current = () => {};
    };
  }, [scene, isHistoricPair, long, seconds, calm, tier, attackerFromRight]);
  useEffect(() => {
    redraw.current();
  }, [progress]);
  const t = progress * seconds;
  const labels =
    lang === 'zh'
      ? ['舰队接近', '战鼓传令', '首轮箭雨', '两军交错']
      : ['Fleets approach', 'Signal drums', 'Opening volley', 'Fleets meet'];
  const beats = long ? [3.8, 5.25, 7.625] : [0.45, 1.55, 2.9];
  const index = beats.filter((cue) => t >= cue).length;
  return (
    <div className="painted-fleet-stage" data-fleet-cut={long ? 'first' : 'short'} data-phase={index}>
      <canvas
        ref={ref}
        width={tier === 'low' ? 896 : W}
        height={tier === 'low' ? 504 : H}
        role="img"
        aria-label={lang === 'zh' ? '水上舰队交锋' : 'The fleets meet on the river'}
      />
      <span className="painted-fleet-phase">{labels[index]}</span>
    </div>
  );
}
