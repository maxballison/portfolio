"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import styles from "./MaxAmp.module.css";

type Command = [label: string, run: () => void];

export function PlayerMenu({ label, groups }: {
  label: string;
  groups: Record<string, Command[]>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState("");
  const pendingFocus = useRef<HTMLButtonElement | null>(null);
  const id = useId();
  const names = Object.keys(groups);

  useLayoutEffect(() => {
    if (open) pendingFocus.current?.focus();
    pendingFocus.current = null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen("");
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  function keydown(e: KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLButtonElement;
    const toolbar = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button[aria-expanded]"));
    const current = toolbar.findIndex(t => t.parentElement?.contains(target));
    if (current < 0) return;
    const name = names[current];
    if (e.key === "Escape") {
      toolbar[current].focus();
      setOpen("");
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const index = (current + names.length + (e.key === "ArrowRight" ? 1 : -1)) % names.length;
      toolbar[index].focus();
      if (open) setOpen(names[index]);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const buttons = Array.from(toolbar[current].parentElement!.querySelectorAll<HTMLButtonElement>("div > button:not([aria-expanded])"));
      const up = e.key === "ArrowUp";
      const index = buttons.indexOf(target);
      const next = index < 0 ? (up ? buttons.length - 1 : 0)
        : (index + buttons.length + (up ? -1 : 1)) % buttons.length;
      if (open === name) buttons[next].focus();
      else {
        pendingFocus.current = buttons[next];
        setOpen(name);
      }
    } else return;
    e.preventDefault();
  }

  return (
    <div className={styles.menu} ref={root} role="group" aria-label={label} onKeyDown={keydown}>
      {names.map((name, index) => (
        <div key={name} onMouseEnter={() => { if (open) setOpen(name); }}>
          <button type="button" aria-expanded={open === name} aria-controls={id + index}
            onClick={() => setOpen(open === name ? "" : name)}>{name}</button>
          <div id={id + index} hidden={open !== name} className={styles.commands}>
            {groups[name].map(([text, run]) => (
              <button key={text} type="button" onClick={e => {
                e.currentTarget.parentElement?.parentElement?.querySelector("button")?.focus({ preventScroll: true });
                setOpen("");
                run();
              }}>{text}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
