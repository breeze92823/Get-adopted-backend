import { COINS_MAX, COUNT_MAX, FAMILIES_MAX, ID_PATTERN, MANNERS_QUESTIONS, OUTFIT_PATTERN, OWNED_MAX, TIMED_KINDS_MAX, TIMED_MAX_MS } from "./constants.js";
import type { PlayerDoc } from "./db.js";

export function finite(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}
export function clampNum(v: number, max: number): number {
  return Math.min(max, Math.max(0, v));
}
export function clampInt(v: number, max: number, min = 0): number {
  return Math.min(max, Math.max(min, Math.floor(v)));
}
function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
export const isId = (v: unknown): v is string => typeof v === "string" && ID_PATTERN.test(v);

// Catalog ids: slug strings, no duplicates, bounded count.
export function sanitizeIds(raw: unknown, max = OWNED_MAX): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter(isId))].slice(0, max);
}

// Timed rewards { id: epoch ms it ends }: slug ids, whole times no further ahead than TIMED_MAX_MS
// (a forged "forever" is cut to that), already-ended ones dropped.
function sanitizeTimed(raw: unknown, now = Date.now()): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObject(raw)) return out;
  for (const [id, at] of Object.entries(raw)) {
    if (Object.keys(out).length >= TIMED_KINDS_MAX) break;
    if (isId(id) && finite(at) && at > now) out[id] = Math.floor(Math.min(at, now + TIMED_MAX_MS));
  }
  return out;
}

// The game is client-authoritative -- no server-side gameplay validation. What IS enforced:
// shape and bounds, so a malformed payload can never corrupt this player's own Mongo document.
// A forged number can only ever affect the sender's own save.
export function sanitizeProgress(raw: unknown): Partial<PlayerDoc> | null {
  if (!isObject(raw)) return null;
  const out: Partial<PlayerDoc> = {};
  if (finite(raw.coins)) out.coins = clampInt(raw.coins, COINS_MAX);
  if (raw.timed !== undefined) out.timed = sanitizeTimed(raw.timed);
  // The family collection, golden pancakes found, times adopted.
  if (raw.families !== undefined) out.families = sanitizeIds(raw.families, FAMILIES_MAX);
  if (finite(raw.goldens)) out.goldens = clampInt(raw.goldens, COUNT_MAX);
  if (finite(raw.adoptions)) out.adoptions = clampInt(raw.adoptions, COUNT_MAX);
  if (raw.worlds !== undefined) out.worlds = sanitizeIds(raw.worlds, FAMILIES_MAX);
  if (raw.moments !== undefined) out.moments = sanitizeIds(raw.moments, FAMILIES_MAX * 4);
  if (raw.outfit === "" || (typeof raw.outfit === "string" && OUTFIT_PATTERN.test(raw.outfit))) out.outfit = raw.outfit as string;
  if (raw.wardrobe !== undefined) out.wardrobe = sanitizeIds(raw.wardrobe);
  if (finite(raw.mannersBest)) out.mannersBest = clampInt(raw.mannersBest, MANNERS_QUESTIONS);
  if (raw.milestones !== undefined) out.milestones = sanitizeIds(raw.milestones, 16);
  if (finite(raw.parented)) out.parented = clampInt(raw.parented, COUNT_MAX);
  return out;
}

// What a stored doc sends back to its client (the save shape only, no server bookkeeping).
export function progressView(doc: PlayerDoc): Partial<PlayerDoc> {
  return sanitizeProgress(doc) ?? {};
}
