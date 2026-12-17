import * as assert from "assert";
import {
  DEFAULT_STATUS_BAR_ITEMS,
  normalizeStatusBarItems,
  STATUS_BAR_ITEM_IDS,
} from "../src/statusBarConfig";

assert.deepStrictEqual(normalizeStatusBarItems(undefined), DEFAULT_STATUS_BAR_ITEMS);
assert.deepStrictEqual(normalizeStatusBarItems([]), []);
assert.deepStrictEqual(
  normalizeStatusBarItems(["viewMap", "build", "build", "unknown", "environment"]),
  ["viewMap", "build", "environment"],
);
assert.deepStrictEqual(
  normalizeStatusBarItems(["configure", "clean", "pinmux"]),
  ["configure", "clean", "pinmux"],
);
assert.deepStrictEqual(normalizeStatusBarItems("build"), DEFAULT_STATUS_BAR_ITEMS);
assert.strictEqual(STATUS_BAR_ITEM_IDS.includes("configure"), true);
assert.strictEqual(STATUS_BAR_ITEM_IDS.includes("clean"), true);

console.log("Status bar configuration: default order, custom order, dedupe, invalid and empty values passed.");
