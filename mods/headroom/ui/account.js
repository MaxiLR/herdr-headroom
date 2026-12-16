import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import {
  accountHeight,
  accountOf,
  accountViewOf,
  openRemove,
} from "../logic/account.js";
import { canCut } from "../logic/cut.js";
import { textWidth } from "../logic/strip.js";
import { open as openConnect } from "./connect.js";
import { open as openDetail } from "./detail.js";
import { labelField, labelInput } from "./field.js";
import {
  bar,
  levelText,
  mark,
  pair,
  pressedGround,
  pressedSolid,
  pressedStep,
  spinner,
} from "./kit.js";

const CHEVRON = "mods/workspace-chrome/chevron-right.svg";
const REFRESH = "mods/headroom/icons/refresh.svg";
const PACE_LINE = "The line on a bar marks how much of its time has passed.";

const WIDTH = 380;
const HEADER = { left: 16, right: 10, mark: 16, gap: 8, refresh: 26 };
const LABEL = 14;
const PLAN = 12;
const AGE = 11.5;
const WHO = { left: 40, right: 16, size: 11.5, gap: 4 };
const WHO_BETWEEN = 2 * WHO.gap + textWidth("·", WHO.size);
const SIDES = 16;
const NAME = 12;
const SPEND = { size: 11.5, gap: 12 };

const EMPTY = { fraction: 0, level: "normal", pace: null };

function stateOf(view) {
  return (view.ui.account ??= {});
}

function liveOf(view) {
  return (view.ui.accountLive ??= { input: null, id: null, focused: false });
}

export function init(view, cx) {
  if (view.form !== "account") return;
  if (accountOf(view) === null) closeOnce(view);
  else if (stateOf(view).renaming && renameInput(view) === null) {
    startRename(view, cx);
  }
}

export function startRename(view, _cx) {
  const reading = accountOf(view);
  if (reading === null) return;
  const live = liveOf(view);
  if (renameInput(view) !== null) {
    live.input.focus();
    return;
  }
  const input = labelInput(reading.label, {
    submit: () => submitRename(view),
    focus: (focused) => {
      live.focused = focused;
    },
  });
  live.input = input;
  live.id = reading.id;
  live.focused = true;
  stateOf(view).renaming = true;
  input.focus();
}

export function renameInput(view) {
  const live = liveOf(view);
  if (!stateOf(view).renaming || live.id !== view.props.account) return null;
  return live.input;
}

export function submitRename(view) {
  const input = renameInput(view);
  if (input === null) return;
  const id = liveOf(view).id;
  const text = input.value();
  endRename(view);
  view.store.rename(id, text);
}

export function cancelRename(view) {
  endRename(view);
}

function endRename(view) {
  const live = liveOf(view);
  live.input = null;
  live.id = null;
  live.focused = false;
  stateOf(view).renaming = false;
}

export function signInAgain(view) {
  const reading = accountOf(view);
  if (reading === null) return;
  closeOnce(view);
  openConnect(view, { provider: reading.provider, account: reading.id });
}

export function askRemove(view) {
  const reading = accountOf(view);
  if (reading === null) return;
  openRemove(view, reading.id);
}

function closeOnce(view) {
  const state = stateOf(view);
  if (state.closed || !view.props.overlay) return;
  state.closed = true;
  view.host.closeOverlay(view.props.overlay);
}

export function refresh(view, cx) {
  const state = stateOf(view);
  const reading = accountOf(view);
  if (state.refreshing || reading === null) return;
  const read = view.store.refresh(reading.id);
  if (!read.started) return;
  state.refreshing = true;
  cx.notify();
  cx.spawn(async (cx) => {
    try {
      await read;
    } finally {
      state.refreshing = false;
      cx.notify();
    }
  });
}

function header(reading, shown, view) {
  const t = view.theme;
  const turning = view.ui.account?.refreshing === true || shown.empty;
  const input = renameInput(view);
  return h_flex()
    .h(26)
    .mt(12)
    .ml(HEADER.left)
    .mr(HEADER.right)
    .flex_none()
    .gap(HEADER.gap)
    .items_center()
    .child(mark(reading.provider, HEADER.mark, t))
    .child(
      input !== null
        ? renameField(reading, input, view)
        : title(reading, shown, titlePlace(shown, view), t),
    )
    .when(shown.age !== null, (el) =>
      el.child(
        div()
          .flex_none()
          .text_size(AGE)
          .text_color(t.muted)
          .whitespace_nowrap()
          .child(shown.age),
      ),
    )
    .child(
      div()
        .id("refresh")
        .role("button")
        .accessibility_label("Refresh")
        .tooltip("Refresh")
        .size(HEADER.refresh)
        .flex_none()
        .flex()
        .items_center()
        .justify_center()
        .rounded(6)
        .cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .active(pressedGround(t))
        .on_click((_event, cx) => refresh(view, cx))
        .child(
          turning
            ? spinner(14, t)
            : svg(REFRESH).size(14).flex_none().text_color(t.muted),
        ),
    );
}

function titlePlace(shown, view) {
  const age = shown.age === null ? 0 : HEADER.gap + textWidth(shown.age, AGE);
  return (
    (view.size?.width ?? WIDTH) -
    HEADER.left -
    HEADER.right -
    HEADER.mark -
    HEADER.gap -
    age -
    HEADER.gap -
    HEADER.refresh
  );
}

function title(reading, shown, place, t) {
  const label = reading.label;
  const labelPlace = place - (shown.plan === null ? 0 : HEADER.gap);
  const planPlace = labelPlace - textWidth(label, LABEL);
  return h_flex()
    .flex_1()
    .min_w(0)
    .gap(HEADER.gap)
    .items_baseline()
    .child(
      div()
        .min_w(0)
        .truncate()
        .role("heading")
        .text_size(LABEL)
        .font_semibold()
        .text_color(shown.state === "signed-out" ? t.muted : t.foreground)
        .when(canCut(label, LABEL, labelPlace), (el) => el.tooltip(label))
        .child(label),
    )
    .when(shown.plan !== null, (el) =>
      el.child(
        div()
          .min_w(0)
          .flex_shrink(1000)
          .truncate()
          .text_size(PLAN)
          .text_color(t.muted)
          .when(canCut(shown.plan, PLAN, planPlace), (el) =>
            el.tooltip(shown.plan),
          )
          .child(shown.plan),
      ),
    );
}

function whoLine(who, width, t) {
  const line = width - WHO.left - WHO.right - WHO_BETWEEN * (who.length - 1);
  const all = who.reduce((sum, part) => sum + textWidth(part, WHO.size), 0);
  return h_flex()
    .flex_none()
    .h(16)
    .mt(1)
    .pl(WHO.left)
    .pr(WHO.right)
    .gap(WHO.gap)
    .items_center()
    .text_size(WHO.size)
    .text_color(t.muted)
    .children(
      who.flatMap((part, i) => {
        const place = line - (all - textWidth(part, WHO.size));
        return [
          ...(i > 0 ? [div().flex_none().text_color(t.dim).child("·")] : []),
          div()
            .min_w(0)
            .truncate()
            .when(canCut(part, WHO.size, place), (el) => el.tooltip(part))
            .child(part),
        ];
      }),
    );
}

function windowView(window, k, dimmed, width, t) {
  return v_flex()
    .flex_none()
    .mt(13)
    .child(nameLine(window, width - 2 * SIDES, t))
    .child(
      div()
        .mt(6)
        .child(
          bar(
            {
              id: `window-${k}`,
              ...window.bar,
              thin: window.thin,
              dimmed,
              ground: t.popover,
            },
            t,
          ),
        ),
    )
    .child(
      h_flex()
        .h(14)
        .mt(6)
        .gap(8)
        .items_center()
        .justify_between()
        .text_size(11)
        .text_color(t.muted)
        .whitespace_nowrap()
        .child(
          h_flex()
            .min_w(0)
            .gap(4)
            .items_baseline()
            .child(
              div()
                .flex_none()
                .text_color(levelText(window.level, t))
                .child(window.percent),
            )
            .when(window.reset !== null, (el) =>
              el
                .child(div().flex_none().text_color(t.dim).child("·"))
                .child(div().min_w(0).truncate().child(window.reset)),
            ),
        )
        .when(window.clock !== null, (el) =>
          el.child(div().flex_none().child(window.clock)),
        ),
    );
}

function nameLine(window, line, t) {
  if (window.spend === null) return windowName(div().h(16), window, line, t);
  const place = line - SPEND.gap - textWidth(window.spend, SPEND.size);
  return h_flex()
    .h(16)
    .gap(SPEND.gap)
    .items_baseline()
    .justify_between()
    .child(windowName(div(), window, place, t))
    .child(
      div()
        .flex_none()
        .whitespace_nowrap()
        .text_size(SPEND.size)
        .text_color(t.muted)
        .child(window.spend),
    );
}

function windowName(el, window, place, t) {
  return el
    .min_w(0)
    .truncate()
    .text_size(NAME)
    .text_color(t.foreground)
    .when(canCut(window.name, NAME, place), (named) =>
      named.tooltip(window.name),
    )
    .child(window.name);
}

function firstTracks(t) {
  return div()
    .flex_none()
    .mt(16)
    .child(
      pair(
        {
          id: "first",
          full: EMPTY,
          short: EMPTY,
          heights: [6, 3],
          gap: 6,
          ground: t.popover,
        },
        t,
      ),
    );
}

function paceLine(t) {
  return h_flex()
    .flex_none()
    .mt(14)
    .gap(8)
    .items_start()
    .text_size(11.5)
    .text_color(t.muted)
    .child(
      h_flex()
        .h(16)
        .w(18)
        .flex_none()
        .items_center()
        .child(
          bar(
            { id: "pace-key", fraction: 0.5, pace: 0.5, ground: t.popover },
            t,
          ),
        ),
    )
    .child(div().flex_1().min_w(0).line_height("16px").child(PACE_LINE));
}

function loginLine(login, t) {
  return div()
    .flex_none()
    .mt(12)
    .h(16)
    .min_w(0)
    .truncate()
    .text_size(11.5)
    .text_color(login.warning ? levelText("high", t) : t.muted)
    .child(login.text);
}

function renameField(reading, input, view) {
  return labelField(
    input,
    {
      label: reading.label,
      focused: liveOf(view).focused,
      cancel: () => cancelRename(view),
    },
    view.theme,
  );
}

function actions(shown, view) {
  const t = view.theme;
  const signedOut = shown.state === "signed-out";
  return h_flex()
    .id("account-actions")
    .flex_none()
    .flex_wrap()
    .px(16)
    .py(12)
    .gap(8)
    .items_center()
    .border_t(1)
    .border_color(t.border)
    .child(
      action("rename", "Rename", t).on_click((_event, cx) => {
        startRename(view, cx);
        cx.notify();
      }),
    )
    .child(
      action("sign-in", "Sign in again", t, { solid: signedOut }).on_click(() =>
        signInAgain(view),
      ),
    )
    .child(
      action("remove", "Remove", t, { color: levelText("critical", t) })
        .ml_auto()
        .on_click(() => askRemove(view)),
    );
}

function action(id, text, t, { solid = false, color = t.foreground } = {}) {
  return div()
    .id(id)
    .role("button")
    .flex_none()
    .h(30)
    .px(12)
    .flex()
    .items_center()
    .rounded(8)
    .border_1()
    .border_color(solid ? t.solid : t.input)
    .bg(solid ? t.solid : t.raised)
    .text_size(12.5)
    .font_medium()
    .text_color(solid ? t.solid_foreground : color)
    .whitespace_nowrap()
    .cursor_pointer()
    .hover((s) => (solid ? s.opacity(0.88) : s.bg(t.selected)))
    .active(solid ? pressedSolid() : pressedStep(t))
    .child(text);
}

function detailRow(view) {
  const t = view.theme;
  return h_flex()
    .id("open-detail")
    .role("button")
    .flex_none()
    .h(38)
    .pl(16)
    .pr(12)
    .gap(8)
    .items_center()
    .border_t(1)
    .border_color(t.border)
    .text_size(12)
    .text_color(t.muted)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .on_click(() => {
      closeOnce(view);
      openDetail(view);
    })
    .child(div().flex_1().min_w(0).truncate().child("Accounts and settings"))
    .child(svg(CHEVRON).size(14).flex_none().text_color(t.muted));
}

export function render(view, cx) {
  const t = view.theme;
  const reading = accountOf(view);
  const account =
    reading === null
      ? undefined
      : view.store.accounts().find((entry) => entry.id === reading.id);
  const root = v_flex().id("account-view");
  const ground = (
    view.props.overlay
      ? root.w_full().h(accountHeight(reading, account))
      : root.size_full()
  )
    .min_h(0)
    .bg(t.popover);
  if (reading === null) {
    closeOnce(view);
    return ground;
  }
  const shown = accountViewOf(reading, account, view.now);
  const width = view.size?.width ?? WIDTH;
  return ground
    .text_size(13)
    .child(header(reading, shown, view))
    .when(shown.who.length > 0, (el) => el.child(whoLine(shown.who, width, t)))
    .child(
      v_flex()
        .id("account-windows")
        .flex_1()
        .min_h(0)
        .overflow_y_scrollbar()
        .px(SIDES)
        .pb(15)
        .children(
          shown.windows.map((window, k) =>
            windowView(window, k, shown.dimmed, width, t),
          ),
        )
        .when(shown.empty, (el) => el.child(firstTracks(t)))
        .when(shown.paced, (el) => el.child(paceLine(t)))
        .when(shown.login !== null, (el) =>
          el.child(loginLine(shown.login, t)),
        ),
    )
    .child(actions(shown, view))
    .child(detailRow(view));
}
