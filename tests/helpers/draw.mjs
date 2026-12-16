import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { NOW } from "./fakes.mjs";

const mod = fileURLToPath(new URL("../../mods/headroom", import.meta.url));

export function drawSource(t, mainSource) {
  const root = mkdtempSync(join(tmpdir(), "headroom-draw-"));
  try {
    const dir = join(root, "headroom");
    const home = join(root, "home");
    mkdirSync(home);
    cpSync(mod, dir, { recursive: true });
    writeFileSync(join(dir, "main.js"), mainSource);
    const result = spawnSync("herdr-app", ["check", dir, "--print-spec"], {
      encoding: "utf8",
      env: { ...process.env, HERDR_APP_HOME: home },
    });
    if (result.error?.code === "ENOENT") {
      t.skip("herdr-app is not on PATH");
      return null;
    }
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
    return result.stdout.split("\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export function drawForm(t, form, fixture = {}) {
  return drawSource(
    t,
    `import { View, div } from "gpui-kit";
import { theme } from "herdr";
import * as form from "./ui/${form}.js";

const fixture = ${JSON.stringify(fixture)};
const nothing = () => undefined;
const resolved = async () => ({ ok: true });

export default class Draw extends View {
  init(_props, cx) {
    const store = new Proxy(
      { accounts: () => fixture.accounts ?? [] },
      {
        get: (target, key) =>
          key in target ? target[key] : key === "then" ? undefined : resolved,
      },
    );
    const host = {
      now: () => fixture.now ?? ${NOW},
      random: nothing,
      fetch: nothing,
      platform: "macos",
      home: "",
      exec: nothing,
      readText: nothing,
      writeText: nothing,
      shared: nothing,
      setShared: nothing,
      notify: nothing,
      layout: () => fixture.layout ?? null,
      resize: nothing,
      show: nothing,
      hide: nothing,
      openOverlay: nothing,
      closeOverlay: nothing,
      openUrl: nothing,
    };
    this.view = {
      form: ${JSON.stringify(form)},
      props: fixture.props ?? {},
      size: fixture.size ?? null,
      now: fixture.now ?? ${NOW},
      theme: theme(),
      readings: fixture.readings ?? [],
      notify: fixture.notify ?? true,
      ui: fixture.ui ?? {},
      store,
      host,
    };
    if (form.init) form.init(this.view, cx);
  }

  render(cx) {
    this.view.theme = theme();
    return div().id("draw").size_full().child(form.render(this.view, cx));
  }
}
`,
  );
}

export function texts(lines) {
  return lines
    .map((line) => line.match(/^\s*text "(.*)"$/)?.[1])
    .filter((text) => text !== undefined)
    .map((text) => {
      try {
        return JSON.parse(`"${text}"`);
      } catch {
        return text;
      }
    });
}

export function withId(lines, id) {
  return lines.find((line) => line.includes(`:id[Str(${JSON.stringify(id)})]`));
}

export function drawActing(t, form, fixture = {}, steps = "") {
  const lines = drawSource(
    t,
    `import { View, div } from "gpui-kit";
import { theme } from "herdr";
import * as form from "./ui/${form}.js";

const fixture = ${JSON.stringify(fixture)};
const calls = [];
const nothing = () => undefined;
const record =
  (name, answer) =>
  (...args) => {
    calls.push([name, ...args]);
    return answer;
  };
const recordAsync =
  (name) =>
  async (...args) => {
    calls.push([name, ...args]);
    return { ok: true };
  };
const recordRead = (...args) => {
  calls.push(["refresh", ...args]);
  return Object.assign(Promise.resolve({ ok: true }), {
    started: fixture.read !== "skips",
  });
};

// The view of the form, acted on with \`cx\`.
function act(cx) {
  const store = {
    accounts: () => fixture.accounts ?? [],
    refresh: recordRead,
    rename: recordAsync("rename"),
    move: recordAsync("move"),
    remove: recordAsync("remove"),
  };
  const host = {
    now: () => fixture.now ?? ${NOW},
    random: nothing,
    fetch: nothing,
    platform: "macos",
    home: "",
    exec: nothing,
    readText: nothing,
    writeText: nothing,
    shared: nothing,
    setShared: record("setShared", null),
    notify: nothing,
    layout: () => fixture.layout ?? null,
    resize: record("resize", null),
    show: record("show", null),
    hide: record("hide", null),
    openOverlay: record("openOverlay", "overlay-2"),
    closeOverlay: record("closeOverlay", null),
    openUrl: async (...args) => record("openUrl", true)(...args),
  };
  const view = {
    form: ${JSON.stringify(form)},
    props: fixture.props ?? {},
    size: fixture.size ?? null,
    now: fixture.now ?? ${NOW},
    theme: theme(),
    readings: fixture.readings ?? [],
    notify: fixture.notify ?? true,
    ui: fixture.ui ?? {},
    store,
    host,
  };
  form.init?.(view, cx);
  ${steps}
  return view;
}

let settled = null;
if (fixture.read === "settles") {
  const tasks = [];
  const cx = {
    notify: nothing,
    spawn: (task) => {
      tasks.push(Promise.resolve(task(cx)));
    },
  };
  settled = act(cx);
  while (tasks.length > 0) await tasks.shift();
}

export default class Acting extends View {
  init(_props, cx) {
    this.view = settled ?? act(cx);
  }

  render(cx) {
    this.view.theme = theme();
    const drawn = form.render(this.view, cx);
    return div()
      .id("acting")
      .child(div().id("acting-calls").child(JSON.stringify(calls)))
      .child(div().id("drawn").size_full().child(drawn));
  }
}
`,
  );
  if (!lines) return null;
  const at = lines.findIndex((line) =>
    line.includes(':id[Str("acting-calls")]'),
  );
  const [recorded] = texts(lines.slice(at + 1, at + 2));
  return {
    calls: JSON.parse(recorded),
    lines: lines.filter((_, i) => i !== at && i !== at + 1),
  };
}

export function drawClicking(t, form, fixture, id) {
  return drawActing(
    t,
    form,
    fixture,
    `const kit = Object.getPrototypeOf(div());
    const setId = kit.id;
    const setClick = kit.on_click;
    const ids = new Map();
    const clicks = new Map();
    kit.id = function (value) {
      ids.set(this, value);
      return setId.call(this, value);
    };
    kit.on_click = function (handler) {
      clicks.set(this, handler);
      return setClick.call(this, handler);
    };
    try {
      form.render(view, cx);
    } finally {
      kit.id = setId;
      kit.on_click = setClick;
    }
    const clicked = [...clicks].find(([el]) => ids.get(el) === ${JSON.stringify(id)});
    if (clicked === undefined) throw new Error("no click on " + ${JSON.stringify(id)});
    clicked[1]({}, cx);`,
  );
}

export function themeColour(t, key) {
  const lines = drawSource(
    t,
    `import { View, div } from "gpui-kit";
import { theme } from "herdr";

export default class Colours extends View {
  render() {
    return div().child(JSON.stringify(theme()[${JSON.stringify(key)}]));
  }
}
`,
  );
  return lines ? JSON.parse(texts(lines)[0]) : null;
}
