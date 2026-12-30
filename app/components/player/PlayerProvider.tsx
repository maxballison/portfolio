"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { tracks } from "@/app/data/tracks";
import { asset } from "@/app/lib/asset";
import { createTransport, initialState, type PlayerState } from "./transport";

const sources = tracks.map((track) => asset(track.src));

function pauseVideos() {
  // Silent MRI loops are independent of the music and gallery controls.
  document.querySelectorAll<HTMLVideoElement>("video:not([data-scan])").forEach((video) => {
    if (!video.paused) video.pause();
  });
}

type PlayerApi = PlayerState & ReturnType<typeof createTransport>["controls"] & {
  playlistOpen: boolean;
  setPlaylistOpen: (open: boolean) => void;
};

const PlayerContext = createContext<PlayerApi | null>(null);

export function usePlayer(): PlayerApi {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return ctx;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
  const [transport] = useState(() => createTransport(sources, setState, pauseVideos));
  const [playlistOpen, setPlaylistOpen] = useState(true);

  useEffect(() => transport.dispose, [transport]);

  const api = useMemo<PlayerApi>(
    () => ({ ...state, ...transport.controls, playlistOpen, setPlaylistOpen }),
    [state, transport, playlistOpen]
  );

  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>;
}
