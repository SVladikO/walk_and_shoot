/**
 * 2 sounds for the electric explosion of a shock grenade / shock mine (Web Audio, no sound files).
 *
 * Pick one with ZAP_SOUND_VARIANT below: 0 or 1 (index in ZAP_SOUNDS).
 * Set it to 'cycle' to try them all in game: every shock grenade thrown gets the next one, and its name
 * is written under the grenade. Shock mines always use ZAP_SOUND_VARIANT (sound 0 in 'cycle' mode).
 *
 * Each sound: (ctx, out, t) => schedule it into `out` (already set for volume and distance) from time t.
 */
import {noise} from './animal-sounds';
import {playBlast} from './explosion-sound';

export const ZAP_SOUND_VARIANT = 'cycle';   // 0 or 1, or 'cycle' to alternate them each grenade

const rand = (a, b) => a + Math.random() * (b - a);

/**
 * An electric "zzzzzz": detuned oscillators at `freq` Hz (gliding to `freqEnd`), chopped on and off
 * chopRate times a second (the crackle of an arc), through a band filter, with a jittery pitch;
 * swells in fast, holds a bit, fades out.
 */
export function electricBuzz(ctx, out, {start, length, volume, freq = 100, freqEnd = freq, chopRate = 31,
    filterFrom = 2600, filterTo = 1100, jitter = 0.08, types = ['sawtooth', 'sawtooth', 'square'], hold = 0.35}) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(filterFrom, start);
    filter.frequency.exponentialRampToValueAtTime(filterTo, start + length);

    const chop = ctx.createGain();   // gain swings 0..1 with the square LFO
    chop.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(chopRate, start);
    lfo.frequency.linearRampToValueAtTime(chopRate * 0.6, start + length);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.5;
    lfo.connect(lfoDepth).connect(chop.gain);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(volume, start + 0.03);
    env.gain.setValueAtTime(volume, start + length * hold);
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);

    filter.connect(chop).connect(env).connect(out);
    const muls = [1, 1.013, 2.005];
    const oscs = types.map((type, i) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        const mul = muls[i] ?? 1 + i * 0.5;
        for (let d = 0; d < length; d += 0.05) {   // the pitch jitters, like an unstable arc
            const f = freq * Math.pow(freqEnd / freq, d / length);
            osc.frequency.setValueAtTime(f * mul * (1 - jitter + Math.random() * jitter * 2), start + d);
        }
        osc.connect(filter);
        return osc;
    });
    [lfo, ...oscs].forEach(node => {
        node.start(start);
        node.stop(start + length + 0.02);
    });
}

/** Sparks popping from t for `length` s, getting rarer and quieter. */
function sparks(ctx, out, t, length, volume = 0.35, gap = [0.04, 0.13]) {
    for (let d = 0.05; d < length; d += rand(gap[0], gap[1]) * (1 + d / length)) {
        const fade = 1 - d / length;
        noise(ctx, out, {start: t + d, length: rand(0.02, 0.05), volume: volume * fade + 0.02,
            from: rand(3000, 8000), q: 1.5});
    }
}

const crack = (ctx, out, t, volume = 0.9) =>
    noise(ctx, out, {start: t, length: 0.14, volume, from: 8000, to: 3000, q: 0.6});

export const ZAP_SOUNDS = [
    {
        name: '#0 Tesla coil',
        about: 'high harsh square buzz, fast flutter',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 0.9);
            crack(ctx, out, t, 1);
            electricBuzz(ctx, out, {start: t, length: 1.2, volume: 0.45, freq: 420, freqEnd: 360, chopRate: 70,
                filterFrom: 5000, filterTo: 2500, types: ['square', 'square', 'sawtooth'], jitter: 0.15});
            sparks(ctx, out, t, 1.2, 0.4, [0.03, 0.08]);
        },
    },
    {
        name: '#1 Arc welder',
        about: 'frying sizzle, dense sparks, bang under it',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1);
            noise(ctx, out, {start: t, length: 1.5, volume: 0.35, from: 6000, to: 3500, q: 0.7});
            sparks(ctx, out, t, 1.5, 0.45, [0.015, 0.04]);
            electricBuzz(ctx, out, {start: t, length: 1.2, volume: 0.2, freq: 100, chopRate: 60});
        },
    },
];

let cycleIndex = 0;

/**
 * Which sound a new shock grenade will make: ZAP_SOUND_VARIANT, or in 'cycle' mode the next one in turn.
 * Returns an index into ZAP_SOUNDS (the grenade keeps it and shows its name).
 */
export function nextZapSound() {
    if (ZAP_SOUND_VARIANT !== 'cycle') return ZAP_SOUNDS[ZAP_SOUND_VARIANT] ? ZAP_SOUND_VARIANT : 0;
    return cycleIndex++ % ZAP_SOUNDS.length;
}
