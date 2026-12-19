import { mime, v } from "@vivalence/typology";
import { Deck } from "./schematics.js";

export { aperture } from "./aperture.js";
export { tools } from "./tools.js";
export { repl } from "./repl.js";
export { primer } from "./primer.js";
export { boot } from "./boot.js";

export const manifest = {
  type: "editor",
  slug: "deck",
  name: "Deck",
  description:
    "A reveal.js deck written and shown on one buffer: a .md · .html under a root is pulled " +
    "onto the buffer where it lies, typed with vim beside its slides, saved back to its file, " +
    "and presented from the same buffer in its own design.",
  version: "0.1.0",
  traits: ["SURFACED", "EXPOSED", "REPLING", "TOOLING", "PRIMER", "BOOTED"],
};

export const statics = {
  roots: [],
  formats: ["md", "html"],
  ignore: [
    "bak",
    "archive",
    "node_modules",
    ".git",
    ".jj",
    ".DS_Store",
    "*.bak",
    ".#*",
    "#*#",
  ],
};

export const buffer = v
  .buffer({ data: Deck })
  .desc("One deck on the desk: its root, its File, the draft, the phase, the slide in view.")
  .example({ root: "/home/finn/decks", phase: "rendered", theme: "serif" });

export const surfaces = [{ slug: "deck", mount: "buffer/Deck.jsx", mime: mime.dom.solid }];
