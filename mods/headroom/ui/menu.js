// The three-dot menu on each account line of the detail view.
import { div, svg } from "gpui-kit";
import { Popover, h_flex, v_flex } from "gpui-base";
import { levelText, moreIcon, pressedGround } from "./kit.js";

const PENCIL = "mods/headroom/icons/pencil.svg";
const TRASH = "mods/headroom/icons/trash.svg";

const NAME = "Rename or remove";

const WIDTH = 176;

const keep = (_event, cx) => cx.stop_propagation();

export function moreMenu({ index, open, onOpenChange, onChoose }, t) {
  const trigger = h_flex()
    .id(`account-${index}-more`)
    .role("button")
    .accessibility_label(NAME)
    .tooltip(NAME)
    .size(22)
    .flex_none()
    .items_center()
    .justify_center()
    .rounded(6)
    .cursor_pointer()
    .when(open, (el) => el.bg(t.hover))
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .on_click(keep)
    .child(open ? moreIcon(14, t).text_color(t.foreground) : moreIcon(14, t));
  return div()
    .flex_none()
    .on_mouse_down("left", keep)
    .child(
      Popover.new(`account-${index}-menu`)
        .anchor("top_right")
        .open(open)
        .on_open_change((value, cx) => onOpenChange(value, cx))
        .trigger(trigger)
        .when(open, (el) => el.content(surface(index, onChoose, t))),
    );
}

function surface(index, onChoose, t) {
  const critical = levelText("critical", t);
  return v_flex()
    .id(`account-${index}-menu-items`)
    .role("menu")
    .accessibility_label(NAME)
    .on_mouse_down("left", keep)
    .on_click(keep)
    .mt(2)
    .w(WIDTH)
    .p(5)
    .bg(t.popover)
    .border_1()
    .border_color(t.input)
    .rounded(10)
    .shadow_lg()
    .text_size(12.8)
    .child(
      item(
        { index, key: "rename", k: 1, icon: PENCIL, word: "Rename" },
        { icon: t.muted, word: t.foreground },
        onChoose,
        t,
      ),
    )
    .child(
      item(
        { index, key: "remove", k: 2, icon: TRASH, word: "Remove" },
        { icon: critical, word: critical },
        onChoose,
        t,
      ),
    );
}

function item({ index, key, k, icon, word }, colors, onChoose, t) {
  return h_flex()
    .id(`account-${index}-menu-${key}`)
    .role("menu_item")
    .accessibility_label(word)
    .set_position(k, 2)
    .flex_none()
    .h(31)
    .px(8)
    .gap(9)
    .items_center()
    .rounded(7)
    .text_color(colors.word)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .on_click((_event, cx) => {
      cx.stop_propagation();
      onChoose(key, cx);
      cx.notify();
    })
    .child(svg(icon).size(14).flex_none().text_color(colors.icon))
    .child(word);
}
