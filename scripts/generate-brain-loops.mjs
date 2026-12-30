// Run `node scripts/generate-brain-loops.mjs` to rebuild just the web previews
// from checked-in scans. No private masters required. Requires ffmpeg + libx264.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../public/brain/", import.meta.url));
const out = join(root, "loops");
mkdirSync(out, { recursive: true });

// Start each loop on its poster and omit the empty outer slices from previews.
// Only the preview is shortened. The volume uses its full original dataset.
const previews = {
  brain1: { start: 9 },
  brain2: { start: 100, first: 36, last: 162 },
  brain3: { start: 206, last: 215 },
};

for (const folder of readdirSync(root).filter((name) => /^brain\d+$/.test(name))) {
  const { start, first = 0, last = Infinity } = previews[folder] ?? {};
  const frames = readdirSync(join(root, folder))
    .map((file) => Number(/^image_(\d+)\.png$/.exec(file)?.[1]))
    .filter((n) => n >= first && n <= last)
    .sort((a, b) => a - b);
  if (!frames.length) throw new Error(`Missing source frames in ${folder}`);

  // Read files individually, since some scans have gaps in their numbering.
  const offset = frames.includes(start) ? frames.indexOf(start) : Math.floor(frames.length / 2);
  const sequence = frames.slice(offset).concat(frames.slice(0, offset))
    .map((n) => readFileSync(join(root, folder, `image_${n}.png`)));
  const base = join(out, folder);
  // A common 8 fps timebase lets the page adjust individual playback speeds.
  const args = [
    "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", "8",
    "-vcodec", "png", "-i", "pipe:0", "-an", "-map_metadata", "-1",
    "-vf", "scale=w='min(iw,256)':h='min(ih,256)':force_original_aspect_ratio=decrease:force_divisible_by=2",
  ];
  execFileSync("ffmpeg", [...args, "-frames:v", "1", "-q:v", "3", base + ".jpg"],
    { input: sequence[0] });
  execFileSync("ffmpeg", [
    ...args, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "slow",
    "-crf", "27", "-movflags", "+faststart", base + ".mp4",
  ], { input: Buffer.concat(sequence) });
  console.log(`${folder} preview encoded (${sequence.length} frames)`);
}
