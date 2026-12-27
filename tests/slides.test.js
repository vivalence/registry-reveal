import { mime, specimen } from "@vivalence/typology";
import * as slides from "../modes/editor/deck/slides.js";

const { describe, it, expect } = specimen;

const MD = "# One\n\n---\n\n## Two\n\n--\n\n### Two under\n\nnotes: say it\n\n---\n\n## Three\n";

const HTML = [
  "<section><h1>One</h1></section>",
  "<section>",
  "  <section><h2>Two</h2></section>",
  "  <section><h3>Two under</h3></section>",
  "</section>",
  "<section data-x=\"1\"><h2>Three</h2></section>",
  "",
].join("\n");

const numbered = (type, text) => slides.outline(type, text).map((slide) => `${slides.address(slide)} ${slide.title}`);

describe("slides — the fold of a deck's text into its slides, and its unfold", () => {
  it("a markdown deck parts on --- and --, numbered horizontal.vertical", () => {
    expect(numbered(mime.markdown, MD)).toEqual(["1.1 One", "2.1 Two", "2.2 Two under", "3.1 Three"]);
  });

  it("an html deck parts on its sections, a nesting section being one column", () => {
    expect(numbered(mime.html, HTML)).toEqual(["1.1 One", "2.1 Two", "2.2 Two under", "3.1 Three"]);
  });

  it("a slide's title skips a style block and an attribute comment", () => {
    const styled = "<style>\n.reveal { color: red; }\n</style>\n\n# Styled\n\n---\n\n<!-- .slide: class=\"center\" -->\n\n## Centered\n";
    expect(numbered(mime.markdown, styled)).toEqual(["1.1 Styled", "2.1 Centered"]);
  });

  it("a slide is hidden by its attribute, never by the same words in its text", () => {
    const deck = "# One\n\n---\n\n<!-- .slide: data-visibility=\"hidden\" -->\n\n## Two\n\n---\n\n## Three\n\n`data-visibility=\"hidden\"`\n";
    expect(slides.outline(mime.markdown, deck).map((slide) => slide.hidden)).toEqual([false, true, false]);
    const html = "<section><h1>One</h1></section>\n<section data-visibility=\"hidden\"><h2>Two</h2></section>\n";
    expect(slides.outline(mime.html, html).map((slide) => slide.hidden)).toEqual([false, true]);
  });

  it("a slide's card is its title, the line under it and its heading level; notes are no line", () => {
    const deck = "# Q3 review\n\nvivalence · october\n\n---\n\n## Revenue\n\n- **subscriptions** +18%\n\n---\n\n## Alone\n\nnotes: say it\n";
    const carded = slides.outline(mime.markdown, deck).map((slide) => [slide.title, slide.line, slide.level]);
    expect(carded).toEqual([["Q3 review", "vivalence · october", 1], ["Revenue", "subscriptions +18%", 2], ["Alone", "", 2]]);
    expect(slides.outline(mime.html, HTML).map((slide) => slide.level)).toEqual([1, 2, 3, 2]);
  });

  it("a deck drawn back in its own order is the same deck, in both formats", () => {
    for (const [type, text] of [[mime.markdown, MD], [mime.html, HTML]]) {
      expect(slides.reordered(type, text, slides.columned(slides.ranges(type, text)))).toBe(text);
    }
  });

  it("a column dragged moves with its vertical slides; a slide dropped as vertical joins the column before it", () => {
    const order = slides.columned(slides.ranges(mime.markdown, MD));
    const first = slides.regrouped(order, { h: 1, v: 0 }, { h: 2, v: 0, after: true, sub: false });
    expect(numbered(mime.markdown, slides.reordered(mime.markdown, MD, first))).toEqual(["1.1 One", "2.1 Three", "3.1 Two", "3.2 Two under"]);
    const under = slides.regrouped(order, { h: 2, v: 0 }, { h: 0, v: 0, after: true, sub: true });
    expect(numbered(mime.markdown, slides.reordered(mime.markdown, MD, under))).toEqual(["1.1 One", "1.2 Three", "2.1 Two", "2.2 Two under"]);
    const out = slides.regrouped(order, { h: 1, v: 1 }, { h: 2, v: 0, after: true, sub: false });
    expect(numbered(mime.markdown, slides.reordered(mime.markdown, MD, out))).toEqual(["1.1 One", "2.1 Two", "3.1 Three", "4.1 Two under"]);
    expect(slides.addressed(out, { h: 1, v: 1 })).toEqual({ h: 3, v: 0 });
    expect(slides.reordered(mime.markdown, MD, out).endsWith("## Three\n\n---\n\n### Two under\n\nnotes: say it\n")).toBe(true);
    expect(slides.regrouped(order, { h: 1, v: 0 }, { h: 1, v: 1, after: true, sub: false })).toEqual(order);
  });

  it("a gathering moves any picked slides together, keeps their columns, copies on demand; a pruning promotes an orphaned vertical", () => {
    const order = slides.columned(slides.ranges(mime.markdown, MD));
    const drawn = (next) => numbered(mime.markdown, slides.reordered(mime.markdown, MD, next));
    const two = [{ h: 0, v: 0 }, { h: 2, v: 0 }];
    expect(drawn(slides.gathered(order, two, { h: 1, v: 1, after: true, sub: false }, false)))
      .toEqual(["1.1 Two", "1.2 Two under", "2.1 One", "3.1 Three"]);
    expect(drawn(slides.gathered(order, two, { h: 1, v: 0, after: true, sub: true }, false)))
      .toEqual(["1.1 Two", "1.2 One", "1.3 Three", "1.4 Two under"]);
    const column = [{ h: 1, v: 0 }, { h: 1, v: 1 }];
    expect(drawn(slides.gathered(order, column, { h: 2, v: 0, after: true, sub: false }, false)))
      .toEqual(["1.1 One", "2.1 Three", "3.1 Two", "3.2 Two under"]);
    expect(drawn(slides.gathered(order, [{ h: 2, v: 0 }], { h: 0, v: 0, after: false, sub: false }, true)))
      .toEqual(["1.1 Three", "2.1 One", "3.1 Two", "3.2 Two under", "4.1 Three"]);
    expect(slides.gathered(order, two, { h: 0, v: 0, after: true, sub: false }, false)).toEqual(order);
    expect(drawn(slides.pruned(order, [{ h: 1, v: 0 }]))).toEqual(["1.1 One", "2.1 Two under", "3.1 Three"]);
    expect(drawn(slides.pruned(order, [{ h: 1, v: 1 }, { h: 2, v: 0 }]))).toEqual(["1.1 One", "2.1 Two"]);
  });

  it("an html deck reordered keeps each section's own text and nests a column of two", () => {
    const order = slides.columned(slides.ranges(mime.html, HTML));
    const first = slides.regrouped(order, { h: 2, v: 0 }, { h: 0, v: 0, after: false, sub: false });
    const drawn = slides.reordered(mime.html, HTML, first);
    expect(numbered(mime.html, drawn)).toEqual(["1.1 Three", "2.1 One", "3.1 Two", "3.2 Two under"]);
    expect(drawn.startsWith("<section data-x=\"1\"><h2>Three</h2></section>\n<section><h1>One</h1></section>\n<section>\n  <section><h2>Two</h2></section>")).toBe(true);
  });

  it("a deck with no separator, and an html text with no section, is one slide", () => {
    expect(slides.ranges(mime.markdown, "just text")).toEqual([{ h: 0, v: 0, from: 0, to: 9 }]);
    expect(slides.ranges(mime.html, "<p>loose</p>")).toEqual([{ h: 0, v: 0, from: 0, to: 12 }]);
  });

  it("--- inside a line or without its blank lines parts nothing", () => {
    expect(slides.ranges(mime.markdown, "a\n---\nb\n\n| - | --- |\n").length).toBe(1);
  });

  it("every range spliced back with its own text is the same deck", () => {
    for (const [type, text] of [[mime.markdown, MD], [mime.html, HTML]]) {
      for (const slide of slides.ranges(type, text)) {
        expect(slides.spliced(text, slide, text.slice(slide.from, slide.to))).toBe(text);
      }
    }
  });

  it("located finds the slide an offset stands in; reached finds it by number", () => {
    expect(slides.address(slides.located(mime.markdown, MD, MD.indexOf("Two under")))).toBe("2.2");
    expect(slides.address(slides.located(mime.markdown, MD, 0))).toBe("1.1");
    expect(slides.address(slides.located(mime.html, HTML, HTML.indexOf("Three")))).toBe("3.1");
    expect(slides.reached(mime.markdown, MD, slides.parsed("2"))).toEqual(slides.reached(mime.markdown, MD, slides.parsed("2.1")));
    expect(slides.reached(mime.markdown, MD, slides.parsed("9"))).toBe(undefined);
  });

  it("replaced swaps one slide and leaves every other slide's text as it was", () => {
    const slide = slides.reached(mime.markdown, MD, slides.parsed("2.1"));
    const next = slides.replaced(mime.markdown, MD, slide, "## Deux");
    expect(numbered(mime.markdown, next)).toEqual(["1.1 One", "2.1 Deux", "2.2 Two under", "3.1 Three"]);
    const first = slides.reached(mime.markdown, MD, slides.parsed("1"));
    expect(numbered(mime.markdown, slides.replaced(mime.markdown, MD, first, "# Un"))[0]).toBe("1.1 Un");
    const section = slides.reached(mime.html, HTML, slides.parsed("2.2"));
    const html = slides.replaced(mime.html, HTML, section, "<section><h3>Dessous</h3></section>");
    expect(numbered(mime.html, html)).toEqual(["1.1 One", "2.1 Two", "2.2 Dessous", "3.1 Three"]);
  });

  it("inserted adds a slide beside or under; after the last slide of a deck with no final newline too", () => {
    const two = slides.reached(mime.markdown, MD, slides.parsed("2.2"));
    expect(numbered(mime.markdown, slides.inserted(mime.markdown, MD, two, "## New", false)))
      .toEqual(["1.1 One", "2.1 Two", "2.2 Two under", "3.1 New", "4.1 Three"]);
    expect(numbered(mime.markdown, slides.inserted(mime.markdown, MD, two, "## New", true)))
      .toEqual(["1.1 One", "2.1 Two", "2.2 Two under", "2.3 New", "3.1 Three"]);
    const bare = "# One";
    const last = slides.reached(mime.markdown, bare, slides.parsed("1"));
    expect(numbered(mime.markdown, slides.inserted(mime.markdown, bare, last, "## Two", false))).toEqual(["1.1 One", "2.1 Two"]);
    const section = slides.reached(mime.html, HTML, slides.parsed("2.1"));
    expect(numbered(mime.html, slides.inserted(mime.html, HTML, section, "<section><h3>New</h3></section>", false)))
      .toEqual(["1.1 One", "2.1 Two", "2.2 New", "2.3 Two under", "3.1 Three"]);
    expect(() => slides.inserted(mime.html, HTML, section, "<section></section>", true)).toThrow("nests");
  });

  it("removed takes a slide with the right separator: a column's head hands the column to its next", () => {
    const at = (text, address) => slides.reached(mime.markdown, text, slides.parsed(address));
    expect(numbered(mime.markdown, slides.removed(mime.markdown, MD, at(MD, "2.1")))).toEqual(["1.1 One", "2.1 Two under", "3.1 Three"]);
    expect(numbered(mime.markdown, slides.removed(mime.markdown, MD, at(MD, "2.2")))).toEqual(["1.1 One", "2.1 Two", "3.1 Three"]);
    expect(numbered(mime.markdown, slides.removed(mime.markdown, MD, at(MD, "1")))).toEqual(["1.1 Two", "1.2 Two under", "2.1 Three"]);
    expect(numbered(mime.markdown, slides.removed(mime.markdown, MD, at(MD, "3")))).toEqual(["1.1 One", "2.1 Two", "2.2 Two under"]);
    expect(() => slides.removed(mime.markdown, "# One", at("# One", "1"))).toThrow("keeps one slide");
    const section = slides.reached(mime.html, HTML, slides.parsed("3"));
    expect(numbered(mime.html, slides.removed(mime.html, HTML, section))).toEqual(["1.1 One", "2.1 Two", "2.2 Two under"]);
  });

  it("source is not mutated", () => {
    const before = MD.slice();
    slides.removed(mime.markdown, MD, slides.reached(mime.markdown, MD, slides.parsed("2")));
    expect(MD).toBe(before);
  });
});
