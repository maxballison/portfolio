"use client";

import { useEffect, useState } from "react";
import {
  MusicNotesIcon,
  PauseIcon,
  PlayIcon,
  SkipForwardIcon,
} from "@phosphor-icons/react";
import { DesktopIcon } from "@/app/components/DesktopIcon";
import { StartMenu } from "./StartMenu";
import { tracks } from "@/app/data/tracks";
import { usePlayer } from "./player/PlayerProvider";
import { revisitWindow } from "./windowRegistry";
import { formatTime } from "./player/PlayerDeck";
import styles from "./player/MaxAmp.module.css";

function Clock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      );
    update();
    const id = setInterval(update, 10_000);
    return () => clearInterval(id);
  }, []);

  return <span className={styles.tray}>{time}</span>;
}

export function Taskbar() {
  const { trackIndex, isPlaying, currentTime, toggle, next, error } = usePlayer();
  const track = tracks[trackIndex];
  const PlayPauseIcon = isPlaying ? PauseIcon : PlayIcon;

  return (
    <nav className={`taskbar ${styles.remote}`} aria-label="Taskbar">
      <StartMenu />
      <div className="taskbar-divider" aria-hidden="true" />
      <div className={styles.tasks}>
        <a href="#top" title="Return to Welcome" onClick={revisitWindow}>
          <DesktopIcon name="computer" />Welcome
        </a>
        <a href="#projects" onClick={revisitWindow}>
          <DesktopIcon name="folder" />Projects
        </a>
      </div>
      <div className="taskbar-divider" aria-hidden="true" />

      <button type="button" aria-label={isPlaying ? "Pause" : "Play"} onClick={toggle}>
        <PlayPauseIcon size={15} weight="fill" />
      </button>
      <button type="button" aria-label="Next track" onClick={next}>
        <SkipForwardIcon size={15} weight="fill" />
      </button>

      <a href="#player-anchor" onClick={revisitWindow}
        className={styles.well} aria-label="Show player" title={`MaxAmp - ${track.title}`}>
        <MusicNotesIcon size={16} weight="fill" aria-hidden="true" />
        <span>{error || track.title}</span>
        <span>{formatTime(currentTime)}</span>
      </a>
      <Clock />
    </nav>
  );
}
