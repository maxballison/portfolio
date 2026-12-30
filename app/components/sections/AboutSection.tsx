import { DesktopIcon } from "@/app/components/DesktopIcon";
import { WindowFrame } from "@/app/components/WindowFrame";
import { contact } from "@/app/data/profile";

export function AboutSection() {
  return (
    <section id="about">
      <WindowFrame title="About Max Allison" icon={<DesktopIcon name="computer" />} windowId="about" className="about-panel">
        <p>
          I was born and raised in southwestern Ohio, got my Computer
          Science degree at Harvard, and moved to San Francisco for my
          career. I like to sing, act, and make interesting things.
        </p>
        <p>
          I work at <a href={contact.employer}>Autopoiesis Sciences</a> and
          I’m interested in using AI for scientific discovery.
        </p>
        <div className="contact-links">
          <a className="win-link" href={contact.email}>Email me</a>
          <a className="win-link" href={contact.github}>GitHub</a>
          <a className="win-link" href={contact.linkedin}>LinkedIn</a>
        </div>
      </WindowFrame>
    </section>
  );
}
