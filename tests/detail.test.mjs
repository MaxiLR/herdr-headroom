import { test } from "node:test";
import assert from "node:assert/strict";
import {
  HEIGHTS,
  ageText,
  clockText,
  nameLine,
  openHeight,
  windowsInOrder,
} from "../mods/headroom/logic/detail.js";
import { textWidth } from "../mods/headroom/logic/strip.js";
import { NOW, reading, win } from "./helpers/fakes.mjs";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Thursday 12 November 2026, 14:30 here.
const THURSDAY = new Date(2026, 10, 12, 14, 30).getTime();

test("clockText gives the time alone for a reset later today", () => {
  assert.equal(
    clockText(new Date(2026, 10, 12, 16, 20).getTime(), THURSDAY),
    "16:20",
  );
  assert.equal(
    clockText(new Date(2026, 10, 12, 23, 59).getTime(), THURSDAY),
    "23:59",
  );
});

test("clockText pads the hour and the minutes", () => {
  assert.equal(
    clockText(
      new Date(2026, 10, 13, 9, 5).getTime(),
      new Date(2026, 10, 13, 1, 0).getTime(),
    ),
    "09:05",
  );
});

test("clockText names the weekday for a reset on another day", () => {
  assert.equal(
    clockText(new Date(2026, 10, 16, 20, 30).getTime(), THURSDAY),
    "Mon 20:30",
  );
  assert.equal(
    clockText(new Date(2026, 10, 13, 0, 10).getTime(), THURSDAY),
    "Fri 00:10",
  );
  assert.equal(
    clockText(new Date(2026, 10, 14, 18, 30).getTime(), THURSDAY),
    "Sat 18:30",
  );
});

test("clockText gives the date with the time for a reset more than 6 days away", () => {
  assert.equal(
    clockText(new Date(2026, 11, 31, 19, 0).getTime(), THURSDAY),
    "Dec 31 19:00",
  );
  assert.equal(
    clockText(new Date(2026, 10, 27, 9, 5).getTime(), THURSDAY),
    "Nov 27 09:05",
  );
});

test("clockText keeps the weekday exactly 6 days away and takes the date a minute later", () => {
  assert.equal(
    clockText(new Date(2026, 10, 18, 14, 30).getTime(), THURSDAY),
    "Wed 14:30",
  );
  assert.equal(
    clockText(new Date(2026, 10, 18, 14, 31).getTime(), THURSDAY),
    "Nov 18 14:31",
  );
});

test("ageText says how old the newest reading is", () => {
  const readings = [
    reading({ fetchedAt: NOW - 9 * MINUTE }),
    reading({ id: "codex:b", fetchedAt: NOW - 2 * MINUTE }),
    reading({ id: "codex:c", fetchedAt: null, status: "stale" }),
  ];
  assert.equal(ageText(readings, NOW), "Read 2m ago");
  assert.equal(
    ageText([reading({ fetchedAt: NOW - 3 * HOUR - 12 * MINUTE })], NOW),
    "Read 3h 12m ago",
  );
});

test("ageText says just now under a minute", () => {
  assert.equal(
    ageText([reading({ fetchedAt: NOW - 20 * 1000 })], NOW),
    "Read just now",
  );
});

test("ageText is null before the first read and with no accounts", () => {
  assert.equal(ageText([], NOW), null);
  assert.equal(
    ageText([reading({ fetchedAt: null, status: "stale", windows: [] })], NOW),
    null,
  );
});

test("windowsInOrder: general longest first, then per-model, then the others", () => {
  const fiveHour = win("5h", 0.62, NOW + HOUR);
  const weekly = win("7d", 0.41, NOW + 4 * DAY);
  const sonnet = win("7d:sonnet", 0.18, NOW + 4 * DAY, {
    label: "Weekly · Sonnet",
  });
  const spark = win("extra:spark:7d", 0.12, NOW + 3 * DAY, {
    label: "Spark · Weekly",
    durationMs: 7 * DAY,
  });
  const ordered = windowsInOrder([spark, fiveHour, sonnet, weekly]);
  assert.deepEqual(
    ordered.map((window) => window.label),
    ["Weekly", "5-hour", "Weekly · Sonnet", "Spark · Weekly"],
  );
});

test("windowsInOrder keeps per-model and other windows in their order", () => {
  const opus = win("7d:opus", 0.3, NOW + DAY, { label: "Weekly · Opus" });
  const sonnet = win("7d:sonnet", 0.6, NOW + DAY, { label: "Weekly · Sonnet" });
  const a = win("extra:a:5h", 0.1, NOW + HOUR, {
    label: "A · 5-hour",
    durationMs: 5 * HOUR,
  });
  const b = win("extra:b:7d", 0.1, NOW + DAY, {
    label: "B · Weekly",
    durationMs: 7 * DAY,
  });
  assert.deepEqual(
    windowsInOrder([a, opus, b, sonnet]).map((window) => window.id),
    ["7d:opus", "7d:sonnet", "extra:a:5h", "extra:b:7d"],
  );
});

test("openHeight grows with the accounts and stops at the most a popup takes", () => {
  const one = openHeight([reading()]);
  const three = openHeight([
    reading(),
    reading({ id: "b" }),
    reading({ id: "c" }),
  ]);
  assert.ok(openHeight([]) < one, "an account adds height");
  assert.ok(one < three, "more accounts, more height");
  const many = Array.from({ length: 20 }, (_, index) =>
    reading({ id: `claude:${index}` }),
  );
  assert.equal(openHeight(many), 640);
});

test("openHeight counts the footer's second switch: 28 px more", () => {
  assert.equal(openHeight([reading()]), 229);
  assert.equal(openHeight([reading()], [], { strip: true }), 257);
  const many = Array.from({ length: 20 }, (_, index) =>
    reading({ id: `claude:${index}` }),
  );
  assert.equal(openHeight(many, [], { strip: true }), 640);
});

const SPEND = { used: 25.71, limit: 4250, currency: "USD" };
const DOLLARS = "$25.71 of $4,250.00 spent";
const monthly = (extra = { spend: SPEND }) =>
  win("month", 0.01, NOW + 15 * DAY + 4 * HOUR, {
    label: "Monthly",
    durationMs: 31 * DAY,
    ...extra,
  });
const BESIDE = {
  percent: "1%",
  reset: "resets in 15d 4h",
  clock: "Dec 31 19:00",
};
const SHARED = "Monthly · $25.71 of $4,250.00 spent";

test("stacked, the dollars are not drawn at 380 px and the name carries them", () => {
  const line = nameLine(monthly(), 380, BESIDE);
  assert.equal(line.dollars, null);
  assert.equal(line.tooltip, SHARED);
});

test("stacked, the dollars are drawn at 500 px and the name carries no tooltip", () => {
  const line = nameLine(monthly(), 500, BESIDE);
  assert.equal(line.dollars, DOLLARS);
  assert.equal(line.tooltip, null);
});

test("stacked, the dollars need 462.5 px of line: 494 px is short, 495 px holds them", () => {
  assert.equal(nameLine(monthly(), 494, BESIDE).dollars, null);
  assert.equal(nameLine(monthly(), 495, BESIDE).dollars, DOLLARS);
});

test("stacked, without the clock time or the reset the dollars need less room", () => {
  const failed = { percent: "1%", reset: null, clock: null };
  assert.equal(nameLine(monthly(), 380, failed).dollars, DOLLARS);
  assert.equal(nameLine(monthly(), 280, failed).dollars, null);
});

test("stacked below 340 px, where the clock time goes, a failed read's dollars give way too", () => {
  const failed = { percent: "1%", reset: null, clock: null };
  for (const width of [300, 320, 330, 339]) {
    const line = nameLine(monthly(), width, failed);
    assert.equal(line.dollars, null, `${width}`);
    assert.equal(line.tooltip, SHARED, `${width}`);
  }
  assert.equal(nameLine(monthly(), 340, failed).dollars, DOLLARS);
});

test("one line, the dollars are not drawn at 560 px: the name keeps its 120 px cell", () => {
  assert.deepEqual(nameLine(monthly(), 560, BESIDE), {
    dollars: null,
    tooltip: SHARED,
    cell: 120,
  });
});

test("one line, the dollars are drawn at 700 px: the cell is the name, 8 px and the dollars", () => {
  assert.deepEqual(nameLine(monthly(), 700, BESIDE), {
    dollars: DOLLARS,
    tooltip: null,
    cell: textWidth("Monthly", 12) + 8 + textWidth(DOLLARS, 11.5),
  });
});

test("one line, the cell grows only by what the view has over 520 px: 110.9 px", () => {
  assert.equal(nameLine(monthly(), 630, BESIDE).dollars, null);
  assert.equal(nameLine(monthly(), 631, BESIDE).dollars, DOLLARS);
});

test("a window without spend never has dollars, at any width", () => {
  for (const width of [280, 330, 380, 500, 519, 520, 560, 700, 1440, 4000]) {
    const line = nameLine(monthly({}), width, BESIDE);
    assert.equal(line.dollars, null, `${width}`);
    assert.equal(line.tooltip, null, `${width}`);
  }
  assert.equal(nameLine(monthly({}), 700, BESIDE).cell, 120);
});

test("a window without spend whose name is cut carries the name alone", () => {
  const name = "Weekly · Opus 4.5";
  const weekly = win("7d:opus", 0.18, NOW + 4 * DAY, { label: name });
  const beside = { percent: "18%", reset: "resets in 4d", clock: "Mon 20:30" };
  assert.equal(nameLine(weekly, 560, beside).tooltip, name);
  assert.equal(nameLine(weekly, 380, beside).tooltip, null);
});

test("openHeight is the same with and without spend, and the heights stay", () => {
  const spent = reading({ windows: [monthly()] });
  const plain = reading({ windows: [monthly({})] });
  assert.equal(openHeight([spent]), openHeight([plain]));
  assert.deepEqual(HEIGHTS, {
    header: 46,
    footer: 57,
    strip: 28,
    empty: 80,
    account: 49,
    who: 17,
    window: 33,
    full: 6,
    thin: 3,
    fact: 28,
  });
});

test("openHeight leaves out the login line of an account not read yet", () => {
  const first = { status: "stale", fetchedAt: null, windows: [] };
  assert.equal(
    openHeight([reading({ ...first, loginEndsAt: NOW + 2 * DAY })]),
    openHeight([reading({ ...first, loginEndsAt: null })]),
  );
});
