import { highlightTree } from "npm:@lezer/highlight@1.2.5";
import { mime, specimen } from "@vivalence/typology";
import { FENCES, GRAMMARS, STYLE } from "../modes/editor/deck/buffer/sheet.js";

const { describe, it, expect } = specimen;

const tokens = (text) => {
  const found = [];
  const tree = GRAMMARS[mime.markdown][0].parser.parse(text);
  highlightTree(tree, STYLE, (from, to, classes) => found.push([text.slice(from, to), classes]));
  return found;
};

const classed = (text, token) => tokens(text).find(([held]) => held === token)[1];

describe("sheet — the grammar of a deck's source in the vim sheet", () => {
  it("a js fence is parsed as javascript: a keyword, a string and a number wear three styles", () => {
    const fence = "```js\nconst repl = \"/hello\" + 42;\n```\n";
    const worn = ["const", "\"/hello\"", "42"].map((token) => classed(fence, token));
    expect(new Set(worn).size).toBe(3);
    expect(tokens(fence).map(([held]) => held)).toEqual(["```", "const", "repl", "=", "\"/hello\"", "+", "42", ";", "```"]);
  });

  it("a json fence is parsed as json: a string and a number wear the styles of the js fence", () => {
    const fence = "```json\n{ \"slug\": \"ghost\", \"port\": 42 }\n```\n";
    expect(classed(fence, "\"ghost\"")).toBe(classed("```js\n\"ghost\";\n```\n", "\"ghost\""));
    expect(classed(fence, "42")).toBe(classed("```js\n42;\n```\n", "42"));
  });

  it("a fence of any other language, and a bare fence, stays one token of code", () => {
    for (const info of ["sh", "constructor", ""]) {
      expect(tokens("```" + info + "\nls -la\n```\n").map(([held]) => held)).toEqual(["```", "ls -la", "```"]);
    }
  });

  it("the fences it parses are js and json", () => {
    expect([...FENCES.keys()]).toEqual(["js", "json"]);
  });
});
