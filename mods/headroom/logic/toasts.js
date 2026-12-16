import { levelOf } from "./levels.js";
import { countdown } from "./pace.js";
import { percentText } from "./words.js";

function keyOf(reading, window, threshold) {
  return [reading.id, window.id, window.resetsAt ?? "", threshold].join("|");
}

function hasReset(key, now) {
  const parts = key.split("|");
  const resetsAt = parts[parts.length - 2];
  return resetsAt !== "" && Number(resetsAt) <= now;
}

function toastOf(reading, window, threshold, now) {
  const name = window.label.charAt(0).toLowerCase() + window.label.slice(1);
  const toast =
    threshold === "limit"
      ? { title: `${reading.label} reached its ${name} limit`, level: "error" }
      : {
          title: `${reading.label} is at ${percentText(window)} of its ${name} limit`,
          level: "warning",
        };
  if (window.resetsAt != null) {
    toast.body = `Resets in ${countdown(window.resetsAt - now)}`;
  }
  return toast;
}

export function toastsFor(readings, keys, now) {
  const posted = new Set(keys.filter((key) => !hasReset(key, now)));
  const toasts = [];
  for (const reading of readings) {
    if (reading.status !== "ok") continue;
    for (const window of reading.windows) {
      const level = levelOf(window);
      const at90 = keyOf(reading, window, "90");
      const atLimit = keyOf(reading, window, "limit");
      if (level === "limit" && !posted.has(atLimit)) {
        toasts.push(toastOf(reading, window, "limit", now));
        posted.add(at90).add(atLimit);
      } else if (level === "critical" && !posted.has(at90)) {
        toasts.push(toastOf(reading, window, "90", now));
        posted.add(at90);
      }
    }
  }
  return { toasts, keys: [...posted] };
}
