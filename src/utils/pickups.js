/**
 * Bottles on the ground. Click a bottle while standing close to it to drink it.
 *   HEALTH - health goes back to full.
 *   DAMAGE - your guns deal x2 damage for DAMAGE_BOOST_TIME.
 */
import {FONT_FAMILY} from './theme';

export const PICKUP_REACH = 110;   // px - how close the player must be to take a bottle
const CLICK_RADIUS = 26;           // px - clickable area around the bottle

export const BOTTLE = {
    HEALTH: 'HEALTH',
    DAMAGE: 'DAMAGE',
};

export const DAMAGE_BOOST = 2;            // damage multiplier
export const DAMAGE_BOOST_TIME = 20000;   // ms of play time

const LOOK = {
    [BOTTLE.HEALTH]: {liquid: '#e0332b', text: '+HEALTH', textColor: '#7ad36b', label: 'cross'},
    [BOTTLE.DAMAGE]: {liquid: '#f39a1e', text: 'DAMAGE x2', textColor: '#f39a1e', label: 'bolt'},
};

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

export function isInReach(bottle, user) {
    return Math.hypot(bottle.x - user.x, bottle.y - user.y) <= PICKUP_REACH;
}

export function drawBottles(ctx, bottles, user, now) {
    bottles.forEach(bottle => {
        if (!bottle.taken) {
            drawBottle(ctx, bottle, now, isInReach(bottle, user));
        } else if (now - bottle.takenAt < 900) {
            drawPickupText(ctx, user.x, user.y - 70, (now - bottle.takenAt) / 900, LOOK[bottle.type]);
        }
    });
}

/** Rising text after drinking. */
function drawPickupText(ctx, x, y, progress, {text, textColor}) {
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
 * Glow around the player while the damage boost works, and seconds left.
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

    ctx.font = `18px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    const text = `x${DAMAGE_BOOST} DAMAGE ${Math.ceil(msLeft / 1000)}s`;
    ctx.strokeText(text, user.x, user.y + 58);
    ctx.fillStyle = '#f39a1e';
    ctx.fillText(text, user.x, user.y + 58);
    ctx.restore();
}

function drawBottle(ctx, {x, y, type}, now, inReach) {
    const look = LOOK[type];
    const bob = Math.sin(now / 300 + x) * 2;
    ctx.save();
    ctx.translate(x, y);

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
