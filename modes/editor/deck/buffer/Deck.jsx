import {
  createEffect,
  createMemo,
  createSignal,
  For,
  from,
  Index,
  on,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import { render } from "solid-js/web";
import { steer } from "@vivalence/typology";
import { EditorSelection } from "npm:@codemirror/state@6.7.6";
import { EditorView } from "npm:@codemirror/view@6.43.15";
import styles from "./desk.css";
import { inlined, worn } from "./fonts.js";
import { act, grid, hint, leader } from "./keys.js";
import * as looks from "./looks.js";
import {
  armed,
  counted,
  fitted,
  grammar,
  GRAMMARS,
  mounted,
  remote,
  replaced,
  rewritten,
  shown,
} from "./sheet.js";
import {
  clocked,
  EDGES,
  NARROW,
  offered,
  PANES,
  pocket,
  shelved,
  spread,
  TABS,
} from "./shelf.js";
import { page, SLIDES, THEMES } from "./stage.js";
import * as schematics from "../schematics.js";
import {
  address,
  addressed,
  columned,
  framed,
  gathered,
  grouped,
  located,
  outline,
  pruned,
  reached,
  regrouped,
  reordered,
  same,
} from "../slides.js";

export const Deck = (props) => {
  const stored = from(props.buffer.$data);
  const files = from(props.buffer.$files);
  const deck = createMemo(() => schematics.Deck.cast(stored()));
  const file = createMemo(() => files().find((held) => held.id === deck().open));
  const pulled = createMemo(() => (file() === undefined ? null : file().id));
  const type = createMemo(() => (file() === undefined ? null : file().mime));
  const based = createMemo(() => deck().from);
  const drafted = createMemo(() => deck().draft);
  const phase = createMemo(() => deck().phase);
  const theme = createMemo(() => deck().theme);
  const kept = createMemo(() => address(deck().slide));
  const apple = /Mac|iPhone|iPad/.test(`${navigator.platform} ${navigator.userAgent}`);
  const [text, setText] = createSignal("");
  const [at, setAt] = createSignal(deck().slide);
  const [ready, setReady] = createSignal(false);
  const [notice, setNotice] = createSignal(null);
  const [moved, setMoved] = createSignal(false);
  const [shelf, setShelf] = createSignal(null);
  const [query, setQuery] = createSignal("");
  const [chosen, setChosen] = createSignal(null);
  const [opened, setOpened] = createSignal(new Set());
  const [gear, setGear] = createSignal(false);
  const [edging, setEdging] = createSignal(false);
  const [naming, setNaming] = createSignal(null);
  const [dropping, setDropping] = createSignal(null);
  const [narrow, setNarrow] = createSignal(false);
  const [showing, setShowing] = createSignal(false);
  const [noted, setNoted] = createSignal({ notes: "", total: 0, past: 0 });
  const [clock, setClock] = createSignal(0);
  const [desked, setDesked] = createSignal(null);
  const [tuning, setTuning] = createSignal(null);
  const [dragging, setDragging] = createSignal(null);
  const [over, setOver] = createSignal(null);
  const [lifting, setLifting] = createSignal(null);
  const [landing, setLanding] = createSignal(null);
  const [moving, setMoving] = createSignal([]);
  const [selected, setSelected] = createSignal([]);
  const [shots, setShots] = createSignal([]);
  let root;
  let body;
  let rail;
  let wholeHost;
  let stripHost;
  let stripbox;
  let stagebox;
  let dots;
  let slidebox;
  let frame;
  let filterInput;
  let whole;
  let strip;
  let cutting = { from: 0, to: 0 };
  let sent = null;
  let typing = null;
  let turning = null;
  let rendering = null;
  let dressing = null;
  let looking = null;
  let zooming = null;
  let saving = null;
  let wearing = null;
  let stepped = 0;
  let lifted = 0;
  let own = [];
  let queue = Promise.resolve();
  const fonted = new Map();

  const REFUSALS = {
    moved: "The file moved on disk since you read it: :e! takes the disk, :w! overwrites it.",
  };

  const call = (route, input) =>
    props.buffer.mode.call.deck[route]({ buffer: props.buffer.id, ...input });
  const key = (nature, flags) =>
    steer.dispatch.invoke(
      props.buffer.mode.repl,
      { nature, flags: { buffer: props.buffer.id, ...flags } },
      steer.strategy.echo,
    )();
  const merged = (answer) => props.terminal.client.runtime.entities.buffer.merge(answer);
  const said = (error) => setNotice(error.message);
  const enqueue = (task) => {
    queue = queue.then(task).catch(said);
    return queue;
  };
  const tell = (method, ...args) =>
    frame.contentWindow.postMessage(JSON.stringify({ method, args }), "*");
  const post = (message) => frame.contentWindow.postMessage(message, "*");
  const passed = (event) => leader(event, apple) || props.terminal.legend.chord !== null;
  const spared = (event) => passed(event) || act(event, apple) !== null;
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
  const between = (low, high, value) => Math.min(high, Math.max(low, value));

  const desk = () => (desked() === null ? deck().desk : desked());
  const look = () =>
    tuning() !== null && tuning().theme === theme()
      ? tuning().look
      : theme() in deck().looks
      ? deck().looks[theme()]
      : {};
  const appearance = createMemo(() => looks.seen(theme(), THEMES[theme()], look()));
  const tiles = createMemo(() =>
    schematics.THEMES.map((id) => ({
      id,
      ...looks.seen(id, THEMES[id], id in deck().looks ? deck().looks[id] : {}),
    }))
  );
  const outlined = createMemo(() => (file() === undefined ? [] : outline(file().mime, text())));
  const spans = createMemo(() => grouped(columned(outlined())));
  const laid = createMemo(() => (narrow() ? pocket(desk()) : spread(desk())));
  const holds = (area) => laid().areas.includes(area);
  const stacked = () => narrow() || ["top", "bottom"].includes(desk().edge);
  const unsaved = createMemo(() => [
    ...(deck().draft === null || file() === undefined ? [] : [file().path]),
    ...files().filter((held) => held.id in deck().parked).map((held) => held.path),
  ]);
  const items = createMemo(() =>
    shelf() === null ? [] : shelved(shelf(), {
      query: query().trim().toLowerCase(),
      opened: opened(),
      unsaved: unsaved(),
      current: file() === undefined ? null : file().path,
    })
  );
  const offers = () => offered(query().trim());
  const picks = () => [...items().filter((item) => item.kind === "deck"), ...offers()];
  const holder = () =>
    shelf() === null || file() === undefined
      ? undefined
      : shelf().folders.find((folder) => file().path.startsWith(`${folder.path}/`));
  const lying = () => {
    if (file() === undefined) return { folder: "", name: "no deck open" };
    const held = holder();
    const named = held === undefined
      ? file().path
      : `${held.label}${file().path.slice(held.path.length)}`;
    const end = named.lastIndexOf("/") + 1;
    return { folder: named.slice(0, end), name: named.slice(end) };
  };
  const coming = () =>
    outlined()
      .slice(outlined().findIndex((slide) => same(slide, at())) + 1)
      .find((slide) => !slide.hidden);
  const progress = () => (noted().total > 1 ? noted().past / (noted().total - 1) : 0);
  const current = () => {
    const doc = whole.state.doc.toString();
    return reached(file().mime, doc, at()) ?? located(file().mime, doc, doc.length);
  };

  const cut = () => {
    const slide = current();
    cutting = { from: slide.from, to: slide.to };
    const piece = whole.state.doc.sliceString(slide.from, slide.to).trim();
    if (strip.state.doc.toString().trim() !== piece) replaced(strip, piece);
    whole.dispatch({ effects: shown.of(slide) });
  };

  const faced = (slide) => {
    setAt(slide);
    cut();
    strip.dispatch({ selection: EditorSelection.cursor(0), annotations: remote });
  };

  const writing = () => whole.hasFocus || strip.hasFocus;

  const carried = () => {
    const slide = current();
    const head = whole.state.selection.main.head;
    if (slide.from <= head && head <= slide.to) return;
    const line = whole.state.doc.lineAt(slide.from);
    const start = line.length === 0 && line.to < slide.to ? line.to + 1 : slide.from;
    whole.dispatch({
      selection: EditorSelection.cursor(start),
      effects: EditorView.scrollIntoView(start, { y: "start", yMargin: 24 }),
      annotations: remote,
    });
  };

  const remembered = (slide) => {
    clearTimeout(turning);
    turning = setTimeout(() => {
      sent = slide;
      enqueue(() => call("show", { slide }).then(merged));
    }, 300);
  };

  const go = (slide) => {
    if (same(slide, at())) return;
    faced(slide);
    post({ deck: "show", slide: { h: slide.h, v: slide.v } });
    carried();
    remembered(slide);
  };

  const send = () => {
    typing = null;
    const selection = whole.state.selection.main;
    own = [...own.slice(-15), whole.state.doc.toString()];
    return call("type", {
      draft: whole.state.doc.toString(),
      caret: { anchor: selection.anchor, head: selection.head },
    }).then(merged);
  };

  const typed = (doc) => {
    setText(doc);
    clearTimeout(typing);
    typing = setTimeout(() => enqueue(send), 400);
  };

  const wandered = (selection) => {
    const slide = located(file().mime, whole.state.doc.toString(), selection.head);
    if (same(slide, at())) return;
    faced(slide);
    post({ deck: "show", slide: { h: slide.h, v: slide.v } });
    remembered({ h: slide.h, v: slide.v });
  };

  const pieced = (source) => {
    const piece = framed(file().mime, cutting, source);
    whole.dispatch({ changes: { from: cutting.from, to: cutting.to, insert: piece } });
    cutting = { from: cutting.from, to: cutting.from + piece.length };
  };

  const load = async () => {
    const read = await call("read", {});
    setMoved(read.moved);
    if (typing !== null) return;
    for (const held of [whole, strip]) {
      held.dispatch({ effects: grammar.reconfigure(GRAMMARS[read.mime]) });
    }
    replaced(whole, read.text);
    setText(read.text);
    cut();
  };

  const restock = () => call("list", {}).then(setShelf, said);

  const save = async (flags) => {
    if (file() === undefined) return;
    clearTimeout(typing);
    await send();
    const answer = await key("/save", flags);
    await merged(answer.buffer);
    setMoved(answer.refused === "moved");
    setNotice(answer.refused === null ? null : REFUSALS[answer.refused]);
    restock();
  };

  const revert = async () => {
    if (file() === undefined) return;
    clearTimeout(typing);
    typing = null;
    const answer = await key("/revert", {});
    await merged(answer.buffer);
    setNotice(null);
    await load();
  };

  const phased = (next) => key("/phase", { to: next }).then((answer) => merged(answer.buffer));

  const themed = (next) => key("/theme", { to: next }).then((answer) => merged(answer.buffer));

  const lay = (layout) => {
    setDesked(layout);
    return enqueue(async () => {
      await merged(await call("desk", { layout }));
      if (desked() === layout) setDesked(null);
    });
  };

  const dress = (next) => {
    const held = { theme: theme(), look: next };
    setTuning(held);
    clearTimeout(looking);
    looking = setTimeout(
      () =>
        enqueue(async () => {
          await merged(await call("look", held));
          if (tuning() === held) setTuning(null);
        }),
      300,
    );
  };

  const typeset = (face, value) => {
    const rest = Object.fromEntries(Object.entries(look()).filter(([held]) => held !== face));
    dress(value === "" ? rest : { ...rest, [face]: value });
  };

  const tune = (settings) => enqueue(async () => merged(await call("tune", { settings })));

  const arrive = () => {
    setQuery("");
    setChosen(null);
    if (narrow()) lay({ ...desk(), tab: "source" });
    else FOCUS[phase()]();
  };

  const PICKED = {
    deck: (item) => call("pull", { path: item.key }).then(merged).then(arrive),
    create: (item) =>
      call("create", { path: item.path }).then(merged).then(arrive).then(restock),
    link: (item) =>
      call("root", { root: item.path }).then(merged).then(() => setQuery("")).then(restock),
  };

  const picked = (item) => {
    setNotice(null);
    return enqueue(() => PICKED[item.kind](item));
  };

  const folded = (item) => {
    const next = new Set(opened());
    if (next.has(item.key)) next.delete(item.key);
    else next.add(item.key);
    setOpened(next);
  };

  const TITLED = {
    folder: (item, name) => {
      setOpened(new Set([...opened(), item.key]));
      picked({
        kind: "create",
        path: `${item.key}/${/\.(md|html)$/.test(name) ? name : `${name}.md`}`,
      });
    },
    deck: (item, name) => {
      if (name === item.label) return;
      const kept = item.label.slice(item.label.lastIndexOf("."));
      enqueue(async () => {
        await merged(
          await call("move", {
            from: item.key,
            into: item.key.slice(0, item.key.lastIndexOf("/")),
            name: /\.(md|html)$/.test(name) ? name : `${name}${kept}`,
          }),
        );
        await restock();
      });
    },
  };

  const titled = (event, item) => {
    if (event.key === "Escape") return setNaming(null);
    if (event.key !== "Enter" || event.currentTarget.value.trim() === "") return;
    const name = event.currentTarget.value.trim();
    setNaming(null);
    TITLED[item.kind](item, name);
  };

  const dropped = (item) => {
    setDropping(null);
    enqueue(async () => {
      await merged(await call("delete", { path: item.key }));
      await restock();
    });
  };

  const linking = (input) => {
    setQuery("~/");
    setTimeout(() => input.focus());
  };

  const sought = (event) => {
    const held = picks();
    const standing = held.findIndex((item) => item.key === chosen());
    if (event.key === "Escape") {
      setQuery("");
      return FOCUS[phase()]();
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!held.length) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      return setChosen(held[(standing + step + held.length) % held.length].key);
    }
    if (event.key === "Enter" && held.length) picked(held[Math.max(standing, 0)]);
  };

  const show = () => {
    setShowing(true);
    if ("requestFullscreen" in stagebox) stagebox.requestFullscreen().catch(() => {});
    frame.focus();
  };

  const leave = () => {
    if (stagebox.getRootNode().fullscreenElement === stagebox) {
      document.exitFullscreen().catch(said);
    }
    setShowing(false);
  };

  const full = () => {
    if (showing() && stagebox.getRootNode().fullscreenElement !== stagebox) leave();
  };

  const hauled = (event, step, done) => {
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const ended = () => {
      handle.removeEventListener("pointermove", step);
      handle.removeEventListener("pointerup", ended);
      handle.removeEventListener("pointercancel", ended);
      done();
    };
    handle.addEventListener("pointermove", step);
    handle.addEventListener("pointerup", ended);
    handle.addEventListener("pointercancel", ended);
  };

  const HAULS = {
    rail: (event) => {
      const box = body.getBoundingClientRect();
      const widest = Math.min(80, box.width / rem() - 15);
      return { rail: Math.round(between(10, widest, (event.clientX - box.left) / rem()) * 4) / 4 };
    },
    split: (event) => {
      const box = body.getBoundingClientRect();
      const left = desk().sidebar ? rail.getBoundingClientRect().right : box.left;
      const right = desk().theme ? box.right - desk().aside * rem() : box.right;
      const split = between(0.2, 0.8, (event.clientX - left) / (right - left));
      return { split: Math.round(split * 100) / 100 };
    },
    aside: (event) => {
      const box = body.getBoundingClientRect();
      return { aside: Math.round(between(15, 32.5, (box.right - event.clientX) / rem()) * 4) / 4 };
    },
    stage: (event) => {
      const slides = stagebox.getBoundingClientRect();
      const text = stripbox.getBoundingClientRect();
      const stage = {
        bottom: (event.clientY - slides.top) / (text.bottom - slides.top),
        top: (slides.bottom - event.clientY) / (slides.bottom - text.top),
        right: (event.clientX - slides.left) / (text.right - slides.left),
        left: (slides.right - event.clientX) / (slides.right - text.left),
      }[narrow() ? "bottom" : desk().edge];
      return { stage: Math.round(between(0.2, 0.8, stage) * 100) / 100 };
    },
    shelf: (event) => {
      const box = rail.getBoundingClientRect();
      const shelf = between(0.2, 0.8, (event.clientY - box.top) / box.height);
      return { shelf: Math.round(shelf * 100) / 100 };
    },
  };

  const RESETS = { rail: 16, split: 0.5, aside: 18.75, stage: null, shelf: null };

  const hair = (name) => ({
    "on:pointerdown": (event) =>
      hauled(
        event,
        (moving) => setDesked({ ...desk(), ...HAULS[name](moving) }),
        () => lay(desk()),
      ),
    "on:dblclick": () => lay({ ...desk(), [name]: RESETS[name] }),
  });

  const grabbed = (event, item) => {
    event.dataTransfer.setData("text/plain", item.key);
    event.dataTransfer.effectAllowed = "move";
    setDragging(item.key);
  };

  const hovering = (event, item) => {
    const from = dragging();
    if (from === null || from === item.key || `${item.key}/`.startsWith(`${from}/`)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (over() !== item.key) setOver(item.key);
  };

  const released = (event, item) => {
    event.preventDefault();
    const from = dragging();
    setDragging(null);
    setOver(null);
    if (from === null) return;
    const into = item.kind === "folder" ? item.key : item.key.slice(0, item.key.lastIndexOf("/"));
    if (from.slice(0, from.lastIndexOf("/")) === into) return;
    enqueue(async () => {
      await merged(await call("move", { from, into }));
      setOpened(new Set([...opened(), into]));
      await restock();
    });
  };

  const raised = (event, slide) => {
    event.dataTransfer.setData("text/plain", address(slide));
    event.dataTransfer.effectAllowed = "move";
    lifted = event.clientX;
    setLifting({ h: slide.h, v: slide.v });
  };

  const hovered = (event, slide, position) => {
    const from = lifting();
    if (from === null || same(from, slide)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const box = event.currentTarget.getBoundingClientRect();
    const after = event.clientY - box.top > box.height / 2;
    const next = outlined()[position + 1];
    const drift = event.clientX - lifted;
    const sub = position === 0 && !after
      ? false
      : drift > 24
      ? true
      : drift < -24
      ? false
      : after
      ? slide.v > 0 || (next !== undefined && next.v > 0)
      : slide.v > 0;
    const held = landing();
    if (held === null || !same(held, slide) || held.after !== after || held.sub !== sub) {
      setLanding({ h: slide.h, v: slide.v, after, sub });
    }
  };

  const aimed = (event, slide, column) => {
    if (moving().length === 0 || moving().some((pick) => same(pick, slide))) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = event.altKey ? "copy" : "move";
    const box = event.currentTarget.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width;
    const down = (event.clientY - box.top) / box.height > 0.5;
    const target = across < 0.25
      ? { h: column[0].h, v: column[0].v, after: false, sub: false }
      : across > 0.75
      ? { h: column.at(-1).h, v: column.at(-1).v, after: true, sub: false }
      : { h: slide.h, v: slide.v, after: down, sub: slide.v > 0 || down };
    const held = landing();
    if (
      held === null || !same(held, target) || held.after !== target.after ||
      held.sub !== target.sub
    ) {
      setLanding(target);
    }
  };

  const trailed = (event, column) => {
    if (event.target !== event.currentTarget || moving().length === 0) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = event.altKey ? "copy" : "move";
    setLanding({ h: column.at(-1).h, v: column.at(-1).v, after: true, sub: true });
  };

  const drifted = (event) => {
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    const edge = 2 * rem();
    event.currentTarget.scrollLeft += event.clientX < box.left + edge
      ? -12
      : event.clientX > box.right - edge
      ? 12
      : 0;
    event.currentTarget.scrollTop += event.clientY < box.top + edge
      ? -12
      : event.clientY > box.bottom - edge
      ? 12
      : 0;
    if (!desk().grid || event.target !== event.currentTarget || moving().length === 0) return;
    const last = spans().at(-1).at(-1);
    setLanding({ h: last.h, v: last.v, after: true, sub: false });
  };

  const placed = (before, after, stay) => {
    if (after === before) return;
    const kept = after.some((held) => same(held, stay))
      ? stay
      : after[Math.min(before.findIndex((held) => same(held, stay)), after.length - 1)];
    const slide = addressed(after, kept);
    rewritten(whole, reordered(file().mime, whole.state.doc.toString(), after));
    faced(slide);
    post({ deck: "show", slide: { h: slide.h, v: slide.v } });
    remembered(slide);
    setSelected(
      selected()
        .filter((pick) => after.some((held) => same(held, pick)))
        .map((pick) => addressed(after, pick)),
    );
  };

  const landed = (event) => {
    event.preventDefault();
    const from = lifting();
    const onto = landing();
    setLifting(null);
    setLanding(null);
    if (from === null || onto === null || file() === undefined) return;
    const before = columned(outlined());
    placed(before, regrouped(before, from, onto), at());
  };

  const hoisted = (event, slide) => {
    const picks = selected().length > 1 && selected().some((pick) => same(pick, slide))
      ? selected()
      : slide.v === 0
      ? spans()[slide.h]
      : [slide];
    event.dataTransfer.setData("text/plain", address(slide));
    event.dataTransfer.effectAllowed = "copyMove";
    setLifting({ h: slide.h, v: slide.v });
    setMoving(picks.map((pick) => ({ h: pick.h, v: pick.v })));
  };

  const settled = (event) => {
    event.preventDefault();
    const picks = moving();
    const onto = landing();
    setLifting(null);
    setLanding(null);
    setMoving([]);
    if (picks.length === 0 || onto === null || file() === undefined) return;
    const before = columned(outlined());
    placed(before, gathered(before, picks, onto, event.altKey), at());
  };

  const grounded = () => {
    setLifting(null);
    setLanding(null);
    setMoving([]);
  };

  const chose = (event, slide) => {
    const base = selected().length === 0 ? [at()] : selected();
    if (apple ? event.metaKey : event.ctrlKey) {
      setSelected(
        base.some((pick) => same(pick, slide))
          ? base.filter((pick) => !same(pick, slide))
          : [...base, { h: slide.h, v: slide.v }],
      );
    } else if (event.shiftKey) {
      const order = columned(outlined());
      const from = order.findIndex((held) => same(held, at()));
      const to = order.findIndex((held) => same(held, slide));
      setSelected(
        order
          .slice(Math.min(from, to), Math.max(from, to) + 1)
          .map((held) => ({ h: held.h, v: held.v })),
      );
    } else {
      setSelected([]);
      go(slide);
    }
  };

  const beside = (slide, h) =>
    spans()[h] === undefined ? undefined : spans()[h][Math.min(slide.v, spans()[h].length - 1)];

  const neighbour = (slide, code) =>
    ({
      ArrowUp: spans()[slide.h][slide.v - 1],
      ArrowDown: spans()[slide.h][slide.v + 1],
      ArrowLeft: beside(slide, slide.h - 1),
      ArrowRight: beside(slide, slide.h + 1),
    })[code];

  const nudged = (slide, code) => {
    const column = spans()[slide.h];
    const before = spans()[slide.h - 1];
    const beyond = spans()[slide.h + 1];
    const head = slide.v === 0;
    const others = column.filter((held) => !same(held, slide));
    const onto = (held, after, sub) => ({ h: held.h, v: held.v, after, sub });
    return {
      ArrowUp: head || slide.v === 1 ? null : onto(column[slide.v - 1], false, true),
      ArrowDown: head || slide.v === column.length - 1
        ? null
        : onto(column[slide.v + 1], true, true),
      ArrowLeft: head
        ? before === undefined ? null : onto(before[0], false, false)
        : before === undefined
        ? onto(others[0], false, false)
        : onto(before.at(-1), true, true),
      ArrowRight: head
        ? beyond === undefined ? null : onto(beyond.at(-1), true, false)
        : beyond === undefined
        ? onto(others.at(-1), true, false)
        : onto(beyond.at(-1), true, true),
    }[code];
  };

  const focused = () =>
    queueMicrotask(() => {
      const tile = slidebox.querySelector('.thumb[aria-current="true"]');
      if (tile !== null) tile.focus();
    });

  const GRIDDED = {
    step: (slide, event) => {
      const next = neighbour(slide, event.code);
      if (next === undefined) return;
      setSelected([]);
      go(next);
      focused();
    },
    extend: (slide, event) => {
      const next = neighbour(slide, event.code);
      if (next === undefined) return;
      const base = selected().length === 0 ? [{ h: slide.h, v: slide.v }] : selected();
      setSelected(
        base.some((pick) => same(pick, next)) ? base : [...base, { h: next.h, v: next.v }],
      );
      go(next);
      focused();
    },
    nudge: (slide, event) => {
      const onto = nudged(slide, event.code);
      if (onto === null) return;
      const before = columned(outlined());
      const picks = slide.v === 0 ? spans()[slide.h] : [slide];
      placed(before, gathered(before, picks, onto, false), slide);
      focused();
    },
    all: () => setSelected(outlined().map((held) => ({ h: held.h, v: held.v }))),
    remove: (slide) => {
      const before = columned(outlined());
      const after = pruned(before, selected().length === 0 ? [slide] : selected());
      if (after.length === 0) return;
      placed(before, after, slide);
      setSelected([]);
      focused();
    },
    clear: () => setSelected([]),
    open: (slide) => turned({ h: slide.h, v: slide.v }),
  };

  const steered = (event, slide) => {
    const named = grid(event, apple);
    if (named === null || (named === "clear" && selected().length === 0)) return;
    event.preventDefault();
    event.stopPropagation();
    GRIDDED[named](slide, event);
  };

  const zoomed = (event) => {
    if (!desk().grid || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    const items = event.currentTarget;
    const box = items.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const left = items.scrollLeft;
    const top = items.scrollTop;
    const zoom = between(5, 60, desk().zoom * Math.exp(-event.deltaY / 200));
    const scale = zoom / desk().zoom;
    setDesked({ ...desk(), zoom });
    items.scrollLeft = (left + x) * scale - x;
    items.scrollTop = (top + y) * scale - y;
    clearTimeout(zooming);
    zooming = setTimeout(() => lay(desk()), 300);
  };

  const lifts = (slide) => {
    const held = lifting();
    return held !== null && (same(held, slide) || (slide.h === held.h && held.v === 0));
  };

  const lands = (slide) => (landing() !== null && same(landing(), slide) ? landing() : null);

  const nightly = () => {
    wearing = wearing === null ? worn(frame) : wearing;
    return wearing;
  };

  const attire = async (id, held) => {
    const wanted = looks.faces(held).filter((face) => looks.SERVED.includes(face));
    const named = wanted.join(",");
    if (!fonted.has(named)) fonted.set(named, inlined(wanted));
    return {
      faces: `${looks.imports(held)}\n${await fonted.get(named)}`,
      theme: `${THEMES[id]}\n${id === "night" ? await nightly() : ""}`,
      look: looks.dressed(held),
    };
  };

  const ACTS = {
    save: () => save({}),
    pull: () => {
      if (narrow()) lay({ ...desk(), tab: "files" });
      else if (!desk().sidebar || desk().overlay) lay({ ...desk(), sidebar: true, overlay: false });
      setTimeout(() => filterInput.focus());
    },
    source: () => phased("source"),
    rendered: () => phased("rendered"),
    present: () => phased("present"),
    next: () => {
      stepped = performance.now();
      tell("next");
    },
    previous: () => {
      stepped = performance.now();
      tell("prev");
    },
    up: () => {
      stepped = performance.now();
      tell("up");
    },
    down: () => {
      stepped = performance.now();
      tell("down");
    },
  };

  const HANDS = {
    save: () => enqueue(() => save({})),
    force: () => enqueue(() => save({ force: true })),
    revert: () => enqueue(revert),
    pull: () => enqueue(ACTS.pull),
  };

  const HEARD = {
    "deck/ready": () => setReady(true),
    "reveal/slidechanged": (state) => {
      const slide = { h: state.indexh, v: state.indexv };
      if (file() === undefined || same(slide, at())) return;
      if (writing() && performance.now() - stepped > 600) {
        return post({ deck: "show", slide: at() });
      }
      faced(slide);
      carried();
      remembered(slide);
    },
    "deck/picked": (state) => {
      go({ h: state.indexh, v: state.indexv });
      enqueue(() => phased("source"));
    },
    "deck/pressed": (state) => {
      if (state.code === "Escape" && showing()) return leave();
      const named = act(state, apple);
      if (named !== null) enqueue(ACTS[named]);
    },
    "deck/noted": (state) => setNoted(state),
    "deck/shots": (state) => setShots(state.slides),
    "deck/shot": (state) =>
      setShots(
        shots().map((column, h) =>
          h === state.h ? column.map((src, v) => (v === state.v ? state.src : src)) : column
        ),
      ),
  };

  const heard = (event) => {
    if (event.source !== frame.contentWindow || typeof event.data !== "string") return;
    const message = JSON.parse(event.data);
    const handle = HEARD[`${message.namespace}/${message.eventName}`];
    if (handle !== undefined) handle(message.state);
  };

  const keydown = (event) => {
    if (passed(event)) return;
    event.stopPropagation();
    if (event.key === "Escape" && gear()) return setGear(false);
    if (event.key === "Escape" && edging()) return setEdging(false);
    if (event.key === "Escape" && showing()) return leave();
    if (event.target.closest("input, select") !== null) return;
    const named = act(event, apple);
    if (named === null) return;
    event.preventDefault();
    enqueue(ACTS[named]);
  };

  const aside = (event) => {
    if (gear() && event.target.closest(".settings, .gear") === null) setGear(false);
    if (edging() && event.target.closest(".edges, .edger") === null) setEdging(false);
    if (dropping() && event.target.closest(".asking, .acts") === null) setDropping(null);
  };

  const regained = (event) => {
    if (root.getRootNode().activeElement !== null) return;
    if (event.target.closest("input, select") !== null) return;
    root.focus({ preventScroll: true });
  };

  const turned = (slide) => {
    go(slide);
    if (!narrow()) FOCUS[phase()]();
  };

  const FOCUS = {
    source: () => whole.focus(),
    rendered: () => strip.focus(),
    present: () => frame.focus(),
  };

  const measured = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < NARROW));

  onMount(() => {
    armed();
    whole = mounted(wholeHost, {
      kept: spared,
      hands: HANDS,
      typed,
      moved: wandered,
    });
    strip = mounted(stripHost, {
      kept: spared,
      hands: HANDS,
      typed: pieced,
    });
    globalThis.addEventListener("message", heard);
    stagebox.addEventListener("fullscreenchange", full);
    measured.observe(root);
    restock();
    if (deck().open === null) setTimeout(() => filterInput.focus());
  });

  createEffect(
    on(
      [pulled, based],
      ([id], previous) => {
        if (id === null) return replaced(whole, "");
        if (typing !== null) return;
        enqueue(async () => {
          await load();
          if (previous !== undefined && previous[0] === id) return;
          const length = whole.state.doc.length;
          whole.dispatch({
            selection: EditorSelection.single(
              Math.min(deck().caret.anchor, length),
              Math.min(deck().caret.head, length),
            ),
            annotations: remote,
          });
        });
      },
    ),
  );

  createEffect(
    on(
      drafted,
      (draft) => {
        if (typing !== null || file() === undefined) return;
        if (draft !== null && (own.includes(draft) || draft === whole.state.doc.toString())) return;
        enqueue(() => (typing === null ? load() : undefined));
      },
      { defer: true },
    ),
  );

  createEffect(
    on([text, type, ready], ([doc, held, live]) => {
      if (!live || held === null) return;
      clearTimeout(rendering);
      rendering = setTimeout(
        () => post({ deck: "render", slides: SLIDES[held](doc), at: at() }),
        200,
      );
    }),
  );

  createEffect(
    on([theme, () => JSON.stringify(look()), ready], ([id, held, live]) => {
      if (!live) return;
      clearTimeout(dressing);
      dressing = setTimeout(
        () => enqueue(async () => post({ deck: "dress", ...(await attire(id, JSON.parse(held))) })),
        60,
      );
    }),
  );

  createEffect(
    on(
      kept,
      () => {
        const slide = deck().slide;
        if (file() === undefined || same(slide, at())) return;
        if (sent !== null && same(slide, sent)) return;
        if (writing()) return;
        faced(slide);
        post({ deck: "show", slide: { h: slide.h, v: slide.v } });
        carried();
      },
      { defer: true },
    ),
  );

  createEffect(
    on(
      phase,
      (entered) => {
        if (file() !== undefined) cut();
        FOCUS[entered]();
      },
      { defer: true },
    ),
  );

  createEffect(
    on(
      () => deck().settings.numbers,
      (numbers) => {
        for (const held of [whole, strip]) counted(held, numbers);
      },
    ),
  );

  createEffect(
    on(
      () => deck().settings.wrap,
      (wrap) => {
        for (const held of [whole, strip]) fitted(held, wrap);
      },
    ),
  );

  createEffect(on(() => deck().stocked, restock, { defer: true }));

  createEffect(
    on(
      [() => deck().settings.autosave, () => deck().draft, moved, text],
      ([autosave, draft, stale]) => {
        clearTimeout(saving);
        if (!autosave || draft === null || stale) return;
        saving = setTimeout(() => enqueue(() => save({})), 2000);
      },
    ),
  );

  createEffect(
    on([shelf, pulled], ([held]) => {
      if (held === null) return;
      const path = file() === undefined ? "" : file().path;
      const chain = held.folders
        .filter((folder) => path.startsWith(`${folder.path}/`))
        .flatMap((folder) =>
          path
            .slice(folder.path.length + 1)
            .split("/")
            .slice(0, -1)
            .map((part, step, parts) => `${folder.path}/${parts.slice(0, step + 1).join("/")}`)
        );
      setOpened(new Set([...opened(), ...held.folders.map((folder) => folder.path), ...chain]));
    }),
  );

  createEffect(
    on([at, spans], () => {
      const current = dots.querySelector(".dot[aria-current=true]");
      if (current === null) return;
      const column = current.parentElement;
      dots.scrollLeft = column.offsetLeft + column.offsetWidth / 2 - dots.clientWidth / 2;
    }),
  );

  createEffect(
    on(showing, (live) => {
      if (!live) return;
      const started = Date.now();
      setClock(0);
      const ticking = setInterval(() => setClock(Math.floor((Date.now() - started) / 1000)), 1000);
      onCleanup(() => clearInterval(ticking));
    }),
  );

  onCleanup(() => {
    globalThis.removeEventListener("message", heard);
    stagebox.removeEventListener("fullscreenchange", full);
    measured.disconnect();
    for (const timer of [typing, turning, rendering, dressing, looking, saving]) clearTimeout(timer);
    clearTimeout(zooming);
    whole.destroy();
    strip.destroy();
  });

  const Card = (card) => (
    <span
      class="card"
      classList={{ titled: card.level === 1 }}
      style={{
        "--card-ground": appearance().background,
        "--card-ink": appearance().text,
        "--card-head": appearance().heading,
        "--card-accent": appearance().accent,
        "--card-heading": appearance().headingFont,
        "--card-body": appearance().bodyFont,
        "--card-weight": appearance().weight,
        "--card-case": appearance().case,
      }}>
      <span class="heading">{card.title}</span>
      <span class="line">{card.line}</span>
    </span>
  );

  const Dots = () => (
    <div ref={dots} class="dots" role="group" aria-label="go to slide">
      <For each={spans()}>
        {(column) => (
          <span class="column">
            <For each={column}>
              {(slide) => (
                <button
                  class="dot"
                  aria-label={`slide ${address(slide)}`}
                  title={`${address(slide)} ${slide.title}`}
                  aria-current={String(same(slide, at()))}
                  onClick={() => turned({ h: slide.h, v: slide.v })}>
                  <span class="kit-dot" classList={{ "is-running": same(slide, at()) }} />
                </button>
              )}
            </For>
          </span>
        )}
      </For>
    </div>
  );

  const Icon = (icon) => (
    <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d={icon.d} />
    </svg>
  );

  return (
    <div
      ref={root}
      class="deck kit"
      data-zone="1"
      tabindex="-1"
      data-phase={phase()}
      data-open={String(file() !== undefined)}
      classList={{ "is-narrow": narrow(), "is-showing": showing() }}
      on:keydown={keydown}
      on:pointerdown={aside}
      on:click={regained}>
      <header class="top">
        <span class="path">
          <span class="folder">{lying().folder}</span>
          <span class="name">{lying().name}</span>
          <Show when={deck().draft !== null}>
            <span class="kit-dot is-needs" title={`unsaved (${hint("save", apple)})`} />
          </Show>
        </span>
        <span class="gap" />
        <div class="kit-choice panes" role="group" aria-label="panes">
          <For each={PANES}>
            {([pane, name]) => (
              <button
                aria-pressed={String(desk()[pane])}
                onClick={() => lay({ ...desk(), [pane]: !desk()[pane] })}>
                {name}
              </button>
            )}
          </For>
        </div>
        <button
          class="tb gear"
          aria-label="settings"
          title="settings"
          aria-pressed={String(gear())}
          onClick={() => setGear(!gear())}>
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
            <path d="M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
          </svg>
        </button>
        <button class="tb" aria-label="present" title="present" onClick={show}>
          <Icon d="M8 5l11 7-11 7z" />
        </button>
      </header>
      <div
        ref={body}
        class="body"
        style={{
          "grid-template-columns": laid().widths,
          "grid-template-rows": laid().heights,
          "grid-template-areas": laid().template,
        }}>
        <nav
          ref={rail}
          class="rail"
          aria-label="decks and slides"
          data-on={String(holds("rail"))}>
          <section
            class="files"
            aria-label="files"
            data-on={String(
              narrow() ? desk().tab === "files" : !desk().overlay,
            )}
            style={{
              flex: desk().shelf === null ? "1 1 0" : `0 0 ${desk().shelf * 100}%`,
            }}>
            <label class="kit-field filter">
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6" />
                <path d="M20 20l-4.5-4.5" />
              </svg>
              <input
                ref={filterInput}
                aria-label="filter"
                title={`pull a deck (${hint("pull", apple)})`}
                placeholder="filter · name.md · ~/folder"
                value={query()}
                onInput={(event) => {
                  setQuery(event.currentTarget.value);
                  setChosen(null);
                }}
                on:keydown={sought}
              />
            </label>
            <div class="label">
              <span class="kit-label">folders</span>
              <button
                class="tb small"
                aria-label="link folder"
                title="link folder"
                onClick={() => linking(filterInput)}>
                <Icon d="M12 5v14M5 12h14" />
              </button>
            </div>
            <div class="items">
              <For each={items()}>
                {(item) => (
                  <>
                    <button
                      class="item"
                      data-kind={item.kind}
                      aria-expanded={item.kind === "folder" ? String(item.open) : undefined}
                      aria-current={String(item.current === true)}
                      classList={{
                        chosen: item.key === chosen(),
                        held: dragging() === item.key,
                        over: over() === item.key,
                      }}
                      style={{ "--depth": item.depth }}
                      draggable={String(!item.top)}
                      on:dragstart={(event) => grabbed(event, item)}
                      on:dragover={(event) => hovering(event, item)}
                      on:drop={(event) => released(event, item)}
                      on:dragend={() => {
                        setDragging(null);
                        setOver(null);
                      }}
                      onClick={() => (item.kind === "folder" ? folded(item) : picked(item))}>
                      <span class="caret">
                        {item.kind === "folder" ? (item.open ? "▾" : "▸") : ""}
                      </span>
                      <span class="glyph">
                        <Icon
                          d={item.kind === "folder"
                            ? "M3 6h6l2 2h10v11H3z"
                            : "M6 3h8l4 4v14H6zM14 3v4h4"}
                        />
                      </span>
                      <span class="named">
                        {item.label}
                        <Show when={item.needs === true}>
                          <span class="kit-dot is-needs" />
                        </Show>
                        <Show when={item.live === true}>
                          <span class="kit-dot is-running" />
                        </Show>
                      </span>
                      <span class="acts">
                        <Show when={item.kind === "folder"}>
                          <span
                            class="tb small add"
                            role="button"
                            aria-label="new deck here"
                            title="new deck here"
                            onClick={(event) => {
                              event.stopPropagation();
                              setNaming(item.key);
                            }}>
                            <Icon d="M12 5v14M5 12h14" />
                          </span>
                        </Show>
                        <Show when={item.kind === "deck"}>
                          <span
                            class="tb small rename"
                            role="button"
                            aria-label="rename"
                            title="rename"
                            onClick={(event) => {
                              event.stopPropagation();
                              setNaming(item.key);
                            }}>
                            <Icon d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />
                          </span>
                          <span
                            class="tb small delete"
                            role="button"
                            aria-label="delete"
                            title="delete"
                            onClick={(event) => {
                              event.stopPropagation();
                              setDropping(item.key);
                            }}>
                            <Icon d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />
                          </span>
                        </Show>
                      </span>
                      <span class="meta">{item.meta}</span>
                    </button>
                    <Show when={naming() === item.key}>
                      <label
                        class="item naming"
                        style={{ "--depth": item.kind === "folder" ? item.depth + 1 : item.depth }}>
                        <span class="caret" />
                        <span class="glyph">
                          <Icon d="M6 3h8l4 4v14H6zM14 3v4h4" />
                        </span>
                        <input
                          ref={(input) => setTimeout(() => input.focus())}
                          aria-label="deck name"
                          placeholder="name.md"
                          value={item.kind === "deck" ? item.label : ""}
                          on:keydown={(event) => titled(event, item)}
                          onBlur={() => setNaming(null)}
                        />
                      </label>
                    </Show>
                    <Show when={dropping() === item.key}>
                      <div class="item asking" style={{ "--depth": item.depth }}>
                        <span class="caret" />
                        <span class="glyph">
                          <Icon d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />
                        </span>
                        <span class="named">{`delete ${item.label}?`}</span>
                        <span class="kit-choice">
                          <button onClick={() => dropped(item)}>delete</button>
                          <button onClick={() => setDropping(null)}>keep</button>
                        </span>
                      </div>
                    </Show>
                  </>
                )}
              </For>
              <For each={offers()}>
                {(item) => (
                  <button
                    class="item"
                    data-kind={item.kind}
                    classList={{ chosen: item.key === chosen() }}
                    style={{ "--depth": 0 }}
                    onClick={() => picked(item)}>
                    <span class="caret" />
                    <span class="glyph">
                      <Icon d="M12 5v14M5 12h14" />
                    </span>
                    <span class="named">{item.label}</span>
                    <span class="meta" />
                  </button>
                )}
              </For>
            </div>
          </section>
          <div
            class="hair y"
            role="separator"
            aria-label="files and outline"
            aria-orientation="horizontal"
            data-on={String(!narrow() && !desk().overlay)}
            {...hair("shelf")}
          />
          <section
            class="outline"
            aria-label="outline"
            data-on={String(!narrow() || desk().tab === "outline")}>
            <div class="label">
              <span class="kit-label">outline</span>
              <span class="named">
                <Show when={desk().grid}>
                  <input
                    class="zoom"
                    type="range"
                    min="5"
                    max="60"
                    step="0.25"
                    aria-label="zoom"
                    title={`zoom (${apple ? "⌘" : "Ctrl"} scroll · double click resets)`}
                    value={desk().zoom}
                    on:input={(event) =>
                      setDesked({ ...desk(), zoom: Number(event.currentTarget.value) })}
                    on:change={() => lay(desk())}
                    on:dblclick={() => lay({ ...desk(), zoom: 8.5 })}
                  />
                </Show>
                <button
                  class="tb small"
                  aria-label="show hidden slides"
                  title="show hidden slides"
                  aria-pressed={String(desk().hidden)}
                  onClick={() => lay({ ...desk(), hidden: !desk().hidden })}>
                  <Icon
                    d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z"
                  />
                </button>
                <button
                  class="tb small"
                  aria-label="outline over folders"
                  title="outline over folders"
                  aria-pressed={String(desk().overlay)}
                  onClick={() => lay({ ...desk(), overlay: !desk().overlay })}>
                  <Icon d="M5 4h14M12 20V9M7 14l5-5 5 5" />
                </button>
                <button
                  class="tb small"
                  aria-label="outline as grid"
                  title="outline as grid"
                  aria-pressed={String(desk().grid)}
                  onClick={() => lay({ ...desk(), grid: !desk().grid })}>
                  <Icon d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
                </button>
              </span>
            </div>
            <div
              ref={slidebox}
              class="items"
              classList={{ gridded: desk().grid, unhidden: desk().hidden }}
              style={{ "--lane": `${desk().zoom}rem` }}
              on:dragover={drifted}
              on:wheel={zoomed}
              on:drop={(event) => (desk().grid ? settled(event) : landed(event))}>
              <Show
                when={desk().grid}
                fallback={
                  <For each={outlined()}>
                    {(slide, position) => (
                      <button
                        class="item slide"
                        draggable="true"
                        aria-current={String(same(slide, at()))}
                        classList={{
                          under: slide.v > 0,
                          held: lifts(slide),
                          skipped: slide.hidden,
                        }}
                        data-lands={lands(slide) === null
                          ? undefined
                          : lands(slide).after
                          ? "after"
                          : "before"}
                        data-sub={lands(slide) === null ? undefined : String(lands(slide).sub)}
                        on:dragstart={(event) => raised(event, slide)}
                        on:dragover={(event) => hovered(event, slide, position())}
                        on:dragend={() => {
                          setLifting(null);
                          setLanding(null);
                        }}
                        onClick={() => turned({ h: slide.h, v: slide.v })}>
                        <span class="number">{address(slide)}</span>
                        <span class="named">{slide.title}</span>
                      </button>
                    )}
                  </For>
                }>
                <Index each={spans()}>
                  {(column, h) => (
                    <div class="lane" on:dragover={(event) => trailed(event, column())}>
                      <Index each={column()}>
                        {(slide, v) => (
                          <button
                            class="thumb"
                            draggable="true"
                            aria-current={String(same(slide(), at()))}
                            classList={{
                              held: moving().some((pick) => same(pick, slide())),
                              selected: selected().some((pick) => same(pick, slide())),
                              skipped: slide().hidden,
                            }}
                            data-count={moving().length > 1 && lifting() !== null &&
                                same(lifting(), slide())
                              ? String(moving().length)
                              : undefined}
                            data-lands={lands(slide()) === null
                              ? undefined
                              : lands(slide()).after
                              ? "after"
                              : "before"}
                            data-sub={lands(slide()) === null
                              ? undefined
                              : String(lands(slide()).sub)}
                            on:dragstart={(event) => hoisted(event, slide())}
                            on:dragover={(event) => aimed(event, slide(), column())}
                            on:dragend={grounded}
                            on:keydown={(event) => steered(event, slide())}
                            on:dblclick={() => turned({ h: slide().h, v: slide().v })}
                            onClick={(event) => chose(event, slide())}>
                            <span class="number">{address(slide())}</span>
                            <Show
                              when={shots()[h] !== undefined && typeof shots()[h][v] === "string"}
                              fallback={
                                <Card
                                  title={slide().title}
                                  line={slide().line}
                                  level={slide().level}
                                />
                              }>
                              <img
                                class="still"
                                src={shots()[h][v]}
                                alt={`slide ${address(slide())}`}
                                draggable="false"
                              />
                            </Show>
                          </button>
                        )}
                      </Index>
                    </div>
                  )}
                </Index>
              </Show>
            </div>
          </section>
        </nav>
        <div
          class="hair railing"
          role="separator"
          aria-label="rail width"
          data-on={String(holds("railing"))}
          {...hair("rail")}
        />
        <section
          ref={wholeHost}
          class="source"
          aria-label="source"
          data-on={String(holds("source"))}
        />
        <div
          class="hair splitting strong"
          role="separator"
          aria-label="source and slides"
          data-on={String(holds("splitting"))}
          {...hair("split")}
        />
        <section
          ref={stagebox}
          class="stagebox"
          aria-label="slides"
          data-on={String(holds("stage"))}
          style={{ "--ground": appearance().background }}>
          <div class="toolbar" role="toolbar" aria-label="slides">
            <span class="where">{file() === undefined ? "" : address(at())}</span>
            <span class="gap" />
            <button
              class="tb"
              aria-label="previous slide"
              title={`previous slide (${hint("previous", apple)})`}
              onClick={() => enqueue(ACTS.previous)}>
              <Icon d="M15 6l-6 6 6 6" />
            </button>
            <button
              class="tb"
              aria-label="next slide"
              title={`next slide (${hint("next", apple)})`}
              onClick={() => enqueue(ACTS.next)}>
              <Icon d="M9 6l6 6-6 6" />
            </button>
            <button
              class="tb"
              aria-label="slide above"
              title="slide above"
              onClick={() => enqueue(ACTS.up)}>
              <Icon d="M6 15l6-6 6 6" />
            </button>
            <button
              class="tb"
              aria-label="slide below"
              title="slide below"
              onClick={() => enqueue(ACTS.down)}>
              <Icon d="M6 9l6 6 6-6" />
            </button>
            <button class="tb" aria-label="fullscreen" title="fullscreen" onClick={show}>
              <Icon d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </button>
          </div>
          <div class="frame">
            <div class="fit">
              <iframe
                ref={frame}
                srcdoc={page}
                sandbox="allow-scripts"
                allow="fullscreen"
                title="the deck"
              />
            </div>
          </div>
          <div class="map">
            <Dots />
          </div>
          <div class="hud" aria-hidden={String(!showing())}>
            <button class="pill leave" title="leave (Esc)" onClick={leave}>
              <Icon d="M6 6l12 12M18 6L6 18" />
              leave
            </button>
            <span class="pill where">
              <button
                class="tb"
                aria-label="previous slide"
                title={`previous slide (${hint("previous", apple)})`}
                onClick={() => enqueue(ACTS.previous)}>
                <Icon d="M15 6l-6 6 6 6" />
              </button>
              {address(at())}
              <span class="muted">{`/ ${outlined().length}`}</span>
              <button
                class="tb"
                aria-label="next slide"
                title={`next slide (${hint("next", apple)})`}
                onClick={() => enqueue(ACTS.next)}>
                <Icon d="M9 6l6 6-6 6" />
              </button>
              <span class="muted clock">{clocked(clock())}</span>
            </span>
            <Show when={noted().notes !== ""}>
              <span class="pill notes">
                <span class="muted">notes</span>
                {noted().notes}
              </span>
            </Show>
            <Show when={coming()}>
              {(next) => (
                <button
                  class="coming"
                  title={`next slide (${hint("next", apple)})`}
                  onClick={() => enqueue(ACTS.next)}>
                  <span class="pill small">{`next · ${address(next())}`}</span>
                  <Card title={next().title} line={next().line} level={next().level} />
                </button>
              )}
            </Show>
            <div class="progress" aria-hidden="true">
              <i style={{ width: `${progress() * 100}%` }} />
            </div>
          </div>
        </section>
        <div
          class="hair staging"
          classList={{ y: stacked() }}
          role="separator"
          aria-label="slides and text"
          aria-orientation={stacked() ? "horizontal" : "vertical"}
          data-on={String(holds("staging"))}
          {...hair("stage")}
        />
        <section
          ref={stripbox}
          class="strip"
          aria-label="slide text"
          data-on={String(holds("strip"))}>
          <div class="toolbar" role="toolbar" aria-label="slide text">
            <span class="gap" />
            <button
              class="tb edger"
              aria-label="text side"
              title={`text on the ${desk().edge}`}
              aria-pressed={String(edging())}
              onClick={() => setEdging(!edging())}>
              <Icon d={EDGES[desk().edge]} />
            </button>
          </div>
          <Show when={edging()}>
            <div class="edges" role="group" aria-label="text side">
              <For each={Object.entries(EDGES)}>
                {([edge, d]) => (
                  <button
                    class="tb"
                    aria-label={edge}
                    title={`text on the ${edge}`}
                    aria-pressed={String(desk().edge === edge)}
                    onClick={() => {
                      setEdging(false);
                      lay({ ...desk(), edge });
                    }}>
                    <Icon d={d} />
                  </button>
                )}
              </For>
            </div>
          </Show>
          <div ref={stripHost} class="sheet" />
        </section>
        <div
          class="hair asiding"
          role="separator"
          aria-label="theme width"
          data-on={String(holds("asiding"))}
          {...hair("aside")}
        />
        <aside class="looks" aria-label="theme" data-on={String(holds("aside"))}>
          <div class="label">
            <span class="named">
              <span class="kit-label">theme</span>
              <span class="worn">{theme()}</span>
            </span>
            <span class="named">
              <Show when={Object.keys(look()).length > 0}>
                <button class="reset" onClick={() => dress({})}>reset</button>
              </Show>
              <button
                class="tb small"
                aria-label="close theme pane"
                title="close theme pane"
                onClick={() => lay({ ...desk(), theme: false })}>
                <Icon d="M6 6l12 12M18 6L6 18" />
              </button>
            </span>
          </div>
          <div class="tiles" role="radiogroup" aria-label="themes">
            <For each={tiles()}>
              {(tile) => (
                <button
                  class="tile"
                  role="radio"
                  aria-checked={String(tile.id === theme())}
                  aria-label={tile.id}
                  title={tile.id}
                  onClick={() => enqueue(() => themed(tile.id))}>
                  <span class="sample" style={{ background: tile.background }}>
                    <span
                      style={{
                        "font-family": tile.headingFont,
                        "font-weight": tile.weight,
                        color: tile.heading,
                      }}>
                      Aa
                    </span>
                  </span>
                  <span class="name">{tile.id}</span>
                </button>
              )}
            </For>
          </div>
          <div
            class="specimen"
            aria-label="preview"
            style={{
              background: appearance().background,
              color: appearance().text,
              "font-family": appearance().bodyFont,
            }}>
            <span
              class="heading"
              style={{
                "font-family": appearance().headingFont,
                "font-weight": appearance().weight,
                "text-transform": appearance().case,
                color: appearance().heading,
              }}>
              Heading
            </span>
            <span class="prose">
              {"Body text with "}
              <span style={{ background: appearance().selection, color: appearance().background }}>
                a selection
              </span>
              {" and "}
              <span style={{ color: appearance().link, "text-decoration": "underline" }}>
                a link
              </span>
            </span>
            <span class="bullet">
              <span style={{ color: appearance().accent }}>•</span>
              a list item
            </span>
            <span
              class="code"
              style={{
                "font-family": appearance().codeFont,
                background: appearance().ground,
                color: appearance().code,
                outline: `1px solid ${appearance().accent}`,
              }}>
              inline code
            </span>
          </div>
          <div class="group">
            <span class="kit-label">colours</span>
            <For each={looks.SWATCHES}>
              {([swatch, name]) => (
                <label class="swatch">
                  {name}
                  <span class="value">{appearance()[swatch]}</span>
                  <input
                    type="color"
                    aria-label={name}
                    value={appearance()[swatch]}
                    onInput={(event) => dress({ ...look(), [swatch]: event.currentTarget.value })}
                  />
                </label>
              )}
            </For>
          </div>
          <div class="group">
            <span class="kit-label">type</span>
            <For each={looks.FACED}>
              {([face, name]) => (
                <label class="face">
                  {name}
                  <select
                    class="sel"
                    onChange={(event) => typeset(face, event.currentTarget.value)}>
                    <option value="" selected={!(face in look())}>theme</option>
                    <For each={face === "codeFace" ? schematics.CODES : schematics.FACES}>
                      {(option) => (
                        <option value={option} selected={look()[face] === option}>{option}</option>
                      )}
                    </For>
                  </select>
                </label>
              )}
            </For>
            <div class="knob">
              weight
              <div class="kit-choice" role="group" aria-label="heading weight">
                <For each={schematics.WEIGHTS}>
                  {(weight) => (
                    <button
                      aria-pressed={String(appearance().weight === weight)}
                      onClick={() => dress({ ...look(), weight })}>
                      {weight}
                    </button>
                  )}
                </For>
              </div>
            </div>
            <div class="knob">
              case
              <div class="kit-choice" role="group" aria-label="heading case">
                <For each={[["none", "Aa"], ["uppercase", "AA"]]}>
                  {([lettering, name]) => (
                    <button
                      aria-pressed={String(appearance().case === lettering)}
                      onClick={() => dress({ ...look(), case: lettering })}>
                      {name}
                    </button>
                  )}
                </For>
              </div>
            </div>
          </div>
        </aside>
        <p class="empty">pick a deck from the folders, or type a name.md into the filter</p>
      </div>
      <Show when={moved() || notice() !== null}>
        <div class="notice" role="status">
          <span class="said" onClick={() => setNotice(null)}>{notice()}</span>
          <Show when={moved()}>
            <span class="kit-choice">
              <button onClick={() => enqueue(revert)}>take the disk :e!</button>
              <button onClick={() => enqueue(() => save({ force: true }))}>overwrite :w!</button>
            </span>
          </Show>
        </div>
      </Show>
      <Show when={gear()}>
        <section class="settings" aria-label="settings">
          <span class="kit-label">settings</span>
          <button
            class="opt"
            aria-pressed={String(deck().settings.numbers)}
            onClick={() => tune({ ...deck().settings, numbers: !deck().settings.numbers })}>
            <span>line numbers</span>
            <span class="sw" aria-hidden="true" />
          </button>
          <button
            class="opt"
            aria-pressed={String(deck().settings.autosave)}
            onClick={() => tune({ ...deck().settings, autosave: !deck().settings.autosave })}>
            <span>autosave</span>
            <span class="sw" aria-hidden="true" />
          </button>
          <button
            class="opt"
            aria-pressed={String(deck().settings.wrap)}
            onClick={() => tune({ ...deck().settings, wrap: !deck().settings.wrap })}>
            <span>wrap lines</span>
            <span class="sw" aria-hidden="true" />
          </button>
        </section>
      </Show>
      <nav class="tabs" aria-label="panes">
        <For each={TABS}>
          {([tab, d]) => (
            <button
              aria-pressed={String(desk().tab === tab)}
              onClick={() => lay({ ...desk(), tab })}>
              <Icon d={d} />
              {tab}
            </button>
          )}
        </For>
      </nav>
    </div>
  );
};

export default (element, props) => {
  const shadow =
    element.shadowRoot === null ? element.attachShadow({ mode: "open" }) : element.shadowRoot;
  const style = document.createElement("style");
  style.textContent = styles;
  shadow.append(style);
  const dispose = render(() => <Deck {...props} />, shadow);
  return { destroy: dispose };
};
