/**
 * Bottles on the ground. Health bottles, grenades and mines (and dropped guns) are taken by walking up to them
 * (AUTO_PICKUP_REACH); a damage bottle is clicked while standing close to it (PICKUP_REACH).
 *   HEALTH - goes to your bag (HUD, next to the health bar). Click it there to drink:
 *            health refills over time, HEAL_SPEED of max health per second.
 *            Any damage while healing stops the effect.
 *   DAMAGE - drunk at once: your guns deal x2 damage for DAMAGE_BOOST_TIME.
 * Loot of a killed gangster lies around the body the same way (dropLoot):
 *   a health bottle (sometimes), his grenades left, a mine (sometimes).
 */
import {FONT_FAMILY} from './theme';

import {drawShieldLoot} from './shield';

export const PICKUP_REACH = 110;   // px - how close the player must be to take a bottle
const CLICK_RADIUS = 26;           // px - clickable area around the bottle
export const AUTO_PICKUP_REACH = 55;   // px - health bottles, grenades and mines are taken this close

export const BOTTLE = {
    HEALTH: 'HEALTH',
    DAMAGE: 'DAMAGE',
    GRENADE: 'GRENADE',   // loot: count grenades
    MINE: 'MINE',         // loot: count mines
    SHIELD: 'SHIELD',     // loot: the shield a gangster did not use
};

// What a killed gangster leaves (besides his gun)
const LOOT_HEALTH_CHANCE = 0.35;
const LOOT_MINE_CHANCE = 0.25;
// spots around the body (the gun lies at +18, +10)
const LOOT_SPOTS = [[-30, -14], [-26, 24], [6, -34], [-4, 34]];

export const DAMAGE_BOOST = 2;            // damage multiplier
export const DAMAGE_BOOST_TIME = 20000;   // ms of play time
export const HEAL_SPEED = 0.4;            // share of max health per second: 20% -> full in 2s

const LOOK = {
    [BOTTLE.HEALTH]: {liquid: '#e0332b', text: '+1 HEALTH BOTTLE', textColor: '#7ad36b', label: 'cross'},
    [BOTTLE.DAMAGE]: {liquid: '#f39a1e', text: 'DAMAGE x2', textColor: '#f39a1e', label: 'bolt'},
    [BOTTLE.GRENADE]: {textColor: '#f6e9cf'},
    [BOTTLE.MINE]: {textColor: '#f6e9cf'},
    [BOTTLE.SHIELD]: {textColor: '#78c8ff'},
};

/** Floating text after taking a pickup: "+2 GRENADES", "+1 MINE"... */
export function pickupText({type, count = 1}) {
    if (type === BOTTLE.GRENADE) return `+${count} GRENADE${count > 1 ? 'S' : ''}`;
    if (type === BOTTLE.MINE) return `+${count} MINE${count > 1 ? 'S' : ''}`;
    if (type === BOTTLE.SHIELD) return `+${count} SHIELD${count > 1 ? 'S' : ''}`;
    return LOOK[type].text;
}

/**
 * Things a killed gangster leaves around his body: a health bottle (sometimes), the grenades
 * he did not throw, a mine (sometimes). Returns pickups for the bottles list.
 */
export function dropLoot(enemy) {
    const loot = [];
    if (Math.random() < LOOT_HEALTH_CHANCE) loot.push({type: BOTTLE.HEALTH, count: 1});
    if (enemy.grenadeCount > 0) loot.push({type: BOTTLE.GRENADE, count: enemy.grenadeCount});
    if (Math.random() < LOOT_MINE_CHANCE) loot.push({type: BOTTLE.MINE, count: 1});
    if (enemy.shieldCount > 0) loot.push({type: BOTTLE.SHIELD, count: enemy.shieldCount});   // he did not use it
    return loot.map((item, i) => ({
        ...item,
        x: enemy.x + LOOT_SPOTS[i][0],
        y: enemy.y + LOOT_SPOTS[i][1],
        taken: false,
    }));
}

const OUTLINE = '#2a1a12';

/** Bottles of a level: {healthIds, damageIds} are grid cells. */
export function createBottles({healthIds = [], damageIds = []}, grid) {
    return [
        ...healthIds.map(index => ({type: BOTTLE.HEALTH, ...grid.center(index), taken: false})),
        ...damageIds.map(index => ({type: BOTTLE.DAMAGE, ...grid.center(index), taken: false})),
    ];
}

/** The bottle under the mouse, if any. */
export function getBottleAt(bottles, x, y) {
    return bottles.find(bottle => !bottle.taken && Math.hypot(bottle.x - x, bottle.y - y) <= CLICK_RADIUS);
}

/** Taken just by walking up to it (not the damage bottle: you choose when to start the boost). */
export function isAutoPickup(bottle) {
    return bottle.type !== BOTTLE.DAMAGE;
}

/** Auto-pickup bottles the player stands close enough to take. */
export function getBottlesToAutoTake(bottles, user) {
    return bottles.filter(bottle => !bottle.taken && isAutoPickup(bottle)
        && Math.hypot(bottle.x - user.x, bottle.y - user.y) <= AUTO_PICKUP_REACH);
}

export function isInReach(bottle, user) {
    return Math.hypot(bottle.x - user.x, bottle.y - user.y) <= PICKUP_REACH;
}

export function drawBottles(ctx, bottles, user, now) {
    bottles.forEach(bottle => {
        if (!bottle.taken) {
            drawBottle(ctx, bottle, now, isInReach(bottle, user));
        } else if (now - bottle.takenAt < 900) {
            drawPickupText(ctx, user.x, user.y - 70, (now - bottle.takenAt) / 900,
                {text: pickupText(bottle), textColor: LOOK[bottle.type].textColor});
        }
    });
}

/** Rising text after taking something. progress 0..1 */
export function drawPickupText(ctx, x, y, progress, {text, textColor}) {
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = `28px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.strokeText(text, x, y - progress * 30);
    ctx.fillStyle = textColor;
    ctx.fillText(text, x, y - progress * 30);
    ctx.restore();
}

/**
 * Glow around the player while the damage boost works (seconds left are in the HUD).
 */
export function drawDamageBoost(ctx, user, msLeft, now) {
    if (msLeft <= 0) {
        return;
    }
    const pulse = 0.5 + Math.sin(now / 120) * 0.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(user.x, user.y, 34 + pulse * 4, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(243, 154, 30, ${0.45 + pulse * 0.4})`;
    ctx.stroke();
    ctx.restore();
}

/** Green rising sparkles around the player while a health bottle works. */
export function drawHealing(ctx, user, now) {
    ctx.save();
    for (let i = 0; i < 6; i++) {
        const t = ((now / 900) + i / 6) % 1;
        const a = i * 1.7;
        const x = user.x + Math.cos(a) * 22;
        const y = user.y + 20 - t * 50;
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = '#7ad36b';
        ctx.fillRect(x - 1.5, y - 5, 3, 10);
        ctx.fillRect(x - 5, y - 1.5, 10, 3);
    }
    ctx.restore();
}

export function drawBottle(ctx, {x, y, type, count}, now, inReach) {
    const look = LOOK[type];
    const bob = Math.sin(now / 300 + x) * 2;
    ctx.save();
    ctx.translate(x, y);
    if (type === BOTTLE.GRENADE || type === BOTTLE.MINE || type === BOTTLE.SHIELD) {
        drawLootItem(ctx, type, count, now, inReach, bob);
        ctx.restore();
        return;
    }

    // shadow
    ctx.beginPath();
    ctx.ellipse(3, 16, 13, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90, 40, 10, 0.3)';
    ctx.fill();

    // ring: shows the bottle can be taken right now
    if (inReach) {
        const pulse = 0.5 + Math.sin(now / 200) * 0.5;
        ctx.beginPath();
        ctx.ellipse(0, 14, 20 + pulse * 3, 8 + pulse, 0, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(255, 246, 220, ${0.5 + pulse * 0.4})`;
        ctx.stroke();
    }

    ctx.translate(0, bob);

    // glass body
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-5, -8);
    ctx.quadraticCurveTo(-12, -5, -12, 3);
    ctx.lineTo(-12, 10);
    ctx.quadraticCurveTo(-12, 14, -8, 14);
    ctx.lineTo(8, 14);
    ctx.quadraticCurveTo(12, 14, 12, 10);
    ctx.lineTo(12, 3);
    ctx.quadraticCurveTo(12, -5, 5, -8);
    ctx.lineTo(5, -14);
    ctx.closePath();
    ctx.fillStyle = 'rgba(220, 240, 235, 0.85)';
    ctx.fill();

    // liquid
    ctx.save();
    ctx.clip();
    ctx.fillStyle = look.liquid;
    ctx.fillRect(-13, -2 + Math.sin(now / 250) * 1, 26, 17);
    ctx.restore();

    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();

    // cork
    ctx.beginPath();
    ctx.rect(-5.5, -19, 11, 6);
    ctx.fillStyle = '#b8612f';
    ctx.fill();
    ctx.stroke();

    // label: white cross for health, lightning bolt for damage
    ctx.fillStyle = '#f6e9cf';
    if (look.label === 'cross') {
        ctx.fillRect(-1.8, 1, 3.6, 10);
        ctx.fillRect(-5, 4.2, 10, 3.6);
    } else {
        ctx.beginPath();
        ctx.moveTo(1.5, 0);
        ctx.lineTo(-4, 7);
        ctx.lineTo(0, 7);
        ctx.lineTo(-1.5, 12);
        ctx.lineTo(4, 5);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
    }

    // glass highlight
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(-8, 9);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.stroke();

    ctx.restore();
}

/** A grenade or a mine lying on the ground as loot (origin at its spot), with "x2" when more than one. */
function drawLootItem(ctx, type, count, now, inReach, bob) {
    ctx.beginPath();
    ctx.ellipse(2, 12, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90, 40, 10, 0.3)';
    ctx.fill();

    if (inReach) {
        const pulse = 0.5 + Math.sin(now / 200) * 0.5;
        ctx.beginPath();
        ctx.ellipse(0, 10, 19 + pulse * 3, 7.5 + pulse, 0, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(255, 246, 220, ${0.5 + pulse * 0.4})`;
        ctx.stroke();
    }

    ctx.save();
    ctx.translate(0, bob);
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    if (type === BOTTLE.SHIELD) {
        drawShieldLoot(ctx);
    } else if (type === BOTTLE.GRENADE) {
        // olive body with grooves, grey fuse cap and the ring
        ctx.beginPath();
        ctx.ellipse(0, 2, 7.5, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#4f5d2f';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-7.5, 2);
        ctx.lineTo(7.5, 2);
        ctx.moveTo(0, -7);
        ctx.lineTo(0, 11);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(42, 26, 18, 0.6)';
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = OUTLINE;
        ctx.fillStyle = '#9a9a8c';
        ctx.fillRect(-3.5, -11, 7, 4.5);
        ctx.strokeRect(-3.5, -11, 7, 4.5);
        ctx.beginPath();
        ctx.arc(6, -10, 3, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.stroke();
    } else {
        // flat disc with a pressure plate
        ctx.beginPath();
        ctx.ellipse(0, 3, 12, 7, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#5b5f4a';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 1.5, 5, 3, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#8b8f78';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }
    ctx.restore();

    if (count > 1) {
        ctx.font = `bold 13px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = OUTLINE;
        ctx.strokeText(`x${count}`, 9, -8 + bob);
        ctx.fillStyle = '#f6e9cf';
        ctx.fillText(`x${count}`, 9, -8 + bob);
    }
}
