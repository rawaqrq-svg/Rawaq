// One-off: build the Buqja favicon set from public/brand/buqja-favicon.svg.
// Run: node scripts/generate-buqja-icons.mjs
import fs from 'node:fs';
import sharp from 'sharp';

const svg = fs.readFileSync('public/brand/buqja-favicon.svg');
const png = (size) => sharp(svg, { density: 600 }).resize(size, size).png().toBuffer();

fs.copyFileSync('public/brand/buqja-favicon.svg', 'src/app/icon.svg');
fs.writeFileSync('src/app/icon1.png', await png(512));
// iOS applies its own corner mask, so flatten the transparent corners onto burgundy.
fs.writeFileSync('src/app/apple-icon.png', await sharp(await png(180)).flatten({ background: '#8A1C2B' }).png().toBuffer());

// ICO container holding a single 32×32 PNG.
const small = await png(32);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // one image
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10); // planes
header.writeUInt16LE(32, 12); // bpp
header.writeUInt32LE(small.length, 14);
header.writeUInt32LE(22, 18);
fs.writeFileSync('public/brand/buqja-favicon.ico', Buffer.concat([header, small]));
console.log('Buqja icons written');
