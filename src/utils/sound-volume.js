/**
 * Loudness of each group of sounds, set in the game settings (0 - 10 each, 5 = normal, 10 = twice as loud, 0 = off).
 * They work under the master volume (game.shootVolume): a sound is as loud as master x its group.
 * Groups: unit steps, animal voices, gun shots (and reload, empty click), grenades and explosions.
 * Sounds of no group (thunder, pickup chimes) follow the master volume only.
 */
import {game} from './game';

export const SOUND_GROUP = {
    STEPS: 'steps',
    ANIMALS: 'animals',
    SHOTS: 'shots',
    GRENADES: 'grenades',
};

export const DEFAULT_SOUND_VOLUMES = {
    [SOUND_GROUP.STEPS]: 5,
    [SOUND_GROUP.ANIMALS]: 5,
    [SOUND_GROUP.SHOTS]: 5,
    [SOUND_GROUP.GRENADES]: 5,
};

/** How loud a group is against normal: 1 at 5, 2 at 10, 0 when it is off. */
export const groupGain = group => (game.soundVolumes?.[group] ?? DEFAULT_SOUND_VOLUMES[group]) / 5;
