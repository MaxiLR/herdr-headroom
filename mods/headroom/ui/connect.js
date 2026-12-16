// The connect dialog: choose a provider, then sign in on its own page, with
// Claude's pasted code or Codex's device code. It closes itself once the
// account is connected.
import { div, svg } from "gpui-kit";
import { h_flex, v_flex, Input, InputState } from "gpui-base";
import {
  backToProviders,
  dialogState,
  errorText,
  markCopied,
  startSignIn,
  stopsIn,
} from "../logic/connect.js";
import {
  levelText,
  mark,
  mono,
  pressedGround,
  pressedSolid,
  spinner,
} from "./kit.js";

// Herdr's own chevrons, as its sidebar draws them.
const BACK = "mods/workspace-chrome/chevron-left.svg";
const NEXT = "mods/workspace-chrome/chevron-right.svg";

const PROVIDERS = ["claude", "codex"];

const CHOICES = {
  claude: { name: "Claude", line: "Sign in with your Claude account" },
  codex: { name: "Codex", line: "Sign in with your ChatGPT account" },
};

const PASTE_STEPS = {
  claude: {
    placeholder: "Paste the code",
    sentence:
      "Your browser opened Claude's sign-in page. Approve there, then copy the code it shows you.",
    field: "Code from Claude",
    help: "The whole address of the page that shows the code works too.",
  },
  codex: {
    placeholder: "http://localhost:1455/auth/callback?code=…",
    sentence:
      "Your browser opened OpenAI's sign-in page. Approve there. Your browser then lands on a page that won't load: copy its address.",
    field: "Address from your browser",
    help: "The page says it can't connect. That's expected: its address carries the code. The code alone works too.",
  },
};

export function open(view, target) {
  view.host.openOverlay({
    mod: "headroom",
    kind: "dialog",
    width: 420,
    props: { connect: target ?? {} },
  });
}

// The parts of the dialog that are not plain data: the code field, the
// keyboard handle and the sign-in in progress.
function liveOf(view) {
  return view.ui.connectLive ?? null;
}

export function init(view, cx) {
  if (!view.props.connect || liveOf(view)) return;
  const live = {
    inputs: {},
    focused: null,
    handle: cx.focus_handle(),
    session: null,
  };
  view.ui.connectLive = live;
  for (const provider of PROVIDERS) {
    const input = InputState.new({
      placeholder: PASTE_STEPS[provider].placeholder,
    });
    live.inputs[provider] = input;
    input.on("change", (_event, cx) => cx.notify());
    input.on("focus", (_event, cx) => {
      live.focused = provider;
      cx.notify();
    });
    input.on("blur", (_event, cx) => {
      if (live.focused === provider) live.focused = null;
      cx.notify();
    });
    input.on("submit", (_event, cx) => {
      submit(view);
      cx.notify();
    });
  }
  if (view.ui.connect) return;
  view.ui.connect = dialogState();
  const provider = view.props.connect.provider;
  if (PROVIDERS.includes(provider)) choose(view, provider, cx);
  else live.handle.focus();
}

/** Starts signing in to `provider`, anew if a sign-in was under way. */
export function choose(view, provider, cx, device = false) {
  const live = liveOf(view);
  const state = view.ui.connect;
  if (!live || !state) return;
  live.session?.stop();
  const input = device ? null : live.inputs[provider];
  input?.set_value("");
  const { store, host } = view;
  const overlay = view.props.overlay;
  cx.spawn(async (cx) => {
    const session = startSignIn(state, {
      provider,
      device,
      store,
      sleep: (ms) => cx.sleep(ms),
      refresh: () => cx.notify(),
      connected: () => host.closeOverlay(overlay),
    });
    live.session = session;
    await session.done;
  });
  if (input) input.focus();
  else live.handle.focus();
}

export function close(view, cx) {
  if (view.ui.connect) view.ui.connect.closed = true;
  liveOf(view)?.session?.stop();
}

function submit(view) {
  const live = liveOf(view);
  const input = live?.inputs[view.ui.connect?.provider];
  const code = input?.value().trim() ?? "";
  if (!code || !live.session) return;
  live.session.submit(code);
}

// Back to the choice; the sign-in under way stops.
function back(view) {
  const live = liveOf(view);
  live?.session?.stop();
  if (live) live.session = null;
  if (view.ui.connect) backToProviders(view.ui.connect);
  live?.handle.focus();
}

function dismiss(view) {
  liveOf(view)?.session?.stop();
  view.host.closeOverlay(view.props.overlay);
}

// The provider whose step is shown; a device code is only ever Codex's.
function providerOf(state) {
  return state.provider ?? (state.shown?.code ? "codex" : null);
}

export function render(view, cx) {
  const t = view.theme;
  const state = view.ui.connect ?? dialogState();
  const live = liveOf(view);
  const provider = providerOf(state);
  const title = provider
    ? `Connect ${CHOICES[provider].name}`
    : "Connect an account";
  const body = !provider
    ? chooseStep(view, state, t)
    : provider === "codex" && (state.device || state.shown?.code)
      ? codexStep(view, state, t)
      : pasteStep(view, provider, state, live, t);
  return v_flex()
    .id("connect-dialog")
    .when(Boolean(live), (el) => el.track_focus(live.handle))
    .on_key_down((event, cx) => {
      if (event.key !== "escape") return;
      dismiss(view);
      cx.stop_propagation();
    })
    .w_full()
    .min_h(0)
    .p(18)
    .bg(t.popover)
    .text_size(13)
    .text_color(t.foreground)
    .child(header(view, title, Boolean(provider), t))
    .children(body);
}

function header(view, title, withBack, t) {
  return h_flex()
    .min_h(22)
    .gap(6)
    .items_center()
    .when(withBack, (el) =>
      el.child(
        div()
          .id("back")
          .role("button")
          .accessibility_label("Back to the providers")
          .tooltip("Back")
          .flex_none()
          .size(22)
          .ml(-5)
          .flex()
          .items_center()
          .justify_center()
          .rounded(6)
          .text_color(t.muted)
          .cursor_pointer()
          .hover((s) => s.bg(t.hover).text_color(t.foreground))
          .active(pressedGround(t))
          .on_click((_event, cx) => {
            back(view);
            cx.notify();
          })
          .child(svg(BACK).size(16).flex_none()),
      ),
    )
    .child(
      div()
        .flex_1()
        .min_w(0)
        .role("heading")
        .text_size(15)
        .font_semibold()
        .child(title),
    )
    .child(div().flex_none().text_size(11).text_color(t.dim).child("Esc"));
}

// 1. The choice of provider.
function chooseStep(view, state, t) {
  const error = state.error ? errorText(state.error, null) : null;
  return [
    div().h(8),
    ...PROVIDERS.map((provider) => choice(view, provider, t)),
    div()
      .pt(14)
      .text_size(11.5)
      .text_color(t.muted)
      .child(
        "You sign in on the provider's own page, in your browser. The login stays on this computer, in a file only you can read.",
      ),
    ...(error ? [errorLine(error, t)] : []),
  ];
}

function choice(view, provider, t) {
  const { name, line } = CHOICES[provider];
  return h_flex()
    .id(`choose-${provider}`)
    .role("button")
    .mt(8)
    .min_h(56)
    .py(8)
    .px(12)
    .gap(12)
    .items_center()
    .rounded(9)
    .border_1()
    .border_color(t.input)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .on_click((_event, cx) => {
      choose(view, provider, cx);
      cx.notify();
    })
    .child(mark(provider, 22, t))
    .child(
      v_flex()
        .flex_1()
        .min_w(0)
        .gap(1)
        .child(div().font_medium().child(name))
        .child(div().text_size(12).text_color(t.muted).child(line)),
    )
    .child(svg(NEXT).size(14).flex_none().text_color(t.dim));
}

function pasteStep(view, provider, state, live, t) {
  const words = PASTE_STEPS[provider];
  const error = state.error ? errorText(state.error, provider) : null;
  const input = live?.inputs[provider];
  const code = input?.value().trim() ?? "";
  return [
    sentence(words.sentence, t),
    label("Sign-in address", t),
    address(view, state, t),
    label(words.field, t),
    ...(input
      ? [
          Input.new(input)
            .accessibility_label(words.field)
            .h(36)
            .px(10)
            .rounded(9)
            .border_1()
            .border_color(live.focused === provider ? t.accent : t.input)
            .bg(t.background)
            .text_size(12.8)
            .text_color(t.foreground),
        ]
      : []),
    div().pt(6).text_size(11.5).text_color(t.muted).child(words.help),
    ...(error ? [errorLine(error, t)] : []),
    buttons(
      view,
      error
        ? startAgain(view, provider, false, t)
        : connectButton(view, !code || state.checking, state.checking, t),
      t,
      provider === "codex"
        ? switchWord(view, "use-device", "Use a device code instead", true, t)
        : null,
    ),
  ];
}

// 3. Codex: the device code, the address, and the wait.
function codexStep(view, state, t) {
  const error = state.error ? errorText(state.error, "codex") : null;
  const shown = state.shown;
  const parts = [
    sentence(
      shown
        ? "Your browser opened OpenAI's sign-in page. Enter this code there."
        : "OpenAI's sign-in page opens in your browser with a code to enter.",
      t,
    ),
  ];
  if (shown?.code) parts.push(codeBox(state, Boolean(error), t));
  if (error) parts.push(errorLine(error, t));
  if (shown) {
    parts.push(label("Sign-in address", t), address(view, state, t));
  }
  if (!error) parts.push(waiting(view, state, t));
  parts.push(
    buttons(
      view,
      error ? startAgain(view, "codex", true, t) : null,
      t,
      switchWord(
        view,
        "use-browser",
        "Sign in with the browser instead",
        false,
        t,
      ),
    ),
  );
  return parts;
}

function sentence(text, t) {
  return div().mt(10).text_color(t.muted).child(text);
}

function label(text, t) {
  return div().pt(16).pb(7).text_size(11.5).text_color(t.dim).child(text);
}

// The sign-in address in the terminal font, with Copy and Open.
function address(view, state, t) {
  const url = state.shown?.url;
  const field = h_flex()
    .h(36)
    .pl(10)
    .pr(4)
    .gap(6)
    .items_center()
    .rounded(9)
    .border_1()
    .border_color(t.input)
    .bg(t.background);
  if (!url) {
    return field
      .gap(8)
      .text_size(12)
      .text_color(t.muted)
      .child(spinner(12, t))
      .child(
        div().flex_1().min_w(0).truncate().child("Opening the sign-in page"),
      );
  }
  return field
    .child(
      div()
        .flex_1()
        .min_w(0)
        .truncate()
        .font_family(mono())
        .text_size(11.5)
        .text_color(t.muted)
        .child(url),
    )
    .child(copyButton("copy-url", "url", url, state, t))
    .child(mini("open-url", "Open", t).on_click(() => view.host.openUrl(url)));
}

// The device code, large, with Copy; dimmed once the sign-in has failed.
function codeBox(state, failed, t) {
  const code = state.shown.code;
  return h_flex()
    .mt(14)
    .h(56)
    .pl(16)
    .pr(8)
    .gap(8)
    .items_center()
    .rounded(9)
    .border_1()
    .border_color(t.input)
    .bg(t.background)
    .child(
      div()
        .flex_1()
        .min_w(0)
        .truncate()
        .font_family(mono())
        .text_size(22)
        .font_medium()
        .when(failed, (el) => el.text_color(t.muted))
        .child(code),
    )
    .when(!failed, (el) =>
      el.child(copyButton("copy-code", "code", code, state, t)),
    );
}

function waiting(view, state, t) {
  const deadline = state.shown?.deadline;
  return h_flex()
    .mt(16)
    .gap(8)
    .items_center()
    .child(spinner(14, t).text_color(t.working))
    .child(
      div()
        .flex_1()
        .min_w(0)
        .child(
          state.shown
            ? "Waiting for you to approve"
            : "Asking OpenAI for a code",
        ),
    )
    .when(typeof deadline === "number", (el) =>
      el.child(
        div()
          .flex_none()
          .text_size(11.5)
          .text_color(t.muted)
          .child(stopsIn(deadline, view.now)),
      ),
    );
}

function errorLine(text, t) {
  return div()
    .role("alert")
    .pt(8)
    .text_size(12)
    .text_color(levelText("critical", t))
    .child(text);
}

// A small control inside a field: Copy or Open.
function mini(id, text, t) {
  return h_flex()
    .id(id)
    .role("button")
    .flex_none()
    .h(26)
    .px(8)
    .gap(5)
    .items_center()
    .rounded(6)
    .bg(t.raised)
    .text_size(12)
    .text_color(t.foreground)
    .cursor_pointer()
    .hover((s) => s.bg(t.hover))
    .active(pressedGround(t))
    .child(text);
}

// Copy: `Copied` for 2 s after a press. One least width holds both words.
function copyButton(id, what, text, state, t) {
  return mini(id, state.copied === what ? "Copied" : "Copy", t)
    .min_w(58)
    .justify_center()
    .on_click((_event, cx) => {
      cx.write_to_clipboard(text);
      cx.spawn(async (cx) => {
        await markCopied(state, what, {
          sleep: (ms) => cx.sleep(ms),
          refresh: () => cx.notify(),
        });
      });
      cx.notify();
    });
}

// Cancel, and the primary button when the step has one.
function buttons(view, primary, t, leading = null) {
  return h_flex()
    .pt(20)
    .gap(8)
    .items_center()
    .justify_end()
    .when(Boolean(leading), (el) => el.child(leading))
    .child(
      button("cancel", "Cancel", false, t)
        .cursor_pointer()
        .hover((s) => s.opacity(0.88))
        .active(pressedSolid())
        .on_click(() => dismiss(view)),
    )
    .when(Boolean(primary), (el) => el.child(primary));
}

// A dialog button; `leading` goes before its text.
function button(id, text, primary, t, leading = null) {
  return h_flex()
    .id(id)
    .role("button")
    .h(32)
    .px(14)
    .gap(6)
    .items_center()
    .rounded(8)
    .border_1()
    .border_color(primary ? t.solid : t.input)
    .bg(primary ? t.solid : t.raised)
    .text_color(primary ? t.solid_foreground : t.foreground)
    .text_size(12.5)
    .font_medium()
    .when(Boolean(leading), (el) => el.child(leading))
    .child(text);
}

// Connect; one least width holds its spinner, the gap and the word.
function connectButton(view, disabled, checking, t) {
  const working = checking
    ? spinner(12, t).text_color(t.solid_foreground)
    : null;
  return button("connect", "Connect", true, t, working)
    .min_w(98)
    .justify_center()
    .disabled(disabled)
    .when(disabled, (el) => el.opacity(0.45))
    .when(!disabled, (el) =>
      el
        .cursor_pointer()
        .hover((s) => s.opacity(0.88))
        .active(pressedSolid())
        .on_click((_event, cx) => {
          submit(view);
          cx.notify();
        }),
    );
}

function startAgain(view, provider, device, t) {
  return button("start-again", "Start again", true, t)
    .cursor_pointer()
    .hover((s) => s.opacity(0.88))
    .active(pressedSolid())
    .on_click((_event, cx) => {
      choose(view, provider, cx, device);
      cx.notify();
    });
}

function switchWord(view, id, text, device, t) {
  return div()
    .id(id)
    .role("button")
    .mr_auto()
    .ml(-6)
    .px(6)
    .py(5)
    .rounded(6)
    .text_size(12)
    .text_color(t.muted)
    .underline()
    .cursor_pointer()
    .hover((s) => s.bg(t.hover).text_color(t.foreground))
    .active(pressedGround(t))
    .on_click((_event, cx) => {
      choose(view, "codex", cx, device);
      cx.notify();
    })
    .child(text);
}
