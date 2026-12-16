function stateOf(view) {
  return (view.ui.remove ??= {});
}

export function removedOf(view) {
  const id = view.props.remove;
  return view.readings.find((reading) => reading.id === id) ?? null;
}

const UNNAMED = { claude: "A Claude account", codex: "A Codex account" };

export function removedWho(view, reading) {
  const account = view.store
    .accounts()
    .find((entry) => entry.id === reading.id);
  return account?.email || UNNAMED[reading.provider];
}

export function closeRemove(view) {
  const state = stateOf(view);
  if (state.closed || !view.props.overlay) return;
  state.closed = true;
  view.host.closeOverlay(view.props.overlay);
}

export async function confirmRemove(view) {
  const state = stateOf(view);
  if (state.removing || state.closed) return;
  const reading = removedOf(view);
  if (reading === null) {
    closeRemove(view);
    return;
  }
  state.removing = true;
  try {
    await view.store.remove(reading.id);
  } finally {
    closeRemove(view);
  }
}

export function cancelRemove(view) {
  if (stateOf(view).removing) return;
  closeRemove(view);
}
