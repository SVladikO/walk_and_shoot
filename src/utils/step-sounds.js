/**
 * Footstep sounds of units, made in code (no sound files): each mission's land sounds different under the feet.
 *  - desert and jungle: land - a soft tap and a crackle of dry leaves,
 *  - snow: snow - an icy crust breaking: a sharp crack, then the soft snow under it.
 * Hear them on the sound check page (/sounds, IDs 501-502).
 *
 * loadStepSounds(theme) builds the steps of the mission's land when a level starts (game.js).
 * Steps play on each footprint (game.js, footprints.onPrint): the player's own, and enemy soldiers'
 * when they are close to the player. Animals and critters are silent.
 */
import {game} from './game';
import {getAudio} from './animal-sounds';

export const STEP_SURFACE = {SNOW: 'snow', LAND: 'land'};

/** The ground under the feet in each mission's land (level.theme). */
const SURFACE_OF_THEME = {
    desert: STEP_SURFACE.LAND,   // boots on hard desert ground
    snow: STEP_SURFACE.SNOW,
    jungle: STEP_SURFACE.LAND,
};

const VARIANTS = 4;           // steps per surface: a random one each time, so walking does not sound like a loop
const HEAR_DISTANCE = 450;    // px - steps are quiet: farther than that nobody hears them

/** Simple one-pole filters over a sample array, in place. */
function lowPass(data, sampleRate, cutoff) {
    const a = 1 - Math.exp(-2 * Math.PI * cutoff / sampleRate);
    let y = 0;
    for (let i = 0; i < data.length; i++) data[i] = y += a * (data[i] - y);
}

function highPass(data, sampleRate, cutoff) {
    const a = Math.exp(-2 * Math.PI * cutoff / sampleRate);
    let prevX = 0, prevY = 0;
    for (let i = 0; i < data.length; i++) {
        const x = data[i];
        data[i] = prevY = a * (prevY + x - prevX);
        prevX = x;
    }
}

/** Envelope: rises in `attack` s, then decays exponentially with `decay` s time constant, starting at `at` s. */
const envelope = (t, at, attack, decay) => t < at ? 0
    : t < at + attack ? (t - at) / attack
        : Math.exp(-(t - at - attack) / decay);

/** Normalize to the peak `volume`. */
function normalize(data, volume) {
    let peak = 0;
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
    if (peak > 0) for (let i = 0; i < data.length; i++) data[i] *= volume / peak;
}

/**
 * A step from parts, all optional. A step is two touches: the heel, then the toe a little later and softer.
 *  - grains: {density, gain, attack, decay, hp, lp} - noise made of separate grains (snow crunch, gravel),
 *  - thud: {pitch, gain, decay, lp} - the low body of the boot hitting the ground,
 *  - rustle: {density, gain, hp, at, decay} - leaves and twigs after the step,
 *  - toe: {at, gain} - when the toe touches (s, plus a little random) and how loud against the heel.
 */
function stepOf({length, toe = {at: 0.08, gain: 0.6}, grains, thud, rustle, volume = 0.75}) {
    return {
        length,
        make(data, sr, rnd) {
            const toeAt = toe.at + rnd() * 0.03;
            const n = data.length;
            const touch = (t, attack, decay) => envelope(t, 0, attack, decay) + toe.gain * envelope(t, toeAt, attack, decay);
            const add = (part, filter) => {
                filter(part);
                for (let i = 0; i < n; i++) data[i] += part[i];
            };
            data.fill(0);
            if (grains) add(Float32Array.from({length: n}, (_, i) => {
                const g = rnd() < grains.density ? rnd() * 2 - 1 : (rnd() * 2 - 1) * 0.15;
                return g * grains.gain * touch(i / sr, grains.attack, grains.decay);
            }), part => {
                highPass(part, sr, grains.hp);
                lowPass(part, sr, grains.lp * (0.85 + rnd() * 0.3));
            });
            if (thud) {
                const pitch = thud.pitch * (0.85 + rnd() * 0.3);
                add(Float32Array.from({length: n}, (_, i) => {
                    const t = i / sr;
                    return ((rnd() * 2 - 1) * 0.5 + Math.sin(2 * Math.PI * pitch * t)) * thud.gain * touch(t, 0.004, thud.decay);
                }), part => lowPass(part, sr, thud.lp));
            }
            if (rustle) add(Float32Array.from({length: n}, (_, i) =>
                (rnd() < rustle.density ? rnd() * 2 - 1 : 0) * rustle.gain * envelope(i / sr, rustle.at, 0.02, rustle.decay)
            ), part => highPass(part, sr, rustle.hp));
            normalize(data, volume);
        },
    };
}

/** How each surface sounds: {length, make(data, sampleRate, rnd)} that writes one step into `data`. */
const SURFACES = {
    // Snow: an icy crust breaking - a sharp crack, then the soft snow under it.
    [STEP_SURFACE.SNOW]: stepOf({length: 0.3, toe: {at: 0.08, gain: 0.5},
        grains: {density: 0.05, gain: 2, attack: 0.002, decay: 0.02, hp: 2500, lp: 10000},
        rustle: {density: 0.5, gain: 0.35, hp: 600, at: 0.03, decay: 0.07}}),
    // Land: a soft tap on earth and a crackle of dry leaves.
    [STEP_SURFACE.LAND]: stepOf({length: 0.2, toe: {at: 0.05, gain: 0.4},
        thud: {pitch: 110, gain: 0.5, decay: 0.015, lp: 600},
        rustle: {density: 0.2, gain: 0.6, hp: 3000, at: 0.01, decay: 0.05}}),
};

/** Seeded random: the same steps every load. */
function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

const loaded = new Map();   // surface -> [AudioBuffer]: built once, kept for the next missions on that land
let current = null;          // the surface of the mission being played

/** Build the steps of a surface (or take them from the cache). */
function buildStepSounds(ctx, surface) {
    if (loaded.has(surface)) return loaded.get(surface);
    const {length, make} = SURFACES[surface];
    const seed = [...surface].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) >>> 0;
    const buffers = Array.from({length: VARIANTS}, (_, v) => {
        const buffer = ctx.createBuffer(1, Math.ceil(length * ctx.sampleRate), ctx.sampleRate);
        make(buffer.getChannelData(0), ctx.sampleRate, seededRandom(seed + v * 104729));
        return buffer;
    });
    loaded.set(surface, buffers);
    return buffers;
}

/** Load the footsteps of the mission's land (level.theme). Called when a level starts. */
export function loadStepSounds(theme) {
    current = SURFACE_OF_THEME[theme] || STEP_SURFACE.LAND;
    const ctx = getAudio();
    if (ctx) buildStepSounds(ctx, current);
}

/** One step from `buffers` into `out` at time t, a little different every time. */
function playStep(ctx, out, buffers, t) {
    const source = ctx.createBufferSource();
    source.buffer = buffers[Math.floor(Math.random() * buffers.length)];
    source.playbackRate.value = 0.92 + Math.random() * 0.16;
    source.connect(out);
    source.start(t);
}

/** Sound check: a short walk of `steps` steps on a surface, into `out` from time t. */
export function playStepWalk(ctx, out, t, surface, steps = 5, gap = 0.34) {
    const buffers = buildStepSounds(ctx, surface);
    for (let i = 0; i < steps; i++) playStep(ctx, out, buffers, t + i * gap);
}

/** Loudness of a step next to the player at volume level 5 (game.js plays the player's own steps at 0.25 of it). */
export const STEP_LOUDNESS = 0.35;

/**
 * One step of a unit at (x, y) on the current mission's land. Quieter far from the player.
 * loud: times louder (1 - a walk, more for a run). hearDistance: px - farther from the player it is not heard.
 */
export function playStepSound(x, y, loud = 1, hearDistance = HEAR_DISTANCE) {
    const level = game.shootVolume ?? 0;
    if (!current || level <= 0 || !game.user) return;
    const distance = Math.hypot(x - game.user.x, y - game.user.y);
    if (distance > hearDistance) return;
    const ctx = getAudio();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5) * STEP_LOUDNESS * loud * (1 - distance / hearDistance);
    out.connect(ctx.destination);
    playStep(ctx, out, buildStepSounds(ctx, current), ctx.currentTime + 0.005);
}
