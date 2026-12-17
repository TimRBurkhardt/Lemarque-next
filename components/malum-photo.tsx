"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import type { StudioPhoto } from "@/lib/malum/studio";
import { AtelierImage } from "./atelier-image";
import styles from "./malum-photo.module.css";

type PhotoProps = {
  shot: StudioPhoto;
  priority?: "high" | "auto";
  gallery?: boolean;
  zoomed?: boolean;
  original?: boolean;
  spread?: boolean;
};

// A stationary cursor can enter every photo on the way down. Wait for a
// pointer move before zooming again. Neither listener runs on every frame.
export function usePhotoHover() {
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const page = main.current;
    if (!page || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const controller = new AbortController();
    const once = { once: true, passive: true, signal: controller.signal };
    const pause = () => {
      page.setAttribute("data-scrolled", "");
      page.addEventListener("pointermove", resume, once);
    };
    const resume = () => {
      page.removeAttribute("data-scrolled");
      window.addEventListener("scroll", pause, once);
    };

    resume();
    return () => controller.abort();
  }, []);

  return main;
}

/** Keep the studio export in place while the lossless layer decodes. */
export function MalumPhoto({ shot, priority, gallery, zoomed, original, spread }: PhotoProps) {
  return <span className={styles.frame} data-gallery={gallery} data-spread={spread}>
    <AtelierImage src={original ? shot.master : shot.src} alt={shot.alt} fill
      unoptimized draggable={false}
      retryable={gallery === true} loading={gallery || priority ? "eager" : "lazy"} fetchPriority={priority} />
    {zoomed && !original && <Image key={shot.master} src={shot.master} alt="" aria-hidden="true"
      className={styles.master} fill unoptimized loading="eager" fetchPriority="high"
      onLoad={event => { event.currentTarget.dataset.ready = "true"; }} />}
    <span aria-hidden="true" className={styles.backdrop} style={{ maskImage: spread ? `url("${shot.mask}"), var(--paper-x), var(--paper-y)` : `url("${shot.mask}")` }} />
  </span>;
}
