// Makes the ONE grain tile the site lays over the finished stage (docs/website/research/texture-material-light-2026-12.md section 4):
// 192 px square, 8 grey levels, constant alpha 10/255, tileable by construction (white noise), about 18 KB.
//   node scripts/art/make-grain.mjs   ->  public/site/grain.png
import sharp from 'sharp';

const SIZE = 192;
const LEVELS = 8;
const ALPHA = 10;
const data = Buffer.alloc(SIZE * SIZE * 4);
for (let i = 0; i < SIZE * SIZE; i++) {
  const level = Math.floor(Math.random() * LEVELS);
  const grey = Math.round((level * 255) / (LEVELS - 1));
  data[i * 4] = grey;
  data[i * 4 + 1] = grey;
  data[i * 4 + 2] = grey;
  data[i * 4 + 3] = ALPHA;
}
await sharp(data, { raw: { width: SIZE, height: SIZE, channels: 4 } }).png({ compressionLevel: 9, palette: false }).toFile('public/site/grain.png');
console.log('public/site/grain.png written');
