import { bomberSlug, suitSlug } from "./studio";

/** Coordinates are percentages of the uncropped studio frame. Keep the
 * source key and label stable for links shared from the gallery. */
export type Study = {
  key: string;
  label: string;
  title: string;
  text: string;
  x: number;
  y: number;
  scale: number;
};

export type PieceNotes = {
  introduction: string;
  studies: Study[];
  fit: { group: string; text: string }[];
  stills: { title: string; text: string; photos: [string, string] };
  captions: Record<string, string>;
};

export const notes: Record<string, PieceNotes> = {
  [bomberSlug]: {
    introduction: "The same jacket takes a different shape on each wearer. Between the high collar and the ribbed waist, black cloth gathers around the body. We made just one, by hand.",
    studies: [
      {
        key: "jacket-front", label: "Collar", title: "Funnel collar", x: 50, y: 21, scale: 2.45,
        text: "A broad tab crosses the top of the zip. Two metal snaps hold it against the raised collar.",
      },
      {
        key: "jacket-right", label: "Sleeve", title: "Layered sleeve", x: 47, y: 54, scale: 2.25,
        text: "The matte shoulder panel ends just above the elbow. Below it, the gathered sleeve catches the light along each fold.",
      },
      {
        key: "jacket-back", label: "Yoke", title: "Back yoke", x: 50, y: 34, scale: 1.65,
        text: "A horizontal seam runs between the shoulders. The fabric below it falls in loose folds across the back.",
      },
      {
        key: "jacket-front", label: "Zip", title: "Metal zip", x: 50, y: 35, scale: 3.2,
        text: "A narrow line of exposed metal divides the front. Wide black tape frames the teeth on either side.",
      },
      {
        key: "jacket-front", label: "Pocket", title: "Angled pockets", x: 30, y: 63, scale: 2.65,
        text: "The pocket flaps rise towards the zip, following the curve of the side panels.",
      },
      {
        key: "jacket-left", label: "Cuff", title: "Ribbed cuff", x: 50, y: 82, scale: 2.25,
        text: "The sleeve gathers above a narrow ribbed cuff, echoing the way the body meets the waistband.",
      },
    ],
    fit: [
      { group: "On her", text: "The dropped shoulder lets the sleeve hang away from the arm. In profile, the back rounds out just above the ribbed hem." },
      { group: "On him", text: "With the collar closed, the front hangs straight from the chest. Most of the volume sits in the sleeves and just above the back of the waistband." },
    ],
    stills: {
      title: "The jacket", photos: ["jacket-front", "jacket-back"],
      text: "The front hangs close to the body. At the back, a single seam crosses the shoulders above a deep fold of cloth.",
    },
    captions: {
      "f01-front": "The closed collar frames the chin. A band of ribbing holds the hem just above the hips.",
      "f01-profile": "The shoulder panel drops over the upper arm. Behind it, the jacket curves out from the waist.",
      "f01-back": "The yoke lies flat across the shoulders, with the fabric gathering into the hem below.",
      "m03-front": "Straight black trousers leave the short, wide proportions of the jacket in full view.",
      "m03-profile": "The high collar follows the jaw while the lower sleeve gathers at the wrist.",
      "m03-back": "The cropped hem leaves a long, uninterrupted line through the trousers.",
      "jacket-front": "The pockets angle in towards the zip, with a second fastening across the neck.",
      "jacket-right": "A matte upper panel overlaps the softer folds of the lower sleeve.",
      "jacket-back": "The rear collar tab sits above a single seam running from shoulder to shoulder.",
      "jacket-left": "The side view shows the depth of the collar and the way the fabric turns under at the hem.",
    },
  },
  [suitSlug]: {
    introduction: "The line of this suit turns on a single button. The jacket draws in at the waist, then opens over the straight fall of the trousers. Cut in black cashmere barathea and made by hand for one wearer.",
    studies: [
      {
        key: "blazer-front", label: "Lapel", title: "Peaked lapels", x: 34, y: 29, scale: 2.65,
        text: "The lapel points rise towards the shoulders. The long inner edges meet low on the chest.",
      },
      {
        key: "blazer-front", label: "Button", title: "Single fastening", x: 50, y: 52, scale: 2.65,
        text: "One black button marks the narrowest part of the jacket. The two fronts open slightly below it.",
      },
      {
        key: "trousers-front", label: "Waistband", title: "Trouser waist", x: 49, y: 12, scale: 2.2,
        text: "Narrow belt loops sit across the waistband. The fly lies flat between the two pressed creases.",
      },
      {
        key: "blazer-front", label: "Pocket", title: "Slanted pockets", x: 30, y: 62, scale: 2.65,
        text: "The pocket flap angles down towards the side seam, following the flare of the jacket below the waist.",
      },
      {
        key: "m02-back", label: "Seam", title: "Centre back seam", x: 50, y: 28, scale: 2.4,
        text: "A fine seam runs from the base of the collar down the centre of the back, following the shape of the waist.",
      },
      {
        key: "trousers-front", label: "Crease", title: "Pressed creases", x: 49, y: 52, scale: 2.1,
        text: "A crease runs down the front of each leg. The straight cut leaves a little space around the knee.",
      },
    ],
    fit: [
      { group: "On him", text: "Worn over a black shirt, the jacket sits close to the waist and covers the hips. In profile, the trousers fall straight to a slight break over the shoe." },
    ],
    stills: {
      title: "The separates", photos: ["blazer-front", "trousers-front"],
      text: "Slanted pockets follow the flare of the jacket. Beneath it, a flat waistband gives way to two long, pressed creases.",
    },
    captions: {
      "blazer-front": "Peaked lapels and a single low button give the jacket its long front opening.",
      "trousers-front": "The waistband sits above a flat front, with a pressed crease down each leg.",
      "suit-front": "The fitted jacket gives way to two long, straight trouser legs.",
      "suit-back": "The centre seam follows the waist before the jacket widens over the hips.",
      "m02-front": "A black shirt follows the inner edge of the lapels. Leather gloves meet the jacket cuffs.",
      "m02-profile": "From the side, the hem of the jacket sits just below the hip.",
      "m02-back": "The back narrows below the shoulders and opens again at the hem, above the straight trousers.",
    },
  },
};
