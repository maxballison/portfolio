"use client";

import { useRef, useState, type CSSProperties } from "react";
import {
  InfoIcon, PauseIcon, PlayIcon, RepeatIcon, RepeatOnceIcon, ShuffleIcon,
  SkipBackIcon, SkipForwardIcon, SpeakerHighIcon, SpeakerSlashIcon, StopIcon,
} from "@phosphor-icons/react";
import { PlayerMenu } from "./PlayerMenu";
import { DesktopIcon } from "@/app/components/DesktopIcon";
import { tracks } from "@/app/data/tracks";
import { usePlayer } from "./PlayerProvider";
import { Spectrum } from "./Spectrum";
import { WindowFrame } from "@/app/components/WindowFrame";
import styles from "./MaxAmp.module.css";

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

// Seven-segment clock. Inactive segments remain faintly visible in the glass.
const digits = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
const segments = [
  "M1 0h20l-4 4H5z",
  "M22 1v18l-2 2-2-2V5z",
  "M22 43V25l-2-2-2 2v14z",
  "M1 44h20l-4-4H5z",
  "M0 43V25l2-2 2 2v14z",
  "M0 1v18l2 2 2-2V5z",
  "M3 22l2-2h12l2 2-2 2H5z",
];

function Clock({ time }: { time: string }) {
  const [minutes, seconds] = time.split(":");
  const numbers = minutes.padStart(2, "0") + seconds;
  const separator = (numbers.length - 2) * 28;
  return (
    <svg className={styles.clock} viewBox={`0 0 ${numbers.length * 28 + 6} 44`}
      aria-hidden="true">
      <path fill="currentColor" d={`M${separator} 12h6v6h-6z m0 14h6v6h-6z`} />
      {[...numbers].map((digit, index) => (
        <g key={index} transform={`translate(${index * 28 + (index >= numbers.length - 2 ? 12 : 0)})`}>
          {segments.map((d, i) => (
            <path key={d} d={d} fill="currentColor"
              opacity={digits[Number(digit)].includes("abcdefg"[i]) ? 1 : 0.09} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function sliderFill(value: number): CSSProperties {
  return { "--fill": `${value * 100}%` } as CSSProperties;
}

// Keep the current song visible without scrolling the page when a track ends.
function revealTrack(row: HTMLLIElement | null) {
  const list = row?.parentElement;
  if (!row || !list || list.contains(document.activeElement)) return;
  const bottom = row.offsetTop + row.offsetHeight;
  if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
  if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
}

function seconds(label: string) {
  const [m, s] = label.split(":").map(Number);
  return m * 60 + s;
}

const playlistDuration = formatTime(tracks.reduce((t, song) => t + seconds(song.durationLabel), 0));
const originalOrder = tracks.map((_, i) => i);

export function PlayerDeck() {
  const {
    trackIndex, isPlaying, currentTime, duration, volume, error, shuffle, repeat, setOrder,
    play, pause, next, prev, seek, setVolume, playlistOpen, setPlaylistOpen, toggleShuffle, cycleRepeat,
  } = usePlayer();
  const previousVolume = useRef(0.8);
  const [remaining, setRemaining] = useState(false);
  const [dialog, setDialog] = useState<"info" | "help" | "find">("info");
  const popup = useRef<HTMLDialogElement>(null);
  const playlist = useRef<HTMLOListElement>(null);
  const pl = useRef<HTMLButtonElement>(null);
  const [order, changeList] = useState(originalOrder);
  const [query, setQuery] = useState("");
  const track = tracks[trackIndex];
  const length = duration || seconds(track.durationLabel);
  const elapsed = formatTime(currentTime);
  const total = formatTime(length);
  const time = remaining ? formatTime(Math.max(0, length - currentTime)) : elapsed;
  const status = isPlaying ? "Playing" : currentTime > 0 ? "Paused" : "Stopped";
  const StatusIcon = isPlaying ? PlayIcon : currentTime > 0 ? PauseIcon : StopIcon;
  const VolumeIcon = volume ? SpeakerHighIcon : SpeakerSlashIcon;
  const LoopIcon = repeat === "one" ? RepeatOnceIcon : RepeatIcon;
  const repeatLabel = repeat === "all" ? "Repeat all" : repeat === "one" ? "Repeat one" : "Repeat off";
  const playlistLabel = playlistOpen ? "Hide playlist" : "Show playlist";
  const muteLabel = volume ? "Mute" : "Unmute";
  const timeLabel = remaining ? "Show elapsed time" : "Show time remaining";
  const number = order.indexOf(trackIndex) + 1;
  const matches = order.filter(i => tracks[i].title.toLowerCase().includes(query.toLowerCase().trim()));

  function toggleMute() {
    if (volume) previousVolume.current = volume;
    setVolume(volume ? 0 : previousVolume.current);
  }

  function show(which: typeof dialog) {
    setDialog(which);
    setQuery("");
    popup.current?.showModal();
    if (which === "find") requestAnimationFrame(() => popup.current?.querySelector("input")?.focus());
  }

  function sort(by: "title" | "length" | "original") {
    const sorted = [...originalOrder];
    if (by === "title") sorted.sort((a, b) => tracks[a].title.localeCompare(tracks[b].title));
    if (by === "length") sorted.sort((a, b) => seconds(tracks[a].durationLabel) - seconds(tracks[b].durationLabel));
    changeList(sorted);
    setOrder(sorted);
  }

  function hidePlaylist() {
    pl.current?.focus({ preventScroll: true });
    setPlaylistOpen(false);
  }

  function showCurrent() {
    setPlaylistOpen(true);
    requestAnimationFrame(() => {
      const row = playlist.current?.querySelector<HTMLButtonElement>("[aria-current]");
      row?.scrollIntoView({ block: "nearest" });
      row?.focus({ preventScroll: true });
    });
  }

  function stop() { pause(); seek(0); }
  const info = () => show("info");
  const help = () => show("help");
  const find = () => show("find");
  const toggleTime = () => setRemaining(!remaining);
  const togglePlaylist = () => setPlaylistOpen(!playlistOpen);

  return (
    <WindowFrame title="MaxAmp" icon={<DesktopIcon name="disc" size={16} />}
      windowId="player" className={styles.skin}>
      <div className={styles.deck}>
        <PlayerMenu label="MaxAmp commands" groups={{
          File: [["Track info…", info], ["Find track…", find]],
          Play: [["Play", () => play()], ["Pause", pause], ["Stop", stop], ["Previous track", prev], ["Next track", next]],
          Options: [[muteLabel, toggleMute], [shuffle ? "Turn shuffle off" : "Turn shuffle on", toggleShuffle], [repeatLabel + " · Change", cycleRepeat]],
          View: [[playlistLabel, togglePlaylist], [timeLabel, toggleTime], ["Go to current track", showCurrent]],
          Help: [["Using MaxAmp", help]],
        }} />
        <div className={styles.chassis}>
          <div className={styles.upper}>
            <div className={styles.display}>
              <div className={styles.readout}>
                <button type="button" className={styles.counter} title={timeLabel} onClick={toggleTime}
                  aria-label={timeLabel + (remaining ? ", remaining " : ", elapsed ") + time}>
                  {remaining ? <span>−</span> : <StatusIcon weight="fill" size={13} aria-hidden="true" />}
                  <Clock time={time} />
                </button>
                <div className={styles.format}>
                  <span>KBPS <b>{track.kbps}</b></span>
                  <span>KHZ <b>{track.khz}</b></span>
                  <b>{track.channels === 2 ? "STEREO" : "MONO"}</b>
                </div>
                <Spectrum />
              </div>
              <button type="button" className={styles.track} onClick={info} title={track.title}
                aria-label={`Track info for ${track.title}`}>
                <span key={track.id} className={isPlaying ? styles.scrolling : ""}>
                  {number}. <span className={styles.artist}>Max Allison - </span>{track.title}
                </span>
              </button>
              <span className="sr-only" role="status">{status}. {track.title}</span>
            </div>
            <div className={styles.modes}>
              <button type="button" title="Track information" aria-label="Track information" onClick={info}>
                <InfoIcon weight="bold" size={15} />
              </button>
              <button type="button" title={repeatLabel} aria-label={repeatLabel} onClick={cycleRepeat}
                aria-pressed={repeat !== "off"}><LoopIcon weight="bold" size={15} /></button>
              <button type="button" title="Shuffle" aria-label="Shuffle" onClick={toggleShuffle}
                aria-pressed={shuffle}><ShuffleIcon weight="bold" size={15} /></button>
            </div>
          </div>
          {error && <div role="alert" className={styles.error}>{error}</div>}
          <div className={styles.seek}>
            <input type="range" min={0} max={length} step={0.1} value={Math.min(currentTime, length)}
              style={sliderFill(Math.min(1, currentTime / length))}
              onChange={e => seek(e.currentTarget.valueAsNumber)}
              aria-label="Seek" aria-valuetext={`${elapsed} of ${total}`} />
            <span>{total}</span>
            <button ref={pl} type="button" aria-label={playlistLabel} title={playlistLabel}
              aria-expanded={playlistOpen} aria-controls="maxamp-playlist" onClick={togglePlaylist}>PL</button>
          </div>
          <div className={styles.lower}>
            <div className={styles.transport} role="group" aria-label="Playback">
              <button type="button" aria-label="Previous track" title="Previous track" onClick={prev}><SkipBackIcon size={17} weight="fill" /></button>
              <button type="button" className={styles.play} aria-label="Play" title="Play" onClick={() => play()}><PlayIcon size={19} weight="fill" /></button>
              <button type="button" aria-label="Pause" title="Pause" onClick={pause}><PauseIcon size={18} weight="fill" /></button>
              <button type="button" aria-label="Stop" title="Stop" onClick={stop}><StopIcon size={17} weight="fill" /></button>
              <button type="button" aria-label="Next track" title="Next track" onClick={next}><SkipForwardIcon size={17} weight="fill" /></button>
            </div>
            <div className={styles.volume}>
              <button type="button" aria-label={muteLabel} title={muteLabel} onClick={toggleMute}>
                <VolumeIcon size={15} weight="fill" />
              </button>
              <input type="range" min={0} max={1} step={0.01} value={volume}
                style={sliderFill(volume)} onChange={e => setVolume(e.currentTarget.valueAsNumber)}
                aria-label="Volume" aria-valuetext={`${Math.round(volume * 100)}%`} />
              <span>{Math.round(volume * 100)}%</span>
            </div>
          </div>
        </div>
        <section className={styles.editor} aria-label="Playlist editor" id="maxamp-playlist" hidden={!playlistOpen}>
          <div className={styles.editorBar}>
            <h3>Playlist Editor</h3>
            <button type="button" aria-label="Close playlist" title="Close playlist" onClick={hidePlaylist}>×</button>
          </div>
          <PlayerMenu label="Playlist commands" groups={{
            File: [["Track info…", info], ["Close playlist", hidePlaylist]],
            Playlist: [["Find track…", find], ["Go to current track", showCurrent], ["Play from start", () => { play(order[0]); seek(0); }]],
            Sort: [["Original order", () => sort("original")], ["By title", () => sort("title")], ["By length", () => sort("length")]],
            Help: [["Using MaxAmp", help]],
          }} />
          <ol ref={playlist} aria-label="Playlist" className={styles.list}>
            {order.map((index, i) => {
              const song = tracks[index];
              const current = index === trackIndex;
              const playing = current && isPlaying;
              return (
                <li key={song.id} ref={current && playlistOpen ? revealTrack : null}>
                  <button type="button" onClick={() => playing ? pause() : play(index)}
                    aria-label={`${playing ? "Pause" : "Play"} ${song.title}`} title={song.title}
                    aria-current={current ? "true" : undefined}>
                    <span>{playing ? "▶" : (i + 1) + "."}</span>
                    <span>{song.title}</span>
                    <span>{current ? total : song.durationLabel}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className={styles.footer}>
            <button type="button" onClick={find}>Find</button>
            <button type="button" onClick={showCurrent}>Current</button>
            <span>{tracks.length} tracks</span>
            <output aria-live="off" title="Track duration / Playlist duration">{total} / {playlistDuration}</output>
          </div>
        </section>
        <dialog ref={popup} className={styles.dialog} aria-labelledby="amp-dialog-title">
          <div className="title-bar">
            <strong id="amp-dialog-title">{dialog === "info" ? "Track information" : dialog === "find" ? "Find track" : "Using MaxAmp"}</strong>
            <div className="title-bar-controls">
              <button type="button" aria-label="Close" onClick={() => popup.current?.close()} />
            </div>
          </div>
          <div className={styles.content}>
            {dialog === "info" ? (
              <><strong>{track.title}</strong><p>Max Allison</p>
                <p>{total} · {track.src.endsWith(".mp3") ? "MP3" : "AAC"} · {track.kbps} kbps · {track.khz} kHz · {track.channels === 2 ? "Stereo" : "Mono"}</p></>
            ) : dialog === "find" ? (
              <>
                <input type="search" aria-label="Find track" value={query} placeholder="Track title"
                  onChange={e => setQuery(e.currentTarget.value)} />
                <div className={styles.results}>
                  {matches.map(i => <button type="button" key={i} onClick={() => { popup.current?.close(); play(i); }}>
                    {tracks[i].title}
                  </button>)}
                  {!matches.length && <p>No matches.</p>}
                </div>
              </>
            ) : (
              <><p>Pick a song in the playlist or press Play. Click the time to switch between elapsed and remaining time.</p>
                <p>PL opens and closes the playlist. Repeat cycles through all songs, one song and off. Shuffle changes the playback order.</p>
                <p>Use Find to search titles and Current to jump to the selected song.</p></>
            )}
            <button type="button" onClick={() => popup.current?.close()}>OK</button>
          </div>
        </dialog>
      </div>
    </WindowFrame>
  );
}
