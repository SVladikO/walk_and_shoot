/**
 * Explosion sound, made with Web Audio (no sound file): a deep thump, a rumbling roar of noise
 * and a crackle of falling debris. Louder for bigger blasts, quieter far from the player.
 */
import {game} from './game';
import {getAudio, noise, tone} from './animal-sounds';
import {GRENADE_SOUNDS} from './grenade-sounds';

const HEAR_DISTANCE = 1400;   // px - farther than that the blast is not heard

/**
 * size: the blast radius in px (bigger blast, lower and longer sound).
 * loud: times louder (a powerful grenade), heard farther too. oddSound: an annoying honk instead of the bang.
 * soundVariant: a grenade's sound, index in GRENADE_SOUNDS (grenade-sounds.js); none - the classic bang.
 */
export function playExplosionSound(x, y, size = 40, {loud = 1, oddSound = false, soundVariant = null} = {}) {
    const level = game.shootVolume ?? 0;
    if (level <= 0 || !game.user) return;
    const hearDistance = HEAR_DISTANCE * Math.sqrt(loud);
    const distance = Math.hypot(x - game.user.x, y - game.user.y);
    if (distance > hearDistance) return;
    const ctx = getAudio();
    if (!ctx) return;

    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5) * 0.9 * loud * (1 - distance / hearDistance);
    out.connect(ctx.destination);
    const t = ctx.currentTime + 0.01;
    if (oddSound) {
        playAnnoyingSound(ctx, out, t);
        return;
    }
    if (GRENADE_SOUNDS[soundVariant]) {
        GRENADE_SOUNDS[soundVariant].play(ctx, out, t);
        return;
    }
    playBlast(ctx, out, t, Math.min(1.5, Math.max(0.7, size / 60)));
}

/** The bang itself into `out` from time t: thump, roar, crack and debris. big: 0.7..1.5, a lower and longer sound. */
export function playBlast(ctx, out, t, big = 1) {
    tone(ctx, out, {points: [[0, 140 / big], [0.35, 38]], start: t, length: 0.55 * big, volume: 0.9});   // thump
    noise(ctx, out, {start: t, length: 0.9 * big, volume: 0.8, from: 1800, to: 120, q: 0.6});         // roar
    noise(ctx, out, {start: t, length: 0.25, volume: 0.5, from: 4000, to: 1500, q: 0.8});             // crack
    [0.25, 0.4, 0.55, 0.7].forEach((d, i) =>                                                          // debris
        noise(ctx, out, {start: t + d * big, length: 0.06, volume: 0.15 - i * 0.025, from: 2500, q: 2}));
}

/**
 * The annoying one: a sad kazoo "wah-wah-wah-waaah" going down, a rubber squeak and a buzzer on top.
 * Plays into `out` (already set for volume and distance) from time t.
 */
export function playAnnoyingSound(ctx, out, t) {
    [[392, 370], [370, 349], [349, 330], [330, 262]].forEach(([from, to], i) => {
        const last = i === 3;
        tone(ctx, out, {type: 'square', points: [[0, from], [last ? 0.7 : 0.2, to]], start: t + i * 0.24,
            length: last ? 0.8 : 0.22, volume: 0.32, vibrato: last ? 14 : 6});
    });
    [0, 0.12, 0.26].forEach(d =>
        tone(ctx, out, {type: 'triangle', points: [[0, 1800], [0.06, 2600], [0.1, 1500]], start: t + d, length: 0.1, volume: 0.3}));
    tone(ctx, out, {type: 'sawtooth', points: [[0, 110], [0.5, 105]], start: t + 1.05, length: 0.5, volume: 0.28});
}
