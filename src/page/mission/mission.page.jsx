import React, {useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate} from 'react-router';

import {
    BackButton,
    Brief,
    Chip,
    Chips,
    DetailsPanel,
    DetailsTitle,
    Header,
    MapPath,
    Node,
    NodeStars,
    PlayButton,
    ResetButton,
    Roadmap,
    Section,
    StatusCell,
    Subtitle,
    Table,
    Title,
    Wrapper,
} from './mission.page.style';
import {resetMissionProgress, selectMissionLevel} from '../../features/app.slice';
import {getLevelIntel, getMissionLevel, MISSION, MISSION_LEVELS} from '../../utils/mission.data';
import {ENEMY_KINDS, getEnemyGunTypes} from '../../utils/enemy';
import {getWeaponByType} from '../../utils/gun';

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 260;

// Winding road across the map, one stop per level.
const NODES = MISSION_LEVELS.map((_, i) => ({
    x: 60 + i * (MAP_WIDTH - 120) / (MISSION_LEVELS.length - 1),
    y: MAP_HEIGHT / 2 + Math.sin(i * 1.25) * 75,
}));

const ROAD = NODES.reduce((d, {x, y}, i) => {
    if (i === 0) return `M ${x} ${y}`;
    const prev = NODES[i - 1];
    const midX = (prev.x + x) / 2;
    return `${d} C ${midX} ${prev.y}, ${midX} ${y}, ${x} ${y}`;
}, '');

const formatTime = seconds => seconds === undefined
    ? '—'
    : `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const percent = value => value === undefined ? '—' : `${Math.round(value * 100)}%`;
const stars = count => '★'.repeat(count) + '☆'.repeat(3 - count);

export default function MissionPage() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const {missionProgress} = useSelector(state => state.app);

    const isCompleted = index => (missionProgress[index]?.wins || 0) > 0;
    const isUnlocked = index => index === 0 || isCompleted(index - 1);
    const nextLevel = MISSION_LEVELS.findIndex((_, i) => isUnlocked(i) && !isCompleted(i));
    const [selected, setSelected] = useState(nextLevel === -1 ? 0 : nextLevel);

    const completedCount = MISSION_LEVELS.filter((_, i) => isCompleted(i)).length;
    const totalStars = MISSION_LEVELS.reduce((sum, _, i) => sum + (missionProgress[i]?.best?.stars || 0), 0);

    const play = index => {
        dispatch(selectMissionLevel(index));
        navigate('/play');
    };

    const onReset = () => {
        if (window.confirm('Reset all mission results?')) {
            dispatch(resetMissionProgress());
            setSelected(0);
        }
    };

    const selectedProgress = missionProgress[selected];
    const intel = getLevelIntel(selected);
    const selectedLevel = getMissionLevel(selected);
    const lootGuns = [...getEnemyGunTypes(selectedLevel.enemies)]
        .filter(type => !selectedLevel.startGuns.includes(type))
        .map(type => getWeaponByType(type).name);

    return (
        <Wrapper>
            <Header>
                <div>
                    <Subtitle>MISSION · {MISSION_LEVELS.length} LEVELS</Subtitle>
                    <Title>{MISSION.title.toUpperCase()}</Title>
                </div>
                <BackButton onClick={() => navigate('/')}>MENU</BackButton>
            </Header>

            <Subtitle>
                {completedCount}/{MISSION_LEVELS.length} levels complete · {totalStars}/{MISSION_LEVELS.length * 3} ★
            </Subtitle>

            <Roadmap style={{aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}`}}>
                <MapPath viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
                    <path d={ROAD} className="road-edge"/>
                    <path d={ROAD} className="road"/>
                    <path d={ROAD} className="road-dash"/>
                </MapPath>
                {NODES.map(({x, y}, index) => {
                    const unlocked = isUnlocked(index);
                    const best = missionProgress[index]?.best;
                    return (
                        <Node
                            key={index}
                            style={{left: `${x / MAP_WIDTH * 100}%`, top: `${y / MAP_HEIGHT * 100}%`}}
                            disabled={!unlocked}
                            $completed={isCompleted(index)}
                            $current={index === nextLevel}
                            $selected={index === selected}
                            onClick={() => setSelected(index)}
                            title={unlocked ? MISSION_LEVELS[index].name : 'Locked: finish the previous level'}
                        >
                            {unlocked ? index + 1 : '🔒'}
                            {best && <NodeStars>{stars(best.stars)}</NodeStars>}
                        </Node>
                    );
                })}
            </Roadmap>

            <DetailsPanel>
                <div>
                    <Subtitle>LEVEL {selected + 1}</Subtitle>
                    <DetailsTitle>{MISSION_LEVELS[selected].name}</DetailsTitle>
                    <Brief>{MISSION_LEVELS[selected].brief}</Brief>
                    <Brief>
                        <b>Guns:</b> {selectedLevel.startGuns.map(type => getWeaponByType(type).name).join(', ')}
                        {lootGuns.length > 0 && <> · take from enemies: {lootGuns.join(', ')}</>}
                    </Brief>
                    <Chips>
                        {Object.entries(intel).map(([kind, count]) => (
                            <Chip key={kind} $animal={ENEMY_KINDS[kind].isAnimal}>
                                {count} × {ENEMY_KINDS[kind].label}
                            </Chip>
                        ))}
                        {selectedLevel.healthIds.length > 0 && (
                            <Chip $health>{selectedLevel.healthIds.length} × Health bottle</Chip>
                        )}
                        {selectedLevel.damageIds.length > 0 && (
                            <Chip $damage>{selectedLevel.damageIds.length} × Damage bottle</Chip>
                        )}
                    </Chips>
                </div>
                <div>
                    <Brief>
                        Par time {formatTime(MISSION_LEVELS[selected].parTime)}
                        {selectedProgress?.best && <> · Best {formatTime(selectedProgress.best.time)} · {stars(selectedProgress.best.stars)}</>}
                    </Brief>
                    <PlayButton disabled={!isUnlocked(selected)} onClick={() => play(selected)}>
                        {isCompleted(selected) ? 'PLAY AGAIN' : 'PLAY'}
                    </PlayButton>
                </div>
            </DetailsPanel>

            <Section>
                <h2>RESULTS</h2>
                <ResetButton onClick={onReset}>RESET</ResetButton>
            </Section>
            <Table>
                <thead>
                <tr>
                    <th>#</th>
                    <th>Level</th>
                    <th>Status</th>
                    <th>Stars</th>
                    <th>Best time</th>
                    <th>Par</th>
                    <th>Gangsters</th>
                    <th>Animals</th>
                    <th>Accuracy</th>
                    <th>Health left</th>
                    <th>Attempts</th>
                </tr>
                </thead>
                <tbody>
                {MISSION_LEVELS.map((level, index) => {
                    const progress = missionProgress[index];
                    const best = progress?.best;
                    const status = isCompleted(index) ? 'Complete' : isUnlocked(index) ? 'Open' : 'Locked';
                    return (
                        <tr key={index} data-selected={index === selected} onClick={() => setSelected(index)}>
                            <td>{index + 1}</td>
                            <td>{level.name}</td>
                            <StatusCell $status={status}>{status}</StatusCell>
                            <td>{best ? stars(best.stars) : '—'}</td>
                            <td>{formatTime(best?.time)}</td>
                            <td>{formatTime(level.parTime)}</td>
                            <td>{best ? best.kills - best.animals : '—'}</td>
                            <td>{best ? best.animals : '—'}</td>
                            <td>{percent(best?.accuracy)}</td>
                            <td>{percent(best?.healthLeft)}</td>
                            <td>{progress?.attempts || 0}</td>
                        </tr>
                    );
                })}
                </tbody>
            </Table>
        </Wrapper>
    );
}
