export type PlayerState = {
  trackIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: "all" | "one" | "off";
  hasStarted: boolean;
  error: string | null;
};

export const initialState: PlayerState = {
  trackIndex: 0,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
  shuffle: false,
  repeat: "all",
  hasStarted: false,
  error: null,
};

/**
 * The deck and taskbar share one transport. Apply inputs synchronously so
 * even a sequence of commands between React renders sees the same selection.
 * Creating the transport is safe during SSR. Only Play touches browser APIs.
 */
export function createTransport(
  sources: string[],
  publish: (state: PlayerState) => void,
  pauseVideos: () => void,
  makeAudio = () => new Audio(),
) {
  let state = initialState;
  let audio: HTMLAudioElement | null = null;
  let context: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let request = 0;
  let playlistOrder = sources.map((_, index) => index);
  let order = playlistOrder;

  function update(patch: Partial<PlayerState>) {
    state = { ...state, ...patch };
    publish(state);
  }

  function applyVolume(media: HTMLAudioElement) {
    // Explicit mute also works on devices that reserve volume for hardware keys.
    media.muted = state.volume === 0;
    media.volume = state.volume;
  }

  function seek(time: number) {
    if (!Number.isFinite(time)) return;
    const currentTime = Math.max(0, Math.min(time, state.duration || Infinity));
    if (audio && audio.readyState >= 1) audio.currentTime = currentTime;
    update({ currentTime });
  }

  function attach() {
    const media = makeAudio();
    media.preload = "metadata";
    applyVolume(media);
    media.onloadedmetadata = () => {
      if (!Number.isFinite(media.duration)) return;
      update({ duration: media.duration });
      // A seek before first playback is stored until the file has a timeline.
      if (state.currentTime > 0) seek(state.currentTime);
    };
    media.ontimeupdate = () => {
      // A source change can queue a timeupdate before loadedmetadata.
      // Keep any pending seek until this track's metadata has arrived.
      if (state.duration > 0 && media.readyState >= 1) {
        update({ currentTime: media.currentTime });
      }
    };
    media.onplay = () => {
      if (!media.paused) update({ isPlaying: true, error: null });
    };
    media.onpause = () => {
      if (media.paused) update({ isPlaying: false });
    };
    media.onended = () => {
      if (!media.ended) return;
      if (state.repeat === "one") {
        seek(0);
        play();
      } else if (state.repeat === "off" && state.trackIndex === order.at(-1)) {
        pause();
        seek(0);
      } else {
        play(adjacent(1));
      }
    };
    media.onerror = () => {
      if (media.error) update({ isPlaying: false, error: "Couldn’t load this track." });
    };
    media.src = sources[state.trackIndex];
    return media;
  }

  function enableSpectrum(media: HTMLAudioElement) {
    if (!context && typeof AudioContext !== "undefined") {
      try {
        context = new AudioContext();
        analyser = context.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.78;
        analyser.connect(context.destination);
        context.createMediaElementSource(media).connect(analyser);
      } catch {
        // Browsers without Web Audio can still play the original element.
        void context?.close().catch(() => {});
        context = null;
        analyser = null;
      }
    }
    if (context?.state === "suspended") void context.resume().catch(() => {});
  }

  function select(trackIndex: number) {
    if (state.trackIndex === trackIndex) return;
    request++;
    update({ trackIndex, currentTime: 0, duration: 0, isPlaying: false, error: null });
    if (audio) audio.src = sources[trackIndex];
  }

  function play(index = state.trackIndex) {
    if (!Number.isInteger(index) || !sources[index]) return;
    select(index);
    audio ??= attach();
    if (audio.error) audio.load();
    enableSpectrum(audio);
    pauseVideos();
    update({ hasStarted: true, error: null });
    const id = ++request;
    void audio.play().catch(() => {
      // A later pause or track change can reject an older play promise.
      if (id === request) {
        update({ isPlaying: false, error: "Playback failed. Try Play again." });
      }
    });
  }

  function pause() {
    request++;
    audio?.pause();
    if (state.isPlaying) update({ isPlaying: false });
  }

  function setOrder(indices: number[]) {
    const present = new Set(indices);
    if (indices.length !== sources.length || !playlistOrder.every(index => present.has(index))) return;
    // Keep source indices stable so sorting never reloads the active song.
    playlistOrder = indices.slice();
    order = playlistOrder;
    if (state.shuffle) update({ shuffle: false });
  }

  function toggleShuffle() {
    if (state.shuffle) {
      order = playlistOrder;
    } else {
      // Keep the current track first. A stable permutation lets Previous
      // retrace the same songs, including across a playlist wrap.
      order = playlistOrder.filter(index => index !== state.trackIndex);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      order.unshift(state.trackIndex);
    }
    update({ shuffle: !state.shuffle });
  }

  function adjacent(delta: number) {
    return order[(order.indexOf(state.trackIndex) + delta + order.length) % order.length];
  }

  function skip(delta: number) {
    const index = adjacent(delta);
    if (audio && !audio.paused) play(index);
    else select(index);
  }

  function dispose() {
    request++;
    if (audio) {
      audio.onplay = audio.onpause = audio.onended = audio.onerror = null;
      audio.ontimeupdate = audio.onloadedmetadata = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    }
    void context?.close().catch(() => {});
    analyser = null;
    context = null;
  }

  return {
    dispose,
    controls: {
      play(index = state.trackIndex) {
        // Selecting a song in the playlist makes it the next entry in the
        // shuffled sequence without skipping the songs in between.
        if (state.shuffle && index !== state.trackIndex && order.includes(index)) {
          order.splice(order.indexOf(index), 1);
          order.splice(order.indexOf(state.trackIndex) + 1, 0, index);
        }
        play(index);
      },
      pause,
      setOrder,
      toggleShuffle,
      cycleRepeat: () => update({
        repeat: state.repeat === "all" ? "one" : state.repeat === "one" ? "off" : "all",
      }),
      toggle: () => (audio && !audio.paused ? pause() : play()),
      next: () => skip(1),
      prev: () => (state.currentTime > 3 ? seek(0) : skip(-1)),
      seek,
      setVolume(volume: number) {
        if (!Number.isFinite(volume)) return;
        update({ volume: Math.min(1, Math.max(0, volume)) });
        if (audio) applyVolume(audio);
      },
      getAnalyser: () => analyser,
    },
  };
}
