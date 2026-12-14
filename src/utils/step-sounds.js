/**
 * Footstep sounds of units: each mission's land sounds different under the feet.
 *  - desert: land - a soft tap and a crackle of dry leaves (made in code),
 *  - snow and jungle: 3 recorded steps each (public/sound/steps/, see CREDITS.txt there), taken in turn at random
 *    but never the same one twice in a row, so walking does not repeat one sound. Until they load, a step made in code.
 * Hear them on the sound check page (/sounds, in each mission's section: snow 501-1..3, land 502, jungle 503-1..3).
 *
 * loadStepSounds(theme) builds the steps of the mission's land when a level starts (game.js).
 * Steps play on each footprint (game.js, footprints.onPrint): the player's own, and enemy soldiers'
 * when they are close to the player. Animals and critters are silent.
 */
import {game} from './game';
import {getAudio} from './animal-sounds';
import {groupGain, SOUND_GROUP} from './sound-volume';

export const STEP_SURFACE = {SNOW: 'snow', LAND: 'land', JUNGLE: 'jungle'};

/** The ground under the feet in each mission's land (level.theme). */
const SURFACE_OF_THEME = {
    desert: STEP_SURFACE.LAND,   // boots on hard desert ground
    snow: STEP_SURFACE.SNOW,
    jungle: STEP_SURFACE.JUNGLE,
};

/** The step surface of a mission's land (level.theme): land when the theme has none of its own. */
export const stepSurfaceOfTheme = theme => SURFACE_OF_THEME[theme] || STEP_SURFACE.LAND;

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
 *  - crunch: {rate, burst, gain, attack, decay, hp, lp} - snow packing down: many tiny crackles (`rate` per s,
 *    each `burst` s long) that swell while the boot presses the snow (`attack` s) and fade (`decay` s),
 *  - rustle: {density, gain, hp, at, decay} - leaves and twigs after the step,
 *  - toe: {at, gain} - when the toe touches (s, plus a little random) and how loud against the heel.
 */
function stepOf({length, toe = {at: 0.08, gain: 0.6}, grains, thud, crunch, rustle, volume = 0.75}) {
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
            if (crunch) {
                const part = new Float32Array(n);
                for (let i = 0; i < n; i++) {
                    const env = touch(i / sr, crunch.attack, crunch.decay);
                    part[i] += (rnd() * 2 - 1) * 0.08 * env;   // the soft hiss of snow between the crackles
                    if (rnd() >= crunch.rate * env / sr) continue;
                    const amp = (0.3 + rnd() * 0.7) * env;
                    const len = Math.ceil(crunch.burst * (0.5 + rnd()) * sr);
                    for (let j = 0; j < len && i + j < n; j++) part[i + j] += (rnd() * 2 - 1) * amp * (1 - j / len);
                }
                for (let i = 0; i < n; i++) part[i] *= crunch.gain;
                add(part, p => {
                    highPass(p, sr, crunch.hp);
                    lowPass(p, sr, crunch.lp * (0.85 + rnd() * 0.3));
                });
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
    // Snow: a muffled crunch - the snow packs down under the heel, then under the toe.
    [STEP_SURFACE.SNOW]: stepOf({length: 0.34, toe: {at: 0.11, gain: 0.75},
        crunch: {rate: 900, burst: 0.003, gain: 1, attack: 0.03, decay: 0.055, hp: 350, lp: 3200},
        thud: {pitch: 70, gain: 0.25, decay: 0.03, lp: 250}}),
    // Land: a soft tap on earth and a crackle of dry leaves.
    [STEP_SURFACE.LAND]: stepOf({length: 0.2, toe: {at: 0.05, gain: 0.4},
        thud: {pitch: 110, gain: 0.5, decay: 0.015, lp: 600},
        rustle: {density: 0.2, gain: 0.6, hp: 3000, at: 0.01, decay: 0.05}}),
};
// Jungle plays recordings (RECORDINGS below); until they load, the land step.
SURFACES[STEP_SURFACE.JUNGLE] = SURFACES[STEP_SURFACE.LAND];

/** Seeded random: the same steps every load. */
function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

/** Recorded steps of a surface (public/sound/): when a surface has them, they are used instead of the made ones. */
const RECORDINGS = {
    [STEP_SURFACE.SNOW]: ['steps/snow_step_1.mp3', 'steps/snow_step_2.mp3', 'steps/snow_step_3.mp3'],
    [STEP_SURFACE.JUNGLE]: ['steps/jungle_step_1.mp3', 'steps/jungle_step_2.mp3', 'steps/jungle_step_3.mp3'],
};

const recorded = new Map();   // surface -> [AudioBuffer] once its recordings are decoded
const recording = new Map();  // surface -> Promise of its recordings ([AudioBuffer], or null when they fail to load)

/** Load the recordings of a surface (once). Resolves to its buffers, or null when it has none or they fail. */
function loadRecordings(ctx, surface) {
    if (!RECORDINGS[surface]) return Promise.resolve(null);
    if (!recording.has(surface)) recording.set(surface, Promise.all(RECORDINGS[surface].map(file =>
        fetch(`${process.env.PUBLIC_URL}/sound/${file}`)
            .then(response => {
                if (!response.ok) throw new Error(`${file}: ${response.status}`);
                return response.arrayBuffer();
            })
            .then(data => ctx.decodeAudioData(data))))
        .then(buffers => {
            recorded.set(surface, buffers);
            return buffers;
        })
        .catch(() => null));   // keep the steps made in code
    return recording.get(surface);
}

/** The steps to play on a surface now: its recordings when loaded, else the ones made in code. */
function stepBuffers(ctx, surface) {
    loadRecordings(ctx, surface);
    return recorded.get(surface) || buildStepSounds(ctx, surface);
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
    current = stepSurfaceOfTheme(theme);
    const ctx = getAudio();
    if (!ctx) return;
    buildStepSounds(ctx, current);
    loadRecordings(ctx, current);
}

const lastStep = new WeakMap();   // buffers -> index of the step played last, not to play it twice in a row

/** One step from `buffers` into `out` at time t: a random one but not the last one, a little different every time. */
function playStep(ctx, out, buffers, t) {
    const last = lastStep.get(buffers);
    let i = Math.floor(Math.random() * (buffers.length - (last === undefined ? 0 : 1)));
    if (last !== undefined && i >= last) i++;
    lastStep.set(buffers, i);
    const source = ctx.createBufferSource();
    source.buffer = buffers[i];
    source.playbackRate.value = 0.92 + Math.random() * 0.16;
    source.connect(out);
    source.start(t);
}

/** Sound check: a short walk of `steps` steps on a surface, into `out` from time t. */
export function playStepWalk(ctx, out, t, surface, steps = 5, gap = 0.34) {
    return loadRecordings(ctx, surface).then(buffers => {
        const start = Math.max(t, ctx.currentTime + 0.02);   // later than t when the recordings took time to load
        const walk = buffers || buildStepSounds(ctx, surface);
        for (let i = 0; i < steps; i++) playStep(ctx, out, walk, start + i * gap);
    });
}

/** Loudness of a step next to the player at volume level 5 (game.js plays the player's own steps at 0.25 of it). */
export const STEP_LOUDNESS = 0.35;

/**
 * One step of a unit at (x, y) on the current mission's land. Quieter far from the player.
 * loud: times louder (1 - a walk, more for a run). hearDistance: px - farther from the player it is not heard.
 */
export function playStepSound(x, y, loud = 1, hearDistance = HEAR_DISTANCE) {
    const level = game.shootVolume ?? 0;
    const gain = groupGain(SOUND_GROUP.STEPS);
    if (!current || level <= 0 || gain <= 0 || !game.user) return;
    const distance = Math.hypot(x - game.user.x, y - game.user.y);
    if (distance > hearDistance) return;
    const ctx = getAudio();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5) * gain * STEP_LOUDNESS * loud * (1 - distance / hearDistance);
    out.connect(ctx.destination);
    playStep(ctx, out, stepBuffers(ctx, current), ctx.currentTime + 0.005);
}

/** Settings preview: 3 of the player's own steps on the current mission's land (else land), `gain` times normal. */
export function previewSteps(gain) {
    const ctx = getAudio();
    if (!ctx || gain <= 0) return;
    const out = ctx.createGain();
    out.gain.value = STEP_LOUDNESS * 0.25 * gain;
    out.connect(ctx.destination);
    playStepWalk(ctx, out, ctx.currentTime + 0.02, current || STEP_SURFACE.LAND, 3);
}
