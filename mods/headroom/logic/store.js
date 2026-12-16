import { providers as allProviders } from "../providers/index.js";
import {
  accountId,
  defaultLabel,
  labelOf,
  move,
  remove,
  rename,
  upsert,
} from "./accounts.js";
import { levelOf } from "./levels.js";
import { publish, published } from "./publish.js";
import {
  firstReading,
  moved,
  readingOf,
  signedOutReading,
} from "./readings.js";
import { createVault } from "./vault.js";

const IDLE_EVERY_MS = 5 * 60 * 1000;
const TICK_SLACK_MS = 5 * 1000;
const REFRESH_BEFORE_MS = 5 * 60 * 1000;
const ABANDONED_AFTER_MS = 2 * 60 * 1000;
const MANUAL_GAP_MS = 30 * 1000;

const REFUSED_TOAST = {
  title: "Could not keep the logins private, so nothing was stored",
  body: "Accounts may be gone after Herdr restarts.",
  level: "error",
};

async function attempt(call) {
  try {
    return await call();
  } catch {
    return { ok: false, kind: "unexpected" };
  }
}

function near(reading) {
  return (reading?.windows ?? []).some((window) => {
    const level = levelOf(window);
    return level === "high" || level === "critical";
  });
}

export function createStore(host, { providers = allProviders } = {}) {
  const vault = createVault(host);
  let accounts = [];
  const readings = new Map();
  const running = new Map();
  const attempts = new Map();
  const outcomes = new Map();
  let started = null;
  let changing = null;

  const show = () =>
    publish(
      host,
      accounts.map((account) => ({
        ...readings.get(account.id),
        label: labelOf(account),
      })),
      host.now(),
    );

  async function exclusively(work) {
    while (changing && host.now() - changing.since <= ABANDONED_AFTER_MS) {
      await changing.done;
    }
    const job = Promise.resolve().then(work);
    const entry = {
      since: host.now(),
      done: job.then(
        () => undefined,
        () => undefined,
      ),
    };
    changing = entry;
    entry.done.then(() => {
      if (changing === entry) changing = null;
    });
    return job;
  }

  function change(step) {
    return exclusively(async () => {
      await start();
      const next = step(accounts);
      const saved = await vault.save(next);
      if (!saved.ok) return { ok: false, kind: saved.kind };
      accounts = next;
      for (const id of readings.keys()) {
        if (accounts.some((account) => account.id === id)) continue;
        readings.delete(id);
        outcomes.delete(id);
      }
      for (const account of accounts) {
        if (!readings.has(account.id)) {
          readings.set(
            account.id,
            firstReading(account, providers[account.provider]),
          );
        }
      }
      show();
      return { ok: true };
    });
  }

  function start() {
    started ??= (async () => {
      accounts = (await vault.load())
        .filter((account) => providers[account.provider])
        .sort((a, b) => a.position - b.position);
      const before = published(host);
      for (const account of accounts) {
        readings.set(
          account.id,
          before.find((reading) => reading.id === account.id) ??
            firstReading(account, providers[account.provider]),
        );
      }
      show();
    })();
    return started;
  }

  function warn(answer) {
    if (!answer.ok && answer.kind === "vault") host.notify(REFUSED_TOAST);
    return answer;
  }

  const signedOut = (id) => readings.get(id)?.status === "signed-out";

  function keepTokens(id, spent, { accessToken, refreshToken, expiresAt }) {
    return exclusively(async () => {
      if (!accounts.some((a) => a.id === id && a.refreshToken === spent)) {
        return;
      }
      const next = accounts.map((account) =>
        account.id === id
          ? { ...account, accessToken, refreshToken, expiresAt }
          : account,
      );
      warn(await vault.save(next));
      accounts = next;
    });
  }

  async function operate(id, entry) {
    const account = accounts.find((item) => item.id === id);
    if (!account) return;
    const provider = providers[account.provider];
    const io = { fetch: host.fetch, now: host.now };
    let login = account;

    async function renew() {
      const answer = await attempt(() => provider.refresh(login, io));
      if (!answer.ok) return { ...answer, ended: answer.kind === "auth" };
      await keepTokens(id, login.refreshToken, answer.credentials);
      const { accessToken, refreshToken, expiresAt } = answer.credentials;
      login = { ...login, accessToken, refreshToken, expiresAt };
      return { ok: true };
    }
    const read = () => attempt(() => provider.read(login, io));

    let result =
      typeof login.expiresAt === "number" &&
      login.expiresAt - host.now() <= REFRESH_BEFORE_MS
        ? await renew()
        : { ok: true };
    if (result.ok) {
      result = await read();
      if (!result.ok && result.kind === "auth") {
        const renewed = await renew();
        result = renewed.ok ? await read() : renewed;
      }
    }

    if (running.get(id) !== entry) return;
    const current = accounts.find((item) => item.id === id);
    if (!current) return;
    outcomes.set(id, {
      failed: !result.ok,
      moved: result.ok && moved(readings.get(id) ?? null, result.windows),
    });
    readings.set(
      id,
      result.ended
        ? signedOutReading(current, provider, host.now())
        : readingOf(
            current,
            provider,
            result,
            readings.get(id) ?? null,
            host.now(),
          ),
    );
    show();
  }

  function operation(id, { fresh = false } = {}) {
    const now = host.now();
    const runningNow = running.get(id);
    if (
      !fresh &&
      runningNow &&
      now - runningNow.startedAt <= ABANDONED_AFTER_MS
    ) {
      return runningNow.job;
    }
    const entry = { startedAt: now };
    running.set(id, entry);
    attempts.set(id, now);
    entry.job = operate(id, entry).finally(() => {
      if (running.get(id) === entry) running.delete(id);
    });
    return entry.job;
  }

  const readAll = (ids) =>
    Promise.all(ids.map((id) => operation(id))).then(() => undefined);

  function every(account, working) {
    const outcome = outcomes.get(account.id);
    if (outcome?.failed) return IDLE_EVERY_MS;
    const active = working || outcome?.moved || near(readings.get(account.id));
    const activeEveryMs = providers[account.provider].activeEveryMs;
    return active && activeEveryMs != null ? activeEveryMs : IDLE_EVERY_MS;
  }

  function due(account, now, working) {
    const last = attempts.get(account.id);
    if (last == null) return true;
    if (now - last >= every(account, working) - TICK_SLACK_MS) return true;
    if (outcomes.get(account.id)?.failed) return false;
    return (readings.get(account.id)?.windows ?? []).some(
      (window) =>
        window.resetsAt != null &&
        window.resetsAt > last &&
        window.resetsAt <= now,
    );
  }

  return {
    start,

    accounts: () =>
      accounts.map((account) => ({
        id: account.id,
        provider: account.provider,
        label: labelOf(account),
        email: account.identity.email,
        organization: account.identity.organization,
        plan: account.identity.plan,
        signedInAt: account.signedInAt,
      })),

    async connect(providerId, io, { device = false } = {}) {
      const provider = providers[providerId];
      if (!provider) return { ok: false, kind: "unexpected" };
      await start();
      const login =
        device && provider.deviceLogin ? provider.deviceLogin : provider.login;
      const result = await login({
        fetch: host.fetch,
        now: host.now,
        random: host.random,
        openUrl: host.openUrl,
        ...io,
      });
      if (!result.ok) return { ok: false, kind: result.kind };
      const { identity } = result.credentials;
      const id = accountId(providerId, identity);
      const saved = await change((current) =>
        upsert(current, {
          id,
          provider: providerId,
          label: defaultLabel(
            identity,
            current.map((account) => account.label),
            providerId,
          ),
          position: current.length,
          accessToken: result.credentials.accessToken,
          refreshToken: result.credentials.refreshToken,
          expiresAt: result.credentials.expiresAt,
          signedInAt: result.credentials.signedInAt,
          identity,
        }),
      );
      if (!saved.ok) return saved;
      await operation(id, { fresh: true });
      return { ok: true, id };
    },

    rename: (id, label) =>
      change((current) => rename(current, id, label)).then(warn),

    move: (id, delta) =>
      change((current) => move(current, id, delta)).then(warn),

    remove: (id) => change((current) => remove(current, id)).then(warn),

    tick() {
      const now = host.now();
      const working = host.working();
      return readAll(
        accounts
          .filter(
            (account) => !signedOut(account.id) && due(account, now, working),
          )
          .map((account) => account.id),
      );
    },

    refresh(id) {
      const now = host.now();
      const ids = accounts
        .map((account) => account.id)
        .filter((one) => !id || one === id)
        .filter(
          (one) =>
            !signedOut(one) &&
            (running.has(one) ||
              !(now - (attempts.get(one) ?? -Infinity) < MANUAL_GAP_MS)),
        );
      return Object.assign(readAll(ids), { started: ids.length > 0 });
    },
  };
}

let shared = null;

export function sharedStore(host) {
  shared ??= createStore(host);
  return shared;
}
