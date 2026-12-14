/**
 * Animal voices: real recordings (ANIMAL_RECORDINGS below), else made on the fly with Web Audio:
 *   attack - snarl, chitter, squeak, roar, growl, trumpet
 *   flee   - yelp, chirrs, quick squeaks
 *   die    - whimper / a falling cry
 * Volume follows the game sound volume and gets lower with distance from the player.
 */
import {game} from './game';
import {groupGain, SOUND_GROUP} from './sound-volume';

export const ANIMAL_VOICE = {
    RACCOON: 'RACCOON',
    WOLF: 'WOLF',
    RAT: 'RAT',
    TIGER: 'TIGER',
    BEAR: 'BEAR',
    ELEPHANT: 'ELEPHANT',
};

/**
 * Real recordings the animals play (files under public/sound/, CC0 from freesound.org - see CREDITS.txt there).
 * Other choices for each are in ANIMAL_RECORDING_CHOICES (animal-recordings.data.js); try them all on the
 * sound page (/sounds). null: the made-up voice from ANIMAL_VOICES below.
 */
export const ANIMAL_RECORDINGS = {
    attack: {
        WOLF: 'wolf/wolf_2.mp3',
        RACCOON: 'animals/raccoon_attack_1.mp3',
        RAT: 'animals/rat_attack_1.mp3',
        TIGER: 'animals/tiger_attack_1.mp3',
        BEAR: 'animals/bear_attack_1.mp3',
        ELEPHANT: 'animals/elephant_attack_1.mp3',
    },
    flee: {
        WOLF: 'animals/wolf_flee_1.mp3',
        RACCOON: 'animals/raccoon_flee_1.mp3',
        RAT: 'animals/rat_flee_1.mp3',
    },
    die: {
        WOLF: 'animals/wolf_die_1.mp3',
        RACCOON: 'animals/raccoon_die_1.mp3',
        RAT: 'animals/rat_die_1.mp3',
        TIGER: 'animals/tiger_die_1.mp3',
        BEAR: 'animals/bear_die_1.mp3',
        ELEPHANT: 'animals/elephant_die_1.mp3',
    },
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

/**
 * A natural growl "Rrrrrr": mostly raspy breath (noise through two throat formants) with a soft low voice under it,
 * rattled in uneven pulses about `roll` times a second - each a bit early or late and stronger or weaker,
 * like air flapping the throat. No steady buzzing tone, so it does not sound electric.
 * swell: "RrrrRRR" - starts low and quiet, then surges louder, higher and rougher in the second half.
 */
function growl(ctx, out, {start, length, volume, pitch = 70, roll = 26, swell = false}) {
    const surge = start + length * 0.45;   // swell: where the loud RRR begins
    const peak = start + length * 0.62;
    const rattle = ctx.createGain();   // the uneven pulses of the R
    rattle.gain.setValueAtTime(0.15, start);
    for (let p = start; p < start + length; ) {
        const period = (1 / roll) * (0.7 + Math.random() * 0.6);
        const strength = (swell && p >= surge ? 0.75 : 0.55) + Math.random() * 0.45;
        rattle.gain.setTargetAtTime(strength, p, 0.004);               // flap open
        rattle.gain.setTargetAtTime(0.12, p + period * 0.45, 0.008);   // and shut
        p += period;
    }

    const env = ctx.createGain();   // swell in, hold, fade out (swell: quiet rrrr, then the loud RRR)
    env.gain.setValueAtTime(0.0001, start);
    if (swell) {
        env.gain.exponentialRampToValueAtTime(volume * 0.3, start + 0.12);
        env.gain.setValueAtTime(volume * 0.3, surge);
        env.gain.exponentialRampToValueAtTime(volume, peak);
        env.gain.setValueAtTime(volume, start + length * 0.85);
    } else {
        env.gain.exponentialRampToValueAtTime(volume, start + 0.15);
        env.gain.setValueAtTime(volume, start + length * 0.65);
    }
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);

    const chest = ctx.createBiquadFilter();   // takes the hiss off the top
    chest.type = 'lowpass';
    chest.frequency.setValueAtTime(swell ? 900 : 1300, start);
    if (swell) {   // the mouth opens on the loud RRR
        chest.frequency.setValueAtTime(900, surge);
        chest.frequency.exponentialRampToValueAtTime(2000, peak);
    }
    chest.Q.value = 0.5;
    chest.connect(rattle).connect(env).connect(out);

    // raspy breath through two throat formants
    const breath = ctx.createBufferSource();
    breath.buffer = noiseBuffer;
    breath.loop = true;
    [[320, 1.6, 0.9], [850, 2.2, 0.45]].forEach(([freq, q, gain]) => {
        const formant = ctx.createBiquadFilter();
        formant.type = 'bandpass';
        formant.frequency.setValueAtTime(freq * (swell ? 0.85 : 1), start);
        if (swell) {
            formant.frequency.setValueAtTime(freq * 0.85, surge);
            formant.frequency.linearRampToValueAtTime(freq * 1.3, peak);
            formant.frequency.linearRampToValueAtTime(freq * 1.1, start + length);
        } else {
            formant.frequency.linearRampToValueAtTime(freq * 1.15, start + length * 0.4);
            formant.frequency.linearRampToValueAtTime(freq * 0.9, start + length);
        }
        formant.Q.value = q;
        const level = ctx.createGain();
        level.gain.value = gain * 2.2;
        breath.connect(formant).connect(level).connect(chest);
    });

    // soft low voice under it, its pitch wandering a little
    const voice = ctx.createOscillator();
    voice.type = 'triangle';
    for (let d = 0; d < length; d += 0.06) {
        const rise = swell
            ? (start + d < surge ? 0.9 : 0.9 + 0.5 * Math.min(1, (start + d - surge) / (peak - surge)))
            : 1 + 0.15 * Math.sin(d / length * Math.PI);
        voice.frequency.setValueAtTime(pitch * rise * (0.94 + Math.random() * 0.12), start + d);
    }
    const voiceLevel = ctx.createGain();
    voiceLevel.gain.value = 0.35;
    voice.connect(voiceLevel).connect(chest);

    [breath, voice].forEach(node => {
        node.start(start);
        node.stop(start + length + 0.02);
    });
}

/**
 * One dog-like bark "Rav!": a rough voice and rasp through an open "a" vowel (two formants), the pitch jumping up
 * then falling fast, the mouth closing at the end ("v"). breathy: an "h" of air before it ("Rhav").
 * vowel: 'a' (an open "av") or 'aw' (a rounder, darker "aw").
 */
function bark(ctx, out, {start, volume, pitch = 420, length = 0.2, breathy = false, vowel = 'a'}) {
    const t = start + (breathy ? 0.05 : 0);
    const mouth = ctx.createBiquadFilter();   // open, then closing for the "v"
    mouth.type = 'lowpass';
    mouth.Q.value = 0.7;
    mouth.frequency.setValueAtTime(3000, t);
    mouth.frequency.setValueAtTime(3000, t + length * 0.5);
    mouth.frequency.exponentialRampToValueAtTime(450, t + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    env.gain.setTargetAtTime(volume * 0.5, t + 0.05, 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    mouth.connect(env).connect(out);

    const formants = vowel === 'aw' ? [[580, 4, 1], [880, 5, 0.7], [2400, 6, 0.15]] : [[700, 4, 1], [1200, 5, 0.6], [2600, 6, 0.2]];
    const filters = formants.map(([freq, q, gain]) => {
        const formant = ctx.createBiquadFilter();
        formant.type = 'bandpass';
        formant.frequency.value = freq;
        formant.Q.value = q;
        const level = ctx.createGain();
        level.gain.value = gain * 3;
        formant.connect(level).connect(mouth);
        return formant;
    });

    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    const jitter = 0.95 + Math.random() * 0.1;
    voice.frequency.setValueAtTime(pitch * 0.9 * jitter, t);
    voice.frequency.exponentialRampToValueAtTime(pitch * 1.2 * jitter, t + 0.03);
    voice.frequency.exponentialRampToValueAtTime(pitch * 0.55 * jitter, t + length);
    const rasp = ctx.createBufferSource();
    rasp.buffer = noiseBuffer;
    const raspLevel = ctx.createGain();
    raspLevel.gain.value = 0.5;
    rasp.connect(raspLevel);
    filters.forEach(formant => {
        voice.connect(formant);
        raspLevel.connect(formant);
    });
    voice.start(t);
    voice.stop(t + length + 0.02);
    rasp.start(t, Math.random() * 0.5);
    rasp.stop(t + length + 0.02);

    if (breathy) noise(ctx, out, {start, length: 0.09, volume: volume * 0.35, from: 1400, to: 900, q: 0.8});   // "h"
}

// Each voice: (ctx, out, t0) => schedule the sound. ANIMAL_VOICES[event][voice] (the sounds page plays them too).
export const ANIMAL_VOICES = {
    attack: {
        WOLF: (c, o, t) => {   // "Raw... Rhav!" - two deep barks, each with a short rolled R in front
            growl(c, o, {start: t, length: 0.2, volume: 0.45, pitch: 80});
            bark(c, o, {start: t + 0.12, volume: 0.6, pitch: 320, length: 0.3, vowel: 'aw'});
            growl(c, o, {start: t + 0.5, length: 0.18, volume: 0.4, pitch: 80});
            bark(c, o, {start: t + 0.6, volume: 0.55, pitch: 300, length: 0.22, breathy: true});
        },
        RACCOON: (c, o, t) => {   // "Rrr... RAV! RHAV!" - a short growl, then two barks
            growl(c, o, {start: t, length: 0.4, volume: 0.5});
            bark(c, o, {start: t + 0.36, volume: 0.55, pitch: 430});
            bark(c, o, {start: t + 0.68, volume: 0.5, pitch: 390, breathy: true});
        },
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
    const file = ANIMAL_RECORDINGS[event]?.[voice];
    const make = ANIMAL_VOICES[event]?.[voice];
    const level = game.shootVolume ?? 0;
    const gain = groupGain(SOUND_GROUP.ANIMALS);
    if ((!make && !file) || level <= 0 || gain <= 0 || !game.user) return;
    const distance = Math.hypot(x - game.user.x, y - game.user.y);
    if (distance > HEAR_DISTANCE) return;
    const key = `${event}_${voice}`;
    const now = performance.now();
    if (now - (lastPlayed.get(key) || 0) < MIN_GAP) return;
    lastPlayed.set(key, now);

    playAnimalVoice(event, voice, Math.min(1, level / 5) * gain * 0.6 * (1 - distance / HEAR_DISTANCE));
}

/** An animal voice at `loudness` (0.6 = normal, right next to the player): its recording, else the made-up voice. */
export function playAnimalVoice(event, voice, loudness) {
    const file = ANIMAL_RECORDINGS[event]?.[voice];
    const make = ANIMAL_VOICES[event]?.[voice];
    if (file) {
        const sound = new Audio(`${process.env.PUBLIC_URL}/sound/${file}`);
        sound.volume = Math.min(1, loudness * 1.3);
        sound.play().catch(() => {});
        return;
    }
    const ctx = getAudio();
    if (!ctx || !make) return;
    const out = ctx.createGain();
    out.gain.value = loudness;
    out.connect(ctx.destination);
    make(ctx, out, ctx.currentTime + 0.01);
}
