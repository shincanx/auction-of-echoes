// Combat engine: bidding wars over enemy intents, Echo replays, Forgetting.
import { CARDS, cardDef } from "./cards.js";
import { ENEMIES, shuffle } from "./world.js";

let uidSeq = 1;
export const nextUid = () => uidSeq++;

export function makeEnemy(defId, row = 0) {
  const d = ENEMIES[defId];
  const scale = d.boss || d.elite ? 1 : 1 + row * 0.06;
  const hp = Math.round(d.hp * scale);
  return {
    defId, name: d.name, glyph: d.glyph, hue: d.hue, trait: d.trait,
    elite: !!d.elite, boss: !!d.boss, hp, maxhp: hp, block: 0,
    strength: 0, weak: 0, vuln: 0, intent: null, bought: false, moveIdx: 0,
  };
}

export function startCombat(run, enemyIds, nodeType, row) {
  const combat = {
    nodeType, row, turn: 0, energy: 0, maxEnergy: 3,
    enemies: enemyIds.map((id) => makeEnemy(id, row)),
    drawPile: shuffle(run.rng, run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], forgotten: [],
    playerBlock: run.relics.includes("rope") ? 8 : 0,
    lastPlayed: null, echoUsed: false,
    powers: { block: 0, strength: 0, bidDiscount: 0, retain: false },
    log: [], floaters: [], over: false, won: false, selected: 0,
  };
  if (run.relics.includes("mask"))
    for (const e of combat.enemies) e.weak += 1;
  say(combat, nodeType === "boss"
    ? "🔨 “Lot No. 1: a name, barely used. Who'll start the bidding?”"
    : "The gavel falls. Bidding is open on your memories.");
  startPlayerTurn(run, combat);
  return combat;
}

export function say(combat, text) {
  combat.log.unshift(text);
  combat.log = combat.log.slice(0, 6);
}

function float(combat, target, text, cls) {
  combat.floaters.push({ id: nextUid(), target, text, cls });
  if (combat.floaters.length > 14) combat.floaters.shift();
}

export function bidPrice(run, combat, enemy) {
  if (!enemy.intent || enemy.bought) return null;
  const discount = (run.relics.includes("gavel") ? 1 : 0) + combat.powers.bidDiscount;
  return Math.max(0, enemy.intent.bid - discount);
}

function pickIntent(run, combat, enemy) {
  const moves = ENEMIES[enemy.defId].moves;
  enemy.intent = moves[enemy.moveIdx % moves.length];
  enemy.moveIdx += 1 + Math.floor(run.rng() * 2);
  enemy.bought = false;
}

export function startPlayerTurn(run, combat) {
  combat.turn += 1;
  if (!combat.powers.retain) combat.playerBlock = combat.turn === 1 ? combat.playerBlock : 0;
  combat.powers.retain = false;
  combat.energy = combat.maxEnergy +
    (combat.turn === 1 && run.relics.includes("ring") ? 1 : 0);
  if (combat.powers.block > 0) combat.playerBlock += combat.powers.block;
  for (const e of combat.enemies) if (e.hp > 0) pickIntent(run, combat, e);
  drawCards(run, combat, 5);
  say(combat, `— Turn ${combat.turn}: your bid. Resolve ${combat.energy}. —`);
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return;
      combat.drawPile = shuffle(run.rng, combat.discard);
      combat.discard = [];
      say(combat, "The discard is reshuffled — old memories resurface.");
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function dealDamage(run, combat, enemy, base, source) {
  let dmg = base + combat.powers.strength;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  const idx = combat.enemies.indexOf(enemy);
  float(combat, idx, through > 0 ? `-${through}` : "BLOCKED", through > 0 ? "dmg" : "blk");
  say(combat, `${source} hits ${enemy.name} for ${through}${blocked ? ` (${blocked} blocked)` : ""}.`);
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    float(combat, idx, "SOLD!", "sold");
    say(combat, `🔨 SOLD! ${enemy.name} is struck from the catalogue.`);
    run.stats.kills += 1;
  }
  checkWin(combat);
}

function checkWin(combat) {
  if (!combat.over && combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    combat.won = true;
  }
}

function applyFx(run, combat, fx, target, cardName, isEcho) {
  const living = combat.enemies.filter((e) => e.hp > 0);
  const foe = target && target.hp > 0 ? target : living[0];
  if (fx.dmg && foe) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits && foe.hp > 0; h++)
      dealDamage(run, combat, foe, fx.dmg, cardName);
    if (isEcho && fx.echoBonus && foe.hp > 0)
      dealDamage(run, combat, foe, fx.echoBonus, `${cardName} (Echo)`);
  }
  if (fx.allDmg) for (const e of [...living]) dealDamage(run, combat, e, fx.allDmg, cardName);
  if (fx.block) {
    combat.playerBlock += fx.block;
    float(combat, "player", `+${fx.block} Block`, "blk");
  }
  if (fx.draw) drawCards(run, combat, fx.draw);
  if (fx.energy) combat.energy += fx.energy;
  if (fx.heal) {
    run.hp = Math.min(run.maxhp, run.hp + fx.heal);
    float(combat, "player", `+${fx.heal} HP`, "heal");
  }
  if (fx.gold) { run.gold += fx.gold; float(combat, "player", `+${fx.gold} 🪙`, "gold"); }
  if (fx.weaken && foe) { foe.weak += fx.weaken; say(combat, `${foe.name} is Weakened (${fx.weaken}).`); }
  if (fx.weakenAll) for (const e of living) e.weak += fx.weakenAll;
  if (fx.vuln && foe) { foe.vuln += fx.vuln; say(combat, `${foe.name} is Vulnerable (${fx.vuln}).`); }
  if (fx.strength) combat.powers.strength += fx.strength;
  if (fx.powerBlock) combat.powers.block += fx.powerBlock;
  if (fx.bidDiscount) combat.powers.bidDiscount += fx.bidDiscount;
  if (fx.retainBlock) combat.powers.retain = true;
  if (fx.freeOutbid && foe && !foe.bought) stealIntent(run, combat, foe, true);
  if (fx.echo) {
    let times = fx.echo;
    if (!combat.echoUsed && run.relics.includes("compact")) times += 1;
    combat.echoUsed = true;
    for (let t = 0; t < times; t++) {
      if (!combat.lastPlayed) { say(combat, "The echo finds nothing to repeat… yet."); break; }
      const echoed = cardDef(combat.lastPlayed);
      say(combat, `♫ Echo replays ${echoed.name}!`);
      float(combat, "player", `ECHO: ${echoed.name}`, "echo");
      // An echo repeats the moment, not the resources: no Resolve or draws,
      // so Echo can never loop itself back into your hand for free.
      const { echo, selfForget, forget, energy, draw, drawPerForget, ...rest } = echoed.fx;
      applyFx(run, combat, rest, foe, echoed.name, true);
      run.stats.echoes += 1;
      if (combat.over) return;
    }
  }
}

// OUTBID: spend Resolve to buy an enemy intent out from under it.
// Attack/curse/steal intents are negated; block/buff intents are STOLEN.
export function outbid(run, combat, enemyIdx) {
  const enemy = combat.enemies[enemyIdx];
  if (!enemy || enemy.hp <= 0 || enemy.bought || combat.over) return false;
  const price = bidPrice(run, combat, enemy);
  if (price === null || combat.energy < price) {
    say(combat, `Not enough Resolve to outbid ${enemy.name} (needs ${price}).`);
    return false;
  }
  combat.energy -= price;
  run.stats.outbids += 1;
  stealIntent(run, combat, enemy, false);
  return true;
}

function stealIntent(run, combat, enemy, free) {
  const intent = enemy.intent;
  enemy.bought = true;
  float(combat, combat.enemies.indexOf(enemy), "OUTBID!", "bid");
  if (!intent) return;
  if (intent.kind === "block") {
    combat.playerBlock += intent.n;
    say(combat, `⚖ You outbid ${enemy.name} and STEAL its ${intent.n} Block!`);
  } else if (intent.kind === "buff") {
    combat.powers.strength += intent.n;
    say(combat, `⚖ You outbid ${enemy.name} and STEAL its +${intent.n} Strength!`);
  } else if (intent.kind === "steal") {
    run.gold += intent.n;
    say(combat, `⚖ Outbid! ${enemy.name}'s collection is yours: +${intent.n} Sovereigns.`);
  } else {
    say(combat, `⚖ OUTBID${free ? " (free)" : ""}! “${intent.label}” is bought and buried. ${enemy.name} stands silent.`);
  }
}

export function playCard(run, combat, handIdx, targetIdx, forgetUids = []) {
  const inst = combat.hand[handIdx];
  if (!inst || combat.over) return false;
  const def = cardDef(inst);
  if (def.unplayable) { say(combat, `${def.name} cannot be played. Forget it, if you can.`); return false; }
  if (combat.energy < def.cost) { say(combat, `Not enough Resolve for ${def.name}.`); return false; }
  combat.energy -= def.cost;
  combat.hand.splice(handIdx, 1);
  run.stats.cardsPlayed += 1;

  let forgottenCount = 0;
  if (def.fx.forget) {
    for (const uid of forgetUids.slice(0, def.fx.forget)) {
      const i = combat.hand.findIndex((c) => c.uid === uid);
      if (i >= 0) {
        const [gone] = combat.hand.splice(i, 1);
        combat.forgotten.push(gone);
        forgottenCount += 1;
        run.stats.forgotten += 1;
        say(combat, `🕊 Forgotten: ${CARDS[gone.id].name} dissolves into gold dust.`);
        if (run.relics.includes("ledger")) drawCards(run, combat, 1);
      }
    }
  }
  const fx = { ...def.fx };
  if (fx.drawPerForget) fx.draw = (fx.draw || 0) + fx.drawPerForget * forgottenCount;
  const target = combat.enemies[targetIdx] || combat.enemies.find((e) => e.hp > 0);
  say(combat, `You play ${def.name}.`);
  applyFx(run, combat, fx, target, def.name, false);

  if (def.kind !== "Echo" && def.kind !== "Power") combat.lastPlayed = { ...inst };
  if (fx.selfForget) combat.forgotten.push(inst);
  else if (def.kind !== "Power") combat.discard.push(inst);
  checkWin(combat);
  return true;
}

export function endTurn(run, combat) {
  if (combat.over) return;
  // Regret bites if held.
  const regrets = combat.hand.filter((c) => c.id === "regret").length;
  if (regrets) say(combat, `Regret gnaws at you (${regrets} held).`);
  // Elite traits resolve before enemy actions.
  for (const e of combat.enemies) {
    if (e.hp <= 0) continue;
    if (e.defId === "rival" && combat.playerBlock > 0) {
      const stolen = Math.min(5, combat.playerBlock);
      combat.playerBlock -= stolen;
      e.block += stolen;
      say(combat, `⚖ Silas Vane outbids your guard and steals ${stolen} Block!`);
      float(combat, "player", `-${stolen} Block`, "bid");
    }
    if (e.defId === "madame" && !e.bought) {
      e.strength += 1;
      say(combat, "Madame Aurelia's bid rises: +1 Strength. Outbid her to stop it.");
    }
  }
  combat.discard.push(...combat.hand);
  combat.hand = [];
  for (const e of combat.enemies) {
    if (e.hp <= 0 || run.hp <= 0) continue;
    e.block = 0;
    if (e.bought || !e.intent) { say(combat, `${e.name}, outbid, does nothing.`); continue; }
    enemyAct(run, combat, e);
  }
  for (const e of combat.enemies) {
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
  }
  if (run.hp <= 0) {
    run.hp = 0;
    combat.over = true;
    combat.won = false;
    say(combat, "🔨 SOLD — to the house. Your name joins the catalogue.");
    return;
  }
  startPlayerTurn(run, combat);
}

function enemyAct(run, combat, e) {
  const it = e.intent;
  const idx = combat.enemies.indexOf(e);
  if (it.kind === "attack") {
    const hits = it.hits || 1;
    for (let h = 0; h < hits; h++) {
      let dmg = it.n + e.strength;
      if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      const blocked = Math.min(combat.playerBlock, dmg);
      combat.playerBlock -= blocked;
      const through = dmg - blocked;
      run.hp -= through;
      float(combat, "player", through > 0 ? `-${through}` : "BLOCKED", through > 0 ? "dmg" : "blk");
      say(combat, `${e.name}: ${it.label} — ${through} damage${blocked ? ` (${blocked} blocked)` : ""}.`);
      if (run.hp <= 0) return;
    }
  } else if (it.kind === "block") {
    e.block += it.n;
    float(combat, idx, `+${it.n} Block`, "blk");
    say(combat, `${e.name} gains ${it.n} Block.`);
  } else if (it.kind === "buff") {
    e.strength += it.n;
    float(combat, idx, `+${it.n} STR`, "bid");
    say(combat, `${e.name} gains +${it.n} Strength.`);
  } else if (it.kind === "curse") {
    const curse = e.boss ? "nameless" : "regret";
    combat.discard.push({ id: curse, up: false, uid: nextUid() });
    float(combat, "player", `+ ${CARDS[curse].name}`, "curse");
    say(combat, `${e.name} slips “${CARDS[curse].name}” into your discard pile.`);
  } else if (it.kind === "steal") {
    const taken = Math.min(run.gold, it.n);
    run.gold -= taken;
    float(combat, "player", `-${taken} 🪙`, "gold");
    say(combat, `${e.name} collects ${taken} Sovereigns from your purse.`);
  } else if (it.kind === "summon") {
    if (combat.enemies.filter((x) => x.hp > 0).length < 3) {
      const rival = makeEnemy("rival", combat.row);
      rival.hp = rival.maxhp = 45;
      pickIntent(run, combat, rival);
      combat.enemies.push(rival);
      say(combat, "🔨 “A late bidder!” Silas Vane takes his seat beside the Auctioneer.");
    } else say(combat, "The Auctioneer calls for bidders; none dare answer.");
  }
}
