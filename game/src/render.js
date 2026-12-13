// Rendering: every screen of the auction house as HTML strings.
// main.js wires clicks through data-action attributes.
import { CARDS, RELICS, cardDef } from "./cards.js";
import { NODE_META } from "./world.js";
import { bidPrice } from "./combat.js";

export const esc = (s) => String(s).replace(/[&<>"]/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function hudHtml(run, muted) {
  const pct = Math.max(0, Math.round((run.hp / run.maxhp) * 100));
  const relics = run.relics.map((id) =>
    `<span class="relic-chip" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join("");
  return `
    <div class="brand">AUCTION OF ECHOES<small>BID YOUR OWN MEMORIES</small></div>
    <div class="hud-stat">❤ <b>${run.hp}/${run.maxhp}</b>
      <div class="hpbar"><i style="width:${pct}%"></i></div></div>
    <div class="hud-stat">🪙 <b>${run.gold}</b> Sovereigns</div>
    <div class="hud-stat">🃏 Deck <b>${run.deck.length}</b></div>
    <div class="hud-stat">Floor <b>${run.floorLabel}</b></div>
    <div class="relics">${relics}</div>
    <button class="hud-btn" data-action="deck">Deck</button>
    <button class="hud-btn" data-action="mute">${muted ? "🔇" : "🔊"}</button>`;
}

export function cardHtml(inst, opts = {}) {
  const def = cardDef(inst);
  const classes = ["card"];
  if (def.rarity === "rare") classes.push("rare");
  if (def.kind === "Curse") classes.push("curse");
  if (opts.unaffordable) classes.push("unaffordable");
  if (opts.pickForget) classes.push("pick-forget");
  const art = `background:radial-gradient(circle at 50% 35%, hsl(${def.hue} 65% 42%), hsl(${def.hue} 70% 16%) 75%)`;
  return `<div class="${classes.join(" ")}" ${opts.attrs || ""} title="${esc(def.name)}">
    <div class="cost">${def.cost}</div>
    <div class="kind">${def.kind}${def.rarity === "rare" ? " ★" : ""}</div>
    <h4>${esc(def.name)}</h4>
    <div class="art" style="${art}">${def.glyph}</div>
    <p>${esc(def.text)}</p>
    ${opts.key ? `<span class="key">${opts.key}</span>` : ""}
  </div>`;
}

export function titleHtml() {
  return `<div class="title-wrap">
    <div class="sunburst"></div>
    <h1 class="title">Auction of Echoes</h1>
    <p class="subtitle">A haunted auction house sells memories by candlelight.<br>
    Tonight's final lot — Lot No. 1 — is <b>your own name</b>. Bid, echo, and forget your way to the hammer.</p>
    <button class="big-btn" data-action="start">🔨 Enter the Auction</button>
    <div class="howto">
      <div><b>⚖ OUTBID INTENTS</b><br>Enemies declare their intent and its price. Spend Resolve to outbid it — negate the blow, or <i>steal</i> their Block and Strength.</div>
      <div><b>♫ ECHO</b><br>Echo cards replay the last memory you played. Chain a great card into a legend, twice.</div>
      <div><b>🕊 FORGET</b><br>Exhaust memories from your hand for Resolve and fresh draws. What you let go sets you free — sometimes.</div>
    </div>
    <p class="subtitle" style="font-size:15px">Mouse or keys 1–9 to play cards · E / Space ends turn · click a bidder to target them</p>
  </div>`;
}

export function mapHtml(run, reachable) {
  const { rows, boss } = run.map;
  const all = [...rows.flat(), boss];
  const pos = (n) => ({
    x: 23 + n.col * 27,
    y: 95 - n.row * 9.4,
  });
  let lines = "";
  for (const n of all) {
    for (const nextId of n.next) {
      const t = all.find((m) => m.id === nextId);
      const a = pos(n), b = pos(t);
      const hot = reachable.has(nextId) && (run.map.current === n.id || !run.map.current);
      lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%"
        stroke="${hot ? "#e8c268" : "#4a3a5e"}" stroke-width="${hot ? 2.4 : 1.4}"
        stroke-dasharray="${hot ? "" : "4 5"}" opacity="${hot ? 0.95 : 0.65}"/>`;
    }
  }
  const nodes = all.map((n) => {
    const meta = NODE_META[n.type];
    const p = pos(n);
    const cls = ["map-node", meta.cls];
    if (reachable.has(n.id)) cls.push("reachable");
    if (n.done) cls.push("done");
    if (run.map.current === n.id) cls.push("current");
    return `<button class="${cls.join(" ")}" style="left:${p.x}%;top:${p.y}%"
      data-action="node" data-id="${n.id}" ${reachable.has(n.id) ? "" : "disabled"}>
      <span class="g">${meta.glyph}</span>${meta.label}</button>`;
  }).join("");
  return `<div class="map-wrap">
    <div class="map-head"><h2>The Auction House</h2>
      <p>Choose your path through the salons and vaults. Every road ends at the Auctioneer's hammer.</p></div>
    <div class="map-board"><svg>${lines}</svg>${nodes}</div>
    <div class="map-legend"><span>⚔ Salon Battle</span><span>⚖ Rival Bidder (Elite)</span>
      <span>🕯 Rest / Upgrade</span><span>💰 Lot Broker</span><span>? Whispered Offer</span>
      <span>🎁 Sealed Vault</span><span>🔨 The Auctioneer</span></div>
  </div>`;
}

function intentHtml(run, combat, e, idx) {
  if (e.hp <= 0) return `<div class="intent bought">SOLD — struck from the catalogue</div>`;
  if (e.bought) return `<div class="intent bought">⚖ OUTBID — intent bought &amp; buried</div>`;
  const it = e.intent;
  const buffy = ["block", "buff"].includes(it.kind);
  const price = bidPrice(run, combat, e);
  const afford = combat.energy >= price;
  const stealNote = buffy ? "steal it" : it.kind === "steal" ? "take the purse" : "negate it";
  return `<div class="intent ${buffy ? "buffy" : ""}">Intent: ${esc(it.label)}</div>
    <button class="outbid-btn" data-action="outbid" data-idx="${idx}" ${afford ? "" : "disabled"}>
      ⚖ Outbid for ${price} Resolve — ${stealNote}</button>`;
}

export function combatHtml(run, combat, ui) {
  const enemies = combat.enemies.map((e, idx) => {
    const pct = Math.max(0, Math.round((e.hp / e.maxhp) * 100));
    const badges = [
      e.block > 0 ? `<span class="badge">🛡 ${e.block} Block</span>` : "",
      e.strength > 0 ? `<span class="badge str">💪 +${e.strength} Str</span>` : "",
      e.weak > 0 ? `<span class="badge weak">Weak ${e.weak}</span>` : "",
      e.vuln > 0 ? `<span class="badge weak">Vuln ${e.vuln}</span>` : "",
    ].join("");
    return `<div class="enemy ${e.boss ? "boss" : ""} ${e.hp <= 0 ? "dead" : ""}
        ${combat.selected === idx ? "selected" : ""}"
        data-action="target" data-idx="${idx}" data-anchor="enemy-${idx}">
      <div class="glyph" style="color:hsl(${e.hue} 70% 72%)">${e.glyph}</div>
      <h3>${esc(e.name)}</h3>
      <div class="trait">${esc(e.trait)}</div>
      <div class="ehp"><i style="width:${pct}%"></i><span>❤ ${e.hp} / ${e.maxhp}</span></div>
      <div class="badges">${badges}</div>
      ${intentHtml(run, combat, e, idx)}
    </div>`;
  }).join("");

  const powers = [
    combat.powers.strength ? `💪 +${combat.powers.strength} Strength` : "",
    combat.powers.block ? `⌂ +${combat.powers.block} Block / turn` : "",
    combat.powers.bidDiscount ? "🔨 Outbids −1 Resolve" : "",
    combat.powers.retain ? "♜ Block retained" : "",
  ].filter(Boolean).join(" · ");
  const lastEcho = combat.lastPlayed
    ? `♫ Echo would replay: ${esc(CARDS[combat.lastPlayed.id].name)}` : "♫ Echo has nothing to repeat yet";

  const hand = combat.hand.map((inst, i) => {
    const def = cardDef(inst);
    return cardHtml(inst, {
      key: i + 1,
      unaffordable: combat.energy < def.cost || def.unplayable,
      pickForget: !!ui.forgetting && ui.forgetting.fromUid !== inst.uid,
      attrs: `data-action="card" data-idx="${i}"`,
    });
  }).join("");

  const banner = ui.forgetting
    ? `<div class="forget-banner">🕊 Choose ${ui.forgetting.need - ui.forgetting.picked.length} card(s) to FORGET forever
        <button class="ghost-btn" data-action="cancel-forget">Cancel</button></div>`
    : `<div class="turn-banner">— <b>TURN ${combat.turn}</b> · YOUR BID · target: ${esc(combat.enemies[combat.selected]?.name || "—")} —</div>`;

  return `<div class="combat">
    <div class="arena">
      <div class="parlour-arch"></div>
      <div class="podium">✦ &nbsp;<b>LOT No. ${combat.nodeType === "boss" ? "1 — YOUR NAME" : combat.row + 2}</b>&nbsp; · MEMORIES OF THE HOUSE · BIDDING OPEN&nbsp; ✦</div>
      <div class="player-side" data-anchor="player">
        <div class="player-figure">🎩</div>
        <div class="player-name">THE NAMELESS BIDDER</div>
        <div class="player-sub">that's you — for now</div>
        <div class="meter-row">
          <div class="meter energy">⚡ Resolve<br><b>${combat.energy}/${combat.maxEnergy}</b></div>
          <div class="meter blockm">🛡 Block<br><b>${combat.playerBlock}</b></div>
        </div>
        <div class="powers-line">${powers}</div>
        <div class="last-echo">${lastEcho}</div>
      </div>
      <div class="enemies">${enemies}</div>
      <div class="combat-log"><h4>📜 AUCTIONEER'S LEDGER</h4>
        ${combat.log.map((l) => `<p>${esc(l)}</p>`).join("")}</div>
    </div>
    ${banner}
    <div class="hand-row">
      <div class="pile">Draw pile<span class="n">${combat.drawPile.length}</span>🂠</div>
      <div class="hand">${hand || "<p class='subtitle'>No memories in hand…</p>"}</div>
      <div class="pile">Discard ${combat.discard.length}<span class="n">🗑</span>Forgotten ${combat.forgotten.length} 🕊</div>
      <button class="end-turn" data-action="end-turn">End Turn<br>🔨</button>
    </div>
  </div>`;
}

export function draftHtml(run, offer, gold, relicId) {
  const cards = offer.map((id, i) => `<div>
      <div class="lot-tag">LOT ${String.fromCharCode(65 + i)} — ${CARDS[id].rarity.toUpperCase()}</div>
      ${cardHtml({ id, up: false, uid: 0 }, { attrs: `data-action="draft" data-id="${id}"` })}
    </div>`).join("");
  return `<div class="center-wrap">
    <h2>🔨 Sold! Choose a Lot</h2>
    <p class="lede">The house pays you <b style="color:var(--gold)">${gold} Sovereigns</b>${relicId ? ` and the <b style="color:var(--gold)">${RELICS[relicId].glyph} ${RELICS[relicId].name}</b> (${esc(RELICS[relicId].text)})` : ""}.
    Add one remembered moment to your deck — or walk away with clean hands.</p>
    <div class="draft-row">${cards}</div>
    <p class="lede" style="font-size:15px">Your deck holds ${run.deck.length} memories · 🪙 ${run.gold} Sovereigns · ❤ ${run.hp}/${run.maxhp}</p>
    <button class="ghost-btn" data-action="skip-draft">Decline all lots →</button>
  </div>`;
}

export function choiceHtml(title, glyph, body, choices) {
  const btns = choices.map((c, i) => `<button class="choice" data-action="choice" data-idx="${i}"
      ${c.disabled ? "disabled style='opacity:.4'" : ""}><span class="g">${c.glyph || glyph}</span>${c.label}</button>`).join("");
  return `<div class="center-wrap">
    <h2>${glyph} ${esc(title)}</h2>
    <p class="lede">${esc(body)}</p>
    <div class="choice-row">${btns}</div>
  </div>`;
}

export function shopHtml(run, stock) {
  const discount = run.relics.includes("key") ? 0.7 : 1;
  const items = stock.cards.map((item, i) => {
    const price = Math.round(item.price * discount);
    const foot = item.sold ? `<div class="sold-tag">SOLD 🔨</div>`
      : `<div class="price-tag">🪙 ${price} Sovereigns</div>`;
    return `<div>${cardHtml({ id: item.id, up: false, uid: 0 },
      { attrs: `data-action="buy-card" data-idx="${i}"`, unaffordable: item.sold || run.gold < price })}${foot}</div>`;
  }).join("");
  const relicPrice = Math.round(150 * discount);
  const relic = stock.relic ? `<div><button class="choice" data-action="buy-relic"
      ${stock.relicSold || run.gold < relicPrice ? "disabled style='opacity:.45'" : ""}>
      <span class="g">${RELICS[stock.relic].glyph}</span><b>${RELICS[stock.relic].name}</b><br>
      ${esc(RELICS[stock.relic].text)}<br><span style="color:var(--gold)">🪙 ${stock.relicSold ? "SOLD" : relicPrice}</span></button></div>` : "";
  const removePrice = Math.round(75 * discount);
  return `<div class="center-wrap">
    <h2>💰 The Lot Broker</h2>
    <p class="lede">“Memories, slightly used, mostly true.” You carry <b style="color:var(--gold)">🪙 ${run.gold}</b>.</p>
    <div class="shop-grid">${items}${relic}</div>
    <div class="choice-row">
      <button class="ghost-btn" data-action="remove-card" ${run.gold < removePrice ? "disabled" : ""}>
        🕊 Forget a card from your deck — 🪙 ${removePrice}</button>
      <button class="big-btn" style="margin:0" data-action="leave">Leave the Broker →</button>
    </div>
  </div>`;
}

export function deckOverlayHtml(run, mode, title) {
  const cards = run.deck.map((inst, i) => cardHtml(inst,
    { attrs: mode ? `data-action="deck-pick" data-idx="${i}"` : "" })).join("");
  return `<div class="panel" style="max-width:1120px">
    <h2 style="text-align:center;color:var(--gold);letter-spacing:3px;margin-bottom:12px">${esc(title)}</h2>
    <div class="deck-grid">${cards}</div>
    <button class="big-btn" data-action="close-overlay">${mode ? "Cancel" : "Close"}</button>
  </div>`;
}

export function endHtml(run, won) {
  const s = run.stats;
  return `<div class="center-wrap">
    <div class="sunburst"></div>
    <h2 style="font-size:52px">${won ? "🔨 SOLD — TO YOU!" : "🔨 SOLD — TO THE HOUSE"}</h2>
    <p class="lede">${won
      ? "The hammer falls. Your name is yours again — every echo in the hall repeats it, gladly, forever. You leave with your memories, and a few of everyone else's."
      : "The hammer falls. Somewhere in the catalogue, between a first dance and an unsent letter, a new lot is entered: your name. The bidding, as ever, continues without you."}</p>
    <div class="stats-grid">
      <div><b>${s.kills}</b>bidders struck</div>
      <div><b>${s.outbids}</b>intents outbid</div>
      <div><b>${s.echoes}</b>echoes replayed</div>
      <div><b>${s.forgotten}</b>memories forgotten</div>
      <div><b>${run.deck.length}</b>cards in deck</div>
      <div><b>🪙 ${run.gold}</b>sovereigns left</div>
    </div>
    <button class="big-btn" data-action="restart">↻ Bid Again (New Run)</button>
  </div>`;
}
