// The accounts kept in the vault: their ids, labels and order.
import { providers } from "../providers/index.js";

export function accountId(providerId, identity) {
  return `${providerId}:${identity.accountId}:${identity.organizationId}`;
}

const providerName = (providerId) => providers[providerId]?.name ?? providerId;

export function defaultLabel(identity, labels, providerId) {
  const name = identity.email?.split("@")[0] || null;
  const detail = identity.organization ?? identity.plan ?? null;
  if (!name) return detail || providerName(providerId);
  if (!labels.includes(name) || !detail) return name;
  return `${name} · ${detail}`;
}

export const labelOf = (account) =>
  account.label || providerName(account.provider);

const ordered = (accounts) =>
  [...accounts]
    .sort((a, b) => a.position - b.position)
    .map((account, position) => ({ ...account, position }));

export function upsert(accounts, account) {
  const list = ordered(accounts);
  const at = list.findIndex((item) => item.id === account.id);
  if (at === -1) return ordered([...list, { ...account, position: Infinity }]);
  const { label, position } = list[at];
  list[at] = { ...account, label, position };
  return list;
}

export function rename(accounts, id, label) {
  const list = ordered(accounts);
  const trimmed = String(label ?? "").trim();
  return list.map((account) =>
    account.id !== id
      ? account
      : {
          ...account,
          label:
            trimmed ||
            defaultLabel(
              account.identity,
              list.filter((item) => item.id !== id).map((item) => item.label),
              account.provider,
            ),
        },
  );
}

export function move(accounts, id, delta) {
  const list = ordered(accounts);
  const from = list.findIndex((item) => item.id === id);
  const to = from + Math.sign(delta);
  if (from === -1 || to < 0 || to >= list.length) return list;
  [list[from], list[to]] = [list[to], list[from]];
  return list.map((account, position) => ({ ...account, position }));
}

export function remove(accounts, id) {
  return ordered(accounts.filter((account) => account.id !== id));
}
