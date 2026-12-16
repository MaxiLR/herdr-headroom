import { levelOf } from "./levels.js";
import { untilReset } from "./pace.js";
import { barOf, rowOf } from "./rows.js";
import {
  failedText,
  loginText,
  numbersText,
  percentText,
  spendText,
} from "./words.js";

export const NARROW_PX = 220;

const EMPTY = { fraction: 0, level: "normal", pace: null };

export function listRowOf(reading, now, width) {
  const row = rowOf(reading, now);
  const narrow = width != null && width < NARROW_PX;
  const failed = row.state === "failed";
  const base = {
    id: row.id,
    provider: row.provider,
    label: row.label,
    state: row.state,
    note: null,
    ended: null,
    dimmed: false,
    pair: null,
    numbers: null,
    limitWords: row.limitWords,
  };

  if (row.state === "signed-out") {
    const ended = loginText(reading, now);
    return {
      ...base,
      note: { text: "Sign in again", tone: "accent" },
      ended,
      spoken: [row.label, "Sign in again", ended].join(", "),
    };
  }

  const note = failed
    ? { text: failedText(reading, now), tone: "muted" }
    : row.loginWarning
      ? { text: loginText(reading, now), tone: "high" }
      : null;
  const said = (windows) =>
    [row.label, ...windows.map((w) => spokenOf(w, now, failed))]
      .concat(note ? [note.text] : [])
      .concat(row.limitWords ? [row.limitWords] : [])
      .join(", ");

  if (!row.weekly && !row.short) {
    const empty = row.state === "first" || failed;
    return {
      ...base,
      note,
      pair: empty ? { full: EMPTY, short: EMPTY } : null,
      spoken: said([]),
    };
  }

  const withWords = row.limitWords !== null;
  const numbers = (window, word, alone, untimed) => {
    const parts = numbersText(window, now, { alone, failed }).split(" · ");
    return {
      word,
      parts: untimed ? parts.slice(0, 1) : parts,
      level: failed ? "normal" : levelOf(window),
    };
  };
  const shortWord = narrow ? null : row.short?.label;
  const left = row.weekly
    ? numbers(row.weekly, null, !row.short && !narrow, withWords)
    : numbers(row.short, shortWord, !narrow, false);
  const right =
    row.weekly && row.short
      ? numbers(row.short, shortWord, false, withWords && narrow)
      : null;

  return {
    ...base,
    note,
    dimmed: failed,
    pair: {
      full: row.weekly ? barOf(row.weekly, now) : null,
      short: row.short ? barOf(row.short, now) : null,
    },
    numbers: { left, right },
    spoken: said([row.weekly, row.short].filter(Boolean)),
  };
}

function spokenOf(window, now, failed) {
  const percent =
    levelOf(window) === "limit"
      ? `${window.label} at limit`
      : `${window.label} ${percentText(window)} used`;
  const spent = spendText(window);
  const used = spent === null ? percent : `${percent}, ${spent}`;
  if (failed) return used;
  const left = untilReset(window, now);
  return left == null ? `${used}, not started` : `${used}, resets in ${left}`;
}
