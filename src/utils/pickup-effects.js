/**
 * Taking something: the item jumps up from the ground and flies into the player in an arc,
 * shrinking, then a ring of light and sparkles bursts around the player in the item's colour,
 * with a short rising chime.
 */
import {BOTTLE, drawBottle} from './pickups';
import {drawDroppedGun} from './sprites';
import {getAudio, tone} from './animal-sounds';
import {game} from './game';

const FLY_TIME = 380;     // ms from the ground into the player
const BURST_TIME = 520;   // ms of the ring and sparkles after that
export const PICKUP_EFFECT_TIME = FLY_TIME + BURST_TIME;

const COLOR = {
    [BOTTLE.HEALTH]: '122, 211, 107',
    [BOTTLE.DAMAGE]: '243, 154, 30',
    [BOTTLE.GRENADE]: '214, 224, 150',
    [BOTTLE.MINE]: '255, 211, 74',
    [BOTTLE.SHIELD]: '120, 200, 255',
    GUN: '143, 211, 255',
};

/** item: a bottle {type, count, x, y} or a gun {weapon, x, y, angle}. */
export function createPickupEffect(item, now) {
    playPickupSound(item.weapon ? 'GUN' : item.type);
    return {item, fromX: item.x, fromY: item.y, at: now, seed: Math.random() * 10};
}

export function drawPickupEffect(ctx, effect, user, now) {
    const t = now - effect.at;
    const {item} = effect;
    const color = COLOR[item.weapon ? 'GUN' : item.type] || COLOR.GUN;
    if (t < FLY_TIME) {
        // arc from the spot to the player, shrinking and spinning a bit
        const k = t / FLY_TIME;
        const ease = k * k * (3 - 2 * k);
        const x = effect.fromX + (user.x - effect.fromX) * ease;
        const y = effect.fromY + (user.y - effect.fromY) * ease - Math.sin(k * Math.PI) * 40;
        const scale = 1.15 - 0.75 * k;
        ctx.save();
        // glow trail
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
        glow.addColorStop(0, `rgba(${color}, 0.55)`);
        glow.addColorStop(1, `rgba(${color}, 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(x - 26, y - 26, 52, 52);
        ctx.translate(x, y);
        ctx.rotate(Math.sin(k * Math.PI) * 0.5);
        ctx.scale(scale, scale);
        ctx.translate(-x, -y);
        if (item.weapon) {
            drawDroppedGun(ctx, item.weapon, x, y, item.angle || 0, false, now);
        } else {
            drawBottle(ctx, {x, y, type: item.type, count: item.count}, now, false);
        }
        ctx.restore();
        return;
    }
    const k = (t - FLY_TIME) / BURST_TIME;
    if (k >= 1) return;
    ctx.save();
    // ring of light spreading from the player
    ctx.beginPath();
    ctx.arc(user.x, user.y, 18 + k * 34, 0, Math.PI * 2);
    ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.strokeStyle = `rgba(${color}, ${0.9 * (1 - k)})`;
    ctx.stroke();
    // flash on the body
    if (k < 0.3) {
        const flash = ctx.createRadialGradient(user.x, user.y, 0, user.x, user.y, 36);
        flash.addColorStop(0, `rgba(255, 255, 240, ${0.6 * (1 - k / 0.3)})`);
        flash.addColorStop(1, `rgba(${color}, 0)`);
        ctx.fillStyle = flash;
        ctx.fillRect(user.x - 36, user.y - 36, 72, 72);
    }
    // sparkles flying out and up
    ctx.fillStyle = `rgba(${color}, ${1 - k})`;
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + effect.seed;
        const r = 16 + k * 36;
        const sx = user.x + Math.cos(a) * r;
        const sy = user.y + Math.sin(a) * r * 0.7 - k * 14;
        const size = 3.5 * (1 - k) + 1;
        ctx.beginPath();   // little 4-point star
        ctx.moveTo(sx, sy - size * 1.6);
        ctx.lineTo(sx + size * 0.45, sy - size * 0.45);
        ctx.lineTo(sx + size * 1.6, sy);
        ctx.lineTo(sx + size * 0.45, sy + size * 0.45);
        ctx.lineTo(sx, sy + size * 1.6);
        ctx.lineTo(sx - size * 0.45, sy + size * 0.45);
        ctx.lineTo(sx - size * 1.6, sy);
        ctx.lineTo(sx - size * 0.45, sy - size * 0.45);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

/** Short rising chime; a gun gets a metal click-clack instead of the last note. */
function playPickupSound(kind) {
    const level = game.shootVolume ?? 0;
    if (level <= 0) return;
    const ctx = getAudio();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5) * 0.6;
    out.connect(ctx.destination);
    playPickupChime(ctx, out, ctx.currentTime + 0.01, kind);
}

/** The chime itself into `out` from time t. kind: a BOTTLE type or 'GUN'. */
export function playPickupChime(ctx, out, t, kind) {
    const notes = kind === BOTTLE.HEALTH ? [660, 880, 1320] : kind === 'GUN' ? [440, 660] : [520, 780, 1040];
    notes.forEach((f, i) =>
        tone(ctx, out, {type: 'triangle', points: [[0, f]], start: t + i * 0.07, length: 0.12, volume: 0.25}));
    if (kind === 'GUN') {
        [0.16, 0.24].forEach(d =>
            tone(ctx, out, {type: 'square', points: [[0, 1800], [0.02, 900]], start: t + d, length: 0.04, volume: 0.15}));
    }
}
