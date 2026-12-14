import React, {useEffect, useRef, useState} from 'react';
import {useSelector} from "react-redux";
import {useNavigate} from "react-router";

import {
    BackButton, Group, Header, Id, JumpLink, JumpNav, PlayButton, Row, Section, SectionHeader, Title, Used, VolumeBox,
    Wrapper,
} from './sounds.page.style.js';
import {URL} from "../../App";
import * as guns from "../../utils/gun";
import {ANIMAL_RECORDINGS, ANIMAL_VOICES, getAudio} from "../../utils/animal-sounds";
import {ANIMAL_RECORDING_CHOICES} from "../../utils/animal-recordings.data";
import {GRENADE_SOUNDS} from "../../utils/grenade-sounds";
import {ZAP_SOUNDS} from "../../utils/zap-sounds";
import {playAnnoyingSound, playBlast} from "../../utils/explosion-sound";
import {playThunder} from "../../utils/lightning";
import {playPickupChime} from "../../utils/pickup-effects";
import {BOTTLE} from "../../utils/pickups";
import {playStepWalk, STEP_LOUDNESS, STEP_SURFACE, stepSurfaceOfTheme} from "../../utils/step-sounds";
import {MISSIONS} from "../../utils/mission.data";
import {ENEMY_KINDS} from "../../utils/enemy";

/**
 * Sound check (/sounds): every sound of the game with its ID, what uses it, and a button to play it.
 * IDs: 1xx guns, 2xx animals, 3xx grenades and explosions, 4xx other, 5xx footsteps.
 * The page has a section for the sounds of every mission, then one section per mission (its animals and its
 * steps), then the recordings to choose from. A sound used in several missions shows in each of them.
 */

const WEAPONS = Object.entries(guns).filter(([key]) => key.startsWith('weapon_')).map(([, weapon]) => weapon);
const gunsUsing = (kind, file) =>
    WEAPONS.filter(weapon => weapon.sound?.[kind]?.endsWith(file)).map(weapon => weapon.name).join(', ') || 'Not used';

const fileSound = (id, name, file, usedBy, volume) => ({id, name, usedBy, file, volume});
const synthSound = (id, name, usedBy, make, volume = 0.9) => ({id, name, usedBy, make, volume});

const ANIMALS = {
    WOLF: {name: 'Wolf', usedBy: 'Wolf'},
    RACCOON: {name: 'Raccoon', usedBy: 'Raccoon'},
    RAT: {name: 'Rat', usedBy: 'Rat'},
    TIGER: {name: 'Big cat', usedBy: 'Tiger, Snow leopard, Jaguar'},
    BEAR: {name: 'Bear', usedBy: 'Bear, Polar bear, Sloth bear'},
    ELEPHANT: {name: 'Elephant', usedBy: 'Elephant, Mammoth, Forest elephant'},
};
const EVENTS = [['attack', 201, 'attack'], ['flee', 211, 'runs away'], ['die', 221, 'dies']];
const VOICE_ORDER = Object.keys(ANIMALS);
const recordingTitle = file =>
    Object.values(ANIMAL_RECORDING_CHOICES).flatMap(byVoice => Object.values(byVoice).flat()).find(c => c.file === file)?.title;

/**
 * 2xx: what animals play now - the recording (ANIMAL_RECORDINGS), else the made-up voice.
 * animals: [{voice, name, usedBy}] - which voices to list, by animal, attack first, then flee, then die.
 */
const animalRows = animals => EVENTS.flatMap(([event, firstId, verb]) => animals
    .filter(({voice}) => ANIMAL_RECORDINGS[event]?.[voice] || ANIMAL_VOICES[event]?.[voice])
    .map(({voice, name: animal, usedBy}) => {
        const id = firstId + VOICE_ORDER.indexOf(voice);
        const file = ANIMAL_RECORDINGS[event]?.[voice];
        const name = `${animal} ${verb}`;
        return file
            ? fileSound(id, `${name}: ${recordingTitle(file) || file} (recording)`, file, usedBy, 0.5)
            : synthSound(id, `${name} (made-up voice)`, usedBy,
                (ctx, out, t) => ANIMAL_VOICES[event][voice](ctx, out, t), 0.6);
    }));

/** Small animals that come in every mission (critters.js): wolves, raccoons, rats. */
const CRITTERS = ['WOLF', 'RACCOON', 'RAT'].map(voice => ({voice, ...ANIMALS[voice]}));

/** The big animals of a mission, each with the voice it borrows (a snow leopard sounds like a big cat). */
const missionAnimals = mission => mission.animals.map(kind => {
    const voice = ENEMY_KINDS[kind]?.sprite || kind;
    const name = ENEMY_KINDS[kind]?.label || kind;
    const shared = ANIMALS[voice];
    return {voice, name, usedBy: shared ? `${shared.name} voice, shared by: ${shared.usedBy}` : name};
});

/** 2xx-N: every recording to choose from, N as in its file name. */
const recordingChoiceRows = () => EVENTS.flatMap(([event, firstId, verb]) => VOICE_ORDER
    .map((voice, i) => [voice, firstId + i])
    .flatMap(([voice, id]) => (ANIMAL_RECORDING_CHOICES[event]?.[voice] || []).map((choice, n) => {
        const inUse = ANIMAL_RECORDINGS[event]?.[voice] === choice.file;
        return fileSound(`${id}-${n + 1}`, `${ANIMALS[voice].name} ${verb}: ${choice.title}`, choice.file,
            inUse ? 'IN USE' : `Use it: ANIMAL_RECORDINGS.${event}.${voice} = '${choice.file}'`, 0.5);
    })));

/** The snow step recordings (public/sound/steps/, CC0 from freesound.org - see CREDITS.txt there). */
const SNOW_STEP_RECORDINGS = [
    {file: 'steps/snow_step_1.mp3', title: 'Hard crunchy snow'},
    {file: 'steps/snow_step_2.mp3', title: 'Snow footstep, soft'},
    {file: 'steps/snow_step_3.mp3', title: 'Mountain boots in snow'},
];

const recordedBuffers = new Map();   // file -> Promise<AudioBuffer>: each file is loaded once
const loadRecording = (ctx, file) => {
    if (!recordedBuffers.has(file)) recordedBuffers.set(file, fetch(`${process.env.PUBLIC_URL}/sound/${file}`)
        .then(response => response.arrayBuffer())
        .then(data => ctx.decodeAudioData(data)));
    return recordedBuffers.get(file);
};

/** A short walk of `steps` steps of a recorded step, each a little different in pitch, like the game's steps. */
const playRecordedWalk = (file, steps = 5, gap = 0.34) => (ctx, out) => loadRecording(ctx, file).then(buffer => {
    const t = ctx.currentTime + 0.02;
    for (let i = 0; i < steps; i++) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = 0.92 + Math.random() * 0.16;
        source.connect(out);
        source.start(t + i * gap);
    }
}).catch(() => {});

/** The jungle step recordings (public/sound/steps/, CC0 from freesound.org - see CREDITS.txt there). */
const JUNGLE_STEP_RECORDINGS = [
    {file: 'steps/jungle_step_1.mp3', title: 'Wet forest leaves'},
    {file: 'steps/jungle_step_2.mp3', title: 'Dry leaves'},
    {file: 'steps/jungle_step_3.mp3', title: 'Crunching sticks'},
];

/** 503-N: each jungle step recording alone, as a walk of 5 steps. The game takes the 3 in turn, never one twice in a row. */
const jungleStepRecordingRows = () => JUNGLE_STEP_RECORDINGS.map(({file, title}, n) =>
    synthSound(`503-${n + 1}`, `Jungle steps: ${title} (recording, 5 steps)`, `IN USE (one of 3) · ${file}`,
        playRecordedWalk(file), STEP_LOUDNESS * 0.25));

/** 501-N: each snow step recording alone, as a walk of 5 steps. The game takes the 3 in turn, never one twice in a row. */
const snowStepRecordingRows = () => SNOW_STEP_RECORDINGS.map(({file, title}, n) =>
    synthSound(`501-${n + 1}`, `Snow steps: ${title} (recording, 5 steps)`, `IN USE (one of 3) · ${file}`,
        playRecordedWalk(file), STEP_LOUDNESS * 0.25));

/** 50x: the steps of each surface, and the recordings that surface takes in turn (when it has them). */
const STEP_ROWS = {
    [STEP_SURFACE.SNOW]: snowStepRecordingRows,
    [STEP_SURFACE.JUNGLE]: jungleStepRecordingRows,
    [STEP_SURFACE.LAND]: () => [
        synthSound(502, 'Land steps: a soft tap and a crackle of dry leaves',
            'Player and enemy soldiers walking',
            (ctx, out, t) => playStepWalk(ctx, out, t, STEP_SURFACE.LAND), STEP_LOUDNESS * 0.25),
    ],
};

/** The look of each mission's section: its land's color, and a word on it. */
const THEME_LOOK = {
    desert: {accent: '#e9b98a', land: 'Desert'},
    snow: {accent: '#bfe3f5', land: 'Snow'},
    jungle: {accent: '#7fc26a', land: 'Jungle'},
};

/**
 * The page: sections of groups of sounds. A section is every mission, one mission, or the recordings to choose from.
 * Section: {id (the page anchor), title, note, accent (its color), groups: [{title, sounds}]}.
 */
const SECTIONS = [
    {
        id: 'every-mission',
        title: 'Every mission',
        note: 'Guns, grenades, small animals and the rest: the same in all missions',
        accent: '#f6e9cf',
        groups: [
        {
            title: 'Guns',
            sounds: [
                fileSound(101, 'Shot, light', 'gun1_shoot.mp3', gunsUsing('shoot', 'gun1_shoot.mp3'), 0.1),
                fileSound(102, 'Shot, rapid', 'gun2_shoot.mp3', gunsUsing('shoot', 'gun2_shoot.mp3'), 0.1),
                fileSound(103, 'Shot, heavy', 'gun3_shoot.mp3', gunsUsing('shoot', 'gun3_shoot.mp3'), 0.1),
                fileSound(104, 'Reload, light', 'gun1_recharge.mp3', gunsUsing('reload', 'gun1_recharge.mp3'), 0.4),
                fileSound(105, 'Reload, heavy', 'gun3_recharge.mp3', gunsUsing('reload', 'gun3_recharge.mp3'), 0.4),
                fileSound(106, 'Empty click', 'gun-empty.mp3', 'Every gun, shooting with no bullets', 0.4),
                fileSound(107, 'Missed', 'missed.mp3', 'Not used', 0.4),
                fileSound(108, 'Shot, light (2nd copy)', 'gun1_shoot_2.mp3', gunsUsing('shoot', 'gun1_shoot_2.mp3'), 0.1),
            ],
        },
        {
            title: 'Small animals (wolf, raccoon, rat)',
            sounds: animalRows(CRITTERS),
        },
        {
            title: 'Grenades and explosions',
            sounds: [
                ...GRENADE_SOUNDS.map((sound, i) =>
                    synthSound(301 + i, `Grenade ${sound.name}: ${sound.about}`, `Normal grenade (${sound.name.split(' ')[0]})`, sound.play)),
                ...ZAP_SOUNDS.map((sound, i) =>
                    synthSound(311 + i, `Shock ${sound.name}: ${sound.about}`, `Shock grenade (${sound.name.split(' ')[0]})`, sound.play)),
                synthSound(321, 'Classic explosion: thump, roar, crack, debris', 'Rockets (player and enemy), normal mines',
                    (ctx, out, t) => playBlast(ctx, out, t, 1.4)),
                synthSound(322, 'Dud: click, pff and a short pshhhh hiss', '5% of all grenades, both kinds', playAnnoyingSound),
            ],
        },
        {
            title: 'Other',
            sounds: [
                synthSound(401, 'Thunder: crack, then rolling rumble', 'Lightning of the mystery gift curse', playThunder, 1),
                synthSound(411, 'Pickup chime, high', 'Health bottle',
                    (ctx, out, t) => playPickupChime(ctx, out, t, BOTTLE.HEALTH), 0.6),
                synthSound(412, 'Pickup chime', 'Damage, grenade and mine bottles',
                    (ctx, out, t) => playPickupChime(ctx, out, t, BOTTLE.GRENADE), 0.6),
                synthSound(413, 'Pickup chime + metal click-clack', 'Picking up a gun',
                    (ctx, out, t) => playPickupChime(ctx, out, t, 'GUN'), 0.6),
            ],
        },
        ],
    },
    ...MISSIONS.map(mission => {
        const look = THEME_LOOK[mission.theme] || THEME_LOOK.desert;
        return {
            id: mission.id,
            title: mission.title,
            note: `${look.land} mission: its own animals and the steps on its land`,
            accent: look.accent,
            groups: [
                {title: 'Animals', sounds: animalRows(missionAnimals(mission))},
                {
                    title: 'Unit steps (as loud as the player\'s own steps)',
                    sounds: STEP_ROWS[stepSurfaceOfTheme(mission.theme)](),
                },
            ],
        };
    }),
    {
        id: 'choices',
        title: 'Recordings to choose from',
        note: 'Not all in use: try them and pick',
        accent: '#9aa7a8',
        groups: [
            {
                title: 'Animal recordings (set ANIMAL_RECORDINGS in animal-sounds.js)',
                sounds: recordingChoiceRows(),
            },
        ],
    },
];

/** Play one sound at `level` (0-10, 5 = normal game loudness), as loud as in game right next to the player. */
function playSound(sound, level) {
    if (level <= 0) return;
    if (sound.file) {
        const audio = new Audio(`${process.env.PUBLIC_URL}/sound/${sound.file}`);
        audio.volume = Math.min(1, sound.volume * level / 5);
        audio.play().catch(() => {});
        return;
    }
    const ctx = getAudio();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, level / 5) * sound.volume;
    out.connect(ctx.destination);
    sound.make(ctx, out, ctx.currentTime + 0.02);
}

const SoundsPage = () => {
    const navigate = useNavigate();
    const {shootVolume} = useSelector(state => state.app);
    const [level, setLevel] = useState(shootVolume || 5);
    const [playingId, setPlayingId] = useState(null);
    const timer = useRef(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    const play = sound => {
        playSound(sound, level);
        setPlayingId(sound.id);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setPlayingId(null), 700);
    };

    return (
        <Wrapper>
            <Header>
                <BackButton type="button" onClick={() => navigate(URL.MENU)}>◂ MENU</BackButton>
                <Title>SOUND CHECK</Title>
                <VolumeBox>
                    <span>Volume</span>
                    <input type="range" min="0" max="10" step="1" value={level} aria-label="Volume"
                           onChange={e => setLevel(Number(e.target.value))}/>
                    <b>{level === 0 ? 'OFF' : level}</b>
                </VolumeBox>
            </Header>
            <JumpNav>
                {SECTIONS.map(section => (
                    <JumpLink key={section.id} href={`#${section.id}`} $accent={section.accent}
                              onClick={e => {
                                  e.preventDefault();
                                  document.getElementById(section.id)?.scrollIntoView({behavior: 'smooth'});
                              }}>
                        {section.title}
                    </JumpLink>
                ))}
            </JumpNav>
            {SECTIONS.map(section => (
                <Section key={section.id} id={section.id} $accent={section.accent}>
                    <SectionHeader $accent={section.accent}>
                        <h2>{section.title}</h2>
                        <span>{section.note}</span>
                    </SectionHeader>
                    {section.groups.map(group => (
                        <Group key={group.title}>
                            <h3>{group.title}</h3>
                            {group.sounds.map(sound => (
                                <Row key={sound.id} $playing={playingId === sound.id}>
                                    <PlayButton type="button" onClick={() => play(sound)}
                                                aria-label={`Play ${sound.id}`}>▶</PlayButton>
                                    <Id>{sound.id}</Id>
                                    <div>
                                        <div>{sound.name}</div>
                                        <Used>{sound.usedBy}{sound.file ? ` · ${sound.file}` : ''}</Used>
                                    </div>
                                </Row>
                            ))}
                        </Group>
                    ))}
                </Section>
            ))}
        </Wrapper>
    );
};

export default SoundsPage;
