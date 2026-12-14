/**
 * Settings preview: one sound of a group at the volume just set (master x group), as loud as next to the player.
 *  steps - 3 of the player's own steps on the mission's land, animals - a wolf attack,
 *  shots - a light gun shot, grenades - a grenade blast, master (no group) - a light gun shot.
 */
import {game} from './game';
import {groupGain, SOUND_GROUP} from './sound-volume';
import {previewSteps} from './step-sounds';
import {getAudio, playAnimalVoice} from './animal-sounds';
import {playBlast} from './explosion-sound';

const PREVIEW = {
    [SOUND_GROUP.STEPS]: gain => previewSteps(gain),
    [SOUND_GROUP.ANIMALS]: gain => playAnimalVoice('attack', 'WOLF', 0.6 * gain),
    [SOUND_GROUP.SHOTS]: gain => playShot(gain),
    [SOUND_GROUP.GRENADES]: gain => {
        const ctx = getAudio();
        if (!ctx) return;
        const out = ctx.createGain();
        out.gain.value = 0.9 * gain;
        out.connect(ctx.destination);
        playBlast(ctx, out, ctx.currentTime + 0.02, 1);
    },
};

/** A light gun shot, as loud as the player's own (0.1, see unit.js), `gain` times normal. */
function playShot(gain) {
    const audio = new Audio(`${process.env.PUBLIC_URL}/sound/gun1_shoot.mp3`);
    audio.volume = Math.min(1, 0.1 * gain);
    audio.play().catch(() => {});
}

/**
 * Play the preview of a group (none: the master volume, with a shot), with the same loudness math as in the game:
 * shots scale with the master volume all the way to 10, the other sounds stop getting louder past master 5.
 */
export function previewSoundGroup(group) {
    const master = game.shootVolume ?? 0;
    const isShot = !group || group === SOUND_GROUP.SHOTS;
    const gain = (group ? groupGain(group) : 1) * (isShot ? master / 5 : Math.min(1, master / 5));
    if (gain <= 0) return;
    (PREVIEW[group] || playShot)(gain);
}
