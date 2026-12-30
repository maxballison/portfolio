"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import {
  ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, ArrowDownIcon,
  MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon,
  ArrowCounterClockwiseIcon, PauseIcon, PlayIcon,
} from "@phosphor-icons/react";
import styles from "./BrainVolume.module.css";
import {
  VolumeRenderer,
  loadVolume,
  type VolumeManifest,
} from "@/app/components/brainVolumeRenderer";
import { asset } from "@/app/lib/asset";

const MANIFEST_URL = "/brain/volume/brain2-volume.json";

type Status = "idle" | "loading" | "ready" | "error" | "unsupported";
type Mode = "translucent" | "xray" | "mip";
type Quality = "low" | "medium" | "high";

const MODE_INDEX: Record<Mode, 0 | 1 | 2> = { translucent: 0, xray: 1, mip: 2 };
const QUALITY_STEPS: Record<Quality, number> = { low: 96, medium: 160, high: 288 };
const QUALITY_SCALE: Record<Quality, number> = { low: 0.6, medium: 0.85, high: 1 };

const cameraKeys = [
  { key: "ArrowLeft", label: "Rotate left", Icon: ArrowLeftIcon },
  { key: "ArrowRight", label: "Rotate right", Icon: ArrowRightIcon },
  { key: "ArrowUp", label: "Tilt up", Icon: ArrowUpIcon },
  { key: "ArrowDown", label: "Tilt down", Icon: ArrowDownIcon },
  { key: "-", label: "Zoom out", Icon: MagnifyingGlassMinusIcon },
  { key: "+", label: "Zoom in", Icon: MagnifyingGlassPlusIcon },
];

/**
 * Interactive volumetric rendering of the brain2 MRI stack: the 176 sagittal
 * slices fused into a 3D texture and raymarched in WebGL2. Drag to rotate,
 * wheel/pinch to zoom. The volume atlas (~5 MB) only loads once the window
 * scrolls near the viewport.
 */
export function BrainVolume({ paused = false }: { paused?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<VolumeRenderer | null>(null);
  const rafRef = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef(0);
  const [visible, setVisible] = useState(false);
  const [spin, setSpin] = useState<boolean | null>(null);

  const reduceMotion = useReducedMotion();
  const spinning = spin ?? !reduceMotion;

  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [density, setDensity] = useState(0.45);
  const [low, setLow] = useState(0.05);
  const [high, setHigh] = useState(0.6);
  const [clip, setClip] = useState(1);
  const [mode, setMode] = useState<Mode>("translucent");
  const [quality, setQuality] = useState<Quality>("medium");
  const [brainOnly, setBrainOnly] = useState(false);

  /** Draw one frame (render-on-demand; no continuous loop unless spinning). */
  const requestRender = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      rendererRef.current?.render();
    });
  }, []);

  // Start the download only when the window is on screen.
  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    const io = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setStatus((s) => (s === "idle" ? "loading" : s));
    });
    io.observe(holder);
    return () => io.disconnect();
  }, []);

  // Load manifest + atlas, build the renderer.
  useEffect(() => {
    if (status !== "loading") return;
    const controller = new AbortController();
    const { signal } = controller;
    (async () => {
      try {
        const canvas = canvasRef.current;
        if (!canvas) return;
        // Create the WebGL2 context first so unsupported devices never fetch the atlases.
        rendererRef.current ??= new VolumeRenderer(canvas);
        const renderer = rendererRef.current;
        const response = await fetch(asset(MANIFEST_URL), { signal });
        if (!response.ok) throw new Error("Volume manifest unavailable");
        const manifest: VolumeManifest = await response.json();
        // main atlas drives the progress bar; the mask atlas is ~20x smaller
        const [voxels, maskVoxels] = await Promise.all([
          loadVolume(manifest, asset(manifest.atlas), signal, setProgress),
          loadVolume(manifest, asset(manifest.maskAtlas), signal),
        ]);
        if (signal.aborted) return;
        renderer.setVolume(
          voxels,
          manifest.width,
          manifest.height,
          manifest.depth,
          manifest.spacing
        );
        renderer.setMask(maskVoxels, manifest.width, manifest.height, manifest.depth);
        setLow(manifest.window.low / 255);
        setHigh(manifest.window.high / 255);
        setStatus("ready");
      } catch (err) {
        if (signal.aborted) return;
        setStatus(err instanceof Error && err.message === "webgl2-unsupported" ? "unsupported" : "error");
      }
    })();
    return () => controller.abort();
  }, [status]);

  // Push UI params into the renderer.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || status !== "ready") return;
    r.params = {
      density,
      low,
      high,
      clip,
      mode: MODE_INDEX[mode],
      steps: QUALITY_STEPS[quality],
      brainOnly,
    };
    requestRender();
  }, [status, density, low, high, clip, mode, quality, brainOnly, requestRender]);

  // Size the drawing buffer to the element (scaled by quality), re-render.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || status !== "ready") return;
    const scale = QUALITY_SCALE[quality] * Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const size = canvas.clientWidth;
      const px = Math.max(1, Math.round(size * scale));
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
        requestRender();
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [status, quality, requestRender]);

  // Render only when visible. Use elapsed time so refresh rate doesn't affect spin speed.
  useEffect(() => {
    if (status !== "ready" || !visible || !spinning || paused) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const r = rendererRef.current;
      const dt = now - last;
      if (r && dt >= 1000 / 30 - 1) {
        r.theta += Math.min(dt, 100) * 0.00018;
        r.render();
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, visible, spinning, paused]);

  // Wheel zoom needs a non-passive listener to preventDefault page scroll.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || status !== "ready") return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || !e.deltaY) return;
      e.preventDefault();
      setSpin(false);
      rendererRef.current?.zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08);
      requestRender();
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [status, requestRender]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Pointer interaction: one pointer rotates, two pinch-zoom.
  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    setSpin(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    const r = rendererRef.current;
    if (!r) return;
    if (pointers.current.size === 1) {
      r.rotate(cur.x - prev.x, cur.y - prev.y);
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist.current > 0 && d > 0) r.zoom(pinchDist.current / d);
      pinchDist.current = d;
    }
    requestRender();
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    pinchDist.current = 0;
  };

  const move = (key: string) => {
    const r = rendererRef.current;
    if (!r || status !== "ready") return false;
    switch (key) {
      case "ArrowLeft": r.rotate(-28, 0); break;
      case "ArrowRight": r.rotate(28, 0); break;
      case "ArrowUp": r.rotate(0, -28); break;
      case "ArrowDown": r.rotate(0, 28); break;
      case "-": r.zoom(1.12); break;
      case "=":
      case "+": r.zoom(1 / 1.12); break;
      case "Home": r.resetView(); break;
      default: return false;
    }
    setSpin(false);
    requestRender();
    return true;
  };

  const pct = Math.round(progress * 100);
  const ready = status === "ready";
  const failed = status === "error" || status === "unsupported";

  return (
    <div className={styles.layout}>
      <div className={styles.camera}>
        <div ref={holderRef} className={`sunken-panel ${styles.viewport}`}>
          <canvas
            ref={canvasRef}
            tabIndex={ready ? 0 : -1}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onLostPointerCapture={onPointerUp}
            onDoubleClick={() => move("Home")}
            onKeyDown={(event) => {
              if (event.ctrlKey || event.metaKey || event.altKey) return;
              if (event.key === " ") {
                setSpin(!spinning);
                event.preventDefault();
              } else if (move(event.key)) {
                event.preventDefault();
              }
            }}
            aria-label="3D rendering of my brain from MRI slices"
            aria-describedby="bv-guide"
            role="img"
          />
          {!ready && (
            <div className={styles.overlay}>
              {failed ? (
                <>
                  <Image
                    src={asset("/brain/brain2/image_99.png")}
                    alt="One of my MRI slices"
                    width={192}
                    height={256}
                    unoptimized
                  />
                  <p role="status">
                    {status === "unsupported"
                      ? "This browser can show the scan, but the 3D view needs WebGL 2."
                      : "I couldn’t load the 3D view."}
                  </p>
                  {status === "error" && (
                    <button type="button" onClick={() => { setProgress(0); setStatus("loading"); }}>
                      Try again
                    </button>
                  )}
                </>
              ) : (
                <>
                  <span>LOADING VOLUME{progress > 0 ? ` ${pct}%` : ""}</span>
                  <progress value={pct} max={100} aria-label="Loading 3D scan" />
                </>
              )}
            </div>
          )}
        </div>
        <div className={styles.cameraButtons} role="group" aria-label="Camera controls">
          {cameraKeys.map(({ key, label, Icon }) => (
            <button key={key} type="button" disabled={!ready}
              onClick={() => move(key)} aria-label={label} title={label}>
              <Icon size={18} weight="bold" aria-hidden />
            </button>
          ))}
          <button type="button" disabled={!ready} onClick={() => setSpin(!spinning)}>
            {spinning ? <PauseIcon size={14} weight="fill" aria-hidden /> : <PlayIcon size={14} weight="fill" aria-hidden />}
            {spinning ? "Pause spin" : "Start spin"}
          </button>
          <button type="button" disabled={!ready} onClick={() => move("Home")}>
            <ArrowCounterClockwiseIcon size={16} aria-hidden />
            Reset view
          </button>
        </div>
        <p id="bv-guide" className={styles.guide}>
          Drag or use the arrow keys to rotate. Pinch, scroll or use + and − to zoom.
        </p>
      </div>
      <fieldset className={styles.controls} disabled={!ready}>
        <legend>Render controls</legend>
        <div className={styles.check}>
          <input
            id="bv-brainonly"
            type="checkbox"
            checked={brainOnly}
            onChange={(e) => setBrainOnly(e.target.checked)}
          />
          <label htmlFor="bv-brainonly">Brain only (skull-stripped)</label>
        </div>
        <div className={styles.select}>
          <label htmlFor="bv-mode">Mode</label>
          <select id="bv-mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
            <option value="translucent">Translucent</option>
            <option value="xray">X-ray</option>
            <option value="mip">Max intensity</option>
          </select>
        </div>
        <div className={styles.select}>
          <label htmlFor="bv-quality">Quality</label>
          <select id="bv-quality" value={quality} onChange={(e) => setQuality(e.target.value as Quality)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <label htmlFor="bv-clip">Sagittal cut</label>
        <input id="bv-clip" type="range" min={0.02} max={1} step={0.005} value={clip}
          onChange={(e) => setClip(Number(e.target.value))} />
        <label htmlFor="bv-density">Opacity {mode === "mip" ? "(off in this mode)" : ""}</label>
        <input id="bv-density" type="range" min={0} max={1} step={0.01} value={density}
          disabled={mode === "mip"} onChange={(e) => setDensity(Number(e.target.value))} />
        <label htmlFor="bv-floor">Tissue floor</label>
        <input id="bv-floor" type="range" min={0} max={0.6} step={0.005} value={low}
          onChange={(e) => setLow(Number(e.target.value))} />
        <label htmlFor="bv-ceiling">Brightness ceiling</label>
        <input id="bv-ceiling" type="range" min={0.2} max={1} step={0.005} value={high}
          onChange={(e) => setHigh(Number(e.target.value))} />
        <p className={styles.tip}>
          Try <strong>Brain only</strong> to hide the skull. Move the sagittal cut
          slider to slice through the scan. Choose <strong>?</strong> to see how I built it.
        </p>
      </fieldset>
    </div>
  );
}
