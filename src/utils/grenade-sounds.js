/**
 * 4 sounds for the explosion of a normal grenade (Web Audio, no sound files).
 *
 * Pick one with GRENADE_SOUND_VARIANT below: 0..3 (index in GRENADE_SOUNDS).
 * Set it to 'cycle' to try them all in game: every grenade thrown gets the next one, and its name
 * is written under the grenade.
 *
 * Each sound: (ctx, out, t) => schedule it into `out` (already set for volume and distance) from time t.
 */
import {tone} from './animal-sounds';

export const GRENADE_SOUND_VARIANT = 'cycle';   // 0..3, or 'cycle' to hear a different one each grenade

let hissBuffer = null;   // 2 s of white noise, looped

/**
 * The "chshhhh": broadband noise between `low` Hz (high-pass) and a low-pass sliding from `from` to `to` Hz,
 * rising in `attack` s, holding a little, then fading out over the rest of `length` s.
 */
function hiss(ctx, out, {start, length, volume, from = 6000, to = 1500, low = 300, attack = 0.01, hold = 0}) {
    if (!hissBuffer || hissBuffer.sampleRate !== ctx.sampleRate) {
        hissBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = hissBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = hissBuffer;
    source.loop = true;
    const highPass = ctx.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.value = low;
    const lowPass = ctx.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.Q.value = 0.5;
    lowPass.frequency.setValueAtTime(from, start);
    lowPass.frequency.exponentialRampToValueAtTime(to, start + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    if (hold) gain.gain.setValueAtTime(volume, start + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(highPass).connect(lowPass).connect(gain).connect(out);
    source.start(start, Math.random() * 1.5);
    source.stop(start + length + 0.02);
}

/** Low thump of the blast: a sine dropping from `from` to `to` Hz. */
const thump = (ctx, out, t, {from = 130, to = 35, length = 0.6, volume = 0.9} = {}) =>
    tone(ctx, out, {points: [[0, from], [length * 0.6, to]], start: t, length, volume});

/** A rumble: dark noise, the low body of the blast. */
const rumble = (ctx, out, t, {length = 1, volume = 0.6, from = 900, to = 120} = {}) =>
    hiss(ctx, out, {start: t, length, volume, from, to, low: 40});

// Every one is a real explosion with a "chshhhh" noise tail - no tones above the low thump.
export const GRENADE_SOUNDS = [
    {
        name: '#0 Long chshhhhhh',
        about: 'bang with a very long hiss that slowly gets darker',
        play(ctx, out, t) {
            thump(ctx, out, t, {length: 0.7});
            rumble(ctx, out, t, {length: 1.2, volume: 0.5});
            hiss(ctx, out, {start: t, length: 2.8, volume: 0.55, from: 8000, to: 600, hold: 0.25});
        },
    },
    {
        name: '#1 Pressure wave',
        about: 'bang, then the hiss swells up and rolls away',
        play(ctx, out, t) {
            thump(ctx, out, t, {length: 0.7});
            hiss(ctx, out, {start: t, length: 0.1, volume: 0.8, from: 7000, to: 3000, low: 1000});
            hiss(ctx, out, {start: t + 0.03, length: 1.8, volume: 0.6, from: 5000, to: 900, attack: 0.25, hold: 0.15});
            rumble(ctx, out, t, {length: 1.3, volume: 0.5});
        },
    },
    {
        name: '#2 Two layers',
        about: 'bang, a bright hiss dying fast over a dark one dying slow',
        play(ctx, out, t) {
            thump(ctx, out, t);
            rumble(ctx, out, t, {length: 1.0});
            hiss(ctx, out, {start: t, length: 0.7, volume: 0.6, from: 9000, to: 4000, low: 2500});
            hiss(ctx, out, {start: t, length: 2.0, volume: 0.45, from: 3000, to: 600, low: 200});
        },
    },
    {
        name: '#3 Far away',
        about: 'softer, duller boom with a long soft hiss',
        play(ctx, out, t) {
            thump(ctx, out, t, {from: 90, length: 0.8, volume: 0.7});
            rumble(ctx, out, t, {length: 1.4, volume: 0.6, from: 500, to: 90});
            hiss(ctx, out, {start: t + 0.05, length: 2.0, volume: 0.3, from: 3500, to: 800, attack: 0.1});
        },
    },
];

let cycleIndex = 0;

/**
 * Which sound a new grenade will make: GRENADE_SOUND_VARIANT, or in 'cycle' mode the next one in turn.
 * Returns an index into GRENADE_SOUNDS (the grenade keeps it and shows its name).
 */
export function nextGrenadeSound() {
    if (GRENADE_SOUND_VARIANT !== 'cycle') return GRENADE_SOUNDS[GRENADE_SOUND_VARIANT] ? GRENADE_SOUND_VARIANT : 0;
    return cycleIndex++ % GRENADE_SOUNDS.length;
}
