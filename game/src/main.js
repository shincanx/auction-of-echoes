// Auction of Echoes — run orchestration, input, and screenshot scenes.
import { CARDS, DRAFT_POOL, RELICS, STARTER_DECK, cardDef, rarityWeight } from "./cards.js";
import { EVENTS, buildMap, encounterFor, makeRng, shuffle } from "./world.js";
import { endTurn, nextUid, outbid, playCard, say, startCombat } from "./combat.js";
import {
  choiceHtml, combatHtml, deckOverlayHtml, draftHtml, endHtml, hudHtml,
  mapHtml, shopHtml, titleHtml,
} from "./render.js";
import { isMuted, setMuted, sfx } from "./audio.js";

const screenEl = document.getElementById("screen");
const hudEl = document.getElementById("hud");
const overlayEl = document.getElementById("overlay");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

let run = null;
let screen = "title";
let combat = null;
let ui = { forgetting: null };
let pending = null; // draft / choice / shop payloads
let deckPickMode = null;
let shownFloaters = new Set();

function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, hp: 72, maxhp: 72, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false, uid: nextUid() })),
    relics: [], map: buildMap(rng), floorLabel: "Entrance",
    stats: { kills: 0, outbids: 0, echoes: 0, forgotten: 0, cardsPlayed: 0 },
  };
}

function reachableNodes() {
  if (!run.map.current) return new Set(run.map.rows[0].map((n) => n.id));
  const cur = findNode(run.map.current);
  return new Set(cur ? cur.next : []);
}
function findNode(id) {
  return [...run.map.rows.flat(), run.map.boss].find((n) => n.id === id);
}

function render() {
  hudEl.innerHTML = hudHtml(run, isMuted());
  overlayEl.innerHTML = "";
  if (screen === "title") screenEl.innerHTML = titleHtml();
  else if (screen === "map") screenEl.innerHTML = mapHtml(run, reachableNodes());
  else if (screen === "combat") screenEl.innerHTML = combatHtml(run, combat, ui);
  else if (screen === "draft")
    screenEl.innerHTML = draftHtml(run, pending.offer, pending.gold, pending.relicId);
  else if (screen === "choice")
    screenEl.innerHTML = choiceHtml(pending.title, pending.glyph, pending.body, pending.choices);
  else if (screen === "shop") screenEl.innerHTML = shopHtml(run, pending.stock);
  else if (screen === "end") screenEl.innerHTML = endHtml(run, pending.won);
  if (screen === "combat") injectFloaters();
}

function injectFloaters() {
  for (const f of combat.floaters) {
    if (shownFloaters.has(f.id) && !SHOT) continue;
    shownFloaters.add(f.id);
    const anchor = f.target === "player"
      ? screenEl.querySelector('[data-anchor="player"]')
      : screenEl.querySelector(`[data-anchor="enemy-${f.target}"]`);
    if (!anchor) continue;
    const el = document.createElement("div");
    el.className = `floater ${f.cls}`;
    el.textContent = f.text;
    el.style.left = "50%";
    el.style.top = f.target === "player" ? "2%" : "7%";
    if (SHOT) el.style.animation = "none";
    anchor.appendChild(el);
    if (!SHOT) setTimeout(() => el.remove(), 1600);
  }
}

function randomCardId() {
  const weighted = [];
  for (const id of DRAFT_POOL)
    for (let i = 0; i < rarityWeight(CARDS[id].rarity); i++) weighted.push(id);
  return weighted[Math.floor(run.rng() * weighted.length)];
}
function draftOffer() {
  const offer = new Set();
  while (offer.size < 3) offer.add(randomCardId());
  return [...offer];
}
function randomRelic() {
  const left = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return left.length ? left[Math.floor(run.rng() * left.length)] : null;
}
function gainRelic(id) {
  if (id && !run.relics.includes(id)) run.relics.push(id);
}

function enterNode(node) {
  run.map.current = node.id;
  node.done = true;
  run.floorLabel = node.type === "boss" ? "Final Lot" : `${node.row + 1} / 9`;
  ui.forgetting = null;
  if (["battle", "elite", "boss"].includes(node.type)) {
    combat = startCombat(run, encounterFor(run.rng, node.type, node.row), node.type, node.row);
    shownFloaters = new Set();
    screen = "combat";
    sfx.gavel();
  } else if (node.type === "rest") {
    pending = {
      title: "Candlelit Rest", glyph: "🕯",
      body: "A side parlour, one candle, no bidders. The house, for once, lets you breathe — or sharpen a memory by its light.",
      choices: [
        { glyph: "❤", label: `<b>Rest</b> — heal ${Math.round(run.maxhp * 0.3)} HP`, fx: "heal" },
        { glyph: "✦", label: "<b>Rehearse</b> — upgrade a card in your deck", fx: "upgrade" },
        { glyph: "🕊", label: "<b>Confess</b> — forget (remove) a card forever", fx: "remove" },
      ],
    };
    screen = "choice";
  } else if (node.type === "shop") {
    pending = { stock: {
      cards: draftOffer().map((id) => ({
        id, sold: false,
        price: CARDS[id].rarity === "rare" ? 165 : CARDS[id].rarity === "uncommon" ? 95 : 55,
      })),
      relic: randomRelic(), relicSold: false,
    } };
    screen = "shop";
  } else if (node.type === "treasure") {
    const relicId = randomRelic();
    pending = {
      title: "Sealed Vault", glyph: "🎁",
      body: relicId
        ? `Inside, on black velvet: the ${RELICS[relicId].glyph} ${RELICS[relicId].name}. ${RELICS[relicId].text}`
        : "Inside: a tidy stack of sovereigns, still warm.",
      choices: [
        { glyph: "🎁", label: relicId ? `<b>Take the ${RELICS[relicId].name}</b>` : "<b>Take 90 Sovereigns</b>", fx: "treasure", relicId },
        { glyph: "🪙", label: "<b>Sell the contents</b> — gain 90 Sovereigns", fx: "gold90" },
      ],
    };
    screen = "choice";
  } else {
    const ev = EVENTS[Math.floor(run.rng() * EVENTS.length)];
    pending = {
      title: ev.title, glyph: ev.glyph, body: ev.body,
      choices: ev.choices.map((c) => ({
        label: c.label, fx: "event", eventFx: c.fx,
        disabled: c.needGold && run.gold < c.needGold,
      })),
    };
    screen = "choice";
  }
  render();
}

function afterCombat() {
  if (!combat.won) {
    pending = { won: false };
    screen = "end";
    sfx.lose();
    return render();
  }
  if (combat.nodeType === "boss") {
    pending = { won: true };
    screen = "end";
    sfx.win();
    return render();
  }
  const gold = combat.nodeType === "elite" ? 85 : 38 + Math.floor(run.rng() * 22);
  run.gold += gold;
  let relicId = null;
  if (combat.nodeType === "elite") {
    relicId = randomRelic();
    gainRelic(relicId);
    if (run.relics.includes("candle")) run.hp = Math.min(run.maxhp, run.hp + 6);
  }
  pending = { offer: draftOffer(), gold, relicId };
  screen = "draft";
  sfx.coin();
  render();
}

function applyEventFx(fx) {
  if (!fx) return;
  if (fx.gold) run.gold = Math.max(0, run.gold + fx.gold);
  if (fx.heal) run.hp = Math.min(run.maxhp, run.hp + fx.heal);
  if (fx.hp) run.hp = Math.max(1, run.hp + fx.hp);
  if (fx.maxhp) { run.maxhp += fx.maxhp; run.hp += fx.maxhp; }
  if (fx.card) run.deck.push({ id: randomCardId(), up: false, uid: nextUid() });
  if (fx.relic) gainRelic(randomRelic());
  if (fx.removeRandom && run.deck.length > 5)
    run.deck.splice(Math.floor(run.rng() * run.deck.length), 1);
  if (fx.upgradeRandom) {
    const cands = run.deck.filter((c) => !c.up && CARDS[c.id].up);
    if (cands.length) cands[Math.floor(run.rng() * cands.length)].up = true;
  }
}

function tryPlayCard(handIdx) {
  const inst = combat.hand[handIdx];
  if (!inst) return;
  if (ui.forgetting) {
    if (inst.uid === ui.forgetting.fromUid) return;
    if (!ui.forgetting.picked.includes(inst.uid)) ui.forgetting.picked.push(inst.uid);
    const candidatesLeft = combat.hand.length - 1 - ui.forgetting.picked.length;
    if (ui.forgetting.picked.length >= ui.forgetting.need || candidatesLeft <= 0) {
      const fromIdx = combat.hand.findIndex((c) => c.uid === ui.forgetting.fromUid);
      const picked = ui.forgetting.picked;
      ui.forgetting = null;
      playCard(run, combat, fromIdx, combat.selected, picked);
      sfx.forget();
      if (combat.over) return afterCombat();
    }
    return render();
  }
  const def = cardDef(inst);
  if (def.fx.forget && combat.hand.length > 1 && combat.energy >= def.cost) {
    ui.forgetting = { fromUid: inst.uid, need: def.fx.forget, picked: [] };
    return render();
  }
  const before = combat.enemies.map((e) => e.hp).join(",");
  if (playCard(run, combat, handIdx, combat.selected)) {
    if (def.kind === "Echo") sfx.echo();
    else if (def.kind === "Attack") sfx.hit();
    else if (def.kind === "Forget") sfx.forget();
    else sfx.card();
    if (combat.enemies.map((e) => e.hp).join(",") !== before) sfx.hit();
  }
  if (combat.over) return afterCombat();
  render();
}

function openDeck(mode, title) {
  deckPickMode = mode;
  overlayEl.innerHTML = deckOverlayHtml(run, mode, title);
}

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  if (action === "start" || action === "restart") {
    run = newRun((Math.random() * 1e9) | 0);
    screen = "map";
    sfx.gavel();
    render();
  } else if (action === "mute") {
    setMuted(!isMuted());
    render();
  } else if (action === "deck") {
    openDeck(null, "Your Deck — every memory you carry");
  } else if (action === "close-overlay") {
    overlayEl.innerHTML = "";
    deckPickMode = null;
  } else if (action === "deck-pick") {
    const idx = +el.dataset.idx;
    const card = run.deck[idx];
    if (deckPickMode === "upgrade") {
      if (card.up || !CARDS[card.id].up || CARDS[card.id].kind === "Curse") return;
      card.up = true;
      sfx.coin();
    } else if (deckPickMode === "remove") {
      run.deck.splice(idx, 1);
      sfx.forget();
    } else if (deckPickMode === "shop-remove") {
      run.deck.splice(idx, 1);
      run.gold -= Math.round(75 * (run.relics.includes("key") ? 0.7 : 1));
      sfx.forget();
    }
    deckPickMode = null;
    overlayEl.innerHTML = "";
    if (screen === "choice") screen = "map";
    render();
  } else if (action === "node") {
    const node = findNode(el.dataset.id);
    if (node && reachableNodes().has(node.id)) enterNode(node);
  } else if (action === "target") {
    const idx = +el.dataset.idx;
    if (combat.enemies[idx]?.hp > 0) { combat.selected = idx; render(); }
  } else if (action === "card") {
    tryPlayCard(+el.dataset.idx);
  } else if (action === "cancel-forget") {
    ui.forgetting = null;
    render();
  } else if (action === "outbid") {
    if (outbid(run, combat, +el.dataset.idx)) sfx.gavel();
    if (combat.over) return afterCombat();
    render();
  } else if (action === "end-turn") {
    ui.forgetting = null;
    endTurn(run, combat);
    sfx.gavel();
    if (combat.over) return afterCombat();
    render();
  } else if (action === "draft") {
    run.deck.push({ id: el.dataset.id, up: false, uid: nextUid() });
    sfx.coin();
    screen = "map";
    render();
  } else if (action === "skip-draft") {
    screen = "map";
    render();
  } else if (action === "choice") {
    const choice = pending.choices[+el.dataset.idx];
    if (!choice || choice.disabled) return;
    if (choice.fx === "heal") run.hp = Math.min(run.maxhp, run.hp + Math.round(run.maxhp * 0.3));
    else if (choice.fx === "gold90") run.gold += 90;
    else if (choice.fx === "treasure") {
      if (choice.relicId) gainRelic(choice.relicId); else run.gold += 90;
    } else if (choice.fx === "event") applyEventFx(choice.eventFx);
    else if (choice.fx === "upgrade") return openDeck("upgrade", "Rehearse — choose a card to upgrade");
    else if (choice.fx === "remove") return openDeck("remove", "Confess — choose a card to forget forever");
    sfx.coin();
    screen = "map";
    render();
  } else if (action === "buy-card") {
    const item = pending.stock.cards[+el.dataset.idx];
    const price = Math.round(item.price * (run.relics.includes("key") ? 0.7 : 1));
    if (item.sold || run.gold < price) return;
    run.gold -= price;
    item.sold = true;
    run.deck.push({ id: item.id, up: false, uid: nextUid() });
    sfx.coin();
    render();
  } else if (action === "buy-relic") {
    const price = Math.round(150 * (run.relics.includes("key") ? 0.7 : 1));
    if (pending.stock.relicSold || run.gold < price) return;
    run.gold -= price;
    pending.stock.relicSold = true;
    gainRelic(pending.stock.relic);
    sfx.coin();
    render();
  } else if (action === "remove-card") {
    openDeck("shop-remove", "Forget a card from your deck — 🪙 75");
  } else if (action === "leave") {
    screen = "map";
    render();
  }
});

document.addEventListener("keydown", (ev) => {
  if (screen !== "combat") return;
  if (ev.key >= "1" && ev.key <= "9") tryPlayCard(+ev.key - 1);
  else if (ev.key === "e" || ev.key === "E" || ev.key === " ") {
    ev.preventDefault();
    ui.forgetting = null;
    endTurn(run, combat);
    if (combat.over) return afterCombat();
    render();
  } else if (ev.key === "Escape") {
    ui.forgetting = null;
    overlayEl.innerHTML = "";
    render();
  }
});

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  document.getElementById("stage").style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

// ---- Screenshot scenes: real game states, staged deterministically. ----
function richRun() {
  const r = newRun(20261213);
  r.hp = 54; r.gold = 187; r.floorLabel = "5 / 9";
  r.relics = ["gavel", "ledger", "rope", "compact"];
  r.deck = ["recollection", "recollection", "breath", "breath", "laughter", "letgo",
    "firstdance", "summer", "portrait", "amnesia", "bonfire", "vow", "keepsake", "requiem"]
    .map((id, i) => ({ id, up: i === 7, uid: nextUid() }));
  r.stats = { kills: 9, outbids: 7, echoes: 5, forgotten: 4, cardsPlayed: 41 };
  return r;
}
function stageCombat(enemyIds, nodeType, row, handIds, tweak) {
  combat = startCombat(run, enemyIds, nodeType, row);
  combat.turn = 3;
  combat.energy = 3;
  combat.playerBlock = 11;
  combat.hand = handIds.map((id) => ({ id, up: id === "summer", uid: nextUid() }));
  combat.lastPlayed = { id: "summer", up: true, uid: nextUid() };
  combat.discard = [{ id: "breath", up: false, uid: nextUid() }, { id: "recollection", up: false, uid: nextUid() }];
  tweak(combat);
  screen = "combat";
}

run = SHOT ? richRun() : newRun(7);
if (SHOT === "combat") {
  stageCombat(["collector", "widow"], "battle", 4,
    ["summer", "portrait", "amnesia", "keepsake", "firstdance"], (c) => {
      c.enemies[0].hp = 31; c.enemies[0].intent = { kind: "attack", n: 12, bid: 2, label: "Appraisal 12" };
      c.enemies[1].hp = 26; c.enemies[1].weak = 1;
      c.enemies[1].intent = { kind: "buff", n: 2, bid: 2, label: "Mourning Rage +2" };
      c.log = [
        "♫ Echo replays Last Summer+ for 17!",
        "⚖ You outbid the Widow and STEAL her +2 Strength!",
        "🕊 Forgotten: Held Breath dissolves into gold dust.",
        "The Collector raises his paddle: Appraisal 12.",
      ];
      c.floaters = [
        { id: nextUid(), target: 0, text: "-17", cls: "dmg" },
        { id: nextUid(), target: "player", text: "ECHO: Last Summer+", cls: "echo" },
      ];
    });
} else if (SHOT === "map") {
  run.floorLabel = "4 / 9";
  const rows = run.map.rows;
  rows[0][1].done = true; rows[1][1].done = true; rows[2][0].done = true;
  rows[3][1].done = true;
  run.map.current = rows[3][1].id;
  screen = "map";
} else if (SHOT === "draft") {
  pending = { offer: ["requiem", "grandlot", "amnesia"], gold: 85, relicId: "compact" };
  run.relics = ["gavel", "ledger", "rope"];
  screen = "draft";
} else if (SHOT === "boss") {
  run.floorLabel = "Final Lot";
  run.hp = 47;
  stageCombat(["auctioneer", "rival"], "boss", 9,
    ["requiem", "vow", "letgo", "laughter", "lullaby"], (c) => {
      c.turn = 6;
      c.lastPlayed = { id: "vow", up: false, uid: nextUid() };
      c.enemies[0].hp = 88;
      c.enemies[0].intent = { kind: "attack", n: 20, bid: 3, label: "SOLD! Final Hammer 20" };
      c.enemies[1].hp = 45; c.enemies[1].maxhp = 45; c.enemies[1].block = 5;
      c.enemies[1].intent = { kind: "attack", n: 6, hits: 3, bid: 2, label: "Bidding War 6×3" };
      c.log = [
        "🔨 “Going once… going twice…” The hammer rises over your name.",
        "⚖ Outbid! “Sells a piece of your name” is bought and buried.",
        "Silas Vane outbids your guard and steals 5 Block!",
        "♫ Echo would replay A Broken Vow — twice, with the Compact.",
      ];
      c.floaters = [
        { id: nextUid(), target: 0, text: "OUTBID!", cls: "bid" },
        { id: nextUid(), target: "player", text: "+11 Block", cls: "blk" },
      ];
    });
}
render();
