import React, {useEffect, useRef, useState} from "react";
import {useNavigate} from "react-router";
import {useDispatch, useSelector} from 'react-redux'

import {
    closeSettings,
    openSettings,
    setIsGamePaused,
    setIsUserDead,
    increaseGameSpeed,
    decreaseGameSpeed,
    setIsBulletFlyLimited,
    setIspUserControlBulletDirection,
    setIsBigBulletsImageEnabled,
    setIsVisibleAllEnemy,
    setIsStepsOnlyInSight,
    setShootVolume,
    setSoundVolume,
    selectMissionLevel,
    recordMissionAttempt,
    recordMissionFail,
    recordMissionWin,
} from "../../features/app.slice";

import {
    Avatar,
    ButtonRow,
    CanvasBoard,
    CanvasBoardWrapper,
    GameButton,
    HeaderWrapper,
    HealthBar,
    HealthRow,
    BoostTimer,
    ExplosiveColumn,
    ExplosiveCounter,
    ExplosiveDamage,
    ExplosivesDockWrapper,
    LevelNumber,
    GamePanel,
    PausedLabel,
    HudBottleButton,
    LevelBanner,
    GunDockWrapper,
    GameNotice,
    ResultStars,
    ResultTable,
    IconButton,
    LineGroup,
    MoreLessWrapper,
    Overlay,
    GunPickPanel,
    Popup,
    SettingsItemWrapper,
    StatusPanel,
    Title,
    DeathCause,
    Toggle,
    VolumeRow,
    Wrapper,
    ZoomPanel,
    RangePanelWrapper,
    RangeChips,
    RangeChip,
    RangeActions,
    RangeResults,
    RangeCollapsed,
} from './play-room.page.style.js'

import {ReactComponent as SettingsIcon} from "../../img/icons/settings.svg";
import {SHIELD} from "../../utils/shield";
import GunList from "../../components/gun-list/gun-list";
import {WEAPONS} from "../../utils/gun";
import {game, ZOOM} from "../../utils/game";
import {drawPortrait} from "../../utils/sprites";
import {colors} from "../../utils/theme";
import {PLAY_MODE} from "../../utils/types";
import {getMissionLevel, getStars} from "../../utils/mission.data";
import {missionUrl, URL} from "../../App";
import {getEnemyGunTypes} from "../../utils/enemy";
import {getRangeLevel, RANGE_TARGETS, TARGETS_PER_ROW} from "../../utils/range.data";
import {GRENADE, MINE, SHOCK_GRENADE, SHOCK_MINE} from "../../utils/explosives";
import {SOUND_GROUP} from "../../utils/sound-volume";
import {previewSoundGroup} from "../../utils/sound-preview";

/** Header damage tags of the explosives, worked out from their settings. */
const GRENADE_STEPS = GRENADE.damageSteps || [[GRENADE.radius, GRENADE.damage]];
const GRENADE_DAMAGE_LABEL = `${GRENADE_STEPS[0][1]}–${GRENADE_STEPS.at(-1)[1]} 💥 🧱`;
const GRENADE_DAMAGE_TITLE = 'Grenade damage by distance from the blast: '
    + GRENADE_STEPS.map(([px, damage]) => `${damage} within ${px} px`).join(', ')
    + `. Walls within ${GRENADE.blockRadius} px take up to ${GRENADE.blockDamage}.`
    + ` You take ${GRENADE.selfDamage * 100}% if you are caught in it.`;
const MINE_DAMAGE_LABEL = `${MINE.damage}–${Math.round(MINE.damage / 2)} 💥`;
const MINE_DAMAGE_TITLE = `Mine damage: ${MINE.damage} in the middle, falling to ${Math.round(MINE.damage / 2)}`
    + ` at ${MINE.radius} px from it.`
    + ` You take ${MINE.selfDamage * 100}% if you are caught in it.`;

const shockLabel = ({damageSteps}) => `${damageSteps[0][1]}–${damageSteps.at(-1)[1]} ⚡`;
const shockTitle = (config, what) => `${config.label}: ${what} Lightning hits everyone within`
    + ` ${config.radius} px: ` + config.damageSteps.map(([px, damage]) => `${damage} within ${px} px`).join(', ')
    + `. Enemies stand stunned for ${config.stunTime / 1000} s. Walls are not hurt.`
    + ` You take ${config.selfDamage * 100}% if you are caught in it.`;
const SHOCK_GRENADE_TITLE = shockTitle(SHOCK_GRENADE, 'press R to throw one at the mouse.');
const SHOCK_MINE_TITLE = shockTitle(SHOCK_MINE, 'press C to put one under you. It goes off when an enemy steps on it.');

/** The level to play, classic or mission, as game.start() expects it. */
function useCurrentLevel(isRange) {
    const {playMode, selectedLevel, selectedMissionId, selectedMissionLevel, levels} = useSelector(state => state.app);
    if (isRange) return getRangeLevel();
    return playMode === PLAY_MODE.MISSION
        ? getMissionLevel(selectedMissionId, selectedMissionLevel)
        : levels[selectedLevel];
}

/**
 * Start (or restart) a level and record the attempt for mission levels.
 */
function useStartLevel(setResult) {
    const dispatch = useDispatch();
    return (level, options) => {
        game.halt();
        setResult(null);
        if (level.isMission) {
            dispatch(recordMissionAttempt({missionId: level.missionId, levelIndex: level.levelIndex}));
        }
        game.start(level, options);
    };
}

/** isRange: the shooting range (/range) instead of the selected level. */
const PlayRoomPage = ({isRange = false}) => {
    const {
        isShowSettings,
        isUserDead,
        shootVolume,
        soundVolumes,
        gameSpeed,
        isBulletFlyLimited,
        isUserControlBulletDirection,
        isBigBulletsImageEnabled,
        isVisibleAllEnemy,
        isStepsOnlyInSight,
        isAutoShoot,
    } = useSelector(state => state.app);

    const dispatch = useDispatch();
    const level = useCurrentLevel(isRange);
    const [result, setResult] = useState(null);
    const [runId, setRunId] = useState(0);
    const startLevel = useStartLevel(setResult);
    const onSetIsUserDead = is => dispatch(setIsUserDead(is));

    const onLevelComplete = run => {
        const stars = getStars(run, game.level.parTime);
        const finished = {...run, stars};
        dispatch(recordMissionWin({missionId: game.level.missionId, levelIndex: game.level.levelIndex, result: finished}));
        setResult(finished);
    };

    const onUserDied = () => {
        if (game.level?.isMission) {
            dispatch(recordMissionFail({missionId: game.level.missionId, levelIndex: game.level.levelIndex}));
        }
    };

    // Before every level the player picks the gun to start with (not on the shooting range: all guns there).
    const [pickLevel, setPickLevel] = useState(null);
    const play = nextLevel => {
        if (nextLevel.isRange) {
            setRunId(id => id + 1);
            startLevel(nextLevel);
            return;
        }
        // the level is on the screen but stands still: the player looks around and picks a gun
        dispatch(setIsUserDead(false));
        setRunId(id => id + 1);
        startLevel(nextLevel, {waiting: true});
        setPickLevel(nextLevel);
    };
    const onPickGun = weapon => {
        setPickLevel(null);
        game.setUserWeapon(weapon);
        game.go();
    };

    useEffect(() => {
        dispatch(closeSettings());   // a new game never starts paused
        game.init({
            onSetIsUserDead,
            onLevelComplete,
            onUserDied,
            shootVolume,
            soundVolumes,
            isBulletFlyLimited,
            gameSpeed,
            isUserControlBulletDirection,
            isBigBulletsImageEnabled,
            isVisibleAllEnemy,
            isStepsOnlyInSight,
            isAutoShoot,
        });
        play(level);

        return () => game.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <Wrapper>
            <Header level={level} controlsDisabled={isUserDead || !!result}/>
            <CanvasBoardWrapper id="canvas_board_wrapper">
                <CanvasBoard id="static_canvas_game_board"/>
                <CanvasBoard id="canvas_game_board"/>
                <ZoomControls/>
                <Notice/>
                <PausedNote disabled={isUserDead || !!result}/>
                <GunDock level={level}/>
                <ExplosivesDock/>
                {level.isRange && <RangePanel runId={runId}/>}
                {level.isMission && (
                    <LevelBanner key={runId}>
                        <small>{level.missionTitle} · Level {level.levelIndex + 1}</small>
                        <div>{level.name}</div>
                        <p>{level.brief}</p>
                    </LevelBanner>
                )}
            </CanvasBoardWrapper>
            {isShowSettings && <Settings/>}
            {pickLevel && <GunPickPopup level={pickLevel} onPick={onPickGun}/>}
            {isUserDead && !result && <TryAgainPopup level={level} onRetry={() => play(level)}/>}
            {result && (
                <LevelCompletePopup
                    level={level}
                    result={result}
                    onRetry={() => play(level)}
                    onNext={() => {
                        const next = level.levelIndex + 1;
                        dispatch(selectMissionLevel({missionId: level.missionId, levelIndex: next}));
                        play(getMissionLevel(level.missionId, next));
                    }}
                />
            )}
        </Wrapper>
    )
}

const NOTICE_TIME = 4000;   // ms a game notice stays on screen

/** A short message from the game (game.notice), shown for 4 s. */
const Notice = () => {
    const [notice, setNotice] = useState(null);
    useEffect(() => {
        let lastId = game.notice?.id;   // an old notice from before this mount is not shown again
        let hideTimer = null;
        const id = setInterval(() => {
            const next = game.notice;
            if (!next || next.id === lastId) return;
            lastId = next.id;
            setNotice(next);
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => setNotice(null), NOTICE_TIME);
        }, 100);
        return () => {
            clearInterval(id);
            clearTimeout(hideTimer);
        };
    }, []);
    return notice ? <GameNotice key={notice.id}>{notice.icon} {notice.text}</GameNotice> : null;
};

/**
 * Read player stats from the game loop for the HUD.
 */
function useUserStats() {
    const [stats, setStats] = useState({
        health: 1, maxHealth: 1, bulletAmount: 0, weaponType: null, targetsLeft: 0,
        healthBottles: 0, isHealing: false, boostSeconds: 0, ownedGuns: '', grenades: 0, mines: 0,
        shockGrenades: 0, shockMines: 0, shields: 0,
    });

    useEffect(() => {
        const id = setInterval(() => {
            const user = game.user;
            if (!user) return;
            setStats(prev => {
                const next = {
                    health: Math.max(0, user.health),
                    maxHealth: user.maxHealth,
                    bulletAmount: user.bulletAmount,
                    weaponType: user.weapon.type,
                    targetsLeft: (game.enemies || []).filter(enemy => enemy.isTarget).length,
                    healthBottles: game.carriedHealthBottles || 0,
                    isHealing: !!game.isHealing,
                    boostSeconds: Math.ceil(game.getDamageBoostLeft() / 1000),
                    ownedGuns: [...(game.ownedWeapons || [])].join(','),
                    grenades: game.range ? '∞' : game.grenadeCount || 0,   // endless on the shooting range
                    mines: game.mineCount || 0,
                    shockGrenades: game.range ? '∞' : game.shockGrenadeCount || 0,
                    shockMines: game.shockMineCount || 0,
                    shields: game.shieldCount || 0,
                };
                const changed = Object.keys(next).some(key => next[key] !== prev[key]);
                return changed ? next : prev;
            });
        }, 100);
        return () => clearInterval(id);
    }, []);

    return stats;
}

const Heart = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill={colors.red} stroke={colors.bgDark} strokeWidth="1.5"
              d="M12 21 C 5 15, 2 12, 2 8 a5 5 0 0 1 10 -1 a5 5 0 0 1 10 1 c 0 4 -3 7 -10 13Z"/>
    </svg>
);

const BottleIcon = () => (
    <svg viewBox="0 0 24 32" aria-hidden="true">
        <path d="M9 2 h6 v5 q6 2 6 9 v11 q0 3 -3 3 H6 q-3 0 -3 -3 V16 q0 -7 6 -9Z"
              fill="#dff0eb" stroke={colors.bgDark} strokeWidth="1.5"/>
        <path d="M3.8 17 H20.2 V27 q0 2.2 -2.2 2.2 H6 q-2.2 0 -2.2 -2.2Z" fill={colors.red}/>
        <rect x="8.5" y="0.8" width="7" height="4" rx="1" fill="#b8612f" stroke={colors.bgDark}/>
        <path d="M10.5 19 h3 v2.5 h2.5 v3 h-2.5 v2.5 h-3 v-2.5 h-2.5 v-3 h2.5Z" fill={colors.cream}/>
    </svg>
);

const BoltIcon = () => (
    <svg viewBox="0 0 16 24" aria-hidden="true">
        <path d="M10 1 L2 14 H7 L5 23 L14 9 H9Z" fill="#f39a1e" stroke={colors.bgDark} strokeWidth="1.2"/>
    </svg>
);

const GrenadeIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="9" y="1.5" width="6" height="4" fill="#9a9a8c" stroke={colors.bgDark} strokeWidth="1.2"/>
        <path d="M15 3.5 q5 0 5 5" fill="none" stroke="#9a9a8c" strokeWidth="1.6"/>
        <ellipse cx="12" cy="14" rx="7.5" ry="8.5" fill="#4f5d2f" stroke={colors.bgDark} strokeWidth="1.5"/>
        <path d="M4.5 14 H19.5 M12 5.5 V22.5" stroke={colors.bgDark} strokeOpacity="0.5" strokeWidth="1"/>
    </svg>
);

const ShockGrenadeIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="9" y="1.5" width="6" height="4" fill="#9a9a8c" stroke={colors.bgDark} strokeWidth="1.2"/>
        <ellipse cx="12" cy="14" rx="7.5" ry="8.5" fill="#2f5fae" stroke={colors.bgDark} strokeWidth="1.5"/>
        <path d="M13.5 7 L9 15 H12 L10.5 21 L15.5 12.5 H12.5Z" fill="#cfe6ff"/>
    </svg>
);

const ShockMineIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="14" rx="10.5" ry="6.5" fill="#2f4f86" stroke={colors.bgDark} strokeWidth="1.5"/>
        <ellipse cx="12" cy="12.5" rx="5" ry="3" fill="#4f7fc4" stroke={colors.bgDark} strokeWidth="1.2"/>
        <path d="M13 7 L10 12.5 H12.5 L11 17 L14.5 11 H12Z" fill="#cfe6ff"/>
    </svg>
);

const MineIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="14" rx="10.5" ry="6.5" fill="#5b5f3a" stroke={colors.bgDark} strokeWidth="1.5"/>
        <ellipse cx="12" cy="12.5" rx="5" ry="3" fill="#7a7f52" stroke={colors.bgDark} strokeWidth="1.2"/>
        <circle cx="12" cy="12" r="1.6" fill="#ff3b2f"/>
    </svg>
);

/** Bottom center: the guns (number keys / click to switch). */
const GunDock = ({level}) => {
    const {weaponType, bulletAmount, ownedGuns} = useUserStats();
    const levelGuns = level.isMission
        ? new Set([...level.startGuns, ...getEnemyGunTypes(level.enemies)])
        : null;
    return (
        <GunDockWrapper>
            <GunList
                weaponType={weaponType}
                bulletAmount={bulletAmount}
                ownedGuns={ownedGuns.split(',')}
                levelGuns={levelGuns}
            />
        </GunDockWrapper>
    );
};

const Header = ({level, controlsDisabled}) => {
    const dispatch = useDispatch();
    const {selectedLevel} = useSelector(state => state.app);
    const avatarRef = useRef(null);
    const {
        health, maxHealth, targetsLeft, healthBottles, isHealing, boostSeconds,
    } = useUserStats();
    const canDrink = healthBottles > 0 && !isHealing && health > 0 && health < maxHealth;

    useEffect(() => {
        const canvas = avatarRef.current;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvas.height = 32 * dpr;
        drawPortrait(canvas.getContext('2d'), 32 * dpr, level.theme);
    }, [level.theme]);

    return (
        <HeaderWrapper>
            <LineGroup>
                <Avatar ref={avatarRef}/>
                <StatusPanel>
                    {level.isMission && (
                        <div><small>{targetsLeft ? `GANGSTERS LEFT ${targetsLeft}` : 'EXIT OPEN: GO TO THE DOOR'}</small></div>
                    )}
                    <HealthRow>
                        <Heart/>
                        <HealthBar $value={100 * health / maxHealth} $healing={isHealing}/>
                    </HealthRow>
                </StatusPanel>
                <HudBottleButton
                    type="button"
                    disabled={!canDrink}
                    $healing={isHealing}
                    // keep focus on the board: SPACE (reload) must not press this button
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => game.drinkHealthBottle()}
                    title={isHealing
                        ? 'Healing... any damage stops it'
                        : healthBottles > 0
                            ? 'Drink a health bottle (Q): health refills in a few seconds'
                            : 'No health bottles. Find them on the map'}
                >
                    <BottleIcon/>
                    <span>×{healthBottles}</span>
                </HudBottleButton>
                {boostSeconds > 0 && (
                    <BoostTimer title="Damage x2">
                        <BoltIcon/>
                        <span>x2 {boostSeconds}s</span>
                    </BoostTimer>
                )}
            </LineGroup>
            <LevelNumber>
                {level.isRange
                    ? 'SHOOTING RANGE'
                    : level.isMission ? `LEVEL ${level.levelIndex + 1}/${level.levelCount}` : `LEVEL ${selectedLevel + 1}`}
            </LevelNumber>
            <LineGroup>
                <GameControls disabled={controlsDisabled}/>
                <IconButton title="Settings" onClick={() => dispatch(openSettings())}>
                    <SettingsIcon/>
                </IconButton>
            </LineGroup>
        </HeaderWrapper>
    )
}

/** Grenades, then mines: a column in the bottom left corner, each with its key and damage tag. */
const ExplosivesDock = () => {
    const {grenades, mines, shockGrenades, shockMines, shields} = useUserStats();
    return (
        <ExplosivesDockWrapper>
            <ExplosiveColumn>
                <ExplosiveCounter $empty={!grenades} title="Grenades: press E to throw one at the mouse">
                    <GrenadeIcon/>
                    <span>×{grenades}</span>
                    <kbd>E</kbd>
                </ExplosiveCounter>
                <ExplosiveDamage title={GRENADE_DAMAGE_TITLE}>{GRENADE_DAMAGE_LABEL}</ExplosiveDamage>
            </ExplosiveColumn>
            <ExplosiveColumn>
                <ExplosiveCounter $empty={!shockGrenades} title={SHOCK_GRENADE_TITLE}>
                    <ShockGrenadeIcon/>
                    <span>×{shockGrenades}</span>
                    <kbd>R</kbd>
                </ExplosiveCounter>
                <ExplosiveDamage title={SHOCK_GRENADE_TITLE}>{shockLabel(SHOCK_GRENADE)}</ExplosiveDamage>
            </ExplosiveColumn>
            <ExplosiveColumn>
                <ExplosiveCounter $empty={!mines} title="Mines: press X to put one under you. It goes off when an enemy steps on it">
                    <MineIcon/>
                    <span>×{mines}</span>
                    <kbd>X</kbd>
                </ExplosiveCounter>
                <ExplosiveDamage title={MINE_DAMAGE_TITLE}>{MINE_DAMAGE_LABEL}</ExplosiveDamage>
            </ExplosiveColumn>
            <ExplosiveColumn>
                <ExplosiveCounter $empty={!shockMines} title={SHOCK_MINE_TITLE}>
                    <ShockMineIcon/>
                    <span>×{shockMines}</span>
                    <kbd>C</kbd>
                </ExplosiveCounter>
                <ExplosiveDamage title={SHOCK_MINE_TITLE}>{shockLabel(SHOCK_MINE)}</ExplosiveDamage>
            </ExplosiveColumn>
            <ExplosiveColumn>
                <ExplosiveCounter $empty={!shields} title={SHIELD_TITLE}>
                    <ShieldIcon/>
                    <span>×{shields}</span>
                    <kbd>F</kbd>
                </ExplosiveCounter>
                <ExplosiveDamage title={SHIELD_TITLE}>{SHIELD.health} HP · {SHIELD.life / 1000}s</ExplosiveDamage>
            </ExplosiveColumn>
        </ExplosivesDockWrapper>
    );
};

const SHIELD_TITLE = `Shield: press F to set a half circle in front of you, facing the mouse. `
    + `It stops shots and blasts from outside, has ${SHIELD.health} HP and drains over ${SHIELD.life / 1000}s`;

const ShieldIcon = () => (
    <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 13 A8 8 0 0 1 17 13" fill="none" stroke="#78c8ff" strokeWidth="3" strokeLinecap="round"/>
        <circle cx="10" cy="14" r="2" fill="currentColor"/>
    </svg>
);

const PauseIcon = () => (
    <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor"/>
        <rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor"/>
    </svg>
);

const PlayIcon = () => (
    <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 2 L14 8 L4 14 Z" fill="currentColor"/>
    </svg>
);

/** Bottom left: back to the menu and play/pause. */
const GameControls = ({disabled}) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const {isGamePaused} = useSelector(state => state.app);
    // keep focus on the board: SPACE (reload) must not press these buttons
    const keepFocus = e => e.preventDefault();

    return (
        <GamePanel>
            <button type="button" title="Back to the menu" onMouseDown={keepFocus}
                    onClick={() => {
                        dispatch(closeSettings());
                        navigate(URL.MENU);
                    }}>MENU</button>
            <button type="button" title={isGamePaused ? 'Play' : 'Pause'} onMouseDown={keepFocus}
                    disabled={disabled}
                    aria-label={isGamePaused ? 'Play' : 'Pause'}
                    onClick={() => dispatch(setIsGamePaused(!isGamePaused))}>
                {isGamePaused ? <PlayIcon/> : <PauseIcon/>}
            </button>
        </GamePanel>
    );
};

/** "PAUSED" in the middle of the board. */
const PausedNote = ({disabled}) => {
    const {isGamePaused, isShowSettings} = useSelector(state => state.app);
    return isGamePaused && !isShowSettings && !disabled ? <PausedLabel>PAUSED</PausedLabel> : null;
};

// keep focus on the board: W/A/S/D and SPACE must not go to the panel
const keepFocus = e => e.preventDefault();

const RANGE_TOGGLES = [
    {key: 'fightBack', label: 'Targets move and shoot'},
    {key: 'god', label: 'God mode (no damage)'},
    {key: 'infiniteAmmo', label: 'Endless ammo and mines'},
    {key: 'autoRespawn', label: 'Killed targets come back'},
];

/**
 * Shooting range: every enemy and animal stands in its own row. Pick a gun (keys 1-0 or the gun list),
 * go to a row and shoot; each kill shows what it took.
 */
const RangePanel = ({runId}) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [isOpen, setIsOpen] = useState(true);
    const [row, setRow] = useState(0);
    const [options, setOptions] = useState({fightBack: false, god: true, infiniteAmmo: true, autoRespawn: true});
    const [records, setRecords] = useState([]);

    // Options go to the game now and after every restart (TRY AGAIN makes a new range).
    useEffect(() => {
        if (!game.range) return;
        game.range.passive = !options.fightBack;
        game.range.god = options.god;
        game.range.infiniteAmmo = options.infiniteAmmo;
        game.range.autoRespawn = options.autoRespawn;
    }, [options, runId]);

    // Kill records from the game loop.
    useEffect(() => {
        const id = setInterval(() => {
            const list = game.range?.records || [];
            setRecords(prev => prev.length === list.length && prev[0]?.id === list[0]?.id ? prev : [...list]);
        }, 200);
        return () => clearInterval(id);
    }, []);

    if (!isOpen) {
        return <RangeCollapsed type="button" onMouseDown={keepFocus} onClick={() => setIsOpen(true)}>RANGE ▸</RangeCollapsed>;
    }

    const option = (target, index) => (
        <option key={index} value={index}>{target.label} · {target.health} HP</option>
    );
    const gunnerRows = RANGE_TARGETS.map((target, index) => [target, index]).filter(([t]) => !t.isAnimal);
    const animalRows = RANGE_TARGETS.map((target, index) => [target, index]).filter(([t]) => t.isAnimal);

    return (
        <RangePanelWrapper>
            <h3>
                SHOOTING RANGE
                <RangeChip type="button" style={{flex: 'none'}} onMouseDown={keepFocus} onClick={() => setIsOpen(false)}
                           title="Hide the panel">◂</RangeChip>
            </h3>
            <p style={{margin: 0, opacity: 0.8}}>
                Every enemy look and animal has its own row, {TARGETS_PER_ROW} in each. Pick a gun with keys 1-0
                or at the top right, walk along the rows and shoot.
            </p>
            <div>
                <label htmlFor="range-row">GO TO ROW</label>
                <select id="range-row" value={row} onChange={e => {
                    const index = Number(e.target.value);
                    setRow(index);
                    game.moveUserToRangeRow(index);
                    e.target.blur();   // W/S on a focused select would change the row
                }}>
                    <optgroup label="People">{gunnerRows.map(([target, index]) => option(target, index))}</optgroup>
                    <optgroup label="Animals">{animalRows.map(([target, index]) => option(target, index))}</optgroup>
                </select>
            </div>
            <RangeActions>
                <button type="button" data-primary onMouseDown={keepFocus} onClick={() => game.respawnRangeTargets()}
                        title="Every target back, at full health">RESPAWN ALL</button>
                <button type="button" onMouseDown={keepFocus} title="Leave the shooting range, back to the menu"
                        onClick={() => {
                            dispatch(closeSettings());
                            navigate(URL.MENU);
                        }}>EXIT RANGE</button>
            </RangeActions>
            <RangeChips>
                {RANGE_TOGGLES.map(({key, label}) => (
                    <RangeChip key={key} type="button" $wide $on={options[key]} onMouseDown={keepFocus}
                               onClick={() => setOptions(prev => ({...prev, [key]: !prev[key]}))}>
                        {options[key] ? '☑' : '☐'} {label}
                    </RangeChip>
                ))}
            </RangeChips>
            <h3 style={{fontSize: 16}}>
                KILLS
                {records.length > 0 && (
                    <RangeChip type="button" style={{flex: 'none', fontSize: 12}} onMouseDown={keepFocus}
                               onClick={() => {
                                   game.range.records = [];
                                   setRecords([]);
                               }}>RESET</RangeChip>
                )}
            </h3>
            <RangeResults>
                {records.length ? (
                    <table>
                        <thead>
                        <tr><th>Target</th><th>Gun</th><th>Hits</th><th>Dmg</th><th>Time</th></tr>
                        </thead>
                        <tbody>
                        {records.map(record => (
                            <tr key={record.id}>
                                <td>{record.target}</td>
                                <td>{record.weapon}</td>
                                <td>{record.hits}</td>
                                <td title={`${record.health} HP`}>{record.damage}</td>
                                <td>{record.time}s</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                ) : <p>Shoot a target: every kill shows the gun, hits, damage and time from the first hit.</p>}
            </RangeResults>
        </RangePanelWrapper>
    );
};

/** Map zoom: only these buttons (no mouse wheel, no keys). */
const ZoomControls = () => {
    const [zoom, setZoom] = useState(game.zoom);

    const change = steps => setZoom(game.changeZoom(steps));
    // keep focus on the board: SPACE (reload) must not press these buttons
    const keepFocus = e => e.preventDefault();

    return (
        <ZoomPanel>
            <button type="button" title="Zoom in" onMouseDown={keepFocus}
                    disabled={zoom >= ZOOM.max} onClick={() => change(1)}>+</button>
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" title="Zoom out" onMouseDown={keepFocus}
                    disabled={zoom <= ZOOM.min} onClick={() => change(-1)}>−</button>
        </ZoomPanel>
    );
};

/** The volume of each group of sounds, under the master volume. */
const SOUND_GROUP_SLIDERS = [
    [SOUND_GROUP.STEPS, 'Steps'],
    [SOUND_GROUP.ANIMALS, 'Animals'],
    [SOUND_GROUP.SHOTS, 'Shots'],
    [SOUND_GROUP.GRENADES, 'Grenades'],
];

/**
 * A 0-10 volume slider. After a change it plays one sound of its group at the new volume
 * (once when the slider stops moving, not on every step of a drag).
 */
const VolumeSlider = ({label, value, group, $sub, onChange}) => {
    const timer = useRef(null);
    useEffect(() => () => clearTimeout(timer.current), []);
    const change = volume => {
        onChange(volume);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => previewSoundGroup(group), 150);
    };
    return (
        <VolumeRow $sub={$sub}>
            <span>{label}</span>
            <input type="range" min="0" max="10" step="1" value={value} aria-label={label}
                   onChange={e => change(Number(e.target.value))}/>
            <b>{value === 0 ? 'OFF' : value}</b>
        </VolumeRow>
    );
};

const Settings = () => {
    let navigate = useNavigate();
    const {
        shootVolume,
        soundVolumes,
        gameSpeed,
        isBulletFlyLimited,
        isUserControlBulletDirection,
        isBigBulletsImageEnabled,
        isVisibleAllEnemy,
        isStepsOnlyInSight,
    } = useSelector(state => state.app);
    const dispatch = useDispatch();


    const onIncreaseGameSpeed = () => dispatch(increaseGameSpeed())
    const onDecreaseGameSpeed = () => dispatch(decreaseGameSpeed())

    const onSwitchBulletFlyLimited = () => dispatch(setIsBulletFlyLimited(!isBulletFlyLimited))
    const onSwitchIsUserControlBulletDirection = () => dispatch(setIspUserControlBulletDirection(!isUserControlBulletDirection))
    const onSwitchBigBulletImage = () => dispatch(setIsBigBulletsImageEnabled(!isBigBulletsImageEnabled))
    const onChangeAllEnemyVisible = () => dispatch(setIsVisibleAllEnemy(!isVisibleAllEnemy))
    const onChangeStepsOnlyInSight = () => dispatch(setIsStepsOnlyInSight(!isStepsOnlyInSight))

    return (
        <Overlay>
            <Popup>
                <Title>SETTINGS</Title>
                <VolumeSlider label="Master volume" value={shootVolume}
                              onChange={volume => dispatch(setShootVolume(volume))}/>
                {SOUND_GROUP_SLIDERS.map(([group, label]) => (
                    <VolumeSlider key={group} $sub label={label} group={group} value={soundVolumes[group]}
                                  onChange={volume => dispatch(setSoundVolume({group, volume}))}/>
                ))}
                <SettingsItem is={isBulletFlyLimited} label="Limit bullet distance"
                              onClick={onSwitchBulletFlyLimited}/>
                <SettingsItem is={isUserControlBulletDirection} label="User control bullet direction"
                              onClick={onSwitchIsUserControlBulletDirection}/>
                <SettingsItem is={isBigBulletsImageEnabled} label="Big bullets" onClick={onSwitchBigBulletImage}/>
                <SettingsItem is={isVisibleAllEnemy} label="All enemies visible" onClick={onChangeAllEnemyVisible}/>
                <SettingsItem is={isStepsOnlyInSight} label="Enemy steps only with no blocks between"
                              onClick={onChangeStepsOnlyInSight}/>
                <MoreLessWrapper>
                    Game speed
                    <div>
                        <GameButton $small onClick={onDecreaseGameSpeed}>-</GameButton>
                        {gameSpeed}
                        <GameButton $small onClick={onIncreaseGameSpeed}>+</GameButton>
                    </div>
                </MoreLessWrapper>
                <ButtonRow>
                    <GameButton onClick={() => {
                        dispatch(closeSettings())
                        navigate("/")
                    }}>MENU</GameButton>
                    <GameButton $primary onClick={() => dispatch(closeSettings())}>RESUME</GameButton>
                </ButtonRow>
            </Popup>
        </Overlay>
    )
}

const SettingsItem = ({is, label, onClick}) => {
    return (
        <SettingsItemWrapper>
            <span>{label}</span>
            <Toggle type="button" role="switch" aria-checked={is} aria-label={label} $on={is} onClick={onClick}/>
        </SettingsItemWrapper>
    )
}

/** Before a level, on top of the screen: the guns the player has at its start, in one row like the gun bar.
 *  One click picks one and starts the level. */
const GunPickPopup = ({level, onPick}) => {
    const owned = level.isMission ? level.startGuns : WEAPONS.map(weapon => weapon.type);
    return (
        <Overlay $top>
            <GunPickPanel>
                <span>CHOOSE YOUR GUN</span>
                <GunList ownedGuns={owned} levelGuns={new Set(owned)} onPick={onPick}/>
            </GunPickPanel>
        </Overlay>
    );
};

const TryAgainPopup = ({level, onRetry}) => {
    let navigate = useNavigate();
    const dispatch = useDispatch();

    return (
        <Overlay>
            <Popup>
                <Title>GAME OVER</Title>
                {game.deathCause && <DeathCause>{game.deathCause.text}</DeathCause>}
                <ButtonRow>
                    <GameButton onClick={() => {
                        dispatch(setIsUserDead(false))
                        navigate(level.isMission ? missionUrl(level.missionId) : URL.MENU)
                    }}>{level.isMission ? 'ROADMAP' : 'MENU'}</GameButton>
                    <GameButton $primary onClick={onRetry}>TRY AGAIN</GameButton>
                </ButtonRow>
            </Popup>
        </Overlay>
    )
}

/** Falling confetti over the whole screen (mission complete). Does not catch clicks. */
const Confetti = () => {
    const ref = React.useRef(null);
    React.useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas.getContext('2d');
        const colors = ['#f4c542', '#e0332b', '#3fa7ff', '#7ad36b', '#ff7ae0', '#ffffff', '#ff9a2e'];
        let w, h, frame;
        const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
        resize();
        window.addEventListener('resize', resize);
        const piece = (top) => ({
            x: Math.random() * w, y: top ? -20 - Math.random() * h : Math.random() * h,
            size: 6 + Math.random() * 8, vy: 1.5 + Math.random() * 3, vx: -1 + Math.random() * 2,
            angle: Math.random() * Math.PI, spin: -0.2 + Math.random() * 0.4,
            sway: Math.random() * Math.PI * 2, color: colors[Math.floor(Math.random() * colors.length)],
        });
        const pieces = Array.from({length: 220}, () => piece(true));
        const tick = () => {
            ctx.clearRect(0, 0, w, h);
            pieces.forEach((c, i) => {
                c.sway += 0.05;
                c.x += c.vx + Math.sin(c.sway);
                c.y += c.vy;
                c.angle += c.spin;
                if (c.y > h + 20) pieces[i] = {...piece(false), y: -20};
                ctx.save();
                ctx.translate(c.x, c.y);
                ctx.rotate(c.angle);
                ctx.fillStyle = c.color;
                ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2 * (0.4 + Math.abs(Math.sin(c.sway))));
                ctx.restore();
            });
            frame = requestAnimationFrame(tick);
        };
        tick();
        return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); };
    }, []);
    return <canvas ref={ref} style={{position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1000}}/>;
};

const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const LevelCompletePopup = ({level, result, onRetry, onNext}) => {
    const navigate = useNavigate();
    const hasNext = level.levelIndex + 1 < level.levelCount;

    return (
        <Overlay>
            <Popup>
                <Title>{hasNext ? `LEVEL ${level.levelIndex + 1} COMPLETE` : 'MISSION COMPLETE'}</Title>
                <ResultStars aria-label={`${result.stars} of 3 stars`}>
                    {[1, 2, 3].map(star => <span key={star} data-on={star <= result.stars}>★</span>)}
                </ResultStars>
                <ResultTable>
                    <tbody>
                    <tr><td>Time</td><td>{formatTime(result.time)} <small>(par {formatTime(level.parTime)})</small></td></tr>
                    <tr><td>Gangsters stopped</td><td>{result.kills - result.animals}</td></tr>
                    <tr><td>Animals</td><td>{result.animals}</td></tr>
                    <tr><td>Accuracy</td><td>{Math.round(result.accuracy * 100)}%</td></tr>
                    <tr><td>Health left</td><td>{Math.round(result.healthLeft * 100)}%</td></tr>
                    </tbody>
                </ResultTable>
                <ButtonRow>
                    {hasNext ? <>
                        <GameButton onClick={() => navigate(missionUrl(level.missionId))}>ROADMAP</GameButton>
                        <GameButton onClick={onRetry}>RETRY</GameButton>
                        <GameButton $primary onClick={onNext}>NEXT</GameButton>
                    </> : <GameButton $primary onClick={() => navigate(missionUrl(level.missionId))}>END</GameButton>}
                </ButtonRow>
            </Popup>
            {!hasNext && <Confetti/>}
        </Overlay>
    )
}

export default PlayRoomPage;
