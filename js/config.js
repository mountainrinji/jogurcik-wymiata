// World units. The ground is at y = 0, everything above it has negative y.
const WORLD_W = 1600;
const PEAK_X = WORLD_W / 2;

const PLATFORM_W = 70;
const PLATFORM_H = 22;
const PEAK_W = 100;

const GRAVITY = 2400;
const MOVE_SPEED = 330;
const JUMP_V = 780;
const SUPER_JUMP_V = 900;

const PLAYER_W = 30;
const PLAYER_H = 80;

// true  = wilder levels: each side has its own layout and step count, some steps dip
//         down, yogurts sit on random steps (still the same number per side).
// false = the classic mirrored staircases with a yogurt on every other step.
const CRAZY_LEVELS = true;

const ROUND_SECONDS = 45;
const HP_MAX = 24; // the health bar, refilled every round
const START_LIVES = 5; // an empty bar costs one life (heart)
const MAX_LIVES = 8;
const SHIELD_REDUCTION = 0.25; // a shield lasts one level and cuts every hit by this much
const MAX_YOGURTS_PER_SIDE = 7;

// Spiderman: a few webs for one round. Webs home in on the opponent and always hit;
// a stuck player can't move or attack for the whole WEB_STICK_SECONDS.
const WEB_SHOTS = 3;
const WEB_STICK_SECONDS = 3;
const WEB_SPEED = 1100;
const WEB_COOLDOWN = 0.6;

const ARROW_SPEED = 950;
const ARROW_GRAVITY = 500;
const AIM_SPEED = 110; // degrees per second
const AIM_LIMIT = 75;

const COLORS = {
  pen: "#2b3a9e",
  penLight: "#5a68c9",
  red: "#d6334a",
  marker: "#fff6a8",
};

const FONT = '"Chalkboard SE", "Marker Felt", "Comic Sans MS", cursive';

// Names and descriptions live in i18n.js ("weapon.<id>", "item.<id>", "effect.<id>").
const WEAPONS = {
  fists:    { damage: 1, range: 55, cooldown: 0.35, damageLabel: "1/24" },
  sword:    { damage: 2, range: 75, cooldown: 0.4,  damageLabel: "1/12" },
  bigSword: { damage: 4, range: 85, cooldown: 0.45, damageLabel: "1/6" },
  bow:      { damage: 6, ranged: true, cooldown: 1.1, damageLabel: "1/4" },
};

const SHOP_ITEMS = [
  { id: "sword",     price: 1, icon: "sword" },
  { id: "bigSword",  price: 2, icon: "bigSword" },
  { id: "bow",       price: 5, icon: "bow" },
  { id: "shield",    price: 3, icon: "shield" },
  { id: "heart",     price: 4, icon: "heart" },
  { id: "superJump", price: 2, icon: "superJump" },
  { id: "spider",    price: 8, icon: "spider" },
];

// Hand-drawn icons, viewBox 0 0 72 72.
const ICONS = {
  fists: '<path class="pen" d="M15 32 q0 -12 12 -12 l24 0 q9 0 9 9 l0 18 q0 15 -18 15 l-12 0 q-15 0 -15 -15 z M27 20 l0 15 M39 20 l0 15 M51 20 l0 15" />',
  sword: '<path class="pen" d="M14 58 L50 18 L56 14 L54 22 L18 62 Z" /><path class="pen" d="M12 48 L26 62" /><path class="pen" d="M10 64 L16 58" />',
  bigSword: '<path class="pen" d="M14 58 L52 14 L60 10 L58 18 L18 62 Z" /><path class="pen" d="M10 46 L28 64" /><path class="pen" d="M8 66 L15 59" /><path class="pen pen-thin red" d="M60 26 l0 8 M56 30 l8 0 M40 6 l0 6 M37 9 l6 0" />',
  bow: '<path class="pen" d="M20 8 Q 62 36 20 64" /><path class="pen pen-thin" d="M20 8 L20 64" /><path class="pen pen-thin" d="M10 36 L62 36 M56 31 L63 36 L56 41 M10 36 l-4 -5 M10 36 l-4 5" />',
  shield: '<path class="pen" d="M36 8 L60 16 Q 60 48 36 64 Q 12 48 12 16 Z" /><path class="pen pen-thin" d="M36 18 L36 54 M22 30 L50 30" />',
  heart: '<path class="pen" d="M36 60 L12 34 C 2 22 16 6 30 16 L36 22 L42 16 C 56 6 70 22 60 34 Z" /><path class="pen red" d="M36 28 l0 18 M27 37 l18 0" />',
  superJump: '<path class="pen" d="M20 64 L52 64 M24 64 l8 -6 l-8 -6 l8 -6 l-8 -6 l8 -6" /><path class="pen red" d="M50 46 L50 8 M42 16 L50 8 L58 16" />',
  spider: '<path class="pen red" d="M36 6 C 58 6 64 24 62 38 C 60 54 48 66 36 66 C 24 66 12 54 10 38 C 8 24 14 6 36 6 Z" /><path class="pen pen-thin red" d="M36 6 L36 66 M10 38 L62 38 M16 18 L56 58 M56 18 L16 58 M24 12 Q 36 20 48 12 M14 28 Q 36 34 58 28 M12 48 Q 36 42 60 48 M22 60 Q 36 54 50 60" /><path class="pen" d="M20 30 Q 28 24 32 36 Q 24 40 20 30 Z M52 30 Q 44 24 40 36 Q 48 40 52 30 Z" />',
};

function yogurtsForLevel(level) {
  return Math.min(level + 1, MAX_YOGURTS_PER_SIDE);
}

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
