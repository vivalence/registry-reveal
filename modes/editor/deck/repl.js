import { Vector, v } from "@vivalence/typology";
import * as acts from "./acts.js";
import { Deck, PHASES, PRESETS, THEMES } from "./schematics.js";

export const repl = new Vector()
  .use(async (ctx, next) => {
    ctx.buffer = await acts.claim(ctx, String(ctx.signal.flags.buffer));
    await acts.serial(ctx.mode, ctx.buffer.id, async () => {
      await ctx.entities.em.refresh(ctx.buffer);
      await next();
    });
  })
  .open(
    {
      nature: "/save",
      flags: v.object({ buffer: v.string(), force: v.boolean().optional() }),
      valence:
        "the draft to its file, where it lies; refused when the disk moved since it was read, " +
        "unless forced. Example: /save --buffer=01JQ… --force",
    },
    async (ctx) => {
      const data = Deck.cast(ctx.buffer.data);
      const file = acts.desk(ctx.buffer, data);
      if (file === undefined) throw new Error(`deck: buffer ${ctx.buffer.id} has no deck open`);
      if (data.draft === null) return { refused: null, buffer: ctx.buffer };
      const before = await acts.disk(file.mount);
      const live = before === null ? null : await acts.filed(ctx, ctx.buffer, file.mount);
      if (ctx.flags.force !== true && (live === null || live.hash !== data.from)) {
        return { refused: "moved", buffer: await acts.kept(ctx, ctx.buffer, data) };
      }
      await acts.landed(file.mount, data.draft, before);
      const saved = await acts.filed(ctx, ctx.buffer, file.mount);
      return {
        refused: null,
        buffer: await acts.kept(ctx, ctx.buffer, { ...data, draft: null, from: saved.hash }),
      };
    },
  )
  .open(
    {
      nature: "/revert",
      flags: v.object({ buffer: v.string() }),
      valence: "drop the draft: the desk holds the disk again. Example: /revert --buffer=01JQ…",
    },
    async (ctx) => {
      const data = Deck.cast(ctx.buffer.data);
      const file = acts.desk(ctx.buffer, data);
      if (file === undefined) throw new Error(`deck: buffer ${ctx.buffer.id} has no deck open`);
      const live = await acts.filed(ctx, ctx.buffer, file.mount);
      return {
        refused: null,
        buffer: await acts.kept(ctx, ctx.buffer, { ...data, draft: null, from: live.hash }),
      };
    },
  )
  .open(
    {
      nature: "/phase",
      flags: v.object({ buffer: v.string(), to: v.string() }),
      valence:
        "source · rendered · present; the desk lays the phase's panes. " +
        "Example: /phase --buffer=01JQ… --to=present",
    },
    async (ctx) => {
      const phase = String(ctx.flags.to);
      if (!PHASES.includes(phase)) {
        throw new Error(`deck: no phase ${phase} — ${PHASES.join(" · ")}`);
      }
      const held = Deck.cast(ctx.buffer.data);
      const data = { ...held, phase, desk: { ...held.desk, ...PRESETS[phase] } };
      return { refused: null, buffer: await acts.kept(ctx, ctx.buffer, data) };
    },
  )
  .open(
    {
      nature: "/theme",
      flags: v.object({ buffer: v.string(), to: v.string() }),
      valence: "the reveal theme the slides wear. Example: /theme --buffer=01JQ… --to=dracula",
    },
    async (ctx) => {
      const theme = String(ctx.flags.to);
      if (!THEMES.includes(theme)) {
        throw new Error(`deck: no theme ${theme} — ${THEMES.join(" · ")}`);
      }
      const data = { ...Deck.cast(ctx.buffer.data), theme };
      return { refused: null, buffer: await acts.kept(ctx, ctx.buffer, data) };
    },
  );
