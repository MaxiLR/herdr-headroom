// A block as tall as its first two accounts: the height to ask its layout for.
import { STRIP_BELOW } from "./form.js";
import { listRowOf } from "./list.js";
import { rowOf } from "./rows.js";

export const LINE = 1;

export const HEADER = 41;

export const FIT_MIN = STRIP_BELOW;

const SHOWN = 2;

const LIST = {
  pt: 3,
  label: 26,
  ended: 14,
  bars: [6, 3],
  gap: 6,
  numbers: 20,
  pb: 6,
};
export const LIST_BELOW = 8;
const LIST_HINT = 17;

const RAIL = { py: 6, line: 16, gap: 4, bars: [5, 3] };
export const RAIL_EDGE = 4;
const RAIL_HINT = 6;

function barsHeight(full, short, [fullPx, shortPx], gap) {
  const bars = [full ? fullPx : null, short ? shortPx : null].filter(
    (px) => px !== null,
  );
  if (bars.length === 0) return 0;
  return bars.reduce((sum, px) => sum + px, 0) + gap * (bars.length - 1);
}

export function listRowHeight(reading, now) {
  const row = listRowOf(reading, now, null);
  return (
    LIST.pt +
    LIST.label +
    (row.ended !== null ? LIST.ended : 0) +
    (row.pair !== null
      ? barsHeight(row.pair.full, row.pair.short, LIST.bars, LIST.gap)
      : 0) +
    (row.numbers !== null ? LIST.numbers : 0) +
    LIST.pb
  );
}

export function railRowHeight(reading, now) {
  const row = rowOf(reading, now);
  const frame = 2 * RAIL.py + RAIL.line;
  if (row.state === "signed-out") return frame;
  const unread = row.state === "first" && !row.weekly && !row.short;
  return (
    frame +
    RAIL.gap +
    barsHeight(row.weekly || unread, row.short, RAIL.bars, RAIL.gap)
  );
}

function shown(readings, now, height) {
  return {
    rows: readings
      .slice(0, SHOWN)
      .reduce((sum, reading) => sum + height(reading, now), 0),
    cut: readings.length > SHOWN,
  };
}

export function listNeeds(readings, now) {
  const { rows, cut } = shown(readings, now, listRowHeight);
  return LINE + HEADER + rows + LIST_BELOW + (cut ? LIST_HINT : 0);
}

export function railNeeds(readings, now) {
  const { rows, cut } = shown(readings, now, railRowHeight);
  return LINE + RAIL_EDGE + rows + RAIL_EDGE + (cut ? RAIL_HINT : 0);
}

export function fitHeight(needed, last) {
  const px = Math.max(Math.ceil(needed), FIT_MIN);
  return px === last ? null : px;
}

export const FIT_KEY = "headroom.fit";

export function fitTo(view, needed) {
  const block = view.props.fit;
  if (!block) return;
  const { host } = view;
  const layout = host.shared("layout") ?? "";
  const remembered = host.shared(FIT_KEY) ?? {};
  const px = fitHeight(needed, remembered[layout]?.[block]);
  if (px === null) return;
  host.resize(block, px);
  host.setShared(FIT_KEY, {
    ...remembered,
    [layout]: { ...remembered[layout], [block]: px },
  });
}
