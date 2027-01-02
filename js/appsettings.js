// The numbers that tune the game, in one place. Change them here; the rules they drive are in docs/decisioni.md
// (update it too). Technical constants (storage keys, GAME_VERSION, the service worker cache) stay in their modules.

// ---- The day (util.js: dayOf, dayStart) ----
// The hour a day starts at: 0, midnight. With another one, the hours before it would be of the day before (it was 4 from 31/12/2026 to 2/1/2027).
// Changing it, the saves pass to the new days by themselves, once (packs.js moveDays).
export const DAY_START_HOUR = 0;

// ---- Pack timer (packs.js) ----
export const BASE_H = 6;          // hours per pack without smoking (4 a day)
export const MAX_PENDING = 4;     // timer packs waiting at most: then the clock stops
export const DAY_PENALTY_H = 12;  // penalty curve: a day at the average costs this (before MAX_CIG_H)
export const MAX_CIG_H = 12;      // one cigarette never costs more than this
export const MAX_TIMER_H = 12;    // one pack never takes longer than this, penalty included

// ---- Welcome (packs.js, actions.js) ----
export const WELCOME_PACKS = 5;   // extra packs given at the first save
export const WELCOME_EPIC_AT = 5; // this pack opened holds an Epic card if none has come yet
export const WELCOME_DRY = 90;    // the wait for a Legendary card (PITY) starts from here: the first comes by the 10th pack. Never told to the player
export const OPEN_MANY = 10;        // with at least this many packs to open, one button opens this many in a row

// ---- Cards and dust (cards.js) ----
// Pull rates per card slot, one slot per card in a pack: [rarity index, probability, version], the rest goes to `def`.
// Rarity index: 0 Common, 1 Uncommon, 2 Rare, 3 Epic, 4 Legendary. Version: none = the normal card, 1 = the alternative
// one, 2 = the secret one (cards.js VERSIONS), each with a chance of its own. The 4th card has a quarter of the chances of
// the 5th for every rarity from the Rare up; the rest is Uncommon in both.
export const SLOTS = [
  { def: 0, odds: [] },
  { def: 0, odds: [] },
  { def: 0, odds: [] },
  { def: 1, odds: [[4, 0.004], [3, 0.025], [2, 0.10], [4, 0.0025, 1], [3, 0.01, 1], [4, 0.0005, 2]] },
  { def: 1, odds: [[4, 0.016], [3, 0.10], [2, 0.40], [4, 0.01, 1], [3, 0.04, 1], [4, 0.002, 2]] },
];
export const PITY = 100;            // the PITY-th pack in a row without a Legendary card has one
export const DUST = [1, 4, 16, 64, 256]; // dust from one duplicate, per rarity
export const ALT_DUST = 2;          // a duplicate of an alternative card gives this many times as much
export const SECRET_DUST = 4;       // ...and of the secret card
export const CRAFT_DUPES = 10;      // a missing card costs the dust of this many duplicates of its rarity
export const LEGEND_CRAFT_DUPES = 5; // ...a Legendary one only this many

// ---- Limits (not said to the user: the number just turns red when reached) ----
export const MAX_EXTRA = 999;       // extra packs waiting (Sunday, holidays, battles): beyond it they are lost
export const MAX_DUST = 99999;      // dust balance of each collection: beyond it it is lost

// ---- Sunday bonus (weekly.js) ----
// Extra packs for keeping the average: [highest average, packs], from the lowest; null = any higher average.
export const WEEK_BONUS = [[0, 6], [3, 5], [10, 4], [20, 3], [null, 2]];
export const BIG = 3;               // lowering the average gives BIG times the bonus of the average one leaves
export const DOWN2_GAP = 2;         // a week below the average - DOWN2_GAP offers going down by 2 (and no going up)

// ---- Holidays (holidays.js) ----
export const HOLIDAY_PACKS = 10;    // extra packs on Christmas, Easter, Ferragosto and Halloween
export const HOLIDAY_LATE = 2;      // days after the holiday on which its gift can still be taken

// ---- Special events (events.js) ----
// Gifts for whoever opens the app between `from` and `to` (day keys, both included, each from midnight to midnight;
// no `to` = one day), once each.
// id: never reused (it marks the event as taken). Gifts: packs (extra), dust (of the
// collection `set`; no `set` = the first). need: a condition in events.NEEDS.
// until: 'HH:MM' local time at which the event ends on its last day (no until = until midnight).
// Texts: 'event.<id>.title' and 'event.<id>.text' ({packs}, {dust}) in every locale.
// A past event is taken out of the list (with its texts) and its id goes to PAST_EVENTS: never to be used again.
export const EVENTS = [
  { id: 'catalysts-out', from: '2027-01-01', to: '2027-01-03', dust: 200 },
];
export const PAST_EVENTS = ['test-thanks', 'update-sorry', 'friend-duel'];

// ---- Battles (battle.js, duel.js, enemies.js; rules in docs/modalita-sfida.md) ----
export const DECK_SIZE = 8;         // cards in a deck, the player's and every enemy's (10 before the "Mano di 3")
export const MAX_DECKS = 4;         // decks the player can save
// What a card costs in a deck, by rarity (0 Common … 4 Legendary), and the points a deck of DECK_SIZE cards may spend:
// so the strongest cards need the weak ones to be played at all (R6). A Common is free, so it always fits, and the points
// left are all there to be spent (until 1/1/2027 every card cost one more and the limit was 24: the same decks fit).
// An alternative version costs as the normal card.
// To take the limit away, set DECK_POINTS to DECK_SIZE * RARITY_COST.at(-1) (32): every deck then fits.
export const RARITY_COST = [0, 1, 2, 3, 4];
export const DECK_POINTS = 16;
// The enemies' decks keep to the same points; only the bosses of the last battle may spend a few more, or the Count
// could not hold its poisons, its coins and its mould together (js/enemies.js; a test checks both limits).
export const BOSS_POINTS = 22;
// A deck's power (the sum of its cards' statistics) takes a rarity's colour: from this power on, the next one up.
// With 16 points the strongest deck of 8 is worth 56, so the tiers go by 10 from the power of a deck of 8 good Commons
// (16, green): green 16, blue 26, purple 36, gold 46. The enemies go from 14 to 45 and the bosses from 42 to 52.
export const POWER_TIERS = [16, 26, 36, 46];
export const DECK_BAR_STEP = 5;     // the bars on a deck's tab: a step for this many points of a statistic, five at most
export const DECK_NAME_MAX = 14;    // characters in a deck name (it must fit on the small deck card)
export const BATTLE_PACKS = 1;      // extra packs for the first win of each battle, and for the daily boss
// The rules of the battles against the computer, "Mano di 3" (hand.js, docs/variante-mano.md).
export const HAND_TURNS = 20;       // after this many turns the side with more cards (deck and hand) wins
export const HAND_SIZE = 3;         // cards in hand

// ---- Catalysts (catalysts.js; docs/catalizzatori.md) ----
// The switch: on since the reset of the collection (reset.js). While it is false nothing of the catalysts can be seen,
// bought or played: battles, saves and the QR between two phones are as if they did not exist.
export const CATALYSTS_ON = true;
export const CATALYST_SLOTS = 3;    // catalysts in a deck
// What each costs, in the dust of its collection: by how hard it is to understand, not by how strong it is.
export const CATALYST_PRICES = {
  inalazione: 50, combustione: 50, bioaccumulo: 100, filtro: 150, soglia: 100, latenza: 150, reazione: 150, miscela: 200, residuo: 200,
  emivita: 100, equilibrio: 150, respiro: 100, saturazione: 150, assuefazione: 200, ormesi: 150,
};
// Their numbers, tuned with tools/sim-catalysts.mjs (which has its own copy: a test compares the two). Changing one
// changes the game between two phones: raise PROTO in pvp.js too.
export const CATALYST_NUM = {
  combustione: 5,   // the first turns with +1
  bioaccumulo: 5,   // the last turns with +1 (and the tie-break)
  soglia: 3,        // what a 1 or a 2 is worth in attack
  reazione: 2,      // turns won in a row before the +1
  emivita: 12,      // turns of the game, instead of HAND_TURNS
  saturazione: 4,   // the most that cancer is worth
  assuefazione: 2,  // attacks in a row with the same statistic, each side its own
};

// ---- The run, "Spedizione" (run.js, relics.js; docs/idea-roguelike.md): a prototype ----
// Tuned with tools/sim-run.mjs: who chooses well must finish about one run in five, and lose mostly to the bosses.
export const RUN = {
  gate: 'admin',      // only who has a deck with this name sees its button (ui/duel.js); '' = everybody
  deck: 5,            // cards in the deck, always
  // The rooms of a floor, and the fire kept for its end. The chief comes out from the choice number eliteFrom on.
  pool: { fight: 4, elite: 1, fire: 1, chest: 1, shop: 1 }, eliteFrom: 4,
  offer: 3,           // cards, or catalysts, to choose from
  // The force of the enemies' decks (the sum of the statistics of their cards, as shown on the rooms): of the normal ones from the first to
  // the last choice of the floor, give or take `spread`; powers: how many they have; more: those of a boss beside its own.
  floors: [
    { fight: { force: [7, 13], powers: 0 }, elite: { force: 14, powers: 0 }, boss: { force: 21, more: 0 } },
    { fight: { force: [20, 29], powers: 0 }, elite: { force: 23, powers: 1 }, boss: { force: 42, more: 1 } },
    { fight: { force: [31, 40], powers: 1 }, elite: { force: 40, powers: 2 }, boss: { force: 46, more: 1 } },
  ],
  spread: 0.1,
  coins: { fight: 6, elite: 15, chest: 20, boss: 25 },
  cardPrice: [10, 20, 35, 50, 70], catPrice: [30, 45, 65, 90], // by rarity
  catOdds: [0.50, 0.32, 0.14, 0.04],                           // of a catalyst's rarity; the Legendary ones only from the bosses
  // The ascensions: the first is the normal run, each of the others adds one of these, in this order.
  debuffs: ['caro', 'ferita', 'agguato', 'rabbia'],
  dear: 1.5,          // 'caro': the merchant's prices, this many times
  packs: 1,           // extra packs the first time an ascension is beaten
};

// ---- Average pill colour (ui/tracker.js) ----
// [highest average, rarity index whose colour it takes], from the lowest; null = any higher average. The limits must
// be among those of WEEK_BONUS: each row of the Sunday table has one colour.
export const BASE_TIERS = [[0, 4], [3, 3], [10, 2], [20, 1], [null, 0]];

// ---- Savings with a starting average of 0 (stats.savings) ----
// Who starts at 0 has no spending to compare with: the savings are a simulation of this many a day
// (the user can change it from the "?" of the savings card, cfg.sim).
export const SIM_CIGS = 10;
export const SIM_MIN = 0;           // lowest number accepted for the simulation (0: savings stay at 0)
export const SIM_MAX = 99;          // highest number accepted for the simulation

// ---- Settings (store.js, ui/settings.js) ----
export const MAX_BASE = 99;         // highest daily average: in the settings and with the Sunday "up"
export const MAX_PER_PACK = 999;    // most cigarettes in a pack
// Defaults of the settings (price of a pack, cigarettes in a pack, daily average, "count from" date, currency:
// one of CURRENCIES in util.js; the first run proposes the phone's).
export const DEFAULT_CFG = { price: 6, perPack: 20, base: 15, start: '', currency: 'eur' };
