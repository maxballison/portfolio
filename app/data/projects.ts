export type Project = {
  id: string;
  title: string;
  description: string;
  stack: string[];
  repoHref: string;
  demo?: { href: string; label: string };
};

export const projects: Project[] = [
  {
    id: "wastema",
    title: "Waste & Equity in Massachusetts",
    description:
      "Interactive map of all 351 Massachusetts municipalities, showing where curbside trash and recycling coverage stops and how those gaps line up with income, property wealth, and race.",
    stack: ["React", "Vite", "D3"],
    demo: {
      href: "https://maxballison.github.io/WasteMA/",
      label: "Explore the map",
    },
    repoHref: "https://github.com/maxballison/WasteMA",
  },
  {
    id: "dao",
    title: "Dao",
    description:
      "Turns the emotional arc of a text into a painting and a piece of music at the same time. Each book is split into sections scored for emotion; the dominant feeling picks the chord while particles paint a flow field in step with the audio clock.",
    stack: ["p5.js", "Tone.js", "Python"],
    demo: {
      href: "https://maxballison.github.io/Dao/",
      label: "Try Dao",
    },
    repoHref: "https://github.com/maxballison/Dao",
  },
  {
    id: "self-driving",
    title: "Self Driving",
    description:
      "Puzzle game where you program the car instead of steering it. Write code in an in-game editor to route a self-driving taxi through each level and get its passengers where they are going.",
    stack: ["Godot", "GDScript"],
    repoHref: "https://github.com/maxballison/self_driving",
  },
  {
    id: "cs175final",
    title: "Game of Life in 3D",
    description:
      "Conway's Game of Life rebuilt in three dimensions, where cells live and die in a voxel grid instead of on a flat board. Originally written in C++ and OpenGL, now ported to WebGL so it runs in the browser.",
    stack: ["WebGL", "C++", "GLSL"],
    demo: {
      href: "https://maxballison.github.io/CS175Final/",
      label: "Run simulation",
    },
    repoHref: "https://github.com/maxballison/CS175Final",
  },
  {
    id: "love-notes",
    title: "Love Notes",
    description:
      "Hand-drawn envelopes open and type out love notes, all written by people. Each note is scored for how positive and how original it is.",
    stack: ["p5.js"],
    demo: {
      href: "https://maxballison.github.io/love-notes/",
      label: "Open Love Notes",
    },
    repoHref: "https://github.com/maxballison/love-notes",
  },
];
