import { schema, t, type SchemaType } from "@colyseus/schema";

// The live roster: every kid in the room, as the other clients draw them (client remote.js).
// Durable progress lives in Mongo (src/db.ts). To sync something new about a player, add a field
// here and accept it in a WorldRoom message (presence.ts bounds it).
export const PlayerState = schema(
  {
    username: t.string().default(""), // Bloxity display name (verified for signed-in players)
    signedIn: t.boolean().default(false), // verified Bloxity account: only these are saved
    uid: t.string().default(""), // verified Bloxity user id ("" = guest): matches chat messages to a passenger
    pfp: t.string().default(""), // Bloxity profile picture URL ("" = none)
    // `pose`
    x: t.float32().default(0), // feet position, m
    y: t.float32().default(0),
    z: t.float32().default(0),
    yaw: t.float32().default(0), // facing, rad
    speed: t.float32().default(0), // ground speed, m/s (walk cycle)
    grounded: t.boolean().default(true),
    anim: t.string().default(""), // pose overlay: "" | sit | ko
    // `trip`
    zone: t.string().default("home"), // home | world (a family's world)
    dest: t.uint8().default(0), // in a family world: that family's FAMILIES index (drawn only to kids in the same world)
    hat: t.string().default(""), // the worn Sunday-best outfit code ("o-...", client home/outfit.js), "" = none
    // Get Adopted: where this kid is in their round (ROUND_STAGES; "parent" = visiting as a grown-up) and,
    // as a parent, which family they visit as ("" = a kid). Parents may adopt kids waiting in the playroom.
    stage: t.string().default(""),
    parent: t.string().default(""),
    // set by the server: their game stopped (no `alive` beat for AWAY_AFTER_MS, an `away` message, or a
    // dropped connection waiting to reconnect). Shown as away to the others; a parent can't adopt them.
    away: t.boolean().default(false),
    // set by the server: no player input for IDLE_AFTER_MS.
    idle: t.boolean().default(false),
    // `emote` / `setAvatar`
    emote: t.string().default(""), // Bloxity emote id playing ("" = none)
    avatar: t.string().default(""), // Bloxity look JSON { equipped, proportions }, "" = default
  },
  "PlayerState",
);
export type PlayerState = SchemaType<typeof PlayerState>;

export const WorldState = schema(
  {
    players: t.map(PlayerState), // keyed by sessionId
  },
  "WorldState",
);
export type WorldState = SchemaType<typeof WorldState>;
