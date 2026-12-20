// Makes a 1200 x 630 share image in public/share for each photo in public/photos. Runs before each build.
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

mkdirSync('public/share', { recursive: true });
for (const file of readdirSync('public/photos')) {
  const from = `public/photos/${file}`;
  const to = `public/share/${file.replace(/\.\w+$/, '.jpg')}`;
  if (existsSync(to) && statSync(to).mtimeMs >= statSync(from).mtimeMs) continue;
  await sharp(from).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 78, mozjpeg: true }).toFile(to);
}
