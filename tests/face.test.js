import { parseHTML } from "linkedom";
import { atom } from "nanostores";
import { join } from "jsr:@std/path@1.1.4";
import paladin from "@vivalence/paladin";
import { mime, shape, specimen } from "@vivalence/typology";
import { until, world } from "./rig.js";

const { describe, it, expect, beforeAll, afterAll } = specimen;

const observers = [];

const install = () => {
  const { window, document } = parseHTML("<!doctype html><html><head></head><body></body></html>");
  for (const name of ["firstChild", "nextSibling"]) {
    const base = Object.getOwnPropertyDescriptor(window.Node.prototype, name);
    Object.defineProperty(window.Node.prototype, name, {
      configurable: true,
      get() {
        for (let held = Object.getPrototypeOf(this); held !== null && held !== window.Node.prototype; held = Object.getPrototypeOf(held)) {
          const own = Object.getOwnPropertyDescriptor(held, name);
          if (own?.get) return own.get.call(this);
        }
        return base.get.call(this);
      },
    });
  }
  const rect ={ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 };
  const selection = {
    rangeCount: 0,
    anchorNode: null,
    anchorOffset: 0,
    focusNode: null,
    focusOffset: 0,
    isCollapsed: true,
    removeAllRanges() {},
    addRange() {},
    collapse() {},
    extend() {},
    getRangeAt() {
      return null;
    },
  };
  document.getSelection = () => selection;
  Object.defineProperty(document, "styleSheets", { configurable: true, value: [] });
  document.hasFocus = () => false;
  document.createRange = () => ({ setStart() {}, setEnd() {}, getClientRects: () => [], getBoundingClientRect: () => rect });
  window.getSelection = () => selection;
  const proto = window.Element.prototype;
  proto.getClientRects = () => [];
  proto.getBoundingClientRect = () => rect;
  proto.scrollIntoView = () => {};
  window.HTMLElement.prototype.focus = function () {};
  window.HTMLElement.prototype.blur = function () {};
  Object.assign(globalThis, {
    window,
    document,
    Node: window.Node,
    Element: window.Element,
    HTMLElement: window.HTMLElement,
    Text: window.Text,
    Comment: window.Comment,
    DocumentFragment: window.DocumentFragment,
    ShadowRoot: window.ShadowRoot,
    MutationObserver: class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
    ResizeObserver: class {
      constructor(callback) {
        this.callback = callback;
        observers.push(this);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    IntersectionObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    getSelection: () => selection,
  });
  window.requestAnimationFrame = () => 0;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { platform: "MacIntel", userAgent: "Mozilla/5.0 (Macintosh)", language: "en" },
  });
  window.getComputedStyle = globalThis.getComputedStyle;
  return { window, document };
};

const { window, document } = install();

const posted = [];
const stage = { postMessage: (message) => posted.push(typeof message === "string" ? JSON.parse(message) : message) };
Object.defineProperty(window.HTMLIFrameElement.prototype, "contentWindow", { configurable: true, get: () => stage });
window.HTMLIFrameElement.prototype.requestFullscreen = () => Promise.resolve();
window.HTMLElement.prototype.requestFullscreen = () => Promise.resolve();
window.HTMLElement.prototype.setPointerCapture = () => {};

const Q3 = "# Q3\n\n---\n\n## Revenue\n\nUp.\n\n--\n\n### Detail\n\n---\n\n## Costs\n";

const press = (element, held) => {
  const event = new window.Event("keydown", { bubbles: true, cancelable: true });
  Object.assign(event, { key: held.code, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...held });
  element.dispatchEvent(event);
  return event;
};

const click = (node) => node.$$click({ target: node, currentTarget: node });

const typed = (input, value) => {
  input.value = value;
  input.$$input({ target: input, currentTarget: input });
};

const dragged = (node, type, held = {}) => {
  const event = new window.Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { dataTransfer: { setData() {}, effectAllowed: "", dropEffect: "" }, clientX: 0, clientY: 1, ...held });
  node.dispatchEvent(event);
  return event;
};

const sized = (width) => {
  for (const observer of observers) observer.callback([{ contentRect: { width, height: 800 } }]);
};

const framed = (namespace, eventName, state) =>
  globalThis.dispatchEvent(Object.assign(new Event("message"), { source: stage, data: JSON.stringify({ namespace, eventName, state }) }));

describe("the anima face — Deck.jsx bundled by paladin's dom.solid compiler, mounted on linkedom, driven by the mode", {
  sanitizeOps: false,
  sanitizeResources: false,
}, () => {
  let held;
  let module;
  let face;
  let size;

  beforeAll(async () => {
    held = await world({ "talks/q3.md": Q3, "talks/web.html": "<section><h1>Web</h1></section>\n" });
    const directory = await Deno.makeTempDir({ prefix: "deck-face-" });
    const members = await paladin.bundle.members();
    for (const [name, text] of Object.entries(members.files)) await Deno.writeTextFile(join(directory, name), text);
    const store = await Deno.makeTempDir({ prefix: "deck-bundle-" });
    const entry = new URL("../modes/editor/deck/buffer/Deck.jsx", import.meta.url).pathname;
    const bundle = await paladin.bundle.directory(store).bundle({ mime: mime.dom.solid, entry });
    const code = await Deno.readTextFile(join(store, "bundle", bundle.entries[0].mount));
    size = code.length;
    const linked = code.replaceAll(/from\s*"(solid-js(?:\/web)?)"/g, (_, name) => `from "file://${join(directory, members.imports[name])}"`);
    await Deno.writeTextFile(join(directory, "deck.mjs"), linked);
    module = await import(`file://${join(directory, "deck.mjs")}`);
  });

  afterAll(async () => {
    face?.handle.destroy();
    await held?.close();
  });

  const mount = async () => {
    const found = await held.buffer();
    const filed = (held) => held.files.getItems().map((file) => ({ id: file.id, path: file.path, mime: file.mime, integrity: file.integrity }));
    const $data = atom(found.data);
    const $files = atom(filed(found));
    const sync = async () => {
      const fresh = await held.buffer();
      $files.set(filed(fresh));
      $data.set(fresh.data);
    };
    const routes = ["roots", "root", "list", "pull", "create", "read", "type", "show", "desk", "look", "tune", "move", "delete"];
    const buffer = {
      id: found.id,
      $data,
      $files,
      mode: {
        call: { deck: Object.fromEntries(routes.map((route) => [route, (input) => held.route(`/deck/${route}`, input)])) },
        repl: shape.repl.wire(await held.route("/metadata/repl"), shape.repl.leaf((signal, input) => held.route(signal.rebase("/repl"), input))),
      },
    };
    const terminal = { legend: { chord: null }, client: { runtime: { entities: { buffer: { merge: () => sync() } } } } };
    document.body.replaceChildren();
    const target = document.createElement("div");
    document.body.append(target);
    const handle = module.default(target, { buffer, terminal, skin: { kind: "dom" } });
    const root = target.shadowRoot;
    const text = (selector) => [...root.querySelectorAll(selector)].map((node) => node.textContent);
    const on = (selector) => root.querySelector(selector).getAttribute("data-on");
    return { handle, root, sync, terminal, text, on, element: () => root.querySelector(".deck") };
  };

  it("the bundle carries reveal, its markdown and highlight plugins, its fourteen themes and vim in one module", () => {
    expect(size > 4000000 && size < 5500000).toBe(true);
  });

  it("an empty desk lists every folder's decks in its rail; the filter narrows the tree and Enter pulls the deck", async () => {
    face = await mount();
    await until(() => face.text(".files .item[data-kind=folder] .named").length === 3, "the folders in the rail");
    expect(face.text(".files .item[data-kind=folder] .named")).toEqual([held.root.split("/").at(-1), "talks", "mountpoint"]);
    expect(face.text(".files .item[data-kind=deck]")).toEqual([]);
    click([...face.root.querySelectorAll(".files .item[data-kind=folder]")][1]);
    expect(face.text(".files .item[data-kind=deck] .named")).toEqual(["q3.md", "web.html"]);
    expect(face.element().getAttribute("data-open")).toBe("false");
    const filter = face.root.querySelector(".filter input");
    typed(filter, "q3");
    expect(face.text(".files .item[data-kind=deck] .named")).toEqual(["q3.md"]);
    typed(filter, "talks/new.md");
    expect(face.text(".files .item[data-kind=create] .named")).toEqual(["new deck  talks/new.md"]);
    typed(filter, "q3");
    press(filter, { code: "Enter", key: "Enter" });
    await until(() => face.text(".source .cm-line").some((line) => line.includes("## Revenue")), "the deck in the vim sheet");
    expect(face.text(".top .name")).toEqual(["q3.md"]);
    expect(face.text(".top .folder")[0].endsWith("/talks/")).toBe(true);
    expect(face.element().getAttribute("data-open")).toBe("true");
    expect(filter.value).toBe("");
  });

  it("the outline numbers the slides, the first current; the strip holds that slide's text; the panes and themes lie on the desk", async () => {
    await until(() => face.text(".outline .item .number").length === 4, "four slides in the outline");
    expect(face.text(".outline .item")).toEqual(["1.1Q3", "2.1Revenue", "2.2Detail", "3.1Costs"]);
    expect(face.text(".outline .item[aria-current=true]")).toEqual(["1.1Q3"]);
    expect(face.text(".outline .item.under")).toEqual(["2.2Detail"]);
    expect(face.text(".strip .cm-line")).toEqual(["# Q3"]);
    expect(face.text(".panes button")).toEqual(["sidebar", "source", "slides", "text", "theme"]);
    expect([...face.root.querySelectorAll(".panes button")].map((node) => node.getAttribute("aria-pressed"))).toEqual(["true", "true", "true", "false", "true"]);
    expect([face.on(".source"), face.on(".stagebox"), face.on(".strip"), face.on(".looks")]).toEqual(["true", "true", "false", "true"]);
    expect(face.root.querySelectorAll(".tiles .tile").length).toBe(14);
    expect(face.root.querySelector(".tile[aria-checked=true]").getAttribute("aria-label")).toBe("serif");
  });

  it("the frame's ready is answered with the slides, the theme and his edits; it is sandboxed to scripts alone", async () => {
    const frame = face.root.querySelector("iframe");
    expect([frame.getAttribute("sandbox"), frame.getAttribute("allow")]).toEqual(["allow-scripts", "fullscreen"]);
    expect(frame.getAttribute("srcdoc").includes('<div class="reveal">')).toBe(true);
    posted.length = 0;
    framed("deck", "ready", {});
    await until(() => posted.some((message) => message.deck === "render"), "the render message");
    const rendered = posted.find((message) => message.deck === "render");
    expect(rendered.slides.startsWith("<section data-markdown data-separator=")).toBe(true);
    expect(rendered.slides.includes("## Revenue")).toBe(true);
    expect({ h: rendered.at.h, v: rendered.at.v }).toEqual({ h: 0, v: 0 });
    await until(() => posted.some((message) => message.deck === "dress"), "the dress message");
    const dressed = posted.find((message) => message.deck === "dress");
    expect([dressed.theme.includes("--r-background-color:#f0f1eb"), dressed.look.startsWith(":root {")]).toEqual([true, true]);
  });

  it("an outline click turns the frame, the strip and the buffer to that slide", async () => {
    posted.length = 0;
    click(face.root.querySelectorAll(".outline .item")[2]);
    expect(posted.find((message) => message.deck === "show").slide).toEqual({ h: 1, v: 1 });
    expect(face.text(".outline .item[aria-current=true]")).toEqual(["2.2Detail"]);
    expect(face.text(".strip .cm-line")).toEqual(["### Detail"]);
    await until(async () => (await held.buffer()).data.slide.v === 1, "the slide kept on the buffer");
    expect((await held.buffer()).data.slide).toEqual({ h: 1, v: 1 });
  });

  it("the map under the frame holds a dot a slide, its columns side by side; a dot turns to its slide", async () => {
    expect(face.root.querySelector(".toolbar .dots")).toBe(null);
    expect([...face.root.querySelectorAll(".map .dots .column")].map((column) => column.children.length)).toEqual([1, 2, 1]);
    expect(face.root.querySelector(".dot[aria-current=true]").getAttribute("title")).toBe("2.2 Detail");
    posted.length = 0;
    click(face.root.querySelector(".dots .column .dot"));
    expect(posted.find((message) => message.deck === "show").slide).toEqual({ h: 0, v: 0 });
    expect(face.text(".outline .item[aria-current=true]")).toEqual(["1.1Q3"]);
    await until(async () => (await held.buffer()).data.slide.h === 0, "the slide kept on the buffer");
  });

  it("the frame turning a slide turns the outline and the strip, with no echo back to the frame", async () => {
    posted.length = 0;
    framed("reveal", "slidechanged", { indexh: 2, indexv: 0 });
    expect(face.text(".outline .item[aria-current=true]")).toEqual(["3.1Costs"]);
    expect(face.text(".strip .cm-line")).toEqual(["## Costs"]);
    expect(posted.filter((message) => message.deck === "show")).toEqual([]);
    framed("deck", "noted", { notes: "say it twice", total: 4, past: 3 });
    await until(async () => (await held.buffer()).data.slide.h === 2, "the slide kept on the buffer");
  });

  it("a tool's write redraws the sheet and the outline, and turns his view to its slide", async () => {
    await held.tool("/edit", { path: "talks/q3.md", at: "2.1", content: "## Revenue\n\nUp 12%." });
    posted.length = 0;
    await face.sync();
    await until(() => face.text(".source .cm-line").some((line) => line.includes("Up 12%.")), "the tool's text in the sheet");
    await until(() => face.text(".outline .item[aria-current=true]").join() === "2.1Revenue", "his view on the tool's slide");
    expect(posted.find((message) => message.deck === "show").slide).toEqual({ h: 1, v: 0 });
    await until(() => posted.some((message) => message.deck === "render" && message.slides.includes("Up 12%.")), "the frame redrawn");
  });

  it("a slide dragged in the outline reorders the deck as his own edit; his view follows the slide it was on", async () => {
    const rows = () => [...face.root.querySelectorAll(".outline .item")];
    dragged(rows()[1], "dragstart");
    dragged(rows()[3], "dragover");
    expect(rows()[3].getAttribute("data-lands")).toBe("after");
    dragged(face.root.querySelector(".outline .items"), "drop");
    expect(face.text(".outline .item")).toEqual(["1.1Q3", "2.1Costs", "3.1Revenue", "3.2Detail"]);
    expect(face.text(".outline .item[aria-current=true]")).toEqual(["3.1Revenue"]);
    await until(async () => (await held.buffer()).data.draft !== null, "the reordered deck as his draft");
    expect((await held.buffer()).data.draft).toBe("# Q3\n\n---\n\n## Costs\n\n---\n\n## Revenue\n\nUp 12%.\n\n--\n\n### Detail\n");
    await held.key(`/revert --buffer=${(await held.buffer()).id}`);
    await face.sync();
    await until(() => face.text(".outline .item").join() === "1.1Q3,2.1Revenue,2.2Detail,3.1Costs", "the disk back in the sheet");
  });

  it("the outline's button for hidden slides keeps its state on the desk and marks the outline", async () => {
    const chip = () => face.root.querySelector(".outline [aria-label='show hidden slides']");
    const marked = () => [chip().getAttribute("aria-pressed"), face.root.querySelector(".outline .items").classList.contains("unhidden")];
    expect(marked()).toEqual(["false", false]);
    click(chip());
    await until(async () => (await held.buffer()).data.desk.hidden === true, "the hidden slides kept on the buffer");
    expect(marked()).toEqual(["true", true]);
    click(chip());
    await until(async () => (await held.buffer()).data.desk.hidden === false, "the hidden slides off again");
    expect(marked()).toEqual(["false", false]);
  });

  it("the outline as grid lays a lane a column; a tile dropped on an edge makes a column there, in the middle joins that column", async () => {
    click(face.root.querySelector(".outline [aria-label='outline as grid']"));
    await until(() => face.root.querySelectorAll(".outline .thumb").length === 4, "the outline as tiles");
    const lanes = () =>
      [...face.root.querySelectorAll(".outline .lane")].map((lane) => [...lane.querySelectorAll(".card .heading")].map((node) => node.textContent));
    const tile = (heading) =>
      [...face.root.querySelectorAll(".outline .thumb")].find((node) => node.querySelector(".card .heading").textContent === heading);
    expect(lanes()).toEqual([["Q3"], ["Revenue", "Detail"], ["Costs"]]);
    await until(() => face.root.querySelectorAll(".outline .thumb .card").length === 4, "the sketches before the frame draws");
    framed("deck", "shots", { slides: [["data:image/webp;base64,UQ=="], [null, "data:image/webp;base64,Ug=="]] });
    await until(() => face.root.querySelectorAll(".outline .thumb img.still").length === 2, "the photographed slides as images");
    expect([...face.root.querySelectorAll(".outline .thumb img.still")].map((node) => node.getAttribute("src")))
      .toEqual(["data:image/webp;base64,UQ==", "data:image/webp;base64,Ug=="]);
    expect(face.text(".outline .thumb .card .heading")).toEqual(["Revenue", "Costs"]);
    framed("deck", "shot", { h: 1, v: 0, src: "data:image/webp;base64,Uw==" });
    await until(() => face.root.querySelectorAll(".outline .thumb img.still").length === 3, "one more photograph");
    expect(face.text(".outline .thumb .card .heading")).toEqual(["Costs"]);
    framed("deck", "shots", { slides: [] });
    await until(() => face.root.querySelectorAll(".outline .thumb .card").length === 4, "the sketches back");
    for (const node of face.root.querySelectorAll(".outline .thumb")) {
      node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 60 });
    }
    dragged(tile("Costs"), "dragstart");
    dragged(tile("Q3"), "dragover", { clientX: 90, clientY: 30 });
    expect([tile("Q3").getAttribute("data-lands"), tile("Q3").getAttribute("data-sub")]).toEqual(["after", "false"]);
    dragged(face.root.querySelector(".outline .items"), "drop");
    expect(lanes()).toEqual([["Q3"], ["Costs"], ["Revenue", "Detail"]]);
    for (const node of face.root.querySelectorAll(".outline .thumb")) {
      node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 60 });
    }
    dragged(tile("Costs"), "dragstart");
    dragged(tile("Revenue"), "dragover", { clientX: 50, clientY: 45 });
    expect([tile("Revenue").getAttribute("data-lands"), tile("Revenue").getAttribute("data-sub")]).toEqual(["after", "true"]);
    dragged(face.root.querySelector(".outline .items"), "drop");
    expect(lanes()).toEqual([["Q3"], ["Revenue", "Costs", "Detail"]]);
    await until(async () => (await held.buffer()).data.draft !== null, "the regrouped deck as his draft");
    expect((await held.buffer()).data.draft).toBe("# Q3\n\n---\n\n## Revenue\n\nUp 12%.\n\n--\n\n## Costs\n\n--\n\n### Detail\n");
    await held.key(`/revert --buffer=${(await held.buffer()).id}`);
    click(face.root.querySelector(".outline [aria-label='outline as grid']"));
    await face.sync();
    await until(() => face.text(".outline .item").join() === "1.1Q3,2.1Revenue,2.2Detail,3.1Costs", "the disk back in the list");
  });

  it("the grid zooms and keeps it; ⌘ and shift pick; the picks drag as one; ⌥ copies; ⌥ arrows nudge; Backspace deletes", async () => {
    click(face.root.querySelector(".outline [aria-label='outline as grid']"));
    await until(() => face.root.querySelectorAll(".outline .thumb").length === 4, "the grid");
    const items = () => face.root.querySelector(".outline .items");
    const lanes = () =>
      [...face.root.querySelectorAll(".outline .lane")].map((lane) => [...lane.querySelectorAll(".card .heading")].map((node) => node.textContent));
    const tile = (heading) =>
      [...face.root.querySelectorAll(".outline .thumb")].find((node) => node.querySelector(".card .heading").textContent === heading);
    const stubbed = () => {
      for (const node of face.root.querySelectorAll(".outline .thumb")) {
        node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 60 });
      }
    };
    const picking = (heading, held) => tile(heading).$$click({ target: tile(heading), currentTarget: tile(heading), ...held });

    const zoom = face.root.querySelector(".outline .zoom");
    zoom.value = "12";
    zoom.dispatchEvent(new window.Event("input"));
    expect(items().getAttribute("style")).toContain("12rem");
    zoom.dispatchEvent(new window.Event("change"));
    await until(async () => (await held.buffer()).data.desk.zoom === 12, "the zoom kept on the buffer");
    items().scrollLeft = 100;
    items().scrollTop = 60;
    const wheel = Object.assign(new window.Event("wheel", { cancelable: true }), { ctrlKey: true, metaKey: false, deltaY: 400, clientX: 50, clientY: 30 });
    items().dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(items().getAttribute("style")).toContain("5rem");
    expect([items().scrollLeft, items().scrollTop]).toEqual([(150 * 5) / 12 - 50, (90 * 5) / 12 - 30]);
    zoom.dispatchEvent(new window.Event("dblclick"));
    await until(async () => (await held.buffer()).data.desk.zoom === 8.5, "the zoom reset");

    picking("Q3", {});
    picking("Detail", { shiftKey: true });
    expect(face.text(".outline .thumb.selected .card .heading")).toEqual(["Q3", "Revenue", "Detail"]);
    picking("Revenue", { metaKey: true });
    picking("Detail", { metaKey: true });
    picking("Costs", { metaKey: true });
    expect(face.text(".outline .thumb.selected .card .heading")).toEqual(["Q3", "Costs"]);

    stubbed();
    dragged(tile("Costs"), "dragstart");
    expect(tile("Costs").getAttribute("data-count")).toBe("2");
    dragged(tile("Detail"), "dragover", { clientX: 50, clientY: 45 });
    dragged(items(), "drop");
    expect(lanes()).toEqual([["Revenue", "Detail", "Q3", "Costs"]]);
    expect(face.text(".outline .thumb.selected .card .heading")).toEqual(["Q3", "Costs"]);
    expect(face.text(".outline .thumb[aria-current=true] .card .heading")).toEqual(["Q3"]);

    press(tile("Q3"), { code: "Escape", key: "Escape" });
    expect(face.text(".outline .thumb.selected")).toEqual([]);
    stubbed();
    dragged(tile("Costs"), "dragstart");
    dragged(tile("Revenue"), "dragover", { clientX: 10, clientY: 30 });
    dragged(items(), "drop", { altKey: true });
    expect(lanes()).toEqual([["Costs"], ["Revenue", "Detail", "Q3", "Costs"]]);

    press(tile("Q3"), { code: "ArrowRight", key: "ArrowRight", altKey: true });
    expect(lanes()).toEqual([["Costs"], ["Revenue", "Detail", "Costs"], ["Q3"]]);
    press(tile("Q3"), { code: "ArrowLeft", key: "ArrowLeft" });
    expect(face.text(".outline .thumb[aria-current=true] .card .heading")).toEqual(["Revenue"]);
    press(tile("Costs"), { code: "Backspace", key: "Backspace" });
    expect(lanes()).toEqual([["Revenue", "Detail", "Costs"], ["Q3"]]);

    await until(async () => (await held.buffer()).data.draft !== null, "the grid's edits as his draft");
    expect((await held.buffer()).data.draft).toBe("## Revenue\n\nUp 12%.\n\n--\n\n### Detail\n\n--\n\n## Costs\n\n---\n\n# Q3\n");
    await held.key(`/revert --buffer=${(await held.buffer()).id}`);
    click(face.root.querySelector(".outline [aria-label='outline as grid']"));
    await face.sync();
    await until(() => face.text(".outline .item").join() === "1.1Q3,2.1Revenue,2.2Detail,3.1Costs", "the disk back in the list");
  });

  it("an outline click followed at once by a phase key keeps the slide; the phase lays its panes; an unchanged buffer reads nothing", async () => {
    click(face.root.querySelectorAll(".outline .item")[3]);
    press(face.element(), { code: "Digit2", metaKey: true, altKey: true });
    await until(() => face.element().getAttribute("data-phase") === "rendered", "the rendered phase");
    await until(async () => (await held.buffer()).data.slide.h === 2, "the slide kept on the buffer");
    expect(face.text(".outline .item[aria-current=true]")).toEqual(["3.1Costs"]);
    expect([face.on(".source"), face.on(".strip")]).toEqual(["false", "true"]);
    const reads = [];
    const read = held.route;
    held.route = (path, input) => {
      reads.push(path);
      return read(path, input);
    };
    await face.sync();
    await face.sync();
    held.route = read;
    expect(reads.filter((path) => path === "/deck/read")).toEqual([]);
    framed("deck", "pressed", { code: "Digit1", metaKey: true, altKey: true, ctrlKey: false });
    await until(() => face.element().getAttribute("data-phase") === "source", "the source phase from a key in the frame");
    expect([face.on(".source"), face.on(".strip")]).toEqual(["true", "false"]);
  });

  it("a pane, a theme, a colour and a setting are kept on the buffer; reset gives the theme back", async () => {
    click([...face.root.querySelectorAll(".panes button")].find((node) => node.textContent === "sidebar"));
    await until(async () => (await held.buffer()).data.desk.sidebar === false, "the desk kept on the buffer");
    expect(face.on(".rail")).toBe("false");
    click([...face.root.querySelectorAll(".panes button")].find((node) => node.textContent === "sidebar"));
    click(face.root.querySelector(".tile[aria-label=dracula]"));
    await until(async () => (await held.buffer()).data.theme === "dracula", "the theme kept on the buffer");
    await face.sync();
    const accent = face.root.querySelector(".swatch input[aria-label=accent]");
    typed(accent, "#123456");
    await until(async () => (await held.buffer()).data.looks.dracula?.accent === "#123456", "his edit kept on the buffer");
    posted.length = 0;
    await face.sync();
    await until(() => posted.some((message) => message.deck === "dress" && message.look.includes("--r-list-bullet-color: #123456")), "his edit in the frame");
    click(face.root.querySelector(".looks .reset"));
    await until(async () => Object.keys((await held.buffer()).data.looks).length === 0, "the theme given back");
    click(face.root.querySelector(".gear"));
    click(face.root.querySelector(".settings .opt"));
    await until(async () => (await held.buffer()).data.settings.numbers === false, "the setting kept on the buffer");
    expect(face.root.querySelector(".source .cm-content").classList.contains("cm-lineWrapping")).toBe(true);
    click(face.root.querySelectorAll(".settings .opt")[2]);
    await until(async () => (await held.buffer()).data.settings.wrap === false, "the wrap kept on the buffer");
    await until(() => !face.root.querySelector(".source .cm-content").classList.contains("cm-lineWrapping"), "the source scrolls sideways");
    press(face.element(), { code: "Escape", key: "Escape" });
    expect(face.root.querySelector(".settings")).toBe(null);
    await face.sync();
  });

  it("the text's button opens its four sides; a pick lays the text there, kept on the buffer; Escape closes it", async () => {
    const before = (await held.buffer()).data.desk;
    await held.route("/deck/desk", { buffer: held.id, layout: { ...before, slides: true, text: true } });
    await face.sync();
    const button = () => face.root.querySelector(".strip .toolbar .tb");
    expect(button().getAttribute("title")).toBe("text on the bottom");
    expect(face.root.querySelector(".staging").getAttribute("aria-orientation")).toBe("horizontal");
    expect(face.root.querySelector(".edges")).toBe(null);
    click(button());
    expect([...face.root.querySelectorAll(".edges button")].map((node) => node.getAttribute("aria-label"))).toEqual(["top", "bottom", "left", "right"]);
    expect(face.root.querySelector(".edges button[aria-pressed=true]").getAttribute("aria-label")).toBe("bottom");
    press(face.element(), { code: "Escape", key: "Escape" });
    expect(face.root.querySelector(".edges")).toBe(null);
    for (const [edge, flat, lanes] of [["left", false, "strip staging stage"], ["top", true, ""], ["right", false, "stage staging strip"], ["bottom", true, ""]]) {
      click(button());
      click(face.root.querySelector(`.edges button[aria-label=${edge}]`));
      expect(face.root.querySelector(".edges")).toBe(null);
      await until(async () => (await held.buffer()).data.desk.edge === edge, `the ${edge} edge kept on the buffer`);
      await face.sync();
      expect(button().getAttribute("title")).toBe(`text on the ${edge}`);
      expect(face.root.querySelector(".staging").classList.contains("y")).toBe(flat);
      expect(face.root.querySelector(".body").getAttribute("style").includes(lanes)).toBe(true);
    }
    await held.route("/deck/desk", { buffer: held.id, layout: before });
    await face.sync();
  });

  it("a deck dragged onto a folder moves on disk and the rail follows", async () => {
    const deck = () => [...face.root.querySelectorAll(".files .item[data-kind=deck]")].find((node) => node.textContent.includes("web.html"));
    const top = () => face.root.querySelector(".files .item[data-kind=folder]");
    dragged(deck(), "dragstart");
    dragged(top(), "dragover");
    expect(top().classList.contains("over")).toBe(true);
    dragged(top(), "drop");
    await until(async () => (await Deno.stat(held.path("web.html")).then(() => true, () => false)), "the deck moved on disk");
    await until(() => face.text(".files .item[data-kind=folder] .meta")[1] === "1", "the rail following the move");
    expect(deck() === undefined).toBe(false);
  });

  it("a key of the desk stops at the desk; the leader and a pending chord pass to the legend", async () => {
    const heard = [];
    const listen = (event) => heard.push(event.code);
    face.root.addEventListener("keydown", listen);
    press(face.element(), { code: "KeyJ" });
    press(face.element(), { code: "KeyV", ctrlKey: true });
    face.terminal.legend.chord = {};
    press(face.element(), { code: "KeyB" });
    face.terminal.legend.chord = null;
    face.root.removeEventListener("keydown", listen);
    expect(heard).toEqual(["KeyV", "KeyB"]);
  });

  it("present shows the slide alone with its hud: where, the clock, the notes, the next slide; Escape leaves", async () => {
    click(face.root.querySelector(".top button[aria-label=present]"));
    expect(face.element().classList.contains("is-showing")).toBe(true);
    expect(face.root.querySelector(".hud .where").textContent.includes("3.1/ 4")).toBe(true);
    framed("deck", "noted", { notes: "say it twice", total: 4, past: 3 });
    expect(face.text(".hud .notes")).toEqual(["notessay it twice"]);
    press(face.element(), { code: "Escape", key: "Escape" });
    expect(face.element().classList.contains("is-showing")).toBe(false);
  });

  it("at a phone's width the desk shows the slides over one pane its tabs pick, kept on the buffer", async () => {
    sized(390);
    expect(face.element().classList.contains("is-narrow")).toBe(true);
    expect(face.text(".tabs button")).toEqual(["files", "outline", "source", "text", "theme"]);
    expect(face.root.querySelector(".tabs button[aria-pressed=true]").textContent).toBe("source");
    expect([face.on(".stagebox"), face.on(".source"), face.on(".rail"), face.on(".strip"), face.on(".looks")]).toEqual(["true", "true", "false", "false", "false"]);
    click([...face.root.querySelectorAll(".tabs button")].find((node) => node.textContent === "text"));
    expect([face.on(".source"), face.on(".staging"), face.on(".strip")]).toEqual(["false", "true", "true"]);
    click([...face.root.querySelectorAll(".tabs button")].find((node) => node.textContent === "files"));
    expect([face.on(".rail"), face.on(".files"), face.on(".outline")]).toEqual(["true", "true", "false"]);
    await until(async () => (await held.buffer()).data.desk.tab === "files", "the tab kept on the buffer");
    press(face.element(), { code: "KeyP", metaKey: true });
    click([...face.root.querySelectorAll(".files .item[data-kind=deck]")].find((node) => node.textContent.includes("q3.md")));
    await until(async () => (await held.buffer()).data.desk.tab === "source", "a pulled deck back on its source");
    sized(1280);
    expect(face.element().classList.contains("is-narrow")).toBe(false);
  });

  it("a draft from elsewhere reaches the sheet; a hand edit under it shows the moved actions; take the disk reloads the sheet", async () => {
    const id = (await held.buffer()).id;
    await held.route("/deck/type", { buffer: id, draft: "# Mine\n", caret: { anchor: 0, head: 0 } });
    await Deno.writeTextFile(held.path("talks/q3.md"), "# Theirs\n");
    await face.sync();
    await until(() => face.text(".source .cm-line").includes("# Mine"), "the foreign draft in the sheet");
    expect(face.root.querySelectorAll(".top .kit-dot.is-needs").length).toBe(1);
    press(face.element(), { code: "KeyS", metaKey: true });
    await until(() => face.text(".notice button").length === 2, "the moved actions");
    expect(face.text(".notice button")).toEqual(["take the disk :e!", "overwrite :w!"]);
    expect(await Deno.readTextFile(held.path("talks/q3.md"))).toBe("# Theirs\n");
    click(face.root.querySelector(".notice button"));
    await until(() => face.text(".source .cm-line").includes("# Theirs"), "the disk in the sheet");
    expect(face.root.querySelectorAll(".top .kit-dot.is-needs").length).toBe(0);
    expect(face.root.querySelector(".notice")).toBe(null);
  });

  it("a folder's plus names a new deck in place: Escape drops the name, Enter writes it there as .md and pulls it; a deck's chips rename it in place and delete it after asking; a typed deck path is offered as a deck alone", async () => {
    const talks = () => [...face.root.querySelectorAll(".files .item[data-kind=folder]")].find((node) => node.querySelector(".named").textContent === "talks");
    const plus = () => talks().querySelector(".add").$$click({ stopPropagation: () => {} });
    plus();
    press(face.root.querySelector(".naming input"), { code: "Escape", key: "Escape" });
    expect(face.root.querySelector(".naming")).toBe(null);
    plus();
    const name = face.root.querySelector(".naming input");
    name.value = "fresh";
    press(name, { code: "Enter", key: "Enter" });
    expect(face.root.querySelector(".naming")).toBe(null);
    await until(() => Deno.stat(held.path("talks/fresh.md")).then(() => true, () => false), "the deck written in its folder");
    await until(async () => {
      const found = await held.buffer();
      return found.files.getItems().some((file) => file.id === found.data.open && file.path.endsWith("talks/fresh.md"));
    }, "the new deck pulled onto the desk");
    await face.sync();
    await until(() => face.text(".files .item[data-kind=deck] .named").some((label) => label.includes("fresh.md")), "the rail lists the new deck");
    const chip = (name, kind) => [...face.root.querySelectorAll(".files .item[data-kind=deck]")].find((node) => node.querySelector(".named").textContent.includes(name)).querySelector(`.${kind}`).$$click({ stopPropagation: () => {} });
    chip("fresh.md", "rename");
    const title = face.root.querySelector(".naming input");
    expect(title.value).toBe("fresh.md");
    title.value = "final";
    press(title, { code: "Enter", key: "Enter" });
    await until(() => Deno.stat(held.path("talks/final.md")).then(() => true, () => false), "the deck renamed on disk");
    await face.sync();
    await until(() => face.text(".files .item[data-kind=deck] .named").some((label) => label.includes("final.md")), "the rail lists the renamed deck");
    chip("final.md", "delete");
    expect(face.text(".files .asking .named")).toEqual(["delete final.md?"]);
    expect(await Deno.stat(held.path("talks/final.md")).then(() => true, () => false)).toBe(true);
    click(face.root.querySelector(".files .asking .kit-choice button"));
    await until(() => Deno.stat(held.path("talks/final.md")).then(() => false, () => true), "the deck off the disk");
    await face.sync();
    await until(() => !face.text(".files .item[data-kind=deck] .named").some((label) => label.includes("final.md")), "the rail lets go of it");
    expect(face.text(".top .name")).toEqual(["no deck open"]);
    const filter = face.root.querySelector(".filter input");
    typed(filter, "~/elsewhere/q9.md");
    expect(face.text(".files .item[data-kind=create] .named")).toEqual(["new deck  ~/elsewhere/q9.md"]);
    expect(face.text(".files .item[data-kind=link] .named")).toEqual([]);
    typed(filter, "~/elsewhere");
    expect(face.text(".files .item[data-kind=link] .named")).toEqual(["link folder  ~/elsewhere"]);
    typed(filter, "");
  });
});
