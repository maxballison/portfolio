import Image from "next/image";
import { asset } from "@/app/lib/asset";

export type IconName = "computer" | "folder" | "disc" | "synth" | "microphone" | "mail";

export function DesktopIcon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <Image
      src={asset(`/desktop/${name}.png`)}
      alt=""
      width={size}
      height={size}
      className="desktop-icon"
      loading="eager"
    />
  );
}
