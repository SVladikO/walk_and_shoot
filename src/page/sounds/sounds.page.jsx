import React, {useEffect, useRef, useState} from 'react';
import {useSelector} from "react-redux";
import {useNavigate} from "react-router";

import {BackButton, Group, Header, Id, PlayButton, Row, Title, Used, VolumeBox, Wrapper} from './sounds.page.style.js';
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
import {playStepWalk, STEP_LOUDNESS, STEP_SURFACE} from "../../utils/step-sounds";

/**
 * Sound check (/sounds): every sound of the game with its ID, what uses it, and a button to play it.
 * IDs: 1xx guns, 2xx animals, 3xx grenades and explosions, 4xx other, 5xx footsteps.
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

/** 2xx: what each animal plays now - its recording (ANIMAL_RECORDINGS), else the made-up voice. */
const animalRows = () => EVENTS.flatMap(([event, firstId, verb]) => VOICE_ORDER
    .map((voice, i) => [voice, firstId + i])
    .filter(([voice]) => ANIMAL_RECORDINGS[event]?.[voice] || ANIMAL_VOICES[event]?.[voice])
    .map(([voice, id]) => {
        const file = ANIMAL_RECORDINGS[event]?.[voice];
        const name = `${ANIMALS[voice].name} ${verb}`;
        return file
            ? fileSound(id, `${name}: ${recordingTitle(file) || file} (recording)`, file, ANIMALS[voice].usedBy, 0.5)
            : synthSound(id, `${name} (made-up voice)`, ANIMALS[voice].usedBy,
                (ctx, out, t) => ANIMAL_VOICES[event][voice](ctx, out, t), 0.6);
    }));

/** 2xx-N: every recording to choose from, N as in its file name. */
const recordingChoiceRows = () => EVENTS.flatMap(([event, firstId, verb]) => VOICE_ORDER
    .map((voice, i) => [voice, firstId + i])
    .flatMap(([voice, id]) => (ANIMAL_RECORDING_CHOICES[event]?.[voice] || []).map((choice, n) => {
        const inUse = ANIMAL_RECORDINGS[event]?.[voice] === choice.file;
        return fileSound(`${id}-${n + 1}`, `${ANIMALS[voice].name} ${verb}: ${choice.title}`, choice.file,
            inUse ? 'IN USE' : `Use it: ANIMAL_RECORDINGS.${event}.${voice} = '${choice.file}'`, 0.5);
    })));

const GROUPS = [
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
        title: 'Animals',
        sounds: animalRows(),
    },
    {
        title: 'Animal recordings to choose from (set ANIMAL_RECORDINGS in animal-sounds.js)',
        sounds: recordingChoiceRows(),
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
        title: 'Footsteps (as loud as the player\'s own steps)',
        sounds: [
            synthSound(501, 'Sand steps: a short scuff of sand', 'Not used',
                (ctx, out, t) => playStepWalk(ctx, out, t, STEP_SURFACE.SAND), STEP_LOUDNESS * 0.25),
            synthSound(502, 'Snow steps: a light crunch with a little squeak', 'Player walking in snow missions',
                (ctx, out, t) => playStepWalk(ctx, out, t, STEP_SURFACE.SNOW), STEP_LOUDNESS * 0.25),
            synthSound(503, 'Land steps: a soft tap and a crackle of dry leaves', 'Player walking in desert and jungle missions',
                (ctx, out, t) => playStepWalk(ctx, out, t, STEP_SURFACE.LAND), STEP_LOUDNESS * 0.25),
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
            {GROUPS.map(group => (
                <Group key={group.title}>
                    <h2>{group.title}</h2>
                    {group.sounds.map(sound => (
                        <Row key={sound.id} $playing={playingId === sound.id}>
                            <PlayButton type="button" onClick={() => play(sound)} aria-label={`Play ${sound.id}`}>▶</PlayButton>
                            <Id>{sound.id}</Id>
                            <div>
                                <div>{sound.name}</div>
                                <Used>{sound.usedBy}{sound.file ? ` · ${sound.file}` : ''}</Used>
                            </div>
                        </Row>
                    ))}
                </Group>
            ))}
        </Wrapper>
    );
};

export default SoundsPage;
