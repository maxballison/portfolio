// Offline smoke check for the static homepage. Run after npm run build (Node 22.18+).
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { brainScans } from "../app/data/brains.ts";
import { bandMedia, clips } from "../app/data/media.ts";
import { contact } from "../app/data/profile.ts";
import { projects } from "../app/data/projects.ts";
import { tracks } from "../app/data/tracks.ts";

const root = resolve("out");
const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");
// The project-site preview has a different origin from the canonical domain.
const home = new URL(base + "/", base ? "https://maxballison.github.io" : "https://maxballison.com");
// Read only the homepage. Ignore inline React payloads so a URL in component
// data cannot count as a rendered link.
const html = readFileSync(resolve(root, "index.html"), "utf8")
  .replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, "$1</script>");

function links(markup) {
  return new Set(Array.from(markup.matchAll(/<a\s[^>]*?\bhref="([^"]*)"/g),
    (match) => match[1].replaceAll("&amp;", "&")));
}

const ids = new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g), (match) => match[1]));
const anchors = links(html);
for (const id of ["about", "projects", "player-anchor", "musictech", "band"]) {
  assert(anchors.has("#" + id), "Missing shortcut to #" + id);
}
assert([...anchors].some((href) => /^mailto:[^@\s]+@[^@\s]+$/.test(href)), "Missing email link");
assert(anchors.has(contact.employer), "Missing employer link");
assert.match(html, /rel="canonical" href="https:\/\/maxballison\.com\/"/);
assert.match(html, /property="og:image" content="https:\/\/maxballison\.com\/desktop\/share\.jpg"/);

// Check each project's own links against its data, without depending on
// third-party servers or trying to reach GitHub Pages from CI.
const articles = [...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)];
assert(projects.length > 0, "Missing project data");
for (const { id, repoHref, demo } of projects) {
  const article = articles.find(([tag]) => tag.includes(' id="' + id + '"'));
  assert(article, "Missing project: " + id);
  const destinations = links(article[0]);
  for (const href of demo ? [repoHref, demo.href] : [repoHref]) {
    assert.equal(new URL(href).protocol, "https:", "Invalid destination for " + id);
    assert(destinations.has(href), "Missing destination for " + id);
  }
}

const files = new Set();
// Other projects can share the Pages origin, but each deploys its own files.
const remoteDemos = new Set(projects.flatMap(({ demo }) => demo ? [demo.href] : []));
for (const [, raw] of html.matchAll(/\s(?:href|src|poster)="([^"]*)"/g)) {
  assert(raw && raw !== "#", "Empty URL in export");
  const url = new URL(raw.replaceAll("&amp;", "&"), home);
  if (url.origin !== home.origin || remoteDemos.has(url.href)) continue;
  if (url.pathname === home.pathname && url.hash) {
    assert(ids.has(decodeURIComponent(url.hash.slice(1))), "Missing section " + url.hash);
  }
  assert(url.pathname.startsWith(home.pathname), "Asset outside deployment path: " + raw);
  const file = decodeURIComponent(url.pathname.slice(home.pathname.length));
  files.add(url.pathname.endsWith("/") ? file + "index.html" : file);
}

// These files load on interaction or after hydration and have no initial src.
for (const { src } of tracks) files.add(src.slice(1));
for (const { id } of brainScans) files.add("brain/loops/" + id + ".mp4");
files.add("desktop/share.jpg");
for (const item of [...clips, ...bandMedia]) {
  assert(ids.has(item.id), "Missing gallery item: " + item.id);
  files.add(item.src.slice(1));
  if (item.kind === "video") files.add(item.captions.slice(1));
}
assert.doesNotMatch(html, /\ssrc="[^"]*\.(mp4|m4a|mp3|wav|mov|webm)"/i, "Media must load on demand");
assert.doesNotMatch(html, /\ssrc="[^"]*\/brain\/brain\d+\/image_/, "Loading individual scan frames");

for (const file of files) {
  const path = resolve(root, file);
  assert(path.startsWith(root + sep), "Invalid export path");
  const stat = statSync(path, { throwIfNoEntry: false });
  assert(stat?.isFile() && stat.size > 0, "Missing or empty exported file: " + file);
  if (file.endsWith(".vtt")) assert.match(readFileSync(path, "utf8"), /^WEBVTT\s+[\s\S]*-->/);
}

console.log("Verified homepage links,", projects.length, "projects and", files.size, "local files.");
