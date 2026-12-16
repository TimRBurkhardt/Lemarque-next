import type { ProductImage } from "@/lib/products";

export type StudioPhoto = ProductImage & {
  group: string;
  view: string;
  key: string;
  mask: string;
  master: string;
};

function series(slug: string, name: string, shots: [string, string, string, string][]) {
  const source = `/collections/malum/products/${slug}/studio-v1`;
  return shots.map(([key, group, view, description]): StudioPhoto => ({
    key, group, view,
    src: `${source}/${key}.webp`,
    mask: `${source}/masks/${key}.webp`,
    master: `${source}/lossless/${key}.webp`,
    alt: `${name}, ${description}`,
    width: 1672,
    height: 2508,
  }));
}

export const bomberSlug = "malum-bomber-jacket";
export const suitSlug = "malum-cashmere-barathea-suit";

export const bomber = series(bomberSlug, "Black MALUM bomber jacket", [
  ["jacket-front", "Piece", "Front", "front with a high collar, zip and angled pockets"],
  ["jacket-right", "Piece", "Right-facing side", "right-facing view of the sleeve overlay and ribbed cuff"],
  ["jacket-back", "Piece", "Back", "rear collar tab, horizontal yoke and gathered waistband"],
  ["jacket-left", "Piece", "Left-facing side", "left-facing view of the collar fastening and pocket"],
  ["f01-front", "On her", "Front", "front view on a woman with a straight black bob"],
  ["f01-profile", "On her", "Profile", "woman in profile with the collar fastened"],
  ["f01-back", "On her", "Back", "back and gathered sleeves on a woman"],
  ["m03-front", "On him", "Front", "front view on a man with black trousers"],
  ["m03-profile", "On him", "Profile", "man in profile showing the blouson shape"],
  ["m03-back", "On him", "Back", "back view on a man showing the length at the waist"],
]);

export const suit = series(suitSlug, "Black Cashmere Barathea Suit", [
  ["blazer-front", "Jacket", "Front", "tailored jacket on its own with peaked lapels and diagonal pockets"],
  ["trousers-front", "Trousers", "Front", "matching straight trousers on their own with pressed creases"],
  ["suit-front", "Suit", "Front", "single-button jacket and matching pressed trousers"],
  ["suit-back", "Suit", "Back", "center seam of the fitted jacket and straight trousers"],
  ["m02-front", "On him", "Front", "front view styled with a black shirt and leather gloves"],
  ["m02-profile", "On him", "Profile", "profile showing the shoulder line and jacket length"],
  ["m02-back", "On him", "Back", "back view of the jacket and trousers on the model"],
]);

// Presentation order is independent of historical look indices in the archive.
export const malumSelection = [
  {
    slug: bomberSlug, name: "Bomber Jacket", shortName: "Bomber Jacket", photos: bomber,
    cover: "f01-front",
    portrait: "On her", full: "On him",
  },
  {
    slug: suitSlug, name: "Cashmere Barathea Suit", shortName: "Barathea Suit", photos: suit,
    cover: "m02-front",
    portrait: "On him", full: "On him",
  },
];
export type StudioPiece = (typeof malumSelection)[number];

export const studioCovers = malumSelection.map(piece => piece.photos.find(shot => shot.key === piece.cover)!);

export function isWorn(shot: StudioPhoto) {
  return shot.group === "On her" || shot.group === "On him";
}

export function wornPhotos(piece: StudioPiece) {
  return piece.photos.filter(isWorn);
}

/** A look is a photograph on the detail page. Reserve #view for the fullscreen viewer. */
export function pieceHref(piece: StudioPiece, shot?: StudioPhoto, framing?: "portrait" | "full") {
  const path = "/product/" + piece.slug;
  if (!shot) return path;
  // A full-length original may also have been used for the closer crop.
  const repeated = framing === "full" && piece.full === piece.portrait;
  return path + "?look=" + encodeURIComponent(shot.key) + (repeated ? "&frame=full" : "");
}

export function collectionHref(piece: StudioPiece, shot: StudioPhoto, full: boolean) {
  const path = "/collection/malum";
  if (!isWorn(shot)) return path;
  const framing = shot.group === piece.full && (full || piece.full !== piece.portrait) ? "full" : "portrait";
  if (framing === "portrait" && shot.view === "Front") return path;
  return path + "#" + framing + "-" + shot.view.toLowerCase();
}
