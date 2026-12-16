import { toastsFor } from "./toasts.js";

export const READINGS_KEY = "headroom.readings";
export const PREFS_KEY = "headroom.prefs";
export const NOTIFIED_KEY = "headroom.notified";

export function publish(host, readings, now) {
  host.setShared(READINGS_KEY, { version: 1, accounts: readings });
  if (host.shared(PREFS_KEY)?.notify === false) return;
  const before = host.shared(NOTIFIED_KEY)?.keys ?? [];
  const { toasts, keys } = toastsFor(readings, before, now);
  for (const toast of toasts) host.notify(toast);
  const changed =
    keys.length !== before.length || keys.some((key, i) => key !== before[i]);
  if (changed) host.setShared(NOTIFIED_KEY, { version: 1, keys });
}

export function published(host) {
  return host.shared(READINGS_KEY)?.accounts ?? [];
}

export function setNotify(host, checked) {
  host.setShared(PREFS_KEY, { notify: checked });
}
