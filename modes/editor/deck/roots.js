import {
  basename,
  dirname,
  isAbsolute,
  join,
  normalize,
  relative,
  SEPARATOR,
} from "jsr:@std/path@1.1.4";

export const expanded = (path) =>
  path === "~" || path.startsWith("~/") ? join(Deno.env.get("HOME"), path.slice(1)) : path;

export const real = (path) =>
  Deno.realPath(path).then(
    async (held) => ((await Deno.stat(held)).isDirectory ? held : null),
    (error) => {
      if (error instanceof Deno.errors.NotFound) return null;
      throw error;
    },
  );

export const candidates = async (mode) => {
  const declared = [
    ...mode.statics.roots.map((path) => ({ label: path, path: expanded(path) })),
    { label: "mountpoint", path: mode.deck.mountpoint },
  ];
  const found = [];
  for (const entry of declared) {
    const path = await real(entry.path);
    if (path === null || found.some((held) => held.path === path)) continue;
    found.push({ label: entry.label, path });
  }
  return found;
};

export const linked = (roots, path) => {
  if (roots.some((root) => root.path === path)) return [];
  const parent = roots.find((root) => inside(root.path, path));
  if (parent === undefined) throw new Error(`deck: ${path} is outside every allowed root`);
  return [{ label: join(parent.label, relative(parent.path, path)), path }];
};

export const inside = (root, path) => {
  const base = root.endsWith(SEPARATOR) ? root : `${root}${SEPARATOR}`;
  const held = normalize(path);
  return held === root || held.startsWith(base);
};

export const chosen = async (roots, wanted) => {
  if (!isAbsolute(expanded(wanted))) throw new Error(`deck: root ${wanted} is not absolute`);
  const path = await real(expanded(wanted));
  if (path === null) throw new Error(`deck: ${wanted} is not a directory`);
  if (!roots.some((root) => inside(root.path, path))) {
    throw new Error(
      `deck: ${path} is outside every allowed root — ` +
        roots.map((root) => root.path).join(" · "),
    );
  }
  return path;
};

export const contained = (root, path) => {
  if (!isAbsolute(path)) throw new Error(`deck: path ${JSON.stringify(path)} is not absolute`);
  const held = normalize(path);
  if (!inside(root, held)) throw new Error(`deck: ${held} is outside the root ${root}`);
  return held;
};

export const settled = async (root, path) => {
  const held = contained(root, path);
  const rest = [];
  let probe = held;
  while (true) {
    try {
      const resolved = await Deno.realPath(probe);
      return contained(root, rest.length ? join(resolved, ...rest.toReversed()) : resolved);
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
      const link = await Deno.lstat(probe).then((stat) => stat.isSymlink, () => false);
      if (link) throw new Error(`deck: ${probe} is a link to a missing target`);
      const up = dirname(probe);
      if (up === probe) throw error;
      rest.push(basename(probe));
      probe = up;
    }
  }
};
