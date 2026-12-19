import { relative } from "jsr:@std/path@1.1.4";
import { Vector } from "@vivalence/typology";
import * as acts from "./acts.js";
import * as roots from "./roots.js";
import {
  Deck,
  Desk,
  Dress,
  Move,
  Pull,
  Root,
  Show,
  Spread,
  Tune,
  Type,
} from "./schematics.js";

export const aperture = new Vector()
  .open(
    {
      nature: "/deck/roots",
      valence:
        "the folders a desk may list: the mask's statics.roots, then the mode's mountpoint. " +
        "Example: /deck/roots",
    },
    (ctx) => roots.candidates(ctx.mode),
  )
  .open(
    {
      nature: "/deck/root",
      valence:
        "link a folder to the desk; refused outside the allowed roots. " +
        'Example: { buffer: "01JQ…", root: "~/decks/2026" }',
      input: Root,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const root = await roots.chosen(await roots.candidates(ctx.mode), ctx.input.root);
        return await acts.kept(ctx, buffer, { ...Deck.cast(buffer.data), root });
      });
    },
  )
  .open(
    {
      nature: "/deck/list",
      valence:
        "every .md · .html under each folder the desk shows: the allowed roots, then the " +
        "desk's root; each deck by path with its size and time, the ignore list applied. " +
        'Example: { buffer: "01JQ…" }',
      input: Desk,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = await acts.rooted(ctx, buffer);
        const folders = await acts.folders(ctx, data);
        return {
          root: data.root,
          folders: await Promise.all(
            folders.map(async (folder) => ({
              ...folder,
              decks: await acts.listing(ctx.mode, folder.path),
            })),
          ),
        };
      });
    },
  )
  .open(
    {
      nature: "/deck/pull",
      valence:
        "a deck onto the desk, linked where it lies: its File on the buffer, the draft clear; " +
        "refused over unsaved edits. " +
        'Example: { buffer: "01JQ…", path: "talks/q3.md" }',
      input: Pull,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        await acts.present(found.absolute, found.path);
        const file = await acts.filed(ctx, buffer, found.absolute);
        return await acts.opened(ctx, buffer, found.data, file);
      });
    },
  )
  .open(
    {
      nature: "/deck/create",
      valence:
        "a blank deck written under the root, then pulled; a taken path is pulled as it is. " +
        'Example: { buffer: "01JQ…", path: "talks/q4.md" }',
      input: Pull,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        if ((await acts.disk(found.absolute)) === null) {
          await acts.landed(found.absolute, acts.BLANK[found.type], null);
        }
        const file = await acts.filed(ctx, buffer, found.absolute);
        return await acts.opened(ctx, buffer, found.data, file);
      });
    },
  )
  .open(
    {
      nature: "/deck/read",
      valence:
        "the deck on the desk as the face draws it: the draft, else the disk, in \\n line ends. " +
        'Example: { buffer: "01JQ…" }',
      input: Desk,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = Deck.cast(buffer.data);
        const held = acts.desk(buffer, found);
        if (held === undefined) throw new Error(`deck: buffer ${buffer.id} has no deck open`);
        const path = relative(found.root, held.mount);
        const text = await acts.present(held.mount, path);
        const file = await acts.filed(ctx, buffer, held.mount);
        const data = found.draft === null ? { ...found, from: file.hash } : found;
        await acts.kept(ctx, buffer, data);
        return {
          file: file.id,
          path,
          mime: file.mime,
          from: data.from,
          moved: file.hash !== data.from,
          text: data.draft === null ? text : data.draft,
        };
      });
    },
  )
  .open(
    {
      nature: "/deck/type",
      valence:
        "his typing: the draft and its caret kept on the buffer; " +
        "a draft equal to the disk is no draft. " +
        'Example: { buffer: "01JQ…", draft: "# Q3\\n", caret: { anchor: 4, head: 4 } }',
      input: Type,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = Deck.cast(buffer.data);
        const file = acts.desk(buffer, data);
        if (file === undefined) throw new Error(`deck: buffer ${buffer.id} has no deck open`);
        const text = await acts.disk(file.mount);
        const same = text !== null && text.replaceAll("\r\n", "\n") === ctx.input.draft;
        return await acts.kept(ctx, buffer, {
          ...data,
          draft: same && file.hash === data.from ? null : ctx.input.draft,
          caret: ctx.input.caret,
        });
      });
    },
  )
  .open(
    {
      nature: "/deck/show",
      valence:
        "the slide in his view, kept on the buffer. " +
        'Example: { buffer: "01JQ…", slide: { h: 2, v: 0 } }',
      input: Show,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        return await acts.kept(ctx, buffer, { ...Deck.cast(buffer.data), slide: ctx.input.slide });
      });
    },
  )
  .open(
    {
      nature: "/deck/desk",
      valence:
        "the desk's panes and their sizes, kept on the buffer. " +
        'Example: { buffer: "01JQ…", layout: { sidebar: true, overlay: true, rail: 18 } }',
      input: Spread,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        return await acts.kept(ctx, buffer, { ...Deck.cast(buffer.data), desk: ctx.input.layout });
      });
    },
  )
  .open(
    {
      nature: "/deck/look",
      valence:
        "his edits to one theme, kept on the buffer; no edit left gives the theme back. " +
        'Example: { buffer: "01JQ…", theme: "night", look: { accent: "#e7ad52" } }',
      input: Dress,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = Deck.cast(buffer.data);
        const others = Object.entries(data.looks).filter(([theme]) => theme !== ctx.input.theme);
        const edited = Object.keys(ctx.input.look).length
          ? [[ctx.input.theme, ctx.input.look]]
          : [];
        const looks = Object.fromEntries([...others, ...edited]);
        return await acts.kept(ctx, buffer, { ...data, looks });
      });
    },
  )
  .open(
    {
      nature: "/deck/tune",
      valence:
        "the desk's settings, kept on the buffer. " +
        'Example: { buffer: "01JQ…", settings: { numbers: false } }',
      input: Tune,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = Deck.cast(buffer.data);
        return await acts.kept(ctx, buffer, { ...data, settings: ctx.input.settings });
      });
    },
  )
  .open(
    {
      nature: "/deck/move",
      valence:
        "a deck or a folder into another folder on disk, inside the allowed roots; refused " +
        "onto a taken name. The desk follows the decks it holds there, drafts and all. " +
        "A name renames it on the way. " +
        'Example: { buffer: "01JQ…", from: "talks/q3.md", into: "~/decks/2025" }',
      input: Move,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = await acts.rooted(ctx, buffer);
        const input = ctx.input;
        return await acts.moved(ctx, buffer, data, input.from, input.into, input.name);
      });
    },
  )
  .open(
    {
      nature: "/deck/delete",
      valence:
        "a deck off the disk, for good; the desk lets go of it, its draft too. " +
        'Example: { buffer: "01JQ…", path: "talks/q3.md" }',
      input: Pull,
    },
    async (ctx) => {
      const buffer = await acts.claim(ctx, ctx.input.buffer);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = await acts.rooted(ctx, buffer);
        return await acts.deleted(ctx, buffer, data, ctx.input.path);
      });
    },
  );
