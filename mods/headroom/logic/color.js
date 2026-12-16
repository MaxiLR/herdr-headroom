export function mix(a, b, share) {
  const from = channels(a);
  const to = channels(b);
  const mixed = from.map((value, i) => hex(value + (to[i] - value) * share));
  const translucent = a.length > 7 || b.length > 7;
  return `#${(translucent ? mixed : mixed.slice(0, 3)).join("")}`;
}

export function alpha(color, share) {
  return `${color.slice(0, 7)}${hex(share * 255)}`;
}

export function track(t) {
  return alpha(t.foreground, 0.1);
}

const LEVEL_COLOR = {
  normal: "muted",
  high: "working",
  critical: "blocked",
  limit: "blocked",
};

export function levelFill(level, t) {
  return t[LEVEL_COLOR[level]];
}

export function levelText(level, t) {
  if (level === "normal") return t.muted;
  return mix(t[LEVEL_COLOR[level]], t.foreground, 0.22);
}

function channels(color) {
  return [1, 3, 5, 7].map((start) =>
    start < color.length
      ? Number.parseInt(color.slice(start, start + 2), 16)
      : 255,
  );
}

function hex(value) {
  return Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, "0");
}
