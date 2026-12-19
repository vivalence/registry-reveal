import { dirname } from "jsr:@std/path@1.1.4";
import paladin from "@vivalence/paladin";
import { Path } from "@vivalence/typology";
import { watched } from "./watch.js";

export const boot = async (modeDie, mode) => {
  const mountpoint = new Path(mode.mountpoint).absolute;
  await paladin.write.dir(mountpoint);
  mode.deck = {
    die: modeDie,
    mountpoint,
    queue: new Map(),
    watches: new Map(),
    hearing: new Set(),
    watch: (directory) => watched(mode, directory),
  };
  const buffers = await modeDie.entities.buffer.find(
    { mode: mode.id },
    { filters: false, populate: ["files"] },
  );
  for (const buffer of buffers) {
    for (const file of buffer.files.getItems()) await watched(mode, dirname(file.mount));
  }
  return async () => {
    for (const stop of mode.deck.watches.values()) stop();
    mode.deck.watches.clear();
    await Promise.all(mode.deck.hearing);
  };
};
