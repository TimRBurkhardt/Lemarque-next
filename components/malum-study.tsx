import type { Study } from "@/lib/malum/piece-notes";
import type { StudioPhoto } from "@/lib/malum/studio";
import { MalumPhoto } from "./malum-photo";
import styles from "./malum-study.module.css";

/** Keep the same focus in the preview and the dialog. The mask is part
 * of the photograph, so the two layers always use the same coordinates. */
export function StudyPhoto({ study, shot, full = false, preview = false }: { study: Study; shot: StudioPhoto; full?: boolean; preview?: boolean }) {
  // Keep the preview wide enough to show the full collar or lapel.
  const scale = preview ? Math.min(study.scale, 2) : study.scale;
  return <span className={styles.crop} data-preview={preview} aria-hidden="true">
    <span style={{ width: scale * 100 + "%", maxWidth: shot.width, transform: `translate(-${study.x}%, -${study.y}%)` }}>
      <MalumPhoto shot={shot} priority={full ? "high" : "auto"} original={full || preview} />
    </span>
  </span>;
}
