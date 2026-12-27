import reveal from "npm:reveal.js@6.0.2" with { type: "text" };
import markdown from "npm:reveal.js@6.0.2/plugin/markdown" with { type: "text" };
import highlight from "npm:reveal.js@6.0.2/plugin/highlight" with { type: "text" };
import monokai from "npm:reveal.js@6.0.2/plugin/highlight/monokai.css";
import reset from "npm:reveal.js@6.0.2/reset.css";
import sheet from "npm:reveal.js@6.0.2/reveal.css";
import black from "npm:reveal.js@6.0.2/theme/black.css";
import white from "npm:reveal.js@6.0.2/theme/white.css";
import league from "npm:reveal.js@6.0.2/theme/league.css";
import beige from "npm:reveal.js@6.0.2/theme/beige.css";
import night from "npm:reveal.js@6.0.2/theme/night.css";
import serif from "npm:reveal.js@6.0.2/theme/serif.css";
import simple from "npm:reveal.js@6.0.2/theme/simple.css";
import solarized from "npm:reveal.js@6.0.2/theme/solarized.css";
import blood from "npm:reveal.js@6.0.2/theme/blood.css";
import moon from "npm:reveal.js@6.0.2/theme/moon.css";
import dracula from "npm:reveal.js@6.0.2/theme/dracula.css";
import sky from "npm:reveal.js@6.0.2/theme/sky.css";
import blackContrast from "npm:reveal.js@6.0.2/theme/black-contrast.css";
import whiteContrast from "npm:reveal.js@6.0.2/theme/white-contrast.css";
import { mime } from "@vivalence/typology";
import { SEPARATORS } from "../slides.js";

export const THEMES = {
  black,
  white,
  league,
  beige,
  night: night.replaceAll(/@import[^;]*;\s*/g, ""),
  serif,
  simple,
  solarized,
  blood,
  moon,
  dracula,
  sky,
  "black-contrast": blackContrast,
  "white-contrast": whiteContrast,
};

export const escaped = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export const SLIDES = {
  [mime.markdown]: (text) =>
    `<section data-markdown data-separator="${escaped(SEPARATORS.horizontal)}" ` +
    `data-separator-vertical="${escaped(SEPARATORS.vertical)}" ` +
    `data-separator-notes="${escaped(SEPARATORS.notes)}">` +
    `<textarea data-template>${escaped(text)}</textarea></section>`,
  [mime.html]: (text) => text,
};

export const page = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>${reset}\n${sheet}\n${monokai}</style>
<style id="faces"></style>
<style id="theme"></style>
<style id="look"></style>
</head>
<body>
<div class="reveal"><div class="slides"><section></section></div></div>
<script type="application/json" id="held">${
  JSON.stringify({ reveal, markdown, highlight }).replaceAll("<", "\\u003c")
}</script>
<script type="module">
const held = JSON.parse(document.getElementById("held").textContent);
const imported = async (text) =>
  (await import(URL.createObjectURL(new Blob([text], { type: "text/javascript" })))).default;
const told = (eventName, state) =>
  parent.postMessage(JSON.stringify({ namespace: "deck", eventName, state }), "*");
const Reveal = await imported(held.reveal);
const deck = new Reveal(document.querySelector(".reveal"), {
  hash: false,
  history: false,
  width: 960,
  height: 540,
  scrollActivationWidth: null,
  controls: false,
  progress: false,
  overview: false,
  postMessage: true,
  postMessageEvents: true,
  plugins: [await imported(held.markdown), await imported(held.highlight)],
});
await deck.initialize();
const noted = () => {
  const box = document.createElement("div");
  box.innerHTML = deck.getSlideNotes() ?? "";
  told("noted", {
    notes: box.textContent.trim(),
    total: deck.getTotalSlides(),
    past: deck.getSlidePastCount(),
  });
};
deck.on("slidechanged", noted);
deck.on("slidechanged", (event) => {
  if (event.origin !== undefined || event.currentSlide.dataset.visibility !== "hidden") return;
  const slides = deck.getSlides();
  const here = slides.indexOf(event.currentSlide);
  const ahead = slides.indexOf(event.previousSlide) < here
    ? slides.slice(here + 1)
    : slides.slice(0, here).reverse();
  const next = ahead.find((slide) => slide.dataset.visibility !== "hidden") ?? event.previousSlide;
  const indices = deck.getIndices(next);
  deck.slide(indices.h, indices.v, undefined, "hop");
});
const STILL = [
  ".reveal-viewport { width: 960px; height: 540px; overflow: hidden; }",
  ".reveal { position: relative; width: 960px; height: 540px; }",
  ".reveal .slides { inset: 0; width: 960px; height: 540px; margin: 0;" +
    " transform: scale(calc(1 / 1.04)); }",
  ".reveal .slides > section { display: block !important; opacity: 1 !important;" +
    " visibility: visible !important; top: 50% !important;" +
    " transform: translateY(-50%) !important; transition: none !important; }",
].join(" ");
const shots = new Map();
let converted = new Map();
const serial = new XMLSerializer();
let worn = null;
let shooting = 0;
let developing = null;
const idle = () =>
  new Promise((resolve) =>
    "requestIdleCallback" in globalThis
      ? requestIdleCallback(resolve, { timeout: 400 })
      : setTimeout(resolve, 16)
  );
const bare = (section) => {
  const copy = section.cloneNode(true);
  copy.classList.remove("present", "past", "future");
  copy.style.removeProperty("display");
  copy.style.removeProperty("top");
  for (const name of ["hidden", "aria-hidden", "inert"]) copy.removeAttribute(name);
  for (const name of ["class", "style"]) {
    if (copy.getAttribute(name) === "") copy.removeAttribute(name);
  }
  return serial.serializeToString(copy);
};
const shot = async (xhtml, css) => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540">' +
    '<foreignObject width="960" height="540">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" class="reveal-viewport">' +
    "<style><![CDATA[" + css + "]]></style>" +
    '<div class="reveal center"><div class="slides">' + xhtml + "</div></div>" +
    "</div></foreignObject></svg>";
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  canvas.getContext("2d").drawImage(image, 0, 0, 960, 540);
  return canvas.toDataURL("image/webp", 0.8);
};
const photographed = async () => {
  const round = ++shooting;
  const css = [
    ...[...document.head.querySelectorAll("style")].map((style) => style.textContent),
    ...[...document.querySelectorAll(".slides style")].map((style) => style.textContent),
    STILL,
  ].join(" ");
  if (css !== worn) shots.clear();
  worn = css;
  const slides = [...document.querySelectorAll(".slides > section")].map((column) =>
    column.querySelector(":scope > section") === null
      ? [bare(column)]
      : [...column.querySelectorAll(":scope > section")].map(bare)
  );
  told("shots", {
    slides: slides.map((column) =>
      column.map((xhtml) => (shots.has(xhtml) ? shots.get(xhtml) : null))
    ),
  });
  for (const [h, column] of slides.entries()) {
    for (const [v, xhtml] of column.entries()) {
      if (shots.has(xhtml)) continue;
      await idle();
      if (round !== shooting) return;
      const src = await shot(xhtml, css).catch(() => null);
      if (round !== shooting) return;
      shots.set(xhtml, src);
      told("shot", { h, v, src });
    }
  }
};
const HEARD = {
  render: async (message) => {
    document.querySelector(".slides").innerHTML = message.slides;
    await deck.getPlugin("markdown").processSlides(deck.getRevealElement());
    const kept = new Map();
    const fresh = [];
    for (const section of document.querySelectorAll(".slides section[data-markdown]")) {
      const key = section.outerHTML;
      if (converted.has(key)) {
        section.outerHTML = converted.get(key);
        kept.set(key, converted.get(key));
      } else {
        fresh.push([key, section]);
      }
    }
    await deck.getPlugin("markdown").convertSlides();
    for (const block of document.querySelectorAll(".slides pre code:not(.hljs)")) {
      deck.getPlugin("highlight").highlightBlock(block);
    }
    for (const [key, section] of fresh) kept.set(key, section.outerHTML);
    converted = kept;
    deck.sync();
    deck.slide(message.at.h, message.at.v, undefined, "show");
    told("rendered", deck.getState());
    noted();
    clearTimeout(developing);
    developing = setTimeout(photographed, 1000);
  },
  show: (message) => deck.slide(message.slide.h, message.slide.v, undefined, "show"),
  dress: (message) => {
    for (const slot of ["faces", "theme", "look"]) {
      document.getElementById(slot).textContent = message[slot];
    }
    document.fonts.ready.then(() => {
      deck.layout();
      photographed();
    });
  },
};
addEventListener("message", (event) => {
  if (event.source !== parent || typeof event.data !== "object" || event.data === null) return;
  HEARD[event.data.deck](event.data);
});
document.addEventListener("dblclick", () => told("picked", deck.getState()));
document.addEventListener("keydown", (event) =>
  told("pressed", {
    code: event.code,
    altKey: event.altKey,
    metaKey: event.metaKey,
    ctrlKey: event.ctrlKey,
  }));
told("ready", deck.getState());
</script>
</body>
</html>`;

