"use client";

// Adapted from the Astryx product-detail template (Meta Platforms, Inc. and affiliates).
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, Maximize2, X, ZoomIn } from "lucide-react";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import { pieceInquiryHref } from "@/lib/brand";
import { isWorn, malumSelection, pieceHref, type StudioPhoto, type StudioPiece } from "@/lib/malum/studio";
import { AtelierHeader } from "./atelier-header";
import { notes, type PieceNotes } from "@/lib/malum/piece-notes";
import { StudyPhoto } from "./malum-study";
import { MalumPhoto } from "./malum-photo";
import { StudioViewer } from "./malum-viewer";
import { useGallery } from "./use-malum-gallery";
import system from "./atelier-system.module.css";
import studio from "./malum-studio.module.css";
import styles from "./malum-piece.module.css";

type OpenPhoto = (shot: StudioPhoto, detail?: string) => void;

function positionLens(event: ReactPointerEvent<HTMLButtonElement>) {
  const target = event.currentTarget;
  const box = target.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  target.style.setProperty("--x", Math.max(0, Math.min(1, x)) * 100 + "%");
  target.style.setProperty("--y", Math.max(0, Math.min(1, y)) * 100 + "%");
}

// One photograph stays still while it is inspected. Swiping and the
// keyboard change the selected photograph without opening the viewer.
function useSlide(move: (delta: number) => void, inspect: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  return {
    onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    },
    onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
      dragged.current = false;
      start.current = event.isPrimary && event.pointerType === "touch"
        ? { x: event.clientX, y: event.clientY } : null;
    },
    onPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
      const first = start.current;
      start.current = null;
      if (!first) return;
      const dx = event.clientX - first.x;
      const dy = event.clientY - first.y;
      if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.4)) {
        dragged.current = true;
        move(dx < 0 ? 1 : -1);
      }
    },
    onPointerCancel() { start.current = null; },
    onClick(event: React.MouseEvent<HTMLButtonElement>) {
      if (!dragged.current || !event.detail) inspect();
    },
  };
}

function Pager({ index, total, move, noun }: {
  index: number; total: number; move: (delta: number) => void; noun: string;
}) {
  return <HStack vAlign="center" gap={1} className={styles.pager}>
    <button type="button" aria-label={"Previous " + noun} onClick={() => move(-1)}><ArrowLeft /></button>
    <output>{index + 1} / {total}</output>
    <button type="button" aria-label={"Next " + noun} onClick={() => move(1)}><ArrowRight /></button>
  </HStack>;
}

function Photographs({ photos, shot, choose, open }: {
  photos: StudioPhoto[]; shot: StudioPhoto; choose: (shot: StudioPhoto) => void; open: OpenPhoto;
}) {
  const [loupe, setLoupe] = useState(false);
  const index = photos.indexOf(shot);
  function show(next: StudioPhoto) {
    setLoupe(false);
    choose(next);
  }
  const move = (delta: number) => show(photos[(index + delta + photos.length) % photos.length]);
  const slide = useSlide(move, () => { if (loupe) setLoupe(false); else open(shot); });
  const name = shot.group + ", " + shot.view;
  return <figure data-shot={shot.key} className={styles.mount}
    onKeyDown={event => { if (event.key === "Escape") setLoupe(false); }}>
    <button type="button" className={styles.plate} {...slide}
      aria-label={loupe ? "Move the loupe across the photograph" : "Enlarge " + name}
      aria-haspopup={loupe ? undefined : "dialog"}
      data-lens={loupe}
      onPointerDown={event => {
        if (!loupe) return slide.onPointerDown(event);
        event.currentTarget.setPointerCapture(event.pointerId);
        positionLens(event);
      }}
      onPointerMove={event => { if (loupe) positionLens(event); }}
      onClick={event => {
        if (!loupe || !event.detail || event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === "mouse") {
          slide.onClick(event);
        }
      }}>
      <MalumPhoto shot={shot} priority="high" spread zoomed />
      {loupe && <>
        <VStack as="span" className={styles.loupe} aria-hidden="true">
          <MalumPhoto shot={shot} priority="auto" spread original />
        </VStack>
        <i aria-hidden="true" className={styles.rim} />
      </>}
    </button>
    <figcaption className={styles.controls}>
      <Pager index={index} total={photos.length} move={move} noun="photograph" />
      <HStack gap={0} vAlign="center">
        <button type="button" aria-pressed={loupe}
          aria-label={loupe ? "Close loupe" : "Open loupe"} onClick={() => setLoupe(value => !value)}>
          {loupe ? <X /> : <ZoomIn />}
        </button>
        <button type="button" aria-label="Open full gallery" aria-haspopup="dialog"
          onClick={() => open(shot)}><Maximize2 /></button>
      </HStack>
    </figcaption>
  </figure>;
}

function Construction({ story, piece, open, index, select }: {
  story: PieceNotes; piece: StudioPiece; open: OpenPhoto; index: number; select: (index: number) => void;
}) {
  const studies = story.studies;
  const detail = studies[index];
  const shot = piece.photos.find(photo => photo.key === detail.key)!;
  const move = (delta: number) => select((index + delta + studies.length) % studies.length);
  const slide = useSlide(move, () => open(shot, detail.label));
  return <section aria-label="Construction" className={styles.study}>
    <button type="button" {...slide} className={styles.inspection} aria-haspopup="dialog"
      aria-label={"Inspect " + detail.title.toLowerCase()}>
      <StudyPhoto study={detail} shot={shot} preview />
    </button>
    <HStack vAlign="center" hAlign="between" className={styles.detailHead}>
      <Heading level={2} className={styles.detailTitle}>{detail.title}</Heading>
      <Pager index={index} total={studies.length} move={move} noun="detail" />
    </HStack>
    <p aria-live="polite" aria-atomic="true">{detail.text}</p>
  </section>;
}

function Print({ shot, open }: { shot: StudioPhoto; open: OpenPhoto }) {
  return <button type="button" className={styles.print} onClick={() => open(shot)}
    aria-label={"Enlarge " + shot.group + ", " + shot.view} aria-haspopup="dialog">
    <AspectRatio ratio={2 / 3}><MalumPhoto shot={shot} original /></AspectRatio>
  </button>;
}

export function MalumPiece({ piece, productName, initial, returnTo }: {
  piece: StudioPiece; productName: string; initial?: string; returnTo: string;
}) {
  // Keep old #view URLs stable. Only the display order starts with the models.
  const source = piece.photos;
  const photos = [...source.filter(isWorn), ...source.filter(shot => !isWorn(shot))];
  const story = notes[piece.slug];
  const [shot, choose] = useState(() => source.find(photo => photo.key === (initial ?? piece.cover)) ?? photos[0]);
  const [detailIndex, setDetailIndex] = useState(0);
  const current = malumSelection.findIndex(item => item.slug === piece.slug);
  const other = malumSelection[(current + 1) % malumSelection.length];
  const gallery = useGallery(true);
  const focused = source[gallery.index] ?? source[0];
  const study = story.studies.find(item => item.key === focused.key && item.label === gallery.detail);
  const open: OpenPhoto = (photo, detail) => gallery.select(piece, source.indexOf(photo), false, detail);
  const first = photos.find(photo => photo.key === initial && isWorn(photo)) ?? photos[0];
  const companion = story.fit.find(fit => fit.group !== first.group) ?? story.fit[0];
  const profile = photos.find(photo => photo.group === first.group &&
    photo.view === (first.view === "Profile" ? "Front" : "Profile"))!;
  const reverse = photos.find(photo => photo.group === companion.group &&
    photo.view === (companion.group === first.group && first.view !== "Back" ? "Back" : "Front"))!;
  const pair = story.stills.photos.map(key => source.find(photo => photo.key === key)!);

  return <VStack className={`${system.surface} ${studio.page} ${styles.page}`} gap={0}>
    <a className={studio.skip} href="#information">Skip to piece information</a>
    <AtelierHeader studio="product" collectionHref={returnTo} />
    <main>
      <Theme theme={neutralTheme} mode="light">
        <article className={styles.article}>
          <section className={styles.cover} aria-labelledby="piece-title">
            <Grid columns={2} gap={0}>
              <Photographs photos={photos} shot={shot} choose={choose} open={open} />
              <section id="information" tabIndex={-1} className={styles.info}>
                <VStack gap={6} hAlign="start" className={styles.copy}>
                  <Heading level={1} id="piece-title" className={styles.name}>{piece.name}</Heading>
                  <Text as="p" textWrap="balance" className={styles.description}>{story.introduction}</Text>
                  <a className={styles.inquiry} href={pieceInquiryHref(productName, piece.slug)}>Contact for inquiries</a>
                </VStack>
                <a className={styles.down} href="#details">Details <ArrowDown aria-hidden="true" /></a>
              </section>
            </Grid>
          </section>
          <section id="details" aria-label="Piece details" className={styles.sequence}>
            <Grid columns={2} gap={5} align="center">
              <Construction piece={piece} story={story} open={open} index={detailIndex} select={setDetailIndex} />
              <figure className={styles.profile}>
                <Print shot={profile} open={open} />
                <figcaption>{story.captions[profile.key]}</figcaption>
              </figure>
            </Grid>
            <Grid columns={2} gap={5} align="center">
              <figure className={styles.reverse}>
                <Print shot={reverse} open={open} />
                <figcaption>{reverse.view === "Back" ? story.captions[reverse.key] : companion.text}</figcaption>
              </figure>
              <section className={styles.separates} aria-labelledby="stills-title">
                <Heading level={2} id="stills-title" className={styles.detailTitle}>{story.stills.title}</Heading>
                <p>{story.stills.text}</p>
                <Grid columns={2} gap={2}>
                  {pair.map(photo => <Print key={photo.key} shot={photo} open={open} />)}
                </Grid>
              </section>
            </Grid>
          </section>
        </article>
      </Theme>
    </main>
    <footer className={styles.colophon}>
      <Link href={returnTo}><ArrowLeft aria-hidden="true" /> MALUM</Link>
      {other.slug !== piece.slug && <Link href={pieceHref(other)} aria-label={"Next piece, " + other.name}>
        {other.shortName} <ArrowRight aria-hidden="true" />
      </Link>}
    </footer>
    {gallery.open && <StudioViewer piece={{ ...piece, photos }} index={photos.indexOf(focused)} study={study} story={story}
      onSelect={(next, detail) => {
        if (detail) setDetailIndex(Math.max(0, story.studies.findIndex(item => item.label === detail)));
        else choose(photos[next]);
        gallery.select(piece, source.indexOf(photos[next]), true, detail);
      }}
      onDismiss={gallery.dismiss} onProductPage />}
  </VStack>;
}
