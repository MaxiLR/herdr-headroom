// Fakes for the mod's host surface and a provider's sign-in io.

export const NOW = Date.UTC(2026, 10, 12, 9, 0, 0);

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function response(status, body) {
  const text =
    body === undefined
      ? ""
      : typeof body === "string"
        ? body
        : JSON.stringify(body);
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text,
    json: async () => JSON.parse(text),
  };
}

export function fakeHost({
  now = NOW,
  platform = "macos",
  home = "/home/test/.config/herdr-app",
  respond,
  exec,
  layout = null,
} = {}) {
  let overlay = 0;
  const host = {
    clock: { now },
    state: {},
    sets: [],
    toasts: [],
    requests: [],
    files: {},
    commands: [],
    overlays: [],
    closed: [],
    opened: [],
    resizes: [],
    visibility: [],
    sleeps: [],
    presented: [],
    busy: false,
    working: () => host.busy,
    platform,
    home,
    now: () => host.clock.now,
    random: (n) =>
      Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) % 256),
    async fetch(url, options = {}) {
      const request = {
        url,
        method: options.method ?? "GET",
        headers: options.headers ?? {},
        body: options.body,
      };
      host.requests.push(request);
      const answer = respond ? await respond(request) : { status: 404 };
      return response(answer.status, answer.body);
    },
    async exec(command, args) {
      host.commands.push([command, args]);
      return exec ? exec(command, args) : { code: 0, stdout: "", stderr: "" };
    },
    async readText(path) {
      return host.files[path] ?? null;
    },
    async writeText(path, text, expected) {
      if ((host.files[path] ?? null) !== expected) {
        throw new Error(`stale snapshot: ${path}`);
      }
      host.files[path] = text;
      return null;
    },
    shared: (key) => host.state[key] ?? null,
    setShared(key, value) {
      host.state[key] = structuredClone(value);
      host.sets.push([key, structuredClone(value)]);
      return null;
    },
    notify(toast) {
      host.toasts.push(toast);
      return `toast-${host.toasts.length}`;
    },
    layout: () => layout,
    resize(id, px) {
      host.resizes.push({ id, px });
      return null;
    },
    show(id) {
      host.visibility.push(["show", id]);
      return null;
    },
    hide(id) {
      host.visibility.push(["hide", id]);
      return null;
    },
    openOverlay(spec) {
      host.overlays.push(spec);
      overlay += 1;
      return `overlay-${overlay}`;
    },
    closeOverlay(id) {
      host.closed.push(id);
      return null;
    },
    async openUrl(url) {
      host.opened.push(url);
      return true;
    },
  };
  return host;
}

export function loginIo(host, { code, cancelled } = {}) {
  return {
    fetch: host.fetch,
    now: host.now,
    random: host.random,
    openUrl: host.openUrl,
    async sleep(ms) {
      host.sleeps.push(ms);
      host.clock.now += ms;
    },
    present(shown) {
      host.presented.push(shown);
    },
    readCode: async () => code ?? null,
    cancelled: () =>
      typeof cancelled === "function" ? cancelled() : Boolean(cancelled),
  };
}

const WINDOWS = {
  "5h": { label: "5-hour", durationMs: 5 * HOUR },
  "7d": { label: "Weekly", durationMs: 7 * DAY },
};

export function win(id, usedFraction, resetsAt, overrides = {}) {
  const known =
    WINDOWS[id] ??
    (id.startsWith("7d:")
      ? {
          label: id.slice(3, 4).toUpperCase() + id.slice(4),
          durationMs: 7 * DAY,
        }
      : { label: id, durationMs: null });
  return {
    id,
    label: known.label,
    durationMs: known.durationMs,
    usedFraction,
    resetsAt,
    atLimit: false,
    ...overrides,
  };
}

export function reading(overrides = {}) {
  return {
    id: "claude:acct-maxi:org-maxi",
    provider: "claude",
    label: "maxi",
    plan: "Max",
    status: "ok",
    fetchedAt: NOW,
    windows: [
      win("7d", 0.41, NOW + 4 * DAY + 6 * HOUR),
      win("5h", 0.62, NOW + HOUR + 48 * MINUTE),
    ],
    ...overrides,
  };
}
