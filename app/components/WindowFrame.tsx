"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { nextZ, registerWindow } from "./windowRegistry";
import styles from "./WindowFrame.module.css";

type WindowProps = {
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  menuBar?: ReactNode;
  statusFields?: string[];
  className?: string;
  windowId?: string;
  /** IDs inside the body that must reopen this window when linked to. */
  fragmentIds?: readonly string[];
  defaultCollapsed?: boolean;
  restoreLabel?: string;
  onHelp?: () => void;
  onClose?: () => void;
};

type FrameState = { collapsed: boolean; target?: string };
type Grab = { x: number; y: number; maxX: number; maxY: number };

export function WindowFrame({
  title,
  children,
  icon,
  menuBar,
  statusFields,
  className = "",
  windowId,
  fragmentIds,
  defaultCollapsed = false,
  restoreLabel = "Restore",
  onHelp,
  onClose,
}: WindowProps) {
  const [state, setState] = useState<FrameState>({ collapsed: defaultCollapsed });
  const { collapsed } = state;
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);
  const titleId = useId();
  const toggleId = useId();
  const Heading = windowId === "welcome" ? "div" : "h2";
  // Keep registration stable when a parent maps its data to a new array.
  const fragments = fragmentIds?.join(" ");

  useEffect(() => {
    if (!windowId) return;
    return registerWindow(windowId, fragments?.split(" ") ?? [], (target) => {
      setState({ collapsed: false, target });
    });
  }, [windowId, fragments]);

  useEffect(() => {
    const resetPosition = () => {
      grab.current = null;
      if (panel.current) panel.current.style.transform = "";
    };
    window.addEventListener("resize", resetPosition);
    return () => window.removeEventListener("resize", resetPosition);
  }, []);

  // Restore first so a previously hidden target exists before focus and scroll.
  useLayoutEffect(() => {
    const win = panel.current;
    const label = heading.current;
    if (!win || !label || !state.target) return;
    grab.current = null;
    win.style.transform = "";
    win.style.zIndex = String(nextZ());
    const target = document.getElementById(state.target);
    const destination = target && win.contains(target) ? target : label;
    destination.focus({ preventScroll: true });
    destination.scrollIntoView({ block: "start" });
    const bar = label.parentElement;
    if (bar) {
      bar.classList.remove("title-bar-flash");
      void bar.offsetWidth;
      bar.classList.add("title-bar-flash");
    }
  }, [state]);

  const toggleCollapsed = () => {
    if (panel.current) panel.current.style.transform = "";
    setState({ collapsed: !collapsed });
  };
  const raise = () => {
    if (panel.current) panel.current.style.zIndex = String(nextZ());
  };

  const startDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (
      !panel.current || collapsed || e.button !== 0 || !e.isPrimary ||
      e.pointerType === "touch" || (e.target as Element).closest("button") ||
      !matchMedia("(pointer: fine) and (min-width: 720px)").matches
    ) return;
    const rect = panel.current.getBoundingClientRect();
    const footer = document.querySelector(".taskbar")?.getBoundingClientRect().height ?? 0;
    // Keep the title accessible. Fixed dialogs also need their body in reach.
    const height = onClose ? rect.height : e.currentTarget.offsetHeight + 6;
    grab.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      maxX: Math.max(0, document.documentElement.clientWidth - rect.width),
      maxY: Math.max(0, window.innerHeight - footer - height),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const point = grab.current;
    if (!point || !slot.current || !panel.current) return;
    const home = slot.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(point.maxX, e.clientX - point.x));
    const y = Math.max(0, Math.min(point.maxY, e.clientY - point.y));
    panel.current.style.transform = `translate(${x - home.left}px, ${y - home.top}px)`;
  };
  const stopDrag = () => { grab.current = null; };

  return (
    <div
      ref={slot}
      className={`window-slot ${styles.slot}`}
      data-window-id={windowId}
      data-collapsed={collapsed}
    >
      <div
        ref={panel}
        className={`window relative ${className}`}
        data-collapsed={collapsed}
        onPointerDown={raise}
        onFocus={raise}
      >
        <div
          className={`title-bar ${styles.bar}`}
          onPointerDown={startDrag}
          onPointerMove={move}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
          onLostPointerCapture={stopDrag}
          onDoubleClick={(e) => {
            if (!(e.target as Element).closest("button")) toggleCollapsed();
          }}
        >
          <Heading ref={heading} id={titleId} tabIndex={-1} className={`title-bar-text ${styles.heading}`}>
            {icon && <span aria-hidden="true" className={styles.icon}>{icon}</span>}
            <span>{title}</span>
          </Heading>
          <div className={`title-bar-controls ${styles.controls}`}>
            {onHelp && <button type="button" aria-label="Help" title="Help" onClick={onHelp} />}
            <button
              type="button"
              aria-label={collapsed ? "Restore" : "Minimize"}
              aria-labelledby={`${toggleId} ${titleId}`}
              title={`${collapsed ? "Restore" : "Minimize"} ${title}`}
              aria-expanded={!collapsed}
              onClick={toggleCollapsed}
            >
              <span id={toggleId} className={collapsed ? undefined : "sr-only"}>
                {collapsed ? restoreLabel : "Minimize"}
              </span>
            </button>
            {onClose && <button type="button" aria-label="Close" title="Close" onClick={onClose} />}
          </div>
        </div>
        {!collapsed && (
          <>
            {menuBar}
            <div className="window-body">{children}</div>
            {statusFields && statusFields.length > 0 && (
              <div className="status-bar">
                {statusFields.map((field) => (
                  <p key={field} className="status-bar-field">{field}</p>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
