// Run from the shop root with npx tsx scripts/build-malum-share.ts /path/to/Arial.ttf
// Only the flattened previews belong in the repository.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { composeShare, SHARE_PRESETS } from "../lib/sharing";
import { malumSelection } from "../lib/malum/studio";
import { getProduct } from "../lib/products";

async function exportPreviews() {
  const fontPath = process.argv[2];
  if (!fontPath) throw new Error("Provide the path to your installed Arial.ttf");
  const font = await readFile(fontPath);
  const directory = process.argv[3] ?? "public/collections/malum/share";
  await mkdir(directory, { recursive: true });

  async function save(key: string, options: Parameters<typeof composeShare>[0]) {
    const card = await composeShare(options, font);
    await writeFile(join(directory, key + ".png"), new Uint8Array(await card.arrayBuffer()));
  }

  for (const preset of Object.keys(SHARE_PRESETS) as (keyof typeof SHARE_PRESETS)[]) {
    await save(preset, { preset });
  }
  for (const item of malumSelection) {
    const product = getProduct(item.slug);
    if (!product) throw new Error("Unknown product " + item.slug);
    await save(product.slug, { product });
  }
}

exportPreviews().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
