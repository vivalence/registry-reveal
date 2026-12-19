export const alone = (event) => event.altKey && !event.metaKey && !event.ctrlKey;

export const KEYS = [
  [(event, mod) => mod(event) && !event.altKey && event.code === "KeyS", "save"],
  [(event, mod) => mod(event) && !event.altKey && event.code === "KeyP", "pull"],
  [(event, mod) => mod(event) && event.altKey && event.code === "Digit1", "source"],
  [(event, mod) => mod(event) && event.altKey && event.code === "Digit2", "rendered"],
  [(event, mod) => mod(event) && event.altKey && event.code === "Digit3", "present"],
  [(event) => alone(event) && event.code === "BracketRight", "next"],
  [(event) => alone(event) && event.code === "BracketLeft", "previous"],
  [() => true, null],
];

export const MODS = {
  apple: (event) => event.metaKey && !event.ctrlKey,
  other: (event) => event.ctrlKey && !event.metaKey,
};

export const act = (event, apple) =>
  KEYS.find(([applies]) => applies(event, MODS[apple ? "apple" : "other"]))[1];

export const HINTS = {
  apple: {
    save: "⌘S",
    pull: "⌘P",
    source: "⌥⌘1",
    rendered: "⌥⌘2",
    present: "⌥⌘3",
    next: "⌥]",
    previous: "⌥[",
  },
  other: {
    save: "Ctrl+S",
    pull: "Ctrl+P",
    source: "Ctrl+Alt+1",
    rendered: "Ctrl+Alt+2",
    present: "Ctrl+Alt+3",
    next: "Alt+]",
    previous: "Alt+[",
  },
};

export const hint = (named, apple) => HINTS[apple ? "apple" : "other"][named];

export const LEADERS = {
  apple: (event) => event.ctrlKey && !event.metaKey && !event.altKey && event.code === "KeyV",
  other: (event) => event.metaKey && !event.ctrlKey && !event.altKey && event.code === "KeyV",
};

export const leader = (event, apple) => LEADERS[apple ? "apple" : "other"](event);
