import { join } from "jsr:@std/path@1.1.4";
import { contexts, ReplSignal, shard, steer, Vector } from "@vivalence/typology";
import { gestalten, traits } from "@vivalence/runtime";
import { mountMode } from "@vivalence/runtime/scenarios";
import * as viva from "../modes/editor/deck/deck.viva.js";

export const until = async (test, what, limit = 8000) => {
  const started = Date.now();
  while (!(await test())) {
    if (Date.now() - started > limit) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
};

export const world = async (files = {}) => {
  const root = await Deno.realPath(await Deno.makeTempDir({ prefix: "deck-root-" }));
  const outside = await Deno.realPath(await Deno.makeTempDir({ prefix: "deck-outside-" }));
  const mountpoint = await Deno.realPath(await Deno.makeTempDir({ prefix: "deck-mount-" }));
  for (const [path, text] of Object.entries(files)) {
    await Deno.mkdir(join(root, path, ".."), { recursive: true });
    await Deno.writeTextFile(join(root, path), text);
  }
  const faults = [];
  const scenario = await mountMode(viva);
  const mode = scenario.mode;
  mode.mountpoint = mountpoint;
  mode.statics = { ...viva.statics, roots: [root] };
  mode.stdout = { fault: (error) => faults.push(error) };
  mode.module.repl = viva.repl;
  mode.module.boot = viva.boot;
  mode.repl = new Vector();
  const finalizers = await gestalten.belt.stagger(mode, scenario.daemon, {
    REPLING: traits.mode.REPLING,
    BOOTED: traits.mode.BOOTED,
  });
  await scenario.scoped(async () => {
    for (const finalize of finalizers) await finalize();
  });

  const thread = await scenario.scoped(async (em) => {
    const held = em.create(scenario.daemon.entities.thread.getEntityName(), {
      user: scenario.fixtures.user,
      mode: scenario.fixtures.mode,
      trait: {},
      cursor: 0,
      counter: 1,
    });
    await em.flush();
    return held.id;
  });

  const abort = new AbortController();
  const armed = new Vector()
    .use(shard.context.spread(contexts.daemonDie, scenario.daemon))
    .use(shard.context.bind("mode", mode))
    .use(shard.context.bind("user", scenario.fixtures.user))
    .use(shard.context.bind("thread", thread))
    .use(async (ctx, next) => {
      ctx.controller = { abort };
      await next();
    })
    .graft(mode.tools);
  const tool = (nature, input) =>
    scenario.scoped(() => steer.dispatch.invoke(armed, nature, steer.strategy.request)(input));
  const attempt = (nature, input) =>
    tool(nature, input).then((answer) => ({ answer }), (error) => ({ error: error.message }));

  const desk = scenario.authedConn.branch(mode.reference.absolute);
  const route = (path, input) => desk.call(path, input);
  const refused = (path, input) =>
    route(path, input).then((answer) => ({ answer }), (error) => ({ error: error.message }));
  const key = (line) => desk.call(new ReplSignal(line).rebase("/repl"));

  const minted = await scenario.scoped(async () => {
    const held = await mode.buffer({ thread });
    await scenario.daemon.entities.em.flush();
    return held.id;
  });

  const buffer = () =>
    scenario.scoped(async () => {
      const [held] = await scenario.daemon.entities.buffer.find(
        { thread, mode: mode.id },
        { orderBy: { index: "desc" }, limit: 1, refresh: true },
      );
      return held;
    });

  return {
    root,
    outside,
    mountpoint,
    scenario,
    mode,
    thread,
    faults,
    tool,
    attempt,
    route,
    refused,
    key,
    buffer,
    id: minted,
    path: (name) => join(root, name),
    async close() {
      for (const terminate of mode.terminators ?? []) await terminate();
      await scenario.orm.close();
      await Deno.remove(root, { recursive: true });
      await Deno.remove(outside, { recursive: true });
      await Deno.remove(mountpoint, { recursive: true });
    },
  };
};
