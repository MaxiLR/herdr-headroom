import { Background, div, PathBuilder, svg } from "gpui-kit";
import { v_flex } from "gpui-base";
import { settings } from "herdr";
import { alpha, levelFill, mix, track } from "../logic/color.js";

export { levelFill, levelText, track } from "../logic/color.js";

const SPINNER = "mods/workspace-chrome/spinner.svg";
const MORE = "mods/headroom/icons/more.svg";

const CLAUDE_ORANGE = "#D97757";

const MARKS = {
  claude: {
    path: "mods/headroom/icons/claude.svg",
    label: "Claude",
    color: () => CLAUDE_ORANGE,
  },
  codex: {
    path: "mods/headroom/icons/chatgpt.svg",
    label: "Codex",
    color: (t) => t.foreground,
  },
};

const MOTION = { duration: 250, easing: "ease-in-out" };

export function pressedGround(t) {
  return (s) => s.bg(t.selected);
}

export function pressedStep(t) {
  return (s) => s.bg(mix(t.selected, t.foreground, 0.06));
}

export function pressedSolid() {
  return (s) => s.opacity(0.72);
}

export function pressedWord() {
  return (s) => s.opacity(0.7);
}

const TICK = 2;
const REACH = 2;
const HALO = 1.5;

const MIN_FILL = 3;

const DOT = 5;
const DOT_RISE = 2;
const DOT_REACH = 3;

export function mark(provider, size, t) {
  const { path, label, color } = MARKS[provider];
  return svg(path)
    .size(size)
    .flex_none()
    .text_color(color(t))
    .accessibility_label(label);
}

export function dotted(icon, { id, size, dot, ground }, t) {
  if (!dot) return icon;
  const ring = div()
    .absolute()
    .top(-(DOT_RISE + HALO))
    .right(-(DOT_REACH + HALO))
    .size(DOT + 2 * HALO)
    .p(HALO)
    .rounded_full()
    .bg(ground ?? t.chrome)
    .child(div().id(`${id}-dot`).size(DOT).rounded_full().bg(t.blocked));
  return div().relative().flex_none().size(size).child(icon).child(ring);
}

export function bar(
  {
    id,
    fraction,
    level = "normal",
    pace = null,
    thin = false,
    height,
    reach = REACH,
    dimmed = false,
    ground,
  },
  t,
) {
  const share = clamp(fraction ?? 0);
  const fill = div()
    .id(`${id}-fill`)
    .h_full()
    .w(percent(share))
    .when(share > 0, (el) => el.min_w(MIN_FILL))
    .rounded_full()
    .bg(levelFill(level, t))
    .transition("width", MOTION);
  return div()
    .id(id)
    .relative()
    .flex_none()
    .w_full()
    .h(height ?? (thin ? 3 : 6))
    .rounded_full()
    .bg(track(t))
    .child(fill)
    .when(pace !== null && pace !== undefined && !dimmed, (el) =>
      el.child(paceMark(id, clamp(pace), reach, ground ?? t.chrome, t)),
    )
    .when(dimmed, (el) => el.opacity(0.4));
}

function paceMark(id, pace, reach, ground, t) {
  return div()
    .id(`${id}-pace`)
    .absolute()
    .top(-(reach + HALO))
    .bottom(-(reach + HALO))
    .left(percent(pace))
    .ml(-(TICK / 2 + HALO))
    .w(TICK + 2 * HALO)
    .p(HALO)
    .rounded(TICK / 2 + HALO)
    .bg(ground)
    .transition("left", MOTION)
    .child(
      div()
        .size_full()
        .rounded(TICK / 2)
        .bg(t.foreground),
    );
}

export function pair(
  {
    id,
    full,
    short,
    heights = [6, 3],
    gap = 6,
    reach = REACH,
    dimmed = false,
    ground,
  },
  t,
) {
  const bars = [];
  if (full) {
    bars.push(
      bar(
        {
          ...full,
          id: `${id}-full`,
          height: heights[0],
          reach,
          dimmed,
          ground,
        },
        t,
      ),
    );
  }
  if (short) {
    bars.push(
      bar(
        {
          ...short,
          id: `${id}-short`,
          thin: true,
          height: heights[1],
          reach,
          dimmed,
          ground,
        },
        t,
      ),
    );
  }
  return v_flex().w_full().gap(gap).children(bars);
}

export function spinner(size, t, colour = t.muted) {
  return svg(SPINNER).size(size).flex_none().text_color(colour).spin(900);
}

export function mono() {
  return settings().font_family ?? "JetBrains Mono";
}

export function moreIcon(size, t) {
  return svg(MORE).size(size).flex_none().text_color(t.muted);
}

function fill() {
  return PathBuilder.fill()
    .move_to("0%", "0%")
    .line_to("100%", "0%")
    .line_to("100%", "100%")
    .line_to("0%", "100%")
    .close()
    .build();
}

export function edgeBand({ id, height, fade }, t) {
  const clear = alpha(t.chrome, 0);
  return v_flex()
    .id(id)
    .absolute()
    .left(0)
    .right(0)
    .bottom(0)
    .h(height)
    .child(
      div()
        .relative()
        .flex_none()
        .w_full()
        .h(fade)
        .child(
          window
            .paint_path(
              fill(),
              Background.linear_gradient(180, clear, t.chrome),
            )
            .absolute()
            .top(0)
            .left(0)
            .size_full(),
        ),
    )
    .child(div().flex_1().w_full().bg(t.chrome));
}

function clamp(share) {
  return Math.min(1, Math.max(0, share));
}

function percent(share) {
  return `${Math.round(share * 1000) / 10}%`;
}
