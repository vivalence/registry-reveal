export const NARROW = 760;

export const grown = (folder) => {
  const top = { key: folder.path, name: folder.label.split("/").at(-1), label: folder.label };
  const nodes = new Map([[top.key, { ...top, folders: [], decks: [] }]]);
  for (const deck of folder.decks.toSorted((left, right) => left.path.localeCompare(right.path))) {
    const parts = deck.path.split("/");
    const node = parts.slice(0, -1).reduce((held, part) => {
      const key = `${held.key}/${part}`;
      if (!nodes.has(key)) {
        nodes.set(key, { key, name: part, label: part, folders: [], decks: [] });
        held.folders.push(nodes.get(key));
      }
      return nodes.get(key);
    }, nodes.get(top.key));
    node.decks.push({ ...deck, key: `${folder.path}/${deck.path}`, name: parts.at(-1) });
  }
  return nodes.get(top.key);
};

export const counted = (node) =>
  node.decks.length + node.folders.reduce((sum, child) => sum + counted(child), 0);

export const matching = (node, query) =>
  node.decks.some((deck) => deck.path.toLowerCase().includes(query)) ||
  node.folders.some((child) => matching(child, query));

export function* walked(node, depth, held) {
  const open = held.query !== "" || held.opened.has(node.key);
  yield {
    kind: "folder",
    key: node.key,
    depth,
    label: node.name,
    meta: depth === 0 ? node.label : String(counted(node)),
    open,
    live: held.current !== null && held.current.startsWith(`${node.key}/`),
    top: depth === 0,
  };
  if (!open) return;
  for (const child of node.folders) {
    if (held.query === "" || matching(child, held.query)) yield* walked(child, depth + 1, held);
  }
  for (const deck of node.decks) {
    if (held.query !== "" && !deck.path.toLowerCase().includes(held.query)) continue;
    yield {
      kind: "deck",
      key: deck.key,
      depth: depth + 1,
      label: deck.name,
      meta: "",
      needs: held.unsaved.includes(deck.key),
      current: deck.key === held.current,
    };
  }
}

export const offered = (typed) => [
  ...(/\.(md|html)$/.test(typed)
    ? [{ kind: "create", key: `create ${typed}`, label: `new deck  ${typed}`, path: typed }]
    : []),
  ...(/^[/~]/.test(typed) && !/\.(md|html)$/.test(typed)
    ? [{ kind: "link", key: `link ${typed}`, label: `link folder  ${typed}`, path: typed }]
    : []),
];

export const shelved = (shelf, held) =>
  shelf.folders
    .map(grown)
    .filter((node) => held.query === "" || matching(node, held.query))
    .flatMap((node) => [...walked(node, 0, held)]);

export const spread = (layout) => {
  const rail = layout.sidebar;
  const right = layout.slides || layout.text;
  const middle = layout.source || right;
  const stage = layout.stage === null ? 0.6 : layout.stage;
  const stacked = layout.slides && layout.text && ["top", "bottom"].includes(layout.edge);
  const beside = layout.slides && layout.text && !stacked;
  const order = ["top", "left"].includes(layout.edge)
    ? ["strip", "staging", "stage"]
    : ["stage", "staging", "strip"];
  const share = layout.source ? 1 - layout.split : 1;
  const column = stacked ? order : [layout.slides ? "stage" : "strip"];
  const high = {
    stage: `minmax(0, ${stage}fr)`,
    staging: "1px",
    strip: `minmax(0, ${1 - stage}fr)`,
  };
  const wide = {
    stage: `minmax(0, ${share * stage}fr)`,
    staging: "1px",
    strip: `minmax(0, ${share * (1 - stage)}fr)`,
  };
  const cells = [
    [rail, middle || layout.theme ? `${layout.rail}rem` : "minmax(0, 1fr)", ["rail"]],
    [rail && (middle || layout.theme), "1px", ["railing"]],
    [layout.source, `minmax(0, ${right ? layout.split : 1}fr)`, ["source"]],
    [layout.source && right, "1px", ["splitting"]],
    [right && !beside, `minmax(0, ${share}fr)`, column],
    ...order.map((name) => [beside, wide[name], [name]]),
    [layout.theme && (rail || middle), "1px", ["asiding"]],
    [layout.theme, middle ? `${layout.aside}rem` : "minmax(0, 1fr)", ["aside"]],
  ].filter(([shown]) => shown);
  const lanes = cells.length ? cells : [[true, "minmax(0, 1fr)", ["."]]];
  return {
    widths: lanes.map(([, size]) => size).join(" "),
    heights: stacked ? order.map((name) => high[name]).join(" ") : "minmax(0, 1fr) 0 0",
    template: [0, 1, 2]
      .map((index) => `"${lanes.map(([, , names]) => names[index] ?? names[0]).join(" ")}"`)
      .join(" "),
    areas: lanes.flatMap(([, , names]) => names),
  };
};

export const PANES = [
  ["sidebar", "sidebar"],
  ["source", "source"],
  ["slides", "slides"],
  ["text", "text"],
  ["theme", "theme"],
];

export const EDGES = {
  top: "M4 5h16v14H4zM4 10h16",
  bottom: "M4 5h16v14H4zM4 14h16",
  left: "M4 5h16v14H4zM10 5v14",
  right: "M4 5h16v14H4zM14 5v14",
};

export const TABS = [
  ["files", "M3 6h6l2 2h10v11H3z"],
  ["outline", "M4 6h3M10 6h10M4 12h3M10 12h10M4 18h3M10 18h10"],
  ["source", "M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"],
  ["text", "M3 4h18v8H3zM3 16h18M3 20h12"],
  ["theme", "M5 20l6-16h2l6 16M8 14h8"],
];

export const UNDER = {
  files: "rail",
  outline: "rail",
  source: "source",
  text: "strip",
  theme: "aside",
};

export const pocket = (layout) =>
  layout.tab === "text"
    ? {
      widths: "minmax(0, 1fr)",
      heights: "15rem 1px minmax(0, 1fr)",
      template: '"stage" "staging" "strip"',
      areas: ["stage", "staging", "strip"],
    }
    : {
      widths: "minmax(0, 1fr)",
      heights: "15rem minmax(0, 1fr)",
      template: `"stage" "${UNDER[layout.tab]}"`,
      areas: ["stage", UNDER[layout.tab]],
    };

export const clocked = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
