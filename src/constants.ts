// Keep in step with the client's src/config.js by hand (Get Adopted!).
// Players per room (WorldRoom's maxClients). The deploy sends no room size: Bloxity's seatCap
// defaults to 50, so the room holds the same 50 (2-100 for party play). Every player in a room is a
// kid (or a visiting parent) the others see.
export const ROOM_MAX_CLIENTS = 50;

// Longest accepted strings.
export const NAME_MAX = 64;
// Profile picture URL (Bloxity `pfp`), relayed so other players can draw it.
export const PFP_MAX_LEN = 512;
// A Bloxity game token (JWT) from the client's join options / `identify`.
export const TOKEN_MAX_LEN = 4096;

// Presence (presence.ts): the Bloxity look JSON relayed for the others to draw, and the world
// bounds a pose is clamped to (|x|, |z| up to `xz` m, y between -`yDown` and `yUp`: the cabin is
// built at y 300, the arrival city far out on x).
export const AVATAR_MAX_LEN = 3000;
export const POSE_BOUNDS = { xz: 5000, yDown: 200, yUp: 1000, speed: 60 };
// Where a player is: the shared airport, the flight cabin (shared by every flight in the air) or the
// arrival city (per destination, clients only draw players who landed in the same city).
export const ZONES = ["home", "world"] as const;
// No `active` message (the player touched the keyboard / mouse / screen) for this long = idle (shown to
// the others). Only clients that have sent `active` once time out.
export const IDLE_AFTER_MS = 60_000;
// Animation overlays the others play on a passenger (client remote.js).
export const ANIMS = ["", "sit", "ko"] as const;
// Colyseus drops the whole connection for a WebSocket message above this (default 4 KB).
export const MAX_PAYLOAD_BYTES = 64 * 1024;

// How long a dropped connection (WiFi blip, backgrounded tab) may reconnect with the same session.
export const RECONNECT_SECONDS = 20;

// A player whose game has stopped (hidden / minimized tab, ad break, frozen, or a dropped connection
// waiting to reconnect) is marked `away`: the others take them out of their lines and held spots so
// nobody is stuck behind them. The client sends `alive` from its game loop every ~1 s; no beat for
// AWAY_AFTER_MS (checked every AWAY_CHECK_MS) = away.
export const AWAY_AFTER_MS = 5000;
export const AWAY_CHECK_MS = 1000;

// Saved progress bounds (client src/store.js snapshot()): coins, counts, owned ids and timed rewards
// { id: epoch ms it ends }; a timed reward may end at most TIMED_MAX_MS from now.
export const COINS_MAX = 1e12;
export const COUNT_MAX = 1e7; // golden pancakes, adoptions, kids adopted as a parent
export const OWNED_MAX = 128;
export const TIMED_MAX_MS = 24 * 60 * 60 * 1000;
export const TIMED_KINDS_MAX = 16;
export const DEST_MAX = 64; // presence `dest`: the family world (FAMILIES index)
export const PLAY_SECONDS_MAX = 31_536_000; // ~1 year

// Emotes (Bloxity catalogue ids) relayed to the others.
export const EMOTE_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

// Daily Reward (client DAILY.days): days in one calendar cycle.
export const DAILY_DAYS = 7;

// Rewarded ads (client ADS.reward): coins one verified ad grants, and the least time between two.
export const AD_REWARD_COINS = 150;
export const AD_REWARD_COOLDOWN_MS = 60 * 1000;

// Bloxity reporting (bloxity.ts): leaderboards and game stats go up every REPORT_EVERY_MS for the
// room's signed-in players (only what changed).
export const REPORT_EVERY_MS = 30 * 1000;
// Leaderboards (client LEADERBOARDS in config.js declares the same ids).
export const BOARDS = [
  { id: "adoptions", label: "Times Adopted", order: "desc", mode: "best", format: "number", reset: "none" },
  { id: "families", label: "Families Collected", order: "desc", mode: "best", format: "number", reset: "none" },
  { id: "coins", label: "Richest Kids", order: "desc", mode: "latest", format: "compact", reset: "none" },
] as const;
// Game stats shown on the Bloxity game page.
export const STATS = [
  { key: "times_adopted", label: "Times adopted", type: "number", sortOrder: 1 },
  { key: "families_collected", label: "Families collected", type: "number", sortOrder: 2 },
  { key: "coins", label: "Coins", type: "currency", sortOrder: 3 },
  { key: "time_played", label: "Time played", type: "seconds", sortOrder: 4 },
] as const;

// Ids from the client's catalogs (suitcases, passes, job hats, timed rewards, destination codes).
export const ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

// The client's per-browser id for players who are not signed in to Bloxity. Guests are never saved.
export const GUEST_ID_PREFIX = "guest-";
// Local dev without the Bloxity SDK plays as `dev-...` (trusted only outside production, identity.ts).
export const DEV_ID_PREFIX = "dev-";

// --- Get Adopted (adoption.ts) -----------------------------------------------------------------------
// Keep in step with the client's FAMILIES / RARITY / GOLDEN_LUCK / ROUND in config.js.
export const GOLDEN_CHANCE = 1 / 30;
export const GOLDEN_LUCK = 2.2;
export const RARITY_WEIGHTS = { common: 10, rare: 4.5, epic: 1.6, legendary: 0.6, secret: 0.25 } as const;
export const FAMILIES: readonly { id: string; rarity: keyof typeof RARITY_WEIGHTS }[] = [
  { id: "farmers", rarity: "common" }, { id: "chefs", rarity: "common" }, { id: "cowboys", rarity: "common" },
  { id: "clowns", rarity: "common" }, { id: "royals", rarity: "common" }, { id: "ninjas", rarity: "common" },
  { id: "pirates", rarity: "rare" }, { id: "superheroes", rarity: "rare" }, { id: "wizards", rarity: "rare" },
  { id: "robots", rarity: "rare" }, { id: "mermaids", rarity: "rare" },
  { id: "vampires", rarity: "epic" }, { id: "aliens", rarity: "epic" }, { id: "astronauts", rarity: "epic" },
  { id: "dinosaurs", rarity: "legendary" }, { id: "dragons", rarity: "legendary" },
  { id: "ghosts", rarity: "secret" }, { id: "unicorns", rarity: "secret" },
  { id: "timetravelers", rarity: "secret" }, { id: "yetis", rarity: "secret" },
];
// Secret hunts (client CLUES): a clue found this round makes its secret family CLUE_LUCK x as likely.
// "key" only unlocks "clock" (both are needed for the time travellers).
export const CLUE_LUCK = 60;
export const CLUE_FAMILY: Record<string, string> = { lantern: "ghosts", star: "unicorns", clock: "timetravelers", freezer: "yetis" };
export const CLUE_IDS = ["lantern", "star", "key", "clock", "freezer"] as const;
// The playroom wait before a name is called (ms, random in the range), and the least time between two calls.
export const CALL_WAIT_MS = [22_000, 40_000] as const;
export const CALL_GAP_MS = 6_000;
export const FAMILIES_MAX = 64;
// Parent mode (adoption.ts): the round stages a client reports, the stage a kid must be in to be adopted
// by a parent, how long an offer waits for an answer, and the least time between a parent's offers.
export const ROUND_STAGES = ["", "wake", "makeover", "breakfast", "manners", "playroom", "stage", "ride", "world", "parent"] as const;
export const ADOPTABLE_STAGE = "playroom";
export const OFFER_TTL_MS = 20_000;
export const OFFER_COOLDOWN_MS = 5_000;
// The Manners Test (client MANNERS): questions per test, and a perfect test's rare+ multiplier.
export const MANNERS_QUESTIONS = 4;
export const MANNERS_PERFECT_LUCK = 1.3;
// A worn Sunday-best outfit code (client home/outfit.js).
export const OUTFIT_PATTERN = /^o-[A-Za-z0-9]{1,12}$/;
