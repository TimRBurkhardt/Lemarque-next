"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { malumSelection, wornPhotos, pieceHref } from "@/lib/malum/studio";
import { useGallery } from "./use-malum-gallery";
import { CONTACT_HREF } from "@/lib/brand";
import { AtelierHeader } from "./atelier-header";
import { MalumPhoto } from "./malum-photo";
import { StudioViewer } from "./malum-viewer";
import system from "./atelier-system.module.css";
import styles from "./malum-studio.module.css";

function GalleryButton({ count, open }: { count: number; open: () => void }) {
  return <button className={styles.galleryButton} onClick={open} aria-haspopup="dialog">
    <Plus aria-hidden="true" /> Gallery <span>({count})</span>
  </button>;
}

const looks = malumSelection.map(piece => ({ ...piece, photos: wornPhotos(piece) }));
const angles = ["Front", "Profile", "Back"];
const columnsInView = 2;

// Each spread shares a distance and an angle. A missing angle must never pull
// the following photograph up into a different row in just one column.
const spreads = (["portrait", "full"] as const).flatMap(framing =>
  angles.map(view => ({
    framing, view,
    shots: looks.map(piece => piece.photos.findIndex(shot =>
      shot.group === piece[framing] && shot.view === view)),
  })).filter(row => row.shots.every(index => index >= 0))
);

function CollectionRail() {
  const strip = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const [activeRow, setActiveRow] = useState(0);
  const maxOffset = Math.max(0, looks.length - columnsInView);

  useEffect(() => {
    const main = strip.current?.closest("main");
    if (!strip.current || !main) return;
    const rows = Array.from(strip.current.children);
    let current = 0;
    let observer: IntersectionObserver;

    // A tall viewport can show several complete rows. Only the pair crossing
    // the centre line should carry the titles and the unshaded photographs.
    function observeCentre() {
      observer?.disconnect();
      const inset = Math.max(0, Math.floor(window.innerHeight / 2) - 1);
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          current = rows.indexOf(entry.target);
          setActiveRow(current);
        }
      }, { rootMargin: `-${inset}px 0px` });
      rows.forEach(row => observer.observe(row));
    }
    // A single wheel notch can be too short to escape the current snap point.
    // Leave fine trackpad movement, horizontal gestures and zoom to the browser.
    let lastWheel = -Infinity;
    let stepping = false;
    function stepPair(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          event.defaultPrevented || !event.cancelable || event.deltaX || !event.deltaY ||
          (window.visualViewport?.scale ?? 1) > 1) return;
      const start = event.timeStamp - lastWheel > 180;
      lastWheel = event.timeStamp;
      if (!start) {
        if (stepping) event.preventDefault();
        return;
      }
      stepping = false;
      if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(event.deltaY) < 48) return;
      const next = rows[current + Math.sign(event.deltaY)];
      if (!next) return;
      event.preventDefault();
      stepping = true;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      next.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
    }

    observeCentre();
    main.addEventListener("wheel", stepPair, { passive: false });
    window.addEventListener("resize", observeCentre);
    return () => {
      observer.disconnect();
      main.removeEventListener("wheel", stepPair);
      window.removeEventListener("resize", observeCentre);
    };
  }, []);

  function slideTo(index: number) {
    const first = strip.current;
    if (!first || !maxOffset) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    first.scrollTo({ left: Math.round(index * (first.scrollWidth - first.clientWidth) / maxOffset), behavior: reduceMotion ? "instant" : "smooth" });
  }
  function follow() {
    const source = strip.current;
    if (!source || !maxOffset) return;
    const span = source.scrollWidth - source.clientWidth;
    if (span > 0) setOffset(Math.max(0, Math.min(maxOffset, Math.round(source.scrollLeft * maxOffset / span))));
  }

  return <section className={styles.rail} aria-label="MALUM collection" onKeyDown={event => {
    if (!maxOffset || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    slideTo(Math.min(maxOffset, Math.max(0, offset + (event.key === "ArrowRight" ? 1 : -1))));
  }}>
    {maxOffset > 0 && <div className={styles.steps}>
      <button disabled={offset === 0} onClick={() => slideTo(offset - 1)} aria-label="Previous piece"><ArrowLeft /></button>
      <button disabled={offset === maxOffset} onClick={() => slideTo(offset + 1)} aria-label="Next piece"><ArrowRight /></button>
    </div>}
    <div className={styles.strip} ref={strip} data-scrollable={maxOffset > 0} onScroll={follow}>
      {spreads.map(({ framing, view, shots }, row) => {
        const Title = row === 0 ? "h2" : "span";
        return <div className={styles.railRow} key={framing + view}
          id={framing + "-" + view.toLowerCase()} data-framing={framing} data-angle={view}
          data-position={row === activeRow ? "active" : row < activeRow ? "above" : "below"}>
          {looks.map((piece, col) => {
            const index = shots[col];
            const shot = piece.photos[index];
            return <Link key={piece.slug} href={pieceHref(piece, shot, framing)} className={styles.portrait}
              aria-label={`View ${piece.name} details, ${shot.group}, ${shot.view}`}>
              <span className={styles.print}>
                <span className={styles.photo} data-shot={shot.key}>
                  <MalumPhoto shot={shot} priority={row === 0 ? "high" : undefined} />
                </span>
              </span>
              <Title className={styles.railTitle}>
                <span className={styles.longName}>{piece.name}</span>
                <span className={styles.shortName}>{piece.shortName}</span>
              </Title>
            </Link>;
          })}
        </div>;
      })}
    </div>
  </section>;
}

export function MalumStudio({ indexOnly = false }: { indexOnly?: boolean }) {
  const gallery = useGallery();
  const [angle, setAngle] = useState("Front");
  const { hash, slug } = gallery;
  const selected = looks.find(piece => piece.slug === slug);

  // Restore older links without adding archived pieces to the launch selection.
  useEffect(() => {
    const legacy = indexOnly ? hash.slice(1) : slug;
    if (!legacy || !/^malum-[a-z0-9-]+$/.test(legacy) || looks.some(item => item.slug === legacy)) return;
    if (indexOnly) window.location.replace("/product/" + legacy);
    else window.location.replace("/collection/malum/wall" + hash);
  }, [slug, hash, indexOnly]);

  return <div className={`${system.surface} ${styles.page}`}>
    <a className={styles.skip} href="#pieces">Skip to pieces</a>
    <AtelierHeader studio={indexOnly ? "index" : "collection"} />
    <main id="pieces" className={indexOnly ? undefined : styles.overview}>
      {indexOnly ? <><div className={styles.indexHeading}>
        <h1>All pieces</h1>
        <div role="group" aria-label="View both looks">
          {angles.map(label => <button key={label} aria-pressed={angle === label} onClick={() => setAngle(label)}>{label}</button>)}
        </div>
      </div>
      <div className={styles.pair}>
        {looks.map(piece => {
          const { name, photos, slug } = piece;
          const shot = photos.find(photo => photo.group === piece.full && photo.view === angle)!;
          const url = pieceHref(piece, shot, "full");
          return <article id={slug} key={slug} aria-label={name}>
            <Link href={url} className={styles.portrait} aria-label={`View ${name} details`}>
              <span className={styles.photo} data-shot={shot.key}>
                <MalumPhoto shot={shot} priority="high" />
              </span>
            </Link>
            <div className={styles.caption}>
              <h2><Link href={url}>{name}</Link></h2>
              <GalleryButton count={photos.length} open={() => gallery.select(piece, photos.indexOf(shot))} />
            </div>
          </article>;
        })}
      </div></> : <CollectionRail />}
    </main>
    <footer className={styles.signoff}>
      <Link href="/about">LEMARQUE © 2026</Link>
      <a href={CONTACT_HREF}>Contact</a>
    </footer>
    {selected && <StudioViewer piece={selected} index={selected.photos[gallery.index] ? gallery.index : 0}
      onSelect={index => gallery.select(selected, index, true)} onDismiss={gallery.dismiss} />}
  </div>;
}
