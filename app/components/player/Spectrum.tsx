"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { tracks } from "@/app/data/tracks";
import { usePlayer } from "./PlayerProvider";
import styles from "./MaxAmp.module.css";

// Idle previews, measured from public/audio at 8 kHz mono. Each hex digit is
// the RMS of 1/32 of the song, scaled to that song's loudest slice (0–15).
const previews: Record<string, string> = {
  "battle-against-a-cute-child": "99badeeefeefe76669999eeeffeeed99",
  beatbattle: "3457899bbb8bca377efed89cccdceb43",
  constellations: "35558e8867c6763434733a877afb99b8",
  crazybass: "ffffffffeeeeeeeeeeeeeeeeeeefeeee",
  "i-3d-printed-this-horn": "01229a989a987798bb89bbfacab26300",
  "nothing-farm": "34446cea9be9effdbdc7cdb79b854430",
  "playing-with-the-buchla": "13111246ceefffeecdfec73200000000",
  "please-do-not-lean": "55666777888888778776dbedfcaddeeb",
  "roland-and-marianne": "22433333334333314568ddfedefb5121",
  shootingspree: "225bcddeedfa77bcfddeeeeeedfdd544",
  underscore: "666777878789688777778fdcfdcd8768",
  zar: "6666ddddeeeeffffffeffee87787bab9",
};

const columns = 32;
const rows = 11;

export function Spectrum() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { isPlaying, getAnalyser, trackIndex } = usePlayer();
  const reduceMotion = useReducedMotion();
  const preview = previews[tracks[trackIndex].id];
  const analyser = isPlaying && !reduceMotion ? getAnalyser() : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const bins = new Uint8Array(analyser?.frequencyBinCount ?? 0);
    // Keep narrow bins for bass, widening towards the high frequencies.
    const edges = Array.from({ length: columns + 1 }, (_, i) =>
      Math.floor(i + (bins.length * 0.8 - columns) * (i / columns) ** 2)
    );
    const levels = Array.from({ length: columns }, (_, i) =>
      parseInt(preview?.[i] ?? "0", 16)
    );
    let frame = 0;
    let lastDraw = 0;

    function tick(now: number) {
      if (!analyser) return;
      frame = requestAnimationFrame(tick);
      if (now - lastDraw < 32) return;
      lastDraw = now;
      analyser.getByteFrequencyData(bins);
      for (let i = 0; i < columns; i++) {
        let sum = 0;
        for (let j = edges[i]; j < edges[i + 1]; j++) sum += bins[j];
        levels[i] = Math.round((sum / (edges[i + 1] - edges[i])) * rows / 255);
      }
      draw();
    }

    const draw = () => {
      const w = canvas.width / columns;
      const h = canvas.height / rows;
      const gap = Math.max(1, Math.round(h / 4));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; y < rows; y++) {
        const color = y > 7 ? "#f3fcff" : "#c1dbff";
        for (let x = 0; x < columns; x++) {
          ctx.fillStyle = levels[x] * rows / (analyser ? rows : 15) > y ? color : "#89b0e33b";
          ctx.fillRect(Math.round(x * w), Math.round((rows - 1 - y) * h),
            Math.floor(w) - gap, Math.floor(h) - gap);
        }
      }
    };

    const resize = new ResizeObserver(() => {
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      draw();
    });
    resize.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (analyser && entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    visibility.observe(canvas);
    return () => {
      resize.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [analyser, preview]);

  return (
    <div className={styles.meter} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
