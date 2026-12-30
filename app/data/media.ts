type Media = {
  id: string;
  title: string;
  src: string;
  thumbnail: string;
  description: string;
};
export type MediaItem = Media & (
  | { kind: "image" }
  | { kind: "video"; duration: string; captions: string }
);

export const clips: MediaItem[] = [
  {
    id: "chippy", kind: "video", title: "Chippy, a synth I built", duration: "1:56",
    captions: "/previews/chippy.vtt",
    thumbnail: "/previews/chippy.jpg",
    src: "/musictech/IBuiltASynthsizerCalledChippy.mp4",
    description: "I built a little synthesizer on a breadboard. Here’s what it sounds like.",
  },
  {
    id: "sensor", kind: "video", title: "Making music with a brain sensor", duration: "0:10",
    captions: "/previews/sensor.vtt",
    thumbnail: "/previews/sensor.jpg", src: "/previews/sensor.mp4",
    description: "I built a brain sensor and used it to control music during a live performance.",
  },
  {
    id: "buchla", kind: "video", title: "Playing the Buchla", duration: "0:12",
    captions: "/previews/buchla.vtt",
    thumbnail: "/previews/buchla.jpg", src: "/musictech/PlayingWithTheBuchla.mp4",
    description: "Experimenting with patches on a Buchla synthesizer.",
  },
  {
    id: "subaru", kind: "video", title: "Coding music in my Subaru", duration: "1:34",
    captions: "/previews/subaru.vtt",
    thumbnail: "/previews/subaru.jpg", src: "/musictech/CodingMusicInMySubaru.mp4",
    description: "Writing music with code from the front seat of my Subaru.",
  },
];

export const bandMedia: MediaItem[] = [
  {
    id: "band-live", kind: "video", title: "Live on stage", duration: "0:28",
    captions: "/previews/band.vtt",
    thumbnail: "/previews/band.jpg", src: "/previews/band.mp4",
    description: "Playing live with Boom Boom Sauce.",
  },
  {
    id: "band-stage", kind: "image", title: "On stage",
    thumbnail: "/previews/20240407-606A2122.webp", src: "/band/20240407-606A2122.jpg",
    description: "Boom Boom Sauce on stage.",
  },
  {
    id: "band-photo", kind: "image", title: "Under the lights",
    thumbnail: "/previews/IMG_2404.webp", src: "/band/IMG_2404.jpg",
    description: "The full band performing under red and blue stage lights.",
  },
  {
    id: "band-photo-2", kind: "image", title: "On vocals",
    thumbnail: "/previews/IMG_2408.webp", src: "/band/IMG_2408.jpg",
    description: "Singing with Boom Boom Sauce, with the drummer behind me.",
  },
];
