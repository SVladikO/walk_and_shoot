import {configureStore, createSlice} from '@reduxjs/toolkit'
import {game} from "../utils/game";
import {LOCAL_STORAGE_KEY, LocalStorage} from "../utils/localStorage";
import {levels} from "../utils/levels.data";
import {PLAY_MODE} from "../utils/types";
import {DEFAULT_MISSION_ID} from "../utils/mission.data";
import {DEFAULT_SOUND_VOLUMES} from "../utils/sound-volume";

const defaultState = {
    selectedLevel: 1,
    levelForEditIndex: 0,
    gameSpeed: 2,
    isUserDead: false,
    isGamePaused: false,
    shootVolume: 0,   // master volume of all sounds: 0 - 10, 0 = no sounds
    soundVolumes: DEFAULT_SOUND_VOLUMES,   // {steps, animals, shots, grenades}: 0 - 10 each, 5 = normal
    isBulletFlyLimited: true,
    isShowSettings: false,
    isUserControlBulletDirection: false,
    isBigBulletsImageEnabled: false,
    isVisibleAllEnemy: false,
    isStepsOnlyInSight: true,  // enemy footprints are seen only with no wall between you and them
    isAutoShoot: false,
    levels,
    playMode: PLAY_MODE.CLASSIC,
    selectedMissionId: DEFAULT_MISSION_ID,
    selectedMissionLevel: 0,
    // Results per mission and level:
    // {[missionId]: {[levelIndex]: {attempts, wins, best: {...result, stars}, last: {...result, stars, won}}}}
    missionProgress: {},
}

// Saved state may come from an older version: fill in new fields from defaults.
const saved = LocalStorage.get(LOCAL_STORAGE_KEY.REDUX_STATE)?.app || {};
const {isUserSoundEnabled, isEnemySoundEnabled, ...savedState} = saved;
delete savedState.isSeeBehindBlocks;   // an old setting, gone: walls always hide what is behind them
const state = {...defaultState, ...savedState};
state.soundVolumes = {...DEFAULT_SOUND_VOLUMES, ...savedState.soundVolumes};   // a new group gets its default
// Results saved before there were several missions belong to the first mission.
const progressKeys = Object.keys(state.missionProgress || {});
if (progressKeys.length && progressKeys.every(key => /^\d+$/.test(key))) {
    state.missionProgress = {[DEFAULT_MISSION_ID]: state.missionProgress};
}
// Old on/off sound switches become a volume: sound was on -> normal volume.
if (saved.shootVolume === undefined && (isUserSoundEnabled || isEnemySoundEnabled)) {
    state.shootVolume = 5;
}

/** Better run: more stars, then faster. */
const isBetter = (run, best) => !best || run.stars > best.stars || (run.stars === best.stars && run.time < best.time);

const appSlice = createSlice({
    name: 'app',
    initialState: state,
    reducers: {
        setSelectedLevel: ((state, {payload}) => {
            state.selectedLevel = payload;
            state.playMode = PLAY_MODE.CLASSIC;
        }),
        selectMissionLevel: (state, {payload: {missionId, levelIndex}}) => {
            state.selectedMissionId = missionId;
            state.selectedMissionLevel = levelIndex;
            state.playMode = PLAY_MODE.MISSION;
        },
        recordMissionAttempt: (state, {payload: {missionId, levelIndex}}) => {
            const levels = (state.missionProgress[missionId] ??= {});
            const progress = levels[levelIndex] || {attempts: 0, wins: 0, best: null, last: null};
            progress.attempts += 1;
            levels[levelIndex] = progress;
        },
        recordMissionFail: (state, {payload: {missionId, levelIndex}}) => {
            const progress = state.missionProgress[missionId]?.[levelIndex];
            if (progress) {
                progress.last = {won: false};
            }
        },
        recordMissionWin: (state, {payload: {missionId, levelIndex, result}}) => {
            const levels = (state.missionProgress[missionId] ??= {});
            const progress = levels[levelIndex] || {attempts: 1, wins: 0, best: null, last: null};
            progress.wins += 1;
            progress.last = {...result, won: true};
            if (isBetter(result, progress.best)) {
                progress.best = result;
            }
            levels[levelIndex] = progress;
        },
        resetMissionProgress: (state, {payload: missionId}) => {
            state.missionProgress[missionId] = {};
        },
        setShootVolume: (state, {payload}) => {
            const volume = Math.max(0, Math.min(10, Math.round(payload)));
            state.shootVolume = volume;
            game.shootVolume = volume;
        },
        /** payload: {group: SOUND_GROUP, volume: 0 - 10}. */
        setSoundVolume: (state, {payload: {group, volume}}) => {
            const level = Math.max(0, Math.min(10, Math.round(volume)));
            state.soundVolumes[group] = level;
            game.soundVolumes = {...game.soundVolumes, [group]: level};
        },
        increaseGameSpeed: state => {
            state.gameSpeed += 1;
            game.gameSpeed += 1;
        },
        decreaseGameSpeed: state => {
            state.gameSpeed -= 1;
            game.gameSpeed -= 1;
        },
        openSettings: state => {
            state.isShowSettings = true;
            state.isGamePaused = true;
            game.inPlay = false;
        },
        /** Play/pause button: stop or go on with the game loop. */
        setIsGamePaused: (state, {payload}) => {
            state.isGamePaused = payload;
            game.inPlay = !payload;
        },
        closeSettings: state => {
            state.isShowSettings = false;
            state.isGamePaused = false;
            game.inPlay = true;
        },
        setIsUserDead: (state, {payload}) => {
            state.isUserDead = payload;
        },
        setLevelForEditIndex: (state, {payload}) => {
            console.log('setLevelForEditIndex', payload)
            state.levelForEditIndex = payload;
        },
        updateLevels: (state, {payload}) => {
            state.levels = payload;
        },
        setIsBulletFlyLimited: (state, {payload}) => {
            state.isBulletFlyLimited = payload;
            game.isBulletFlyLimited = payload;
        },
        setIspUserControlBulletDirection: (state, {payload}) => {
            state.isUserControlBulletDirection = payload;
            game.isUserControlBulletDirection = payload;
        },
        setIsBigBulletsImageEnabled: (state, {payload}) => {
            state.isBigBulletsImageEnabled = payload;
            game.isBigBulletsImageEnabled = payload;
        },
        setIsVisibleAllEnemy: (state, {payload}) => {
            state.isVisibleAllEnemy = payload;
            game.isVisibleAllEnemy = payload;
        },
        setIsStepsOnlyInSight: (state, {payload}) => {
            state.isStepsOnlyInSight = payload;
            game.isStepsOnlyInSight = payload;
        },
        setIsAutoShoot: (state, {payload}) => {
            state.isAutoShoot = payload;
            game.isAutoShoot = payload;
            if (!payload && game.user) {
                game.user.isShootEnabled = false;
            }
        }
    }
})
export const {
    setSelectedLevel,
    setShootVolume,
    setSoundVolume,
    selectMissionLevel,
    recordMissionAttempt,
    recordMissionFail,
    recordMissionWin,
    resetMissionProgress,
    openSettings,
    closeSettings,
    setIsGamePaused,
    setIsUserDead,
    setLevelForEditIndex,
    updateLevels,
    setLevelForEdit,
    increaseGameSpeed,
    decreaseGameSpeed,
    setIsBulletFlyLimited,
    setIspUserControlBulletDirection,
    setIsBigBulletsImageEnabled,
    setIsVisibleAllEnemy,
    setIsStepsOnlyInSight,
    setIsAutoShoot,
} = appSlice.actions;

const store = configureStore({
    reducer: appSlice.reducer
})

store.subscribe(() => console.log(1111, store.getState()))

export default appSlice.reducer;