// Where the accounts and their logins are kept on disk.

const VERSION = 1;
const REFUSED = { ok: false, kind: "vault" };
const PRIVATE = "private";
const EXPOSED = "exposed";
const UNKNOWN = "unknown";

function accountsOf(text) {
  if (text == null) return [];
  try {
    const vault = JSON.parse(text);
    if (vault?.version !== VERSION || !Array.isArray(vault.accounts)) return [];
    return vault.accounts.filter(
      (account) =>
        typeof account?.id === "string" &&
        typeof account.provider === "string" &&
        account.identity != null &&
        typeof account.identity === "object",
    );
  } catch {
    return [];
  }
}

export function createVault(host) {
  const folder = `${host.home}/headroom`;
  const path = `${folder}/vault.json`;
  let snapshot;
  let confirmed = false;

  async function read() {
    snapshot = await host.readText(path);
    return snapshot;
  }

  async function ran(command, args) {
    try {
      return (await host.exec(command, args))?.code === 0;
    } catch {
      return false;
    }
  }

  async function privacy() {
    const args =
      host.platform === "macos" ? ["-f", "%Lp", path] : ["-c", "%a", path];
    let answer;
    try {
      answer = await host.exec("stat", args);
    } catch {
      return UNKNOWN;
    }
    if (answer?.code !== 0) return UNKNOWN;
    const mode = String(answer.stdout ?? "").trim();
    return !/^[0-7]+$/.test(mode) || mode === "600" ? PRIVATE : EXPOSED;
  }

  async function write(text) {
    if (snapshot === undefined) await read();
    try {
      await host.writeText(path, text, snapshot);
    } catch {
      await read();
      await host.writeText(path, text, snapshot);
    }
    const replaced = snapshot;
    snapshot = text;
    return replaced;
  }

  async function settle() {
    const chmodded = await ran("chmod", ["600", path]);
    const state = await privacy();
    return state === PRIVATE && !chmodded ? UNKNOWN : state;
  }

  async function confirm() {
    if (!(await ran("mkdir", ["-p", folder]))) return UNKNOWN;
    if (!(await ran("chmod", ["700", folder]))) return UNKNOWN;
    if (snapshot === null) await write("");
    return settle();
  }

  async function repair() {
    const first = await privacy();
    if (first === PRIVATE) return PRIVATE;
    const state = await settle();
    return state === UNKNOWN && first === EXPOSED ? EXPOSED : state;
  }

  async function restore(before, written) {
    const text = before ?? "";
    try {
      await host.writeText(path, text, written);
    } catch {
      snapshot = undefined;
      return;
    }
    snapshot = text;
    await ran("chmod", ["600", path]);
  }

  return {
    async load() {
      return accountsOf(await read());
    },

    async save(accounts) {
      try {
        if (snapshot === undefined) await read();
        if (!confirmed) {
          const state = await confirm();
          if (state !== PRIVATE) {
            if (state === EXPOSED && snapshot) await write("");
            return REFUSED;
          }
        }
        confirmed = true;
        const written = JSON.stringify({ version: VERSION, accounts }, null, 2);
        const before = await write(written);
        const state = await repair();
        if (state === PRIVATE) return { ok: true };
        confirmed = false;
        if (state === EXPOSED) await write("");
        else await restore(before, written);
        return REFUSED;
      } catch {
        confirmed = false;
        return REFUSED;
      }
    },
  };
}
