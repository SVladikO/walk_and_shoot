/**
 * Shooting range: a gallery to try every gun on every enemy.
 * Each enemy kind and animal stands in its own row, TARGETS_PER_ROW of them, facing the player.
 * The player walks along the lane on the left, picks a gun and shoots down a row.
 * Each kill is recorded (gun, hits, damage, time); dead targets come back on their spot.
 * The last row shows every mine: step on one to see it go off; it is put back a moment later.
 * Grenades (both kinds) never run out here.
 */
import {ENEMY_KINDS} from './enemy';
import {ENEMY_KIND} from './types';
import {CRITTER, CRITTER_KINDS} from './critters';
import {FOOTPRINT} from './footprints';

export const TARGETS_PER_ROW = 5;

const ROW_STEP = 2;          // a free row between two rows of targets: big animals need the room
const FIRST_ROW = 1;
const USER_COL = 5;          // the player's lane, clear of the range panel on the left of the screen
const FIRST_TARGET_COL = 9;
const TARGET_STEP = 2;       // cells between two targets of a row

const CRITTER_BEHAVIOR = {
    [CRITTER.WOLF]: 'Pack · only fights back',
    [CRITTER.RACCOON]: 'Alone · runs from wolves',
    [CRITTER.RAT]: 'Pack · runs from raccoons',
};

// Gangsters differ only by their gun, which does not matter for a target:
// one row per look, unarmed. Then every animal, then the small ones: raccoons, wolves, rats.
const HUMANS = [
    {kind: ENEMY_KIND.PISTOL, skin: 'raider', label: 'Raider'},
    {kind: ENEMY_KIND.PISTOL, skin: 'trooper', label: 'Trooper'},
];

/** One row each: {kind, label, health, isAnimal, isCritter?, skin?, unarmed?, bite?: {damage, every (ms)}, behavior?} */
export const RANGE_TARGETS = [
    ...HUMANS.map(human => ({
        ...human, health: ENEMY_KINDS[human.kind].health, isAnimal: false, unarmed: true, footprint: FOOTPRINT.BOOT,
    })),
    ...Object.keys(ENEMY_KINDS)
        .filter(kind => ENEMY_KINDS[kind].isAnimal)
        .map(kind => ({
            kind,
            label: ENEMY_KINDS[kind].label,
            health: ENEMY_KINDS[kind].health,
            isAnimal: true,
            footprint: ENEMY_KINDS[kind].footprint,
            bite: {damage: ENEMY_KINDS[kind].damage, every: ENEMY_KINDS[kind].attackRate},
            behavior: ENEMY_KINDS[kind].aggroRadius
                ? `Attacks anyone within ${ENEMY_KINDS[kind].aggroRadius} px`
                : ENEMY_KINDS[kind].herd ? 'Herd · only fights back' : 'Only fights back',
        })),
    ...[CRITTER.RACCOON, CRITTER.WOLF, CRITTER.RAT].map(kind => ({
        kind,
        label: CRITTER_KINDS[kind].label,
        health: CRITTER_KINDS[kind].health,
        isAnimal: true,
        isCritter: true,
        footprint: FOOTPRINT[kind],
        bite: {damage: CRITTER_KINDS[kind].damage, every: CRITTER_KINDS[kind].biteRate},
        behavior: CRITTER_BEHAVIOR[kind],
    })),
];

const COLS = FIRST_TARGET_COL + TARGET_STEP * (TARGETS_PER_ROW - 1) + 3;
const MINE_ROW = FIRST_ROW + ROW_STEP * RANGE_TARGETS.length;   // under the last row of targets
const ROWS = MINE_ROW + 2;

// One of each mine, 3 cells apart (a shock mine reaches 120 px): the player's and the enemies' (red ring).
const MINE_FIRST_COL = 8;
const MINE_STEP = 3;
export const RANGE_MINES = [
    {label: 'Mine (X)', shock: false, enemy: false},
    {label: 'Shock mine (C)', shock: true, enemy: false},
    {label: 'Enemy mine', shock: false, enemy: true},
    {label: 'Enemy shock mine', shock: true, enemy: true},
];
export const RANGE_MINE_RESPAWN_TIME = 2500;   // ms after it went off

/** Cell index of every demo mine: [{label, shock, enemy, index, row}] */
export const getRangeMineSpots = () => RANGE_MINES.map((mine, i) => ({
    ...mine,
    row: MINE_ROW,
    index: MINE_ROW * COLS + MINE_FIRST_COL + i * MINE_STEP,
}));

/** "Bite 15 · every 0.7 s · 21 dmg/s" for an animal row, null for people. */
export function getBiteText(target) {
    if (!target.bite) return null;
    const {damage, every} = target.bite;
    const perSecond = Math.round(damage / (every / 1000) * 10) / 10;
    return `Bite ${damage} · every ${every / 1000} s · ${perSecond} dmg/s`;
}

export const rangeRowOf = targetIndex => FIRST_ROW + targetIndex * ROW_STEP;

/** Cell index of every target: [{kind, label, health, index, row}] */
export function getRangeTargetSpots() {
    return RANGE_TARGETS.flatMap((target, targetIndex) => {
        const row = rangeRowOf(targetIndex);
        return Array.from({length: TARGETS_PER_ROW}, (_, i) => ({
            ...target,
            row,
            index: row * COLS + FIRST_TARGET_COL + i * TARGET_STEP,
        }));
    });
}

/** The player's spot in the lane, level with a row of targets. */
export const rangeUserCell = row => row * COLS + USER_COL;


export function getRangeLevel() {
    return {
        isRange: true,
        name: 'Shooting range',
        cols: COLS,
        rows: ROWS,
        userStartIndex: FIRST_ROW * COLS + USER_COL,
        userHealth: 100,
        blockIds: [],
        healthIds: [],
        damageIds: [],
        enemies: [],
        startGrenades: 99,
        startMines: 99,
    };
}
