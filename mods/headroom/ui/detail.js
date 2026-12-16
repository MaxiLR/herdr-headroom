import { div, svg } from "gpui-kit";
import { Switch, h_flex, v_flex } from "gpui-base";
import { accountViewOf, openAccount, openRemove } from "../logic/account.js";
import { canCut } from "../logic/cut.js";
import {
  NAME_COLUMN,
  NAME_SIZE,
  NARROW_PX,
  SIDES,
  WIDE_PX,
  WINDOW_GAP,
  WINDOW_SMALL,
  ageText,
  arrowsOf,
  clockText,
  moveAccount,
  nameLine,
  openHeight,
  windowsInOrder,
} from "../logic/detail.js";
import { levelOf } from "../logic/levels.js";
import { listRowOf } from "../logic/list.js";
import { untilReset } from "../logic/pace.js";
import { setNotify } from "../logic/publish.js";
import { barOf, isThin, rowOf } from "../logic/rows.js";
import { STRIP_BLOCK, stripBlock, textWidth } from "../logic/strip.js";
import { failedText, percentText } from "../logic/words.js";
import { open as openConnect } from "./connect.js";
import { labelField, labelInput } from "./field.js";
import {
  bar,
  levelText,
  mark,
  pressedGround,
  pressedStep,
  pressedWord,
  spinner,
} from "./kit.js";
import { moreMenu } from "./menu.js";

const REFRESH = "mods/headroom/icons/refresh.svg";
const ARROW_UP = "mods/headroom/icons/arrow-up.svg";
const ARROW_DOWN = "mods/headroom/icons/arrow-down.svg";
const PLUS = "mods/workspace-chrome/plus.svg";

const WIDTH = 380;

const LINE = { mark: 16, gap: 8, control: 22, between: 2 };
const LABEL = 13;
const PLAN = 12;
const FAILED = 11.5;
const SIGN_IN = 12;
const WHO = { left: 24, size: 11.5, gap: 4 };
const WHO_BETWEEN = 2 * WHO.gap + textWidth("·", WHO.size);

const NOTIFY = "Notify at 90% and at the limit";
const STRIP = "Show in status bar";

const SLIDE = { duration: 160, easing: "ease-out" };

function heightOf(view) {
  return openHeight(view.readings, view.store.accounts(), {
    strip: stripBlock(view.host.layout()) !== null,
  });
}

export function open(view) {
  view.host.openOverlay({
    mod: "headroom",
    kind: "popup",
    width: WIDTH,
    height: heightOf(view),
    props: { form: "detail" },
  });
}

function stateOf(view) {
  return (view.ui.detail ??= {});
}

function liveOf(view) {
  return (view.ui.detailLive ??= { input: null, id: null, focused: false });
}

export function init(view, cx) {
  if (view.form !== "detail") return;
  const id = stateOf(view).renaming;
  if (id && renameInput(view) === null) startRename(view, id, cx);
}

export function chooseMenu(view, id, key, cx) {
  stateOf(view).menu = null;
  if (key === "rename") startRename(view, id, cx);
  else if (key === "remove") openRemove(view, id);
}

function startRename(view, id, cx) {
  const reading = view.readings.find((entry) => entry.id === id);
  if (!reading) return;
  const live = liveOf(view);
  const input = labelInput(reading.label, {
    submit: () => submitRename(view),
    focus: (focused) => {
      live.focused = focused;
    },
  });
  live.input = input;
  live.id = id;
  live.focused = true;
  stateOf(view).renaming = id;
  input.focus();
  cx.spawn(async (cx) => {
    await cx.sleep(50);
    if (live.input === input) input.focus();
  });
}

export function renameInput(view) {
  const id = stateOf(view).renaming;
  const live = liveOf(view);
  return id && live.id === id ? live.input : null;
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
  stateOf(view).renaming = null;
}

export function setStrip(view, checked) {
  if (checked) view.host.show(STRIP_BLOCK);
  else view.host.hide(STRIP_BLOCK);
}

function closeSelf(view) {
  const state = stateOf(view);
  if (state.closed || !view.props.overlay) return;
  state.closed = true;
  view.host.closeOverlay(view.props.overlay);
}

function refresh(view, cx) {
  const state = stateOf(view);
  if (state.refreshing) return;
  const read = view.store.refresh();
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

function header(view) {
  const t = view.theme;
  const age = ageText(view.readings, view.now);
  const refreshing = view.ui.detail?.refreshing === true;
  return h_flex()
    .h(46)
    .flex_none()
    .pl(16)
    .pr(10)
    .gap(6)
    .items_center()
    .child(
      div()
        .flex_1()
        .min_w(0)
        .role("heading")
        .text_size(14)
        .font_semibold()
        .text_color(t.foreground)
        .child("Limits"),
    )
    .when(age !== null, (el) =>
      el.child(
        div()
          .flex_none()
          .text_size(11.5)
          .text_color(t.muted)
          .whitespace_nowrap()
          .child(age),
      ),
    )
    .child(
      div()
        .id("refresh")
        .role("button")
        .accessibility_label("Refresh")
        .tooltip("Refresh")
        .size(26)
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
          refreshing
            ? spinner(14, t)
            : svg(REFRESH).size(14).flex_none().text_color(t.muted),
        ),
    );
}

function labelPlace(reading, row, view, width) {
  const right =
    row.state === "failed"
      ? [textWidth(failedText(reading, view.now), FAILED)]
      : row.state === "signed-out"
        ? [textWidth("Sign in again", SIGN_IN)]
        : [];
  const controls =
    arrowsOf(view.readings, reading.id) === null
      ? LINE.control
      : 3 * LINE.control + 2 * LINE.between;
  const parts = 4 + (reading.plan ? 1 : 0) + right.length;
  return (
    width -
    2 * SIDES -
    LINE.mark -
    right.reduce((sum, px) => sum + px, 0) -
    controls -
    (parts - 1) * LINE.gap
  );
}

function labelLine(reading, row, index, view, width) {
  const t = view.theme;
  const signedOut = row.state === "signed-out";
  const input =
    stateOf(view).renaming === reading.id ? renameInput(view) : null;
  const label = reading.label;
  const place = labelPlace(reading, row, view, width);
  const planPlace = place - textWidth(label, LABEL);
  const line = h_flex()
    .h(24)
    .gap(LINE.gap)
    .items_center()
    .child(mark(reading.provider, LINE.mark, t));
  const named =
    input !== null
      ? line.child(nameField(reading, input, index, view))
      : line
          .child(
            div()
              .min_w(0)
              .truncate()
              .text_size(LABEL)
              .font_medium()
              .text_color(signedOut ? t.muted : t.foreground)
              .when(canCut(label, LABEL, place), (el) => el.tooltip(label))
              .child(label),
          )
          .when(Boolean(reading.plan), (el) =>
            el.child(
              div()
                .min_w(0)
                .flex_shrink(1000)
                .truncate()
                .text_size(PLAN)
                .text_color(t.muted)
                .when(canCut(reading.plan, PLAN, planPlace), (el) =>
                  el.tooltip(reading.plan),
                )
                .child(reading.plan),
            ),
          )
          .child(div().flex_1())
          .when(row.state === "failed", (el) =>
            el.child(
              div()
                .flex_none()
                .text_size(FAILED)
                .text_color(t.muted)
                .whitespace_nowrap()
                .child(failedText(reading, view.now)),
            ),
          )
          .when(signedOut, (el) => el.child(signInAgain(reading, index, view)));
  return named.child(controls(reading, index, view));
}

function nameField(reading, input, index, view) {
  return labelField(
    input,
    {
      label: reading.label,
      focused: liveOf(view).focused,
      cancel: () => cancelRename(view),
    },
    view.theme,
  )
    .id(`account-${index}-name`)
    .on_mouse_down("left", (_event, cx) => cx.stop_propagation())
    .on_click((_event, cx) => cx.stop_propagation());
}

function signInAgain(reading, index, view) {
  const t = view.theme;
  return div()
    .id(`account-${index}-sign-in`)
    .role("button")
    .accessibility_label(`Sign in again to ${reading.label}`)
    .flex_none()
    .text_size(12)
    .text_color(t.accent)
    .px(6)
    .py(5)
    .mx(-6)
    .my(-5)
    .rounded(6)
    .cursor_pointer()
    .hover((s) => s.underline())
    .active(pressedWord())
    .on_mouse_down("left", (_event, cx) => cx.stop_propagation())
    .on_click((_event, cx) => {
      cx.stop_propagation();
      closeSelf(view);
      openConnect(view, {
        provider: reading.provider,
        account: reading.id,
      });
    })
    .child("Sign in again");
}

function controls(reading, index, view) {
  const state = stateOf(view);
  const arrows = arrowsOf(view.readings, reading.id);
  return h_flex()
    .flex_none()
    .gap(2)
    .items_center()
    .when(arrows !== null, (el) =>
      el
        .child(arrow(reading, index, -1, arrows?.up, view))
        .child(arrow(reading, index, 1, arrows?.down, view)),
    )
    .child(
      moreMenu(
        {
          index,
          open: state.menu === reading.id,
          onOpenChange: (open, cx) => {
            if (open) state.menu = reading.id;
            else if (state.menu === reading.id) state.menu = null;
            cx.notify();
          },
          onChoose: (key, cx) => chooseMenu(view, reading.id, key, cx),
        },
        view.theme,
      ),
    );
}

function arrow(reading, index, delta, enabled, view) {
  const t = view.theme;
  const up = delta < 0;
  const name = up ? "Move up" : "Move down";
  return div()
    .id(`account-${index}-${up ? "up" : "down"}`)
    .role("button")
    .accessibility_label(name)
    .tooltip(name)
    .disabled(!enabled)
    .size(22)
    .flex_none()
    .flex()
    .items_center()
    .justify_center()
    .rounded(6)
    .when(enabled, (el) =>
      el
        .cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .active(pressedGround(t)),
    )
    .when(!enabled, (el) => el.opacity(0.35))
    .on_mouse_down("left", (_event, cx) => cx.stop_propagation())
    .on_click((_event, cx) => {
      cx.stop_propagation();
      moveAccount(view, reading.id, delta);
    })
    .child(
      svg(up ? ARROW_UP : ARROW_DOWN)
        .size(14)
        .flex_none()
        .text_color(t.muted),
    );
}

function whoLine(account, width, t) {
  const parts = [account?.email, account?.organization].filter(Boolean);
  if (parts.length === 0) return null;
  const line = width - 2 * SIDES - WHO.left - WHO_BETWEEN * (parts.length - 1);
  const all = parts.reduce((sum, part) => sum + textWidth(part, WHO.size), 0);
  return h_flex()
    .h(16)
    .mt(1)
    .pl(WHO.left)
    .gap(WHO.gap)
    .items_center()
    .text_size(WHO.size)
    .text_color(t.muted)
    .children(
      parts.flatMap((part, i) => {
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

function windowView(window, id, view, { dimmed, wide, narrow, width }) {
  const t = view.theme;
  const level = levelOf(window);
  const { fraction, pace } = barOf(window, view.now);
  const left = dimmed ? null : untilReset(window, view.now);
  const percent =
    level === "limit" && !dimmed ? "At limit" : percentText(window);
  const reset = dimmed
    ? null
    : left === null
      ? "not started"
      : `resets in ${left}`;
  const clock =
    left === null || narrow ? null : clockText(window.resetsAt, view.now);
  const track = bar(
    {
      id,
      fraction,
      level,
      pace,
      thin: isThin(window),
      dimmed,
      ground: t.popover,
    },
    t,
  );
  const line = nameLine(window, width, { percent, reset, clock });
  const name = div()
    .min_w(0)
    .truncate()
    .text_color(t.muted)
    .when(line.tooltip !== null, (el) => el.tooltip(line.tooltip))
    .child(window.label);
  const dollars =
    line.dollars === null
      ? null
      : div()
          .text_size(WINDOW_SMALL)
          .text_color(t.muted)
          .whitespace_nowrap()
          .child(line.dollars);
  const number = div()
    .flex_none()
    .text_color(levelText(dimmed ? "normal" : level, t))
    .whitespace_nowrap()
    .child(percent);
  const resets = div()
    .flex_none()
    .text_size(WINDOW_SMALL)
    .text_color(t.muted)
    .whitespace_nowrap()
    .when(reset !== null, (el) => el.child(reset));
  const time = div()
    .flex_none()
    .text_size(WINDOW_SMALL)
    .text_color(t.muted)
    .whitespace_nowrap();

  if (wide) {
    return h_flex()
      .mt(9)
      .h(16)
      .gap(14)
      .items_center()
      .text_size(NAME_SIZE)
      .child(
        (dollars === null
          ? name
          : h_flex()
              .gap(WINDOW_GAP)
              .items_center()
              .child(name.flex_none())
              .child(dollars.flex_none())
        )
          .w(line.cell)
          .flex_none(),
      )
      .child(div().flex_1().min_w(0).child(track))
      .child(number.w(56).text_right())
      .child(resets.w(104))
      .child(
        time
          .w(84)
          .text_right()
          .when(clock !== null, (el) => el.child(clock)),
      );
  }
  return v_flex()
    .mt(11)
    .child(
      h_flex()
        .h(16)
        .mb(6)
        .gap(WINDOW_GAP)
        .items_center()
        .text_size(NAME_SIZE)
        .child(dollars === null ? name.flex_1() : name.flex_none())
        .when(dollars !== null, (el) => el.child(dollars.flex_1().min_w(0)))
        .child(number)
        .when(reset !== null, (el) => el.child(resets))
        .when(clock !== null, (el) => el.child(time.child(clock))),
    )
    .child(track);
}

function loginLine(login, t) {
  if (login === null) return null;
  return div()
    .mt(12)
    .h(16)
    .text_size(11.5)
    .text_color(login.warning ? levelText("high", t) : t.muted)
    .child(login.text);
}

function section(reading, index, account, view) {
  const t = view.theme;
  const row = rowOf(reading, view.now);
  const width = view.size?.width ?? WIDTH;
  const layout = {
    dimmed: row.state === "failed",
    wide: width >= WIDE_PX,
    narrow: width < NARROW_PX,
    width,
  };
  const windows =
    row.state === "signed-out" ? [] : windowsInOrder(reading.windows);
  const who = whoLine(account, width, t);
  const login = loginLine(accountViewOf(reading, account, view.now).login, t);
  return v_flex()
    .id(`account-${index}`)
    .role("button")
    .accessibility_label(listRowOf(reading, view.now, width).spoken)
    .flex_none()
    .pt(11)
    .pb(13)
    .px(SIDES)
    .border_t(1)
    .border_color(t.border)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .on_click(() => {
      closeSelf(view);
      openAccount(view, reading.id);
    })
    .child(labelLine(reading, row, index, view, width))
    .when(who !== null, (el) => el.child(who))
    .children(
      windows.map((window) =>
        windowView(window, `bar-${reading.id}-${window.id}`, view, layout),
      ),
    )
    .when(login !== null, (el) => el.child(login));
}

function empty(t) {
  return v_flex()
    .flex_none()
    .px(16)
    .pt(14)
    .pb(18)
    .gap(4)
    .border_t(1)
    .border_color(t.border)
    .child(
      div()
        .text_size(13)
        .font_medium()
        .text_color(t.foreground)
        .child("No accounts yet"),
    )
    .child(
      div()
        .text_size(12)
        .line_height(1.45)
        .text_color(t.muted)
        .child(
          "Connect a Claude or Codex account to see how close it is to its limits.",
        ),
    );
}

function toggle(id, on, label, turn, t) {
  return Switch.new(id)
    .checked(on)
    .accessibility_label(label)
    .relative()
    .flex_none()
    .w(30)
    .h(18)
    .rounded(9)
    .bg(t.input)
    .cursor_pointer()
    .on_change((_checked, cx) => turn(cx))
    .child(onLayer(`${id}-on`, on, t.accent).rounded(9))
    .child(
      div()
        .absolute()
        .top(2)
        .left(on ? 14 : 2)
        .size(14)
        .rounded_full()
        .bg(t.muted)
        .transition("left", SLIDE)
        .child(
          onLayer(`${id}-knob-on`, on, t.accent_foreground).rounded_full(),
        ),
    );
}

function onLayer(id, on, colour) {
  return div()
    .id(id)
    .absolute()
    .inset_0()
    .bg(colour)
    .opacity(on ? 1 : 0)
    .transition("opacity", SLIDE);
}

function notifyLine(view) {
  return switchLine(
    "notify",
    view.notify,
    NOTIFY,
    (checked) => setNotify(view.host, checked),
    view.theme,
  );
}

function stripLine(view, block) {
  if (block === null) return null;
  return switchLine(
    "strip",
    !block.hidden,
    STRIP,
    (checked) => setStrip(view, checked),
    view.theme,
  );
}

function switchLine(id, on, label, set, t) {
  const turn = (cx) => {
    set(!on);
    cx.notify();
  };
  return h_flex()
    .id(`${id}-line`)
    .px(6)
    .py(4)
    .mx(-6)
    .my(-4)
    .gap(10)
    .items_center()
    .rounded(7)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .on_click((_event, cx) => turn(cx))
    .child(toggle(id, on, label, turn, t))
    .child(
      div()
        .flex_1()
        .min_w(0)
        .text_size(12)
        .line_height(1.35)
        .text_color(t.muted)
        .child(label),
    );
}

function connectButton(view) {
  const t = view.theme;
  const narrow = (view.size?.width ?? WIDTH) < NARROW_PX;
  const button = h_flex()
    .id("connect-account")
    .role("button")
    .flex_none()
    .items_center()
    .rounded(8)
    .border_1()
    .border_color(t.input)
    .bg(t.raised)
    .cursor_pointer()
    .hover((s) => s.bg(t.selected))
    .active(pressedStep(t))
    .on_click(() => {
      closeSelf(view);
      openConnect(view, {});
    });
  if (narrow) {
    return button
      .accessibility_label("Connect account")
      .tooltip("Connect account")
      .size(30)
      .justify_center()
      .child(svg(PLUS).size(14).flex_none().text_color(t.foreground));
  }
  return button
    .h(30)
    .pl(9)
    .pr(12)
    .gap(6)
    .text_size(12.5)
    .font_medium()
    .text_color(t.foreground)
    .child(svg(PLUS).size(14).flex_none().text_color(t.muted))
    .child("Connect account");
}

function footer(view, block) {
  const t = view.theme;
  const strip = stripLine(view, block);
  return h_flex()
    .flex_none()
    .px(16)
    .py(12)
    .gap(10)
    .items_center()
    .border_t(1)
    .border_color(t.border)
    .child(
      v_flex()
        .flex_1()
        .min_w(0)
        .gap(10)
        .child(notifyLine(view))
        .when(strip !== null, (el) => el.child(strip)),
    )
    .child(connectButton(view));
}

export function render(view, cx) {
  const t = view.theme;
  const accounts = view.store.accounts();
  const block = stripBlock(view.host.layout());
  const root = v_flex().id("detail-view");
  return (
    view.props.overlay
      ? root
          .w_full()
          .h(openHeight(view.readings, accounts, { strip: block !== null }))
      : root.size_full()
  )
    .min_h(0)
    .bg(t.popover)
    .text_size(13)
    .child(header(view))
    .child(
      v_flex()
        .id("detail-accounts")
        .flex_1()
        .min_h(0)
        .overflow_y_scrollbar()
        .when(view.readings.length === 0, (el) => el.child(empty(t)))
        .children(
          view.readings.map((reading, index) =>
            section(
              reading,
              index,
              accounts.find((account) => account.id === reading.id),
              view,
            ),
          ),
        ),
    )
    .child(footer(view, block));
}
