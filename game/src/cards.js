// Auction of Echoes — every card is a remembered moment, priced in Resolve.
// Card fields: cost (Resolve), kind, rarity, art (glyph + hue), text, fx.
// fx verbs are resolved by combat.js: dmg, block, draw, energy, echo,
// forget (choose a card in hand to exhaust), weaken, vuln, heal, gold,
// strength, retainBlock, allDmg, hits, selfForget, bidDiscount.

export const CARDS = {
  recollection: { name: "Sharp Recollection", cost: 1, kind: "Attack", rarity: "starter", glyph: "✦", hue: 42,
    text: "Deal 6 damage.", fx: { dmg: 6 }, up: { dmg: 9 } },
  breath: { name: "Held Breath", cost: 1, kind: "Skill", rarity: "starter", glyph: "◐", hue: 210,
    text: "Gain 5 Block.", fx: { block: 5 }, up: { block: 8 } },
  laughter: { name: "Echo of Laughter", cost: 1, kind: "Echo", rarity: "starter", glyph: "♫", hue: 160,
    text: "Echo: replay the last card you played.", fx: { echo: 1 } },
  letgo: { name: "Let It Go", cost: 0, kind: "Forget", rarity: "starter", glyph: "🕊", hue: 280,
    text: "Forget a card in hand. Gain 1 Resolve, draw 1.", fx: { forget: 1, energy: 1, draw: 1 } },
  firstdance: { name: "The First Dance", cost: 1, kind: "Attack", rarity: "common", glyph: "♪", hue: 330,
    text: "Deal 4 damage twice.", fx: { dmg: 4, hits: 2 }, up: { dmg: 5, hits: 2 } },
  letter: { name: "Unsent Letter", cost: 1, kind: "Skill", rarity: "common", glyph: "✉", hue: 35,
    text: "Gain 4 Block. Draw 1.", fx: { block: 4, draw: 1 }, up: { block: 7, draw: 1 } },
  summer: { name: "Last Summer", cost: 2, kind: "Attack", rarity: "common", glyph: "☀", hue: 45,
    text: "Deal 13 damage.", fx: { dmg: 13 }, up: { dmg: 17 } },
  lullaby: { name: "Mother's Lullaby", cost: 1, kind: "Skill", rarity: "common", glyph: "☾", hue: 240,
    text: "Gain 7 Block. Heal 2.", fx: { block: 7, heal: 2 }, up: { block: 10, heal: 3 } },
  wager: { name: "A Reckless Wager", cost: 0, kind: "Skill", rarity: "common", glyph: "⚄", hue: 0,
    text: "Gain 2 Resolve. Forget this card.", fx: { energy: 2, selfForget: 1 } },
  whisper: { name: "Whispered Name", cost: 1, kind: "Skill", rarity: "common", glyph: "❧", hue: 190,
    text: "Apply 2 Weak and 1 Vulnerable.", fx: { weaken: 2, vuln: 1 }, up: { weaken: 3, vuln: 2 } },
  portrait: { name: "Her Portrait", cost: 1, kind: "Echo", rarity: "common", glyph: "▣", hue: 300,
    text: "Echo: replay your last card. Gain 3 Block.", fx: { echo: 1, block: 3 }, up: { echo: 1, block: 6 } },
  bonfire: { name: "Bonfire Night", cost: 2, kind: "Attack", rarity: "uncommon", glyph: "♨", hue: 18,
    text: "Deal 8 damage to ALL bidders.", fx: { allDmg: 8 }, up: { allDmg: 11 } },
  amnesia: { name: "Sweet Amnesia", cost: 1, kind: "Forget", rarity: "uncommon", glyph: "❀", hue: 275,
    text: "Forget a card in hand. Draw 2, gain 1 Resolve.", fx: { forget: 1, draw: 2, energy: 1 } },
  inheritance: { name: "The Inheritance", cost: 1, kind: "Skill", rarity: "uncommon", glyph: "⚜", hue: 48,
    text: "Gain 25 Sovereigns. Gain 6 Block.", fx: { gold: 25, block: 6 }, up: { gold: 40, block: 9 } },
  vow: { name: "A Broken Vow", cost: 2, kind: "Attack", rarity: "uncommon", glyph: "⚔", hue: 355,
    text: "Deal 10 damage. If it Echoes, deal 10 again.", fx: { dmg: 10, echoBonus: 10 }, up: { dmg: 13, echoBonus: 13 } },
  mirror: { name: "Mirror, Mirror", cost: 0, kind: "Echo", rarity: "uncommon", glyph: "◍", hue: 185,
    text: "Echo: replay your last card. Forget this card.", fx: { echo: 1, selfForget: 1 } },
  funeral: { name: "Rain at the Funeral", cost: 2, kind: "Skill", rarity: "uncommon", glyph: "☂", hue: 220,
    text: "Gain 12 Block. Apply 1 Weak to all.", fx: { block: 12, weakenAll: 1 }, up: { block: 16, weakenAll: 2 } },
  childhood: { name: "Childhood Home", cost: 2, kind: "Power", rarity: "uncommon", glyph: "⌂", hue: 95,
    text: "Power: at turn start, gain 4 Block.", fx: { powerBlock: 4 } },
  temper: { name: "Father's Temper", cost: 1, kind: "Power", rarity: "uncommon", glyph: "♞", hue: 8,
    text: "Power: your Attacks deal +2 damage.", fx: { strength: 2 } },
  auctionfever: { name: "Auction Fever", cost: 1, kind: "Power", rarity: "rare", glyph: "🔨", hue: 40,
    text: "Power: Outbidding costs 1 less Resolve.", fx: { bidDiscount: 1 } },
  grandlot: { name: "Lot No. 9 — Your Youth", cost: 3, kind: "Attack", rarity: "rare", glyph: "★", hue: 50,
    text: "Deal 24 damage. Forget this card.", fx: { dmg: 24, selfForget: 1 }, up: { dmg: 32, selfForget: 1 } },
  requiem: { name: "Requiem in Gold", cost: 2, kind: "Echo", rarity: "rare", glyph: "𝄞", hue: 46,
    text: "Echo twice: replay your last card two times.", fx: { echo: 2 } },
  blankpage: { name: "The Blank Page", cost: 0, kind: "Forget", rarity: "rare", glyph: "▭", hue: 0,
    text: "Forget up to 2 cards in hand. Draw that many +1.", fx: { forget: 2, drawPerForget: 1, draw: 1 } },
  keepsake: { name: "Ivory Keepsake", cost: 1, kind: "Skill", rarity: "rare", glyph: "♜", hue: 44,
    text: "Gain 9 Block. Your Block is kept next turn.", fx: { block: 9, retainBlock: 1 }, up: { block: 13, retainBlock: 1 } },
  confession: { name: "Midnight Confession", cost: 2, kind: "Attack", rarity: "rare", glyph: "✝", hue: 265,
    text: "Deal 7 damage. Steal its intent for free.", fx: { dmg: 7, freeOutbid: 1 }, up: { dmg: 10, freeOutbid: 1 } },
  nameless: { name: "Nameless", cost: 1, kind: "Curse", rarity: "curse", glyph: "?", hue: 0,
    text: "Unplayable. The Auctioneer holds your name.", fx: {}, unplayable: true },
  regret: { name: "Regret", cost: 1, kind: "Curse", rarity: "curse", glyph: "✗", hue: 0,
    text: "Unplayable. Lose 1 Resolve if held at turn end.", fx: {}, unplayable: true },
};

export const STARTER_DECK = [
  "recollection", "recollection", "recollection", "recollection",
  "breath", "breath", "breath", "breath", "laughter", "letgo",
];

export const DRAFT_POOL = Object.keys(CARDS).filter(
  (id) => !["starter", "curse"].includes(CARDS[id].rarity));

export const RELICS = {
  gavel: { name: "Ivory Gavel", glyph: "🔨", text: "Outbidding costs 1 less Resolve." },
  ledger: { name: "Ledger of Names", glyph: "📖", text: "Whenever you Forget a card, draw 1." },
  rope: { name: "Velvet Rope", glyph: "🎗", text: "Start each combat with 8 Block." },
  candle: { name: "Candle Stub", glyph: "🕯", text: "Heal 6 after defeating an Elite." },
  compact: { name: "Mirror Compact", glyph: "🪞", text: "Your first Echo each combat replays twice." },
  key: { name: "Brass Key", glyph: "🗝", text: "Shop prices are 30% lower." },
  ring: { name: "Signet Ring", glyph: "💍", text: "Gain 1 extra Resolve on turn 1 of combat." },
  mask: { name: "Porcelain Mask", glyph: "🎭", text: "Start each combat: all bidders gain 1 Weak." },
};

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.up || !base.up) return base;
  return { ...base, name: base.name + "+", fx: base.up,
    text: base.text.replace(/\d+/g, (n) => String(Math.ceil(+n * 1.35))) };
}

export function rarityWeight(rarity) {
  return rarity === "rare" ? 1 : rarity === "uncommon" ? 3 : 6;
}
