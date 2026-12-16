import { test } from "node:test";
import assert from "node:assert/strict";
import {
  alpha,
  levelFill,
  levelText,
  mix,
  track,
} from "../mods/headroom/logic/color.js";

const DARK = {
  foreground: "#ffffff",
  muted: "#808080",
  working: "#000000",
  blocked: "#c80000",
  chrome: "#202020",
};

const LIGHT = { ...DARK, foreground: "#1a1a1a", chrome: "#f4f4f4" };

test("mix moves a colour a share of the way toward another", () => {
  assert.equal(mix("#000000", "#ffffff", 0), "#000000");
  assert.equal(mix("#000000", "#ffffff", 1), "#ffffff");
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  assert.equal(mix("#102030", "#ffffff", 0.22), "#45515e");
  assert.equal(mix("#c8c8c8", "#000000", 0.25), "#969696");
});

test("mix moves the alpha of a translucent colour the same share", () => {
  assert.equal(mix("#ffffff17", "#eeeeef", 0.06), "#fefefe25");
  assert.equal(mix("#00000012", "#1b1b1e", 0.06), "#02020220");
  assert.equal(mix("#000000", "#ffffff80", 0.5), "#808080c0");
});

test("alpha writes a share of opacity as the colour's last two digits", () => {
  assert.equal(alpha("#ffffff", 0.1), "#ffffff1a");
  assert.equal(alpha("#336699", 0.4), "#33669966");
  assert.equal(alpha("#336699", 1), "#336699ff");
  assert.equal(alpha("#336699", 0), "#33669900");
});

test("the track is the foreground at 10 % in both appearances", () => {
  assert.equal(track(DARK), "#ffffff1a");
  assert.equal(track(LIGHT), "#1a1a1a1a");
});

test("each level fills its bar with its own theme colour", () => {
  assert.equal(levelFill("normal", DARK), "#808080");
  assert.equal(levelFill("high", DARK), "#000000");
  assert.equal(levelFill("critical", DARK), "#c80000");
  assert.equal(levelFill("limit", DARK), "#c80000");
});

test("a level's number is its colour moved 22 % toward the foreground", () => {
  assert.equal(levelText("normal", DARK), "#808080");
  assert.equal(levelText("high", DARK), "#383838");
  assert.equal(levelText("critical", DARK), "#d43838");
  assert.equal(levelText("limit", DARK), "#d43838");
});
