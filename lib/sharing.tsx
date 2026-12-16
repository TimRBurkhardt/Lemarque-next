import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { malumSelection, studioCovers, type StudioPhoto } from "@/lib/malum/studio";
import type { Product } from "@/lib/products";

export const SITE_URL = "https://lemarque-next.vercel.app";
export const MALUM_DESCRIPTION = "Explore the MALUM Bomber Jacket and Cashmere Barathea Suit by LEMARQUE. Studio views, fit and private inquiries.";
export const SHARE_PRESETS = {
  landscape: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
} as const;

const surface = "#fefefe";

async function imageData(src: string, width: number, height: number, crest = false) {
  const input = await readFile(join(process.cwd(), "public", src));
  let image = sharp(input).rotate().resize(width, height, { fit: "contain", background: surface });
  if (crest) {
    // Preserve the original crest's alpha channel while turning its white ink black.
    image = sharp(input).linear([0, 0, 0], [0, 0, 0]).resize(width, height);
  }
  const png = await image.png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

// Match the portrait framing and backdrop of the first MALUM spread in link previews.
async function portraitData(shot: StudioPhoto, width: number, height: number) {
  const scale = shot.key === "m02-front" ? 1.44 : shot.key === "f01-front" ? 1.076 : 1;
  const cropWidth = Math.round(shot.width / scale / 2) * 2;
  const crop = {
    left: (shot.width - cropWidth) / 2,
    top: shot.key === "f01-front" ? Math.round(shot.height * .043 / scale) : 0,
    width: cropWidth,
    height: cropWidth * 1.5,
  };
  const frame = (src: string) => sharp(join(process.cwd(), "public", src)).extract(crop).resize(width, height);
  const mask = await frame(shot.mask).png().toBuffer();
  const paper = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <radialGradient id="paper" cx="50%" cy="40%" r="76%">
      <stop stop-color="#cecdcb"/><stop offset=".65" stop-color="#c0bfbd"/><stop offset="1" stop-color="#b4b3b1"/>
    </radialGradient><rect width="100%" height="100%" fill="url(#paper)" opacity=".94"/>
  </svg>`);
  const background = await sharp(paper).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const photo = await frame(shot.src).composite([{ input: background }]).png().toBuffer();
  return `data:image/png;base64,${photo.toString("base64")}`;
}

type ShareOptions = { preset?: keyof typeof SHARE_PRESETS; product?: Product };

/** Serve the finished cards with the same lettering as the site. No system
 * font file or private studio reference is bundled with the deployment. */
export async function renderMinimalShare(options: ShareOptions = {}) {
  const { preset = "landscape", product } = options;
  const piece = product && malumSelection.find(item => item.slug === product.slug);
  if (product && !piece) return composeShare(options);
  const filename = (piece?.slug ?? preset) + ".png";
  const png = await readFile(join(process.cwd(), "public/collections/malum/share", filename));
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
}

/** The local export uses installed Arial. Archive products keep a dynamic card. */
export async function composeShare({ preset = "landscape", product }: ShareOptions, font?: Buffer) {
  const { width, height } = SHARE_PRESETS[preset];
  const portrait = preset !== "landscape";
  const story = preset === "story";
  const crest = await imageData("brand/crest.webp", 52, 52, true);
  const fonts = font ? [{ name: "Arial", data: font, weight: 400 as const, style: "normal" as const }] : undefined;
  if (!product) {
    const shotWidth = story ? 488 : portrait ? 440 : 296;
    const shotHeight = shotWidth * 1.5;
    const covers = await Promise.all(studioCovers.map(shot =>
      portraitData(shot, shotWidth, shotHeight)));
    return new ImageResponse(
      <div style={{ width, height, background: surface, color: "#171717", fontFamily: font ? "Arial" : undefined, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={crest} alt="" width={42} height={42} />
        <div style={{ display: "flex", gap: 10 }}>
          {covers.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt="" width={shotWidth} height={shotHeight} />
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 24, letterSpacing: "0.12em" }}>LEMARQUE / MALUM</div>
      </div>,
      { width, height, fonts },
    );
  }
  const photo = await imageData(product.images[0].src, 510, 470);
  return new ImageResponse(
    <div style={{ width, height, display: "flex", background: surface, color: "#151515", fontFamily: font ? "Arial" : undefined, position: "relative" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt="" width={510} height={470} style={{ position: "absolute", left: 70, top: 118 }} />
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 670, top: 248, width: 450 }}>
        <div style={{ fontSize: 15, letterSpacing: "0.12em", color: "#666", marginBottom: 25 }}>{product.collectionSlug.toUpperCase()}</div>
        <div style={{ fontSize: product.name.length > 28 ? 34 : 40, lineHeight: 1.15, letterSpacing: "-0.035em" }}>{product.name}</div>
        <div style={{ fontSize: 14, marginTop: 28, color: "#666" }}>{product.category}</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={crest} alt="" width={52} height={52} style={{ position: "absolute", left: (width - 52) / 2, top: 42 }} />
      <div style={{ position: "absolute", bottom: 35, left: 0, width, display: "flex", justifyContent: "center", fontSize: 12, letterSpacing: "0.22em", color: "#555" }}>LEMARQUE</div>
    </div>,
    { width, height, fonts },
  );
}
