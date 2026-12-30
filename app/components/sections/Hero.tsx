"use client";

import { PlayerDeck } from "@/app/components/player/PlayerDeck";
import { WindowFrame } from "@/app/components/WindowFrame";
import { BrainLoops } from "@/app/components/BrainLoops";
import { DesktopIcon, type IconName } from "@/app/components/DesktopIcon";
import { revisitWindow } from "@/app/components/windowRegistry";
import { contact } from "@/app/data/profile";

const shortcuts: { icon: IconName; label: string; href: string }[] = [
  { icon: "computer", label: "About me", href: "#about" },
  { icon: "folder", label: "Projects", href: "#projects" },
  { icon: "disc", label: "My music", href: "#player-anchor" },
  { icon: "synth", label: "Music tech", href: "#musictech" },
  { icon: "microphone", label: "My band", href: "#band" },
  { icon: "mail", label: "Email me", href: contact.email },
];

export function Hero() {
  return (
    <header id="top">
      <div className="desktop-intro">
        <WindowFrame
          title="Welcome - Max Allison"
          windowId="welcome"
          icon={<DesktopIcon name="computer" />}
          className="welcome-panel"
          menuBar={
            <nav className="menu-bar" aria-label="Welcome">
              <a href="#player-anchor" onClick={revisitWindow}><u>M</u>usic</a>
              <a href="#projects" onClick={revisitWindow}><u>P</u>rojects</a>
              <a href="#about" onClick={revisitWindow}><u>A</u>bout</a>
              <a href={contact.github}><u>G</u>itHub</a>
              <a href={contact.email}><u>E</u>mail</a>
            </nav>
          }
          statusFields={["Ready", "San Francisco, CA"]}
        >
          <h1>Max Allison</h1>
          <p>
            Software engineer and musician.{" "}
            <span>I work at <a href={contact.employer}>Autopoiesis Sciences</a> and
            I’m interested in using AI for scientific discovery.</span>
          </p>
        </WindowFrame>
        <nav aria-label="Desktop shortcuts" className="desktop-shortcuts">
          {shortcuts.map(({ icon, label, href }) => (
            <a key={icon} href={href} onClick={revisitWindow}>
              <DesktopIcon name={icon} size={48} />
              <span>{label}</span>
            </a>
          ))}
        </nav>
      </div>
      <div className="desktop-tools">
        <section id="brain" aria-label="Interactive MRI">
          <BrainLoops />
        </section>
        <section id="player-anchor" aria-label="Music player">
          <PlayerDeck />
        </section>
      </div>
    </header>
  );
}
