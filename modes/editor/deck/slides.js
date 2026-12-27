import { mime } from "@vivalence/typology";

export const SEPARATORS = {
  horizontal: "^\\r?\\n---\\r?\\n$",
  vertical: "^\\r?\\n--\\r?\\n$",
  notes: "^notes?:",
};

export function* cut(text) {
  let slide = { h: 0, v: 0, from: 0 };
  const separators = new RegExp(`${SEPARATORS.horizontal}|${SEPARATORS.vertical}`, "gm");
  for (const found of text.matchAll(separators)) {
    yield { ...slide, to: found.index };
    const from = found.index + found[0].length;
    slide = found[0].trim() === "--"
      ? { h: slide.h, v: slide.v + 1, from }
      : { h: slide.h + 1, v: 0, from };
  }
  yield { ...slide, to: text.length };
}

export function* sections(text) {
  const open = [];
  let h = -1;
  let v = 0;
  for (const tag of text.matchAll(/<section\b[^>]*>|<\/section>/gi)) {
    if (!tag[0].startsWith("</")) {
      if (open.length === 0) {
        h += 1;
        v = 0;
      }
      if (open.length === 1) open[0].nested = true;
      open.push({ from: tag.index, nested: false });
      continue;
    }
    const closed = open.pop();
    if (closed === undefined) continue;
    const to = tag.index + tag[0].length;
    if (open.length === 1) yield { h, v: v++, from: closed.from, to };
    if (open.length === 0 && !closed.nested) yield { h, v: 0, from: closed.from, to };
  }
  if (h === -1) yield { h: 0, v: 0, from: 0, to: text.length };
}

export const RANGES = {
  [mime.markdown]: cut,
  [mime.html]: sections,
};

export const ranges = (type, text) => [...RANGES[type](text)];

export const HIDDEN = {
  [mime.markdown]: /<!--\s*\.slide:[^>]*\bdata-visibility="hidden"[^>]*-->/,
  [mime.html]: /^\s*<section\b[^>]*\bdata-visibility="hidden"/,
};

export const spliced = (text, slide, source) =>
  `${text.slice(0, slide.from)}${source}${text.slice(slide.to)}`;

export const FRAMES = {
  [mime.markdown]: (slide, source) => `${slide.from === 0 ? "" : "\n"}${source.trim()}\n`,
  [mime.html]: (slide, source) => source.trim(),
};

export const framed = (type, slide, source) => FRAMES[type](slide, source);

export const replaced = (type, text, slide, source) =>
  spliced(text, slide, framed(type, slide, source));

export const located = (type, text, offset) => {
  const all = ranges(type, text);
  return all.findLast((slide) => slide.from <= offset) ?? all[0];
};

export const reached = (type, text, at) =>
  ranges(type, text).find((slide) => same(slide, at));

export const same = (left, right) => left.h === right.h && left.v === right.v;

export const address = (slide) => `${slide.h + 1}.${slide.v + 1}`;

export const parsed = (at) => {
  const [h, v = "1"] = at.split(".");
  return { h: Number(h) - 1, v: Number(v) - 1 };
};

export const outline = (type, text) =>
  ranges(type, text).map((slide) => {
    const body = text
      .slice(slide.from, slide.to)
      .replace(/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, "");
    const said = body
      .replace(/<[^>]*>/g, " ")
      .split("\n")
      .map((held) => held.replace(/^\s*#+\s*/, "").trim())
      .filter((held) => held !== "");
    const heading = body.match(/^\s*(#{1,6})\s|<h([1-6])\b/im);
    const rest = said.slice(1);
    const noted = rest.findIndex((held) => /^notes?:/i.test(held));
    const shown = noted === -1 ? rest : rest.slice(0, noted);
    const second = shown.find((held) => !held.startsWith("```")) ?? "";
    return {
      ...slide,
      title: said.length === 0 ? "(blank)" : said[0].slice(0, 72),
      hidden: HIDDEN[type].test(text.slice(slide.from, slide.to)),
      line: second.replace(/^([-*+]|\d+\.)\s+/, "").replaceAll(/[*_`]/g, "").slice(0, 96),
      level: heading === null
        ? 0
        : heading[1] === undefined
        ? Number(heading[2])
        : heading[1].length,
    };
  });

export const columned = (all) =>
  all.map((slide, index) => ({ ...slide, sub: index > 0 && slide.v > 0 }));

export const regrouped = (order, from, onto) => {
  const start = order.findIndex((held) => same(held, from));
  const column = order.slice(start + 1).findIndex((held) => !held.sub);
  const width = order[start].sub ? 1 : column === -1 ? order.length - start : column + 1;
  const group = order.slice(start, start + width);
  if (group.some((held) => same(held, onto))) return order;
  const rest = [...order.slice(0, start), ...order.slice(start + width)];
  const at = rest.findIndex((held) => same(held, onto)) + (onto.after ? 1 : 0);
  const moved = group.map((held, index) => ({
    ...held,
    sub: index === 0 ? onto.sub && at > 0 : held.sub || onto.sub,
  }));
  const next = [...rest.slice(0, at), ...moved, ...rest.slice(at)];
  return next.map((held, index) => ({ ...held, sub: index > 0 && held.sub }));
};

export const pruned = (order, gone) => {
  const kept = order.filter((held) => !gone.some((pick) => same(pick, held)));
  return kept.map((held, index) => ({
    ...held,
    sub: index > 0 && held.sub && kept[index - 1].h === held.h,
  }));
};

export const gathered = (order, picked, onto, copied) => {
  const taken = order.filter((held) => picked.some((pick) => same(pick, held)));
  if (!copied && taken.some((held) => same(held, onto))) return order;
  const rest = copied ? order : pruned(order, taken);
  const at = rest.findIndex((held) => same(held, onto)) + (onto.after ? 1 : 0);
  const moved = taken.map((held, index) => ({
    ...held,
    sub: index === 0 ? onto.sub && at > 0 : onto.sub || taken[index - 1].h === held.h,
  }));
  const next = [...rest.slice(0, at), ...moved, ...rest.slice(at)];
  return next.map((held, index) => ({ ...held, sub: index > 0 && held.sub }));
};

export const grouped = (order) =>
  order.reduce(
    (held, slide) =>
      slide.sub ? [...held.slice(0, -1), [...held.at(-1), slide]] : [...held, [slide]],
    [],
  );

export const BODIES = {
  [mime.markdown]: (text, all, order) =>
    order
      .map((held, index) => {
        const slide = all.find((candidate) => same(candidate, held));
        const body = text.slice(slide.from, slide.to).replace(/^\n+|\n+$/g, "");
        return index === 0 ? body : `\n\n${held.sub ? "--" : "---"}\n\n${body}`;
      })
      .join("") + "\n",
  [mime.html]: (text, all, order) => {
    const first = text.search(/<section\b/i);
    const last = text.lastIndexOf("</section>") + "</section>".length;
    const body = (held) => {
      const slide = all.find((candidate) => same(candidate, held));
      return text.slice(slide.from, slide.to);
    };
    const drawn = grouped(order).map((column) =>
      column.length === 1
        ? body(column[0])
        : `<section>\n${column.map((held) => `  ${body(held)}`).join("\n")}\n</section>`
    );
    return `${text.slice(0, first)}${drawn.join("\n")}${text.slice(last)}`;
  },
};

export const reordered = (type, text, order) => BODIES[type](text, ranges(type, text), order);

export const addressed = (order, held) => {
  const index = order.findIndex((candidate) => same(candidate, held));
  const h = order.slice(0, index + 1).filter((candidate) => !candidate.sub).length - 1;
  const top = order.slice(0, index + 1).findLastIndex((candidate) => !candidate.sub);
  return { h, v: index - top };
};

export const JOINTS = {
  [mime.markdown]: (head, vertical) =>
    `${head.endsWith("\n") ? "" : "\n"}\n${vertical ? "--" : "---"}\n\n`,
  [mime.html]: (head, vertical) => {
    if (vertical) {
      throw new Error("an html deck nests its vertical slides: /edit the parent <section> whole");
    }
    return "\n";
  },
};

export const inserted = (type, text, slide, source, vertical) =>
  `${text.slice(0, slide.to)}${JOINTS[type](text.slice(0, slide.to), vertical)}` +
  `${source.trim()}\n${text.slice(slide.to)}`;

export const CUTS = {
  [mime.markdown]: (text, slide, previous, next) =>
    next !== undefined && (next.h === slide.h || previous === undefined)
      ? `${text.slice(0, slide.from)}${text.slice(next.from)}`
      : `${text.slice(0, previous.to)}${text.slice(slide.to)}`,
  [mime.html]: (text, slide) => `${text.slice(0, slide.from)}${text.slice(slide.to)}`,
};

export const removed = (type, text, slide) => {
  const all = ranges(type, text);
  if (all.length === 1) throw new Error("a deck keeps one slide");
  const index = all.findIndex((held) => same(held, slide));
  return CUTS[type](text, slide, all[index - 1], all[index + 1]);
};
