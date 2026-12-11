import assert from "assert";
import type { ColyseusTestServer } from "@colyseus/testing";

import type appConfig from "../src/app.config.js";
import { WorldState } from "../src/rooms/schema/WorldState.js";
import { __setPlayersForTest } from "../src/db.js";
import { fakePlayers, sleep } from "./fakePlayers.js";
import { testServer } from "./server.js";

describe("parent mode (a parent adopts a kid waiting in the playroom)", () => {
  let colyseus: ColyseusTestServer<typeof appConfig>;
  before(async () => (colyseus = await testServer()));
  beforeEach(async () => await colyseus.cleanup());
  afterEach(() => __setPlayersForTest(null));

  async function two() {
    const fake = fakePlayers();
    __setPlayersForTest(fake);
    fake.release();
    const room = await colyseus.createRoom<WorldState>("world", {});
    const mum = await colyseus.connectTo(room, { userId: "guest-m", username: "Mum" });
    const kid = await colyseus.connectTo(room, { userId: "guest-k", username: "Kid" });
    const got: Record<string, any[]> = { mum: [], kid: [] };
    for (const [k, cl] of [["mum", mum], ["kid", kid]] as const) {
      for (const m of ["noProgress", "daily", "goldenFound", "pancake"]) cl.onMessage(m, () => {});
      for (const m of ["adoptOffer", "adoptResult", "nameCalled", "adopted"]) cl.onMessage(m, (x: any) => got[k].push({ type: m, ...x }));
    }
    await sleep(100);
    return { room, mum, kid, got };
  }

  it("refuses non-parents and kids who aren't waiting", async () => {
    const { mum, kid, got } = await two();
    mum.send("adoptRequest", { to: kid.sessionId });
    await sleep(120);
    assert.strictEqual(got.mum.at(-1).reason, "notParent");
    mum.send("trip", { zone: "home", stage: "parent", parent: "pirates" });
    kid.send("trip", { zone: "home", stage: "breakfast" });
    await sleep(120);
    mum.send("adoptRequest", { to: kid.sessionId });
    await sleep(120);
    assert.strictEqual(got.mum.at(-1).reason, "notWaiting");
    assert.strictEqual(got.kid.filter((m) => m.type === "adoptOffer").length, 0);
  });

  it("an accepted offer calls the kid and reveals the parent's family", async () => {
    const { mum, kid, got } = await two();
    mum.send("trip", { zone: "home", stage: "parent", parent: "pirates" });
    kid.send("trip", { zone: "home", stage: "playroom" });
    kid.send("playroom", {});
    await sleep(150);
    mum.send("adoptRequest", { to: kid.sessionId });
    await sleep(150);
    const offer = got.kid.find((m) => m.type === "adoptOffer");
    assert.ok(offer, "the kid got the offer");
    assert.strictEqual(offer.family, "pirates");
    assert.strictEqual(offer.name, "Mum");
    kid.send("adoptReply", { from: offer.from, yes: true });
    await sleep(150);
    assert.ok(got.mum.some((m) => m.type === "adoptResult" && m.ok && m.reason === "yes"));
    const called = got.kid.find((m) => m.type === "nameCalled" && m.sid === kid.sessionId);
    assert.ok(called, "the kid is called straight away");
    assert.strictEqual(called.by, "Mum");
    await sleep(350); // the server's per-session rate limit on round messages
    kid.send("onStage", {});
    await sleep(150);
    const adopted = got.mum.find((m) => m.type === "adopted");
    assert.ok(adopted);
    assert.strictEqual(adopted.family, "pirates");
    assert.strictEqual(adopted.bySid, mum.sessionId);
  });

  it("a declined offer tells the parent, and calls nobody", async () => {
    const { mum, kid, got } = await two();
    mum.send("trip", { zone: "home", stage: "parent", parent: "aliens" });
    kid.send("trip", { zone: "home", stage: "playroom" });
    kid.send("playroom", {});
    await sleep(150);
    mum.send("adoptRequest", { to: kid.sessionId });
    await sleep(150);
    const offer = got.kid.find((m) => m.type === "adoptOffer");
    kid.send("adoptReply", { from: offer.from, yes: false });
    await sleep(150);
    assert.ok(got.mum.some((m) => m.type === "adoptResult" && !m.ok && m.reason === "no"));
    assert.strictEqual(got.kid.filter((m) => m.type === "nameCalled").length, 0);
  });
});
