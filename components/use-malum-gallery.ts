"use client";

import { useSyncExternalStore } from "react";
import type { StudioPiece } from "@/lib/malum/studio";

function subscribe(change: () => void) {
  window.addEventListener("popstate", change);
  window.addEventListener("hashchange", change);
  window.addEventListener("malum:selection", change);
  return () => {
    window.removeEventListener("popstate", change);
    window.removeEventListener("hashchange", change);
    window.removeEventListener("malum:selection", change);
  };
}

export function useGallery(onProductPage = false) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const params = new URLSearchParams(hash.slice(1));
  const select = (piece: StudioPiece, index: number, replace = false, detail?: string) => {
    const state = { ...window.history.state, fromStudio: !replace || window.history.state?.fromStudio };
    const next = new URLSearchParams();
    if (!onProductPage) next.set("piece", piece.slug);
    next.set("view", String(index + 1));
    if (detail) next.set("detail", detail);
    window.history[replace ? "replaceState" : "pushState"](state, "", "#" + next);
    window.dispatchEvent(new Event("malum:selection"));
  };
  const dismiss = () => {
    if (window.history.state?.fromStudio) window.history.back();
    else {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      window.dispatchEvent(new Event("malum:selection"));
    }
  };
  const requested = Number(params.get("view")) - 1;
  return { hash, detail: params.get("detail"), slug: params.get("piece"), index: Number.isInteger(requested) && requested >= 0 ? requested : 0,
    open: params.has("view") || params.has("piece"), select, dismiss };
}
