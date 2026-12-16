import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createStore } from "../mods/headroom/logic/store.js";
import { NOW, fakeHost } from "./helpers/fakes.mjs";

const MINUTE = 60 * 1000;
const VAULT = "/home/test/.config/herdr-app/headroom/vault.json";

const USAGE = {
  claude: "https://api.anthropic.com/api/oauth/usage",
  codex: "https://chatgpt.com/backend-api/wham/usage",
};

const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));

const stored = (provider) => ({
  id: `${provider}:acct-1:org-1`,
  provider,
  label: "work",
  position: 0,
  accessToken: `access-secret-${provider}`,
  refreshToken: `refresh-secret-${provider}`,
  expiresAt: NOW + 60 * MINUTE,
  signedInAt: NOW - MINUTE,
  identity: {
    accountId: "acct-1",
    organizationId: "org-1",
    email: "maxi@example.com",
    organization: null,
    plan: null,
  },
});

async function publishedFor(provider, name) {
  const host = fakeHost({
    respond: (request) =>
      request.url === USAGE[provider]
        ? { status: 200, body: fixture(name) }
        : { status: 404 },
  });
  host.files[VAULT] = JSON.stringify({
    version: 1,
    accounts: [stored(provider)],
  });
  const store = createStore(host);
  await store.start();
  await store.tick();
  return host.state["headroom.readings"];
}

function assertOneMonth(readings, provider, spend) {
  assert.equal(readings.version, 1);
  assert.equal(readings.accounts.length, 1);
  const [reading] = readings.accounts;
  assert.equal(reading.id, `${provider}:acct-1:org-1`);
  assert.equal(reading.provider, provider);
  assert.equal(reading.status, "ok");
  assert.deepEqual(
    reading.windows.map((window) => window.id),
    ["month"],
  );
  assert.deepEqual(reading.windows[0].spend, spend);
}

test("a Codex Enterprise account publishes its one Monthly window with the dollars spent and the limit", async () => {
  const readings = await publishedFor("codex", "codex/spend-enterprise");
  assertOneMonth(readings, "codex", {
    used: 25.709951996803284,
    limit: 4250,
    currency: "USD",
  });
});

test("a Claude account billed by usage publishes its one Monthly window with the dollars spent and the limit", async () => {
  const readings = await publishedFor("claude", "claude/spend");
  assertOneMonth(readings, "claude", {
    used: 42.64,
    limit: 4250,
    currency: "USD",
  });
});
