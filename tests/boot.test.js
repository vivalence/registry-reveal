import { join } from "jsr:@std/path@1.1.4";
import { mime, specimen } from "@vivalence/typology";
import { hello } from "@vivalence/runtime/scenarios";
import { until } from "./rig.js";

const { describe, it, expect, beforeAll, afterAll } = specimen;

const MODE = "/daemon/hello/mode/editor/deck";
const ENTRY = new URL("../modes/editor/deck/deck.viva.js", import.meta.url).pathname;
const ROUTES = ["/deck/root", "/deck/list", "/deck/pull", "/deck/create", "/deck/read", "/deck/type", "/deck/show", "/repl"];

describe("the deck mode on a booted runtime — a recipe's entry, the real lifecycle", { sanitizeOps: false, sanitizeResources: false }, () => {
  let world;
  let finn;
  let buffer;
  let seat;

  const call = async (path, body) => {
    const response = await world.post(`${MODE}${path}`, body, finn.access);
    return { status: response.status, body: await response.json() };
  };

  const held = () => {
    const [found] = world.query(`select id, data from buffer where id = '${buffer}'`);
    return JSON.parse(found.data);
  };

  beforeAll(async () => {
    world = await hello.boot({
      prefix: "viva-deck-",
      recipe: {
        ...hello.RECIPE,
        daemons: [{ ...hello.RECIPE.daemons[0], modes: [...hello.RECIPE.daemons[0].modes, { module: ENTRY }] }],
      },
    });
    seat = await Deno.realPath(join(world.root, "instance/mountpoint/daemon_hello/mode_editor_deck"));
    await world.post("/lighthouse/signup", { username: "finn", password: "hunter22" });
    const login = await (await world.post("/lighthouse/login", { username: "finn", password: "hunter22" })).json();
    finn = { user: login.user, access: login.authority.access };
  });

  afterAll(async () => {
    await world?.stop();
  });

  it("the mode is seated with its six traits and its mountpoint is made at boot", async () => {
    const [mode] = world.query("select type, slug, traits from mode where slug = 'deck'");
    expect([mode.type, JSON.parse(mode.traits)]).toEqual(["editor", ["SURFACED", "EXPOSED", "REPLING", "TOOLING", "PRIMER", "BOOTED"]]);
    expect((await Deno.stat(seat)).isDirectory).toBe(true);
  });

  it("every route of the desk sits behind the login", async () => {
    for (const path of ROUTES) {
      const refused = await world.post(`${MODE}${path}`, { buffer: "none" });
      expect([path, refused.status]).toEqual([path, 401]);
      await refused.body?.cancel();
    }
  });

  it("a thread on the mode mints its buffer; the desk roots itself in the mountpoint", async () => {
    const [mode] = world.query("select id from mode where slug = 'deck'");
    const created = await world.post("/userspace/entities/thread/create", { data: { user: finn.user.id, mode: mode.id } }, finn.access);
    expect(created.status).toBe(200);
    const thread = await created.json();
    await until(() => world.query(`select id from buffer where thread = '${thread.id}'`).length === 1, "the thread's buffer");
    buffer = world.query(`select id from buffer where thread = '${thread.id}'`)[0].id;
    const listed = await call("/deck/list", { buffer });
    expect([listed.status, listed.body.root, listed.body.folders]).toEqual([200, seat, [{ label: "mountpoint", path: seat, decks: [] }]]);
  });

  it("create, type, save: the draft lands in the deck's file under the mountpoint", async () => {
    const created = await call("/deck/create", { buffer, path: "talks/q3.md" });
    expect(created.status).toBe(200);
    const read = await call("/deck/read", { buffer });
    expect([read.body.path, read.body.mime, read.body.text]).toEqual(["talks/q3.md", mime.markdown, "# Untitled\n\n---\n\n## A slide\n"]);
    await call("/deck/type", { buffer, draft: "# Q3\n\n---\n\n## Revenue\n", caret: { anchor: 4, head: 4 } });
    expect(held().draft).toBe("# Q3\n\n---\n\n## Revenue\n");
    const saved = await call("/repl", { nature: "/save", body: [], flags: { buffer } });
    expect([saved.status, saved.body.refused]).toEqual([200, null]);
    expect(await Deno.readTextFile(join(seat, "talks/q3.md"))).toBe("# Q3\n\n---\n\n## Revenue\n");
    expect(held().draft).toBe(null);
  });

  it("a hand edit is heard by the booted watch: the clean desk follows the disk", async () => {
    const before = held().from;
    await Deno.writeTextFile(join(seat, "talks/q3.md"), "# Q3\n\nBy hand.\n");
    await until(() => held().from !== before, "the watch to follow the hand edit");
    expect((await call("/deck/read", { buffer })).body.text).toBe("# Q3\n\nBy hand.\n");
  });

  it("the phase is kept through the mode's repl; an unknown one is an error by name", async () => {
    const phased = await call("/repl", { nature: "/phase", body: [], flags: { buffer, to: "present" } });
    expect(phased.body.buffer.data.phase).toBe("present");
    const refused = await call("/repl", { nature: "/phase", body: [], flags: { buffer, to: "nonsense" } });
    expect(JSON.stringify(refused.body).includes("no phase nonsense")).toBe(true);
  });

  it("the surface is seated from buffer/Deck.jsx, bundled on its first fetch, and carries reveal and vim", async () => {
    const [surface] = world.query("select id, mount, entry, mime from surface where slug = 'deck'");
    expect([surface.mount, surface.entry, surface.mime]).toEqual(["buffer/Deck.jsx", "bundle/deck.dom.solid.mjs", mime.dom.solid]);
    const bundle = await world.get(`/attached/surface/${surface.id}?token=${finn.access}`);
    expect([bundle.status, bundle.headers.get("content-type")]).toEqual([200, mime.javascript]);
    const code = await bundle.text();
    for (const carried of ["reveal.js", "data-markdown", "vim-mode-change", "mode.call.deck[", "allow-scripts"]) {
      expect([carried, code.includes(carried)]).toEqual([carried, true]);
    }
    const stranger = await world.get(`/attached/surface/${surface.id}`);
    expect(stranger.status).toBe(401);
    await stranger.body?.cancel();
  });

  it("the mode's aperture and repl are told to a client as its metadata", async () => {
    const aperture = await call("/metadata/aperture", {});
    const repl = await call("/metadata/repl", {});
    expect(Object.keys(aperture.body.branches.deck.branches)).toEqual(["roots", "root", "list", "pull", "create", "read", "type", "show", "desk", "look", "tune", "move", "delete"]);
    expect(Object.keys(repl.body.branches)).toEqual(["save", "revert", "phase", "theme"]);
  });
});
