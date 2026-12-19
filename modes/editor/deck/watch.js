import paladin from "@vivalence/paladin";
import * as acts from "./acts.js";
import { Deck } from "./schematics.js";

export const heard = async (mode, paths) => {
  const die = mode.deck.die;
  const buffers = await die.datamap.shard.scope(() =>
    die.entities.buffer.find(
      { mode: mode.id },
      { filters: false, populate: ["files", "thread"] },
    ));
  for (const found of buffers) {
    const touched = found.files.getItems().filter((file) => paths.includes(file.mount));
    await die.datamap.shard.scope(async () => {
      die.entities.em.setFilterParams("user", { user: found.thread.user.id });
      const ctx = { entities: die.entities, mode, user: found.thread.user };
      const buffer = await acts.claim(ctx, found.id);
      await acts.serial(mode, buffer.id, async () => {
        await die.entities.em.refresh(buffer);
        let data = Deck.cast(buffer.data);
        for (const file of touched) {
          if ((await acts.disk(file.mount)) === null) continue;
          const live = await acts.filed(ctx, buffer, file.mount);
          if (live.id === data.open && data.draft === null) data = { ...data, from: live.hash };
        }
        await acts.kept(ctx, buffer, { ...data, stocked: new Date().toISOString() });
      });
    });
  }
};

export const watched = async (mode, directory) => {
  if (mode.deck.watches.has(directory)) return;
  const present = await Deno.stat(directory).then(
    (stat) => stat.isDirectory,
    (error) => {
      if (!(error instanceof Deno.errors.NotFound)) mode.stdout.fault(error);
      return false;
    },
  );
  if (!present) return;
  mode.deck.watches.set(
    directory,
    paladin.watch.directory(directory, (paths) => {
      const hearing = heard(mode, paths)
        .catch((error) => mode.stdout.fault(error))
        .finally(() => mode.deck.hearing.delete(hearing));
      mode.deck.hearing.add(hearing);
    }),
  );
};
