import { textWidth } from "./strip.js";

export function canCut(text, size, width) {
  return textWidth(text, size) > width;
}
