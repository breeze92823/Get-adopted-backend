import { ANIMS, AVATAR_MAX_LEN, DEST_MAX, EMOTE_PATTERN, ID_PATTERN, POSE_BOUNDS, ROUND_STAGES, ZONES } from "./constants.js";
import type { PlayerState } from "./rooms/schema/WorldState.js";

// Presence: what the other clients need to draw a player as one of the kids (client remote.js).
// Relayed through the roster as sent, only bounded here -- like the rest of the game it is
// client-authoritative and purely cosmetic.

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const isId = (v: unknown): v is string => typeof v === "string" && ID_PATTERN.test(v);
const oneOf = <T extends readonly string[]>(list: T, v: unknown): v is T[number] => typeof v === "string" && (list as readonly string[]).includes(v);

// `pose` { x, y, z, yaw, speed, grounded, anim }: feet position (m), heading (rad), ground speed
// (m/s), on the ground or not, and the pose overlay ("" | sit | ko). ~10 a second.
export function applyPose(p: PlayerState, msg: unknown): void {
  if (!msg || typeof msg !== "object") return;
  const m = msg as Record<string, unknown>;
  const b = POSE_BOUNDS;
  if (finite(m.x)) p.x = clamp(m.x, -b.xz, b.xz);
  if (finite(m.y)) p.y = clamp(m.y, -b.yDown, b.yUp);
  if (finite(m.z)) p.z = clamp(m.z, -b.xz, b.xz);
  if (finite(m.yaw)) p.yaw = Math.atan2(Math.sin(m.yaw), Math.cos(m.yaw));
  if (finite(m.speed)) p.speed = clamp(m.speed, 0, b.speed);
  if (typeof m.grounded === "boolean") p.grounded = m.grounded;
  if (oneOf(ANIMS, m.anim)) p.anim = m.anim;
}

// `trip` { zone, dest, stage, parent, hat }: where the kid is (zone home | world; in a family world `dest`
// = that family's FAMILIES index, the others only draw kids in the same world), their round stage
// (ROUND_STAGES), the family they visit as in parent mode (an id, "" = a kid) and `hat` = the worn
// Sunday-best outfit code ("o-...", "" = none).
export function applyTrip(p: PlayerState, msg: unknown): void {
  if (!msg || typeof msg !== "object") return;
  const m = msg as Record<string, unknown>;
  if (oneOf(ZONES, m.zone)) p.zone = m.zone;
  if (Number.isInteger(m.dest)) p.dest = clamp(m.dest as number, 0, DEST_MAX - 1);
  if (m.hat === "" || isId(m.hat)) p.hat = m.hat as string;
  if (oneOf(ROUND_STAGES, m.stage)) p.stage = m.stage;
  if (m.parent === "" || isId(m.parent)) p.parent = m.parent as string;
}

// `emote` { id }: a Bloxity emote the passenger plays ("" = stopped).
export function applyEmote(p: PlayerState, msg: unknown): void {
  const id = (msg as { id?: unknown })?.id;
  if (id === "" || (typeof id === "string" && EMOTE_PATTERN.test(id))) p.emote = id as string;
}

// `setAvatar` { avatar }: the Bloxity look as an opaque JSON string ("" = default), length-capped.
export function applyAvatar(p: PlayerState, msg: unknown): void {
  const a = (msg as { avatar?: unknown })?.avatar;
  if (typeof a === "string" && a.length <= AVATAR_MAX_LEN) p.avatar = a;
}
