// The hint on the bottom edge of the list and the rail.
import {
  HEADER,
  LINE,
  LIST_BELOW,
  listRowHeight,
  RAIL_EDGE,
  railRowHeight,
} from "./fit.js";

const SUBPIXEL_CUT_SLACK = 0.5;

const FORMS = {
  list: {
    row: listRowHeight,
    top: 0,
    bottom: LIST_BELOW,
    above: LINE + HEADER,
  },
  rail: { row: railRowHeight, top: RAIL_EDGE, bottom: RAIL_EDGE, above: LINE },
};

export function moreBelow(heights, area, position, top = 0) {
  const end = position + area + SUBPIXEL_CUT_SLACK;
  let bottom = top;
  let below = 0;
  for (const height of heights) {
    bottom += height;
    if (bottom > end) below += 1;
  }
  return below;
}

function measure(view, form) {
  if (!view.size) return null;
  const { row, top, bottom, above } = FORMS[form];
  const heights = view.readings.map((reading) => row(reading, view.now));
  const rows = heights.reduce((sum, px) => sum + px, 0);
  return {
    heights,
    top,
    content: top + rows + bottom,
    area: view.size.height - above,
  };
}

function held(position, { content, area }) {
  return Math.min(Math.max(position, 0), Math.max(content - area, 0));
}

export function hintCount(view, form) {
  const box = measure(view, form);
  if (box === null) return 0;
  const state = (view.ui[form] ??= {});
  state.scrolled = held(state.scrolled ?? 0, box);
  return moreBelow(box.heights, box.area, state.scrolled, box.top);
}

export function wheel(view, form, delta) {
  const box = measure(view, form);
  if (box === null) return false;
  const was = hintCount(view, form);
  view.ui[form].scrolled = held(view.ui[form].scrolled - delta, box);
  return hintCount(view, form) !== was;
}

export function drawn(view) {
  for (const form of Object.keys(FORMS)) {
    if (form !== view.form) delete view.ui[form];
  }
}

export function moreWords(count) {
  return `${count} more account${count === 1 ? "" : "s"}`;
}
