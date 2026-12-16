// Stands in for Headroom's main.js in a copy of the mod.
import { View } from "gpui-kit";
import { herdrHost } from "./logic/herdr.js";

const PLATFORMS = ["linux", "macos", "windows"];

export default class HostPlatform extends View {
  init() {
    const { platform } = herdrHost();
    if (!PLATFORMS.includes(platform)) {
      throw new Error(`the host does not know its platform: ${platform}`);
    }
  }

  render() {
    return "";
  }
}
