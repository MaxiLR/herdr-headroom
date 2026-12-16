import { levelOf } from "./levels.js";
import { countdown, untilReset } from "./pace.js";
import { rowOf } from "./rows.js";

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const REASONS = {
  network: "network",
  auth: "sign-in",
  unexpected: "unexpected",
};

export function percentText(window) {
  const percent = Math.floor(Math.round(window.usedFraction * 1e6) / 1e4);
  return `${Math.min(100, Math.max(0, percent))}%`;
}

export function numbersText(
  window,
  now,
  { alone = false, failed = false } = {},
) {
  if (failed) return percentText(window);
  const left = untilReset(window, now);
  if (levelOf(window) === "limit") {
    return left == null ? "At limit" : `At limit · ${left}`;
  }
  if (left == null) return `${percentText(window)} · not started`;
  return alone
    ? `${percentText(window)} · resets in ${left}`
    : `${percentText(window)} · ${left}`;
}

export function amountText(amount, currency) {
  const cents = Math.round(Math.round(amount * 1e6) / 1e4);
  const whole = String(Math.floor(cents / 100)).replace(
    /\B(?=(\d{3})+$)/g,
    ",",
  );
  const number = `${whole}.${String(cents % 100).padStart(2, "0")}`;
  return currency === "USD" ? `$${number}` : `${number} ${currency}`;
}

export function spendText(window) {
  if (!window.spend) return null;
  const { used, limit, currency } = window.spend;
  return `${amountText(used, currency)} of ${amountText(limit, currency)} spent`;
}

export function failedText(reading, now) {
  const reason = REASONS[reading.error] ?? REASONS.unexpected;
  return reading.fetchedAt == null
    ? reason
    : `${countdown(now - reading.fetchedAt)} old · ${reason}`;
}

export function loginText(reading, now) {
  if (reading.status === "signed-out") {
    const ended =
      reading.loginEndsAt != null && reading.loginEndsAt <= now
        ? reading.loginEndsAt
        : reading.fetchedAt;
    return `Login ended ${shortDate(ended)}`;
  }
  if (!rowOf(reading, now).loginWarning) return null;
  const days = Math.max(1, Math.ceil((reading.loginEndsAt - now) / DAY));
  return `Login ends in ${days} ${days === 1 ? "day" : "days"}`;
}

export function shortDate(ms) {
  const date = new Date(ms);
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

export function tagOf(row) {
  return row.short && row.tightest === row.short ? row.short.id : "";
}
