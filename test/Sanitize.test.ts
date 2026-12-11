import assert from "assert";

import { COINS_MAX, COUNT_MAX } from "../src/constants.js";
import { sanitizeProgress } from "../src/sanitize.js";

describe("sanitizeProgress", () => {
  it("rejects non-objects and bounds numbers", () => {
    assert.strictEqual(sanitizeProgress(null), null);
    assert.strictEqual(sanitizeProgress([1]), null);
    const out = sanitizeProgress({ coins: 1e40, adoptions: 2.7, goldens: -2, hack: "x", flights: 5, suitcases: ["gold"] })!;
    assert.strictEqual(out.coins, COINS_MAX);
    assert.strictEqual(out.adoptions, 2);
    assert.strictEqual(out.goldens, 0);
    assert.ok(!("hack" in out));
    assert.ok(!("flights" in out) && !("suitcases" in out), "fields of other games (the old airport game) are dropped");
    assert.strictEqual(sanitizeProgress({ adoptions: 1e20 })!.adoptions, COUNT_MAX);
  });
});
