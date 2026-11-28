import type { General, TerrainType } from '../../game/types.js';
import type { RiderFrameState, SampledDuelFrame } from '../duel/duelTypes.js';
import { FACTION_CLOTH } from '../../utils/factionPalette.js';

const root = '/art/river-ink/battle/';
const sheets: Record<string, string> = { guanyu: 'guan', chengpu: 'cheng' };
export const hasPaintedRider = (hero: General) => Boolean(sheets[hero.id]);

/** The two reviewed riders have individual animated cels. The lightweight fallback
 * for other officers uses their own painted portrait and faction seal. */
export function makePaintedDuel(
  canvas: HTMLCanvasElement,
  attacker: General,
  defender: General,
  terrain: TerrainType,
  night: boolean,
  calm: boolean,
  cityId?: string,
) {
  const ctx = canvas.getContext('2d');
  const images = new Map<string, HTMLImageElement>();
  const load = (key: string, url: string) => {
    const im = new Image();
    im.src = url;
    images.set(key, im);
  };
  const field = night
    ? '/art/bg_night_raid.jpg'
    : terrain === 'mountain'
      ? '/art/bg_mountain_pass.jpg'
      : cityId === 'jiangling'
        ? root + 'field.webp'
        : terrain === 'river'
          ? root + 'riverbank.webp'
          : '/art/bg_plains_siege.jpg';
  load('field', field);
  for (const hero of [attacker, defender])
    load(hero.id, hasPaintedRider(hero) ? root + sheets[hero.id] + '.webp' : hero.portrait);
  const width = 1008,
    height = 480;
  function rider(hero: General, frame: RiderFrameState, side: -1 | 1, t: number) {
    if (!ctx) return;
    const x = calm ? width * 0.5 + side * width * 0.245 : width * 0.5 + frame.x * 76;
    const y = height * 0.89 + frame.z * 8 + (side === 1 ? -9 : 0);
    const im = images.get(hero.id);
    const main = FACTION_CLOTH[hero.faction];
    ctx.save();
    ctx.fillStyle = 'rgba(79,65,47,.26)';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 88, 10, 0, 0, 2 * Math.PI);
    ctx.fill();
    if (im?.naturalWidth && hasPaintedRider(hero)) {
      const cellW = im.naturalWidth / 4,
        cellH = im.naturalHeight / 2;
      let pose = 0;
      if (!calm) {
        if (frame.gait === 'gallop' || frame.gait === 'trot') pose = 1 + (Math.floor(t * 11.4) % 5);
        if (
          frame.gait === 'rear' ||
          frame.pose.startsWith('slash') ||
          frame.pose === 'thrust' ||
          frame.pose === 'victory_raise'
        )
          pose = 6;
        if (frame.pose === 'guard_parry' || frame.pose === 'stagger_hit' || frame.pose === 'defeat_slump')
          pose = 7;
      }
      const guan = hero.id === 'guanyu';
      const w = guan ? 417 : 379;
      const h = (w * cellH) / cellW;
      const flip = (guan ? -1 : 1) !== side;
      ctx.translate(x, y);
      ctx.scale(flip ? -1 : 1, 1);
      ctx.drawImage(
        im,
        (pose % 4) * cellW,
        Math.floor(pose / 4) * cellH,
        cellW,
        cellH,
        -w * 0.5,
        -h * (guan ? 0.908 : 0.936),
        w,
        h,
      );
    } else {
      // Officer portrait standards keep every hero recognizable on devices without WebGL.
      ctx.fillStyle = main.cloth;
      ctx.fillRect(x - 56, y - 190, 112, 172);
      ctx.strokeStyle = main.trim;
      ctx.lineWidth = 4;
      ctx.strokeRect(x - 55, y - 189, 110, 171);
      if (im?.naturalWidth) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 49, y - 182, 98, 120);
        ctx.clip();
        const crop = Math.min(im.naturalWidth, im.naturalHeight);
        ctx.drawImage(im, (im.naturalWidth - crop) / 2, 0, crop, crop, x - 55, y - 182, 110, 120);
        ctx.restore();
      }
      ctx.fillStyle = '#fff3cf';
      ctx.font = 'bold 28px serif';
      ctx.textAlign = 'center';
      ctx.fillText(hero.seal, x, y - 30);
    }
    ctx.restore();
  }
  return (frame: SampledDuelFrame, time: number, impactAge: number) => {
    if (!ctx) return;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    const back = images.get('field');
    ctx.fillStyle = '#b7cbb9';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    const zoom = calm ? 1 : 1 + Math.min(0.12, Math.max(0, (11 - frame.camera.posZ) * 0.014));
    ctx.translate(width * (1 - zoom) * 0.5, height * (1 - zoom) * 0.65);
    ctx.scale(zoom, zoom);
    if (back?.naturalWidth) ctx.drawImage(back, 0, 0, width, height);
    rider(defender, frame.right, 1, time + 0.18);
    rider(attacker, frame.left, -1, time);
    if (impactAge >= 0 && impactAge < 0.22 && !calm) {
      const strength = 1 - impactAge / 0.22;
      ctx.strokeStyle = `rgba(253,229,143,${strength})`;
      ctx.lineWidth = 2;
      const x = width * 0.5 + (frame.left.x + frame.right.x) * 38,
        y = height * 0.5;
      for (let i = 0; i < 8; i++) {
        const a = i * 0.84,
          r = 11 + impactAge * 140;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * (r + 19 * strength), y + Math.sin(a) * (r + 19 * strength));
        ctx.stroke();
      }
    }
    ctx.restore();
  };
}
