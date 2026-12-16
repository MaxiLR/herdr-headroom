# For other mods: `headroom.readings`

[Back to the README](../README.md)

The current readings are published in Herdr's shared state under
`headroom.readings`, rewritten whenever a reading or an account changes. This
shape is the mod's public interface, and `version` is `1`.

```js
{ version: 1, accounts: [reading, ...] }   // in the person's order
```

A reading:

| Field         | Meaning                                                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | The account's id: `<provider>:<account id>:<organization id>`.                                                                                |
| `provider`    | `"claude"` or `"codex"`.                                                                                                                      |
| `label`       | The account's label, as the person named it.                                                                                                  |
| `plan`        | The plan's name (`"Plus"`, `"Pro"`) as Codex reports it, or `null`. Claude reports none.                                                      |
| `status`      | `"ok"`, `"stale"`, `"error"` or `"signed-out"` (below).                                                                                       |
| `fetchedAt`   | When the windows were read, ms since the epoch; `null` before the first read that worked. For `"signed-out"`: when the ended login was found. |
| `error`       | Only on a failed read: `"network"`, `"auth"` or `"unexpected"`.                                                                               |
| `loginEndsAt` | Claude only: when the login ends, ms since the epoch (sign-in plus 30 days).                                                                  |
| `windows`     | The account's windows; empty before the first read that worked and when signed out.                                                           |

`status`:

- `"ok"`: the last read worked; `windows` are current.
- `"stale"`: with `error`, the last read failed and `windows` and `fetchedAt`
  are those of the last read that worked. Without `error` and with `fetchedAt`
  `null`, the account has not been read yet.
- `"error"`: the last read failed and none has worked yet; no windows.
- `"signed-out"`: the provider rejected the login; no windows until the
  account signs in again.

A window:

| Field          | Meaning                                                                                                                                                                                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | Its kind (below).                                                                                                                                                                                                                                                                                              |
| `label`        | Its name: `"5-hour"`, `"Weekly"`, `"Weekly · Opus"`, `"Review Tasks · 90-minute"`.                                                                                                                                                                                                                             |
| `durationMs`   | The window's length in ms.                                                                                                                                                                                                                                                                                     |
| `usedFraction` | The share used, 0 to 1 (the provider's percent over 100). For `month`: the amount used over the limit, held to 0–1.                                                                                                                                                                                            |
| `resetsAt`     | When it resets, ms since the epoch; `null` when the window has not started.                                                                                                                                                                                                                                    |
| `atLimit`      | Claude: the window is at 100 % or more, and `month` also when the provider says the spend limit is reached. Codex: the provider says the limit is reached, on its fullest window and on any at 100 %; a `month` window when OpenAI says the spend limit is reached or the amount used is at or over the limit. |
| `spend`        | Only on `month`: `{ used, limit, currency }`, with `used` the amount spent and `limit` the limit as numbers in major units (`42.64`, `4250`) and `currency` the currency's upper-case ISO code (`"USD"`). No other window has it.                                                                              |

Window ids:

- `5h`: the 5-hour window; `7d`: the weekly window.
- `month`: a monthly spend limit, the share of the dollars spent. For Claude,
  a plan billed by usage (Enterprise), resetting on the 1st of the month at
  00:00 UTC; only a plan with no 5-hour or weekly window has it. For Codex, a
  workspace's monthly spend limit for the member, there whenever the account
  has one, also next to rate-limit windows, and resetting when OpenAI says.
- `7d:<model>`: a Claude per-model weekly window, `<model>` the model's name
  in lower case with every run of other characters as `-` (`7d:opus`,
  `7d:sonnet`).
- `<n><unit>`: a Codex window of another length, `<unit>` the largest of `d`,
  `h`, `m`, `s` that divides it (`1d`, `90m`).
- `extra:<name>:<length>`: a Codex additional limit, `<name>` its name in lower
  case with every run of other characters as `-`
  (`extra:review-tasks:90m`).

Claude windows come weekly, then 5-hour, then monthly, then per model. Codex
windows come longest first, then monthly, then the additional limits.

`spend` is an addition to the `month` window; `version` is still `1`.

Another mod reads it in its render; Herdr re-renders every mod when shared
state changes:

```js
import { shared } from "herdr";

// `work 41%` for each account read with a weekly window.
function weeklyLines() {
  const readings = shared("headroom.readings");
  const accounts = readings?.version === 1 ? readings.accounts : [];
  return accounts.flatMap((account) => {
    const weekly = account.windows.find((window) => window.id === "7d");
    if (account.status !== "ok" || !weekly) return [];
    return [`${account.label} ${Math.floor(weekly.usedFraction * 100)}%`];
  });
}
```
