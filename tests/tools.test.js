import { specimen } from "@vivalence/typology";
import { world } from "./rig.js";

const { describe, it, expect, beforeAll, afterAll } = specimen;

const OPTIONS = { sanitizeOps: false, sanitizeResources: false };

const Q3 = "# Q3\n\n---\n\n## Revenue\n\nUp.\n\n--\n\n### Detail\n\n---\n\n## Costs\n";

describe("the deck tools — a thread's hands on his decks", OPTIONS, () => {
  let held;

  beforeAll(async () => {
    held = await world({ "talks/q3.md": Q3, "talks/web.html": "<section><h1>Web</h1></section>\n<section><h2>Two</h2></section>\n" });
  });

  afterAll(async () => {
    await held?.close();
  });

  const disk = (name) => Deno.readTextFile(held.path(name));

  it("/decks lists the root's decks and says he has none open", async () => {
    const answer = await held.tool("/decks", {});
    expect(answer.split("\n")[0]).toBe(`[${held.root}]`);
    expect(answer.includes("talks/q3.md") && answer.includes("talks/web.html")).toBe(true);
    expect(answer.endsWith("He has no deck open.")).toBe(true);
  });

  it("/outline numbers the slides and lands the deck on his free desk", async () => {
    const answer = await held.tool("/outline", { path: "talks/q3.md" });
    expect(answer.split("\n").slice(0, 5)).toEqual([
      "[talks/q3.md · 4 slides]",
      "1.1  Q3",
      "2.1  Revenue",
      "2.2    Detail",
      "3.1  Costs",
    ]);
    expect(answer.endsWith("He is on slide 1.1 of talks/q3.md, in the source phase.")).toBe(true);
    const buffer = await held.buffer();
    expect(buffer.files.getItems().find((file) => file.id === buffer.data.open).mount).toBe(held.path("talks/q3.md"));
  });

  it("/read answers the whole deck, or one slide without its separator; a missing slide says how many there are", async () => {
    expect((await held.tool("/read", { path: "talks/q3.md" })).startsWith(`[talks/q3.md]\n${Q3}`)).toBe(true);
    expect((await held.tool("/read", { path: "talks/q3.md", at: "2.2" })).startsWith("[talks/q3.md 2.2]\n### Detail\n\n")).toBe(true);
    expect((await held.attempt("/read", { path: "talks/q3.md", at: "9" })).error).toBe("talks/q3.md: no slide 9; it has 4 slides.");
    expect((await held.attempt("/read", { path: "talks/none.md" })).error).toBe("talks/none.md: no such deck. /write creates one.");
  });

  it("/edit rewrites one slide on disk, the rest untouched, and turns his view to it", async () => {
    const answer = await held.tool("/edit", { path: "talks/q3.md", at: "2.1", content: "## Revenue\n\nUp 12%." });
    expect(answer.startsWith("edited talks/q3.md 2.1")).toBe(true);
    expect(await disk("talks/q3.md")).toBe(Q3.replace("Up.", "Up 12%."));
    const buffer = await held.buffer();
    expect(buffer.data.slide).toEqual({ h: 1, v: 0 });
    expect(buffer.data.from).toBe(buffer.files.getItems().find((file) => file.id === buffer.data.open).hash);
  });

  it("/insert adds a slide beside or under and answers its number", async () => {
    expect((await held.tool("/insert", { path: "talks/q3.md", after: "2.2", content: "### More", vertical: true })).startsWith("inserted talks/q3.md 2.3")).toBe(true);
    expect((await held.tool("/insert", { path: "talks/q3.md", after: "3", content: "## End" })).startsWith("inserted talks/q3.md 4.1")).toBe(true);
    const outline = await held.tool("/outline", { path: "talks/q3.md" });
    expect(outline.split("\n").slice(0, 7)).toEqual([
      "[talks/q3.md · 6 slides]",
      "1.1  Q3",
      "2.1  Revenue",
      "2.2    Detail",
      "2.3    More",
      "3.1  Costs",
      "4.1  End",
    ]);
    expect((await held.buffer()).data.slide).toEqual({ h: 3, v: 0 });
  });

  it("/remove takes a slide out; a one-slide deck refuses", async () => {
    expect((await held.tool("/remove", { path: "talks/q3.md", at: "2.3" })).startsWith("removed talks/q3.md 2.3 · 5 slides left")).toBe(true);
    await held.tool("/write", { path: "talks/one.md", content: "# Only\n" });
    expect((await held.attempt("/remove", { path: "talks/one.md", at: "1" })).error).toBe("a deck keeps one slide");
  });

  it("/write creates a deck; over a deck that is not on his desk it leaves his view alone", async () => {
    const answer = await held.tool("/write", { path: "talks/q4.md", content: "# Q4\n\n---\n\n## Plan\n" });
    expect(answer.startsWith("wrote talks/q4.md · 2 slides")).toBe(true);
    expect(await disk("talks/q4.md")).toBe("# Q4\n\n---\n\n## Plan\n");
    expect(answer.endsWith("of talks/q3.md, in the source phase.")).toBe(true);
    expect((await held.attempt("/write", { path: "talks/q4.txt", content: "x" })).error.includes("neither .md nor .html")).toBe(true);
  });

  it("an html deck takes the same tools; a vertical insert is refused by name", async () => {
    expect((await held.tool("/read", { path: "talks/web.html", at: "2" })).startsWith("[talks/web.html 2.1]\n<section><h2>Two</h2></section>")).toBe(true);
    await held.tool("/edit", { path: "talks/web.html", at: "2", content: "<section><h2>Deux</h2></section>" });
    expect(await disk("talks/web.html")).toBe("<section><h1>Web</h1></section>\n<section><h2>Deux</h2></section>\n");
    expect((await held.attempt("/insert", { path: "talks/web.html", after: "1", content: "<section></section>", vertical: true })).error.includes("nests")).toBe(true);
  });

  it("his unsaved edits refuse every write to that deck, and the disk keeps its text", async () => {
    const before = await disk("talks/q3.md");
    await held.route("/deck/type", { buffer: (await held.buffer()).id, draft: "# His\n", caret: { anchor: 0, head: 0 } });
    for (const [nature, input] of [
      ["/write", { path: "talks/q3.md", content: "# Mine\n" }],
      ["/edit", { path: "talks/q3.md", at: "1", content: "# Mine" }],
      ["/insert", { path: "talks/q3.md", after: "1", content: "## Mine" }],
      ["/remove", { path: "talks/q3.md", at: "1" }],
    ]) {
      const refused = await held.attempt(nature, input);
      expect([nature, refused.error]).toEqual([nature, "talks/q3.md: he has unsaved edits there, nothing written. Ask him to save (:w) or revert (:e!)."]);
    }
    expect(await disk("talks/q3.md")).toBe(before);
    expect((await held.tool("/decks", {})).endsWith("in the source phase, with unsaved edits.")).toBe(true);
  });

  it("/turn moves his view on the deck he has open, by his draft; a missing slide is refused", async () => {
    await held.key(`/revert --buffer=${(await held.buffer()).id}`);
    expect((await held.tool("/turn", { at: "2.2" })).startsWith("turned to 2.2")).toBe(true);
    expect((await held.buffer()).data.slide).toEqual({ h: 1, v: 1 });
    expect((await held.attempt("/turn", { at: "9" })).error).toBe("No slide 9 on his desk.");
  });

  it("no tool leaves the root", async () => {
    expect((await held.attempt("/write", { path: "../escape.md", content: "# x\n" })).error.includes("outside")).toBe(true);
  });
});
