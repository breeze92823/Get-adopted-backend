import assert from "assert";
import type { Client } from "colyseus";

import { Adoption, rollFamily } from "../src/adoption.js";
import { FAMILIES } from "../src/constants.js";
import { sanitizeProgress } from "../src/sanitize.js";

const ids = new Set(FAMILIES.map((f) => f.id));
const rarity = new Map(FAMILIES.map((f) => [f.id, f.rarity]));

describe("Get Adopted", () => {
  it("rolls only known families, and a golden pancake raises the rare+ share", () => {
    let rarePlain = 0;
    let rareGolden = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      const a = rollFamily(false);
      const b = rollFamily(true);
      assert.ok(ids.has(a) && ids.has(b));
      if (rarity.get(a) !== "common") rarePlain++;
      if (rarity.get(b) !== "common") rareGolden++;
    }
    assert.ok(rareGolden > rarePlain * 1.3, `golden ${rareGolden} vs plain ${rarePlain}`);
  });

  it("only adopts a kid whose name was called, once per round", async () => {
    const sent: [string, unknown][] = [];
    const a = new Adoption((type, msg) => sent.push([type, msg]), () => "Bob");
    assert.equal(a.onStage("s1"), undefined); // not called yet
    a.playroom("s1", 0);
    a.tick(() => true); // wait not over
    assert.equal(sent.length, 0);
    // fast-forward the wait
    (a as unknown as { rounds: Map<string, { callAt: number }> }).rounds.get("s1")!.callAt = 0;
    a.tick(() => true);
    assert.deepEqual(sent[0], ["nameCalled", { sid: "s1", name: "Bob" }]);
    const fam = a.onStage("s1");
    assert.ok(fam && ids.has(fam));
    assert.equal(sent[1][0], "adopted");
    assert.equal(a.onStage("s1"), undefined); // no second roll
    a.newDay("s1");
    assert.equal(a.onStage("s1"), undefined); // a new round must be called again
  });

  it("rolls the golden pancake once per round", () => {
    const got: unknown[] = [];
    const client = { sessionId: "s1", send: (_t: string, m: unknown) => got.push(m) } as unknown as Client;
    const a = new Adoption(() => {}, () => "Bob");
    a.breakfast(client, () => 0); // golden
    a.breakfast(client, () => 0.99); // same round: still golden
    assert.deepEqual(got, [{ golden: true }, { golden: true }]);
  });

  it("keeps a bounded Manners score until the name call", () => {
    const a = new Adoption(() => {}, () => "Bob");
    const rounds = (a as unknown as { rounds: Map<string, { manners: number; callAt: number }> }).rounds;
    a.manners("s1", 99);
    assert.equal(rounds.get("s1")!.manners, 4);
    a.manners("s1", "lots");
    assert.equal(rounds.get("s1")!.manners, 4);
    a.playroom("s1", 0);
    rounds.get("s1")!.callAt = 0;
    a.tick(() => true);
    a.manners("s1", 0); // too late: already called
    assert.equal(rounds.get("s1")!.manners, 4);
  });

  it("makes a secret family likely after its clue (the clock needs the key)", () => {
    const a = new Adoption(() => {}, () => "Bob");
    const rounds = (a as unknown as { rounds: Map<string, { clues: Set<string> }> }).rounds;
    a.clue("s1", "clock");
    assert.equal(rounds.get("s1")!.clues.has("clock"), false);
    a.clue("s1", "key");
    a.clue("s1", "clock");
    a.clue("s1", "nonsense");
    assert.deepEqual([...rounds.get("s1")!.clues], ["key", "clock"]);
    let yetis = 0;
    for (let i = 0; i < 2000; i++) if (rollFamily(false, Math.random, false, new Set(["yetis"])) === "yetis") yetis++;
    assert.ok(yetis > 120, `yetis ${yetis}`);
  });

  it("saves the family collection, bounded", () => {
    const out = sanitizeProgress({ families: ["aliens", "aliens", "bad id!", "pirates"], goldens: 3.7, adoptions: -2, outfit: "o-tbrcg5", mannersBest: 9 });
    assert.equal(out?.outfit, "o-tbrcg5");
    assert.equal(out?.mannersBest, 4);
    assert.equal(sanitizeProgress({ outfit: "<script>" })?.outfit, undefined);
    assert.deepEqual(sanitizeProgress({ milestones: ["m4", "m4", "sec", "no way"] })?.milestones, ["m4", "sec"]);
    assert.deepEqual(out?.families, ["aliens", "pirates"]);
    assert.equal(out?.goldens, 3);
    assert.equal(out?.adoptions, 0);
  });
});
