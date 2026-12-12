import React, {useEffect, useRef, useState} from "react";
import {useNavigate} from "react-router";
import {useDispatch, useSelector} from 'react-redux'

import {
    closeSettings,
    disableUserSound,
    enableUserSound,
    openSettings,
    setIsUserDead,
    increaseGameSpeed,
    decreaseGameSpeed,
    enableEnemySound,
    disableEnemySound,
    setIsBulletFlyLimited,
    setIspUserControlBulletDirection,
    setIsBigBulletsImageEnabled,
    setIsVisibleAllEnemy,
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
    LevelBanner,
    ResultStars,
    ResultTable,
    IconButton,
    LineGroup,
    MoreLessWrapper,
    Overlay,
    Popup,
    SettingsItemWrapper,
    StatusPanel,
    Title,
    Toggle,
    Wrapper
} from './play-room.page.style.js'

import {ReactComponent as SettingsIcon} from "../../img/icons/settings.svg";
import GunList from "../../components/gun-list/gun-list";
import {game} from "../../utils/game";
import {drawPortrait} from "../../utils/sprites";
import {colors} from "../../utils/theme";
import {PLAY_MODE} from "../../utils/types";
import {getMissionLevel, getStars, MISSION, MISSION_LEVELS} from "../../utils/mission.data";
import {URL} from "../../App";

/** The level to play, classic or mission, as game.start() expects it. */
function useCurrentLevel() {
    const {playMode, selectedLevel, selectedMissionLevel, levels} = useSelector(state => state.app);
    return playMode === PLAY_MODE.MISSION ? getMissionLevel(selectedMissionLevel) : levels[selectedLevel];
}

/**
 * Start (or restart) a level and record the attempt for mission levels.
 */
function useStartLevel(setResult) {
    const dispatch = useDispatch();
    return level => {
        game.halt();
        setResult(null);
        if (level.isMission) {
            dispatch(recordMissionAttempt(level.levelIndex));
        }
        game.start(level);
    };
}

const PlayRoomPage = () => {
    const {
        isShowSettings,
        isUserDead,
        isUserSoundEnabled,
        isEnemySoundEnabled,
        gameSpeed,
        isBulletFlyLimited,
        isUserControlBulletDirection,
        isBigBulletsImageEnabled,
        isVisibleAllEnemy,
        isAutoShoot,
    } = useSelector(state => state.app);

    const dispatch = useDispatch();
    const level = useCurrentLevel();
    const [result, setResult] = useState(null);
    const [runId, setRunId] = useState(0);
    const startLevel = useStartLevel(setResult);
    const onSetIsUserDead = is => dispatch(setIsUserDead(is));

    const onLevelComplete = run => {
        const stars = getStars(run, game.level.parTime);
        const finished = {...run, stars};
        dispatch(recordMissionWin({levelIndex: game.level.levelIndex, result: finished}));
        setResult(finished);
    };

    const onUserDied = () => {
        if (game.level?.isMission) {
            dispatch(recordMissionFail(game.level.levelIndex));
        }
    };

    const play = nextLevel => {
        setRunId(id => id + 1);
        startLevel(nextLevel);
    };

    useEffect(() => {
        game.init({
            onSetIsUserDead,
            onLevelComplete,
            onUserDied,
            isUserSoundEnabled,
            isEnemySoundEnabled,
            isBulletFlyLimited,
            gameSpeed,
            isUserControlBulletDirection,
            isBigBulletsImageEnabled,
            isVisibleAllEnemy,
            isAutoShoot,
        });
        play(level);

        return () => game.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <Wrapper>
            <Header level={level}/>
            <CanvasBoardWrapper id="canvas_board_wrapper">
                <CanvasBoard id="static_canvas_game_board"/>
                <CanvasBoard id="canvas_game_board"/>
                {level.isMission && (
                    <LevelBanner key={runId}>
                        <small>{MISSION.title} · Level {level.levelIndex + 1}</small>
                        <div>{level.name}</div>
                        <p>{MISSION_LEVELS[level.levelIndex].brief}</p>
                    </LevelBanner>
                )}
            </CanvasBoardWrapper>
            {isShowSettings && <Settings/>}
            {isUserDead && !result && <TryAgainPopup level={level} onRetry={() => play(level)}/>}
            {result && (
                <LevelCompletePopup
                    level={level}
                    result={result}
                    onRetry={() => play(level)}
                    onNext={() => {
                        const next = level.levelIndex + 1;
                        dispatch(selectMissionLevel(next));
                        play(getMissionLevel(next));
                    }}
                />
            )}
        </Wrapper>
    )
}

/**
 * Read player stats from the game loop for the HUD.
 */
function useUserStats() {
    const [stats, setStats] = useState({health: 1, maxHealth: 1, bulletAmount: 0, weaponType: null, targetsLeft: 0});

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

const Header = ({level}) => {
    const dispatch = useDispatch();
    const {selectedLevel} = useSelector(state => state.app);
    const avatarRef = useRef(null);
    const {health, maxHealth, bulletAmount, weaponType, targetsLeft} = useUserStats();

    useEffect(() => {
        const canvas = avatarRef.current;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvas.height = 32 * dpr;
        drawPortrait(canvas.getContext('2d'), 32 * dpr);
    }, []);

    return (
        <HeaderWrapper>
            <LineGroup>
                <Avatar ref={avatarRef}/>
                <StatusPanel>
                    <div>
                        {level.isMission ? `MISSION ${level.levelIndex + 1}/${MISSION_LEVELS.length}` : `LEVEL ${selectedLevel + 1}`}
                        {level.isMission && <small> · GANGSTERS LEFT {targetsLeft}</small>}
                    </div>
                    <HealthRow>
                        <Heart/>
                        <HealthBar $value={100 * health / maxHealth}/>
                    </HealthRow>
                </StatusPanel>
            </LineGroup>
            <LineGroup>
                <GunList weaponType={weaponType} bulletAmount={bulletAmount}/>
                <IconButton title="Settings" onClick={() => dispatch(openSettings())}>
                    <SettingsIcon/>
                </IconButton>
            </LineGroup>
        </HeaderWrapper>
    )
}

const Settings = () => {
    let navigate = useNavigate();
    const {
        isUserSoundEnabled,
        isEnemySoundEnabled,
        gameSpeed,
        isBulletFlyLimited,
        isUserControlBulletDirection,
        isBigBulletsImageEnabled,
        isVisibleAllEnemy
    } = useSelector(state => state.app);
    const dispatch = useDispatch();

    const onSwitchUserSound = () => isUserSoundEnabled ? dispatch(disableUserSound()) : dispatch(enableUserSound());
    const onSwitchEnemySound = () => isEnemySoundEnabled ? dispatch(disableEnemySound()) : dispatch(enableEnemySound());

    const onIncreaseGameSpeed = () => dispatch(increaseGameSpeed())
    const onDecreaseGameSpeed = () => dispatch(decreaseGameSpeed())

    const onSwitchBulletFlyLimited = () => dispatch(setIsBulletFlyLimited(!isBulletFlyLimited))
    const onSwitchIsUserControlBulletDirection = () => dispatch(setIspUserControlBulletDirection(!isUserControlBulletDirection))
    const onSwitchBigBulletImage = () => dispatch(setIsBigBulletsImageEnabled(!isBigBulletsImageEnabled))
    const onChangeAllEnemyVisible = () => dispatch(setIsVisibleAllEnemy(!isVisibleAllEnemy))

    return (
        <Overlay>
            <Popup>
                <Title>SETTINGS</Title>
                <SettingsItem is={isUserSoundEnabled} label="User shoot sound" onClick={onSwitchUserSound}/>
                <SettingsItem is={isEnemySoundEnabled} label="Enemy shoot sound" onClick={onSwitchEnemySound}/>
                <SettingsItem is={isBulletFlyLimited} label="Limit bullet distance"
                              onClick={onSwitchBulletFlyLimited}/>
                <SettingsItem is={isUserControlBulletDirection} label="User control bullet direction"
                              onClick={onSwitchIsUserControlBulletDirection}/>
                <SettingsItem is={isBigBulletsImageEnabled} label="Big bullets" onClick={onSwitchBigBulletImage}/>
                <SettingsItem is={isVisibleAllEnemy} label="All enemies visible" onClick={onChangeAllEnemyVisible}/>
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

const TryAgainPopup = ({level, onRetry}) => {
    let navigate = useNavigate();
    const dispatch = useDispatch();

    return (
        <Overlay>
            <Popup>
                <Title>GAME OVER</Title>
                <ButtonRow>
                    <GameButton onClick={() => {
                        dispatch(setIsUserDead(false))
                        navigate(level.isMission ? URL.MISSION : URL.MENU)
                    }}>{level.isMission ? 'ROADMAP' : 'MENU'}</GameButton>
                    <GameButton $primary onClick={onRetry}>TRY AGAIN</GameButton>
                </ButtonRow>
            </Popup>
        </Overlay>
    )
}

const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const LevelCompletePopup = ({level, result, onRetry, onNext}) => {
    const navigate = useNavigate();
    const hasNext = level.levelIndex + 1 < MISSION_LEVELS.length;

    return (
        <Overlay>
            <Popup>
                <Title>{hasNext ? 'LEVEL COMPLETE' : 'MISSION COMPLETE'}</Title>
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
                    <GameButton onClick={() => navigate(URL.MISSION)}>ROADMAP</GameButton>
                    <GameButton onClick={onRetry}>RETRY</GameButton>
                    {hasNext && <GameButton $primary onClick={onNext}>NEXT</GameButton>}
                </ButtonRow>
            </Popup>
        </Overlay>
    )
}

export default PlayRoomPage;
