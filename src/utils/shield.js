/**
 * Shield: a half-circle line set on the ground in front of a unit (the player with key F, or a gangster in a
 * fight), facing where it aims. The unit stands inside the curve and hides behind it.
 *
 * - It has SHIELD.health and drains to nothing over SHIELD.life ms; every hit takes its damage off too.
 * - It stops bullets, lasers and rockets of anybody, and blasts (grenades, mines, rocket splash, shock):
 *   whoever is behind it takes nothing, the shield takes the damage instead.
 * - A shot fired from inside its circle passes: the one hiding behind it can shoot out.
 * - Animals can not walk through it: they are pushed out and go around.
 * - The player and every gangster have one per level. A gangster killed before using his drops it:
 *   the player takes it by walking up to it.
 */
import {UNIT_TYPE} from './types';

export const SHIELD = {
    health: 150,
    life: 8000,        // ms from full to nothing without any hit
    radius: 46,        // px - from the unit to the line
    thickness: 10,     // px - width of the line: what is in it is hit
    halfArc: Math.PI / 2,   // half a circle: 90 deg either side of the facing
};

export const START_SHIELDS = 1;

const angleDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function createShield(x, y, angle, owner, now) {
    return {x, y, angle, owner, health: SHIELD.health, maxHealth: SHIELD.health, placedAt: now, hitAt: 0};
}

/** Drain over time: SHIELD.health over SHIELD.life ms. */
export function drainShield(shield, dt) {
    shield.health -= SHIELD.health * dt / SHIELD.life;
}

/** Is the point (px, py) inside the shield line, widened by `pad` px (a body radius)? */
export function isOnShield(shield, px, py, pad = 0) {
    const d = Math.hypot(px - shield.x, py - shield.y);
    if (Math.abs(d - SHIELD.radius) > SHIELD.thickness / 2 + pad) return false;
    return angleDiff(Math.atan2(py - shield.y, px - shield.x), shield.angle) <= SHIELD.halfArc + pad / SHIELD.radius;
}

/** Is (px, py) inside the shield's circle (where its owner hides)? */
export function isInsideShield(shield, px, py) {
    return Math.hypot(px - shield.x, py - shield.y) < SHIELD.radius - SHIELD.thickness / 2;
}

/** Does the straight line from (ax, ay) to (bx, by) cross the shield line? */
export function doesLineCrossShield(shield, ax, ay, bx, by) {
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (isOnShield(shield, ax + (bx - ax) * t, ay + (by - ay) * t)) return true;
    }
    return false;
}

/** An animal walking into the shield line is put back to the side it came from: it has to go around. */
export function pushOutOfShield(shield, unit, bodyRadius) {
    if (!isOnShield(shield, unit.x, unit.y, bodyRadius)) return;
    const dx = unit.x - shield.x, dy = unit.y - shield.y;
    const d = Math.hypot(dx, dy) || 1;
    const outside = d >= SHIELD.radius;
    const to = outside
        ? SHIELD.radius + SHIELD.thickness / 2 + bodyRadius + 1
        : Math.max(0, SHIELD.radius - SHIELD.thickness / 2 - bodyRadius - 1);
    unit.x = shield.x + dx / d * to;
    unit.y = shield.y + dy / d * to;
}

/** The half circle on the ground: thicker and brighter while strong, flashes when hit. */
export function drawShield(ctx, shield, now) {
    const part = Math.max(0, shield.health / shield.maxHealth);
    const own = shield.owner === UNIT_TYPE.USER;
    const color = own ? '120, 200, 255' : '255, 120, 90';
    const flash = now - shield.hitAt < 120;
    const from = shield.angle - SHIELD.halfArc, to = shield.angle + SHIELD.halfArc;
    ctx.save();
    ctx.lineCap = 'round';
    // glow
    ctx.beginPath();
    ctx.arc(shield.x, shield.y, SHIELD.radius, from, to);
    ctx.strokeStyle = `rgba(${color}, ${0.15 + 0.2 * part})`;
    ctx.lineWidth = SHIELD.thickness + 8;
    ctx.stroke();
    // the line
    ctx.beginPath();
    ctx.arc(shield.x, shield.y, SHIELD.radius, from, to);
    ctx.strokeStyle = flash ? 'rgba(255, 255, 255, 0.95)' : `rgba(${color}, ${0.45 + 0.5 * part})`;
    ctx.lineWidth = 3 + (SHIELD.thickness - 3) * part;
    ctx.stroke();
    // health left: a thin arc along the outside
    ctx.beginPath();
    ctx.arc(shield.x, shield.y, SHIELD.radius + SHIELD.thickness / 2 + 4, from, from + (to - from) * part);
    ctx.strokeStyle = `rgba(${color}, 0.9)`;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawShieldLabel(ctx, shield, part, color, flash);
    ctx.restore();
}

/**
 * Over the middle of the line: a health bar, the health left and the seconds left before the drain
 * takes the rest ("112 HP · 6.0s"), counting down.
 */
function drawShieldLabel(ctx, shield, part, color, flash) {
    const health = Math.max(0, shield.health);
    const secondsLeft = health / SHIELD.health * SHIELD.life / 1000;
    const out = SHIELD.radius + SHIELD.thickness / 2 + 18;
    const x = shield.x + Math.cos(shield.angle) * out;
    const y = shield.y + Math.sin(shield.angle) * out;
    const width = 56, barH = 5;
    ctx.save();
    // bar
    ctx.fillStyle = 'rgba(20, 30, 32, 0.8)';
    ctx.fillRect(x - width / 2 - 1, y - 1, width + 2, barH + 2);
    ctx.fillStyle = flash ? '#ffffff' : `rgb(${color})`;
    ctx.fillRect(x - width / 2, y, width * part, barH);
    // text
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(20, 30, 32, 0.85)';
    const text = `${Math.ceil(health)} HP · ${secondsLeft.toFixed(1)}s`;
    ctx.strokeText(text, x, y - 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, x, y - 2);
    ctx.restore();
}

/** A shield lying on the ground as loot (origin at its spot): a small curved plate. */
export function drawShieldLoot(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 8, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = '#2a1a12';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 8, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = '#78c8ff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
}
