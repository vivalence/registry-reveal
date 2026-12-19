export const STACKS = {
  Palatino: '"Palatino Linotype", "Book Antiqua", Palatino, serif',
  "Source Sans 3": '"Source Sans 3", "Source Sans Pro", Helvetica, sans-serif',
  Lato: "Lato, sans-serif",
  "League Gothic": '"League Gothic", Impact, sans-serif',
  Montserrat: "Montserrat, sans-serif",
  "Open Sans": '"Open Sans", sans-serif',
  "News Cycle": '"News Cycle", Impact, sans-serif',
  Quicksand: "Quicksand, sans-serif",
  Ubuntu: "Ubuntu, sans-serif",
  Merriweather: "Merriweather, serif",
  Poppins: "Poppins, sans-serif",
  Inter: "Inter, sans-serif",
  "IBM Plex Sans": '"IBM Plex Sans", sans-serif',
  "system-ui": "system-ui, sans-serif",
  "Victor Mono": '"Victor Mono", monospace',
  "Source Code Pro": '"Source Code Pro", monospace',
  "IBM Plex Mono": '"IBM Plex Mono", monospace',
  "Space Mono": '"Space Mono", monospace',
  monospace: "monospace",
};

export const GOOGLE = {
  "Source Sans 3": "wght@400;600;700",
  Lato: "wght@400;700",
  "League Gothic": "wght@400",
  Montserrat: "wght@400;500;600;700",
  "Open Sans": "wght@400;600;700",
  "News Cycle": "wght@400;700",
  Quicksand: "wght@400;500;600;700",
  Ubuntu: "wght@400;500;700",
  Merriweather: "wght@400;700",
  "Source Code Pro": "wght@400;600",
};

export const SERVED = [
  "Poppins",
  "Inter",
  "IBM Plex Sans",
  "Victor Mono",
  "IBM Plex Mono",
  "Space Mono",
];

export const CARRIED = {
  night: {
    headingFont: "var(--font-family-sans-heading)",
    bodyFont: "var(--font-family-sans-text)",
    codeFont: "var(--font-family-code)",
  },
};

export const SWATCHES = [
  ["background", "background"],
  ["text", "text"],
  ["heading", "heading"],
  ["accent", "accent"],
  ["link", "link"],
  ["selection", "selection"],
  ["code", "code"],
  ["ground", "code ground"],
];

export const FACED = [
  ["headingFace", "heading"],
  ["bodyFace", "body"],
  ["codeFace", "code"],
];

export const WEIGHED = { normal: "400", bold: "700" };

export const declared = (css, name) => {
  const found = css.match(new RegExp(`${name}:\\s*([^;}]+)`));
  return found === null ? null : found[1].trim();
};

export const hexed = (colour) =>
  /^#[0-9a-f]{3}$/i.test(colour)
    ? `#${[...colour.slice(1)].map((digit) => digit + digit).join("")}`.toLowerCase()
    : colour.toLowerCase();

export const worn = (css) => {
  const background = hexed(declared(css, "--r-background-color"));
  const text = hexed(declared(css, "--r-main-color"));
  const link = hexed(declared(css, "--r-link-color"));
  const weight = declared(css, "--r-heading-font-weight");
  return {
    background,
    text,
    heading: hexed(declared(css, "--r-heading-color")),
    accent: hexed(declared(css, "--r-list-bullet-color") ?? link),
    link,
    selection: hexed(declared(css, "--r-selection-background-color")),
    code: hexed(declared(css, "--r-inline-code-color") ?? text),
    ground: background,
    headingFont: declared(css, "--r-heading-font"),
    bodyFont: declared(css, "--r-main-font"),
    codeFont: declared(css, "--r-code-font"),
    weight: WEIGHED[weight] ?? weight,
    case: declared(css, "--r-heading-text-transform"),
  };
};

export const seen = (theme, css, look) => ({
  ...worn(css),
  ...CARRIED[theme],
  ...Object.fromEntries(SWATCHES.filter(([key]) => key in look).map(([key]) => [key, look[key]])),
  ...("headingFace" in look ? { headingFont: STACKS[look.headingFace] } : {}),
  ...("bodyFace" in look ? { bodyFont: STACKS[look.bodyFace] } : {}),
  ...("codeFace" in look ? { codeFont: STACKS[look.codeFace] } : {}),
  ...("weight" in look ? { weight: look.weight } : {}),
  ...("case" in look ? { case: look.case } : {}),
});

export const SET = [
  ["background", (value) => `--r-background-color: ${value}; --r-background: ${value};`],
  ["text", (value) => `--r-main-color: ${value};`],
  ["heading", (value) => `--r-heading-color: ${value};`],
  ["accent", (value) => `--r-list-bullet-color: ${value};`],
  [
    "link",
    (value) =>
      `--r-link-color: ${value}; --r-link-color-hover: ${value}; ` +
      `--r-link-color-dark: ${value};`,
  ],
  ["selection", (value) => `--r-selection-background-color: ${value};`],
  ["code", (value) => `--r-inline-code-color: ${value};`],
  ["headingFace", (value) => `--r-heading-font: ${STACKS[value]};`],
  ["bodyFace", (value) => `--r-main-font: ${STACKS[value]};`],
  ["codeFace", (value) => `--r-code-font: ${STACKS[value]};`],
  ["weight", (value) => `--r-heading-font-weight: ${value};`],
  ["case", (value) => `--r-heading-text-transform: ${value};`],
];

export const RULES = [
  [
    "accent",
    () => ".reveal ul li::marker, .reveal ol li::marker { color: var(--r-list-bullet-color); }",
  ],
  ["code", () => ".reveal code { color: var(--r-inline-code-color); }"],
  ["ground", (value) => `.reveal code { background-color: ${value}; }`],
];

export const dressed = (look) => {
  const declared = SET.filter(([key]) => key in look).map(([key, set]) => set(look[key]));
  const ruled = RULES.filter(([key]) => key in look).map(([key, rule]) => rule(look[key]));
  return `:root { ${declared.join(" ")} }\n${ruled.join("\n")}`;
};

export const faces = (look) =>
  FACED.filter(([key]) => key in look).map(([key]) => look[key]);

export const imports = (look) =>
  faces(look)
    .filter((face) => face in GOOGLE)
    .map((face) =>
      `@import url("https://fonts.googleapis.com/css2?family=${face.replaceAll(" ", "+")}:` +
      `${GOOGLE[face]}&display=swap");`
    )
    .join("\n");
