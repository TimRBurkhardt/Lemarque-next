"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { malumSelection, wornPhotos, pieceHref } from "@/lib/malum/studio";
import { useGallery } from "./use-malum-gallery";
import { CONTACT_HREF } from "@/lib/brand";
import { AtelierHeader } from "./atelier-header";
import { MalumPhoto, usePhotoHover } from "./malum-photo";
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
    if (!main || !strip.current) return;
    const rows = Array.from(strip.current.children);
    let current = 0;
    let observer: IntersectionObserver;

    // A tall viewport can show several complete rows. Only the pair crossing
    // the centre line should carry the titles.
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

    // Keep wheel and trackpad input native. While the wheel is moving, the
    // browser must not snap back between successive deltas.
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const inputMode = () => main.toggleAttribute("data-wheel-snap", pointer.matches);
    let frame = 0;
    const stopAlignment = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };
    let settle = 0;
    let origin = 0;
    let travel = 0;
    const align = (index: number, instant = false) => {
      stopAlignment();
      if (!pointer.matches || (window.visualViewport?.scale ?? 1) > 1) return;
      const row = rows[index] ?? rows[current];
      const rect = row.getBoundingClientRect();
      const distance = rect.top + (rect.height - window.innerHeight) / 2;
      if (Math.abs(distance) < 1) return;
      if (window.scrollY === 0 && row === rows[0]) return;
      if (instant || reduced.matches) {
        row.scrollIntoView({ block: "center", behavior: "instant" });
        return;
      }

      // Ease only the remaining distance after the gesture. Short corrections
      // settle sooner. Both ends have zero velocity, with no overshoot.
      const from = window.scrollY;
      const duration = 150 + 165 * Math.min(1, Math.abs(distance) / rect.height);
      let previous: number | undefined;
      let elapsed = 0;
      const tick = (now: number) => {
        // A late frame during image decoding must not skip half the move.
        elapsed += Math.min(now - (previous ?? now), 1000 / 30);
        previous = now;
        const t = Math.min(1, elapsed / duration);
        const eased = 1 - (1 - t) ** 3 * (1 + 3 * t);
        window.scrollTo({ top: from + distance * eased, behavior: "instant" });
        frame = t < 1 ? window.requestAnimationFrame(tick) : 0;
      };
      frame = window.requestAnimationFrame(tick);
    };
    const cancel = () => {
      stopAlignment();
      window.clearTimeout(settle);
      settle = 0;
    };
    const wheel = (event: WheelEvent) => {
      stopAlignment();
      if (!pointer.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          Math.abs(event.deltaX) >= Math.abs(event.deltaY) || (window.visualViewport?.scale ?? 1) > 1) return;
      // Small pixel deltas often start a continuous gesture. Firefox can
      // deliver the following deltas several frames late. Reserve the short
      // delay for a single wheel notch or a large first step.
      const lineMode = event.deltaMode === WheelEvent.DOM_DELTA_LINE;
      const quickStep = !settle && (lineMode || Math.abs(event.deltaY) >= 100);
      if (!settle) {
        origin = current;
        travel = 0;
      }
      travel += event.deltaY * (lineMode ? 16 : 1);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        settle = 0;
        // A wheel notch advances one pair. A trackpad nudge should not
        // throw an entire photograph past the reader.
        const threshold = Math.min(200, rows[origin].clientHeight * .3);
        const advance = lineMode || quickStep || Math.abs(travel) >= threshold;
        const step = current === origin && advance ? Math.sign(travel) : 0;
        align(current + step);
      }, quickStep ? 60 : 160);
    };

    const resize = () => {
      align(current, true);
      observeCentre();
    };
    // Keyboard and scrollbar navigation come to rest without a wheel event.
    const rest = () => {
      if (settle || frame || !pointer.matches) return;
      // Instant jumps and shared links can finish before the observer fires.
      const centre = window.innerHeight / 2;
      const nearest = rows.findIndex(row => row.getBoundingClientRect().bottom >= centre);
      if (nearest >= 0) align(nearest);
    };

    inputMode();
    pointer.addEventListener("change", inputMode);
    observeCentre();
    main.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("scrollend", rest);
    window.addEventListener("keydown", cancel);
    window.addEventListener("pointerdown", cancel);
    return () => {
      observer.disconnect();
      pointer.removeEventListener("change", inputMode);
      main.removeEventListener("wheel", wheel);
      cancel();
      delete main.dataset.wheelSnap;
      window.removeEventListener("resize", resize);
      window.removeEventListener("scrollend", rest);
      window.removeEventListener("keydown", cancel);
      window.removeEventListener("pointerdown", cancel);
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
    <div className={styles.light} aria-hidden="true" />
    <div className={styles.strip} ref={strip} data-scrollable={maxOffset > 0} onScroll={follow}>
      {spreads.map(({ framing, view, shots }, row) => {
        const Title = row === 0 ? "h2" : "span";
        return <div className={styles.railRow} key={framing + view}
          id={framing + "-" + view.toLowerCase()} data-framing={framing} data-angle={view}
          data-position={row === activeRow ? "active" : row < activeRow ? "above" : "below"}>
          {looks.map((piece, col) => {
            const index = shots[col];
            const shot = piece.photos[index];
            // Prime each product once. The other angles only change its query.
            return <Link key={piece.slug} href={pieceHref(piece, shot, framing)} className={styles.portrait}
              prefetch={row === 0 ? null : false}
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
  const main = usePhotoHover();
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
    <main ref={main} id="pieces" className={indexOnly ? undefined : styles.overview}>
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
