import type { MouseEvent } from "react";

// The window owns its collapsed state and position. Both menu actions and
// browser history use the same restore path, including deep links into a panel.
type Reveal = (target: string) => void;
const registry = new Map<string, Reveal>();
let zCounter = 10;

export function nextZ(): number {
  return ++zCounter;
}

function followHash() {
  const id = window.location.hash.slice(1);
  registry.get(id)?.(id);
}

// A second click on the same fragment won't fire hashchange. Restore it
// explicitly and stop the browser moving focus back to the unfocusable section.
export function revisitWindow(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  if (!event.currentTarget.hash || window.location.hash !== event.currentTarget.hash) return;
  event.preventDefault();
  followHash();
}

export function registerWindow(id: string, fragments: readonly string[], reveal: Reveal) {
  const keys = [id, ...fragments];
  if (id === "welcome") keys.push("top");
  if (id === "player") keys.push("player-anchor");

  if (!registry.size) window.addEventListener("hashchange", followHash);
  for (const key of keys) registry.set(key, reveal);

  // An initially minimized window may not have rendered the hash target yet.
  const target = window.location.hash.slice(1);
  if (keys.includes(target)) reveal(target);

  return () => {
    for (const key of keys) {
      if (registry.get(key) === reveal) registry.delete(key);
    }
    if (!registry.size) window.removeEventListener("hashchange", followHash);
  };
}
