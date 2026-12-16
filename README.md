# Headroom

A mod for [Herdr](https://herdr.dev/), the native app for running coding
agents. It shows how close each of your Claude and Codex accounts is to its
usage limits: in the sidebar, in the status bar, or in any block of your layout.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/images/hero-light.png" />
    <img src="docs/images/hero-light.png" width="860" alt="Herdr with Headroom: Limits in the sidebar with two accounts, their weekly and 5-hour bars and a note that one more is below, and the strip in the status bar with one item per account" />
  </picture>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#connect-an-account">Connect an account</a> ·
  <a href="#what-you-see">What you see</a> ·
  <a href="#using-it-in-your-own-layout">Your own layout</a> ·
  <a href="#privacy-and-security">Privacy</a>
</p>

## Highlights

- **Every account at once.** Claude (Pro, Max or Enterprise) and Codex
  (ChatGPT) subscriptions side by side, one row each, in the order you choose.
- **Weekly and 5-hour bars**, with the percent used and the time until each
  window resets.
- **A pace mark on every bar.** It sits at the share of the window's time that
  has passed. A fill past the mark means the account runs out before the reset
  at its current rate.
- **Every other limit too.** Claude's per-model weekly windows and Codex's
  additional limits are in the account's view. A per-model limit that is
  reached is said on the row ("Sonnet at limit").
- **Three forms, one mod.** A list in the sidebar, a rail when the sidebar is
  folded, a strip in the status bar.
- **Toasts** when a window reaches 90 % and when it hits its limit.
- **No CLI needed.** It signs in to each account and reads its usage itself:
  no Claude Code, no Codex CLI, no oh-my-pi.
- **Readings for other mods**, published in Herdr's shared state.

## Install

You need Herdr, started once so its home exists, on macOS or Linux, and `jq`
for the layout.

```sh
git clone https://github.com/MaxiLR/herdr-headroom.git
cd herdr-headroom
scripts/install.sh --layout   # install the mod and add the herdr-headroom layout
herdr-app do layout.switch --name herdr-headroom
```

The layout is a copy of your `main` layout with Limits under Agents in the
sidebar and a strip, hidden until you turn it on, in the status bar.

- `scripts/install.sh --dry-run` prints every step and file and changes
  nothing.
- `scripts/install.sh` alone installs only the mod, for
  [a layout of your own](#using-it-in-your-own-layout).
- `headroom update`, from any directory, updates it: it pulls this checkout
  and installs it again. The previous install is moved to
  `<Herdr home>/backups/`, and a layout that already exists is never
  overwritten. The command is `~/.local/bin/headroom`, the one file the
  installer writes outside the Herdr home; remove it too when you
  [undo the install](docs/install.md#undoing).

[Installing](docs/install.md) covers each step, updating, replacing a layout an
earlier version wrote, and undoing the install.

## Connect an account

Open **Accounts and settings** (the three dots in the Limits header) and choose
**Connect account**. An empty list shows the button too.

- **Claude**: approve on Claude's page, copy the code it shows and paste it
  into the dialog.
- **Codex**: approve on OpenAI's page. Your browser then lands on a page that
  does not load: copy its address and paste it into the dialog. Or choose
  **Use a device code instead** and enter the code the dialog shows on OpenAI's
  page.

A Claude login ends 30 days after sign-in. The row warns during the last 3
days, and "Sign in again", in the account's view, renews it. A Codex login does
not end on its own.

[Accounts, reads and notifications](docs/accounts.md) covers labels, how often
accounts are read, and the toasts.

## What you see

| On a row                         | Meaning                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------- |
| Full bar over a thin bar         | The weekly window over the 5-hour window.                                             |
| Bar colour                       | Your theme's `muted` colour below 75 %, `working` from 75 %, `blocked` from 90 %.     |
| Tick on a bar                    | The pace mark: how much of the window's time has passed.                              |
| `41% · 4d 5h`                    | Percent used and time until the reset.                                                |
| "At limit"                       | The window is at 100 %, or the provider says the limit is reached.                    |
| "Sonnet at limit"                | A per-model window is at its limit. In the rail and the strip it is a red dot.        |
| Dimmed, with `12m old · network` | The last read failed. The last reading is kept, with its age and the reason.          |
| "Sign in again"                  | The login ended or was rejected. The stored login is kept until you sign in again.    |
| "3 more"                         | Accounts are cut off below. Scroll, or drag the top edge of Limits to make it taller. |

[What it shows](docs/accounts.md#what-it-shows) has every state and format.

**Click an account** for its view: every window the plan has, the reset's clock
time, a refresh control, and Rename, Sign in again and Remove.

**Accounts and settings** (the detail view, in the reference pages) is the one
place to manage everything: every window of every account, arrows that reorder
them, Rename and Remove behind three dots, the notifications switch and Connect
account. Remove asks first with the mod's own dialog, then deletes the
account's stored login from this computer.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/account-view-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/images/account-view-light.png" />
    <img src="docs/images/account-view-light.png" width="380" align="top" alt="One account's view: its weekly, 5-hour and per-model windows, each with its percentage and reset time, one of them at its limit" />
  </picture>
  &nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/accounts-and-settings-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/images/accounts-and-settings-light.png" />
    <img src="docs/images/accounts-and-settings-light.png" width="380" align="top" alt="Accounts and settings: two accounts with all their windows, arrows and a three-dot menu on each, the notifications switch, Show in status bar and Connect account" />
  </picture>
</p>

**Show in status bar**, a switch in Accounts and settings, turns on the strip
in the installed layout, as in the picture at the top.

## Using it in your own layout

The mod appears only where a layout puts it. This is the block the installer
adds:

```json
{
  "id": "headroom",
  "type": "block",
  "size": { "px": 111 },
  "min": 90,
  "content": { "mod": "headroom", "props": { "fit": "headroom" } }
}
```

`fit` names the block's own id. The list and the rail then size the block to
their first two accounts, and keep a size you drag until the height they need
changes. Without a `form` prop, the block's measured size picks the form:

| Block                | Form  |
| -------------------- | ----- |
| Narrower than 160 px | Rail  |
| Under 48 px tall     | Strip |
| Anything else        | List  |

[Using it in your own layout](docs/layout.md) has every prop and form, the
status row the installer writes, and how another mod or a shell command opens
the views.

## For other mods

The current readings are published in Herdr's shared state under
`headroom.readings`, one entry per account with its status and windows:

```js
import { shared } from "herdr";

const readings = shared("headroom.readings");
const accounts = readings?.version === 1 ? readings.accounts : [];
const weekly = accounts[0]?.windows.find((window) => window.id === "7d");
```

[`headroom.readings`](docs/readings.md) documents every field.

## Privacy and security

You approve the sign-in in your browser. The mod keeps the login in a private
file, reads your usage with it, and publishes the numbers without it. Your email
stays in that file; only Headroom's own views show it.

```mermaid
flowchart TD
  signin["Approve in your browser"] -->|tokens from the provider| vault[("vault.json<br/>readable by you alone")]
  vault -->|used to read usage| shared["headroom.readings<br/>no token, no email"]
  shared --> views["Headroom's views"]
  shared --> mods["Other mods"]
  vault -.->|email, organization| views
```

- **Hosts.** It talks to `api.anthropic.com`, `auth.openai.com` and
  `chatgpt.com`, and only to sign in, refresh a token and read usage. Sign-in
  opens `claude.ai`, `platform.claude.com` or `auth.openai.com` in your
  browser. The Codex browser sign-in ends on a `localhost:1455` address on
  this computer where nothing listens, so that page does not load; the mod
  only reads the code from the address you paste.
- **Logins** are stored in `<Herdr home>/headroom/vault.json`, readable by you
  alone (mode 0600) and outside `mods/`, so sharing the mod folder never
  carries a login. The installer never touches it.
- **Shared state** holds labels, ids, plans and numbers, never a token or an
  email.
- **Programs.** It runs `open` or `xdg-open` for the sign-in page, and `mkdir`,
  `chmod` and `stat` on the vault.

> [!WARNING]
>
> - The sign-in and usage endpoints are undocumented, and the mod signs in with
>   the providers' own first-party client ids (Claude Code's and Codex's),
>   which neither provider has approved for third-party use. Either provider
>   can change or close them without notice.
> - `vault.json` is a login. The Claude token carries inference scope, so a
>   leaked file equals a leaked Claude Code login, and every installed Herdr
>   mod runs as you and could read it.

[What it contacts, stores and runs](docs/privacy.md) lists every address, file
and program.

## Development

```sh
npm ci
npm test               # node --test 'tests/*.test.mjs'
npm run format:check   # prettier --check .
npm run check          # herdr-app check mods/headroom
```

The tests run the logic and the providers under node against fakes of Herdr and
of the providers' responses, draw the forms with `herdr-app check --print-spec`,
and run the installer against temporary Herdr homes, never the live one.
`herdr-app check` loads the mod with empty shared state, the state with no
accounts.

```
mods/headroom/
  main.js      the View: picks a form from props and the measured size
  mod.json     { "place": "none" }
  logic/       plain modules, no gpui-kit or herdr imports
  providers/   claude.js, codex.js, index.js: one adapter per provider
  ui/          one module per form and dialog, and the shared kit
  icons/       the mod's own SVGs
scripts/       install.sh: copies the mod into a Herdr home; optional layout
               headroom: the command behind `headroom update`
tests/         node --test, with fixtures and helpers
```

Written against herdr-app 0.1.15. [`CONTEXT.md`](CONTEXT.md) defines the terms,
[`RECIPE.md`](RECIPE.md) is the brief to build the mod from scratch, and
[`DESIGN.md`](DESIGN.md) and [`PRODUCT.md`](PRODUCT.md) record the design.

## Credits

Headroom is MIT-licensed ([`LICENSE`](LICENSE)). The sign-in, refresh and
usage-read method, its constants and the knowledge of the payloads come from
[oh-my-pi](https://github.com/can1357/oh-my-pi) (MIT). That, and the sources of
the provider logos (the ChatGPT logo and Claude's spark), are in
[`NOTICE`](NOTICE).
