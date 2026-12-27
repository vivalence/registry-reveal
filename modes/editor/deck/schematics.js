import { v } from "@vivalence/typology";

export const PHASES = ["source", "rendered", "present"];

export const THEMES = [
  "black",
  "white",
  "league",
  "beige",
  "night",
  "serif",
  "simple",
  "solarized",
  "blood",
  "moon",
  "dracula",
  "sky",
  "black-contrast",
  "white-contrast",
];

export const FACES = [
  "Palatino",
  "Source Sans 3",
  "Lato",
  "League Gothic",
  "Montserrat",
  "Open Sans",
  "News Cycle",
  "Quicksand",
  "Ubuntu",
  "Merriweather",
  "Poppins",
  "Inter",
  "IBM Plex Sans",
  "system-ui",
];

export const CODES = ["Victor Mono", "Source Code Pro", "IBM Plex Mono", "Space Mono", "monospace"];

export const WEIGHTS = ["400", "500", "600", "700"];

export const CASES = ["none", "uppercase"];

export const TABS = ["files", "outline", "source", "text", "theme"];

export const EDGES = ["top", "bottom", "left", "right"];

export const PRESETS = {
  source: { sidebar: true, source: true, slides: true, text: false },
  rendered: { sidebar: true, source: false, slides: true, text: true },
  present: { sidebar: false, source: false, slides: true, text: false },
};

export const Caret = v.object({
  anchor: v.integer({ minimum: 0 }).desc("Where the selection starts, in chars.").example(812),
  head: v.integer({ minimum: 0 }).desc("Where the caret stands, in chars.").example(812),
});

export const Slide = v.object({
  h: v.integer({ minimum: 0 }).desc("The horizontal slide, from 0.").example(2),
  v: v.integer({ minimum: 0 }).desc("The vertical slide under it, from 0.").example(0),
});

export const Parked = v.object({
  from: v.union([v.string(), v.null()]).desc("The File's hash that draft was typed over."),
  draft: v.string().desc("The deck as he left it, unsaved."),
  caret: Caret,
  slide: Slide,
});

export const Share = v.number({ minimum: 0.2, maximum: 0.8 });

export const DeskLayout = v.object({
  sidebar: v.boolean().default(true).desc("The rail: the folders over the outline."),
  source: v.boolean().default(true).desc("The whole deck in vim."),
  slides: v.boolean().default(true).desc("The slide in view, drawn by reveal."),
  text: v.boolean().default(false).desc("The slide in view's own text, under it."),
  edge: v.enum(EDGES).default("bottom").desc("The side of the slides their text lies on."),
  theme: v.boolean().default(true).desc("The theme the slides wear, and its edits."),
  overlay: v.boolean().default(false).desc("The outline over the folders, alone in the rail."),
  grid: v.boolean().default(false).desc("The outline as columns of slides, dragged in two axes."),
  zoom: v.number({ minimum: 5, maximum: 60 }).default(8.5).desc("A grid column's width, in rem."),
  hidden: v.boolean().default(false).desc("The outline with its hidden slides, dimmed."),
  rail: v.number({ minimum: 10, maximum: 80 }).default(16).desc("The rail's width, in rem."),
  aside: v.number({ minimum: 15, maximum: 32.5 }).default(18.75).desc("The theme's width, in rem."),
  split: Share.default(0.5).desc("The source's share beside the slides.").example(0.4),
  stage: v
    .union([Share, v.null()])
    .default(null)
    .desc("The slides' share above their text; null shares three to two.")
    .example(0.6),
  shelf: v
    .union([Share, v.null()])
    .default(null)
    .desc("The folders' share above the outline; null shares evenly.")
    .example(0.5),
  tab: v.enum(TABS).default("source").desc("On a phone: the one pane under the slides."),
});

export const Colour = v
  .string({ pattern: "^#[0-9a-fA-F]{6}$" })
  .desc("A colour as #rrggbb.")
  .example("#8b743d");

export const Look = v.object({
  background: Colour.optional(),
  text: Colour.optional(),
  heading: Colour.optional(),
  accent: Colour.optional().desc("The list bullets."),
  link: Colour.optional(),
  selection: Colour.optional(),
  code: Colour.optional(),
  ground: Colour.optional().desc("Behind the code."),
  headingFace: v.enum(FACES).optional(),
  bodyFace: v.enum(FACES).optional(),
  codeFace: v.enum(CODES).optional(),
  weight: v.enum(WEIGHTS).optional().desc("The headings' weight."),
  case: v.enum(CASES).optional().desc("The headings' case."),
});

export const Settings = v.object({
  numbers: v.boolean().default(true).desc("Line numbers beside the text."),
  autosave: v.boolean().default(false).desc("A draft is saved once the desk is quiet."),
  wrap: v.boolean().default(true).desc("A long line breaks to fit; off, the source scrolls sideways."),
});

export const Deck = v.object({
  root: v
    .string()
    .optional()
    .desc("The folder the desk lists, absolute, inside an allowed root.")
    .example("/home/finn/decks"),
  open: v
    .union([v.string(), v.null()])
    .default(null)
    .desc("The File on the desk, by id.")
    .example("01JQ…"),
  from: v
    .union([v.string(), v.null()])
    .default(null)
    .desc("The File's hash the desk last read; a save over a disk that moved off it is refused.")
    .example("9f2c…"),
  stocked: v
    .union([v.string(), v.null()])
    .default(null)
    .desc("When a watched folder last moved; the desk lists anew.")
    .example("2026-12-19T10:04:11.000Z"),
  draft: v
    .union([v.string(), v.null()])
    .default(null)
    .desc("The deck as typed and not yet saved; null while the disk holds it.")
    .example("# Q3\n\n---\n\n## Revenue\n"),
  caret: Caret.default({ anchor: 0, head: 0 }),
  phase: v
    .enum(PHASES)
    .default("source")
    .desc(
      "source: the text beside its slides. rendered: the slide, its own text under it. " +
        "present: the show alone.",
    )
    .example("rendered"),
  theme: v
    .enum(THEMES)
    .default("serif")
    .desc("The reveal theme the slides wear; the deck's own design, never the client's.")
    .example("dracula"),
  slide: Slide.default({ h: 0, v: 0 }),
  desk: DeskLayout.default({}).desc("The desk's panes and their sizes; a phase lays its preset."),
  looks: v
    .record(v.string(), Look)
    .default({})
    .desc("His edits to a theme, by theme; a theme he never touched has none.")
    .example({ night: { accent: "#e7ad52", headingFace: "Poppins", case: "uppercase" } }),
  settings: Settings.default({}),
  parked: v
    .record(v.string(), Parked)
    .default({})
    .desc("The unsaved decks he left for another, by File id; each returns when he pulls it.")
    .example({
      "01JQ…": {
        from: "9f2c…",
        draft: "# Q3\n",
        caret: { anchor: 4, head: 4 },
        slide: { h: 0, v: 0 },
      },
    }),
});

export const Buffered = v.string().desc("The deck buffer's id.").example("01JQ…");

export const Path = v
  .string({ minLength: 1 })
  .desc("A deck under the root, or absolute inside an allowed root.")
  .example("talks/q3.md");

export const Address = v
  .string({ pattern: "^[1-9][0-9]*(\\.[1-9][0-9]*)?$" })
  .desc("A slide as the outline numbers it: horizontal, then vertical; 2 is 2.1.")
  .example("2.1");

export const Source = v
  .string()
  .desc("One slide's text in the deck's format, without its separator.")
  .example("## Revenue\n\nUp 12%.\n\nnotes: pause here");

export const Desk = v.object({ buffer: Buffered });

export const Root = v.object({
  buffer: Buffered,
  root: v
    .string({ minLength: 1 })
    .desc("A folder inside an allowed root; ~ expands.")
    .example("~/decks/2026"),
});

export const Pull = v.object({ buffer: Buffered, path: Path });

export const Type = v.object({
  buffer: Buffered,
  draft: v.string().desc("The whole deck as it stands in his editor."),
  caret: Caret,
});

export const Show = v.object({ buffer: Buffered, slide: Slide });

export const Outline = v.object({ path: Path });

export const Read = v.object({ path: Path, at: Address.optional() });

export const Write = v.object({
  path: Path,
  content: v.string().desc("The whole deck.").example("# Q3\n\n---\n\n## Revenue\n"),
});

export const Edit = v.object({ path: Path, at: Address, content: Source });

export const Insert = v.object({
  path: Path,
  after: Address,
  content: Source,
  vertical: v
    .boolean()
    .default(false)
    .desc("Under the slide instead of beside it; markdown decks only.")
    .example(true),
});

export const Remove = v.object({ path: Path, at: Address });

export const Turn = v.object({ at: Address });

export const Spread = v.object({ buffer: Buffered, layout: DeskLayout });

export const Dress = v.object({ buffer: Buffered, theme: v.enum(THEMES), look: Look });

export const Tune = v.object({ buffer: Buffered, settings: Settings });

export const Move = v.object({
  buffer: Buffered,
  from: Path,
  into: Path.desc("The folder it moves into, under the root or absolute inside an allowed root."),
  name: v
    .string({ pattern: "^[^/]+$" })
    .optional()
    .desc("The name it takes there; its own when absent.")
    .example("q3-final.md"),
});
