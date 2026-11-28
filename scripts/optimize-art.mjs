// Converts the painted JPGs in public/ to AVIF and writes 256px thumbnails for art that is mostly
// shown small (portraits, terrain tiles). The JPGs stay in place as the fallback for browsers
// without AVIF. Re-run after adding or replacing art:  npm run optimize:art
import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const FULL = { quality: 58, effort: 5 };
const THUMB = { quality: 60, effort: 5 };
const THUMB_SIZE = 256;

const needsThumb = (dir, file) => dir === 'portraits' || file.startsWith('tile_');

async function isStale(src, out) {
  try {
    const [a, b] = await Promise.all([stat(src), stat(out)]);
    return a.mtimeMs > b.mtimeMs;
  } catch {
    return true;
  }
}

// Art masters mirror the scene directories in public/art/river-ink. Keep alpha on cutouts.
async function packageRiverArt(input, destination, relative = '') {
  for (const entry of await readdir(path.join(input, relative), { withFileTypes: true })) {
    const name = path.join(relative, entry.name);
    if (entry.isDirectory()) {
      await packageRiverArt(input, destination, name);
      continue;
    }
    if (!entry.isFile() || !/\.(?:png|jpg|jpeg)$/i.test(name)) continue;
    const src = path.join(input, name);
    const stem = name.slice(0, -path.extname(name).length);
    const outputs = stem === 'cover'
      ? [['cover', 1450, 86], ['cover-small', 680, 81], ['cover-thumb', 148, 74]]
      : [[stem, undefined, 84]];
    for (const [base, width, quality] of outputs) {
      const out = path.join(destination, base + '.webp');
      if (!await isStale(src, out)) continue;
      await mkdir(path.dirname(out), { recursive: true });
      const img = sharp(src);
      if (base === 'cover-thumb') img.resize(148, 78, { fit: 'cover' });
      else if (width) img.resize({ width, withoutEnlargement: true });
      await img.webp({ quality, alphaQuality: 100 }).toFile(out);
      console.log(path.relative(root, out));
    }
  }
}

if (process.argv[2] === '--river-source') {
  if (!process.argv[3]) throw new Error('Supply the directory of scene art masters.');
  await packageRiverArt(path.resolve(process.argv[3]), path.join(root, 'art', 'river-ink'));
  process.exit(0);
}

let before = 0;
let after = 0;
let written = 0;

for (const dir of ['art', 'portraits']) {
  const files = (await readdir(path.join(root, dir))).filter((f) => f.endsWith('.jpg')).sort();
  for (const file of files) {
    const src = path.join(root, dir, file);
    const base = file.slice(0, -4);
    const full = path.join(root, dir, `${base}.avif`);
    if (await isStale(src, full)) {
      await sharp(src).avif(FULL).toFile(full);
      written += 1;
    }
    if (needsThumb(dir, file)) {
      const thumb = path.join(root, dir, `${base}_${THUMB_SIZE}.avif`);
      if (await isStale(src, thumb)) {
        await sharp(src)
          .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover', position: 'top' })
          .avif(THUMB)
          .toFile(thumb);
        written += 1;
      }
    }
    before += (await stat(src)).size;
    after += (await stat(full)).size;
  }
}

const mb = (n) => (n / 1024 / 1024).toFixed(1);
console.log(`${written} file(s) written. Full-size art: ${mb(before)} MB JPG -> ${mb(after)} MB AVIF.`);
