/**
 * The curse of a mystery gift (see mystery-gift.js) calls lightning down on the player: LIGHTNING_DAMAGE_SHARE of the player's health, in two strikes,
 * the first at once and the second LIGHTNING_SECOND_DELAY ms later.
 *
 * Look: a white-blue jagged bolt from above the screen with side branches, flickering 3 times,
 * a white flash over the whole view, a glowing ring on the ground, "SMITTEN" text, a scorch mark.
 * Sound: a sharp crack, then a long rolling thunder (Web Audio, no sound file).
 */
import {game} from './game';
import {getAudio, noise, tone} from './animal-sounds';
import {playAnnoyingSound} from './explosion-sound';
import {ZAP_SOUNDS, ZAP_SOUND_VARIANT} from './zap-sounds';
import {groupGain, SOUND_GROUP} from './sound-volume';

export const LIGHTNING_DAMAGE_SHARE = 0.5;   // of the player's current health
export const LIGHTNING_TIME = 1400;          // ms the strike stays on screen (text included)
export const LIGHTNING_SECOND_DELAY = 1500;  // ms between the two strikes
const BOLT_HEIGHT = 230;                     // px above the player where the bolt starts

const FLICKERS = [[0, 90], [150, 230], [300, 420]];   // ms windows when the bolt is lit

/** A jagged line from (x0, y0) to (x1, y1): points [[x, y], ...], spread px sideways. */
function jagged(x0, y0, x1, y1, segments, spread) {
    const points = [[x0, y0]];
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        points.push([x0 + (x1 - x0) * t + (Math.random() - 0.5) * spread * 2, y0 + (y1 - y0) * t]);
    }
    points.push([x1, y1]);
    return points;
}

/** A strike on (x, y): a short bolt coming down right over the player. */
export function createLightning(x, y, damage) {
    const top = y - BOLT_HEIGHT;
    const bolt = jagged(x + (Math.random() - 0.5) * 50, top, x, y, 10, 14);
    const branches = [2, 5, 7].map(i => {
        const [bx, by] = bolt[i];
        const side = Math.random() < 0.5 ? -1 : 1;
        return jagged(bx, by, bx + side * (25 + Math.random() * 30), by + 35 + Math.random() * 35, 4, 8);
    });
    return {x, y, bolt, branches, damage, label: '', startedAt: performance.now()};
}

function strokePath(ctx, points) {
    ctx.beginPath();
    points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.stroke();
}

/**
 * view: {x, y, width, height} - the world rect on the screen, for the flash.
 * at: {x, y} where the player is now: the strike stays on him while he moves.
 */
export function drawLightning(ctx, strike, now, view, at = strike) {
    const t = now - strike.startedAt;
    const lit = FLICKERS.some(([from, to]) => t >= from && t < to);
    ctx.save();

    // white flash over the whole view, strongest at the first flicker
    const flash = t < 120 ? 0.6 * (1 - t / 120) : lit ? 0.18 : 0;
    if (flash > 0) {
        ctx.fillStyle = `rgba(235, 240, 255, ${flash})`;
        ctx.fillRect(view.x, view.y, view.width, view.height);
    }
    // light around the player while the bolt is lit
    if (lit) {
        const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, 110);
        glow.addColorStop(0, 'rgba(210, 225, 255, 0.55)');
        glow.addColorStop(1, 'rgba(160, 200, 255, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(at.x - 110, at.y - 110, 220, 220);
    }
    ctx.translate(at.x - strike.x, at.y - strike.y);

    if (lit) {
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        // glow, then the hot core
        ctx.shadowColor = 'rgba(150, 190, 255, 1)';
        ctx.shadowBlur = 25;
        ctx.strokeStyle = 'rgba(160, 200, 255, 0.55)';
        ctx.lineWidth = 12;
        strokePath(ctx, strike.bolt);
        ctx.lineWidth = 5;
        strike.branches.forEach(branch => strokePath(ctx, branch));
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        strokePath(ctx, strike.bolt);
        ctx.lineWidth = 1.6;
        strike.branches.forEach(branch => strokePath(ctx, branch));
    }

    // glowing ring spreading on the ground
    if (t < 600) {
        const p = t / 600;
        ctx.beginPath();
        ctx.ellipse(strike.x, strike.y, 16 + p * 40, (16 + p * 40) * 0.45, 0, 0, Math.PI * 2);
        ctx.lineWidth = 4 * (1 - p) + 1;
        ctx.strokeStyle = `rgba(190, 215, 255, ${0.9 * (1 - p)})`;
        ctx.stroke();
    }

    // sparks around the player while it burns
    if (t < 500) {
        ctx.strokeStyle = `rgba(220, 235, 255, ${1 - t / 500})`;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4 + t / 90;
            const r = 14 + (t / 500) * 18;
            ctx.beginPath();
            ctx.moveTo(strike.x + Math.cos(a) * r, strike.y + Math.sin(a) * r);
            ctx.lineTo(strike.x + Math.cos(a + 0.3) * (r + 9), strike.y + Math.sin(a + 0.3) * (r + 9));
            ctx.stroke();
        }
    }

    // text
    const p = t / LIGHTNING_TIME;
    ctx.globalAlpha = Math.min(1, 3 * (1 - p));
    ctx.font = `bold 26px 'Bebas Neue', 'Oswald', Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1a1412';
    const y = strike.y - 70 - p * 15;   // just above the player's head
    const lines = [`⚡ −${Math.round(strike.damage)} HP`, strike.label];
    lines.forEach((text, i) => {
        ctx.font = i ? `bold 15px 'Bebas Neue', 'Oswald', Impact, sans-serif` : ctx.font;
        ctx.strokeText(text, strike.x, y + i * 20);
        ctx.fillStyle = i ? '#cfe0ff' : '#8fb8ff';
        ctx.fillText(text, strike.x, y + i * 20);
    });
    ctx.restore();
}

/** Burnt ground with a star of cracks where the bolt hit (for the map decal layer). */
export function drawLightningScorch(ctx, x, y) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 0, x, y, 34);
    g.addColorStop(0, 'rgba(25, 20, 25, 0.55)');
    g.addColorStop(1, 'rgba(25, 20, 25, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(25, 20, 25, 0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
        const a = i * Math.PI * 2 / 7 + Math.random() * 0.4;
        strokePath(ctx, jagged(x, y, x + Math.cos(a) * 40, y + Math.sin(a) * 40, 4, 4));
    }
    ctx.restore();
}

/** Thunder right above the player: crack, boom, long rumble. */
export function playThunderSound() {
    const level = game.shootVolume ?? 0;
    if (level <= 0) return;
    const ctx = getAudio();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5);
    out.connect(ctx.destination);
    playThunder(ctx, out, ctx.currentTime + 0.01);
}

/** The thunder itself into `out` from time t. */
export function playThunder(ctx, out, t) {
    noise(ctx, out, {start: t, length: 0.18, volume: 0.9, from: 6000, to: 2500, q: 0.5});    // crack
    noise(ctx, out, {start: t + 0.05, length: 0.35, volume: 0.7, from: 1500, to: 300, q: 0.6});
    tone(ctx, out, {points: [[0, 90], [0.6, 35]], start: t + 0.05, length: 0.9, volume: 0.8});  // boom
    // rolling rumble: a few low swells
    [0.2, 0.7, 1.3, 1.9].forEach((d, i) =>
        noise(ctx, out, {start: t + d, length: 1.1, volume: 0.55 - i * 0.1, from: 220, to: 70, q: 0.7}));
}

// ------------------------------------------------------------------ shock grenade / shock mine

export const ARC_TIME = 600;   // ms a lightning arc from a shock grenade or mine stays on screen

/** A lightning arc from (x0, y0) into a target, with a couple of side branches. */
export function createArc(x0, y0, x1, y1) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    const segments = Math.max(4, Math.round(length / 14));
    // the points zigzag across the arc's direction
    const angle = Math.atan2(y1 - y0, x1 - x0);
    const points = [[x0, y0]];
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const off = (Math.random() - 0.5) * Math.min(26, 6 + length / 6);
        points.push([x0 + (x1 - x0) * t - Math.sin(angle) * off, y0 + (y1 - y0) * t + Math.cos(angle) * off]);
    }
    points.push([x1, y1]);
    const branches = [Math.floor(segments / 3), Math.floor(segments * 2 / 3)].filter(i => i > 0).map(i => {
        const [bx, by] = points[i];
        const a = angle + (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.6);
        const l = 12 + Math.random() * 18;
        return [[bx, by], [bx + Math.cos(a) * l * 0.5 + (Math.random() - 0.5) * 6, by + Math.sin(a) * l * 0.5],
            [bx + Math.cos(a) * l, by + Math.sin(a) * l]];
    });
    return {points, branches, x: x1, y: y1, startedAt: performance.now()};
}

/** The arc flickers (lit 3 times), glowing blue-white, with a flash where it hits. */
export function drawArc(ctx, arc, now) {
    const t = now - arc.startedAt;
    const lit = t < 110 || (t > 170 && t < 280) || (t > 360 && t < 450);
    ctx.save();
    if (lit) {
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(140, 190, 255, 1)';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = 'rgba(150, 200, 255, 0.6)';
        ctx.lineWidth = 8;
        strokePath(ctx, arc.points);
        ctx.lineWidth = 3;
        arc.branches.forEach(branch => strokePath(ctx, branch));
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        strokePath(ctx, arc.points);
        ctx.lineWidth = 1;
        arc.branches.forEach(branch => strokePath(ctx, branch));
    }
    // flash on the target
    if (t < 300) {
        const k = t / 300;
        const glow = ctx.createRadialGradient(arc.x, arc.y, 0, arc.x, arc.y, 30);
        glow.addColorStop(0, `rgba(230, 240, 255, ${0.7 * (1 - k)})`);
        glow.addColorStop(1, 'rgba(120, 180, 255, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(arc.x - 30, arc.y - 30, 60, 60);
    }
    ctx.restore();
}

export const SHOCK_BLAST_TIME = 1100;   // ms an electric explosion stays on screen

/** A random jagged bolt from (x0, y0) out along `angle` for `length` px, zigzagging sideways. */
function radialBolt(x0, y0, angle, length) {
    const segments = Math.max(3, Math.round(length / 12));
    const points = [[x0, y0]];
    for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const off = i === segments ? 0 : (Math.random() - 0.5) * Math.min(18, 4 + length / 5);
        points.push([x0 + Math.cos(angle) * length * t - Math.sin(angle) * off,
            y0 + Math.sin(angle) * length * t + Math.cos(angle) * off]);
    }
    return points;
}

/**
 * Electric explosion of a shock grenade / mine, made once when it goes off: three sets of bolts bursting
 * out of the middle (one per flicker, so the crackle changes shape), flying sparks and little arcs
 * left crackling on the ground. drawShockBlast() works out the rest from the time alone.
 */
export function createShockBlast(x, y, radius) {
    const r = Math.max(radius, 50);
    const random = (min, max) => min + Math.random() * (max - min);
    const boltSet = () => Array.from({length: 9}, (_, i) => {
        const angle = (i / 9) * Math.PI * 2 + random(-0.3, 0.3);
        return radialBolt(x, y, angle, r * random(0.6, 1.05));
    });
    return {
        x, y, radius: r,
        startedAt: performance.now(),
        bolts: [boltSet(), boltSet(), boltSet()],
        sparks: Array.from({length: 22}, () => ({
            angle: random(0, Math.PI * 2), speed: random(r * 3, r * 8), life: random(0.25, 0.6),
            jitter: random(0, 100),
        })),
        crackles: Array.from({length: 6}, () => {
            const a = random(0, Math.PI * 2);
            const d = random(r * 0.15, r * 0.8);
            return {x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, at: random(0.3, 0.85), size: random(8, 16)};
        }),
    };
}

const SHOCK_FLICKERS = [[0, 0.1], [0.15, 0.25], [0.31, 0.42]];   // s windows when the bolts are lit

/** One electric explosion at `now`: flash, plasma ball, bolts, shockwave rings, sparks, then crackles. */
export function drawShockBlast(ctx, blast, now) {
    const t = (now - blast.startedAt) / 1000;
    const {x, y, radius: r} = blast;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // blue-white flash
    if (t < 0.14) {
        const k = t / 0.14;
        const flash = ctx.createRadialGradient(x, y, 0, x, y, r * 1.5);
        flash.addColorStop(0, `rgba(235, 245, 255, ${0.95 * (1 - k)})`);
        flash.addColorStop(0.5, `rgba(120, 180, 255, ${0.5 * (1 - k)})`);
        flash.addColorStop(1, 'rgba(80, 120, 255, 0)');
        ctx.fillStyle = flash;
        ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
    }

    // plasma ball: white core in a cyan-violet glow, flickering as it shrinks
    if (t < 0.55) {
        const k = t / 0.55;
        const flicker = 0.75 + 0.25 * Math.sin(t * 90);
        const pr = r * 0.45 * (1 - k * 0.7) * flicker;
        const ball = ctx.createRadialGradient(x, y, 0, x, y, pr);
        ball.addColorStop(0, `rgba(255, 255, 255, ${1 - k})`);
        ball.addColorStop(0.35, `rgba(150, 220, 255, ${0.85 * (1 - k)})`);
        ball.addColorStop(0.7, `rgba(120, 90, 255, ${0.45 * (1 - k)})`);
        ball.addColorStop(1, 'rgba(80, 60, 200, 0)');
        ctx.fillStyle = ball;
        ctx.beginPath();
        ctx.arc(x, y, pr, 0, Math.PI * 2);
        ctx.fill();
    }

    // bolts bursting out of the middle, a new shape at each flicker
    const flicker = SHOCK_FLICKERS.findIndex(([from, to]) => t >= from && t < to);
    if (flicker >= 0) {
        const bolts = blast.bolts[flicker];
        const fade = 1 - flicker * 0.25;
        ctx.shadowColor = 'rgba(140, 190, 255, 1)';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = `rgba(120, 170, 255, ${0.55 * fade})`;
        ctx.lineWidth = 6;
        bolts.forEach(bolt => strokePath(ctx, bolt));
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(240, 248, 255, ${fade})`;
        ctx.lineWidth = 2;
        bolts.forEach(bolt => strokePath(ctx, bolt));
    }

    // shockwave rings rolling out to the edge of the blast
    [0, 0.12].forEach(delay => {
        const k = (t - delay) / 0.45;
        if (k <= 0 || k >= 1) return;
        ctx.beginPath();
        ctx.arc(x, y, r * (0.2 + k * 0.9), 0, Math.PI * 2);
        ctx.lineWidth = 5 * (1 - k) + 1;
        ctx.strokeStyle = `rgba(150, 210, 255, ${0.85 * (1 - k)})`;
        ctx.stroke();
    });

    // sparks: cyan-white streaks flying out, jittering like they are charged
    blast.sparks.forEach(({angle, speed, life, jitter}) => {
        if (t > life) return;
        const p = t / life;
        const d = flown(speed, t, 6);
        const tail = Math.min(d, speed * 0.025);
        const wobble = Math.sin(t * 60 + jitter) * 3;
        const nx = -Math.sin(angle), ny = Math.cos(angle);
        ctx.strokeStyle = `rgba(${Math.round(200 - 80 * p)}, ${Math.round(240 - 40 * p)}, 255, ${1 - p})`;
        ctx.lineWidth = 2 * (1 - p) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * (d - tail), y + Math.sin(angle) * (d - tail));
        ctx.lineTo(x + Math.cos(angle) * d + nx * wobble, y + Math.sin(angle) * d + ny * wobble);
        ctx.stroke();
    });

    // little arcs left crackling on the ground for a moment
    ctx.shadowColor = '#8fd3ff';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.4;
    const seed = Math.floor(now / 50);
    blast.crackles.forEach((crackle, i) => {
        const k = (t - crackle.at * 0.4) / (SHOCK_BLAST_TIME / 1000 - crackle.at * 0.4);
        if (k < 0 || k >= 1 || (seed + i) % 3 === 0) return;   // they blink on and off
        ctx.strokeStyle = `rgba(210, 235, 255, ${0.9 * (1 - k)})`;
        const a = ((seed * 7 + i * 11) % 16) / 16 * Math.PI * 2;
        strokePath(ctx, radialBolt(crackle.x, crackle.y, a, crackle.size));
    });
    ctx.restore();
}

/** Distance flown after t seconds by a particle that starts at `speed` and slows down (drag k). */
const flown = (speed, t, k = 4) => speed * (1 - Math.exp(-k * t)) / k;

/** A stunned enemy: crackling sparks around its body. */
export function drawShocked(ctx, x, y, size, now) {
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 230, 255, 0.95)';
    ctx.shadowColor = '#8fd3ff';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.5;
    const seed = Math.floor(now / 60);
    for (let i = 0; i < 4; i++) {
        const a = ((seed * 5 + i * 17) % 24) / 24 * Math.PI * 2;
        const r = size * (0.7 + ((seed + i) % 3) * 0.15);
        const pts = [0, 1, 2, 3].map(k => {
            const rr = r + k * 4;
            const aa = a + (k % 2 ? 0.25 : -0.1);
            return [x + Math.cos(aa) * rr, y + Math.sin(aa) * rr];
        });
        strokePath(ctx, pts);
    }
    ctx.restore();
}

/**
 * Electric explosion sound, quieter with distance from the player. soundVariant: index in ZAP_SOUNDS (zap-sounds.js),
 * a shock grenade's own; none (a shock mine) - ZAP_SOUND_VARIANT, or sound 0 in 'cycle' mode.
 */
export function playZapSound(x, y, {loud = 1, oddSound = false, soundVariant = null} = {}) {
    const level = game.shootVolume ?? 0;
    const gain = groupGain(SOUND_GROUP.GRENADES);
    if (level <= 0 || gain <= 0) return;
    const ctx = getAudio();
    if (!ctx) return;
    const user = game.user;
    const distance = user ? Math.hypot(user.x - x, user.y - y) : 0;
    const near = Math.max(0, 1 - distance / (1100 * Math.sqrt(loud)));
    if (near <= 0) return;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5) * gain * 0.9 * near * loud;
    out.connect(ctx.destination);
    const t = ctx.currentTime + 0.01;
    if (oddSound) {
        playAnnoyingSound(ctx, out, t);
        return;
    }
    (ZAP_SOUNDS[soundVariant] ?? ZAP_SOUNDS[ZAP_SOUND_VARIANT] ?? ZAP_SOUNDS[0]).play(ctx, out, t);
}
