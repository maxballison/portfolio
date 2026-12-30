// Desktop glyphs on a 24-pixel grid. Run with node scripts/build-desktop-icons.mjs.
// The single palette is shared by every shortcut, window and taskbar icon.
import { writeFileSync } from "node:fs";
import { PNG } from "pngjs";

const palette = {
  ".": 0x00000000,
  "#": 0x0b0e15ff,
  W: 0xffffffff,
  S: 0xc0c0c0ff,
  G: 0x808080ff,
  D: 0x404450ff,
  N: 0x102554ff,
  B: 0x355f9bff,
  L: 0x99bde6ff,
};

const icons = {
  computer: [
    "......###############",
    ".....#WWWWWWWWWWWWWSG#",
    "....#WSSSSSSSSSSSSSGG#",
    "...################DG#",
    "...#WWWWWWWWWWWWWW#GG#",
    "...#WSDDDDDDDDDDSG#GD#",
    "...#WS#NNNNNNNNWSG#GG#",
    "...#WS#BLLBBBBNWSG#GD#",
    "...#WS#BLBBBBBNWSG#GG#",
    "...#WS#BBBBBBNNWSG#GD#",
    "...#WS#BBBBNNNNWSG#GG#",
    "...#WS#NNNNNNNNWSG#GD#",
    "...#WSWWWWWWWWWWSG#G#",
    "...#WSSSSSSSSSDBSG##",
    "...#GGGGGGGGGGGGGG#",
    "....######SGGG#####",
    "..####################",
    "..#WWWWWWWWWWWWWWWWWS#",
    "..#SSSSSSSSSSSS####SG#",
    "..####################",
    ".#WSGSGSGSGSGSGSW#",
    "#WSGSGSWWWWWSGSGSW#",
    "#GGGGGGGGGGGGGGGGG#",
    ".#################",
  ],
  folder: [
    "...#######",
    "..#WWWWWWW#",
    ".#WLLLLLLLB##########",
    ".#WLLLLLLLLWWWWWWWWWB#",
    ".#WLLLLLLLLLLLLLLLLLB#",
    ".#WL##############LLB#",
    ".#WL#WWWWWWWWWWWWG#LB#",
    ".#WL#WSSSSSSSSSSWS#LB#",
    ".#WL#WWWWWWWWWWWWS#LB#",
    ".#WL#WSSSSSSWWWWWS#LB#",
    ".#WL#WW###############",
    ".#WL#W#WWWWWWWWWWWWWWW#",
    ".#WL##WLLLLLLLLLLLLLLB#",
    ".#WL#WLLLLLLLLLLLLLLLB#",
    ".#WL#WLLLLLLLLLLLLLLB#",
    ".#W#WLLLLLLLLLLLLLLLB#",
    ".#W#WLLLLLLLLLLLLLLB#",
    ".##WLLLLLLLLLLLLLLLB#",
    ".##WLLLLLLLLLLLLLLB#",
    ".#WBBBBBBBBBBBBBBBN#",
    ".##################",
  ],
  disc: [
    ".......#######",
    ".....##WWWWWWW##",
    "....#WWSSWWSSSSW#",
    "...#WSSSSSWSSSGSW#",
    "..#WWSSSSSWSSGGSSW#",
    ".#WSWWSSSSWSSGSSSW#",
    ".#WSSWWSSSSSGSSSGSG#",
    "#WSSSSWWSSSSSSGGSSG#",
    "#WSSSSSSGDDGSSSWWWG#",
    "#WWSSSSG#SS#SSWWWSG#",
    "#WWWWSSG#..#WWSSSG#####",
    "#WSSSSSSG##GSSS###LLBB#",
    "#WGGGGSSSSSS###LLBBBNN#",
    ".#WSSSSSGSSS#LBBBNNNBB#",
    ".#WSSSSGSSSS#BBNN###LB#",
    "..#WSSGGSSSS#BN##..#LB#",
    "...#WSGSSSWS#LB#...#LB#",
    "....#WWGGGGS#LB#.###LB#",
    ".....##GGGGG#LB##LBBBN#",
    ".......######LB##BBBNN#",
    "........#LLBBBN#.#####",
    "........#BBBNNN#",
    ".........######",
  ],
  synth: [
    "....##################",
    "...#WWWWWWWWWWWWWWWWWS#",
    "...#WSSSSSSSSSSSSSSSSG#",
    "...#WSDGSGDSSNNNNNSSSG#",
    "..#WSSDDSDDSSNLLBNSSSG#",
    "..#WSSSSSSSSSNNNNNSSSG#",
    "..#WSBBBBBBBBBBBBBBBSG#",
    ".#WSSSSSSSSSSSSSSSSSSG#",
    ".#W##################G#",
    ".#GW##W##WWGW##W##W##W#",
    ".#GW##W##WWGW##W##W##W#",
    "#WGW##W##WWGW##W##W##W#",
    "#WGW##W##WWGW##W##W##W#",
    "#WGWWGWWGWWGWWGWWGWWGW#",
    "#WGWWGWWGWWGWWGWWGWWGW#",
    "#WGWWGWWGWWGWWGWWGWWGW#",
    "#WGSSSSSSSSSSSSSSSSSGG#",
    "#WDDDDDDDDDDDDDDDDDDDG#",
    ".#####################",
  ],
  microphone: [
    ".........######",
    "........#WWWWWS#",
    ".......#WSSWSSSG#",
    ".......#WGGWSGGD#",
    ".......#WSSWSSSG#",
    ".......#WGGWSGGD#",
    "...###.#WSSWSSSG#.###",
    "...#W#.#WGGWSGGD#.#S#",
    "...#W#.#WSSWSSSG#.#S#",
    "...#W#.#WGGWSGGD#.#S#",
    "...#W###WSSWSSSG###S#",
    "...#WBB#BLLLBBBN#BBS#",
    "...#W#.#BBLBBBNN#.#S#",
    "....#W#.#BBBBNN#.#S#",
    ".....#W#.######.#S#",
    "......#WSSSSSSSSG#",
    ".......##########",
    "..........#WS#",
    "..........#WS#",
    "..........#WS#",
    ".......####WS####",
    "......#WWWWSSSSSG#",
    ".....#SSSSSSSSSSGG#",
    ".....##############",
  ],
  mail: [
    "..........####",
    "........##WSSG##",
    "......##WSSSSSSG##",
    "....###############",
    "....#WWWWWWWWWWWWW#",
    "..###WBBBBBBBBBBBW###",
    ".#WB#WWWWWWWWWWWWW#BG#",
    "#WBB#WGGGGGGGGGGGW#BBG#",
    "#WLB#WWWWWWWWWWWWW#BLG#",
    "#WWL#WGGGGGGGWWWWW#LWG#",
    "#WSW##WWWWWWWWWWW##WSG#",
    "#WSSSW##WWWWWWW##WSSSG#",
    "#WSSSSSW##WWW##WSSSSSG#",
    "#WSSSSSSSW###WSSSSSSSG#",
    "#WSSSSSSGGWWWGGSSSSSSG#",
    "#WSSSSGGWWWWWWWGGSSSSG#",
    "#WSSGGWWWWWWWWWWWGGSSG#",
    "#WGGWWWWWWWWWWWWWWWGGG#",
    "#WSSSSSSSSSSSSSSSSSSSG#",
    "#GGGGGGGGGGGGGGGGGGGGG#",
    ".#####################",
  ],
};

function render(rows) {
  const width = Math.max(...rows.map(row => row.length));
  const left = Math.floor((24 - width) / 2);
  const top = Math.floor((24 - rows.length) / 2);
  if (left < 0 || top < 0) throw new Error("Icon exceeds the grid");
  const image = new PNG({ width: 24, height: 24 });
  image.data.fill(0);
  rows.forEach((row, y) => {
    Array.from(row).forEach((pixel, x) => {
      if (!(pixel in palette)) throw new Error("Unknown pixel " + pixel);
      image.data.writeUInt32BE(palette[pixel], ((y + top) * 24 + x + left) * 4);
    });
  });
  return PNG.sync.write(image);
}

for (const [name, rows] of Object.entries(icons)) {
  const png = render(rows);
  writeFileSync(new URL(`../public/desktop/${name}.png`, import.meta.url), png);
  if (name === "computer") {
    // One 32-bit PNG entry in a Windows icon directory.
    const header = Buffer.alloc(22);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(1, 4);
    header[6] = header[7] = 24;
    header.writeUInt16LE(1, 10);
    header.writeUInt16LE(32, 12);
    header.writeUInt32LE(png.length, 14);
    header.writeUInt32LE(header.length, 18);
    writeFileSync(new URL("../app/favicon.ico", import.meta.url), Buffer.concat([header, png]));
  }
}
