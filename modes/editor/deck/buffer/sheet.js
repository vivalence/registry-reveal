import {
  Compartment,
  EditorState,
  Facet,
  Prec,
  StateEffect,
  StateField,
  Transaction,
} from "npm:@codemirror/state@6.7.6";
import {
  Decoration,
  drawSelection,
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers,
} from "npm:@codemirror/view@6.43.15";
import {
  defaultKeymap,
  history,
  historyKeymap,
  toggleComment,
} from "npm:@codemirror/commands@6.11.1";
import {
  defineLanguageFacet,
  HighlightStyle,
  Language,
  syntaxHighlighting,
} from "npm:@codemirror/language@6.13.1";
import { tags } from "npm:@lezer/highlight@1.2.5";
import { GFM, parseCode, parser } from "npm:@lezer/markdown@1.8.1";
import { parser as javascript } from "npm:@lezer/javascript@1.5.6";
import { parser as json } from "npm:@lezer/json@1.0.3";
import { Vim, vim } from "npm:@replit/codemirror-vim@6.4.0";
import { mime } from "@vivalence/typology";

export const STYLE = HighlightStyle.define([
  { tag: tags.heading1, color: "var(--text-strong)", fontWeight: "700" },
  { tag: [tags.heading2, tags.heading3], color: "var(--text-strong)", fontWeight: "600" },
  { tag: [tags.heading4, tags.heading5, tags.heading6], color: "var(--text-strong)" },
  { tag: tags.contentSeparator, color: "var(--signal-caution)", fontWeight: "700" },
  { tag: tags.processingInstruction, color: "var(--text-light)" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strong, fontWeight: "700" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  { tag: [tags.link, tags.url], color: "var(--signal-primary)" },
  { tag: tags.monospace, color: "var(--signal-positive)" },
  { tag: tags.quote, color: "var(--text-muted)", fontStyle: "italic" },
  { tag: [tags.comment, tags.meta], color: "var(--text-muted)" },
  { tag: tags.keyword, color: "var(--signal-primary)" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "var(--signal-positive)" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--signal-caution)" },
  {
    tag: [tags.definition(tags.variableName), tags.function(tags.variableName)],
    color: "var(--text-strong)",
  },
  { tag: [tags.typeName, tags.className, tags.namespace], color: "var(--signal-caution)" },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: "var(--text-light)" },
  { tag: [tags.invalid], color: "var(--signal-negative)" },
]);

export const THEME = EditorView.theme({
  "&": { height: "100%", color: "var(--text-ink)", backgroundColor: "var(--plane)" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "inherit", lineHeight: "1.55" },
  ".cm-content": { caretColor: "var(--control-field-caret)", padding: "0.5rem 0" },
  ".cm-line": { padding: "0 0.5rem 0 0.875rem" },
  ".cm-cursor": { borderLeftColor: "var(--control-field-caret)" },
  ".cm-fat-cursor": { background: "var(--signal-primary)", color: "var(--plane)" },
  "&:not(.cm-focused) .cm-fat-cursor": {
    background: "none",
    outline: "1px solid var(--signal-primary)",
  },
  ".cm-gutters": {
    backgroundColor: "var(--plane-sunk)",
    color: "var(--text-muted)",
    border: "none",
  },
  ".cm-activeLine": { backgroundColor: "var(--plane-lift)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
    backgroundColor: "var(--signal-primary-tint)",
  },
  ".cm-slide": { boxShadow: "inset 2px 0 0 var(--signal-primary)" },
  ".cm-panels": {
    backgroundColor: "var(--plane-sunk)",
    color: "var(--text-ink)",
    borderTop: "1px solid var(--divider)",
  },
  ".cm-panels input": { font: "inherit", color: "inherit", background: "none", outline: "none" },
});

export const FENCES = new Map([
  ["js", javascript],
  ["json", json],
]);

export const GRAMMARS = {
  [mime.markdown]: [
    new Language(
      defineLanguageFacet(),
      parser.configure([GFM, parseCode({ codeParser: (info) => FENCES.get(info) })]),
      [],
      "markdown",
    ),
  ],
  [mime.html]: [],
};

export const grammar = new Compartment();

export const numbered = new Compartment();

export const wrapped = new Compartment();

export const COMMENT = { commentTokens: { block: { open: "<!--", close: "-->" } } };

export const hands = Facet.define({ combine: (values) => values[0] });

export const shown = StateEffect.define();

export const SLIDE = StateField.define({
  create: () => Decoration.none,
  update: (held, transaction) => {
    const effect = transaction.effects.find((candidate) => candidate.is(shown));
    if (effect === undefined) return held.map(transaction.changes);
    const doc = transaction.state.doc;
    const first = doc.lineAt(Math.min(effect.value.from, doc.length)).number;
    const last = doc.lineAt(Math.min(effect.value.to, doc.length)).number;
    return Decoration.set(
      [...Array(last - first + 1).keys()].map((offset) =>
        Decoration.line({ class: "cm-slide" }).range(doc.line(first + offset).from)),
    );
  },
  provide: (field) => EditorView.decorations.from(field),
});

export const remote = [Transaction.remote.of(true), Transaction.addToHistory.of(false)];

export const differed = (body, text) => {
  const most = Math.min(body.length, text.length);
  let head = 0;
  while (head < most && body[head] === text[head]) head += 1;
  let tail = 0;
  while (tail < most - head && body.at(-1 - tail) === text.at(-1 - tail)) tail += 1;
  return { from: head, to: body.length - tail, insert: text.slice(head, text.length - tail) };
};

export const replaced = (view, text) => {
  const body = view.state.doc.toString();
  if (body === text) return;
  view.dispatch({ changes: differed(body, text), annotations: remote });
};

export const rewritten = (view, text) => {
  const body = view.state.doc.toString();
  if (body === text) return;
  view.dispatch({ changes: differed(body, text), userEvent: "move" });
};

export const counted = (view, on) =>
  view.dispatch({ effects: numbered.reconfigure(on ? lineNumbers() : []) });

export const fitted = (view, on) =>
  view.dispatch({ effects: wrapped.reconfigure(on ? EditorView.lineWrapping : []) });

export const banged = (params) => params.argString !== undefined && params.argString.trim() === "!";

export const EX = [
  ["write", "w", (held, params) => (banged(params) ? held.force() : held.save())],
  ["edit", "e", (held, params) => (banged(params) ? held.revert() : held.pull())],
];

export const armed = () => {
  for (const [name, short, run] of EX) {
    Vim.defineEx(name, short, (adapter, params) => run(adapter.cm6.state.facet(hands), params));
  }
  Vim.defineOperator("toggleComment", (adapter, args, ranges) => {
    toggleComment(adapter.cm6);
    if (!adapter.state.vim.visualMode) adapter.setCursor(ranges[0].anchor);
  });
};

export const mounted = (parent, held) => {
  const view = new EditorView({
    parent,
    root: parent.getRootNode(),
    state: EditorState.create({
      doc: "",
      extensions: [
        Prec.highest(EditorView.domEventHandlers({ keydown: held.kept })),
        vim(),
        hands.of(held.hands),
        history(),
        drawSelection(),
        numbered.of(lineNumbers()),
        highlightActiveLine(),
        syntaxHighlighting(STYLE),
        grammar.of([]),
        EditorState.languageData.of(() => [COMMENT]),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        wrapped.of(EditorView.lineWrapping),
        THEME,
        SLIDE,
        EditorView.updateListener.of((update) => {
          const his = update.transactions.filter((found) => !found.annotation(Transaction.remote));
          if (his.some((found) => found.docChanged)) held.typed(update.state.doc.toString());
          if (his.length && update.selectionSet && "moved" in held) {
            held.moved(update.state.selection.main);
          }
        }),
      ],
    }),
  });
  return view;
};
