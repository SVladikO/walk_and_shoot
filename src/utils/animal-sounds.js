/**
 * Animal voices, made on the fly with Web Audio (no sound files):
 *   attack - snarl, chitter, squeak, roar, growl, trumpet
 *   flee   - yelp, chirrs, quick squeaks
 *   die    - whimper / a falling cry
 * Volume follows the game sound volume and gets lower with distance from the player.
 */
import {game} from './game';

export const ANIMAL_VOICE = {
    RACCOON: 'RACCOON',
    WOLF: 'WOLF',
    RAT: 'RAT',
    TIGER: 'TIGER',
    BEAR: 'BEAR',
    ELEPHANT: 'ELEPHANT',
};

const HEAR_DISTANCE = 700;   // px - farther than that the player does not hear the animal
const MIN_GAP = 140;         // ms - the same voice of the same kind is not repeated faster

let audio = null;
let noiseBuffer = null;
const lastPlayed = new Map();

export function getAudio() {
    if (!audio) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return null;
        audio = new Context();
        // one second of white noise for hisses and growls
        noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
}

/** A tone with a pitch curve: points [[time, frequency], ...], volume envelope attack/release. */
export function tone(ctx, out, {type = 'sine', points, start, length, volume, vibrato = 0}) {
    const osc = ctx.createOscillator();
    osc.type = type;
    points.forEach(([t, f], i) => i === 0
        ? osc.frequency.setValueAtTime(f, start + t)
        : osc.frequency.exponentialRampToValueAtTime(f, start + t));
    if (vibrato) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 9;
        depth.gain.value = vibrato;
        lfo.connect(depth).connect(osc.frequency);
        lfo.start(start);
        lfo.stop(start + length);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.03, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + length + 0.02);
}

/** Filtered noise: hiss (high band) or growl texture (low band). */
export function noise(ctx, out, {start, length, volume, from, to = from, q = 1.2}) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter).connect(gain).connect(out);
    source.start(start);
    source.stop(start + length + 0.02);
}

// Each voice: (ctx, out, t0) => schedule the sound.
const VOICES = {
    attack: {
        WOLF: (c, o, t) => {
            // low snarl, then a snap
            tone(c, o, {type: 'sawtooth', points: [[0, 140], [0.4, 120]], start: t, length: 0.45, volume: 0.35, vibrato: 18});
            noise(c, o, {start: t, length: 0.4, volume: 0.2, from: 500, q: 0.9});
            noise(c, o, {start: t + 0.45, length: 0.08, volume: 0.3, from: 1800, q: 0.8});
        },
        RACCOON: (c, o, t) => [0, 0.09, 0.18].forEach(d =>   // angry chitter
            tone(c, o, {type: 'square', points: [[0, 1400], [0.05, 1000]], start: t + d, length: 0.07, volume: 0.15})),
        RAT: (c, o, t) => tone(c, o, {points: [[0, 2600], [0.08, 3600]], start: t, length: 0.1, volume: 0.25}),
        TIGER: (c, o, t) => {
            tone(c, o, {type: 'sawtooth', points: [[0, 150], [0.35, 95]], start: t, length: 0.6, volume: 0.45, vibrato: 12});
            noise(c, o, {start: t, length: 0.55, volume: 0.35, from: 400, to: 250, q: 0.9});
        },
        BEAR: (c, o, t) => {
            tone(c, o, {type: 'sawtooth', points: [[0, 95], [0.5, 75]], start: t, length: 0.7, volume: 0.45, vibrato: 8});
            noise(c, o, {start: t, length: 0.65, volume: 0.3, from: 250, q: 1});
        },
        ELEPHANT: (c, o, t) =>   // trumpet
            tone(c, o, {type: 'sawtooth', points: [[0, 420], [0.15, 720], [0.7, 600]], start: t, length: 0.8,
                volume: 0.35, vibrato: 25}),
    },
    flee: {
        WOLF: (c, o, t) => [0, 0.16].forEach(d =>   // yelps
            tone(c, o, {type: 'triangle', points: [[0, 800], [0.07, 1300]], start: t + d, length: 0.12, volume: 0.3})),
        RACCOON: (c, o, t) => [0, 0.12].forEach(d =>   // chirrs
            tone(c, o, {type: 'triangle', points: [[0, 1700], [0.08, 2300]], start: t + d, length: 0.1, volume: 0.22,
                vibrato: 40})),
        RAT: (c, o, t) => [0, 0.07, 0.14].forEach(d =>
            tone(c, o, {points: [[0, 3200], [0.04, 3900]], start: t + d, length: 0.05, volume: 0.2})),
    },
    die: {
        WOLF: (c, o, t) =>   // short dying howl
            tone(c, o, {type: 'triangle', points: [[0, 420], [0.35, 640], [1.1, 240]], start: t, length: 1.15, volume: 0.3,
                vibrato: 6}),
        RACCOON: (c, o, t) => tone(c, o, {type: 'triangle', points: [[0, 1500], [0.4, 600]], start: t, length: 0.45,
            volume: 0.25, vibrato: 30}),
        RAT: (c, o, t) => tone(c, o, {points: [[0, 3400], [0.3, 1400]], start: t, length: 0.32, volume: 0.22}),
        TIGER: (c, o, t) => tone(c, o, {type: 'sawtooth', points: [[0, 130], [0.9, 55]], start: t, length: 1, volume: 0.4,
            vibrato: 6}),
        BEAR: (c, o, t) => tone(c, o, {type: 'sawtooth', points: [[0, 90], [0.9, 45]], start: t, length: 1, volume: 0.4,
            vibrato: 5}),
        ELEPHANT: (c, o, t) => tone(c, o, {type: 'sawtooth', points: [[0, 560], [1, 180]], start: t, length: 1.1,
            volume: 0.35, vibrato: 18}),
    },
};

/**
 * Play an animal voice at (x, y). event: 'attack' | 'flee' | 'die', voice: ANIMAL_VOICE.
 */
export function playAnimalSound(event, voice, x, y) {
    const make = VOICES[event]?.[voice];
    const level = game.shootVolume ?? 0;
    if (!make || level <= 0 || !game.user) return;
    const distance = Math.hypot(x - game.user.x, y - game.user.y);
    if (distance > HEAR_DISTANCE) return;
    const key = `${event}_${voice}`;
    const now = performance.now();
    if (now - (lastPlayed.get(key) || 0) < MIN_GAP) return;
    lastPlayed.set(key, now);

    const ctx = getAudio();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5) * 0.6 * (1 - distance / HEAR_DISTANCE);
    out.connect(ctx.destination);
    make(ctx, out, ctx.currentTime + 0.01);
}
