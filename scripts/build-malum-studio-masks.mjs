// Render-time backdrop masks for the neutral MALUM studio series.
// Run with node scripts/build-malum-studio-masks.mjs after an export.
// Writes only CSS masks. Both the photograph and the zoom master stay intact.
import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";

const products = "public/collections/malum/products";
const slugs = ["malum-bomber-jacket", "malum-cashmere-barathea-suit"];

function backdropMask(rgb, width, height, file) {
  const floor = /^(m02|m03|suit|trousers)-/.test(file);
  const metal = file.startsWith("m03-");
  const ramp = value => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  const size = width * height;
  const mask = Buffer.alloc(size);
  const queue = new Int32Array(size);
  const visited = new Uint8Array(size);
  let count = 0;

  // A low-chroma paper sweep surrounds the black garments. Keep enclosed
  // highlights on the skin, zip, buttons and hardware out of the backdrop.
  function visit(i) {
    if (visited[i]) return;
    visited[i] = 1;
    const r = rgb[3*i], g = rgb[3*i+1], b = rgb[3*i+2];
    const lo = Math.min(r, g, b), hi = Math.max(r, g, b);
    if (lo < 91 || hi - lo > 25) return;
    queue[count++] = i;
  }

  for (let i = 0; i < size; i++) {
    if (visited[i]) continue;
    count = 0;
    visit(i);
    for (let j = 0; j < count; j++) {
      const px = queue[j], x = px % width;
      if (x > 0) visit(px - 1);
      if (x + 1 < width) visit(px + 1);
      if (px >= width) visit(px - width);
      if (px + width < size) visit(px + width);
    }
    // Include open space between limbs, even when it doesn't reach an edge.
    if (count < size * .00065) continue;
    // Do not mistake thin, enclosed strips such as the central zip for paper.
    const firstX = queue[0] % width;
    if (count < size * .1 && !queue.subarray(0, count).some(p => Math.abs(p % width - firstX) > width * .013)) continue;
    for (let j = 0; j < count; j++) {
      const px = queue[j];
      const y = Math.floor(px / width) / height;
      const gray = rgb[px * 3 + 1];
      // Retain the original falloff in the shadow where the shoes meet the floor.
      const sweep = floor ? ramp((y - .84) / .075) : 0;
      const shadow = ramp((180 - gray) / 78);
      const x = (px % width) / width;
      const contact = metal ? ramp((y - .812) / .06) : sweep;
      const shoes = floor ? contact * (1 - ramp((Math.abs(x - .5) - .16) / .15)) : 0;
      mask[px] = Math.round(255 * (1 - Math.max(shoes, sweep * shadow)));
    }
  }
  // Protect the neutral reflections on M03, including the narrow chrome stem.
  // Source coordinates [bottom, left, right] at 1672 x 2508, from the top of
  // the exposed metal into the original floor shadow. No changes to the photo.
  const highlights = {
    "m03-front.webp": [
      [1935, 632, 750], [1954, 641, 729], [1965, 650, 718],
      [2005, 661, 707], [2046, 654, 724], [2098, 648, 730],
      [2130, 632, 741], [2163, 620, 748], [2190, 606, 753],
    ],
    "m03-back.webp": [
      [1950, 924, 1025], [1974, 934, 1019], [1984, 942, 1011],
      [2034, 955, 1003], [2078, 939, 1008], [2137, 933, 1014],
      [2164, 922, 1030], [2190, 921, 1045],
    ],
    "m03-profile.webp": [[2068, 754, 830], [2190, 721, 874]],
  };
  let top = 1700;
  for (const [bottom, left, right] of highlights[file] ?? []) {
    if (width !== 1672 || height !== 2508) throw new Error("Check reflective details on " + file);
    for (; top < bottom; top++) mask.fill(0, top * width + left, top * width + right);
  }
  return mask;
}

for (const slug of slugs) {
  const root = join(products, slug, "studio-v1");
  const dest = join(root, "masks");
  await mkdir(dest, { recursive: true });
  for (const file of (await readdir(root)).filter(name => name.endsWith(".webp"))) {
    const { data: rgb, info: { width, height } } = await sharp(join(root, "lossless", file))
      .removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const alpha = backdropMask(rgb, width, height, file);
    const plane = await sharp(alpha, { raw: { width, height, channels: 1 } })
      .blur(1.05).greyscale().raw().toBuffer();
    // Alpha only, at native size for precise mask alignment on Retina displays.
    await sharp({ create: { width, height, channels: 3, background: "black" } })
      .joinChannel(plane, { raw: { width, height, channels: 1 } })
      .webp({ lossless: true }).toFile(join(dest, file));
  }
}
