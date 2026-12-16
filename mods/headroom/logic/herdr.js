import {
  agents,
  appHome,
  closeOverlay,
  exec,
  layout,
  notify,
  openOverlay,
  readTextFile,
  run,
  setShared,
  shared,
  writeTextFile,
} from "herdr";
import { createHost } from "./host.js";

export function herdrHost() {
  return createHost({
    fetch: (url, options) => fetch(url, options),
    exec,
    appHome,
    readTextFile,
    writeTextFile,
    shared,
    setShared,
    notify,
    layout,
    run,
    openOverlay,
    closeOverlay,
    platform: () => process.platform,
    agents,
  });
}
