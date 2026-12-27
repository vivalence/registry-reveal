# reveal

reveal.js as one vivalence mode. A deck is a `.md` or `.html` file where it lies; the mode
`@reveal/editor/deck` pulls it onto a buffer, you type it with vim beside its slides, `:w` writes
it back to its file, and the same buffer presents it. The slides wear reveal's own themes inside a
sandboxed frame: nothing of the client's design reaches them, nothing of theirs leaks out.

## tap

```sh
viva registry/tap ~/.viva/registry/reveal
```

A recipe entry, bare or with roots:

```jsonc
"@reveal/editor/deck",
{ "module": "@reveal/editor/deck", "statics": { "roots": ["~/decks"] } },
{ "module": "@reveal/editor/deck", "mountpoint": "/home/finn/decks" },
```

A desk lists `statics.roots` first, then the mode's mountpoint. A folder or a file is linked
where it lies, never copied, and only inside those roots.

## the desk

A desk is panes: `sidebar` · `source` · `slides` · `text` · `theme`, each toggled in its
top bar, each hair dragged to size and double clicked back. The panes and their sizes are kept on
the buffer, so every client of it opens the same desk.

| phase | the panes it lays |
|---|---|
| source | the sidebar, the whole deck in vim, the slides |
| rendered | the sidebar, the slides, that slide's own text under them |
| present | the slides alone |

The sidebar lists every allowed root and the desk's own root as folders. Its filter narrows them;
a `name.md` there creates a deck, a `~/folder` links one. A deck or a folder dragged onto a folder
moves there on disk, the desk following what it holds. A slide dragged in the outline moves in the
deck, a column with its vertical slides; dragged to the right it goes under the one above. The
move is an edit of his: it becomes the draft, and `u` takes it back.

`▶` shows the deck alone, fullscreen where the browser grants it: where it stands, a clock, the
speaker notes, the next slide and the progress. `Esc` leaves.

Under the slides stands the deck's map: a dot a slide, the columns side by side, a column's
vertical slides under its first. A long deck narrows the dots to ticks, then scrolls the map to
the slide it stands on; a tall column packs into a bar. A dot's tooltip names its slide.

At a phone's width the desk holds the slides over one pane, picked by its tabs.

| key | act |
|---|---|
| `:w` · `⌘S` | save the draft to its file |
| `:w!` | save over a file that moved on disk |
| `:e!` | drop the draft, take the disk |
| `:e` · `⌘P` | the files' filter |
| `⌘⌥1` `⌘⌥2` `⌘⌥3` | source · rendered · present |
| `⌥[` `⌥]` | previous · next slide |
| `gcc` · `gc` · `⌘/` | toggle an html comment |
| double click on a slide | its text in the source |

The leader and a pending chord pass to the client; every other key stays in vim. On Apple the
leader is `ctrl-v`, so vim's visual block gives way to it there.

A markdown deck parts on a line of `---` between blank lines, a vertical slide on `--`, speaker
notes on `notes:`. An html deck is its `<section>`s, a nesting one being a column.

## styling a deck from its markdown

The whole deck: a `<style>` block on the first slide. It lives in the frame, so it styles every
slide and nothing outside.

```md
<style>
.reveal .slides { text-align: left; }
.reveal .slides .right { text-align: right; }
.reveal .slides .aside { float: right; width: 38%; font-size: 0.6em; }
</style>

# Title
```

One block: an attribute comment on the line under it, a class or an inline style.

```md
This paragraph is right.
<!-- .element: class="right" -->

This one is centered.
<!-- .element: style="text-align: center" -->
```

One slide: an attribute comment anywhere in it.

```md
<!-- .slide: class="center" data-background-color="#1d3b53" -->
```

A hidden slide: the same comment. A step passes over it. It keeps its number, and the editor
still shows it. The outline lists it, dimmed, while its `show hidden slides` button is on.

```md
<!-- .slide: data-visibility="hidden" -->
```

A float or a column: html inside the markdown.

```md
<div class="aside">Beside the text.</div>
```

Themes: reveal's fourteen, `black` to `white-contrast`. `night` wears the client theme's own fonts
(heading, text, code), handed into the frame as data. The theme pane edits a theme's colours,
faces, heading weight and case per theme, kept on the buffer; reset gives the theme back. A face
the client serves is handed in as data; any other is fetched from Google Fonts, as reveal's own
themes fetch theirs.

The frame lays a slide out at 960 × 540. Reveal's scroll view is off: it switches on below 435px
and reads `sessionStorage`, which the sandboxed frame refuses, and then no slide shows.

## the tools

A harnessed thread works the same files: `/decks`, `/outline`, `/read`, `/write`, `/edit`,
`/insert`, `/remove`, `/turn`. Its writes land on disk and his slides redraw; while he holds
unsaved edits in a deck, every write to it is refused.

## tests

From the vivalence repository:

```sh
deno test -A --no-check --no-lock --config deno.jsonc ~/.viva/registry/reveal/tests/
```

`slides` is the fold, `deck` the desk's routes and repl, `tools` the thread's hands, `face` the
surface bundled and mounted on linkedom, `boot` the mode on a booted runtime.
`sheet` is the grammar of the vim sheet: a `js` or a `json` fence wears its own language.
