import { DesktopIcon } from "@/app/components/DesktopIcon";
import { WindowFrame } from "@/app/components/WindowFrame";
import { MediaGrid } from "@/app/components/MediaGrid";
import { bandMedia } from "@/app/data/media";

export function BandSection() {
  return (
    <section id="band">
      <WindowFrame title="Boom Boom Sauce" windowId="band" className="media-panel band-panel"
        icon={<DesktopIcon name="microphone" />} fragmentIds={bandMedia.map(item => item.id)}>
        <p>I played in a band called Boom Boom Sauce. We opened for Daya and Tinashe.</p>
        <MediaGrid items={bandMedia} />
      </WindowFrame>
    </section>
  );
}
