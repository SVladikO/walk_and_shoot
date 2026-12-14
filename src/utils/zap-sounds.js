/**
 * 10 sounds for the electric explosion of a shock grenade / shock mine (Web Audio, no sound files).
 *
 * Pick one with ZAP_SOUND_VARIANT below: 0..9 (index in ZAP_SOUNDS).
 * Set it to 'cycle' to try them all in game: every blast plays the next one and the console logs which.
 *
 * Each sound: (ctx, out, t) => schedule it into `out` (already set for volume and distance) from time t.
 */
import {noise, tone} from './animal-sounds';
import {playBlast} from './explosion-sound';

export const ZAP_SOUND_VARIANT = 'cycle';   // 0..9, or 'cycle' to hear a different one each blast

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
        name: '0 Classic zzzz - bang, then a long crackling buzz with sparks',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1.1);
            crack(ctx, out, t);
            electricBuzz(ctx, out, {start: t + 0.02, length: 1.3, volume: 0.5, freq: 95});
            electricBuzz(ctx, out, {start: t + 0.05, length: 1.05, volume: 0.25, freq: 190, chopRate: 47});
            noise(ctx, out, {start: t + 0.05, length: 1.3, volume: 0.18, from: 5000, to: 2500, q: 1.2});
            sparks(ctx, out, t, 1.3);
        },
    },
    {
        name: '1 Tesla coil - high harsh square buzz, fast flutter',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 0.9);
            crack(ctx, out, t, 1);
            electricBuzz(ctx, out, {start: t, length: 1.2, volume: 0.45, freq: 420, freqEnd: 360, chopRate: 70,
                filterFrom: 5000, filterTo: 2500, types: ['square', 'square', 'sawtooth'], jitter: 0.15});
            sparks(ctx, out, t, 1.2, 0.4, [0.03, 0.08]);
        },
    },
    {
        name: '2 Transformer blow - deep 50 Hz hum, big bang, humming fades',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1.4);
            electricBuzz(ctx, out, {start: t, length: 1.8, volume: 0.6, freq: 50, freqEnd: 45, chopRate: 100,
                filterFrom: 900, filterTo: 300, jitter: 0.02, hold: 0.5});
            electricBuzz(ctx, out, {start: t, length: 1.4, volume: 0.25, freq: 150, chopRate: 25, jitter: 0.03});
            sparks(ctx, out, t, 0.8, 0.25);
        },
    },
    {
        name: '3 Taser - loud clicking crackle (tik-tik-tik), then the bang',
        play(ctx, out, t) {
            for (let d = 0; d < 0.9; d += 0.035) {   // fast clicks
                noise(ctx, out, {start: t + d, length: 0.02, volume: 0.6 * (1 - d / 1.1), from: rand(3000, 6000), q: 0.8});
            }
            electricBuzz(ctx, out, {start: t, length: 0.9, volume: 0.35, freq: 600, chopRate: 28,
                filterFrom: 4500, filterTo: 3000, types: ['square', 'square']});
            playBlast(ctx, out, t, 1);
            crack(ctx, out, t);
        },
    },
    {
        name: '4 Plasma - sci-fi laser swoop down with a wobbling buzz',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1);
            tone(ctx, out, {points: [[0, 2400], [0.5, 70]], start: t, length: 0.6, volume: 0.45});
            tone(ctx, out, {type: 'sawtooth', points: [[0, 1200], [0.6, 60]], start: t, length: 0.65,
                volume: 0.25, vibrato: 120});
            electricBuzz(ctx, out, {start: t + 0.1, length: 1.0, volume: 0.35, freq: 130, freqEnd: 80, chopRate: 12,
                types: ['sine', 'sawtooth']});
        },
    },
    {
        name: '5 Power down - bang, then the buzz sinks like a dying machine',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1.1);
            crack(ctx, out, t);
            electricBuzz(ctx, out, {start: t + 0.02, length: 1.6, volume: 0.5, freq: 220, freqEnd: 30, chopRate: 40,
                filterFrom: 3000, filterTo: 400, hold: 0.2});
            sparks(ctx, out, t, 0.9, 0.3);
        },
    },
    {
        name: '6 Arc welder - frying sizzle, dense sparks, bang under it',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1);
            noise(ctx, out, {start: t, length: 1.5, volume: 0.35, from: 6000, to: 3500, q: 0.7});
            sparks(ctx, out, t, 1.5, 0.45, [0.015, 0.04]);
            electricBuzz(ctx, out, {start: t, length: 1.2, volume: 0.2, freq: 100, chopRate: 60});
        },
    },
    {
        name: '7 Thunderclap - lightning crack with rolling thunder and a short buzz',
        play(ctx, out, t) {
            noise(ctx, out, {start: t, length: 0.18, volume: 1, from: 7000, to: 2500, q: 0.5});
            playBlast(ctx, out, t, 1.3);
            [0.25, 0.6, 1.0].forEach((d, i) =>
                noise(ctx, out, {start: t + d, length: 0.9, volume: 0.45 - i * 0.1, from: 220, to: 70, q: 0.7}));
            electricBuzz(ctx, out, {start: t, length: 0.5, volume: 0.35, freq: 110, chopRate: 35});
        },
    },
    {
        name: '8 Capacitor discharge - bang, then a high ringing whine fading down',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1);
            crack(ctx, out, t);
            tone(ctx, out, {points: [[0, 3200], [1.2, 700]], start: t, length: 1.3, volume: 0.25, vibrato: 40});
            tone(ctx, out, {type: 'triangle', points: [[0, 1600], [1.0, 400]], start: t + 0.05, length: 1.1, volume: 0.2});
            electricBuzz(ctx, out, {start: t, length: 0.8, volume: 0.3, freq: 160, chopRate: 50});
            sparks(ctx, out, t, 0.8, 0.3);
        },
    },
    {
        name: '9 Chain lightning - three quick zaps one after another, then a buzz',
        play(ctx, out, t) {
            playBlast(ctx, out, t, 1);
            [0, 0.18, 0.34].forEach((d, i) => {
                crack(ctx, out, t + d, 0.9 - i * 0.2);
                electricBuzz(ctx, out, {start: t + d, length: 0.25, volume: 0.45 - i * 0.08, freq: 140 + i * 60,
                    chopRate: 45});
            });
            electricBuzz(ctx, out, {start: t + 0.45, length: 0.9, volume: 0.3, freq: 90, chopRate: 30});
            sparks(ctx, out, t + 0.4, 0.9, 0.3);
        },
    },
];

let cycleIndex = 0;

/** The sound to play now: the chosen ZAP_SOUND_VARIANT, or the next one in 'cycle' mode. */
export function pickZapSound() {
    if (ZAP_SOUND_VARIANT !== 'cycle') return ZAP_SOUNDS[ZAP_SOUND_VARIANT] ?? ZAP_SOUNDS[0];
    const sound = ZAP_SOUNDS[cycleIndex++ % ZAP_SOUNDS.length];
    console.log(`Shock grenade sound: ${sound.name}`);
    return sound;
}
