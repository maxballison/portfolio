#!/usr/bin/env bash
# Rebuild the portfolio posters and compatible video copies from the
# existing public files. Run after process-assets.sh. Requires FFmpeg.
set -euo pipefail
cd "$(dirname "$0")/../public"
mkdir -p previews

chippy="musictech/IBuiltASynthsizerCalledChippy.mp4"
sensor="musictech/ControllingMusicWithACustomBuiltBrainSensor.mp4"
buchla="musictech/PlayingWithTheBuchla.mp4"
subaru="musictech/CodingMusicInMySubaru.mp4"
band="band/boomboomsauce.mp4"

# Choose an actual demonstration frame. For distant stage footage,
# frame the musicians more closely while preserving the aspect ratio.
poster() {
  local src=$1 name=$2 time=$3 framing=$4
  ffmpeg -v error -nostdin -y -ss "$time" -i "$src" -map 0:v:0 -map_metadata -1 \
    -vf "$framing,setsar=1" -frames:v 1 -q:v 4 -update 1 "previews/$name.jpg"
}
poster "$chippy" chippy 24.92 'scale=960:510:flags=lanczos'
poster "$sensor" sensor 3.30 'crop=360:480:214:362'
poster "$buchla" buchla 10.85 'scale=540:960:flags=lanczos'
poster "$subaru" subaru 36.50 'scale=540:960:flags=lanczos'
poster "$band" band 13.30 'crop=960:540:86:144'

# Both phone recordings are HEVC with an AAC stream. Keep the original
# AAC bitstream, apply the display rotation and omit ancillary camera tracks.
compatible_copy() {
  local src=$1 name=$2
  ffmpeg -v error -nostdin -y -i "$src" -map 0:v:0 -map 0:a:0 \
    -map_metadata -1 -map_chapters -1 -vf 'scale=out_range=tv,setsar=1' \
    -c:v libx264 -pix_fmt yuv420p -crf 22 -preset medium -fps_mode vfr \
    -c:a copy -movflags +faststart "previews/$name.mp4"
}
compatible_copy "$sensor" sensor
compatible_copy "$band" band
