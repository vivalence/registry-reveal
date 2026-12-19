import { basename, dirname, isAbsolute, join, relative } from "jsr:@std/path@1.1.4";
import paladin from "@vivalence/paladin";
import { mime } from "@vivalence/typology";
import * as roots from "./roots.js";
import { Deck } from "./schematics.js";
import { address } from "./slides.js";

export const BLANK = {
  [mime.markdown]: "# Untitled\n\n---\n\n## A slide\n",
  [mime.html]:
    "<section>\n  <h1>Untitled</h1>\n</section>\n<section>\n  <h2>A slide</h2>\n</section>\n",
};

export const typed = (path) => {
  const type = mime.of(path);
  if (!(type in BLANK)) throw new Error(`deck: ${path} is neither .md nor .html`);
  return type;
};

export const serial = (mode, id, task) => {
  const tail = (mode.deck.queue.get(id) ?? Promise.resolve()).then(task);
  mode.deck.queue.set(id, tail.catch(() => {}));
  return tail;
};

export const claim = async (ctx, id) => {
  const buffer = await ctx.entities.buffer.findOne({ id });
  if (buffer === null) throw new Error(`deck: no buffer ${id}`);
  if (buffer.mode === null || buffer.mode.id !== ctx.mode.id) {
    throw new Error(`deck: buffer ${id} is not a deck buffer`);
  }
  return buffer;
};

export const newest = async (ctx) => {
  const [held] = await ctx.entities.buffer.find(
    { thread: ctx.thread, mode: ctx.mode.id },
    { orderBy: { index: "desc" }, limit: 1 },
  );
  if (held !== undefined) return held;
  const buffer = await ctx.mode.buffer({ thread: ctx.thread });
  await ctx.entities.em.flush();
  return buffer;
};

export const kept = async (ctx, buffer, data) => {
  buffer.data = Deck.cast(data);
  await ctx.entities.em.flush();
  return buffer;
};

export const rooted = async (ctx, buffer) => {
  const data = Deck.cast(buffer.data);
  if (data.root !== undefined) return data;
  const [first] = await roots.candidates(ctx.mode);
  await kept(ctx, buffer, { ...data, root: first.path });
  return Deck.cast(buffer.data);
};

export const located = async (ctx, data, path) => {
  const held = roots.expanded(path);
  if (!isAbsolute(held)) return roots.settled(data.root, join(data.root, held));
  const found = await roots.candidates(ctx.mode);
  const allowed = found.find((root) => roots.inside(root.path, held));
  if (allowed === undefined) {
    throw new Error(
      `deck: ${held} is outside every allowed root — ` +
        found.map((root) => root.path).join(" · "),
    );
  }
  return roots.settled(allowed.path, held);
};

export const sought = async (ctx, buffer, path) => {
  const data = await rooted(ctx, buffer);
  const absolute = await located(ctx, data, path);
  const held = relative(data.root, absolute);
  return { data, absolute, path: held, type: typed(held) };
};

export const listing = async (mode, root) =>
  (await paladin.find.index(root, mode.statics.ignore))
    .filter((file) => mode.statics.formats.includes(file.format))
    .map((file) => ({ path: file.path, bytes: file.bytes, mtime: file.mtime }));

export const folders = async (ctx, data) => {
  const found = await roots.candidates(ctx.mode);
  return [...found, ...roots.linked(found, data.root)];
};

export const disk = (absolute) =>
  paladin.read.text(absolute).then(
    (text) => text,
    (error) => {
      if (error instanceof Deno.errors.NotFound) return null;
      throw error;
    },
  );

export const present = async (absolute, path) => {
  const text = await disk(absolute);
  if (text === null) throw new Error(`${path}: no such deck. /write creates one.`);
  return text.replaceAll("\r\n", "\n");
};

export const landed = async (absolute, text, before) => {
  await paladin.write.dir(dirname(absolute));
  const crlf = before !== null && before.includes("\r\n");
  await paladin.write.text(absolute, crlf ? text.replaceAll("\n", "\r\n") : text);
};

export const filed = async (ctx, buffer, absolute) => {
  const file = await ctx.entities.file.record({
    mode: ctx.mode.id,
    user: ctx.user.id,
    path: absolute,
    mount: absolute,
    mime: typed(absolute),
    bytes: await paladin.read.bytes(absolute),
  });
  buffer.files.add(file);
  return file;
};

export const desk = (buffer, data) =>
  buffer.files.getItems().find((file) => file.id === data.open);

export const opened = async (ctx, buffer, data, file) => {
  await ctx.mode.deck.watch(dirname(file.mount));
  if (data.open === file.id) return kept(ctx, buffer, data);
  const { [file.id]: returned, ...waiting } = data.parked;
  const left = { from: data.from, draft: data.draft, caret: data.caret, slide: data.slide };
  const leaving = data.draft === null || data.open === null ? {} : { [data.open]: left };
  return kept(ctx, buffer, {
    ...data,
    open: file.id,
    from: file.hash,
    draft: null,
    caret: { anchor: 0, head: 0 },
    slide: { h: 0, v: 0 },
    ...returned,
    parked: { ...waiting, ...leaving },
  });
};

export const moved = async (ctx, buffer, data, from, into, name) => {
  const source = await located(ctx, data, from);
  const folder = await located(ctx, data, into);
  if ((await roots.candidates(ctx.mode)).some((root) => root.path === source)) {
    throw new Error(`deck: ${source} is a root; it stays where it lies`);
  }
  if ((await roots.real(folder)) === null) throw new Error(`deck: ${folder} is not a folder`);
  if (roots.inside(source, folder)) throw new Error(`deck: ${source} cannot move into itself`);
  const held = name === undefined ? basename(source) : name;
  const target = await located(ctx, data, join(folder, held));
  if (!(await Deno.stat(source)).isDirectory) typed(target);
  const taken = await Deno.lstat(target).then(() => true, (error) => {
    if (error instanceof Deno.errors.NotFound) return false;
    throw error;
  });
  if (taken) throw new Error(`deck: ${target} is taken, nothing moved`);
  await Deno.rename(source, target);
  const shifted = new Map();
  for (const file of buffer.files.getItems().filter((held) => roots.inside(source, held.mount))) {
    const mount = join(target, relative(source, file.mount));
    buffer.files.remove(file);
    if ((await disk(mount)) !== null) shifted.set(file.id, await filed(ctx, buffer, mount));
  }
  for (const file of shifted.values()) await ctx.mode.deck.watch(dirname(file.mount));
  const after = (id) => (shifted.has(id) ? shifted.get(id).id : id);
  return kept(ctx, buffer, {
    ...data,
    root: roots.inside(source, data.root) ? join(target, relative(source, data.root)) : data.root,
    open: data.open === null ? null : after(data.open),
    parked: Object.fromEntries(Object.entries(data.parked).map(([id, left]) => [after(id), left])),
  });
};

export const deleted = async (ctx, buffer, data, path) => {
  const source = await located(ctx, data, path);
  typed(source);
  if ((await disk(source)) === null) throw new Error(`deck: ${source}: no such deck`);
  await paladin.remove.file(source);
  const gone = buffer.files.getItems().filter((file) => file.mount === source);
  for (const file of gone) buffer.files.remove(file);
  const open = gone.some((file) => file.id === data.open);
  return kept(ctx, buffer, {
    ...data,
    open: open ? null : data.open,
    from: open ? null : data.from,
    draft: open ? null : data.draft,
    parked: Object.fromEntries(
      Object.entries(data.parked).filter(([id]) => !gone.some((file) => file.id === id)),
    ),
  });
};

export const written = async (ctx, buffer, found, text, slide) => {
  const held = desk(buffer, found.data);
  const parked = buffer.files
    .getItems()
    .some((file) => file.mount === found.absolute && file.id in found.data.parked);
  const typing = found.data.draft !== null && held !== undefined && held.mount === found.absolute;
  if (typing || parked) {
    throw new Error(
      `${found.path}: he has unsaved edits there, nothing written. ` +
        "Ask him to save (:w) or revert (:e!).",
    );
  }
  await landed(found.absolute, text, await disk(found.absolute));
  const file = await filed(ctx, buffer, found.absolute);
  await ctx.mode.deck.watch(dirname(found.absolute));
  const free = found.data.open === null || found.data.open === file.id;
  return kept(
    ctx,
    buffer,
    free ? { ...found.data, open: file.id, from: file.hash, draft: null, slide } : found.data,
  );
};

export const answered = (buffer, body) => {
  const data = Deck.cast(buffer.data);
  const file = desk(buffer, data);
  if (file === undefined) return `${body}\n\nHe has no deck open.`;
  return (
    `${body}\n\nHe is on slide ${address(data.slide)} of ${relative(data.root, file.mount)}, ` +
    `in the ${data.phase} phase${data.draft === null ? "" : ", with unsaved edits"}.`
  );
};
