// Get Adopted: the parts of a round the server decides, so no client can pick its own luck and
// every kid in the room hears the same news.
//   newDay      - a new round starts for this player (forgets their golden + playroom wait)
//   breakfast   - roll the golden pancake (GOLDEN_CHANCE, once per round) -> `pancake` { golden } to them,
//                 and `goldenFound` { sid, name } to the whole room when it is golden
//   playroom    - they entered the playroom: their wait starts (CALL_WAIT_MS, shorter when the room
//                 is quiet). tick() calls one waiting kid at a time (CALL_GAP_MS apart): `nameCalled`
//                 { sid, name } to everyone
//   onStage     - only after their name was called: roll the family (FAMILY_WEIGHTS by rarity, rare+
//                 x GOLDEN_LUCK after a golden pancake) -> `adopted` { sid, name, family, golden } to everyone
import type { Client } from "colyseus";
import { CALL_GAP_MS, CALL_WAIT_MS, CLUE_FAMILY, CLUE_IDS, CLUE_LUCK, FAMILIES, GOLDEN_CHANCE, GOLDEN_LUCK, MANNERS_PERFECT_LUCK, MANNERS_QUESTIONS, RARITY_WEIGHTS } from "./constants.js";

type Round = { forced?: string; by?: string; bySid?: string;
  golden: boolean; rolled: boolean; waitingSince: number; callAt: number; called: boolean; adopted: boolean; manners: number; clues: Set<string> };

export function rollFamily(golden: boolean, rand = Math.random, perfectManners = false, clueFams: Set<string> = new Set()): string {
  const list = FAMILIES.map((f) => {
    let w = RARITY_WEIGHTS[f.rarity];
    if (golden && f.rarity !== "common") w *= GOLDEN_LUCK;
    if (perfectManners && f.rarity !== "common") w *= MANNERS_PERFECT_LUCK;
    if (clueFams.has(f.id)) w *= CLUE_LUCK;
    if (golden && f.id === "ghosts") w *= 3;
    return [f.id, w] as const;
  });
  const total = list.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [id, w] of list) if ((r -= w) <= 0) return id;
  return list[0][0];
}

export class Adoption {
  private rounds = new Map<string, Round>();
  private lastCall = 0;

  constructor(
    private broadcast: (type: string, msg: unknown) => void,
    private nameOf: (sid: string) => string,
  ) {}

  private round(sid: string): Round {
    let r = this.rounds.get(sid);
    if (!r) this.rounds.set(sid, (r = { golden: false, rolled: false, waitingSince: 0, callAt: 0, called: false, adopted: false, manners: 0, clues: new Set() }));
    return r;
  }

  newDay(sid: string) {
    this.rounds.set(sid, { golden: false, rolled: false, waitingSince: 0, callAt: 0, called: false, adopted: false, manners: 0, clues: new Set() });
  }

  breakfast(client: Client, rand = Math.random) {
    const r = this.round(client.sessionId);
    if (!r.rolled) {
      r.rolled = true;
      r.golden = rand() < GOLDEN_CHANCE;
    }
    client.send("pancake", { golden: r.golden });
    if (r.golden) this.broadcast("goldenFound", { sid: client.sessionId, name: this.nameOf(client.sessionId) });
  }

  playroom(sid: string, waiting: number) {
    const r = this.round(sid);
    if (r.waitingSince || r.called) return;
    const now = Date.now();
    r.waitingSince = now;
    // a busy room waits a little longer (others are called first), a quiet one less
    const [lo, hi] = CALL_WAIT_MS;
    r.callAt = now + lo + Math.random() * (hi - lo) + Math.min(4, waiting) * 2000;
  }

  // every second: call the next kid whose wait is up (the longest waiting first), one at a time
  tick(present: (sid: string) => boolean) {
    const now = Date.now();
    if (now - this.lastCall < CALL_GAP_MS) return;
    let next: [string, Round] | null = null;
    for (const e of this.rounds) {
      const r = e[1];
      if (!r.waitingSince || r.called || now < r.callAt || !present(e[0])) continue;
      if (!next || r.waitingSince < next[1].waitingSince) next = e;
    }
    if (!next) return;
    next[1].called = true;
    this.lastCall = now;
    this.broadcast("nameCalled", { sid: next[0], name: this.nameOf(next[0]) });
  }

  onStage(sid: string) {
    const r = this.round(sid);
    if (!r.called || r.adopted) return;
    r.adopted = true;
    const fams = new Set([...r.clues].map((c) => CLUE_FAMILY[c]).filter(Boolean));
    // adopted by a real parent: their family, no roll
    const family = r.forced ?? rollFamily(r.golden, Math.random, r.manners >= MANNERS_QUESTIONS, fams);
    this.broadcast("adopted", { sid, name: this.nameOf(sid), family, golden: r.golden, ...(r.forced && { by: r.by, bySid: r.bySid }) });
    return family;
  }

  // A parent's offer accepted: the kid is called to the stage at once and will get the parent's family.
  adoptBy(kidSid: string, family: string, parentSid: string) {
    const r = this.round(kidSid);
    if (r.called || r.adopted) return false;
    r.called = true;
    r.forced = family;
    r.by = this.nameOf(parentSid);
    r.bySid = parentSid;
    this.broadcast("nameCalled", { sid: kidSid, name: this.nameOf(kidSid), by: r.by, family });
    return true;
  }
  isWaiting(sid: string) {
    const r = this.rounds.get(sid);
    return !!r && !r.called && !r.adopted;
  }

  // the Manners Test result (before the name call; 0..MANNERS_QUESTIONS)
  manners(sid: string, score: unknown) {
    const r = this.round(sid);
    if (r.called || typeof score !== "number" || !Number.isFinite(score)) return;
    r.manners = Math.max(0, Math.min(MANNERS_QUESTIONS, Math.floor(score)));
  }

  // A secret clue found (before the name call). The clock only counts after the key.
  clue(sid: string, id: unknown) {
    const r = this.round(sid);
    if (r.called || typeof id !== "string" || !(CLUE_IDS as readonly string[]).includes(id)) return;
    if (id === "clock" && !r.clues.has("key")) return;
    r.clues.add(id);
  }

  waitingCount() {
    let n = 0;
    for (const r of this.rounds.values()) if (r.waitingSince && !r.called) n++;
    return n;
  }

  forget(sid: string) {
    this.rounds.delete(sid);
  }
}
