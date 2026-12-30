import { DesktopIcon } from "@/app/components/DesktopIcon";
import { WindowFrame } from "@/app/components/WindowFrame";
import { MediaGrid } from "@/app/components/MediaGrid";
import { clips } from "@/app/data/media";

export function MusicTechSection() {
  return (
    <section id="musictech">
      <WindowFrame title="Music tech" windowId="musictech" className="media-panel"
        icon={<DesktopIcon name="synth" />} fragmentIds={clips.map(clip => clip.id)}>
        <MediaGrid items={clips} />
      </WindowFrame>
    </section>
  );
}
