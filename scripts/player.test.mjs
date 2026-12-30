// Run with Node 22.18+ using node --test scripts/player.test.mjs.
// Exercise the same transport as both UIs without playing sound or loading media.
import assert from "node:assert/strict";
import test from "node:test";
import { createTransport, initialState } from "../app/components/player/transport.ts";
import { tracks } from "../app/data/tracks.ts";

const urls = tracks.map(({ src }) => "/portfolio" + src);

function setup() {
  let state = initialState;
  let videoPauses = 0;
  const media = {
    paused: true,
    readyState: 0,
    currentTime: 0,
    play() {
      this.paused = false;
      this.ended = false;
      this.onplay?.();
      return Promise.resolve();
    },
    finish() {
      this.paused = true;
      this.ended = true;
      this.onpause?.();
      this.onended?.();
    },
    pause() {
      this.paused = true;
      this.onpause?.();
    },
    metadata(duration) {
      this.readyState = 1;
      this.duration = duration;
      this.onloadedmetadata();
    },
    removeAttribute(key) { delete this[key]; },
    load() { this.readyState = 0; },
  };
  const { controls, dispose } = createTransport(
    urls,
    (next) => { state = next; },
    () => { videoPauses++; },
    () => media
  );
  return { media, controls, dispose, state: () => state, videoPauses: () => videoPauses };
}

test("Next → volume 0 → first Play respects selection, mute and pending seek", () => {
  const { media, controls, state, videoPauses } = setup();
  controls.next();
  controls.setVolume(0);
  controls.seek(14);
  assert.equal(media.src, undefined);
  assert.equal(state().trackIndex, 1);
  controls.toggle();
  assert.equal(media.src, urls[1]);
  assert.equal(media.volume, 0);
  assert.equal(media.muted, true);
  assert.equal(state().isPlaying, true);
  assert.equal(videoPauses(), 1);
  media.readyState = 1;
  media.ontimeupdate();
  media.metadata(80);
  assert.equal(media.currentTime, 14);
  assert.equal(state().duration, 80);
  controls.setVolume(0.35);
  assert.equal(media.muted, false);
  assert.equal(media.volume, 0.35);
});

test("rapid skips wrap, preserve pause and clear the old timeline", () => {
  const { media, controls, state, videoPauses } = setup();
  controls.prev();
  controls.toggle();
  assert.equal(media.src, urls.at(-1));
  media.metadata(74);
  controls.seek(100);
  assert.equal(media.currentTime, 74);
  controls.prev();
  assert.equal(media.currentTime, 0);
  assert.equal(state().trackIndex, urls.length - 1);
  controls.next();
  assert.equal(state().isPlaying, true);
  assert.equal(state().duration, 0);
  assert.equal(media.src, urls[0]);
  controls.toggle();
  controls.next();
  controls.next();
  assert.equal(state().trackIndex, 2);
  assert.equal(media.src, urls[2]);
  assert.equal(media.paused, true);
  assert.equal(videoPauses(), 2);
});

test("a playlist selection clears a pending seek, and ended advances and wraps", () => {
  const { media, controls, state } = setup();
  controls.seek(35);
  controls.play(urls.length - 1);
  media.metadata(74);
  assert.equal(media.currentTime, 0);
  media.ended = true;
  media.onended();
  assert.equal(media.src, urls[0]);
  assert.equal(state().isPlaying, true);
  assert.equal(state().trackIndex, 0);
});

test("a rejected old Play cannot reset the new track, and teardown stops audio", async () => {
  const { media, controls, state, dispose } = setup();
  const original = media.play;
  media.play = () => Promise.reject(new Error("blocked"));
  controls.play();
  await Promise.resolve();
  assert.ok(state().error);
  controls.play();
  media.play = original;
  controls.play(2);
  await Promise.resolve();
  assert.equal(state().error, null);
  assert.equal(state().isPlaying, true);
  dispose();
  assert.equal(media.paused, true);
  assert.equal(media.src, undefined);
  assert.equal(media.onended, null);
});

test("repeat one restarts at zero, but Next still changes tracks and repeat off stops at the end", () => {
  const { media, controls, state } = setup();
  assert.equal(state().repeat, "all");
  controls.cycleRepeat();
  assert.equal(state().repeat, "one");
  controls.play(urls.length - 3);
  media.metadata(60);
  controls.seek(60);
  media.finish();
  assert.equal(media.src, urls.at(-3));
  assert.equal(media.currentTime, 0);
  assert.equal(state().isPlaying, true);
  controls.next();
  assert.equal(media.src, urls.at(-2));
  controls.cycleRepeat();
  assert.equal(state().repeat, "off");
  media.finish();
  assert.equal(media.src, urls.at(-1));
  media.metadata(74);
  controls.seek(74);
  media.finish();
  assert.equal(media.src, urls.at(-1));
  assert.equal(state().isPlaying, false);
  assert.equal(state().currentTime, 0);
  controls.cycleRepeat();
  assert.equal(state().repeat, "all");
});

test("shuffle visits each track once, wraps and retraces the same order before first Play", () => {
  const { media, controls, state } = setup();
  controls.next();
  controls.seek(2);
  controls.setVolume(0);
  controls.toggleShuffle();
  assert.equal(state().shuffle, true);
  assert.equal(state().currentTime, 2);
  assert.equal(state().trackIndex, 1);
  const visited = [];
  for (let i = 0; i < urls.length; i++) {
    visited.push(state().trackIndex);
    controls.next();
  }
  assert.equal(new Set(visited).size, urls.length);
  assert.equal(state().trackIndex, visited[0]);
  for (const track of visited.reverse()) {
    controls.prev();
    assert.equal(state().trackIndex, track);
  }
  assert.equal(media.src, undefined);
  controls.toggleShuffle();
  assert.equal(state().shuffle, false);
  controls.next();
  controls.play();
  assert.equal(media.src, urls[2]);
  assert.equal(media.muted, true);
});

test("a selection joins the shuffled history and repeat off stops after one full pass", () => {
  const { media, controls, state } = setup();
  controls.toggleShuffle();
  controls.play(3);
  controls.prev();
  assert.equal(state().trackIndex, 0);
  controls.next();
  assert.equal(state().trackIndex, 3);
  controls.cycleRepeat();
  controls.cycleRepeat();
  const visited = new Set([0]);
  for (let i = 1; i < urls.length; i++) {
    assert.equal(state().isPlaying, true);
    visited.add(state().trackIndex);
    media.finish();
  }
  assert.equal(visited.size, urls.length);
  assert.equal(state().isPlaying, false);
});

test("sorting requires a permutation, keeps playback in place and survives a shuffle cycle", () => {
  const { media, controls, state } = setup();
  controls.play(3);
  media.metadata(80);
  controls.seek(12);
  controls.toggleShuffle();
  const sorted = urls.map((_, index) => index).reverse();
  controls.setOrder(sorted.slice(1));
  controls.setOrder([0, ...sorted.slice(1)]);
  controls.setOrder([urls.length, ...sorted.slice(1)]);
  assert.equal(state().shuffle, true);
  controls.setOrder(sorted);
  sorted.reverse(); // The caller may reuse the original array.
  assert.equal(state().shuffle, false);
  assert.equal(state().isPlaying, true);
  assert.equal(state().currentTime, 12);
  assert.equal(media.currentTime, 12);
  assert.equal(media.src, urls[3]);
  controls.next();
  assert.equal(state().trackIndex, 2);
  controls.toggleShuffle();
  controls.toggleShuffle();
  controls.prev();
  assert.equal(state().trackIndex, 3);
  media.finish();
  assert.equal(state().trackIndex, 2);
  controls.cycleRepeat();
  controls.cycleRepeat();
  controls.play(0);
  media.finish();
  assert.equal(state().trackIndex, 0);
  assert.equal(state().isPlaying, false);
});
