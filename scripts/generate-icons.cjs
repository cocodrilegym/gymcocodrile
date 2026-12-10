// Generates the PWA icons (no external deps): dark rounded square + lime dumbbell.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function draw(size) {
  const px = Buffer.alloc(size * size * 4);
  const bg = [18, 20, 28, 255];
  const fg = [184, 243, 74, 255];
  const dark = [24, 27, 36, 255];

  const radius = size * 0.22;
  const inRounded = (x, y) => {
    const r = radius;
    const cx = Math.min(Math.max(x, r), size - r);
    const cy = Math.min(Math.max(y, r), size - r);
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  };

  const rect = (x0, y0, x1, y1, color, r = 0) => {
    for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
      for (let x = Math.floor(x0); x < Math.ceil(x1); x++) {
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        if (r > 0) {
          const cx = Math.min(Math.max(x, x0 + r), x1 - r);
          const cy = Math.min(Math.max(y, y0 + r), y1 - r);
          if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
        }
        const i = (y * size + x) * 4;
        px[i] = color[0];
        px[i + 1] = color[1];
        px[i + 2] = color[2];
        px[i + 3] = color[3];
      }
    }
  };

  // background (transparent outside the rounded square)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inRounded(x + 0.5, y + 0.5)) continue;
      const i = (y * size + x) * 4;
      px[i] = bg[0];
      px[i + 1] = bg[1];
      px[i + 2] = bg[2];
      px[i + 3] = 255;
    }
  }

  // dumbbell
  const cy = size / 2;
  const barH = size * 0.09;
  const barW = size * 0.5;
  rect(size / 2 - barW / 2, cy - barH / 2, size / 2 + barW / 2, cy + barH / 2, fg, barH / 2);

  const plateW = size * 0.1;
  const plateH = size * 0.32;
  const gap = size * 0.02;
  const outerW = size * 0.085;
  const outerH = size * 0.42;

  for (const dir of [-1, 1]) {
    const innerX = size / 2 + dir * (barW / 2);
    const p0 = dir < 0 ? innerX - plateW : innerX;
    rect(p0, cy - plateH / 2, p0 + plateW, cy + plateH / 2, fg, size * 0.03);
    const o0 = dir < 0 ? p0 - gap - outerW : p0 + plateW + gap;
    rect(o0, cy - outerH / 2, o0 + outerW, cy + outerH / 2, fg, size * 0.025);
  }

  // subtle inset ring for depth
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - size / 2, y - size / 2);
      const ringR = size * 0.44;
      if (Math.abs(d - ringR) < size * 0.006) {
        const i = (y * size + x) * 4;
        if (px[i + 3] === 255 && px[i] === bg[0] && px[i + 1] === bg[1]) {
          px[i] = dark[0];
          px[i + 1] = dark[1];
          px[i + 2] = dark[2];
        }
      }
    }
  }

  return encodePng(size, size, px);
}

const outDir = path.resolve(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });
for (const [name, size] of [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon-180.png", 180],
]) {
  fs.writeFileSync(path.join(outDir, name), draw(size));
  console.log(`wrote public/icons/${name}`);
}
