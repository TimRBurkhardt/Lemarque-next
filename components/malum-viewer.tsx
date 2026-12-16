"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Minus, Plus, X } from "lucide-react";
import type { PieceNotes, Study } from "@/lib/malum/piece-notes";
import { StudyPhoto } from "./malum-study";
import { MalumPhoto } from "./malum-photo";
import { pieceHref, type StudioPiece } from "@/lib/malum/studio";
import styles from "./malum-viewer.module.css";

type ViewerProps = {
  piece: StudioPiece;
  index: number;
  onSelect: (index: number, detail?: string) => void;
  onDismiss: () => void;
  onProductPage?: boolean;
  story?: PieceNotes;
  study?: Study;
};

export function StudioViewer({ piece, index, onSelect, onDismiss, onProductPage, study, story }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const swiped = useRef(false);
  const { photos } = piece;
  const shot = photos[index];
  const sections = photos.filter((photo, i) => photo.group !== photos[i - 1]?.group);
  const studies = story?.studies ?? [];
  const count = study ? studies.length : photos.length;
  const position = study ? studies.indexOf(study) : index;
  const move = (delta: number) => {
    setZoomed(false);
    const next = (position + delta + count) % count;
    if (study) {
      const detail = studies[next];
      onSelect(photos.findIndex(photo => photo.key === detail.key), detail.label);
    } else onSelect(next);
  };
  const pager = <div className={styles.arrows}>
    <button onClick={() => move(-1)} aria-label={study ? "Previous detail" : "Previous image"}><ArrowLeft /></button>
    <span>{String(position + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
    <button onClick={() => move(1)} aria-label={study ? "Next detail" : "Next image"}><ArrowRight /></button>
  </div>;

  function centerZoom(point: { x: number; y: number }) {
    const area = surface.current;
    if (!area) return;
    area.scrollLeft = area.scrollWidth * point.x / 100 - area.clientWidth / 2;
    area.scrollTop = area.scrollHeight * point.y / 100 - area.clientHeight / 2;
  }

  useEffect(() => {
    const element = dialog.current!;
    const trigger = document.activeElement;
    element.showModal();

    return () => {
      element.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  function toggleZoom() {
    setZoomed(!zoomed);
    if (!zoomed) requestAnimationFrame(() => centerZoom({ x: 50, y: 30 }));
  }

  return <dialog ref={dialog} className={styles.viewer} aria-label={piece.name + " photographs"}
    onCancel={event => { event.preventDefault(); if (zoomed) setZoomed(false); else onDismiss(); }}
    onKeyDown={event => {
      if (zoomed || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }}>
    <div className={styles.layout} data-study={Boolean(study)}
      onTouchStart={event => {
        swiped.current = false;
        const point = event.touches[0];
        gesture.current = !zoomed && event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
      }}
      onTouchCancel={() => { gesture.current = null; }}
      onTouchEnd={event => {
        const start = gesture.current;
        gesture.current = null;
        if (!start || zoomed) return;
        const dx = event.changedTouches[0].clientX - start.x;
        const dy = event.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.4)) {
          swiped.current = true;
          move(dx < 0 ? 1 : -1);
        }
      }}>
      <div className={styles.top}>
        <h2>{piece.name}</h2>
        {!study && sections.length > 1 && <div className={styles.sections} role="group" aria-label="Photographs">
          {sections.map(photo => <button key={photo.group} aria-pressed={shot.group === photo.group}
            onClick={() => { setZoomed(false); onSelect(photos.indexOf(photo)); }}>{photo.group}</button>)}
        </div>}
        {!study && <button onClick={toggleZoom} aria-pressed={zoomed}>{zoomed ? <Minus /> : <Plus />}{zoomed ? "Fit" : "Zoom"}</button>}
        <button ref={close} onClick={onDismiss} aria-label="Close gallery" autoFocus><X /></button>
      </div>
      {study ? <section className={styles.study}>
        <StudyPhoto study={study} shot={shot} full />
        <div className={styles.explanation}>
          <div aria-live="polite" aria-atomic="true">
            <h3>{study.title}</h3>
            <p>{study.text}</p>
          </div>
          <button type="button" onClick={() => {
            close.current?.focus();
            onSelect(index);
          }}>View full photograph <ArrowUpRight aria-hidden="true" /></button>
          {pager}
        </div>
      </section> : <>
      <div ref={surface} className={styles.surface} data-zoomed={zoomed}>
        <div className={styles.frame} onClick={event => {
          if (!swiped.current && event.target instanceof HTMLImageElement) toggleZoom();
        }}>
          <MalumPhoto shot={shot} gallery original={onProductPage} zoomed={zoomed} />
        </div>
      </div>
      <div className={styles.foot}>
        <p aria-live="polite" aria-atomic="true">{shot.group} <span> / </span> {shot.view}
          {story?.captions[shot.key] && <small>{story.captions[shot.key]}</small>}
        </p>
        {pager}
        {onProductPage
          ? <button className={styles.details} onClick={onDismiss}>Back to piece <X aria-hidden="true" /></button>
          : <Link className={styles.details} href={pieceHref(piece, shot)}>Details &amp; inquiry <ArrowUpRight /></Link>}
      </div>
      </>}
    </div>
  </dialog>;
}
