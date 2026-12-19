import paladin from "@vivalence/paladin";
import { Vector } from "@vivalence/typology";

export const primer = new Vector().open(
  {
    nature: "deck",
    valence:
      "How his reveal.js decks are written, numbered and shown, and how the deck tools answer.",
  },
  () => paladin.read.text(new URL("./primer.md", import.meta.url)),
);
