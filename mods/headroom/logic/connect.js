// The connect dialog: its failure lines, the Codex countdown and the sign-in.
import { countdown } from "./pace.js";

const PAGE_OWNER = { claude: "Claude", codex: "OpenAI" };

const ERRORS = {
  state: (provider) =>
    `That ${provider === "codex" ? "address" : "code"} is from another sign-in. Start again.`,
  rejected: (provider) =>
    `${PAGE_OWNER[provider] ?? "The provider"} did not accept the code.`,
  timeout: () => "The sign-in timed out. Start again.",
  network: () => "Could not reach the provider.",
  unexpected: () => "Could not reach the provider.",
  vault: () => "Could not keep the login private, so nothing was stored.",
};

export function errorText(kind, provider) {
  if (kind === "cancelled") return null;
  return (ERRORS[kind] ?? ERRORS.unexpected)(provider);
}

export function stopsIn(deadline, now) {
  return `stops in ${countdown(Math.max(0, deadline - now))}`;
}

export function dialogState(provider = null) {
  return {
    provider,
    shown: null,
    error: null,
    checking: false,
    closed: false,
    copied: null,
    device: false,
  };
}

const COPIED_MS = 2000;

const turns = new WeakMap();

function nextTurn(state) {
  const turn = (turns.get(state) ?? 0) + 1;
  turns.set(state, turn);
  return turn;
}

export async function markCopied(state, what, { sleep, refresh }) {
  const turn = nextTurn(state);
  state.copied = what;
  try {
    await sleep(COPIED_MS);
  } catch {
    return;
  }
  if (state.closed || turns.get(state) !== turn) return;
  state.copied = null;
  refresh();
}

export function backToProviders(state) {
  nextTurn(state);
  Object.assign(state, dialogState());
}

export function startSignIn(
  state,
  { provider, device = false, store, sleep, refresh, connected },
) {
  let stopped = false;
  let pending = null;
  let waiting = null;

  state.provider = provider;
  state.device = device;
  state.shown = null;
  state.error = null;
  state.checking = false;
  state.copied = null;
  nextTurn(state);

  function stop() {
    stopped = true;
    waiting?.(null);
    waiting = null;
  }

  const io = {
    async sleep(ms) {
      try {
        await sleep(ms);
      } catch {
        stop();
      }
    },
    present({ url, code, deadline }) {
      if (stopped) return;
      state.shown = { url };
      if (code !== undefined) state.shown.code = code;
      if (deadline !== undefined) state.shown.deadline = deadline;
      state.copied = null;
      nextTurn(state);
      refresh();
    },
    readCode() {
      if (stopped) return Promise.resolve(null);
      if (pending !== null) {
        const code = pending;
        pending = null;
        return Promise.resolve(code);
      }
      return new Promise((resolve) => {
        waiting = resolve;
      });
    },
    cancelled: () => stopped,
  };

  const done = (async () => store.connect(provider, io, { device }))()
    .catch(() => ({ ok: false, kind: "unexpected" }))
    .then((result) => {
      if (stopped) return;
      state.checking = false;
      if (result.ok) {
        connected(result.id);
        return;
      }
      if (result.kind !== "cancelled") state.error = result.kind;
      refresh();
    });

  return {
    submit(code) {
      if (stopped || state.checking) return;
      state.checking = true;
      if (waiting) {
        waiting(code);
        waiting = null;
      } else {
        pending = code;
      }
    },
    stop,
    done,
  };
}
