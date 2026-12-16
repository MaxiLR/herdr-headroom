import { test } from "node:test";
import assert from "node:assert/strict";
import {
  stripFit,
  stripItem,
  stripSeparator,
  textWidth,
} from "../mods/headroom/logic/strip.js";
import { railTooltip } from "../mods/headroom/logic/rail.js";
import { rowOf } from "../mods/headroom/logic/rows.js";
import { NOW, reading, win } from "./helpers/fakes.mjs";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const block = (id, mod, extra = {}) => ({
  id,
  type: "block",
  content: { mod },
  ...extra,
});

const window = (bar) => ({
  id: "root",
  type: "row",
  children: [
    {
      id: "sidebar",
      type: "column",
      children: [block("spaces", "spaces"), block("agents", "agents")],
    },
    {
      id: "work",
      type: "column",
      children: [block("panes", "workspace-panes"), bar],
    },
  ],
});

const bar = (...children) => ({ id: "status", type: "row", children });

test("a block that follows another in its row draws the separator", () => {
  const layout = window(
    bar(block("status-bar", "workspace-status"), block("limits", "headroom")),
  );
  assert.equal(stripSeparator(layout, {}), true);
});

test("a block alone in its row draws none", () => {
  const layout = window(bar(block("limits", "headroom")));
  assert.equal(stripSeparator(layout, {}), false);
});

test("a block first in its row draws none", () => {
  const layout = window(
    bar(block("limits", "headroom"), block("status-bar", "workspace-status")),
  );
  assert.equal(stripSeparator(layout, {}), false);
});

test("two Headroom blocks and no props.fit: it cannot tell, so none", () => {
  const layout = window(
    bar(
      block("status-bar", "workspace-status"),
      block("limits", "headroom"),
      block("more-limits", "headroom"),
    ),
  );
  assert.equal(stripSeparator(layout, {}), false);
});

test("with props.fit the right one of two Headroom blocks is found", () => {
  const layout = {
    id: "root",
    type: "column",
    children: [
      {
        id: "sidebar-bar",
        type: "row",
        children: [block("side-limits", "headroom")],
      },
      bar(block("status-bar", "workspace-status"), block("limits", "headroom")),
    ],
  };
  assert.equal(stripSeparator(layout, { fit: "limits" }), true);
  assert.equal(stripSeparator(layout, { fit: "side-limits" }), false);
});

test("a props.fit that names no block draws none", () => {
  const layout = window(
    bar(block("status-bar", "workspace-status"), block("limits", "headroom")),
  );
  assert.equal(stripSeparator(layout, { fit: "elsewhere" }), false);
});

test("a block that follows another in a column draws none", () => {
  const layout = {
    id: "root",
    type: "column",
    children: [
      block("status-bar", "workspace-status"),
      block("limits", "headroom"),
    ],
  };
  assert.equal(stripSeparator(layout, {}), false);
});

test("a hidden block before it does not count", () => {
  const layout = window(
    bar(
      block("status-bar", "workspace-status", { hidden: true }),
      block("limits", "headroom"),
    ),
  );
  assert.equal(stripSeparator(layout, {}), false);
});

test("a shown block before a hidden one still counts", () => {
  const layout = window(
    bar(
      block("status-bar", "workspace-status"),
      block("clock", "clock", { hidden: true }),
      block("limits", "headroom"),
    ),
  );
  assert.equal(stripSeparator(layout, {}), true);
});

test("with no layout it draws none", () => {
  assert.equal(stripSeparator(null, {}), false);
});

const THREE = [
  { label: "maxi", bars: true, percent: "62%", tag: "5h" },
  { label: "maxi · Terac", bars: true, percent: "91%", tag: "5h" },
  { label: "maxilr", bars: true, percent: "23%", tag: "" },
];

test("the draft's three accounts are full at 640 px", () => {
  assert.deepEqual(stripFit(640, THREE, false), {
    density: "full",
    shown: 3,
    more: 0,
  });
  assert.deepEqual(stripFit(640, THREE, true), {
    density: "full",
    shown: 3,
    more: 0,
  });
});

test("at 400 px they lose their labels", () => {
  assert.deepEqual(stripFit(400, THREE, false), {
    density: "no-labels",
    shown: 3,
    more: 0,
  });
});

test("at 250 px they lose their bars too", () => {
  assert.deepEqual(stripFit(250, THREE, false), {
    density: "no-bars",
    shown: 3,
    more: 0,
  });
});

test("the middle dot counts 1.1 em: 544 px is not enough for them full", () => {
  assert.equal(stripFit(544, THREE, false).density, "no-labels");
  assert.equal(stripFit(544.6, THREE, false).density, "full");
});

test("narrower than even the first mark and percentage need, the first stays and the rest are counted", () => {
  assert.deepEqual(stripFit(80, THREE, false), {
    density: "no-bars",
    shown: 1,
    more: 2,
  });
});

test("a block not measured yet is drawn full, every account", () => {
  assert.deepEqual(stripFit(null, THREE, false), {
    density: "full",
    shown: 3,
    more: 0,
  });
});

const TWELVE = Array.from({ length: 12 }, (_, index) => ({
  label: `account ${index + 1}`,
  bars: true,
  percent: "62%",
  tag: "5h",
}));
const ITEM = 57.84;
const plus = (more) => (String(more).length + 1) * 7.08;
const handSum = (shown, more) =>
  28 + shown * ITEM + (shown - 1) * 16 + (more > 0 ? 16 + plus(more) : 0);

test("twelve accounts that do not fit 408 px: as many as fit, and +N for the rest", () => {
  assert.ok(handSum(12, 0) > 408);
  const fit = stripFit(408, TWELVE, false);
  assert.equal(fit.density, "no-bars");
  assert.ok(fit.shown < 12, JSON.stringify(fit));
  assert.ok(fit.more > 0, JSON.stringify(fit));
  assert.equal(fit.shown + fit.more, 12);
  assert.ok(handSum(fit.shown, fit.more) <= 408, JSON.stringify(fit));
  assert.ok(handSum(fit.shown + 1, fit.more - 1) > 408, JSON.stringify(fit));
  assert.deepEqual(fit, { density: "no-bars", shown: 4, more: 8 });
});

test("after the separator the ends are 2 + 1 + 16 before and 14 after", () => {
  assert.deepEqual(stripFit(342.53, TWELVE, true), {
    density: "no-bars",
    shown: 4,
    more: 8,
  });
  assert.deepEqual(stripFit(342.51, TWELVE, true), {
    density: "no-bars",
    shown: 3,
    more: 9,
  });
});

test("the +N item's own width counts: two digits are wider than one", () => {
  const twenty = Array.from({ length: 20 }, () => TWELVE[0]);
  assert.deepEqual(stripFit(344.61, twenty, false), {
    density: "no-bars",
    shown: 4,
    more: 16,
  });
  assert.deepEqual(stripFit(344.59, twenty, false), {
    density: "no-bars",
    shown: 3,
    more: 17,
  });
});

test("five accounts that fit give no +N", () => {
  const five = TWELVE.slice(0, 5);
  assert.deepEqual(stripFit(640, five, false), {
    density: "no-labels",
    shown: 5,
    more: 0,
  });
});

test("a label of 30 letters counts 92 px", () => {
  const long = [{ label: "a".repeat(30), bars: false, percent: null, tag: "" }];
  assert.equal(stripFit(138, long, false).density, "full");
  assert.equal(stripFit(137.9, long, false).density, "no-labels");
});

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

const spentMonth = () =>
  reading({
    windows: [
      win("month", 0.01, NOW + 15 * DAY + 4 * HOUR, {
        label: "Monthly",
        durationMs: 30 * DAY,
        spend: { used: 42.64, limit: 4250, currency: "USD" },
      }),
    ],
  });

test("the words an item's tooltip and spoken name take say a Monthly window's dollars", () => {
  assert.match(railTooltip(spentMonth(), NOW), /\$42\.64 of \$4,250\.00 spent/);
});

test("a Monthly window's item is the same with and without spend", () => {
  const spent = spentMonth();
  const { spend, ...window } = spent.windows[0];
  const plain = reading({ windows: [window] });
  assert.deepEqual(stripItem(rowOf(spent, NOW)), stripItem(rowOf(plain, NOW)));
  assert.deepEqual(stripItem(rowOf(spent, NOW)), {
    label: "maxi",
    bars: true,
    percent: "1%",
    tag: "",
    badge: false,
    level: "normal",
  });
});

test("a letter of ASCII counts 0.6 em, any other letter 1.1 em", () => {
  close(textWidth("maxi", 10), 24);
  close(textWidth("é", 10), 11);
  close(textWidth("·", 11.8), 12.98);
  close(textWidth("日本", 10), 22);
  close(textWidth("a😀", 10), 17);
});
