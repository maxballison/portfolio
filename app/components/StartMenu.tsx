"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { BrainIcon } from "@phosphor-icons/react";
import { contact } from "@/app/data/profile";
import { DesktopIcon, type IconName } from "./DesktopIcon";
import { revisitWindow } from "./windowRegistry";
import styles from "./StartMenu.module.css";

const destinations: { icon: IconName | "brain"; label: string; href: string }[] = [
  { icon: "computer", label: "Welcome", href: "#top" },
  { icon: "folder", label: "Projects", href: "#projects" },
  { icon: "brain", label: "My Actual Brain.exe", href: "#brain" },
  { icon: "disc", label: "MaxAmp", href: "#player-anchor" },
  { icon: "synth", label: "Music tech", href: "#musictech" },
  { icon: "microphone", label: "Boom Boom Sauce", href: "#band" },
  { icon: "computer", label: "About Max Allison", href: "#about" },
  { icon: "mail", label: "Email me", href: contact.email },
];

export function StartMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const initialFocus = useRef<HTMLAnchorElement | null>(null);

  useLayoutEffect(() => {
    if (open) initialFocus.current?.focus();
    initialFocus.current = null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      setOpen(false);
      button.current?.focus();
      return;
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const links = Array.from(root.current?.querySelectorAll("a") ?? []);
    const index = links.findIndex(link => link === document.activeElement);
    const last = event.key === "End" || event.key === "ArrowUp";
    const next = (index + (last ? -1 : 1) + links.length) % links.length;
    const edge = last ? links.length - 1 : 0;
    const link = links[index < 0 || event.key === "End" || event.key === "Home" ? edge : next];
    if (open) link?.focus();
    else {
      initialFocus.current = link;
      setOpen(true);
    }
  }

  return (
    <div className={styles.start} ref={root} onKeyDown={handleKey}>
      <button ref={button} type="button" aria-expanded={open} aria-controls="start-links"
        onClick={() => setOpen(value => !value)}>
        <DesktopIcon name="computer" size={20} />
        Start
      </button>
      <div className={styles.popup} id="start-links" hidden={!open}>
        <span className={styles.spine} aria-hidden="true"><b>Max</b> Allison</span>
        <div>
          {destinations.map(({ href, label, icon }) => (
            <a key={href} href={href} onClick={(event) => {
              revisitWindow(event);
              setOpen(false);
            }}>
              {icon === "brain" ? <BrainIcon size={24} weight="duotone" /> : <DesktopIcon name={icon} size={24} />}
              {label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
