import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { openAccount } from "../logic/account.js";
import { alpha } from "../logic/color.js";
import { fitTo, LINE, RAIL_EDGE, railNeeds } from "../logic/fit.js";
import { hintCount, moreWords, wheel } from "../logic/hint.js";
import { railNumber, railTooltip, showsNumber } from "../logic/rail.js";
import { barOf, rowOf } from "../logic/rows.js";
import { open as openConnect } from "./connect.js";
import {
  dotted,
  edgeBand,
  levelText,
  mark,
  pair,
  pressedGround,
} from "./kit.js";

const PLUS = "mods/workspace-chrome/plus.svg";

const SIGNED_OUT_MARK = 0.45;

const UNREAD = { fraction: 0, level: "normal", pace: null };

function badge(t) {
  return div()
    .size(14)
    .flex_none()
    .rounded(4)
    .bg(alpha(t.working, 0.15))
    .text_size(10.5)
    .font_bold()
    .text_color(levelText("high", t))
    .flex()
    .items_center()
    .justify_center()
    .child("!");
}

function line(row, index, wide, t) {
  const signedOut = row.state === "signed-out";
  const icon = dotted(
    mark(row.provider, 14, t).when(signedOut, (el) =>
      el.opacity(SIGNED_OUT_MARK),
    ),
    { id: `account-${index}`, size: 14, dot: row.limitWords !== null },
    t,
  );
  const number = wide ? railNumber(row) : null;
  const end = signedOut
    ? badge(t)
    : number &&
      h_flex()
        .flex_none()
        .items_baseline()
        .gap(3)
        .child(
          div()
            .text_size(11)
            .text_color(levelText(number.level, t))
            .child(number.text),
        )
        .when(number.tag !== "", (el) =>
          el.child(div().text_size(10.5).text_color(t.dim).child(number.tag)),
        );
  return h_flex()
    .h(16)
    .gap(5)
    .items_center()
    .map((el) => (wide ? el.justify_between() : el.justify_center()))
    .child(icon)
    .when(Boolean(end), (el) => el.child(end));
}

function bars(reading, row, view) {
  const now = view.now;
  const unread = row.state === "first" && !row.weekly && !row.short;
  return pair(
    {
      id: `bar-${reading.id}`,
      full: row.weekly ? barOf(row.weekly, now) : unread ? UNREAD : null,
      short: row.short ? barOf(row.short, now) : null,
      heights: [5, 3],
      gap: 4,
      reach: 1,
      dimmed: row.state === "failed",
      ground: view.theme.chrome,
    },
    view.theme,
  );
}

function fit(view, content) {
  if (view.readings.length > 0) {
    fitTo(view, railNeeds(view.readings, view.now));
  } else if (content !== null) {
    fitTo(view, LINE + content);
  }
}

function account(reading, index, view, wide) {
  const t = view.theme;
  const row = rowOf(reading, view.now);
  const words = railTooltip(reading, view.now);
  return v_flex()
    .id(`account-${index}`)
    .role("button")
    .accessibility_label(words)
    .tooltip(words)
    .px(8)
    .py(6)
    .gap(4)
    .rounded(6)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .on_click(() => openAccount(view, reading.id))
    .when(Boolean(view.props.fit) && index < 2, (el) =>
      el.on_size_change(() => fit(view, null)),
    )
    .child(line(row, index, wide, t))
    .when(row.state !== "signed-out", (el) =>
      el.child(bars(reading, row, view)),
    );
}

function connect(view) {
  const t = view.theme;
  return div()
    .id("connect-account")
    .role("button")
    .accessibility_label("Connect account")
    .tooltip("Connect account")
    .h(28)
    .mx(8)
    .flex()
    .items_center()
    .justify_center()
    .rounded(6)
    .text_color(t.muted)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover).text_color(t.foreground))
    .active(pressedGround(t))
    .on_click(() => openConnect(view))
    .child(svg(PLUS).size(14).flex_none());
}

function hint(count, t) {
  const words = moreWords(count);
  return edgeBand({ id: "more-below", height: 16, fade: 6 }, t)
    .role("label")
    .accessibility_label(words)
    .tooltip(words)
    .child(
      h_flex()
        .absolute()
        .left(0)
        .right(0)
        .bottom(1)
        .h(12)
        .items_center()
        .justify_center()
        .text_size(10.5)
        .text_color(t.muted)
        .whitespace_nowrap()
        .child(`+${count}`),
    );
}

export function render(view, cx) {
  const wide = showsNumber(view.size?.width ?? null);
  const more = hintCount(view, "rail");
  return v_flex()
    .id("rail")
    .size_full()
    .min_h(0)
    .bg(view.theme.chrome)
    .border_t(1)
    .border_color(view.theme.border)
    .child(
      v_flex()
        .relative()
        .flex_1()
        .min_h(0)
        .child(
          v_flex()
            .id("accounts")
            .flex_1()
            .min_h(0)
            .overflow_y_scrollbar()
            .child(
              v_flex()
                .id("rail-accounts")
                .flex_none()
                .py(RAIL_EDGE)
                .on_scroll_wheel((event, cx) => {
                  if (wheel(view, "rail", event.delta.y)) cx.notify();
                })
                .when(Boolean(view.props.fit), (el) =>
                  el.on_size_change((size) => fit(view, size.height)),
                )
                .children(
                  view.readings.length === 0
                    ? [connect(view)]
                    : view.readings.map((reading, index) =>
                        account(reading, index, view, wide),
                      ),
                ),
            ),
        )
        .when(more > 0, (el) => el.child(hint(more, view.theme))),
    );
}
