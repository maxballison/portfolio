"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { BrainIcon, CubeIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { brainScans } from "@/app/data/brains";
import { WindowFrame } from "@/app/components/WindowFrame";
import { asset } from "@/app/lib/asset";
import styles from "./BrainLoops.module.css";

const BrainVolumeWindow = dynamic(() =>
  import("./BrainVolumeWindow").then((module) => module.BrainVolumeWindow)
);

export type FpsMap = Record<string, number>;

const labels: Record<string, string> = {
  brain1: "Scout",
  brain2: "Sagittal",
  brain3: "Axial",
};
const sliceCount = brainScans.reduce((sum, scan) => sum + scan.frames.length, 0);
const stackSize = brainScans.find((scan) => scan.id === "brain2")?.frames.length;
const defaultRates: FpsMap = { brain1: 4, brain2: 24, brain3: 12 };

function ScanBay({ id, label, fps, playing, setAnimate }: {
  id: string;
  label: string;
  fps: number;
  playing: boolean;
  setAnimate: (value: boolean) => void;
}) {
  const clip = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = clip.current;
    if (!video || !playing) return;
    let active = true;
    if (!video.hasAttribute("src")) video.src = asset(`/brain/loops/${id}.mp4`);
    // The silent preview files use an 8 fps timebase.
    video.defaultPlaybackRate = fps / 8;
    video.playbackRate = fps / 8;
    void video.play().catch(() => {
      // Autoplay may be disabled, for example in Low Power Mode.
      if (active) setAnimate(false);
    });
    return () => {
      active = false;
      video.pause();
    };
  }, [playing, id, fps, setAnimate]);

  return (
    <figure className={styles.bay}>
      <video
        ref={clip}
        data-scan
        muted
        playsInline
        loop
        disablePictureInPicture
        preload="none"
        poster={asset(`/brain/loops/${id}.jpg`)}
        aria-label={`${label} MRI scan of my head`}
      />
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function ScanStrip({
  fps,
  covered,
  onOpen,
}: {
  fps: FpsMap;
  covered: boolean;
  onOpen: () => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  // Until the observer checks the user's motion preference, serve posters only.
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const updateVisibility = () => setInView(visible && !document.hidden);
    const updatePreference = () => setAnimate(!motion.matches);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateVisibility();
    });
    observer.observe(strip.current!);
    updatePreference();
    motion.addEventListener("change", updatePreference);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updatePreference);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  const playing = inView && animate && !covered;

  return (
    <>
      <div className={styles.strip} ref={strip}>
        {brainScans.map(({ id }, i) => (
          <ScanBay
            key={id}
            id={id}
            label={labels[id] ?? `Scan ${i + 1}`}
            fps={fps[id] ?? 8}
            playing={playing}
            setAnimate={setAnimate}
          />
        ))}
      </div>
      <p className={styles.description}>
        I turned {stackSize} slices of my own MRI into a 3D model you can rotate.
      </p>
      <div className={styles.actions}>
        <button type="button" id="launch-brain" className="default" onClick={onOpen}>
          <CubeIcon size={18} aria-hidden="true" />
          Explore in 3D
        </button>
        <button type="button" onClick={() => setAnimate((value) => !value)}>
          {animate ? (
            <PauseIcon size={14} weight="fill" aria-hidden="true" />
          ) : (
            <PlayIcon size={14} weight="fill" aria-hidden="true" />
          )}
          {animate ? "Pause scans" : "Play scans"}
        </button>
      </div>
    </>
  );
}

export function BrainLoops({ fps = defaultRates }: { fps?: FpsMap }) {
  const [viewerOpen, setViewerOpen] = useState(false);

  return (
    <>
      <WindowFrame
        title="My Actual Brain.exe"
        icon={<BrainIcon size={17} color="white" aria-hidden="true" />}
        className={styles.window}
        windowId="brain"
        statusFields={[`${brainScans.length} scans`, `${sliceCount} MRI slices`]}
      >
        <ScanStrip fps={fps} covered={viewerOpen} onOpen={() => setViewerOpen(true)} />
      </WindowFrame>
      {viewerOpen && <BrainVolumeWindow onClose={() => setViewerOpen(false)} />}
    </>
  );
}
