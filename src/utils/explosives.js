/**
 * Player explosives.
 *   GRENADE (key E) - thrown to the mouse (up to GRENADE.range), flies over walls and can land on
 *                     top of one, explodes GRENADE.fuse ms (3 s) after the throw, counting the seconds down above it.
 *   MINE    (key X) - put under the player. Armed after MINE.armTime ms,
 *                     blows up when an enemy or animal steps close to it.
 *   SHOCK_GRENADE (key R) - thrown like a grenade; when it goes off, lightning arcs from it into everyone
 *                     around (SHOCK_GRENADE.radius), hurting them and stunning enemies for a moment. Walls stay.
 *   SHOCK_MINE (key C) - put like a mine; when someone steps on it, lightning shoots from it into everyone around.
 * A grenade hurts everyone in its radius, whoever threw it: the player, the thrower and other enemies.
 * 5% of grenades are powerful (every ring twice as wide, a louder bang); 5% go off with an annoying sound.
 * A mine hurts every enemy in the radius, and the player too (half damage), so keep away.
 * A blast (grenade, rocket, mine, shock) sets off every mine in its radius, anybody's: a grenade thrown on a mine
 * makes both go off, and mines next to each other go off one after another, each with its own damage.
 * Enemy gunners throw the same grenades at the player (1-2 each), and some put mines on their way:
 * an enemy mine goes off when the player or an animal steps on it (gangsters know where theirs are).
 */
import {game} from './game';
import {GRENADE_SOUNDS, nextGrenadeSound} from './grenade-sounds';
import {ZAP_SOUNDS, nextZapSound} from './zap-sounds';

/**
 * Grenade damage rings (both kinds): full damage within 30 px of the blast, 50% within 50 px, 5% within 70 px,
 * none farther. All three are drawn on the ground where it lands.
 */
const GRENADE_RINGS = [[30, 1], [50, 0.5], [70, 0.05]];   // [px, share of full damage]
const ringSteps = full => GRENADE_RINGS.map(([px, share]) => [px, Math.round(full * share * 10) / 10]);

// Every grenade (anybody's, both kinds) is rolled when thrown:
const POWER_CHANCE = 0.05;      // a powerful one: every ring twice as wide, and a louder bang
const POWER_RING_SCALE = 2;     // ring radius multiplier
const POWER_LOUDNESS = 1.8;     // times louder
const ODD_SOUND_CHANCE = 0.05;  // a dud of a sound: it goes off with an annoying honk and squeak

/**
 * The settings a grenade goes off with: its kind's, wider rings when it is a powerful one,
 * plus how it sounds ({loud, oddSound, soundVariant}) - explode() and shock() take this object.
 */
export function grenadeConfig(grenade) {
    const base = grenade.shock ? SHOCK_GRENADE : GRENADE;
    const sound = {oddSound: grenade.oddSound, soundVariant: grenade.soundVariant};
    if (!grenade.powerful) return {...base, ...sound};
    return {
        ...base,
        radius: base.radius * POWER_RING_SCALE,
        damageSteps: base.damageSteps.map(([px, damage]) => [px * POWER_RING_SCALE, damage]),
        loud: POWER_LOUDNESS,
        ...sound,
    };
}

export const GRENADE = {
    label: 'Grenade',
    range: 420,           // px - longest throw
    flightTime: 650,      // ms in the air
    fuse: 3000,           // ms from the throw to the explosion: a 3-2-1 countdown shows above it
    radius: 70,
    damage: 50,
    damageSteps: ringSteps(50),   // 50 / 25 / 2.5, see GRENADE_RINGS
    soundDistance: 900,
    selfDamage: 1,        // share of damage the player takes from own grenades: all of it
    blockRadius: 60,      // px - walls this close to the blast are damaged too
    blockDamage: 80,      // wall damage in the middle (half at the edge); a wall has 120
};

export const MINE = {
    label: 'Mine',
    armTime: 1000,        // ms before the mine works
    triggerRadius: 34,    // px - an enemy this close sets it off
    radius: 90,
    damage: 34,
    soundDistance: 900,
    selfDamage: 0.5,
};

export const SHOCK_GRENADE = {
    label: 'Shock grenade',
    radius: 70,
    damageSteps: ringSteps(48),   // 48 / 24 / 2.4, see GRENADE_RINGS
    stunTime: 1500,       // ms enemies stand still, shaking
    soundDistance: 700,
    selfDamage: 1,
};

export const SHOCK_MINE = {
    label: 'Shock mine',
    armTime: 1000,
    triggerRadius: 34,
    radius: 120,
    damageSteps: [[60, 38], [120, 20]],
    stunTime: 2000,
    soundDistance: 700,
    selfDamage: 0.5,
};

export const START_GRENADES = 3;
export const START_MINES = 2;
export const START_SHOCK_GRENADES = 2;
export const START_SHOCK_MINES = 1;

const OUTLINE = '#2a1a12';

/**
 * Where a grenade thrown from (fromX, fromY) to (toX, toY) lands: at the target, no further than the range.
 * It flies over walls, so it can come down behind one or on top of one; it stays inside the map.
 */
export function getGrenadeLanding(fromX, fromY, toX, toY) {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    const distance = Math.min(GRENADE.range, Math.hypot(toX - fromX, toY - fromY));
    let x = fromX + Math.cos(angle) * distance;
    let y = fromY + Math.sin(angle) * distance;
    if (game?.boardWidthTo) {
        x = Math.min(Math.max(x, game.boardWidthFrom), game.boardWidthTo);
        y = Math.min(Math.max(y, game.boardHeightFrom), game.boardHeightTo);
    }
    return {x, y};
}

/** owner: UNIT_TYPE.USER (hurts enemies) or UNIT_TYPE.UNIT (an enemy's: hurts the player). shock: a shock grenade. */
export function createGrenade(fromX, fromY, toX, toY, now, owner, shock = false) {
    const landing = getGrenadeLanding(fromX, fromY, toX, toY);
    return {
        owner,
        shock,
        fromX, fromY,
        toX: landing.x, toY: landing.y,
        x: fromX, y: fromY,
        thrownAt: now,
        explodeAt: now + GRENADE.fuse,
        powerful: Math.random() < POWER_CHANCE,
        oddSound: Math.random() < ODD_SOUND_CHANCE,
        soundVariant: shock ? nextZapSound() : nextGrenadeSound(),   // which of the 10 sounds it goes off with
    };
}

/** Move a grenade along its arc. Returns true when it must explode. */
export function updateGrenade(grenade, now) {
    const t = Math.min(1, (now - grenade.thrownAt) / GRENADE.flightTime);
    grenade.x = grenade.fromX + (grenade.toX - grenade.fromX) * t;
    grenade.y = grenade.fromY + (grenade.toY - grenade.fromY) * t;
    // up in the air in the middle of the throw, higher for long throws so it clears the walls
    const arc = 40 + 50 * Math.min(1, Math.hypot(grenade.toX - grenade.fromX, grenade.toY - grenade.fromY) / GRENADE.range);
    grenade.height = Math.sin(t * Math.PI) * arc;
    return now >= grenade.explodeAt;
}

/** owner: UNIT_TYPE.USER or UNIT_TYPE.UNIT (an enemy's mine). shock: a shock mine. */
export function createMine(x, y, now, owner, shock = false) {
    return {x, y, placedAt: now, owner, shock};
}

const mineConfig = mine => mine.shock ? SHOCK_MINE : MINE;

export function isMineArmed(mine, now) {
    return now - mine.placedAt >= mineConfig(mine).armTime;
}

/** Did one of the living `walkers` step on the armed mine? */
export function isMineTriggered(mine, walkers, now) {
    return isMineArmed(mine, now)
        && walkers.some(walker => !walker.isDead() && Math.hypot(walker.x - mine.x, walker.y - mine.y) <= mineConfig(mine).triggerRadius);
}

export function drawGrenade(ctx, grenade, now) {
    const {x, y} = grenade;
    const height = grenade.height || 0;
    const left = grenade.explodeAt - now;
    // damage zones on the ground where it lands (shown from the throw on), blinking faster near the end
    const landed = now - grenade.thrownAt >= GRENADE.flightTime;
    const blink = landed ? 0.5 + 0.5 * Math.sin(now / Math.max(40, left / 6)) : 0;
    drawGrenadeZones(ctx, grenade.toX, grenade.toY, landed ? 0.75 + 0.25 * blink : 0.55, grenade.shock,
        grenadeConfig(grenade).damageSteps);
    ctx.save();

    // shadow on the ground
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 6, Math.max(2, 7 - height / 18), Math.max(1.5, 3 - height / 45), 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40, 20, 10, 0.3)';
    ctx.fill();

    ctx.translate(x, y - height);
    ctx.rotate((now - grenade.thrownAt) / 60 * (height > 1 ? 1 : 0));

    // body
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 8.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = grenade.shock ? '#2f5fae' : '#4f5d2f';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    // grooves
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(42, 26, 18, 0.6)';
    ctx.stroke();
    // fuse cap
    ctx.fillStyle = '#9a9a8c';
    ctx.fillRect(-3, -12, 6, 4);
    ctx.strokeStyle = OUTLINE;
    ctx.strokeRect(-3, -12, 6, 4);
    if (grenade.shock) drawSparks(ctx, 0, 0, 11, now);
    ctx.restore();


    // seconds left: 3, 2, 1 above the grenade, the digit pops at each new second
    const seconds = Math.max(1, Math.ceil(left / 1000));
    const pop = 1 + 0.35 * Math.max(0, 1 - (seconds * 1000 - left) / 250);
    ctx.save();
    ctx.translate(x, y - height - 24);
    ctx.scale(pop, pop);
    ctx.font = `bold 20px 'Bebas Neue', 'Oswald', Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.9)';
    ctx.strokeText(String(seconds), 0, 0);
    ctx.fillStyle = seconds === 1 ? '#ff4a3d' : '#f6e9cf';
    ctx.fillText(String(seconds), 0, 0);
    ctx.restore();

    drawSoundName(ctx, grenade, x, y + 14);
}

/** The name of the sound the grenade will go off with, small, under it on the ground. */
function drawSoundName(ctx, grenade, x, y) {
    const text = grenade.oddSound ? 'Annoying honk'
        : (grenade.shock ? ZAP_SOUNDS : GRENADE_SOUNDS)[grenade.soundVariant]?.name ?? '';   // '#2 Pressure wave'
    ctx.save();
    ctx.font = `bold 12px 'Oswald', Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = grenade.oddSound ? '#ffb347' : grenade.shock ? '#9cc8ff' : '#f6e9cf';
    ctx.fillText(text, x, y);
    ctx.restore();
}

const ZONE_FULL = {fill: '224, 51, 43', label: '#ff6a5c'};     // full damage
const ZONE_HALF = {fill: '243, 154, 30', label: '#ffb347'};    // half damage
const ZONE_SHOCK_FULL = {fill: '90, 160, 255', label: '#9cc8ff'};
const ZONE_SHOCK_HALF = {fill: '150, 210, 255', label: '#cfe6ff'};
const ZONE_EDGE = {fill: '255, 221, 51', label: '#ffe34d'};       // 5%: a scratch, but clearly marked
const ZONE_SHOCK_EDGE = {fill: '120, 235, 255', label: '#9ff0ff'};

/**
 * The two damage zones of a grenade at (x, y): a red disc (full damage) inside an orange ring (half),
 * each with its damage number. strength 0..1 makes them stronger (blinking before the blast).
 */
/** steps: the grenade's rings [[px, damage]] (wider for a powerful one). */
export function drawGrenadeZones(ctx, x, y, strength = 1, shock = false,
                                 steps = shock ? SHOCK_GRENADE.damageSteps : GRENADE.damageSteps) {
    ctx.save();
    // from the outside in, so the inner zone is on top
    const zones = shock ? [ZONE_SHOCK_FULL, ZONE_SHOCK_HALF, ZONE_SHOCK_EDGE] : [ZONE_FULL, ZONE_HALF, ZONE_EDGE];
    const dashes = [[], [6, 5], [3, 4]];   // full: solid ring, 50%: dashed, 5%: dotted
    [...steps].reverse().forEach(([radius, damage], i, outsideIn) => {
        const innerRadius = outsideIn[i + 1]?.[0] ?? 0;
        const ring = steps.length - 1 - i;   // 0 = the inner one
        const zone = zones[Math.min(ring, zones.length - 1)];
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${zone.fill}, ${0.16 * strength})`;
        ctx.fill();
        if (ring === 2) {
            // the outer (5%) ring: a dark under-line so the bright dots show on any ground
            ctx.setLineDash([]);
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = `rgba(26, 20, 18, ${0.45 * strength})`;
            ctx.stroke();
        }
        ctx.setLineDash(dashes[Math.min(ring, dashes.length - 1)]);
        ctx.lineWidth = ring === 2 ? 2.5 : 2;
        ctx.strokeStyle = `rgba(${zone.fill}, ${(ring === 2 ? 1 : 0.85) * strength})`;
        ctx.stroke();
        ctx.setLineDash([]);
        // damage number on the right, in the middle of its zone (the grenade lies in the centre)
        ctx.globalAlpha = Math.min(1, strength + 0.15);
        ctx.font = `bold 11px 'Bebas Neue', 'Oswald', Impact, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(26, 20, 18, 0.85)';
        const tx = x + (ring === 0 ? 0 : (innerRadius + radius) / 2);   // inner number above the grenade, others in their ring
        const ty = ring === 0 ? y - 12 : y;
        ctx.strokeText(String(damage), tx, ty);
        ctx.fillStyle = zone.label;
        ctx.fillText(String(damage), tx, ty);
        ctx.globalAlpha = 1;
    });
    ctx.restore();
}

export function drawMine(ctx, mine, now) {
    const armed = isMineArmed(mine, now);
    ctx.save();
    ctx.translate(mine.x, mine.y);

    ctx.beginPath();
    ctx.ellipse(1, 3, 13, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40, 20, 10, 0.25)';
    ctx.fill();

    // flat disc
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = mine.shock ? '#2f4f86' : '#5b5f3a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -1, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = mine.shock ? '#4f7fc4' : '#7a7f52';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // light: yellow while arming, blinking red when armed
    const on = armed ? Math.sin(now / 180) > 0 : true;
    if (on) {
        ctx.beginPath();
        ctx.arc(0, -1.5, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = !armed ? '#f3d21e' : mine.shock ? '#8fd3ff' : '#ff3b2f';
        ctx.fill();
    }
    if (mine.shock && armed) drawSparks(ctx, 0, -1, 14, now);
    // an enemy's mine: a red warning ring around it (once you are close enough to see it)
    if (mine.owner === 'UNIT') {
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(255, 60, 40, ${0.55 + 0.35 * Math.sin(now / 200)})`;
        ctx.stroke();
        ctx.setLineDash([]);
    }
    ctx.restore();
}

/** Little electric sparks jumping around (x, y), r px out. */
function drawSparks(ctx, x, y, r, now) {
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 230, 255, 0.95)';
    ctx.lineWidth = 1.3;
    ctx.shadowColor = '#8fd3ff';
    ctx.shadowBlur = 6;
    const seed = Math.floor(now / 70);
    for (let i = 0; i < 3; i++) {
        const a = ((seed * 7 + i * 13) % 20) / 20 * Math.PI * 2;
        let px = x + Math.cos(a) * r * 0.5, py = y + Math.sin(a) * r * 0.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let k = 1; k <= 3; k++) {
            const t = k / 3;
            px = x + Math.cos(a) * r * (0.5 + t * 0.6) + (((seed + k * i) % 5) - 2) * 1.5;
            py = y + Math.sin(a) * r * (0.5 + t * 0.6) + (((seed * 3 + k) % 5) - 2) * 1.5;
            ctx.lineTo(px, py);
        }
        ctx.stroke();
    }
    ctx.restore();
}
