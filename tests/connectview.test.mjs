import { test } from "node:test";
import assert from "node:assert/strict";
import {
  drawForm,
  drawSource,
  texts,
  themeColour,
  withId,
} from "./helpers/draw.mjs";
import { NOW } from "./helpers/fakes.mjs";

test("the connect dialog draws the code and the address to approve it at", (t) => {
  const lines = drawForm(t, "connect", {
    props: { connect: {}, overlay: "overlay-1" },
    size: { width: 420, height: 300 },
    ui: {
      connect: {
        shown: {
          url: "https://auth.openai.com/codex/device",
          code: "WDJB-MJHT",
        },
        error: null,
        closed: false,
      },
    },
  });
  if (!lines) return;
  const drawn = texts(lines);
  assert.ok(drawn.includes("WDJB-MJHT"), lines.join("\n"));
  assert.ok(
    drawn.includes("https://auth.openai.com/codex/device"),
    lines.join("\n"),
  );
  assert.ok(!drawn.includes("Could not reach the provider."), lines.join("\n"));
  assert.match(withId(lines, "cancel") ?? "", /:on_click/);
});

test("a failed sign-in says the provider could not be reached", (t) => {
  const lines = drawForm(t, "connect", {
    props: { connect: {}, overlay: "overlay-1" },
    size: { width: 420, height: 300 },
    ui: { connect: { shown: null, error: "network", closed: false } },
  });
  if (!lines) return;
  assert.ok(
    texts(lines).includes("Could not reach the provider."),
    lines.join("\n"),
  );
});

const CLAUDE_URL =
  "https://claude.ai/oauth/authorize?code=true&client_id=9d1c250a-e61b-44d9-88ed-5944d1962f5e&response_type=code";
const CODEX_URL = "https://auth.openai.com/codex/device";
const MINUTE = 60 * 1000;

// The dialog's own state, as plain data, at `step`.
function preloaded(fields) {
  return {
    provider: null,
    shown: null,
    error: null,
    checking: false,
    closed: false,
    copied: null,
    device: false,
    ...fields,
  };
}

function drawDialog(t, { connect = {}, state, width = 420 } = {}) {
  return drawForm(t, "connect", {
    props: { connect, overlay: "overlay-1" },
    size: { width, height: 360 },
    now: NOW,
    ui: state ? { connect: state } : {},
  });
}

const disabled = (line) => /:disabled\[Bool\(true\)\]/.test(line ?? "");

test("the dialog first asks which provider to sign in with", (t) => {
  const lines = drawDialog(t, { state: preloaded({}) });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  for (const text of [
    "Connect an account",
    "Esc",
    "Claude",
    "Sign in with your Claude account",
    "Codex",
    "Sign in with your ChatGPT account",
    "You sign in on the provider's own page, in your browser. The login stays on this computer, in a file only you can read.",
  ]) {
    assert.ok(drawn.includes(text), `${text}\n${all}`);
  }
  assert.match(withId(lines, "choose-claude") ?? "", /:on_click/, all);
  assert.match(withId(lines, "choose-codex") ?? "", /:on_click/, all);
});

test("the choice keeps every word at 320 px", (t) => {
  const lines = drawDialog(t, { state: preloaded({}), width: 320 });
  if (!lines) return;
  const drawn = texts(lines);
  assert.ok(drawn.includes("Sign in with your ChatGPT account"));
  assert.ok(
    drawn.includes(
      "You sign in on the provider's own page, in your browser. The login stays on this computer, in a file only you can read.",
    ),
  );
});

test("the Claude step shows the address and waits for a pasted code", (t) => {
  const lines = drawDialog(t, {
    state: preloaded({ provider: "claude", shown: { url: CLAUDE_URL } }),
  });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  for (const text of [
    "Connect Claude",
    "Your browser opened Claude's sign-in page. Approve there, then copy the code it shows you.",
    "Sign-in address",
    CLAUDE_URL,
    "Code from Claude",
    "The whole address of the page that shows the code works too.",
    "Cancel",
    "Connect",
  ]) {
    assert.ok(drawn.includes(text), `${text}\n${all}`);
  }
  assert.match(withId(lines, "copy-url") ?? "", /:on_click/, all);
  assert.match(withId(lines, "open-url") ?? "", /:on_click/, all);
  assert.match(withId(lines, "cancel") ?? "", /:on_click/, all);
  assert.ok(disabled(withId(lines, "connect")), all);
});

test("the Codex step shows the code to enter and how long it waits", (t) => {
  const lines = drawDialog(t, {
    state: preloaded({
      provider: "codex",
      shown: { url: CODEX_URL, code: "WDJB-MJHT", deadline: NOW + 14 * MINUTE },
    }),
  });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  for (const text of [
    "Connect Codex",
    "Your browser opened OpenAI's sign-in page. Enter this code there.",
    "WDJB-MJHT",
    "Sign-in address",
    CODEX_URL,
    "Waiting for you to approve",
    "stops in 14m",
    "Cancel",
  ]) {
    assert.ok(drawn.includes(text), `${text}\n${all}`);
  }
  assert.match(withId(lines, "copy-code") ?? "", /:on_click/, all);
  assert.match(withId(lines, "copy-url") ?? "", /:on_click/, all);
  assert.match(withId(lines, "open-url") ?? "", /:on_click/, all);
  assert.equal(withId(lines, "connect"), undefined, all);
});

for (const [kind, line] of [
  ["state", "That code is from another sign-in. Start again."],
  ["rejected", "Claude did not accept the code."],
  ["timeout", "The sign-in timed out. Start again."],
  ["network", "Could not reach the provider."],
  ["unexpected", "Could not reach the provider."],
  ["vault", "Could not keep the login private, so nothing was stored."],
]) {
  test(`a Claude sign-in that failed (${kind}) says so and offers Start again`, (t) => {
    const lines = drawDialog(t, {
      state: preloaded({
        provider: "claude",
        shown: { url: CLAUDE_URL },
        error: kind,
      }),
    });
    if (!lines) return;
    const all = lines.join("\n");
    const drawn = texts(lines);
    assert.ok(drawn.includes(line), `${line}\n${all}`);
    assert.ok(drawn.includes("Code from Claude"), all);
    assert.ok(drawn.includes("Start again"), all);
    assert.match(withId(lines, "start-again") ?? "", /:on_click/, all);
    assert.equal(withId(lines, "connect"), undefined, all);
  });
}

test("a Codex sign-in that timed out says so and offers Start again", (t) => {
  const lines = drawDialog(t, {
    state: preloaded({
      provider: "codex",
      shown: { url: CODEX_URL, code: "WDJB-MJHT", deadline: NOW - MINUTE },
      error: "timeout",
    }),
  });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  assert.ok(drawn.includes("The sign-in timed out. Start again."), all);
  assert.ok(drawn.includes("Start again"), all);
  assert.match(withId(lines, "start-again") ?? "", /:on_click/, all);
  assert.ok(!drawn.includes("Waiting for you to approve"), all);
});

// The least width an element's line prints, or null when it has none.
function leastWidth(line) {
  const found = / \.min_w\[Number\(([-\d.]+)\)\]/.exec(line ?? "");
  return found ? Number(found[1]) : null;
}

for (const [id, what, step] of [
  ["copy-url", "url", { provider: "claude", shown: { url: CLAUDE_URL } }],
  [
    "copy-code",
    "code",
    { provider: "codex", shown: { url: CODEX_URL, code: "WDJB-MJHT" } },
  ],
]) {
  test(`${id} is as wide reading Copy as reading Copied`, (t) => {
    const ready = drawDialog(t, { state: preloaded({ ...step }) });
    if (!ready) return;
    const done = drawDialog(t, { state: preloaded({ ...step, copied: what }) });
    const before = withId(ready, id);
    const after = withId(done, id);
    assert.ok(texts(ready).includes("Copy"), ready.join("\n"));
    assert.ok(texts(done).includes("Copied"), done.join("\n"));
    assert.notEqual(leastWidth(before), null, before);
    assert.ok(leastWidth(before) >= 58, before);
    assert.equal(leastWidth(after), leastWidth(before), after);
  });
}

test("Connect is as wide with its spinner as without", (t) => {
  const step = { provider: "claude", shown: { url: CLAUDE_URL } };
  const idle = drawDialog(t, { state: preloaded(step) });
  if (!idle) return;
  const checking = drawDialog(t, {
    state: preloaded({ ...step, checking: true }),
  });
  const before = withId(idle, "connect");
  const after = withId(checking, "connect");
  assert.notEqual(leastWidth(before), null, before);
  assert.ok(leastWidth(before) >= 98, before);
  assert.equal(leastWidth(after), leastWidth(before), after);
});

test("the back chevron reads Back on hover and keeps its spoken name", (t) => {
  const lines = drawDialog(t, {
    state: preloaded({ provider: "claude", shown: { url: CLAUDE_URL } }),
  });
  if (!lines) return;
  const back = withId(lines, "back") ?? "";
  assert.match(back, /:tooltip\[Str\("Back"\)\]/, back);
  assert.match(
    back,
    /:accessibility_label\[Str\("Back to the providers"\)\]/,
    back,
  );
});

test("Sign in again for a Claude account starts at the Claude step", (t) => {
  const lines = drawDialog(t, {
    connect: { provider: "claude", account: "claude:acct-1" },
  });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  assert.ok(drawn.includes("Connect Claude"), all);
  assert.ok(drawn.includes("Code from Claude"), all);
  assert.ok(!drawn.includes("Connect an account"), all);
});

test("choosing Codex starts its sign-in, and closing the dialog cancels it", (t) => {
  const lines = drawSource(
    t,
    `import { View, div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { theme } from "herdr";
import * as form from "./ui/connect.js";

export default class Draw extends View {
  init(_props, cx) {
    const calls = [];
    this.calls = calls;
    const store = {
      accounts: () => [],
      connect(provider, io, options) {
        calls.push({ provider, io, options });
        return new Promise(() => {});
      },
    };
    const nothing = () => undefined;
    this.view = {
      form: "connect",
      props: { connect: {}, overlay: "overlay-1" },
      size: { width: 420, height: 360 },
      now: ${NOW},
      theme: theme(),
      readings: [],
      notify: true,
      ui: {},
      store,
      host: { openOverlay: nothing, closeOverlay: nothing, openUrl: nothing },
    };
    form.init(this.view, cx);
    this.before = calls.length;
    form.choose(this.view, "codex", cx);
    const io = calls[0]?.io;
    this.functions = io
      ? Object.keys(io)
          .filter((name) => typeof io[name] === "function")
          .sort()
          .join(",")
      : "none";
    this.open = io ? String(io.cancelled()) : "none";
    this.device = String(calls[0]?.options?.device);
    form.close(this.view, cx);
    this.closed = io ? String(io.cancelled()) : "none";
  }

  render() {
    return v_flex()
      .id("draw")
      .child("calls before choosing: " + this.before)
      .child("calls: " + this.calls.map((call) => call.provider).join(","))
      .child("functions: " + this.functions)
      .child("cancelled while open: " + this.open)
      .child("cancelled after close: " + this.closed)
      .child("device code: " + this.device);
  }
}
`,
  );
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  assert.ok(drawn.includes("calls before choosing: 0"), all);
  assert.ok(drawn.includes("calls: codex"), all);
  assert.ok(drawn.includes("functions: cancelled,present,readCode,sleep"), all);
  assert.ok(drawn.includes("cancelled while open: false"), all);
  assert.ok(drawn.includes("cancelled after close: true"), all);
  assert.ok(drawn.includes("device code: false"), all);
});

const SIGNIN_URL =
  "https://auth.openai.com/oauth/authorize?response_type=code&client_id=app_EMoamEEZ73f0CkXaXp7hrann&redirect_uri=http%3A%2F%2Flocalhost%3A1455%2Fauth%2Fcallback&state=abc";
const CALLBACK_PLACEHOLDER = "http://localhost:1455/auth/callback?code=…";
const BROWSER_SENTENCE =
  "Your browser opened OpenAI's sign-in page. Approve there. Your browser then lands on a page that won't load: copy its address.";
const BROWSER_HELP =
  "The page says it can't connect. That's expected: its address carries the code. The code alone works too.";

// Whether `expected` appear in `drawn` in this order, other texts between.
function inOrder(drawn, expected) {
  let at = -1;
  for (const text of expected) {
    at = drawn.indexOf(text, at + 1);
    if (at === -1) return false;
  }
  return true;
}

const lineAfter = (lines, line) => lines[lines.indexOf(line) + 1] ?? "";

test("the Codex browser step draws the address, the field for the page's address and its buttons, in order", (t) => {
  const lines = drawDialog(t, {
    state: preloaded({ provider: "codex", shown: { url: SIGNIN_URL } }),
  });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  assert.ok(
    inOrder(drawn, [
      "Connect Codex",
      "Esc",
      BROWSER_SENTENCE,
      "Sign-in address",
      SIGNIN_URL,
      "Copy",
      "Open",
      "Address from your browser",
      BROWSER_HELP,
      "Use a device code instead",
      "Cancel",
      "Connect",
    ]),
    all,
  );
  assert.ok(!drawn.includes("Waiting for you to approve"), all);
  assert.ok(!drawn.includes("Sign in with the browser instead"), all);
  assert.match(withId(lines, "back") ?? "", /:on_click/, all);
  const url = lines.find((line) => line.includes(`"${SIGNIN_URL}"`));
  const urlBox = lines[lines.indexOf(url) - 1];
  assert.match(urlBox, /\.font_family/, all);
  assert.match(withId(lines, "copy-url") ?? "", /:on_click/, all);
  assert.match(withId(lines, "open-url") ?? "", /:on_click/, all);
  const field = lines.find((line) =>
    line.includes(':accessibility_label[Str("Address from your browser")]'),
  );
  assert.match(field ?? "", /^\s*Input /, all);
  assert.match(field ?? "", /\.h\[Number\(36\.0\)\]/, all);
  assert.ok(disabled(withId(lines, "connect")), all);
  assert.ok(leastWidth(withId(lines, "connect")) >= 98, all);
});

test("before its address is presented the Codex browser step says the page is opening", (t) => {
  const lines = drawDialog(t, { state: preloaded({ provider: "codex" }) });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  assert.ok(
    inOrder(drawn, [
      "Sign-in address",
      "Opening the sign-in page",
      "Address from your browser",
      "Use a device code instead",
    ]),
    all,
  );
  assert.ok(!drawn.includes("Asking OpenAI for a code"), all);
});

test("Connect on the Codex browser step spins while the address is checked and keeps its width", (t) => {
  const step = { provider: "codex", shown: { url: SIGNIN_URL } };
  const idle = drawDialog(t, { state: preloaded(step) });
  if (!idle) return;
  const checking = drawDialog(t, {
    state: preloaded({ ...step, checking: true }),
  });
  const before = withId(idle, "connect");
  const after = withId(checking, "connect");
  assert.ok(!lineAfter(idle, before).includes("spinner"), idle.join("\n"));
  assert.match(lineAfter(checking, after), /spinner/, checking.join("\n"));
  assert.ok(disabled(after), after);
  assert.ok(leastWidth(before) >= 98, before);
  assert.equal(leastWidth(after), leastWidth(before), after);
});

for (const [kind, line] of [
  ["state", "That address is from another sign-in. Start again."],
  ["rejected", "OpenAI did not accept the code."],
]) {
  test(`a Codex browser sign-in that failed (${kind}) says so under the field and offers Start again`, (t) => {
    const lines = drawDialog(t, {
      state: preloaded({
        provider: "codex",
        shown: { url: SIGNIN_URL },
        error: kind,
      }),
    });
    if (!lines) return;
    const all = lines.join("\n");
    const drawn = texts(lines);
    assert.ok(
      inOrder(drawn, [
        "Address from your browser",
        BROWSER_HELP,
        line,
        "Use a device code instead",
        "Cancel",
        "Start again",
      ]),
      all,
    );
    assert.match(withId(lines, "start-again") ?? "", /:on_click/, all);
    assert.equal(withId(lines, "connect"), undefined, all);
  });
}

test("Use a device code instead is a quiet underlined word in muted, not accent", (t) => {
  const lines = drawDialog(t, {
    state: preloaded({ provider: "codex", shown: { url: SIGNIN_URL } }),
  });
  if (!lines) return;
  const muted = themeColour(t, "muted");
  const accent = themeColour(t, "accent");
  const link = withId(lines, "use-device") ?? "";
  assert.equal(
    lineAfter(lines, link).trim(),
    'text "Use a device code instead"',
  );
  assert.match(link, /:role\[Str\("button"\)\]/, link);
  assert.match(link, /\.text_size\[Number\(12\.0\)\]/, link);
  assert.ok(link.includes(`.text_color[Str(${JSON.stringify(muted)})]`), link);
  assert.ok(!link.includes(accent), link);
  assert.match(link, /\.underline/, link);
  assert.match(link, /:active\(/, link);
  assert.match(link, /:on_click/, link);
});

test("the device-code step is drawn as before, with the browser one click away", (t) => {
  const lines = drawDialog(t, {
    state: preloaded({
      provider: "codex",
      device: true,
      shown: { url: CODEX_URL, code: "WDJB-MJHT", deadline: NOW + 14 * MINUTE },
    }),
  });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  assert.ok(
    inOrder(drawn, [
      "Connect Codex",
      "Your browser opened OpenAI's sign-in page. Enter this code there.",
      "WDJB-MJHT",
      "Sign-in address",
      CODEX_URL,
      "Waiting for you to approve",
      "stops in 14m",
      "Sign in with the browser instead",
      "Cancel",
    ]),
    all,
  );
  assert.ok(!drawn.includes("Use a device code instead"), all);
  assert.ok(!drawn.includes("Address from your browser"), all);
  assert.equal(withId(lines, "connect"), undefined, all);
  const muted = themeColour(t, "muted");
  const link = withId(lines, "use-browser") ?? "";
  assert.match(link, /\.text_size\[Number\(12\.0\)\]/, link);
  assert.ok(link.includes(`.text_color[Str(${JSON.stringify(muted)})]`), link);
  assert.match(link, /\.underline/, link);
  assert.match(link, /:on_click/, link);
});

test("Sign in again for a Codex account starts at the browser step", (t) => {
  const lines = drawDialog(t, {
    connect: { provider: "codex", account: "codex:acct-1" },
  });
  if (!lines) return;
  const all = lines.join("\n");
  const drawn = texts(lines);
  assert.ok(drawn.includes("Connect Codex"), all);
  assert.ok(drawn.includes(BROWSER_SENTENCE), all);
  assert.ok(drawn.includes("Address from your browser"), all);
  assert.ok(drawn.includes("Use a device code instead"), all);
  assert.ok(!drawn.includes("Connect an account"), all);
  assert.ok(!drawn.includes("Asking OpenAI for a code"), all);
});

// Runs the dialog through `steps` (JavaScript, run once the module loads,
// with `view`, `cx`, `form`, `calls`, `fields`, `focused`, `click(id)`,
// `settle()` and `note(text)` in scope), then draws its notes and the dialog.
// The store records each `connect` as `{ provider, io, options, finish }`
// and leaves it waiting; `fields` are the text fields the dialog made, with
// their placeholder; `focused` names what took the keyboard, in order.
function drawFlow(t, steps, connect = {}) {
  const lines = drawSource(
    t,
    `import { View, div } from "gpui-kit";
import { v_flex, InputState } from "gpui-base";
import { theme } from "herdr";
import * as form from "./ui/connect.js";

const fields = [];
const focused = [];
const makeInput = InputState.new;
InputState.new = (options = {}) => {
  const state = makeInput(options);
  const field = { placeholder: options.placeholder, state, handlers: {} };
  const on = state.on;
  state.on = function (event, handler) {
    field.handlers[event] = handler;
    return on.call(this, event, handler);
  };
  const focus = state.focus;
  state.focus = function () {
    focused.push("field: " + options.placeholder);
    return focus.call(this);
  };
  fields.push(field);
  return state;
};

const cx = {
  spawn: (task) => {
    task(cx);
  },
  notify: () => undefined,
  sleep: () => new Promise(() => {}),
  focus_handle: () => ({ focus: () => focused.push("dialog") }),
  write_to_clipboard: () => undefined,
  stop_propagation: () => undefined,
};
async function settle() {
  for (let turn = 0; turn < 20; turn += 1) await null;
}

const calls = [];
const nothing = () => undefined;
const view = {
  form: "connect",
  props: { connect: ${JSON.stringify(connect)}, overlay: "overlay-1" },
  size: { width: 420, height: 360 },
  now: ${NOW},
  theme: theme(),
  readings: [],
  notify: true,
  ui: {},
  store: {
    accounts: () => [],
    connect(provider, io, options) {
      return new Promise((finish) => {
        calls.push({ provider, io, options, finish });
      });
    },
  },
  host: { openOverlay: nothing, closeOverlay: nothing, openUrl: nothing },
};

const kit = Object.getPrototypeOf(div());
const real = {
  id: kit.id,
  on_click: kit.on_click,
  on_key_down: kit.on_key_down,
  track_focus: kit.track_focus,
};
function drawn(cx) {
  kit.track_focus = function () {
    return this;
  };
  try {
    return form.render(view, cx);
  } finally {
    kit.track_focus = real.track_focus;
  }
}
function click(id) {
  const ids = new Map();
  const clicks = new Map();
  kit.id = function (value) {
    ids.set(this, value);
    return real.id.call(this, value);
  };
  kit.on_click = function (handler) {
    clicks.set(this, handler);
    return this;
  };
  kit.on_key_down = function () {
    return this;
  };
  try {
    drawn(cx);
  } finally {
    kit.id = real.id;
    kit.on_click = real.on_click;
    kit.on_key_down = real.on_key_down;
  }
  const found = [...clicks].find(([el]) => ids.get(el) === id);
  if (found === undefined) throw new Error("no click on " + id);
  found[1]({}, cx);
}

const notes = [];
const note = (text) => notes.push(String(text));
form.init(view, cx);
${steps}
await settle();

export default class Draw extends View {
  render(cx) {
    view.theme = theme();
    return v_flex()
      .id("draw")
      .child(v_flex().id("notes").children(notes.map((text) => div().child(text))))
      .child(div().id("dialog").child(drawn(cx)));
  }
}
`,
  );
  if (!lines) return null;
  return { lines, drawn: texts(lines), all: lines.join("\n") };
}

const notedAs = (flow, text) => flow.drawn.includes(text);

test("choosing Codex asks for the browser sign-in and takes the keyboard to its field", (t) => {
  const flow = drawFlow(
    t,
    `form.choose(view, "codex", cx);
note("signs in: " + calls.map((call) => call.provider + " device " + call.options.device).join(", "));
note("last focused: " + focused.at(-1));
note("step: " + JSON.stringify({ device: view.ui.connect.device }));`,
  );
  if (!flow) return;
  assert.ok(notedAs(flow, "signs in: codex device false"), flow.all);
  assert.ok(
    notedAs(flow, `last focused: field: ${CALLBACK_PLACEHOLDER}`),
    flow.all,
  );
  assert.ok(notedAs(flow, 'step: {"device":false}'), flow.all);
  assert.ok(flow.drawn.includes(BROWSER_SENTENCE), flow.all);
  assert.ok(flow.drawn.includes("Address from your browser"), flow.all);
});

test("Sign in again for a Codex account asks for the browser sign-in", (t) => {
  const flow = drawFlow(
    t,
    `note("signs in: " + calls.map((call) => call.provider + " device " + call.options.device).join(", "));
note("last focused: " + focused.at(-1));`,
    { provider: "codex", account: "codex:acct-1" },
  );
  if (!flow) return;
  assert.ok(notedAs(flow, "signs in: codex device false"), flow.all);
  assert.ok(
    notedAs(flow, `last focused: field: ${CALLBACK_PLACEHOLDER}`),
    flow.all,
  );
  assert.ok(flow.drawn.includes("Address from your browser"), flow.all);
});

test("Use a device code instead cancels the browser sign-in and starts the device-code one", (t) => {
  const flow = drawFlow(
    t,
    `form.choose(view, "codex", cx);
click("use-device");
note("signs in: " + calls.map((call) => call.provider + " device " + call.options.device).join(", "));
note("first cancelled: " + calls[0].io.cancelled());
note("second cancelled: " + calls[1]?.io.cancelled());
note("step: " + JSON.stringify({ device: view.ui.connect.device }));`,
  );
  if (!flow) return;
  assert.ok(
    notedAs(flow, "signs in: codex device false, codex device true"),
    flow.all,
  );
  assert.ok(notedAs(flow, "first cancelled: true"), flow.all);
  assert.ok(notedAs(flow, "second cancelled: false"), flow.all);
  assert.ok(notedAs(flow, 'step: {"device":true}'), flow.all);
  assert.ok(flow.drawn.includes("Asking OpenAI for a code"), flow.all);
  assert.ok(flow.drawn.includes("Sign in with the browser instead"), flow.all);
  assert.ok(!flow.drawn.includes("Address from your browser"), flow.all);
});

test("Sign in with the browser instead switches back to the browser step", (t) => {
  const flow = drawFlow(
    t,
    `form.choose(view, "codex", cx);
click("use-device");
click("use-browser");
note("signs in: " + calls.map((call) => call.options.device).join(", "));
note("device cancelled: " + calls[1].io.cancelled());
note("browser cancelled: " + calls[2]?.io.cancelled());`,
  );
  if (!flow) return;
  assert.ok(notedAs(flow, "signs in: false, true, false"), flow.all);
  assert.ok(notedAs(flow, "device cancelled: true"), flow.all);
  assert.ok(notedAs(flow, "browser cancelled: false"), flow.all);
  assert.ok(flow.drawn.includes("Address from your browser"), flow.all);
  assert.ok(flow.drawn.includes("Use a device code instead"), flow.all);
});

for (const [step, before, device] of [
  ["browser", "", "false"],
  ["device-code", 'click("use-device");', "true"],
]) {
  test(`Start again restarts the ${step} step that failed`, (t) => {
    const flow = drawFlow(
      t,
      `form.choose(view, "codex", cx);
${before}
calls.at(-1).finish({ ok: false, kind: "timeout" });
await settle();
const failed = calls.length;
click("start-again");
note("restarted with device " + calls.slice(failed).map((call) => call.options.device).join(", "));`,
    );
    if (!flow) return;
    assert.ok(notedAs(flow, `restarted with device ${device}`), flow.all);
    assert.equal(
      flow.drawn.includes("Address from your browser"),
      device === "false",
      flow.all,
    );
  });
}

test("Back from the device-code step returns to the choice of provider", (t) => {
  const flow = drawFlow(
    t,
    `form.choose(view, "codex", cx);
click("use-device");
click("back");
note("cancelled: " + calls.map((call) => call.io.cancelled()).join(", "));
note("step: " + JSON.stringify({ device: view.ui.connect.device }));`,
  );
  if (!flow) return;
  assert.ok(notedAs(flow, "cancelled: true, true"), flow.all);
  assert.ok(notedAs(flow, 'step: {"device":false}'), flow.all);
  assert.ok(flow.drawn.includes("Connect an account"), flow.all);
});

const PASTED =
  "http://localhost:1455/auth/callback?code=ac_123&scope=openid&state=abc";

for (const [how, act] of [
  ["Connect", 'click("connect");'],
  ["Enter in the field", "codexField.handlers.submit({}, cx);"],
]) {
  test(`${how} hands the pasted address to the waiting sign-in`, (t) => {
    const flow = drawFlow(
      t,
      `form.choose(view, "codex", cx);
const codexField = fields.find((field) => field.placeholder === ${JSON.stringify(CALLBACK_PLACEHOLDER)});
note("field: " + Boolean(codexField));
const pasted = calls[0].io.readCode();
codexField.state.set_value(${JSON.stringify(`  ${PASTED} `)});
${act}
note("read: " + (await pasted));`,
    );
    if (!flow) return;
    assert.ok(notedAs(flow, "field: true"), flow.all);
    assert.ok(notedAs(flow, `read: ${PASTED}`), flow.all);
  });
}
