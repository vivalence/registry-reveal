import { Vector } from "@vivalence/typology";
import * as acts from "./acts.js";
import { Deck, Edit, Insert, Outline, Read, Remove, Turn, Write } from "./schematics.js";
import * as slides from "./slides.js";

export const tools = new Vector()
  .open(
    {
      nature: "/decks",
      valence:
        "List every deck under his desk's root: .md and .html, by path with its size. " +
        "Example: {}",
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = await acts.rooted(ctx, buffer);
        const listed = (await acts.listing(ctx.mode, data.root))
          .map((deck) => `${deck.path}  ${deck.bytes} bytes`);
        const body = listed.length ? listed.join("\n") : "No decks yet. /write creates one.";
        return acts.answered(buffer, `[${data.root}]\n${body}`);
      });
    },
  )
  .open(
    {
      nature: "/outline",
      valence:
        "A deck's slides, numbered as horizontal.vertical with each one's first line; " +
        "the deck lands on his desk when it is free. " +
        'Example: { path: "talks/q3.md" }',
      input: Outline,
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        const text = await acts.present(found.absolute, found.path);
        const file = await acts.filed(ctx, buffer, found.absolute);
        if (found.data.open === null) await acts.opened(ctx, buffer, found.data, file);
        else await ctx.entities.em.flush();
        const outlined = slides.outline(found.type, text);
        const lines = outlined.map((slide) =>
          `${slides.address(slide)}  ${slide.v > 0 ? "  " : ""}${slide.title}`);
        return acts.answered(
          buffer,
          [`[${found.path} · ${outlined.length} slides]`, ...lines].join("\n"),
        );
      });
    },
  )
  .open(
    {
      nature: "/read",
      valence:
        "A deck's text as it lies on disk: whole, or one slide by its number. " +
        'Example: { path: "talks/q3.md", at: "2.1" }',
      input: Read,
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        const text = await acts.present(found.absolute, found.path);
        if (ctx.input.at === undefined) return acts.answered(buffer, `[${found.path}]\n${text}`);
        const all = slides.ranges(found.type, text);
        const slide = slides.reached(found.type, text, slides.parsed(ctx.input.at));
        if (slide === undefined) {
          throw new Error(`${found.path}: no slide ${ctx.input.at}; it has ${all.length} slides.`);
        }
        return acts.answered(
          buffer,
          `[${found.path} ${slides.address(slide)}]\n${text.slice(slide.from, slide.to).trim()}`,
        );
      });
    },
  )
  .open(
    {
      nature: "/write",
      valence:
        "Write a whole deck under the root, new or over the one there. Markdown slides part on " +
        "a line of --- between blank lines, vertical ones on --; an html deck is <section>s. " +
        "Refused over his unsaved edits. " +
        'Example: { path: "talks/q4.md", content: "# Q4\\n\\n---\\n\\n## Plan\\n" }',
      input: Write,
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        const content = ctx.input.content.replaceAll("\r\n", "\n");
        await acts.written(ctx, buffer, found, content, { h: 0, v: 0 });
        const count = slides.ranges(found.type, content).length;
        return acts.answered(buffer, `wrote ${found.path} · ${count} slides`);
      });
    },
  )
  .open(
    {
      nature: "/edit",
      valence:
        "Replace one slide's text, the rest of the deck untouched; his view turns to it. " +
        'Example: { path: "talks/q3.md", at: "2.1", content: "## Revenue\\n\\nUp 12%." }',
      input: Edit,
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        const text = await acts.present(found.absolute, found.path);
        const slide = slides.reached(found.type, text, slides.parsed(ctx.input.at));
        if (slide === undefined) throw new Error(`${found.path}: no slide ${ctx.input.at}.`);
        const next = slides.replaced(found.type, text, slide, ctx.input.content);
        await acts.written(ctx, buffer, found, next, { h: slide.h, v: slide.v });
        return acts.answered(buffer, `edited ${found.path} ${slides.address(slide)}`);
      });
    },
  )
  .open(
    {
      nature: "/insert",
      valence:
        "A new slide after one: beside it, or under it with vertical; his view turns to it. " +
        'Example: { path: "talks/q3.md", after: "2.1", content: "## Costs", vertical: true }',
      input: Insert,
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        const text = await acts.present(found.absolute, found.path);
        const slide = slides.reached(found.type, text, slides.parsed(ctx.input.after));
        if (slide === undefined) throw new Error(`${found.path}: no slide ${ctx.input.after}.`);
        const next = slides.inserted(
          found.type,
          text,
          slide,
          ctx.input.content,
          ctx.input.vertical,
        );
        const born = slides.located(found.type, next, next.length - (text.length - slide.to) - 1);
        await acts.written(ctx, buffer, found, next, { h: born.h, v: born.v });
        return acts.answered(buffer, `inserted ${found.path} ${slides.address(born)}`);
      });
    },
  )
  .open(
    {
      nature: "/remove",
      valence:
        "Take one slide out with its separator; a deck keeps one slide. " +
        'Example: { path: "talks/q3.md", at: "3" }',
      input: Remove,
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const found = await acts.sought(ctx, buffer, ctx.input.path);
        const text = await acts.present(found.absolute, found.path);
        const slide = slides.reached(found.type, text, slides.parsed(ctx.input.at));
        if (slide === undefined) throw new Error(`${found.path}: no slide ${ctx.input.at}.`);
        const next = slides.removed(found.type, text, slide);
        const left = slides.located(found.type, next, Math.min(slide.from, next.length));
        await acts.written(ctx, buffer, found, next, { h: left.h, v: left.v });
        const count = slides.ranges(found.type, next).length;
        return acts.answered(
          buffer,
          `removed ${found.path} ${slides.address(slide)} · ${count} slides left`,
        );
      });
    },
  )
  .open(
    {
      nature: "/turn",
      valence:
        "Turn his view to a slide of the deck on his desk. " +
        'Example: { at: "3.2" }',
      input: Turn,
    },
    async (ctx) => {
      const buffer = await acts.newest(ctx);
      return await acts.serial(ctx.mode, buffer.id, async () => {
        await ctx.entities.em.refresh(buffer);
        const data = Deck.cast(buffer.data);
        const file = acts.desk(buffer, data);
        if (file === undefined) throw new Error("No deck on his desk: /outline one first.");
        const text = data.draft === null ? await acts.present(file.mount, file.mount) : data.draft;
        const slide = slides.reached(file.mime, text, slides.parsed(ctx.input.at));
        if (slide === undefined) throw new Error(`No slide ${ctx.input.at} on his desk.`);
        await acts.kept(ctx, buffer, { ...data, slide: { h: slide.h, v: slide.v } });
        return acts.answered(buffer, `turned to ${slides.address(slide)}`);
      });
    },
  );
