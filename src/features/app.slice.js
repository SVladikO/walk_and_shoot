import {configureStore, createSlice} from '@reduxjs/toolkit'
import {game} from "../utils/game";
import {LOCAL_STORAGE_KEY, LocalStorage} from "../utils/localStorage";
import {levels} from "../utils/levels.data";
import {PLAY_MODE} from "../utils/types";

const defaultState = {
    selectedLevel: 1,
    levelForEditIndex: 0,
    gameSpeed: 2,
    isUserDead: false,
    isGamePaused: false,
    shootVolume: 0,   // 0 - 10, 0 = no shot sounds
    isBulletFlyLimited: true,
    isShowSettings: false,
    isUserControlBulletDirection: false,
    isBigBulletsImageEnabled: false,
    isVisibleAllEnemy: false,
    isAutoShoot: false,
    levels,
    playMode: PLAY_MODE.CLASSIC,
    selectedMissionLevel: 0,
    // Results per mission level: {attempts, wins, best: {...result, stars}, last: {...result, stars, won}}
    missionProgress: {},
}

// Saved state may come from an older version: fill in new fields from defaults.
const saved = LocalStorage.get(LOCAL_STORAGE_KEY.REDUX_STATE)?.app || {};
const {isUserSoundEnabled, isEnemySoundEnabled, ...savedState} = saved;
const state = {...defaultState, ...savedState};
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
        selectMissionLevel: (state, {payload}) => {
            state.selectedMissionLevel = payload;
            state.playMode = PLAY_MODE.MISSION;
        },
        recordMissionAttempt: (state, {payload: levelIndex}) => {
            const progress = state.missionProgress[levelIndex] || {attempts: 0, wins: 0, best: null, last: null};
            progress.attempts += 1;
            state.missionProgress[levelIndex] = progress;
        },
        recordMissionFail: (state, {payload: levelIndex}) => {
            const progress = state.missionProgress[levelIndex];
            if (progress) {
                progress.last = {won: false};
            }
        },
        recordMissionWin: (state, {payload: {levelIndex, result}}) => {
            const progress = state.missionProgress[levelIndex] || {attempts: 1, wins: 0, best: null, last: null};
            progress.wins += 1;
            progress.last = {...result, won: true};
            if (isBetter(result, progress.best)) {
                progress.best = result;
            }
            state.missionProgress[levelIndex] = progress;
        },
        resetMissionProgress: state => {
            state.missionProgress = {};
        },
        setShootVolume: (state, {payload}) => {
            const volume = Math.max(0, Math.min(10, Math.round(payload)));
            state.shootVolume = volume;
            game.shootVolume = volume;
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
    selectMissionLevel,
    recordMissionAttempt,
    recordMissionFail,
    recordMissionWin,
    resetMissionProgress,
    openSettings,
    closeSettings,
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
    setIsAutoShoot,
} = appSlice.actions;

const store = configureStore({
    reducer: appSlice.reducer
})

store.subscribe(() => console.log(1111, store.getState()))

export default appSlice.reducer;