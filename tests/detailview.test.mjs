import { test } from "node:test";
import assert from "node:assert/strict";
import {
  drawClicking,
  drawForm,
  drawSource,
  texts,
  themeColour,
  withId,
} from "./helpers/draw.mjs";
import { NOW, reading, win } from "./helpers/fakes.mjs";
import { textWidth } from "../mods/headroom/logic/strip.js";

test("the detail view draws each account and Connect account", (t) => {
  const lines = drawForm(t, "detail", {
    props: { form: "detail", overlay: "overlay-1" },
    size: { width: 380, height: 400 },
    readings: [reading()],
  });
  if (!lines) return;
  const drawn = texts(lines);
  const all = drawn.join(" ");
  assert.ok(drawn.includes("Limits"), lines.join("\n"));
  assert.ok(drawn.includes("maxi"), lines.join("\n"));
  assert.match(all, /41%/);
  assert.match(all, /62%/);
  assert.ok(drawn.includes("Connect account"), lines.join("\n"));
  assert.match(withId(lines, "connect-account") ?? "", /:on_click/);
});

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Thursday 12 November 2026, 14:30 here; resets and logins in local time.
const THURSDAY = new Date(2026, 10, 12, 14, 30).getTime();
const MONDAY_2030 = new Date(2026, 10, 16, 20, 30).getTime(); // in 4d 6h
const TODAY_1618 = new Date(2026, 10, 12, 16, 18).getTime(); // in 1h 48m
const SATURDAY_1830 = new Date(2026, 10, 14, 18, 30).getTime(); // in 2d 4h
const TODAY_1701 = new Date(2026, 10, 12, 17, 1).getTime(); // in 2h 31m
const TUESDAY_1630 = new Date(2026, 10, 17, 16, 30).getTime(); // in 5d 2h
const DEC_5 = new Date(2026, 11, 5, 12, 0).getTime();
const DEC_9 = new Date(2026, 11, 9, 12, 0).getTime();

const MAXI = "claude:acct-maxi:org-maxi";
const TERAC = "claude:acct-maxi:org-terac";
const MAXILR = "codex:acct-maxilr";

const ACCOUNTS = [
  {
    id: MAXI,
    provider: "claude",
    label: "maxi",
    email: "maxi@example.com",
    organization: null,
    plan: "Max",
    signedInAt: THURSDAY - 30 * DAY,
  },
  {
    id: TERAC,
    provider: "claude",
    label: "maxi · Terac",
    email: "maxi@terac.example",
    organization: "Terac",
    plan: "Team",
    signedInAt: THURSDAY - 20 * DAY,
  },
  {
    id: MAXILR,
    provider: "codex",
    label: "maxilr",
    email: "maxilr@example.com",
    organization: null,
    plan: null,
    signedInAt: THURSDAY - 10 * DAY,
  },
];

// The draft's three accounts; maxi's windows given out of order.
function maxi(overrides = {}) {
  return reading({
    id: MAXI,
    fetchedAt: THURSDAY - 2 * MINUTE,
    loginEndsAt: DEC_5,
    windows: [
      win("5h", 0.62, TODAY_1618),
      win("7d:sonnet", 0.18, MONDAY_2030, { label: "Weekly · Sonnet" }),
      win("7d", 0.41, MONDAY_2030),
    ],
    ...overrides,
  });
}

function terac(overrides = {}) {
  return reading({
    id: TERAC,
    label: "maxi · Terac",
    plan: "Team",
    fetchedAt: THURSDAY - 3 * MINUTE,
    loginEndsAt: DEC_9,
    windows: [win("7d", 0.78, SATURDAY_1830), win("5h", 0.91, TODAY_1701)],
    ...overrides,
  });
}

function maxilr(overrides = {}) {
  return reading({
    id: MAXILR,
    provider: "codex",
    label: "maxilr",
    plan: null,
    fetchedAt: THURSDAY - 2 * MINUTE,
    windows: [win("7d", 0.23, TUESDAY_1630)],
    ...overrides,
  });
}

function draw(t, { width = 380, ...fixture } = {}) {
  return drawForm(t, "detail", {
    props: { form: "detail", overlay: "overlay-1" },
    size: { width, height: 640 },
    now: THURSDAY,
    accounts: ACCOUNTS,
    ...fixture,
  });
}

const show = (lines) => lines.join("\n");

// Every drawn text joined by spaces, so texts drawn apart read as one.
const sentence = (lines) => texts(lines).join(" ");

// The lines drawn inside the element with `id`.
function inside(lines, id) {
  const start = lines.findIndex((line) =>
    line.includes(`:id[Str(${JSON.stringify(id)})]`),
  );
  if (start < 0) return [];
  const depth = lines[start].search(/\S/);
  const found = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim() === "" || line.search(/\S/) <= depth) break;
    found.push(line);
  }
  return found;
}

const ids = (lines) =>
  lines
    .map((line) => line.match(/:id\[Str\("([^"]*)"\)\]/)?.[1])
    .filter(Boolean);

// The notifications switch's line.
const notifySwitch = (lines) =>
  lines.find((line) => line.trim().startsWith('Switch "notify"'));

// Where in the drawing `text` is drawn, or the element with `id` when `text`
// is `{ id }`.
function at(lines, text) {
  if (typeof text === "object") {
    return lines.findIndex((line) =>
      line.includes(`:id[Str(${JSON.stringify(text.id)})]`),
    );
  }
  return lines.findIndex(
    (line) => line.trim() === `text ${JSON.stringify(text)}`,
  );
}

test("three accounts at 380 px: every window with its numbers, reset and clock time", (t) => {
  const lines = draw(t, { readings: [maxi(), terac(), maxilr()] });
  if (!lines) return;
  const drawn = texts(lines);
  assert.ok(drawn.includes("Limits"), show(lines));
  assert.ok(drawn.includes("Read 2m ago"), show(lines));

  assert.deepEqual(texts(inside(lines, "account-0")), [
    "maxi",
    "Max",
    "maxi@example.com",
    "Weekly",
    "41%",
    "resets in 4d 6h",
    "Mon 20:30",
    "5-hour",
    "62%",
    "resets in 1h 48m",
    "16:18",
    "Weekly · Sonnet",
    "18%",
    "resets in 4d 6h",
    "Mon 20:30",
    "Login ends Dec 5",
  ]);
  const second = sentence(inside(lines, "account-1"));
  assert.match(second, /^maxi · Terac Team maxi@terac\.example · Terac /);
  assert.match(second, /Weekly 78% resets in 2d 4h Sat 18:30/);
  assert.match(second, /5-hour 91% resets in 2h 31m 17:01/);
  assert.match(second, /Login ends Dec 9$/);
  assert.deepEqual(texts(inside(lines, "account-2")), [
    "maxilr",
    "maxilr@example.com",
    "Weekly",
    "23%",
    "resets in 5d 2h",
    "Tue 16:30",
  ]);

  // Each window's bar: full for weekly windows, thin for the 5-hour one,
  // each with its pace mark.
  assert.match(withId(lines, `bar-${MAXI}-7d`) ?? "", /\.h\[Number\(6/);
  assert.match(withId(lines, `bar-${MAXI}-5h`) ?? "", /\.h\[Number\(3/);
  assert.match(withId(lines, `bar-${MAXI}-7d:sonnet`) ?? "", /\.h\[Number\(6/);
  for (const id of [
    `bar-${MAXI}-7d-pace`,
    `bar-${MAXI}-5h-pace`,
    `bar-${MAXI}-7d:sonnet-pace`,
    `bar-${TERAC}-5h-pace`,
    `bar-${MAXILR}-7d-pace`,
  ]) {
    assert.ok(withId(lines, id), `${id} missing\n${show(lines)}`);
  }
  assert.deepEqual(
    ids(lines).filter(
      (id) => id.startsWith(`bar-${MAXI}-`) && !/-(fill|pace)$/.test(id),
    ),
    [`bar-${MAXI}-7d`, `bar-${MAXI}-5h`, `bar-${MAXI}-7d:sonnet`],
  );
  // The bar is under its line.
  assert.ok(
    at(lines, { id: `bar-${MAXI}-7d` }) > at(lines, "Mon 20:30"),
    show(lines),
  );
});

test("the header's refresh control reads every account and names itself", (t) => {
  const lines = draw(t, { readings: [maxi()] });
  if (!lines) return;
  const control = withId(lines, "refresh") ?? "";
  assert.match(control, /:role\[Str\("button"\)\]/, show(lines));
  assert.match(control, /:accessibility_label\[Str\("Refresh"\)\]/);
  assert.match(control, /:on_click/);
  assert.match(
    inside(lines, "refresh").join("\n"),
    /svg "mods\/headroom\/icons\/refresh\.svg"/,
  );
});

test("while reading, the refresh control is Herdr's spinner", (t) => {
  const lines = draw(t, {
    readings: [maxi()],
    ui: { detail: { refreshing: true } },
  });
  if (!lines) return;
  const drawn = inside(lines, "refresh").join("\n");
  assert.match(drawn, /spinner\.svg/, show(lines));
  assert.match(drawn, /:spin\[/);
  assert.doesNotMatch(drawn, /refresh\.svg/);
  assert.match(
    withId(lines, "refresh") ?? "",
    /:accessibility_label\[Str\("Refresh"\)\]/,
  );
});

test("a weekly-only account draws one full bar and no 5-hour line", (t) => {
  const lines = draw(t, { readings: [maxilr()] });
  if (!lines) return;
  assert.ok(withId(lines, `bar-${MAXILR}-7d`), show(lines));
  assert.equal(withId(lines, `bar-${MAXILR}-5h`), undefined);
  assert.ok(!texts(lines).includes("5-hour"), show(lines));
  assert.match(sentence(lines), /Weekly 23% resets in 5d 2h Tue 16:30/);
});

test("at 300 px the clock times are dropped", (t) => {
  const lines = draw(t, { width: 300, readings: [maxi(), terac()] });
  if (!lines) return;
  const all = sentence(lines);
  assert.match(all, /Weekly 41% resets in 4d 6h 5-hour/, show(lines));
  assert.match(all, /resets in 1h 48m/);
  assert.doesNotMatch(all, /Mon 20:30|16:18|Sat 18:30|17:01/, show(lines));
});

test("at 560 px each window is one line: name, bar, percentage, reset, clock", (t) => {
  const lines = draw(t, { width: 560, readings: [maxi()] });
  if (!lines) return;
  const name = at(lines, "Weekly");
  const bar = at(lines, { id: `bar-${MAXI}-7d` });
  const percent = at(lines, "41%");
  assert.ok(name >= 0 && bar > name && percent > bar, show(lines));
  assert.ok(at(lines, "resets in 4d 6h") > percent, show(lines));
  assert.ok(at(lines, "Mon 20:30") > at(lines, "resets in 4d 6h"));
  assert.ok(at(lines, "16:18") > 0, show(lines));
});

const DEC_16 = new Date(2026, 11, 16, 14, 30).getTime();
const DEC_31_1900 = new Date(2026, 11, 31, 19, 0).getTime();

test("the notifications switch is on when notifications are", (t) => {
  const lines = draw(t, { readings: [maxi()], notify: true });
  if (!lines) return;
  assert.ok(
    texts(lines).includes("Notify at 90% and at the limit"),
    show(lines),
  );
  const control = notifySwitch(lines) ?? "";
  assert.match(control, /:checked\[Bool\(true\)\]/, show(lines));
  assert.match(control, /:on_change\(fn\)/, show(lines));
  assert.doesNotMatch(control, /:on_click/, show(lines));
  assert.match(
    control,
    /:accessibility_label\[Str\("Notify at 90% and at the limit"\)\]/,
  );
});

test("the notifications switch is drawn off when notifications are off", (t) => {
  const lines = draw(t, { readings: [maxi()], notify: false });
  if (!lines) return;
  assert.match(
    notifySwitch(lines) ?? "",
    /:checked\[Bool\(false\)\]/,
    show(lines),
  );
  assert.match(notifySwitch(lines) ?? "", /:on_change\(fn\)/, show(lines));
  assert.doesNotMatch(notifySwitch(lines) ?? "", /:on_click/, show(lines));
});

test("sign in again: the control, when the login ended, no windows", (t) => {
  const lines = draw(t, {
    readings: [
      maxi({
        status: "signed-out",
        loginEndsAt: new Date(2026, 10, 9, 15, 0).getTime(),
        windows: [],
      }),
    ],
  });
  if (!lines) return;
  const drawn = texts(lines);
  assert.ok(drawn.includes("Sign in again"), show(lines));
  assert.ok(drawn.includes("Login ended Nov 9"), show(lines));
  assert.ok(drawn.includes("maxi@example.com"), show(lines));
  // The footer's own words hold a %; the account holds none.
  assert.doesNotMatch(
    sentence(inside(lines, "account-0")),
    /%|resets/,
    show(lines),
  );
  assert.ok(!ids(lines).some((id) => id.includes("-window-")), show(lines));
  const control = withId(lines, "account-0-sign-in") ?? "";
  assert.match(control, /:role\[Str\("button"\)\]/, show(lines));
  assert.match(control, /:on_click/);
});

test("a failed read dims the bars, drops pace marks and says its age", (t) => {
  const lines = draw(t, {
    readings: [
      maxi({
        status: "stale",
        fetchedAt: THURSDAY - 12 * MINUTE,
        error: "network",
      }),
    ],
  });
  if (!lines) return;
  const drawn = texts(lines);
  assert.ok(drawn.includes("12m old · network"), show(lines));
  assert.ok(drawn.includes("41%"), show(lines));
  assert.ok(!ids(lines).some((id) => id.endsWith("-pace")), show(lines));
  for (const id of [
    `bar-${MAXI}-7d`,
    `bar-${MAXI}-5h`,
    `bar-${MAXI}-7d:sonnet`,
  ]) {
    assert.match(withId(lines, id) ?? "", /\.opacity\[Number\(0\.4\)\]/, id);
  }
});

test("at its limit the percentage is the words At limit", (t) => {
  const lines = draw(t, {
    readings: [
      maxi({
        windows: [
          win("7d", 0.81, MONDAY_2030),
          win("5h", 0.97, TODAY_1618, { atLimit: true }),
        ],
      }),
    ],
  });
  if (!lines) return;
  const all = sentence(lines);
  assert.match(all, /5-hour At limit resets in 1h 48m 16:18/, show(lines));
  assert.match(all, /Weekly 81% resets in 4d 6h/);
  assert.doesNotMatch(all, /97%/);
});

test("a window that has not started reads 0% and not started, no pace mark", (t) => {
  const lines = draw(t, {
    readings: [
      maxi({
        windows: [win("7d", 0.05, MONDAY_2030), win("5h", 0, null)],
      }),
    ],
  });
  if (!lines) return;
  assert.match(sentence(lines), /5-hour 0% not started/, show(lines));
  assert.ok(withId(lines, `bar-${MAXI}-5h`), show(lines));
  assert.equal(withId(lines, `bar-${MAXI}-5h-pace`), undefined);
  assert.ok(withId(lines, `bar-${MAXI}-7d-pace`), show(lines));
});

test("a first read draws the account's header lines only", (t) => {
  const lines = draw(t, {
    readings: [
      maxi({
        status: "stale",
        fetchedAt: null,
        loginEndsAt: null,
        windows: [],
      }),
    ],
  });
  if (!lines) return;
  assert.deepEqual(texts(inside(lines, "account-0")), [
    "maxi",
    "Max",
    "maxi@example.com",
  ]);
  assert.ok(!sentence(lines).includes("Read "), show(lines));
});

test("a login in its last 3 days says how many days are left, in the account view's colour", (t) => {
  const ending = maxi({
    fetchedAt: NOW - 2 * MINUTE,
    loginEndsAt: NOW + 2 * DAY,
  });
  const lines = draw(t, { now: NOW, readings: [ending] });
  if (!lines) return;
  const drawn = texts(lines);
  assert.ok(drawn.includes("Login ends in 2 days"), show(lines));
  assert.ok(!sentence(lines).includes("Login ends Nov"), show(lines));
  // The account view says it in the high colour; the detail view the same.
  const account = drawForm(t, "account", {
    props: { form: "account", account: MAXI, overlay: "overlay-1" },
    size: { width: 380, height: 640 },
    now: NOW,
    readings: [ending],
    accounts: ACCOUNTS,
  });
  const colourOf = (drawing) =>
    drawing[
      drawing.findIndex(
        (line) => line.trim() === 'text "Login ends in 2 days"',
      ) - 1
    ]?.match(/\.text_color\[Str\("([^"]*)"\)\]/)?.[1];
  const high = colourOf(account);
  assert.ok(high, show(account));
  assert.notEqual(high, themeColour(t, "muted"));
  assert.equal(colourOf(lines), high, show(lines));
});

test("with no accounts: the header, No accounts yet and the footer", (t) => {
  const lines = draw(t, { readings: [], accounts: [] });
  if (!lines) return;
  const drawn = texts(lines);
  assert.ok(drawn.includes("Limits"), show(lines));
  assert.ok(drawn.includes("No accounts yet"), show(lines));
  assert.ok(!sentence(lines).includes("Read "), show(lines));
  assert.ok(notifySwitch(lines), show(lines));
  assert.match(withId(lines, "connect-account") ?? "", /:on_click/);
  assert.equal(withId(lines, "account-0"), undefined);
});

test("a Claude account's first read, its login end known, draws its header lines only", (t) => {
  // A first read of a Claude account carries the end of its login.
  const lines = draw(t, {
    readings: [
      maxi({
        status: "stale",
        fetchedAt: null,
        loginEndsAt: new Date(2026, 10, 14, 9, 0).getTime(),
        windows: [],
      }),
    ],
  });
  if (!lines) return;
  assert.deepEqual(texts(inside(lines, "account-0")), [
    "maxi",
    "Max",
    "maxi@example.com",
  ]);
});

test("each account's up and down arrows: buttons named Move up and Move down", (t) => {
  const lines = draw(t, { readings: [maxi(), terac(), maxilr()] });
  if (!lines) return;
  const within = inside(lines, "account-1").join("\n");
  for (const [id, name] of [
    ["account-1-up", "Move up"],
    ["account-1-down", "Move down"],
  ]) {
    const control = withId(lines, id) ?? "";
    assert.ok(within.includes(control) && control !== "", show(lines));
    assert.match(control, /:role\[Str\("button"\)\]/, show(lines));
    assert.match(control, /:on_click\(fn\)/);
    assert.match(control, new RegExp(`:tooltip\\[Str\\("${name}"\\)\\]`));
    assert.match(
      control,
      new RegExp(`:accessibility_label\\[Str\\("${name}"\\)\\]`),
    );
  }
  assert.match(
    inside(lines, "account-1-up").join("\n"),
    /svg "mods\/headroom\/icons\/arrow-up\.svg"/,
    show(lines),
  );
  assert.match(
    inside(lines, "account-1-down").join("\n"),
    /svg "mods\/headroom\/icons\/arrow-down\.svg"/,
    show(lines),
  );
});

test("the first account's up and the last account's down are dimmed", (t) => {
  const lines = draw(t, { readings: [maxi(), terac(), maxilr()] });
  if (!lines) return;
  const dimmed = /\.opacity\[Number\(0\.35\)\]/;
  assert.match(withId(lines, "account-0-up") ?? "", dimmed, show(lines));
  assert.match(withId(lines, "account-2-down") ?? "", dimmed, show(lines));
  assert.doesNotMatch(withId(lines, "account-1-up") ?? "", dimmed);
  assert.ok(withId(lines, "account-1-up"), show(lines));
});

test("with one account there are no arrows", (t) => {
  const lines = draw(t, { readings: [maxi()] });
  if (!lines) return;
  assert.ok(withId(lines, "account-0"), show(lines));
  assert.ok(
    !ids(lines).some((id) => id.endsWith("-up") || id.endsWith("-down")),
    show(lines),
  );
});

test("a signed-out account's Sign in again comes before its arrows", (t) => {
  const lines = draw(t, {
    readings: [
      maxi(),
      terac({
        status: "signed-out",
        loginEndsAt: new Date(2026, 10, 9, 15, 0).getTime(),
        windows: [],
      }),
    ],
  });
  if (!lines) return;
  const signIn = at(lines, { id: "account-1-sign-in" });
  assert.ok(signIn >= 0, show(lines));
  assert.ok(at(lines, { id: "account-1-up" }) > signIn, show(lines));
});

test("beside the three dots, the arrows, refresh, the switch and Connect account stay", (t) => {
  const lines = draw(t, { readings: [maxi(), terac(), maxilr()] });
  if (!lines) return;
  for (const id of [
    "account-0-up",
    "account-0-down",
    "account-2-up",
    "account-2-down",
    "refresh",
    "connect-account",
  ]) {
    assert.ok(withId(lines, id), `${id}\n${show(lines)}`);
  }
  assert.ok(notifySwitch(lines), show(lines));
  assert.ok(texts(lines).includes("Connect account"), show(lines));
});

// The theme's hover ground, as Herdr prints it.
function hoverColour(t) {
  const lines = drawSource(
    t,
    `import { View, div } from "gpui-kit";
import { theme } from "herdr";

export default class Colours extends View {
  render() {
    return div().child(JSON.stringify({ hover: theme().hover }));
  }
}
`,
  );
  return lines ? JSON.parse(texts(lines)[0]).hover : null;
}

test("each account opens its account view on a click, with the hover ground and a pointer", (t) => {
  const hover = hoverColour(t);
  if (hover === null) return;
  const lines = draw(t, { readings: [maxi(), terac(), maxilr()] });
  if (!lines) return;
  for (const id of ["account-0", "account-1", "account-2"]) {
    const line = withId(lines, id) ?? "";
    assert.match(line, /:on_click\(fn\)/, `${id}\n${show(lines)}`);
    assert.ok(
      line.includes(`:hover(.bg[Str(${JSON.stringify(hover)})])`),
      `${id}\n${show(lines)}`,
    );
    assert.match(line, /\.cursor_pointer/, `${id}\n${show(lines)}`);
  }
});

test("each account is a button a screen reader names by its label and its windows", (t) => {
  const lines = drawForm(t, "detail", {
    props: { form: "detail", overlay: "overlay-1" },
    size: { width: 380, height: 640 },
    readings: [
      reading(),
      reading({
        id: "claude:acct-maxi:org-terac",
        label: "maxi · Terac",
        status: "signed-out",
        loginEndsAt: new Date(2026, 10, 9, 15, 0).getTime(),
        windows: [],
      }),
    ],
  });
  if (!lines) return;
  for (const [id, words] of [
    [
      "account-0",
      "maxi, Weekly 41% used, resets in 4d 6h, 5-hour 62% used, resets in 1h 48m",
    ],
    ["account-1", "maxi · Terac, Sign in again, Login ended Nov 9"],
  ]) {
    const line = withId(lines, id) ?? "";
    assert.match(line, /:role\[Str\("button"\)\]/, `${id}\n${show(lines)}`);
    assert.ok(
      line.includes(`:accessibility_label[Str(${JSON.stringify(words)})]`),
      `${id}\n${line}`,
    );
  }
});

test("inside a clickable account the arrows, dimmed ones too, and Sign in again keep their own click", (t) => {
  const lines = draw(t, {
    readings: [
      maxi(),
      terac({
        status: "signed-out",
        loginEndsAt: new Date(2026, 10, 9, 15, 0).getTime(),
        windows: [],
      }),
      maxilr(),
    ],
  });
  if (!lines) return;
  for (const [account, controls] of [
    ["account-0", ["account-0-up", "account-0-down"]],
    ["account-1", ["account-1-up", "account-1-down", "account-1-sign-in"]],
    ["account-2", ["account-2-up", "account-2-down"]],
  ]) {
    assert.match(withId(lines, account) ?? "", /:on_click\(fn\)/, account);
    const within = inside(lines, account);
    for (const id of controls) {
      const control = within.find((line) =>
        line.includes(`:id[Str(${JSON.stringify(id)})]`),
      );
      assert.ok(control, `${id} not inside ${account}\n${show(lines)}`);
      assert.match(control, /:on_click\(fn\)/, `${id}\n${show(lines)}`);
    }
  }
});

test("with no accounts only Connect account, the refresh control, the switch and its line are clickable", (t) => {
  const lines = draw(t, { readings: [], accounts: [] });
  if (!lines) return;
  const clickable = lines.filter((line) =>
    /:on_click\(fn\)|:on_change\(fn\)/.test(line),
  );
  assert.equal(clickable.length, 4, show(clickable));
  assert.ok(
    clickable.some((line) => line.includes(':id[Str("notify-line")]')),
    show(clickable),
  );
  assert.ok(
    clickable.some((line) => line.includes(':id[Str("connect-account")]')),
    show(clickable),
  );
  assert.ok(
    clickable.some((line) => line.includes(':id[Str("refresh")]')),
    show(clickable),
  );
  assert.ok(
    clickable.some((line) => line.trim().startsWith('Switch "notify"')),
    show(clickable),
  );
});

// A dimmed arrow is disabled, so its own click never runs to stop the click;
// it keeps the press from reaching the account instead.
test("a dimmed arrow keeps a press from reaching its account", (t) => {
  const lines = draw(t, { readings: [maxi(), terac(), maxilr()] });
  if (!lines) return;
  for (const id of ["account-0-up", "account-2-down"]) {
    const control = withId(lines, id) ?? "";
    assert.match(control, /:disabled\[Bool\(true\)\]/, `${id}\n${show(lines)}`);
    assert.match(control, /:on_mouse_down_left\(fn\)/, `${id}\n${show(lines)}`);
  }
});

test("Sign in again has room around it, taken back, and keeps its click, underline, pressed look and stop", (t) => {
  const lines = draw(t, {
    readings: [
      maxi({
        status: "signed-out",
        loginEndsAt: new Date(2026, 10, 9, 15, 0).getTime(),
        windows: [],
      }),
    ],
  });
  if (!lines) return;
  const control = withId(lines, "account-0-sign-in") ?? "";
  for (const part of [
    ".px[Number(6.0)]",
    ".py[Number(5.0)]",
    ".mx[Number(-6.0)]",
    ".my[Number(-5.0)]",
    ".rounded[Number(6.0)]",
    ":on_click(fn)",
    ":hover(.underline)",
    ":active(.opacity[Number(0.7)])",
    ":on_mouse_down_left(fn)",
  ]) {
    assert.ok(control.includes(part), `${part}\n${show(lines)}`);
  }
});

// A failed read whose windows are under, at, and before the start of their
// limits.
const failedMaxi = () =>
  maxi({
    status: "stale",
    fetchedAt: THURSDAY - 12 * MINUTE,
    error: "network",
    windows: [
      win("7d", 0.41, MONDAY_2030),
      win("5h", 0.97, TODAY_1618, { atLimit: true }),
      win("7d:sonnet", 0, null, { label: "Weekly · Sonnet" }),
    ],
  });

for (const width of [380, 560]) {
  test(`at ${width} px a failed read keeps each window's name, dimmed bar and last percentage, in the quiet colour, alone`, (t) => {
    const lines = draw(t, { width, readings: [failedMaxi()] });
    if (!lines) return;
    const drawn = texts(lines);
    const muted = themeColour(t, "muted");
    for (const percent of ["41%", "97%", "0%"]) {
      assert.ok(drawn.includes(percent), `${percent}\n${show(lines)}`);
      const element =
        lines[
          lines.findIndex((line) => line.trim() === `text "${percent}"`) - 1
        ];
      assert.match(
        element ?? "",
        new RegExp(`\\.text_color\\[Str\\("${muted}"\\)\\]`),
        `${percent}\n${show(lines)}`,
      );
    }
    for (const name of ["Weekly", "5-hour", "Weekly · Sonnet"]) {
      assert.ok(drawn.includes(name), `${name}\n${show(lines)}`);
    }
    for (const id of [
      `bar-${MAXI}-7d`,
      `bar-${MAXI}-5h`,
      `bar-${MAXI}-7d:sonnet`,
    ]) {
      assert.match(withId(lines, id) ?? "", /\.opacity\[Number\(0\.4\)\]/, id);
    }
    for (const text of drawn) {
      assert.doesNotMatch(text, /resets in|not started|At limit/, show(lines));
      assert.doesNotMatch(text, /\d{1,2}:\d{2}/, show(lines));
    }
  });
}

// After a press on the refresh control, with a store whose read `read`
// (skips, runs, settles): the spinner while a read runs, the icon otherwise.
for (const [read, turning] of [
  ["skips", false],
  ["runs", true],
  ["settles", false],
]) {
  test(`a press on refresh with a read that ${read} draws ${turning ? "the spinner" : "the refresh icon"}`, (t) => {
    const result = drawClicking(
      t,
      "detail",
      {
        props: { form: "detail", overlay: "overlay-1" },
        size: { width: 380, height: 640 },
        now: THURSDAY,
        readings: [maxi(), terac()],
        accounts: ACCOUNTS,
        read,
      },
      "refresh",
    );
    if (!result) return;
    assert.deepEqual(result.calls, [["refresh"]]);
    const drawn = inside(result.lines, "refresh").join("\n");
    if (turning) {
      assert.match(drawn, /spinner\.svg/, show(result.lines));
      assert.doesNotMatch(drawn, /icons\/refresh\.svg/);
    } else {
      assert.match(
        drawn,
        /svg "mods\/headroom\/icons\/refresh\.svg"/,
        show(result.lines),
      );
      assert.doesNotMatch(drawn, /spinner\.svg/);
    }
  });
}

const monthlyMaxi = () =>
  maxi({
    fetchedAt: DEC_16 - 2 * MINUTE,
    loginEndsAt: null,
    windows: [
      win("month", 0.41, DEC_31_1900, {
        label: "Monthly",
        durationMs: 31 * DAY,
      }),
    ],
  });

function columnOf(lines, text) {
  const index = at(lines, text);
  if (index < 0) return null;
  const depth = lines[index].search(/\S/);
  const parent = lines
    .slice(0, index)
    .reverse()
    .find((line) => line.search(/\S/) < depth);
  const width = parent?.match(/\.w\[Number\(([\d.]+)\)\]/)?.[1];
  return width === undefined ? null : Number(width);
}

test("at 560 px a reset 15 days away draws its date and clock time whole in its column", (t) => {
  const lines = draw(t, { width: 560, now: DEC_16, readings: [monthlyMaxi()] });
  if (!lines) return;
  assert.ok(
    at(lines, "Dec 31 19:00") > at(lines, "resets in 15d 4h"),
    show(lines),
  );
  const column = columnOf(lines, "Dec 31 19:00");
  assert.ok(
    column !== null && column >= textWidth("Dec 31 19:00", 11.5),
    `column ${column}\n${show(lines)}`,
  );
});

test("stacked at 380 px a reset 15 days away draws its date and clock time", (t) => {
  const lines = draw(t, { now: DEC_16, readings: [monthlyMaxi()] });
  if (!lines) return;
  assert.match(
    sentence(lines),
    /Monthly 41% resets in 15d 4h Dec 31 19:00/,
    show(lines),
  );
});

test("at 300 px a reset 15 days away drops its date and clock time", (t) => {
  const lines = draw(t, { width: 300, now: DEC_16, readings: [monthlyMaxi()] });
  if (!lines) return;
  const all = sentence(lines);
  assert.match(all, /Monthly 41% resets in 15d 4h/, show(lines));
  assert.doesNotMatch(all, /Dec 31|19:00/, show(lines));
});

// Text longer than any place in a 380 px popup can hold.
const LONG_LABEL = "Personal Claude account for weekends and side projects";
const LONG_EMAIL = "maximilian.lindner-rodriguez@terac-engineering.example";
const LONG_WINDOW = "Weekly · Claude Opus with extended thinking and tool use";
const CONTROLS = new Set([
  "Refresh",
  "Move up",
  "Move down",
  "Rename or remove",
  "Connect account",
]);

// The line of the element that draws `text`.
function elementOf(lines, text) {
  const at = lines.findIndex(
    (line) => line.trim() === `text ${JSON.stringify(text)}`,
  );
  assert.ok(at > 0, `no ${text}\n${show(lines)}`);
  return lines[at - 1];
}

const tooltip = (text) => `:tooltip[Str(${JSON.stringify(text)})]`;

// Every tooltip drawn.
const tooltips = (lines) =>
  lines.flatMap((line) =>
    [...line.matchAll(/:tooltip\[Str\(("(?:[^"\\]|\\.)*")\)\]/g)].map((match) =>
      JSON.parse(match[1]),
    ),
  );

test("a label the detail view can cut carries its whole text as a tooltip; work carries none", (t) => {
  assert.equal(LONG_LABEL.length, 54);
  const lines = draw(t, {
    readings: [maxi({ label: LONG_LABEL }), terac({ label: "work" })],
  });
  if (!lines) return;
  assert.ok(
    elementOf(lines, LONG_LABEL).includes(tooltip(LONG_LABEL)),
    show(lines),
  );
  assert.doesNotMatch(elementOf(lines, "work"), /:tooltip/);
});

test("a long plan, a long email beside an organization and a long window name each carry their tooltip", (t) => {
  const plan = "Self serve business prolite";
  const lines = draw(t, {
    readings: [
      terac({
        plan,
        windows: [
          win("7d", 0.78, SATURDAY_1830),
          win("7d:opus", 0.18, SATURDAY_1830, { label: LONG_WINDOW }),
        ],
      }),
    ],
    accounts: ACCOUNTS.map((account) =>
      account.id === TERAC ? { ...account, email: LONG_EMAIL } : account,
    ),
  });
  if (!lines) return;
  for (const text of [plan, LONG_EMAIL, LONG_WINDOW]) {
    assert.ok(elementOf(lines, text).includes(tooltip(text)), show(lines));
  }
});

test("from 520 px a window's name has a 120 px column: a name that fits at 380 px is cut there", (t) => {
  // 16 ASCII letters and a middle dot at 12 px: 128.4 px, over 120 px and
  // under the 136.8 px the name has beside its numbers at 380 px.
  const name = "Weekly · Opus 4.5";
  const readings = [
    maxi({
      windows: [
        win("5h", 0.62, TODAY_1618),
        win("7d:opus", 0.18, MONDAY_2030, { label: name }),
        win("7d", 0.41, MONDAY_2030),
      ],
    }),
  ];
  const narrow = draw(t, { readings });
  if (!narrow) return;
  assert.doesNotMatch(elementOf(narrow, name), /:tooltip/);
  const wide = draw(t, { width: 560, readings });
  assert.ok(elementOf(wide, name).includes(tooltip(name)), show(wide));
});

test("the usual accounts' labels, plans, emails, organizations and window names carry no tooltip", (t) => {
  const lines = draw(t, { readings: [maxi(), terac(), maxilr()] });
  if (!lines) return;
  for (const text of tooltips(lines)) {
    assert.ok(CONTROLS.has(text), `${text}\n${show(lines)}`);
  }
});

const DOLLARS = "$25.71 of $4,250.00 spent";
const SHARED = `Monthly · ${DOLLARS}`;

const spendingMonthly = (fraction = 0.01, overrides = {}) =>
  win("month", fraction, DEC_31_1900, {
    label: "Monthly",
    durationMs: 31 * DAY,
    spend: { used: 25.71, limit: 4250, currency: "USD" },
    ...overrides,
  });

const spendingMaxi = (windows = [spendingMonthly()], overrides = {}) =>
  maxi({
    fetchedAt: DEC_16 - 2 * MINUTE,
    loginEndsAt: null,
    windows,
    ...overrides,
  });

const drawSpending = (t, width, reading = spendingMaxi()) =>
  draw(t, { width, now: DEC_16, readings: [reading] });

function assertMuted(t, lines, text) {
  const element = elementOf(lines, text);
  assert.ok(
    element.includes(
      `.text_color[Str(${JSON.stringify(themeColour(t, "muted"))})]`,
    ),
    `${text} not muted\n${show(lines)}`,
  );
}

test("stacked at 500 px the Monthly line draws the name, the dollars in muted 11.5 px, then the numbers", (t) => {
  const lines = drawSpending(t, 500);
  if (!lines) return;
  const drawn = texts(inside(lines, "account-0"));
  const start = drawn.indexOf("Monthly");
  assert.deepEqual(
    drawn.slice(start, start + 5),
    ["Monthly", DOLLARS, "1%", "resets in 15d 4h", "Dec 31 19:00"],
    show(lines),
  );
  const dollars = elementOf(lines, DOLLARS);
  assert.ok(dollars.includes(".text_size[Number(11.5)]"), show(lines));
  assertMuted(t, lines, DOLLARS);
  assert.doesNotMatch(elementOf(lines, "Monthly"), /:tooltip/, show(lines));
  assert.ok(
    at(lines, { id: `bar-${MAXI}-month` }) > at(lines, "Dec 31 19:00"),
    show(lines),
  );
});

test("stacked at 380 px the dollars give way: the name carries them, the clock time stays", (t) => {
  const lines = drawSpending(t, 380);
  if (!lines) return;
  assert.ok(!texts(lines).includes(DOLLARS), show(lines));
  assert.ok(elementOf(lines, "Monthly").includes(tooltip(SHARED)), show(lines));
  assert.match(
    sentence(lines),
    /Monthly 1% resets in 15d 4h Dec 31 19:00/,
    show(lines),
  );
});

test("one line at 700 px the dollars follow the name, before the bar", (t) => {
  const lines = drawSpending(t, 700);
  if (!lines) return;
  const name = at(lines, "Monthly");
  const dollars = at(lines, DOLLARS);
  const bar = at(lines, { id: `bar-${MAXI}-month` });
  assert.ok(name >= 0 && dollars > name && bar > dollars, show(lines));
  assert.ok(at(lines, "1%") > bar, show(lines));
  assert.ok(at(lines, "Dec 31 19:00") > at(lines, "resets in 15d 4h"));
  assertMuted(t, lines, DOLLARS);
  assert.doesNotMatch(elementOf(lines, "Monthly"), /:tooltip/, show(lines));
});

test("one line at 560 px the dollars give way to the name's tooltip", (t) => {
  const lines = drawSpending(t, 560);
  if (!lines) return;
  assert.ok(!texts(lines).includes(DOLLARS), show(lines));
  assert.ok(elementOf(lines, "Monthly").includes(tooltip(SHARED)), show(lines));
  assert.ok(at(lines, "Dec 31 19:00") > 0, show(lines));
});

test("below 340 px, where the clock time goes, the dollars are not drawn either", (t) => {
  const lines = drawSpending(t, 330);
  if (!lines) return;
  const all = sentence(lines);
  assert.ok(!texts(lines).includes(DOLLARS), show(lines));
  assert.doesNotMatch(all, /Dec 31|19:00/, show(lines));
  assert.match(all, /Monthly 1% resets in 15d 4h/, show(lines));
  assert.ok(elementOf(lines, "Monthly").includes(tooltip(SHARED)), show(lines));
});

test("below 340 px a failed read draws its last percentage without the dollars", (t) => {
  const lines = drawSpending(
    t,
    330,
    spendingMaxi([spendingMonthly()], {
      status: "stale",
      fetchedAt: DEC_16 - 12 * MINUTE,
      error: "network",
    }),
  );
  if (!lines) return;
  const drawn = texts(inside(lines, "account-0"));
  const start = drawn.indexOf("Monthly");
  assert.deepEqual(drawn.slice(start), ["Monthly", "1%"], show(lines));
  assert.ok(elementOf(lines, "Monthly").includes(tooltip(SHARED)), show(lines));
});

test("the dollars stay muted at critical and at the limit; the percentage takes the level colour", (t) => {
  for (const [width, window, percent] of [
    [510, spendingMonthly(0.95), "95%"],
    [700, spendingMonthly(1, { atLimit: true }), "At limit"],
  ]) {
    const lines = drawSpending(t, width, spendingMaxi([window]));
    if (!lines) return;
    assert.ok(texts(lines).includes(DOLLARS), `${percent}\n${show(lines)}`);
    assertMuted(t, lines, DOLLARS);
    assert.ok(
      !elementOf(lines, percent).includes(
        `.text_color[Str(${JSON.stringify(themeColour(t, "muted"))})]`,
      ),
      `${percent}\n${show(lines)}`,
    );
  }
});

test("a failed read keeps the dollars where they fit beside its last percentage", (t) => {
  const lines = drawSpending(
    t,
    380,
    spendingMaxi([spendingMonthly()], {
      status: "stale",
      fetchedAt: DEC_16 - 12 * MINUTE,
      error: "network",
    }),
  );
  if (!lines) return;
  const drawn = texts(inside(lines, "account-0"));
  const start = drawn.indexOf("Monthly");
  assert.deepEqual(drawn.slice(start), ["Monthly", DOLLARS, "1%"], show(lines));
  assertMuted(t, lines, DOLLARS);
});

test("windows without spend beside a Monthly one keep their 120 px name column at 700 px", (t) => {
  const lines = drawSpending(
    t,
    700,
    spendingMaxi([win("7d", 0.41, DEC_31_1900), spendingMonthly()]),
  );
  if (!lines) return;
  assert.match(
    elementOf(lines, "Weekly"),
    /\.w\[Number\(120\.0\)\]/,
    show(lines),
  );
  assert.doesNotMatch(elementOf(lines, "Weekly"), /:tooltip/, show(lines));
  assert.ok(texts(lines).includes(DOLLARS), show(lines));
});

test("as a popup the root's height is the same with and without the dollars", (t) => {
  const popup = (reading) =>
    drawForm(t, "detail", {
      props: { form: "detail", overlay: "overlay-1" },
      size: { width: 500, height: 640 },
      now: DEC_16,
      readings: [reading],
      accounts: ACCOUNTS,
    });
  const height = (lines) =>
    withId(lines, "detail-view")?.match(/\.h\[Number\(([\d.]+)\)\]/)?.[1];
  const spent = popup(spendingMaxi());
  if (!spent) return;
  const plain = popup(
    spendingMaxi([
      win("month", 0.01, DEC_31_1900, {
        label: "Monthly",
        durationMs: 31 * DAY,
      }),
    ]),
  );
  assert.ok(texts(spent).includes(DOLLARS), show(spent));
  assert.ok(!texts(plain).includes(DOLLARS), show(plain));
  assert.equal(height(spent), "210.0", show(spent));
  assert.equal(height(plain), "210.0", show(plain));
});
