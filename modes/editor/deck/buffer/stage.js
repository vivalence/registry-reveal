import reveal from "npm:reveal.js@6.0.2" with { type: "text" };
import markdown from "npm:reveal.js@6.0.2/plugin/markdown" with { type: "text" };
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
<style>${reset}\n${sheet}</style>
<style id="faces"></style>
<style id="theme"></style>
<style id="look"></style>
</head>
<body>
<div class="reveal"><div class="slides"><section></section></div></div>
<script type="application/json" id="held">${
  JSON.stringify({ reveal, markdown }).replaceAll("<", "\\u003c")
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
  plugins: [await imported(held.markdown)],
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
const HEARD = {
  render: async (message) => {
    document.querySelector(".slides").innerHTML = message.slides;
    await deck.getPlugin("markdown").processSlides(deck.getRevealElement());
    await deck.getPlugin("markdown").convertSlides();
    deck.sync();
    deck.slide(message.at.h, message.at.v);
    told("rendered", deck.getState());
    noted();
  },
  dress: (message) => {
    for (const slot of ["faces", "theme", "look"]) {
      document.getElementById(slot).textContent = message[slot];
    }
    document.fonts.ready.then(() => deck.layout());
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
