"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { CONTACT_HREF } from "@/lib/brand";
import { malumSelection, wornPhotos } from "@/lib/malum/studio";
import styles from "./atelier-header.module.css";

const collectionPreview = wornPhotos(malumSelection[0])[0];

export function AtelierHeader({ studio, onCollection, collectionHref = "/collection/malum", collectionName = "MALUM" }: { studio?: "collection" | "index" | "product"; onCollection?: () => void; collectionHref?: string; collectionName?: string }) {
  const id = "atelier-navigation";
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = () => menu.current?.hidePopover();
  const menuName = open ? "Close" : "Menu";
  return <>
    <header className={styles.header}>
      <div className={styles.identity}>
        <button className={styles.trigger} popoverTarget={id} aria-label={menuName} aria-expanded={open} aria-controls={id}>
          <span className={styles.glyph} data-open={open} aria-hidden="true"><span /><span /></span>
          {!studio && menuName}
        </button>
        {studio === "collection" ? <h1>MALUM</h1> : studio && <Link href={collectionHref}>MALUM</Link>}
      </div>
      <Link href="/" aria-label="LEMARQUE home" className={styles.crest}><Image src="/brand/crest.webp" alt="LEMARQUE crest" width={40} height={40} priority /></Link>
      {studio && studio !== "collection" ? <Link className={styles.collection} href={collectionHref}>
        <ArrowLeft size={16} aria-hidden="true" /> <span className={styles.backLong}>Back to collection</span><span className={styles.backShort}>Back</span>
      </Link> : onCollection ? <button className={styles.collection} onClick={onCollection}>Collection</button> : studio === "collection" || pathname === collectionHref ? <Link className={styles.collection} href={`${collectionHref}/shop`}>All pieces <ArrowUpRight size={14} aria-hidden="true" /></Link> : <Link className={styles.collection} href={collectionHref}>{collectionName}</Link>}
    </header>
    <div id={id} ref={menu} popover="auto" className={styles.menu} onToggle={event => setOpen(event.currentTarget.matches(":popover-open"))}>
      <div className={styles.menuBody}>
        <nav className={styles.primary} aria-label="Main navigation">
          <span className={styles.label}>LEMARQUE</span>
          <Link href="/collections" onClick={close} aria-current={pathname === "/collections" ? "page" : undefined}>Collections <ArrowUpRight aria-hidden="true" /></Link>
          <Link href="/collection/malum/shop" onClick={close} aria-current={pathname === "/collection/malum/shop" ? "page" : undefined}>All pieces <ArrowUpRight aria-hidden="true" /></Link>
          <Link href="/about" onClick={close} aria-current={pathname === "/about" ? "page" : undefined}>The house <ArrowUpRight aria-hidden="true" /></Link>
        </nav>
        <Link href="/collection/malum" className={styles.feature} onClick={close}>
          <div className={styles.featureImage}><Image src={collectionPreview.src} alt={collectionPreview.alt} fill sizes="(max-width: 767px) 110px, 36vw" /></div>
          <div><span className={styles.label}>Current collection</span><p>MALUM <ArrowUpRight size={18} aria-hidden="true" /></p><span className={styles.featureLink}>View collection</span></div>
        </Link>
      </div>
      <div className={styles.menuBottom}><p>LEMARQUE © 2026</p><nav aria-label="Further information"><Link href="/" onClick={close}>Home</Link><a href={CONTACT_HREF}>Contact <ArrowUpRight size={14} aria-hidden="true" /></a></nav></div>
    </div>
  </>;
}

export function AtelierFooter() {
  return <footer className={styles.footer}><Link href="/collections">Collections</Link><Link href="/about">The house</Link><span>LEMARQUE © 2026</span><a href={CONTACT_HREF}>Contact <ArrowUpRight size={12} aria-hidden="true" /></a></footer>;
}
