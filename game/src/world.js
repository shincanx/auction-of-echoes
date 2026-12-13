// The haunted auction house: salons, vaults, rival bidders, the Auctioneer.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Intent kinds: attack, multi, block, buff, curse, steal, summon.
// bid = Resolve price to OUTBID (negate / steal) that intent this turn.
export const ENEMIES = {
  usher: { name: "Pale Usher", glyph: "♟", hue: 220, hp: 34, tier: 1,
    trait: "Shows you to a seat you did not choose.",
    moves: [
      { kind: "attack", n: 7, bid: 1, label: "Cane Strike 7" },
      { kind: "attack", n: 5, hits: 2, bid: 1, label: "Shush! 5×2" },
      { kind: "block", n: 8, bid: 1, label: "Velvet Guard 8" },
    ] },
  widow: { name: "Widow in Velvet", glyph: "♛", hue: 320, hp: 42, tier: 1,
    trait: "Bids only on memories of husbands.",
    moves: [
      { kind: "attack", n: 9, bid: 1, label: "Black Fan 9" },
      { kind: "curse", n: 1, bid: 2, label: "Slips you a Regret" },
      { kind: "buff", n: 2, bid: 1, label: "Mourning Rage +2" },
    ] },
  wraith: { name: "Ledger Wraith", glyph: "♜", hue: 160, hp: 38, tier: 1,
    trait: "Every debt it reads aloud comes due.",
    moves: [
      { kind: "attack", n: 6, hits: 2, bid: 1, label: "Ink Lash 6×2" },
      { kind: "steal", n: 20, bid: 1, label: "Collects 20 Sovereigns" },
      { kind: "attack", n: 11, bid: 2, label: "Final Entry 11" },
    ] },
  hound: { name: "Gilt Hound", glyph: "♞", hue: 45, hp: 30, tier: 1,
    trait: "Guard dog of the vault. Mostly teeth, partly gold.",
    moves: [
      { kind: "attack", n: 8, bid: 1, label: "Gilded Bite 8" },
      { kind: "attack", n: 4, hits: 3, bid: 2, label: "Frenzy 4×3" },
      { kind: "buff", n: 3, bid: 1, label: "Hackles Rise +3" },
    ] },
  collector: { name: "The Collector", glyph: "♝", hue: 275, hp: 55, tier: 2,
    trait: "Pays top price for other people's childhoods.",
    moves: [
      { kind: "attack", n: 12, bid: 2, label: "Appraisal 12" },
      { kind: "block", n: 14, bid: 1, label: "Glass Case 14" },
      { kind: "curse", n: 1, bid: 2, label: "Catalogues a Regret" },
      { kind: "attack", n: 7, hits: 2, bid: 2, label: "Hammerfall 7×2" },
    ] },
  twins: { name: "Porcelain Twins", glyph: "♚", hue: 200, hp: 48, tier: 2,
    trait: "They finish each other's bids.",
    moves: [
      { kind: "attack", n: 6, hits: 2, bid: 1, label: "Twin Fans 6×2" },
      { kind: "buff", n: 2, bid: 1, label: "Harmonise +2" },
      { kind: "attack", n: 14, bid: 2, label: "Unison 14" },
    ] },
  rival: { name: "Silas Vane, Rival Bidder", glyph: "⚖", hue: 15, hp: 78, tier: 3, elite: true,
    trait: "ELITE — Outbids your Block: steals 5 Block at end of your turn.",
    moves: [
      { kind: "attack", n: 11, bid: 2, label: "Raised Paddle 11" },
      { kind: "steal", n: 30, bid: 1, label: "Buys your purse — 30" },
      { kind: "attack", n: 6, hits: 3, bid: 2, label: "Bidding War 6×3" },
      { kind: "block", n: 16, bid: 1, label: "Smug Reserve 16" },
    ] },
  madame: { name: "Madame Aurelia", glyph: "❦", hue: 335, hp: 72, tier: 3, elite: true,
    trait: "ELITE — Her bids rise: +1 Strength every turn you don't outbid her.",
    moves: [
      { kind: "attack", n: 13, bid: 2, label: "Diamond Glare 13" },
      { kind: "curse", n: 1, bid: 2, label: "Sells you a Regret" },
      { kind: "attack", n: 8, hits: 2, bid: 2, label: "Champagne Sabre 8×2" },
      { kind: "buff", n: 3, bid: 1, label: "Encore +3" },
    ] },
  auctioneer: { name: "THE AUCTIONEER", glyph: "🔨", hue: 48, hp: 150, tier: 4, boss: true,
    trait: "BOSS — Lot No. 1 tonight: your own name. Outbid him or lose it.",
    moves: [
      { kind: "attack", n: 14, bid: 2, label: "Going Once… 14" },
      { kind: "curse", n: 1, bid: 2, label: "Sells a piece of your name" },
      { kind: "attack", n: 9, hits: 2, bid: 2, label: "Going Twice… 9×2" },
      { kind: "summon", n: 1, bid: 2, label: "Calls a Rival Bidder" },
      { kind: "attack", n: 20, bid: 3, label: "SOLD! Final Hammer 20" },
      { kind: "block", n: 20, bid: 1, label: "Reserve Price 20" },
    ] },
};

export const NODE_META = {
  battle: { glyph: "⚔", label: "Salon Battle", cls: "battle" },
  elite: { glyph: "⚖", label: "Rival Bidder (Elite)", cls: "elite" },
  rest: { glyph: "🕯", label: "Candlelit Rest", cls: "rest" },
  shop: { glyph: "💰", label: "Lot Broker (Shop)", cls: "shop" },
  event: { glyph: "?", label: "Whispered Offer", cls: "event" },
  treasure: { glyph: "🎁", label: "Sealed Vault", cls: "treasure" },
  boss: { glyph: "🔨", label: "THE AUCTIONEER", cls: "boss" },
  start: { glyph: "✦", label: "Entrance Hall", cls: "start" },
};

const FLOOR_PLAN = [
  ["battle", "battle", "battle"],
  ["battle", "event", "battle"],
  ["shop", "battle", "rest"],
  ["battle", "elite", "battle"],
  ["event", "battle", "treasure"],
  ["rest", "battle", "elite"],
  ["battle", "shop", "battle"],
  ["elite", "rest", "battle"],
  ["rest", "rest", "rest"],
];

export function buildMap(rng) {
  const rows = FLOOR_PLAN.map((types, r) =>
    shuffle(rng, types).map((type, c) => ({
      id: `n${r}-${c}`, row: r, col: c, type, done: false, next: [],
    })));
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const targets = rows[r + 1].filter((t) => Math.abs(t.col - node.col) <= 1);
      node.next = targets.map((t) => t.id);
    }
  }
  const boss = { id: "boss", row: rows.length, col: 1, type: "boss", done: false, next: [] };
  for (const node of rows[rows.length - 1]) node.next = ["boss"];
  return { rows, boss, current: null, visited: [] };
}

export function encounterFor(rng, type, row) {
  const tier1 = ["usher", "widow", "wraith", "hound"];
  const tier2 = ["collector", "twins", "widow", "wraith"];
  if (type === "boss") return ["auctioneer"];
  if (type === "elite") return [rng() < 0.5 ? "rival" : "madame"];
  if (row <= 1) return [tier1[Math.floor(rng() * tier1.length)]];
  if (row <= 3) return shuffle(rng, tier1).slice(0, 2);
  const pool = row >= 6 ? tier2 : [...tier1, ...tier2];
  return shuffle(rng, pool).slice(0, rng() < 0.45 ? 2 : 2);
}

export const EVENTS = [
  { title: "A Voice in the Walls", glyph: "👁",
    body: "“Psst. I remember your mother's laugh. Fifty sovereigns and it's yours again.” The wall has no mouth. The laugh, somehow, is real.",
    choices: [
      { label: "Pay 50 Sovereigns — heal 14", needGold: 50, fx: { gold: -50, heal: 14 } },
      { label: "Refuse — gain a random card", fx: { card: 1 } },
      { label: "Leave quietly", fx: {} },
    ] },
  { title: "The Unlabelled Lot", glyph: "🎁",
    body: "A velvet box with no number, no reserve. Inside: a warm, ticking memory that isn't yours. Taking it feels like stealing. It also feels wonderful.",
    choices: [
      { label: "Take it — gain a Relic, lose 6 HP", fx: { relic: 1, hp: -6 } },
      { label: "Sell it on — gain 60 Sovereigns", fx: { gold: 60 } },
      { label: "Walk away", fx: {} },
    ] },
  { title: "Mirror Gallery", glyph: "🪞",
    body: "Every mirror shows you mid-bid, a half-second ahead. One reflection winks and mouths: forget something, and I'll carry it for you.",
    choices: [
      { label: "Forget a random card — gain 8 Max HP", fx: { removeRandom: 1, maxhp: 8 } },
      { label: "Study yourself — upgrade a random card", fx: { upgradeRandom: 1 } },
      { label: "Cover the mirrors", fx: { heal: 5 } },
    ] },
];
