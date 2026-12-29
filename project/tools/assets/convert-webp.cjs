'use strict';
// 투명도와 원본 해상도를 유지한 채 PNG를 WebP로 바꾼다.
// 사용법: node project/tools/assets/convert-webp.cjs <png 경로...>
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require('sharp');

async function convert(source) {
  const target = source.replace(/\.png$/i, '.webp');
  await sharp(source)
    .webp({ quality: 90, alphaQuality: 100, effort: 6, smartSubsample: true })
    .toFile(target);
}

Promise.all(process.argv.slice(2).map(convert)).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
