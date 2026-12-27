import { join } from "jsr:@std/path@1.1.4";
import { mime, specimen } from "@vivalence/typology";
import { until, world } from "./rig.js";

const { describe, it, expect, beforeAll, afterAll } = specimen;

const OPTIONS = { sanitizeOps: false, sanitizeResources: false };

const Q3 = "# Q3\n\n---\n\n## Revenue\n\nUp.\n";

describe("the desk — a deck is a file on the buffer, linked where it lies", OPTIONS, () => {
  let held;

  beforeAll(async () => {
    held = await world({ "talks/q3.md": Q3, "talks/old.html": "<section><h1>Old</h1></section>\n", "notes.txt": "x", "node_modules/pkg/readme.md": "# no" });
    await Deno.writeTextFile(join(held.outside, "secret.md"), "# Secret\n");
  });

  afterAll(async () => {
    await held?.close();
  });

  it("the allowed roots are the mask's statics.roots, then the mountpoint", async () => {
    const roots = await held.route("/deck/roots");
    expect(roots.map((root) => root.path)).toEqual([held.root, held.mountpoint]);
  });

  it("a fresh desk roots itself in the first allowed root; the list holds every allowed root with its .md · .html, the ignore list applied", async () => {
    const listed = await held.route("/deck/list", { buffer: held.id });
    expect(listed.root).toBe(held.root);
    expect(listed.folders.map((folder) => [folder.label, folder.path])).toEqual([[held.root, held.root], ["mountpoint", held.mountpoint]]);
    expect(listed.folders[0].decks.map((deck) => deck.path)).toEqual(["talks/old.html", "talks/q3.md"]);
    expect(listed.folders[0].decks.every((deck) => deck.bytes > 0 && typeof deck.mtime === "string")).toBe(true);
    expect((await held.buffer()).data.root).toBe(held.root);
  });

  it("a pull links the file where it lies: its File on the buffer, open and from set, no draft", async () => {
    const pulled = await held.route("/deck/pull", { buffer: held.id, path: "talks/q3.md" });
    const buffer = await held.buffer();
    const [file] = buffer.files.getItems();
    expect([file.mount, file.path, file.mime]).toEqual([held.path("talks/q3.md"), held.path("talks/q3.md"), mime.markdown]);
    expect([pulled.data.open, pulled.data.from, pulled.data.draft]).toEqual([file.id, file.hash, null]);
    const read = await held.route("/deck/read", { buffer: held.id });
    expect([read.path, read.mime, read.text, read.moved]).toEqual(["talks/q3.md", mime.markdown, Q3, false]);
  });

  it("typing keeps the draft and the caret on the buffer; a draft equal to the disk is no draft", async () => {
    const typed = await held.route("/deck/type", { buffer: held.id, draft: `${Q3}\nMore.\n`, caret: { anchor: 4, head: 6 } });
    expect([typed.data.draft, typed.data.caret]).toEqual([`${Q3}\nMore.\n`, { anchor: 4, head: 6 }]);
    expect((await held.route("/deck/read", { buffer: held.id })).text).toBe(`${Q3}\nMore.\n`);
    const back = await held.route("/deck/type", { buffer: held.id, draft: Q3, caret: { anchor: 0, head: 0 } });
    expect(back.data.draft).toBe(null);
  });

  it("/save writes the draft to its file and clears it; the File's hash follows", async () => {
    const draft = Q3.replace("Up.", "Up, twice.");
    await held.route("/deck/type", { buffer: held.id, draft, caret: { anchor: 0, head: 0 } });
    const saved = await held.key(`/save --buffer=${held.id}`);
    expect(saved.refused).toBe(null);
    expect(await Deno.readTextFile(held.path("talks/q3.md"))).toBe(draft);
    const buffer = await held.buffer();
    const file = buffer.files.getItems().find((candidate) => candidate.id === buffer.data.open);
    expect([buffer.data.draft, buffer.data.from]).toEqual([null, file.hash]);
  });

  it("a hand edit is heard: a clean desk follows the disk", async () => {
    const before = (await held.buffer()).data.from;
    await Deno.writeTextFile(held.path("talks/q3.md"), "# Q3\n\nBy hand.\n");
    await until(async () => (await held.buffer()).data.from !== before, "the watch to follow the hand edit");
    expect((await held.route("/deck/read", { buffer: held.id })).text).toBe("# Q3\n\nBy hand.\n");
    expect(held.faults).toEqual([]);
  });

  it("a hand edit under a draft: /save is refused as moved and the disk keeps the hand's; --force overwrites; /revert takes the disk", async () => {
    await held.route("/deck/type", { buffer: held.id, draft: "# Mine\n", caret: { anchor: 0, head: 0 } });
    await Deno.writeTextFile(held.path("talks/q3.md"), "# Theirs\n");
    const refused = await held.key(`/save --buffer=${held.id}`);
    expect(refused.refused).toBe("moved");
    expect(await Deno.readTextFile(held.path("talks/q3.md"))).toBe("# Theirs\n");
    expect((await held.route("/deck/read", { buffer: held.id })).moved).toBe(true);
    const reverted = await held.key(`/revert --buffer=${held.id}`);
    expect(reverted.buffer.data.draft).toBe(null);
    expect((await held.route("/deck/read", { buffer: held.id })).text).toBe("# Theirs\n");
    await held.route("/deck/type", { buffer: held.id, draft: "# Mine\n", caret: { anchor: 0, head: 0 } });
    await Deno.writeTextFile(held.path("talks/q3.md"), "# Theirs again\n");
    const forced = await held.key(`/save --buffer=${held.id} --force`);
    expect(forced.refused).toBe(null);
    expect(await Deno.readTextFile(held.path("talks/q3.md"))).toBe("# Mine\n");
  });

  it("a deck with \\r\\n line ends is read in \\n and saved back in \\r\\n", async () => {
    await Deno.writeTextFile(held.path("talks/win.md"), "# Win\r\n\r\n---\r\n\r\n## Two\r\n");
    await held.route("/deck/pull", { buffer: held.id, path: "talks/win.md" });
    const read = await held.route("/deck/read", { buffer: held.id });
    expect(read.text).toBe("# Win\n\n---\n\n## Two\n");
    await held.route("/deck/type", { buffer: held.id, draft: "# Won\n\n---\n\n## Two\n", caret: { anchor: 0, head: 0 } });
    await held.key(`/save --buffer=${held.id}`);
    expect(await Deno.readTextFile(held.path("talks/win.md"))).toBe("# Won\r\n\r\n---\r\n\r\n## Two\r\n");
  });

  it("a pull away from an unsaved deck parks its draft; pulling it again returns the draft, caret and slide", async () => {
    await held.route("/deck/pull", { buffer: held.id, path: "talks/win.md" });
    await held.route("/deck/type", { buffer: held.id, draft: "# Unsaved\n", caret: { anchor: 3, head: 3 } });
    const left = (await held.buffer()).data;
    const away = await held.route("/deck/pull", { buffer: held.id, path: "talks/q3.md" });
    expect(away.data.draft).toBe(null);
    expect(away.data.parked).toEqual({ [left.open]: { from: left.from, draft: "# Unsaved\n", caret: { anchor: 3, head: 3 }, slide: left.slide } });
    const back = await held.route("/deck/pull", { buffer: held.id, path: "talks/win.md" });
    expect([back.data.open, back.data.draft, back.data.caret, back.data.parked]).toEqual([left.open, "# Unsaved\n", { anchor: 3, head: 3 }, {}]);
    await held.key(`/revert --buffer=${held.id}`);
  });

  it("/deck/create writes a blank deck of its format and pulls it; a taken path is pulled as it is, a foreign format refused", async () => {
    const created = await held.route("/deck/create", { buffer: held.id, path: "talks/new/q4.md" });
    expect(await Deno.readTextFile(held.path("talks/new/q4.md"))).toBe("# Untitled\n\n---\n\n## A slide\n");
    expect(created.data.draft).toBe(null);
    await held.route("/deck/create", { buffer: held.id, path: "talks/q4.html" });
    expect((await Deno.readTextFile(held.path("talks/q4.html"))).startsWith("<section>")).toBe(true);
    const before = await Deno.readTextFile(held.path("talks/q3.md"));
    const taken = await held.route("/deck/create", { buffer: held.id, path: "talks/q3.md" });
    expect([await Deno.readTextFile(held.path("talks/q3.md")), taken.data.draft]).toEqual([before, null]);
    expect((await held.refused("/deck/create", { buffer: held.id, path: "talks/q4.txt" })).error.includes("neither .md nor .html")).toBe(true);
  });

  it("no path leaves the allowed roots: a relative escape, an absolute path outside, a root outside", async () => {
    expect((await held.refused("/deck/pull", { buffer: held.id, path: "../../etc/hosts.md" })).error.includes("outside")).toBe(true);
    expect((await held.refused("/deck/pull", { buffer: held.id, path: join(held.outside, "secret.md") })).error.includes("outside every allowed root")).toBe(true);
    expect((await held.refused("/deck/root", { buffer: held.id, root: held.outside })).error.includes("outside every allowed root")).toBe(true);
    expect((await held.refused("/deck/create", { buffer: held.id, path: join(held.outside, "new.md") })).error.includes(`outside every allowed root — ${held.root}`)).toBe(true);
    await Deno.symlink(join(held.outside, "secret.md"), held.path("talks/link.md"));
    expect((await held.refused("/deck/pull", { buffer: held.id, path: "talks/link.md" })).error.includes("outside")).toBe(true);
  });

  it("a folder inside an allowed root is linked as the desk's root; an absolute file inside another allowed root is pulled where it lies", async () => {
    const rooted = await held.route("/deck/root", { buffer: held.id, root: join(held.root, "talks") });
    expect(rooted.data.root).toBe(join(held.root, "talks"));
    const listed = await held.route("/deck/list", { buffer: held.id });
    expect(listed.folders.map((folder) => folder.label)).toEqual([held.root, "mountpoint", join(held.root, "talks")]);
    expect(listed.folders[2].decks.some((deck) => deck.path === "q3.md")).toBe(true);
    await Deno.writeTextFile(join(held.mountpoint, "mine.md"), "# Mine\n");
    const pulled = await held.route("/deck/pull", { buffer: held.id, path: join(held.mountpoint, "mine.md") });
    const buffer = await held.buffer();
    expect(buffer.files.getItems().find((file) => file.id === pulled.data.open).mount).toBe(join(held.mountpoint, "mine.md"));
  });

  it("/phase and /theme keep the view on the buffer; an unknown one is refused by name", async () => {
    expect((await held.key(`/phase --buffer=${held.id} --to=present`)).buffer.data.phase).toBe("present");
    expect((await held.key(`/theme --buffer=${held.id} --to=dracula`)).buffer.data.theme).toBe("dracula");
    expect((await held.key(`/theme --buffer=${held.id} --to=night`)).buffer.data.theme).toBe("night");
    const refused = await held.key(`/phase --buffer=${held.id} --to=nonsense`).then(() => null, (error) => error.message);
    expect(refused.includes("no phase nonsense")).toBe(true);
    const shown = await held.route("/deck/show", { buffer: held.id, slide: { h: 1, v: 0 } });
    expect(shown.data.slide).toEqual({ h: 1, v: 0 });
  });

  it("a phase lays its preset panes on the desk; the desk with its phone tab, a theme's look and the settings are kept on the buffer", async () => {
    const present = (await held.key(`/phase --buffer=${held.id} --to=present`)).buffer.data.desk;
    expect([present.sidebar, present.source, present.slides, present.text]).toEqual([false, false, true, false]);
    expect(present.tab).toBe("source");
    const desk = { ...present, sidebar: true, rail: 20, stage: 0.5, tab: "theme" };
    expect((await held.route("/deck/desk", { buffer: held.id, layout: desk })).data.desk).toEqual(desk);
    const looked = await held.route("/deck/look", { buffer: held.id, theme: "night", look: { accent: "#e7ad52", headingFace: "Poppins" } });
    expect(looked.data.looks).toEqual({ night: { accent: "#e7ad52", headingFace: "Poppins" } });
    expect((await held.route("/deck/look", { buffer: held.id, theme: "night", look: {} })).data.looks).toEqual({});
    expect((await held.route("/deck/tune", { buffer: held.id, settings: { numbers: false, autosave: true, wrap: false } })).data.settings).toEqual({ numbers: false, autosave: true, wrap: false });
  });

  it("/deck/move takes a deck into a folder on disk and the desk follows it, draft and all; a folder moves with the decks in it", async () => {
    await held.route("/deck/root", { buffer: held.id, root: held.root });
    await Deno.writeTextFile(held.path("talks/move.md"), "# Move\n");
    await Deno.mkdir(held.path("later"));
    await held.route("/deck/pull", { buffer: held.id, path: "talks/move.md" });
    await held.route("/deck/type", { buffer: held.id, draft: "# Moving\n", caret: { anchor: 2, head: 2 } });
    const moved = await held.route("/deck/move", { buffer: held.id, from: "talks/move.md", into: "later" });
    expect(await Deno.readTextFile(held.path("later/move.md"))).toBe("# Move\n");
    expect(await Deno.stat(held.path("talks/move.md")).then(() => true, () => false)).toBe(false);
    const buffer = await held.buffer();
    const open = buffer.files.getItems().find((file) => file.id === moved.data.open);
    expect([open.mount, moved.data.draft]).toEqual([held.path("later/move.md"), "# Moving\n"]);
    expect(buffer.files.getItems().some((file) => file.mount === held.path("talks/move.md"))).toBe(false);
    const folder = await held.route("/deck/move", { buffer: held.id, from: "later", into: "talks" });
    const followed = (await held.buffer()).files.getItems().find((file) => file.id === folder.data.open);
    expect([followed.mount, folder.data.draft]).toEqual([held.path("talks/later/move.md"), "# Moving\n"]);
    await held.key(`/revert --buffer=${held.id}`);
  });

  it("/deck/move refuses a taken name, a root, a folder into itself and a path outside, and moves nothing", async () => {
    await Deno.writeTextFile(held.path("talks/move.md"), "# Other\n");
    expect((await held.refused("/deck/move", { buffer: held.id, from: "talks/move.md", into: "talks/later" })).error.includes("taken")).toBe(true);
    expect((await held.refused("/deck/move", { buffer: held.id, from: held.root, into: "talks" })).error.includes("is a root")).toBe(true);
    expect((await held.refused("/deck/move", { buffer: held.id, from: "talks", into: "talks/later" })).error.includes("into itself")).toBe(true);
    expect((await held.refused("/deck/move", { buffer: held.id, from: "talks/move.md", into: held.outside })).error.includes("outside")).toBe(true);
    expect(await Deno.readTextFile(held.path("talks/move.md"))).toBe("# Other\n");
    expect(await Deno.readTextFile(held.path("talks/later/move.md"))).toBe("# Move\n");
  });

  it("/deck/move with a name renames a deck where it lies and the desk follows; a foreign format is refused; /deck/delete takes a deck off the disk and the desk lets go of it", async () => {
    await held.route("/deck/root", { buffer: held.id, root: held.root });
    await Deno.writeTextFile(held.path("talks/old.md"), "# Old\n");
    await held.key(`/revert --buffer=${held.id}`);
    await held.route("/deck/pull", { buffer: held.id, path: "talks/old.md" });
    const renamed = await held.route("/deck/move", { buffer: held.id, from: "talks/old.md", into: "talks", name: "renamed.md" });
    expect(await Deno.readTextFile(held.path("talks/renamed.md"))).toBe("# Old\n");
    expect(await Deno.stat(held.path("talks/old.md")).then(() => true, () => false)).toBe(false);
    const open = (await held.buffer()).files.getItems().find((file) => file.id === renamed.data.open);
    expect(open.path.endsWith("talks/renamed.md")).toBe(true);
    expect((await held.refused("/deck/move", { buffer: held.id, from: "talks/renamed.md", into: "talks", name: "renamed.txt" })).error.includes("neither .md nor .html")).toBe(true);
    const gone = await held.route("/deck/delete", { buffer: held.id, path: "talks/renamed.md" });
    expect(await Deno.stat(held.path("talks/renamed.md")).then(() => true, () => false)).toBe(false);
    expect([gone.data.open, gone.data.draft]).toEqual([null, null]);
    expect((await held.refused("/deck/delete", { buffer: held.id, path: "talks" })).error.includes("neither .md nor .html")).toBe(true);
    expect((await held.refused("/deck/delete", { buffer: held.id, path: "talks/renamed.md" })).error.includes("no such deck")).toBe(true);
  });

  it("a buffer of another mode is not a desk", async () => {
    expect((await held.refused("/deck/list", { buffer: "01JQ-not-a-buffer" })).error.includes("no buffer")).toBe(true);
  });
});
