// Makes public/email-logo.png, because email apps do not show SVG. Run it again after a logo change: node scripts/email-logo.mjs
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const source = readFileSync('components/site/logo-paths.ts', 'utf8');
const get = name => source.match(new RegExp(`${name} = '?([^';]+)`))[1];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${get('lockupWidth')} 24" width="462" height="84"><rect width="100%" height="100%" fill="#fff"/><g fill="#0c0b09"><path d="${get('markPath')}"/><path transform="translate(${get('wordX')} 20)" d="${get('wordPath')}"/></g></svg>`;
await sharp(Buffer.from(svg)).png({ palette: true }).toFile('public/email-logo.png');
