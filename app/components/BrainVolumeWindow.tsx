"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WindowFrame } from "@/app/components/WindowFrame";
import { BrainVolume } from "@/app/components/BrainVolume";
import styles from "./BrainVolume.module.css";

/** Mounted on demand. A portal keeps the viewer independent of draggable parent transforms. */
export function BrainVolumeWindow({ onClose }: { onClose: () => void }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const holderRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    holderRef.current?.focus({ preventScroll: true });
    return () => trigger?.focus({ preventScroll: true });
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <>
      <div className={styles.holder}>
        <div
          ref={holderRef}
          tabIndex={-1}
          role="dialog"
          aria-label="brainvol.exe volumetric viewer"
          className={styles.viewer}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !helpOpen) onClose();
          }}
        >
          <WindowFrame
            title="brainvol.exe"
            windowId="brain3d"
            statusFields={["192 × 256 × 160 voxels", "WebGL 2"]}
            onHelp={() => {
              helpRef.current?.showModal();
              setHelpOpen(true);
            }}
            onClose={onClose}
          >
            <div className={styles.scroll}>
              <BrainVolume paused={helpOpen} />
            </div>
          </WindowFrame>
        </div>
      </div>

      {/* Native modal behavior keeps the desktop inert and returns focus on close. */}
      <dialog
        ref={helpRef}
        aria-labelledby="brainhelp-title"
        className={styles.help}
        onClose={() => setHelpOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="window">
          <div className="title-bar">
            <div className="title-bar-text" id="brainhelp-title">
              How I built brainvol.exe
            </div>
            <div className="title-bar-controls">
              <button type="button" aria-label="Close" onClick={() => helpRef.current?.close()} />
            </div>
          </div>
          <div className="window-body">
            <p>
              My MRI came as a stack of pictures taken from one side of my head
              to the other. I had 176 images in this set. Slice 34 was missing,
              so I averaged the two on either side to fill the gap.
            </p>
            <p>
              I stacked the pictures in order and trimmed the empty edges.
              Each pixel became a tiny block of data called a voxel.
              Its brightness comes from the MRI signal.
            </p>
            <p>
              Your graphics card draws a ray through the stack for every
              pixel on screen. It samples the brightness along the way.
              Lower the opacity to see through the outer layers, or move
              the slice control to cut through the volume.
            </p>
            <p>
              For <strong>Brain only</strong>, I made a mask by shrinking the
              bright regions until the brain separated from the tissue around it.
              I kept the largest connected piece and grew it back toward the edges.
              The checkbox hides everything outside that mask.
            </p>
            <form method="dialog"><button>OK</button></form>
          </div>
        </div>
      </dialog>
    </>,
    document.body
  );
}
