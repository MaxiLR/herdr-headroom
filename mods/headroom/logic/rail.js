import { levelOf } from "./levels.js";
import { rowOf } from "./rows.js";
import {
  failedText,
  numbersText,
  percentText,
  spendText,
  tagOf,
} from "./words.js";

export const NUMBER_MIN_WIDTH = 60;

export function railNumber(row) {
  if (row.state === "signed-out" || row.tightest === null) return null;
  return {
    text: percentText(row.tightest),
    tag: tagOf(row),
    level: levelOf(row.tightest),
  };
}

export function railTooltip(reading, now) {
  const row = rowOf(reading, now);
  if (row.state === "signed-out") return `${row.label}: Sign in again`;
  const windows = [row.weekly, row.short].filter(Boolean);
  if (row.state === "first" || windows.length === 0) {
    return `${row.label}: Not read yet`;
  }
  const failed = row.state === "failed";
  const alone = windows.length === 1;
  const numbers = windows
    .map((window) => {
      const [first, ...rest] = numbersText(window, now, {
        alone,
        failed,
      }).split(" · ");
      const spent = spendText(window);
      const parts = spent === null ? [first, ...rest] : [first, spent, ...rest];
      return `${window.label} ${parts.join(" · ")}`;
    })
    .join(", ");
  if (failed) {
    return `${row.label}: ${numbers} · Read failed: ${failedText(reading, now)}`;
  }
  return row.limitWords === null
    ? `${row.label}: ${numbers}`
    : `${row.label}: ${numbers}, ${row.limitWords}`;
}

export function showsNumber(width) {
  return width == null || width >= NUMBER_MIN_WIDTH;
}
