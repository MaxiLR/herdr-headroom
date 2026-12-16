import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { read } from "../mods/headroom/providers/codex.js";
import { rowOf } from "../mods/headroom/logic/rows.js";
import { NOW, fakeHost } from "./helpers/fakes.mjs";

const USAGE = "https://chatgpt.com/backend-api/wham/usage";
const TOKEN = "access-secret-1";

const CREDENTIALS = {
  accessToken: TOKEN,
  refreshToken: "refresh-secret-1",
  expiresAt: NOW + 3600000,
  signedInAt: NOW - 3600000,
  identity: {
    accountId: "acct-1",
    organizationId: "acct-1",
    email: "maxi@example.com",
    organization: null,
    plan: "Plus",
  },
};

const fixture = (name) =>
  JSON.parse(
    readFileSync(new URL(`./fixtures/codex/${name}.json`, import.meta.url)),
  );

// Reads the usage once, answered with `answer` (or failing the network when
// `answer` throws), at NOW.
async function readWith(answer) {
  const host = fakeHost({ respond: answer });
  const result = await read(CREDENTIALS, { fetch: host.fetch, now: host.now });
  return { host, result };
}

const answering = (name) =>
  readWith(() => ({ status: 200, body: fixture(name) }));

test("reads the usage with the access token and the account id", async () => {
  const { host } = await answering("five-hour-weekly");
  assert.equal(host.requests.length, 1);
  const [request] = host.requests;
  assert.equal(request.url, USAGE);
  assert.equal(request.method, "GET");
  assert.equal(request.headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(request.headers["ChatGPT-Account-Id"], "acct-1");
});

test("a 5-hour and a weekly window, weekly first", async () => {
  const { result } = await answering("five-hour-weekly");
  assert.deepEqual(result, {
    ok: true,
    plan: "Plus",
    windows: [
      {
        id: "7d",
        label: "Weekly",
        durationMs: 604800000,
        usedFraction: 0.41,
        resetsAt: 1794841200000,
        atLimit: false,
      },
      {
        id: "5h",
        label: "5-hour",
        durationMs: 18000000,
        usedFraction: 0.62,
        resetsAt: 1794480480000,
        atLimit: false,
      },
    ],
  });
});

test("a weekly-only plan reports its week in the primary slot", async () => {
  const { result } = await answering("weekly-only");
  assert.deepEqual(result, {
    ok: true,
    plan: "Free",
    windows: [
      {
        id: "7d",
        label: "Weekly",
        durationMs: 604800000,
        usedFraction: 0,
        resetsAt: null,
        atLimit: false,
      },
    ],
  });
});

test("a reached limit marks the fullest window", async () => {
  const { result } = await answering("limit-reached");
  assert.deepEqual(result, {
    ok: true,
    plan: "Pro",
    windows: [
      {
        id: "7d",
        label: "Weekly",
        durationMs: 604800000,
        usedFraction: 0.74,
        resetsAt: 1794700000000,
        atLimit: false,
      },
      {
        id: "5h",
        label: "5-hour",
        durationMs: 18000000,
        usedFraction: 0.985,
        resetsAt: 1794475800000,
        atLimit: true,
      },
    ],
  });
});

test("a reached limit marks every window at 100 %, clamped to 1", async () => {
  const { result } = await answering("limit-reached-full");
  assert.deepEqual(result, {
    ok: true,
    plan: "Plus",
    windows: [
      {
        id: "7d",
        label: "Weekly",
        durationMs: 604800000,
        usedFraction: 1,
        resetsAt: 1794700000000,
        atLimit: true,
      },
      {
        id: "5h",
        label: "5-hour",
        durationMs: 18000000,
        usedFraction: 1,
        resetsAt: 1794475800000,
        atLimit: true,
      },
    ],
  });
});

test("additional rate limits follow the general windows", async () => {
  const { result } = await answering("additional");
  assert.deepEqual(result, {
    ok: true,
    plan: "Pro",
    windows: [
      {
        id: "7d",
        label: "Weekly",
        durationMs: 604800000,
        usedFraction: 0.1,
        resetsAt: 1794900000000,
        atLimit: false,
      },
      {
        id: "5h",
        label: "5-hour",
        durationMs: 18000000,
        usedFraction: 0.2,
        resetsAt: 1794480000000,
        atLimit: false,
      },
      {
        id: "extra:gpt-5-3-codex-spark:7d",
        label: "GPT-5.3-Codex-Spark · Weekly",
        durationMs: 604800000,
        usedFraction: 0.3,
        resetsAt: 1794900000000,
        atLimit: false,
      },
      {
        id: "extra:gpt-5-3-codex-spark:5h",
        label: "GPT-5.3-Codex-Spark · 5-hour",
        durationMs: 18000000,
        usedFraction: 1,
        resetsAt: 1794477600000,
        atLimit: true,
      },
      {
        id: "extra:review-tasks:90m",
        label: "Review Tasks · 90-minute",
        durationMs: 5400000,
        usedFraction: 0.12,
        resetsAt: 1794474600000,
        atLimit: false,
      },
    ],
  });
});

test("an unknown window length is named by its length", async () => {
  const { result } = await answering("unknown-length");
  assert.deepEqual(result, {
    ok: true,
    plan: null,
    windows: [
      {
        id: "1d",
        label: "1-day",
        durationMs: 86400000,
        usedFraction: 0.25,
        resetsAt: 1794520800000,
        atLimit: false,
      },
      {
        id: "3h",
        label: "3-hour",
        durationMs: 10800000,
        usedFraction: 0.5,
        resetsAt: 1794477600000,
        atLimit: false,
      },
    ],
  });
});

test("401 is an ended login", async () => {
  const { result } = await readWith(() => ({
    status: 401,
    body: { error: `bad token ${TOKEN}` },
  }));
  assert.deepEqual(result, { ok: false, kind: "auth" });
});

test("a rejected fetch is a network failure", async () => {
  const { result } = await readWith(() => {
    throw new Error(`connection reset while sending ${TOKEN}`);
  });
  assert.deepEqual(result, { ok: false, kind: "network" });
  assert.ok(!JSON.stringify(result).includes(TOKEN));
});

test("a 500 is unexpected and never carries its body", async () => {
  const { result } = await readWith(() => ({
    status: 500,
    body: `internal error for Bearer ${TOKEN}`,
  }));
  assert.deepEqual(result, { ok: false, kind: "unexpected" });
  assert.ok(!JSON.stringify(result).includes(TOKEN));
});

test("a body that is not an object is unexpected", async () => {
  for (const body of ["ok", [1, 2], null]) {
    const { result } = await readWith(() => ({
      status: 200,
      body: JSON.stringify(body),
    }));
    assert.deepEqual(result, { ok: false, kind: "unexpected" }, String(body));
  }
});

test("the plan reads as words", async () => {
  const planOf = async (plan_type) => {
    const body = { ...fixture("five-hour-weekly"), plan_type };
    const { result } = await readWith(() => ({ status: 200, body }));
    return result.plan;
  };
  assert.equal(
    await planOf("self_serve_business_prolite"),
    "Self serve business prolite",
  );
  assert.equal(await planOf("plus"), "Plus");
});

const DAY_MS = 86400000;

const spendReply = (individual_limit, extra = {}) => ({
  ...fixture("spend-enterprise"),
  spend_control: { reached: false, individual_limit },
  ...extra,
});

const enterpriseLimit = () =>
  fixture("spend-enterprise").spend_control.individual_limit;

const replying = (body) => readWith(() => ({ status: 200, body }));

const monthOf = (result) =>
  result.windows.find((window) => window.id === "month");

test("an Enterprise spend limit is the only window, a Monthly one", async () => {
  const { result } = await answering("spend-enterprise");
  assert.deepEqual(result, {
    ok: true,
    plan: "Ent26",
    windows: [
      {
        id: "month",
        label: "Monthly",
        durationMs: 31 * DAY_MS,
        usedFraction: 25.709951996803284 / 4250,
        resetsAt: 1798761600000,
        atLimit: false,
        spend: { used: 25.709951996803284, limit: 4250, currency: "USD" },
      },
    ],
  });
});

test("a Team seat keeps its weekly window first and Monthly second", async () => {
  const { result } = await answering("spend-team");
  assert.deepEqual(result, {
    ok: true,
    plan: "Team",
    windows: [
      {
        id: "7d",
        label: "Weekly",
        durationMs: 604800000,
        usedFraction: 0.3,
        resetsAt: 1794733200000,
        atLimit: false,
      },
      {
        id: "month",
        label: "Monthly",
        durationMs: 30 * DAY_MS,
        usedFraction: 0.241,
        resetsAt: 1796083200000,
        atLimit: false,
        spend: { used: 120.5, limit: 500, currency: "USD" },
      },
    ],
  });
  const row = rowOf(
    {
      id: "codex-1",
      provider: "codex",
      label: "maxi",
      status: "ok",
      fetchedAt: NOW,
      loginEndsAt: null,
      windows: result.windows,
    },
    NOW,
  );
  assert.equal(row.weekly.id, "7d");
});

test("spend amounts given as numbers read the same as strings", async () => {
  const { result } = await replying(
    spendReply({ ...enterpriseLimit(), used: 50, limit: 200, unit: "eur" }),
  );
  assert.deepEqual(monthOf(result).spend, {
    used: 50,
    limit: 200,
    currency: "EUR",
  });
  assert.equal(monthOf(result).usedFraction, 0.25);
});

test("without reset_at the month resets after reset_after_seconds", async () => {
  const { reset_at, ...limit } = enterpriseLimit();
  const { result } = await replying(
    spendReply({ ...limit, reset_after_seconds: 1609200 }),
  );
  assert.equal(monthOf(result).resetsAt, Date.UTC(2026, 11, 1));
  assert.equal(monthOf(result).durationMs, 30 * DAY_MS);
});

test("a reset on 1 March makes a 28-day February", async () => {
  const { result } = await replying(
    spendReply({ ...enterpriseLimit(), reset_at: Date.UTC(2027, 2, 1) / 1000 }),
  );
  assert.equal(monthOf(result).resetsAt, Date.UTC(2027, 2, 1));
  assert.equal(monthOf(result).durationMs, 28 * DAY_MS);
});

test("a reset off a month boundary takes the month before it", async () => {
  const { result } = await replying(
    spendReply({
      ...enterpriseLimit(),
      reset_at: Date.UTC(2027, 2, 15, 12) / 1000,
    }),
  );
  assert.equal(monthOf(result).durationMs, 31 * DAY_MS);
});

test("a reset_after_seconds reset just past 1 February still makes a 31-day January", async () => {
  const { reset_at, ...limit } = enterpriseLimit();
  const host = fakeHost({
    now: Date.UTC(2027, 0, 16) + 400,
    respond: () => ({
      status: 200,
      body: spendReply({ ...limit, reset_after_seconds: 16 * 86400 }),
    }),
  });
  const result = await read(CREDENTIALS, { fetch: host.fetch, now: host.now });
  assert.equal(monthOf(result).resetsAt, Date.UTC(2027, 1, 1) + 400);
  assert.equal(monthOf(result).durationMs, 31 * DAY_MS);
});

test("a reset_after_seconds reset just short of 1 March still makes a 28-day February", async () => {
  const { reset_at, ...limit } = enterpriseLimit();
  const host = fakeHost({
    now: Date.UTC(2027, 1, 14) - 400,
    respond: () => ({
      status: 200,
      body: spendReply({ ...limit, reset_after_seconds: 15 * 86400 }),
    }),
  });
  const result = await read(CREDENTIALS, { fetch: host.fetch, now: host.now });
  assert.equal(monthOf(result).resetsAt, Date.UTC(2027, 2, 1) - 400);
  assert.equal(monthOf(result).durationMs, 28 * DAY_MS);
});

test("with no reset at all the month is the one now falls in", async () => {
  const { reset_at, reset_after_seconds, ...limit } = enterpriseLimit();
  const host = fakeHost({
    now: Date.UTC(2027, 1, 10, 9),
    respond: () => ({ status: 200, body: spendReply(limit) }),
  });
  const result = await read(CREDENTIALS, { fetch: host.fetch, now: host.now });
  assert.equal(monthOf(result).resetsAt, null);
  assert.equal(monthOf(result).durationMs, 28 * DAY_MS);
});

test("a reached spend control marks the month at its limit", async () => {
  const body = spendReply(enterpriseLimit());
  body.spend_control.reached = true;
  const { result } = await replying(body);
  assert.equal(monthOf(result).atLimit, true);
  assert.equal(monthOf(result).usedFraction, 25.709951996803284 / 4250);
});

test("spending the whole limit marks the month at its limit", async () => {
  const { result } = await replying(
    spendReply({ ...enterpriseLimit(), used: "4250" }),
  );
  assert.equal(monthOf(result).atLimit, true);
  assert.equal(monthOf(result).usedFraction, 1);
});

test("spending past the limit holds the bar full and keeps the real amount", async () => {
  const { result } = await replying(
    spendReply({ ...enterpriseLimit(), used: "5100.25" }),
  );
  assert.equal(monthOf(result).atLimit, true);
  assert.equal(monthOf(result).usedFraction, 1);
  assert.equal(monthOf(result).spend.used, 5100.25);
});

test("a spend limit without a usable limit or used amount gives no window", async () => {
  const limit = enterpriseLimit();
  const { limit: _limit, ...noLimit } = limit;
  const { used: _used, ...noUsed } = limit;
  const replies = {
    "missing limit": spendReply(noLimit),
    "zero limit": spendReply({ ...limit, limit: "0" }),
    "negative limit": spendReply({ ...limit, limit: -10 }),
    "text limit": spendReply({ ...limit, limit: "lots" }),
    "null limit": spendReply({ ...limit, limit: null }),
    "missing used": spendReply(noUsed),
    "text used": spendReply({ ...limit, used: "some" }),
    "no individual limit": {
      ...fixture("spend-enterprise"),
      spend_control: { reached: false },
    },
    "null individual limit": spendReply(null),
    "no spend control": {
      ...fixture("spend-enterprise"),
      spend_control: undefined,
    },
    "null spend control": {
      ...fixture("spend-enterprise"),
      spend_control: null,
    },
  };
  for (const [name, body] of Object.entries(replies)) {
    const { result } = await replying(body);
    assert.deepEqual(result, { ok: true, plan: "Ent26", windows: [] }, name);
  }
});

test("Monthly sits between the rate-limit and the additional windows", async () => {
  const body = {
    ...fixture("additional"),
    spend_control: fixture("spend-enterprise").spend_control,
  };
  const { result } = await replying(body);
  assert.deepEqual(
    result.windows.map((window) => window.id),
    [
      "7d",
      "5h",
      "month",
      "extra:gpt-5-3-codex-spark:7d",
      "extra:gpt-5-3-codex-spark:5h",
      "extra:review-tasks:90m",
    ],
  );
  for (const window of result.windows) {
    assert.equal("spend" in window, window.id === "month", window.id);
  }
});
