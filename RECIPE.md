# Headroom

A quiet block that tells you, for every Claude and Codex account you have
connected, how close each of its limit windows is to its limit. Each account is
a row with its provider's mark and its label, a full bar for its weekly window
over a thin bar for its 5-hour window, a small tick on each bar where the clock
is in that window, and one line of numbers: the percent used and the time until
the window resets. Bars turn the theme's working colour from 75 % and its
blocked colour from 90 %, and a toast says so at 90 % and at the limit. The
same mod folds into a rail of marks and percents, a one-line strip for a status
bar, a view of each account alone with its own actions, and a detail view with
every window of every account.

![Headroom](preview.png)

## What you see

Every colour is a `theme()` colour by name but one: Claude's orange, `#D97757`,
on Claude's spark. Text is the theme's UI font unless it says mono, which is
the terminal font (`settings().font_family`, else `JetBrains Mono`).

**Bars, everywhere.** A rounded track, `foreground` at 10 % opacity, with a
rounded fill from the left. Full bars are 6 px tall (5 px in the rail and the
strip), thin bars 3 px. A fill that is not empty is at least 3 px wide. Fill by
level: normal `muted`, high `working`, critical and limit `blocked`. The number
beside a bar: normal `muted`; the other levels their fill colour mixed 22 %
toward `foreground`. The pace mark is a 2 px wide `foreground` tick in a 1.5 px
halo of the colour behind the bar, centred on the bar: it reaches 2 px beyond
it above and below (1 px in the rail and the strip). A failed read's bars are
at 40 % opacity with no pace mark. Provider marks are the providers' own
logos, from the mod's own `mods/headroom/icons/`: the ChatGPT logo
(`chatgpt.svg`) in `foreground` for Codex, Claude's spark (`claude.svg`) in
`#D97757` for Claude.

**List** (the default; a sidebar block, 268 px wide in Herdr's `main`). Ground
`chrome`, a 1 px `border` line on its top edge that shows the boundary drags.

- Header, 41 px: "Limits" at 11.5 px medium in `dim` on the left (16 px in, 14
  px from the top); on the right a 22 px control with three dots (14 px,
  `muted`), tooltip "Accounts and settings", `hover` ground, that opens the
  detail view.
- Each account, 8 px in from the block, with 8 px of its own padding at the
  sides, 3 px above and 6 px below: a 26 px label line (14 px mark, 8 px gap,
  the label at 13 px in `foreground`, and on the right a note at 11 px), then
  the pair of bars 6 px apart, then a 14 px numbers line 6 px below at 11 px
  in `muted`: the weekly window's
  numbers on the left (`41% · 4d 6h`), the 5-hour window's on the right
  (`5-hour 62% · 1h 48m`); the percent in its level's number colour, the `·`
  in `dim`. Below 220 px wide the 5-hour numbers drop the word "5-hour". A plan
  with one window shows one bar and `23% · resets in 5d 2h`. Two bars at most:
  a per-model weekly window is never a bar on the row, nor the rail's or the
  strip's percent. When one is at its limit, its words take the place of the
  week's reset time, in the critical number colour and cut with an ellipsis
  when they do not fit: `41% · Fable at limit`, `41% · 2 models at limit`.
- Notes: a failed read, `12m old · network` in `muted`; a Claude login in its
  last 3 days, `Login ends in 2 days` in the high number colour. A signed-out
  account: the label in `muted`, "Sign in again" at 11 px in `accent` on the
  right (its own control, its target 5 px above and below the word and 6 px
  each side, taken back by its margins so nothing moves), `Login ended Nov 9`
  on a 14 px line below, and no bars.
- No accounts: "No accounts yet" (13 px medium, `foreground`), "Connect a
  Claude or Codex account to see how close it is to its limits." (12 px,
  `muted`), and a 28 px "Connect account" button with Herdr's plus icon, a
  1 px `input` border and 8 px corners.
- The list fills its block; the header stays and the accounts scroll under it.
  When accounts are cut off below, a 31 px band on the bottom edge, `chrome`
  fading in from clear over its top 8 px, says how many: "3 more" at 11 px in
  `muted` and Herdr's 11 px chevron-down in `dim`, 5 px apart, centred 11 px
  above the edge. It is not a control and is gone once the last account is in
  view.
- With `fit` the block is as tall as the line, the header and the first two
  accounts (111 px for one account with one bar, 120 px with both bars, 190 px
  for two), 17 px more for the hint with three or more (207 px).
- A click on an account opens its account view.

**Rail** (a block narrower than 160 px; Herdr's folded sidebar). Ground
`chrome`, the same 1 px line on its top edge, 4 px top and bottom. Each
account, 8 px by 6 px of padding: a 16 px line with the 14 px mark on the left
and the percent of the fuller of its weekly and 5-hour window on the right (11
px, its level's number colour; one at its limit counts as fuller), then `5h` in
`dim` at 10.5 px when that is the 5-hour window; under it the pair of bars, 4
px apart. A per-model window at its limit puts a 5 px `blocked` dot on the
mark's upper right corner, 2 px above its box and 3 px beyond it, in a 1.5 px
ring of the ground; the hover names the model. Below 60 px wide only the mark,
centred. A signed-out account: the mark at 45 % opacity and a 14 px "!" badge
(10.5 px bold in the high number colour on `working` at 15 %), no bars. No
accounts: one 28 px control with the plus icon. When accounts are cut off
below, a 16 px band on the bottom edge (6 px of fade) reads `+3` at 10.5 px in
`muted`, 1 px above the edge, and its hover says `3 more accounts`. With `fit`
the block is 97 px for two accounts with both bars, 103 px with the hint. A
click on an account opens its account view.

**Strip** (a block under 48 px tall; a status bar, 28 px tall in Herdr's
`main`). Ground `chrome` with the status bar's 1 px `border` line on its top
edge, text 11.8 px in `muted`, 14 px padding each side. One line of 22 px
items, 16 px apart: the 12 px mark, the label, the 44 px wide pair of bars (5 px
and 3 px, 4 px apart), the percent of the fuller of the weekly and the 5-hour
window and the `5h` tag at 10.5 px, 6 px between parts; the rail's dot on the
mark for a per-model window at its limit. When another shown block comes before
it in its row, it starts with a 1 px by 14 px rule in `dim` (2 px from the
edge, 16 px before the first item). A label is at most 92 px wide, cut with an
ellipsis. When the line is too narrow the labels go first, then the bars; when
the items still do not fit, the accounts at the end are left out and counted
in a "+N" item after the last one shown, in the items' text, not pressable,
its tooltip and spoken name "N more accounts". The first account is always
drawn. A signed-out account: the faded mark and the "!" badge. No accounts:
the words "Connect account". A click on an account opens its account view.

**Detail view** (a 380 px popup; also a dialog or a pane). Ground `popover`,
text 13 px.

- Header, 46 px: "Limits" at 14 px semibold, `Read 2m ago` (or `Read just
now`) at 11.5 px in `muted`, and a 26 px refresh control with a 14 px icon.
- Each account, separated by a 1 px `border` rule, 16 px in, 11 px above and 13
  px below, the whole of it a button with the `hover` ground that opens its
  account view: a 24 px line with the 16 px mark, the label at 13 px medium,
  the plan at 12 px in `muted` (`Plus`), a spacer, why the last read failed or
  "Sign in again" in `accent`, then, 2 px apart, with two accounts or more two
  22 px arrows (14 px icons in `muted`; at 35 % and doing nothing where the
  account cannot move) and always a 22 px control with three dots, tooltip
  "Rename or remove". Then the email and organization at 11.5 px in `muted`
  (`name@example.com · Example`), 24 px in.
- The three dots open a menu under them, at their right edge, 2 px below: 176
  px wide, 5 px padding, `popover` with a 1 px `input` border, 10 px corners and
  a large shadow, text 12.8 px. Two 31 px rows, 8 px in, 7 px corners, `hover`
  ground: a 14 px pencil in `muted` and "Rename" in `foreground`, then a 14 px
  trash can and "Remove" in the critical number colour, 9 px apart. A press
  outside or Esc closes it. Rename turns the label and plan into a 24 px field
  with the text selected; Remove asks as the account view does.
- Each window: a 16 px line at 12 px with its name in `muted`, the percent (or
  "At limit") in its level's number colour, `resets in 4d 6h` (or `not
started`) and the reset's clock time (`16:20` today, `Mon 20:30` within 6
  days; a reset more than 6 days away shows its date, `Dec 31 19:00`) at
  11.5 px in `muted`; the bar 6 px below. After a failed read the percent is
  shown alone, as in the account view: no time to a reset, no clock time. From
  520 px wide each window is one line: name 120 px, bar, percent 56 px, reset
  104 px, time 84 px. Below 340 px the clock time goes. Windows: the general
  ones longest first, then per model, then the others.
- A Monthly window's dollars, "$42.64 of $4,250.00 spent" at 11.5 px in
  `muted`, 8 px after its name on the name line, when they fit by the strip's
  width estimate: stacked, in what the line leaves after the percent, the reset
  and the clock time, 8 px apart; on one line, in the name's 120 px column and
  every px past 520, which the name and the dollars then take from the bar.
  Where they do not fit, and always below 340 px, the dollars give way before
  the clock time does, and the name carries them in its tooltip
  (`Monthly · $42.64 of $4,250.00 spent`). The other windows keep their
  120 px name column.
- `Login ends Dec 5` at 11.5 px, 12 px below the windows, in the high number
  colour in its last 3 days (`Login ends in 2 days`); `Login ended Nov 9` for a
  signed-out account.
- Footer, 1 px `border` rule above, 16 px by 12 px: a 30 by 18 px switch (the
  track on `input` with an `accent` layer over it, the knob on `muted` with an
  `accent_foreground` layer over it; each layer's opacity 1 when on and 0 when
  off, so the colours cross-fade over the knob's 160 ms `ease-out` slide),
  "Notify at 90% and at the limit" at 12 px in `muted`. The switch and its
  label are one line, and the whole line turns it: a 4 by 6 px hit padding
  taken back by negative margins, 7 px corners, the `hover` ground and the
  pressed look. When the shown layout has a `headroom-strip` block, 10 px
  under it the same switch and "Show in status bar", on while that block is
  shown, which shows and hides it (28 px more footer); and, centred on them at
  the right, a 30 px "Connect account" button on `raised` with an `input`
  border, below 340 px wide a 30 px square with the plus alone.
- The popup is as tall as its accounts, at most 640 px; past that they scroll.
  It closes itself when it opens an account view or the connect dialog.

**Account view** (a 380 px popup, as tall as its content up to 640 px; past
that its windows scroll). Ground `popover`, text 13 px.

- Header, 12 px down, 16 px in: a 26 px line with the 16 px mark, the label at
  14 px semibold (`muted` when signed out), the plan at 12 px in `muted`, and
  on the right the age of the reading at 11.5 px in `muted` (`Read 2m ago`, or
  `12m old · network` after a failed read) and a 26 px refresh control. Under
  it, 40 px in, the email and organization at 11.5 px in `muted`.
- Each window, 13 px below the last, 16 px in: its name at 12 px in
  `foreground` (a Monthly window's dollars, "$42.64 of $4,250.00 spent", at
  11.5 px in `muted` on the right of that line, 12 px after it, never cut: the
  name is cut instead), its bar 6 px below (full, or thin for the 5-hour
  window), and 6 px below that a 14 px line at 11 px in `muted`: the percent
  (or "At limit") in its level's number colour, `·` in `dim`, `resets in 4d 6h`
  (or `not started`), and the clock time on the right, as in the detail view
  (`16:20`, `Mon 20:30`, `Dec 31 19:00`). A failed read: the bars dimmed,
  the percents alone. Not read yet: a pair of empty tracks. Signed out: no
  bars.
- When a bar carries its pace mark, 14 px below: an 18 px key (a full bar half
  filled, its tick at the middle) and "The line on a bar marks how much of its
  time has passed." at 11.5 px in `muted`.
- `Login ends Dec 5` at 11.5 px, 12 px below, in the high number colour in its
  last 3 days (`Login ends in 2 days`); `Login ended Nov 9` for a signed-out
  account.
- Actions, after a 1 px `border` rule, 16 px by 12 px, 8 px apart: 30 px
  buttons with 8 px corners on `raised` with an `input` border, 12.5 px medium:
  Rename, Sign in again (on `solid` for a signed-out account) and, at the
  right, Remove in the critical number colour. Rename turns the label into a
  24 px field with the text selected.
- Last, after a 1 px `border` rule, a 38 px row: "Accounts and settings" at 12
  px in `muted`, a chevron on the right.
- It closes itself when it opens another view (the detail view, the connect
  dialog for Sign in again); Remove's dialog opens over it.

**Remove dialog** (a 380 px dialog over the view that asks). Ground `popover`,
18 px padding, text 13 px. Title "Remove work?" at 15 px semibold, `Esc` at 11
px in `dim` on the right; 10 px below, the account's 14 px mark and, 6 px
after it, its email in `foreground` ("A Claude account" or "A Codex account"
without one); 6 px below, "Its stored login is deleted from this computer." in
`muted` on 19 px lines; 20 px below, at the right, 8 px apart, two
32 px buttons with 8 px corners, 14 px in, 12.5 px medium: Cancel on `raised`
with an `input` border, and Remove on `blocked` in `solid_foreground`, 98 px
at least so it keeps its width with its spinner. Enter removes, Esc cancels.
While the login is deleted, Herdr's 12 px spinner in `solid_foreground` comes
6 px before "Remove" and both buttons are disabled at 45 % opacity, with no
hover or pressed look; a second Enter, Esc or press does nothing.

**Connect dialog** (a 420 px dialog). Ground `popover`, 18 px padding. Title at
15 px semibold ("Connect an account", "Connect Claude", "Connect Codex"), `Esc`
at 11 px in `dim` on the right, a back chevron with the tooltip "Back" once a
provider is chosen.

- Choose: two 56 px rows with a 1 px `input` border and 9 px corners, the 22 px
  mark, the name, "Sign in with your Claude account" / "Sign in with your
  ChatGPT account" at 12 px in `muted`, and a chevron; under them "You sign in
  on the provider's own page, in your browser. The login stays on this
  computer, in a file only you can read."
- Claude: "Your browser opened Claude's sign-in page. Approve there, then copy
  the code it shows you."; the sign-in address in mono at 11.5 px in a 36 px
  field with Copy (58 px at least, one width as "Copy" and as "Copied") and
  Open; a 36 px field "Paste the code"; "The whole address of the page that
  shows the code works too."; Cancel and Connect (on `solid`, disabled at 45 %
  until a code is pasted, a spinner while it is checked, 98 px at least so it
  keeps one width with the spinner and without).
- Codex, the browser step first, drawn as Claude's: "Your browser opened
  OpenAI's sign-in page. Approve there. Your browser then lands on a page that
  won't load: copy its address."; the sign-in address with Copy and Open; a
  36 px field "Address from your browser" (placeholder
  `http://localhost:1455/auth/callback?code=…`); "The page says it can't
  connect. That's expected: its address carries the code. The code alone works
  too."; Cancel and Connect, with "Use a device code instead" on the left at
  12 px in `muted`, underlined, a quiet word with the `hover` ground rather
  than a button.
- Codex with a device code: "Your browser opened OpenAI's sign-in page. Enter
  this code there."; the device code in mono at 22 px medium in a 56 px box
  with Copy; the address with Copy and Open; Herdr's spinner in `working` with
  "Waiting for you to approve" and `stops in 14m`; "Sign in with the browser
  instead" where the other step has its word, and Cancel.
- Sign in again for a Codex account opens the browser step.
- A failure is one line at 12 px in the critical number colour, and the
  primary button becomes "Start again".

## How it behaves

**Levels.** Normal below 75 %, high from 75 %, critical from 90 %, at its limit
at 100 % or when the provider says the limit is reached. The percent is rounded
down. Levels are told apart by the number and the words as well as the colour:
a window at its limit reads "At limit" in the list and the detail view.

**Pace mark.** At `1 - (resetsAt - now) / duration`, clamped to the bar. A
window with no reset time has not started: no mark, and `not started`.

**Labels.** An account's label is the person's own, else the email's name part
(with the organization or plan when another account has that name), else the
organization or plan, else the provider's name ("Claude", "Codex"): a label is
never empty. A stored empty label is shown as the provider's name.

**Account states.**

- Not read yet: empty tracks, no numbers.
- Read: the bars and numbers.
- Read failed: the last good bars dimmed, the numbers without the time, and
  the age and reason (`12m old · network`, `sign-in`, `unexpected`).
- Login ending (Claude, last 3 days): the note `Login ends in 2 days`.
- Signed out (the provider refused the refresh): "Sign in again", no bars.

**Clicks.** An account in the list, the rail, the strip or the detail view
opens its account view as a popup. The list's three dots and the account
view's "Accounts and settings" open the detail view as a popup. "Sign in again"
and "Connect account" open the connect dialog (for "Sign in again", straight
at that account's provider). A popup that opens another view closes itself
first: the account view when it opens the detail view or the connect dialog,
the detail view when it opens an account view or the connect dialog. The
refresh control reads every account now (in the account view, that account)
and is Herdr's spinner while that read runs; an account read less than 30
seconds ago is not read again, and a refresh that reads none does not spin.
The switches, turned from their whole line, turn toasts on and off for every
copy, and show and hide the strip's block. The detail view's arrows move an
account up or down; its three dots give Rename and Remove. In the account view: Rename
(Enter keeps, Esc leaves it), Sign in again, Remove. Remove asks first in the
mod's own dialog ("Remove work?" / "Its stored login is deleted from this
computer.") over the view that asks, which stays open; the dialog deletes the
account and closes, and the account view closes itself once its account is no
longer connected. In the connect dialog Esc closes it; Copy reads "Copied" and
turns back to "Copy" after 2 s (a second copy starts the 2 s again); Open opens
the address in the browser. "Use a device code instead" stops the browser
sign-in and starts the device-code one; "Sign in with the browser instead"
stops that and starts the browser sign-in anew.

**Hovers.** Accounts and controls take the `hover` ground. In the rail and the
strip the hover names the account and gives its numbers:
`work: Weekly 41% · 4d 6h, 5-hour 62% · 1h 48m`; `work: Not read yet`;
`work: Sign in again`; a failed read adds `· Read failed: 12m old · network`;
a per-model window at its limit adds `, Fable at limit`; a Monthly window gives
its dollars after its percent,
`work: Monthly 1% · $42.64 of $4,250.00 spent · resets in 15d 9h`. A list
row's spoken text names the same numbers, the dollars too:
`work, Monthly 1% used, $42.64 of $4,250.00 spent, resets in 15d 9h`. A label,
an email and organization, a plan or a window's name that can be cut in its
place (in the list, the account view and the detail view) carries its whole
text as a tooltip, judged with the strip's width estimate; short text carries
none.

**Presses.** Every pressable answers at once, on pointer-down, with no
transition, and each pressed look matches its hover. Rows, icon controls, the
three dots, menu rows, the switches' lines, the account view's last row, the
provider choices, Copy, Open and the two words that switch the Codex sign-in
take the `selected` ground. The buttons that
hover on `selected` (Rename, Sign in again and Remove in the account view,
Connect account in the detail view) take `selected` mixed 6 % toward
`foreground` (`mix()`, its alpha moved 6 % too). Solid, red and dialog
buttons, which hover at 88 %, fall to 72 % opacity; the word "Sign in again"
in a row to 70 %. A press on a control inside a row does not give the row its
pressed look. Disabled controls (a dimmed arrow, Connect while it is empty or
checking, Remove's dialog while it removes) have no pressed look.

**What moves.** A new reading slides the fill's width and the pace mark over
250 ms, ease-in-out. A bar's track, fill and pace mark are named for their
account (and window), not for the row's place, so a reorder or a removal
moves no bar. The switch's knob slides over 160 ms `ease-out`, and its colour
layers cross-fade in step. The spinner turns natively. Countdowns redraw once
a minute.

**Freshness.** Each copy checks once a minute and when it starts. An idle
account is read when its last read is 5 minutes old; an active one sooner,
Claude after 2 minutes and Codex after 1. An account is active while an agent
in Herdr is working (`agents()`, any agent), while its last read changed a
window's numbers (its share used, whether it has started or is at its limit,
or which windows there are), or while a window is from 75 % up to, but not
at, its limit. A failed read waits 5 minutes whatever else holds. After a
read that worked, a window whose reset time has passed is read at once. A
read due within 5 seconds of a check is made at that check, so a late timer
never skips a minute. All copies share one store, so one read serves them
all. An access token that expires within 5 minutes is refreshed first, and
once more after a 401.

**Toasts** (Herdr's toast mod draws them). `work is at 91% of its weekly limit`
(warning) at 90 %, `work reached its 5-hour limit` (error) at the limit, each
with `Resets in 2h 5m`. Once per account, window, reset period and threshold;
a jump past both posts the limit toast only. Clicking one does nothing.

## Built from

- `mods/headroom/`: `main.js` (the View), `mod.json` `{ "place": "none" }`,
  `logic/` (plain modules, no gpui-kit or herdr imports: form choice, fit, the
  hint, levels, pace, colours, rows, words, toasts, accounts, vault, store,
  readings, publish, host, PKCE, SHA-256, connect, remove, and the data of the
  list, rail, strip, account view and detail view), `providers/` (`claude.js`,
  `codex.js`, `index.js`), `ui/` (`list`, `rail`, `strip`, `account`,
  `detail`, `menu`, `field`, `remove`, `connect`, `kit`), `icons/`
  (`chatgpt.svg`, `claude.svg`, `arrow-up.svg`, `arrow-down.svg`, `more.svg`,
  `pencil.svg`, `refresh.svg`, `trash.svg`).
- `scripts/install.sh --layout [name]` writes `layouts/herdr-headroom.json` by
  default (a name of letters, digits, `-` or `_`): Herdr's `main.json` with the
  block `{ "id": "headroom", "type": "block", "size": { "px": 111 }, "min": 90,
"content": { "mod": "headroom", "props": { "fit": "headroom" } } }` last in
  `sidebar-lists`, and the `status` block in a row at a weight of 3 beside the
  hidden `headroom-strip` block at a weight of 2, 120 to 720 px.
- One copy per block. `main.js` picks the form: `props.connect` → the connect
  dialog; `props.remove` → the remove dialog; `props.form` of `list`, `rail`,
  `strip` or `detail`, or `account` with `props.account` → that form; else the
  root's measured size (`on_size_change`): rail below 160 px wide, strip below
  48 px tall, list otherwise and before the first measure.
- Props: `form` (`auto`, `list`, `rail`, `strip`, `detail`, `account`);
  `account` (the id of the account the account view shows); `fit` (the id of
  the block holding the copy: the list and the rail call
  `run("layout.resize", { id, px })` with the height of the line, the header
  and their first two accounts, 17 px more for the list's hint and 6 px more
  for the rail's when more are cut off, at least 48 px so a folded rail
  unfolds to the list, once per height, from `on_size_change`; without it they
  never resize their block); `connect` (`{ provider?, account? }`, the connect
  dialog); `remove` (an account's id, the remove dialog); `overlay` (Herdr's).
- `herdr`: `props`, `theme`, `settings`, `appHome`, `readTextFile`,
  `writeTextFile(path, text, expected)`, `exec`, `shared`, `setShared`,
  `notify`, `layout`, `run`, `openOverlay`, `closeOverlay`, `agents` (whether
  one is working). The global `fetch`, `process.platform` (`macos`, `linux`,
  `windows`, known before a window opens, unlike `window()`'s),
  `crypto.getRandomValues`, `btoa`, `Buffer`, `URLSearchParams`.
- gpui-kit `View`, `div`, `svg`, `Background`, `PathBuilder` (the hint's
  fade); gpui-base `h_flex`, `v_flex`, `Switch`, `Input`, `InputState`,
  `Popover` (the three dots' menu). `cx.spawn`, `cx.sleep`,
  `cx.timer.every(60000)`, `cx.focus_handle`, `cx.write_to_clipboard`,
  `on_scroll_wheel`.
- Commands: `layout.resize`, `layout.show` and `layout.hide` (`{ id }`, the
  strip's block); overlays `{ mod: "headroom", kind: "popup",
width: 380, height, props: { form: "account", account } }`, `{ mod:
"headroom", kind: "popup", width: 380, height, props: { form: "detail" } }`,
  `{ mod: "headroom", kind: "dialog", width: 420, props: { connect } }` and
  `{ mod: "headroom", kind: "dialog", width: 380, props: { remove } }`. The
  mod registers no command.
- Shared state: `headroom.readings` (`{ version: 1, accounts: [reading] }`, the
  public interface in `docs/readings.md`; a Monthly window, `month`, carries
  `spend: { used, limit, currency }`), `headroom.prefs` (`{ notify }`),
  `headroom.notified` (`{ version: 1, keys }`), `headroom.fit`
  (`{ <layout name>: { <block id>: px } }`, the height last fitted per layout
  and block).
- The vault `<Herdr home>/headroom/vault.json`, `{ version: 1, accounts }`.
- Programs: `open` (macOS) or `xdg-open`; `mkdir -p`, `chmod 700`, `chmod 600`,
  `stat -f %Lp` (macOS) or `stat -c %a`.
- Hosts: Claude signs in with PKCE (S256) at
  `https://claude.ai/oauth/authorize` (`code=true`, redirect
  `https://platform.claude.com/oauth/code/callback`, which shows the code to
  paste), exchanges and refreshes at `https://api.anthropic.com/v1/oauth/token`
  (JSON; refresh sends `anthropic-beta: oauth-2025-04-20`) and reads
  `https://api.anthropic.com/api/oauth/usage` (`five_hour`, `seven_day`,
  `seven_day_<model>`, and the `limits` list as a fallback; `extra_usage` as
  the Monthly window, only without a weekly and a 5-hour window, resetting on
  the 1st at 00:00 UTC). Codex signs in with PKCE (S256) at
  `https://auth.openai.com/oauth/authorize` (the Codex CLI's client id,
  `originator=codex_cli_rs`, scopes `openid profile email offline_access`,
  redirect `http://localhost:1455/auth/callback`, an address on this computer
  nothing listens on: the person pastes the address the browser lands on, or
  the bare code, and an address whose `state` is another sign-in's is
  refused), or with a device code: it asks
  `https://auth.openai.com/api/accounts/deviceauth/usercode` for one, opens
  `https://auth.openai.com/codex/device` and polls
  `https://auth.openai.com/api/accounts/deviceauth/token`. Either exchanges at
  `https://auth.openai.com/oauth/token`, a form with `grant_type`, `client_id`,
  the `code`, the `code_verifier` and the sign-in's own `redirect_uri` (the
  device code's is `https://auth.openai.com/deviceauth/callback`), and
  refreshes there; takes the account from the token's
  `https://api.openai.com/auth` and `https://api.openai.com/profile` claims;
  and reads `https://chatgpt.com/backend-api/wham/usage` with
  `ChatGPT-Account-Id` (`rate_limit.primary_window`, `secondary_window`, named
  by `limit_window_seconds`, never by slot; then
  `spend_control.individual_limit` as the Monthly window; then
  `additional_rate_limits`).
- Shipped art: `mods/workspace-chrome/spinner.svg`,
  `mods/workspace-chrome/plus.svg`, `mods/workspace-chrome/chevron-left.svg`,
  `mods/workspace-chrome/chevron-right.svg`,
  `mods/workspace-chrome/chevron-down.svg`; the shipped `toast` mod.

## Watch out

- **Runtime (herdr-app 0.1.15).** No `TextEncoder`, `Headers`,
  `AbortController` or `setTimeout`: build PKCE bytes by hand, wait with
  `cx.sleep`. `fetch` exposes no response headers, so a provider's
  `Retry-After` cannot be honored: a failed read waits a flat 5 minutes. A mod
  cannot listen on a port, so Claude's sign-in is the paste-the-code flow, and
  Codex's browser sign-in has the person paste the address of the page that
  does not load. A mod may import only from its own folder.
- **Reading too often.** Claude's usage endpoint has answered 429 to tools
  reading it every 30 to 60 seconds, and stays refusing for minutes. Read it
  about every 2 minutes at most (5 seconds less with the check's slack), only
  while the account is active, and compare the share used, not the reset
  times, to tell whether numbers moved: Claude's reset times drift by
  milliseconds from read to read.
- **No `crypto.subtle`.** `crypto.subtle.digest` does not work in Herdr
  0.1.15's mod runtime: its promise never settles. SHA-256 for the PKCE
  challenge is the mod's own (`logic/sha256.js`), synchronous and in plain
  JavaScript.
- **One store for every copy.** Herdr runs a copy per block, a popup and a
  dialog are copies too, and module code is shared between them. Keep the
  accounts, the vault and the reads in one module-level store, one operation
  per account and one vault change at a time; a running operation older than
  2 minutes was abandoned by a closed copy. The refresh token rotates: save the
  new one before using the new access token.
- **The vault's modes.** `writeTextFile` replaces the file atomically and may
  not keep its mode. Make the folder 0700 and the file 0600 before the first
  token is written, check with `stat` after every write and `chmod 600` again;
  when it cannot be made 0600, store nothing and say why, on every path that
  saves (a refresh too), not only on sign-in. Programs get paths and modes,
  never the file's content or a token. Keep the vault outside `mods/`.
- **Shared state is not private.** Every mod reads it and Herdr keeps it in
  `shared.json`: only labels, ids, plans, times and windows go there; never a
  token or an email. Nothing goes in `localStorage`.
- **What `herdr-app check` cannot see.** It renders the first state with empty
  shared state: the list with no accounts. The other forms and states need
  `herdr-app check --print-spec` with fake readings, and the live window.
  Sign-ins cannot be tried without a real account.
- **The endpoints.** Undocumented, with the providers' own first-party client
  ids (`9d1c250a-e61b-44d9-88ed-5944d1962f5e`, `app_EMoamEEZ73f0CkXaXp7hrann`),
  not approved for third-party use; they can change without notice. Claude's
  login ends 30 days after sign-in whatever happens. A Codex weekly-only plan
  reports its week in `primary_window`. A workspace admin can turn off device
  code sign-in; the browser sign-in still works there, so it comes first.
  Error text is built from a known kind, never from a response body.
- **Sizes.** Text cannot be measured: the strip estimates an ASCII glyph at 0.6
  of the font size and any other at 1.1, meant never to fall short of the drawn
  width, and counts a label at 92 px at most. The same estimate decides
  whether a text can be cut in its place and so carries a tooltip. The strip
  never resizes its block; the list and the rail resize theirs only with
  `fit`, to their first two accounts, and remember the height in
  `headroom.fit` so a dragged boundary stays until the height needed changes.
- **Layout names.** Herdr lists a layout under its file name, but only shows
  and switches to a layout whose name uses letters, digits, `-` or `_`: a file
  such as `Herdr Headroom.json` is never shown.
- **A popup's root needs an explicit height.** Herdr sizes a popup to its
  content, so a root that only fills its place (`size_full`) does not give
  the popup the height its opener asked for. As a popup, give the root that
  height (`h(px)`), the same one passed to `openOverlay`; as a pane or a block,
  let it fill.
- **Where a scroll area is.** Herdr gives a mod no way to read the position of
  a scroll area. The hint counts the accounts cut off below from a position of
  its own, moved by the wheel over the accounts (`on_scroll_wheel`), held
  between 0 and what overflows. A copy that draws another form forgets it:
  that form's scroll area comes back at the top, and so does the position.

## Done when

- `herdr-app check mods/headroom` passes with an empty Herdr home and draws "No
  accounts yet" with "Connect account".
- Connecting a Claude account (pasted code), a Codex account through the
  browser (pasted address) and a Codex account with a device code adds one row
  each; connecting the same account again replaces its login and keeps its
  row.
- `<Herdr home>/headroom/` is mode 700 and `vault.json` mode 600, and no token
  appears in `shared.json`.
- A Codex plan with only a weekly window shows one bar; a Claude window with no
  reset time shows `not started` and no pace mark.
- The same block draws the rail below 160 px wide and the strip below 48 px
  tall; with `fit`, the list block is as tall as its first two accounts, and
  with three or more it shows "3 more" on its bottom edge.
- A strip after another block in its row starts with the rule; alone, it has
  none.
- A read that fails keeps the last bars dimmed with `… old · network`; a
  rejected refresh shows "Sign in again" and no bars.
- Crossing 90 % posts one toast, a second reading above 90 % none, reaching the
  limit one more; with the switch off, none.
- Another mod's `shared("headroom.readings")` gives
  `{ version: 1, accounts: [...] }`.
- `node --test 'tests/*.test.mjs'` and `npx prettier --check .` pass.
