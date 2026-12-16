// The account view: what it draws of a reading, its popup and the remove dialog.

import { ageText, clockText, OPEN_MAX, windowsInOrder } from "./detail.js";
import { levelOf } from "./levels.js";
import { untilReset } from "./pace.js";
import { barOf, isThin, rowOf, stateOf } from "./rows.js";
import {
  failedText,
  loginText,
  percentText,
  shortDate,
  spendText,
} from "./words.js";

const WIDTH = 380;

export const HEIGHTS = {
  header: 38,
  who: 17,
  window: 55,
  full: 6,
  thin: 3,
  first: 31,
  pace: 30,
  login: 28,
  bottom: 15,
  actions: 55,
  detail: 39,
  frame: 2,
};

export function accountOf(view) {
  const id = view.props.account;
  return view.readings.find((reading) => reading.id === id) ?? null;
}

function shapeOf(reading, account) {
  const state = stateOf(reading);
  const windows =
    state === "signed-out" || state === "first"
      ? []
      : windowsInOrder(reading.windows);
  return {
    state,
    who: [account?.email, account?.organization].filter(Boolean),
    windows,
    paced: state === "ok" && windows.some((window) => window.resetsAt != null),
    login:
      state === "signed-out" ||
      (state !== "first" && reading.loginEndsAt != null),
  };
}

export function accountViewOf(reading, account, now) {
  const shape = shapeOf(reading, account);
  const { state } = shape;
  const failed = state === "failed";
  const row = rowOf(reading, now);
  return {
    state,
    plan: state === "first" ? null : (reading.plan ?? null),
    who: shape.who,
    age: failed
      ? failedText(reading, now)
      : state === "ok"
        ? ageText([reading], now)
        : null,
    windows: shape.windows.map((window) => windowOf(window, now, failed)),
    dimmed: failed,
    empty: state === "first",
    paced: shape.paced,
    login: shape.login
      ? {
          text:
            state === "signed-out" || row.loginWarning
              ? loginText(reading, now)
              : `Login ends ${shortDate(reading.loginEndsAt)}`,
          warning: row.loginWarning,
        }
      : null,
  };
}

function windowOf(window, now, failed) {
  const level = levelOf(window);
  const { fraction, pace } = barOf(window, now);
  const left = failed ? null : untilReset(window, now);
  const limit = level === "limit" && !failed;
  return {
    name: window.label,
    bar: { fraction, level, pace: failed ? null : pace },
    thin: isThin(window),
    percent: limit ? "At limit" : percentText(window),
    level: failed ? "normal" : level,
    reset:
      left !== null
        ? `resets in ${left}`
        : failed || limit
          ? null
          : "not started",
    clock: left === null ? null : clockText(window.resetsAt, now),
    spend: spendText(window),
  };
}

export function accountHeight(reading, account) {
  let px =
    HEIGHTS.header +
    HEIGHTS.bottom +
    HEIGHTS.actions +
    HEIGHTS.detail +
    HEIGHTS.frame;
  if (reading) {
    const shape = shapeOf(reading, account);
    if (shape.who.length > 0) px += HEIGHTS.who;
    for (const window of shape.windows) {
      px += HEIGHTS.window + (isThin(window) ? HEIGHTS.thin : HEIGHTS.full);
    }
    if (shape.state === "first") px += HEIGHTS.first;
    if (shape.paced) px += HEIGHTS.pace;
    if (shape.login) px += HEIGHTS.login;
  }
  return Math.min(OPEN_MAX, px);
}

export function openAccount(view, id) {
  const reading = view.readings.find((entry) => entry.id === id) ?? null;
  const account = view.store.accounts().find((entry) => entry.id === id);
  view.host.openOverlay({
    mod: "headroom",
    kind: "popup",
    width: WIDTH,
    height: accountHeight(reading, account),
    props: { form: "account", account: id },
  });
}

export function openRemove(view, id) {
  view.host.openOverlay({
    mod: "headroom",
    kind: "dialog",
    width: WIDTH,
    props: { remove: id },
  });
}

export function removeQuestion(label) {
  return {
    title: `Remove ${label}?`,
    detail: "Its stored login is deleted from this computer.",
  };
}
