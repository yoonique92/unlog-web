// Connected exterior-white removal. Surviving foreground RGB is copied unchanged.
// Usage: node project/tools/assets/extract-diary-background.cjs source.jpeg target.webp
const sharp = require('sharp');
(async () => {
  const [source, target] = process.argv.slice(2);
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const seen = new Uint8Array(w * h), queue = new Int32Array(w * h);
  let head = 0, tail = 0;
  const visit = i => {
    if (seen[i]) return;
    seen[i] = 1;
    const k = i * 4, lo = Math.min(data[k], data[k+1], data[k+2]), hi = Math.max(data[k], data[k+1], data[k+2]);
    if (lo >= 245 && hi - lo <= 12) { data[k+3] = 0; queue[tail++] = i; }
  };
  for (let x = 0; x < w; x++) { visit(x); visit((h-1)*w+x); }
  for (let y = 0; y < h; y++) { visit(y*w); visit(y*w+w-1); }
  while (head < tail) {
    const i = queue[head++], x = i % w, y = Math.floor(i / w);
    if (x) visit(i-1); if (x+1 < w) visit(i+1);
    if (y) visit(i-w); if (y+1 < h) visit(i+w);
  }
  let left = w, top = h, right = 0, bottom = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y*w+x)*4+3]) {
    left = Math.min(left,x); right = Math.max(right,x); top = Math.min(top,y); bottom = Math.max(bottom,y);
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract({ left, top, width: right-left+1, height: bottom-top+1 }).webp({ lossless: true, effort: 6 }).toFile(target);
  console.log(JSON.stringify({ width: right-left+1, height: bottom-top+1, sourceBounds: [left,top,right+1,bottom+1], transparentPixels: tail }));
})();
