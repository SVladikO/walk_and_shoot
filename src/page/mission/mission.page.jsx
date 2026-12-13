import React, {useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate, useParams} from 'react-router';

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
import {getLevelIntel, getMission, getMissionLevel} from '../../utils/mission.data';
import {ENEMY_KINDS, getEnemyGunTypes} from '../../utils/enemy';
import {getWeaponByType} from '../../utils/gun';

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 260;

// Winding road across the map, one stop per level.
const getNodes = count => Array.from({length: count}, (_, i) => ({
    x: 60 + i * (MAP_WIDTH - 120) / (count - 1),
    y: MAP_HEIGHT / 2 + Math.sin(i * 1.25) * 75,
}));

const getRoad = nodes => nodes.reduce((d, {x, y}, i) => {
    if (i === 0) return `M ${x} ${y}`;
    const prev = nodes[i - 1];
    const midX = (prev.x + x) / 2;
    return `${d} C ${midX} ${prev.y}, ${midX} ${y}, ${x} ${y}`;
}, '');

const formatTime = seconds => seconds === undefined
    ? '—'
    : `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const percent = value => value === undefined ? '—' : `${Math.round(value * 100)}%`;
const stars = count => '★'.repeat(count) + '☆'.repeat(3 - count);

/** One page per mission (keyed, so switching missions starts fresh). */
export default function MissionPage() {
    const {missionId} = useParams();
    return <MissionRoadmap key={missionId}/>;
}

function MissionRoadmap() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const {missionId} = useParams();
    const mission = getMission(missionId);
    const LEVELS = mission.levels;
    const NODES = getNodes(LEVELS.length);
    const ROAD = getRoad(NODES);
    const missionProgress = useSelector(state => state.app.missionProgress[mission.id]) || {};

    const isCompleted = index => (missionProgress[index]?.wins || 0) > 0;
    const isUnlocked = index => index === 0 || isCompleted(index - 1);
    const nextLevel = LEVELS.findIndex((_, i) => isUnlocked(i) && !isCompleted(i));
    const [selected, setSelected] = useState(nextLevel === -1 ? 0 : nextLevel);

    const completedCount = LEVELS.filter((_, i) => isCompleted(i)).length;
    const totalStars = LEVELS.reduce((sum, _, i) => sum + (missionProgress[i]?.best?.stars || 0), 0);

    const play = index => {
        dispatch(selectMissionLevel({missionId: mission.id, levelIndex: index}));
        navigate('/play');
    };

    const onReset = () => {
        if (window.confirm('Reset all mission results?')) {
            dispatch(resetMissionProgress(mission.id));
            setSelected(0);
        }
    };

    const selectedProgress = missionProgress[selected];
    const intel = getLevelIntel(mission.id, selected);
    const selectedLevel = getMissionLevel(mission.id, selected);
    const lootGuns = [...getEnemyGunTypes(selectedLevel.enemies)]
        .filter(type => !selectedLevel.startGuns.includes(type))
        .map(type => getWeaponByType(type).name);

    return (
        <Wrapper $theme={mission.theme}>
            <Header>
                <div>
                    <Subtitle>MISSION · {LEVELS.length} LEVELS</Subtitle>
                    <Title>{mission.title.toUpperCase()}</Title>
                </div>
                <BackButton onClick={() => navigate('/')}>MENU</BackButton>
            </Header>

            <Subtitle>
                {completedCount}/{LEVELS.length} levels complete · {totalStars}/{LEVELS.length * 3} ★
            </Subtitle>

            <Roadmap $theme={mission.theme} style={{aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}`}}>
                <MapPath $theme={mission.theme} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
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
                            onDoubleClick={() => unlocked && play(index)}
                            title={unlocked ? `${LEVELS[index].name} (double click to play)` : 'Locked: finish the previous level'}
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
                    <DetailsTitle>{LEVELS[selected].name}</DetailsTitle>
                    <Brief>{LEVELS[selected].brief}</Brief>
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
                        Par time {formatTime(LEVELS[selected].parTime)}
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
                {LEVELS.map((level, index) => {
                    const progress = missionProgress[index];
                    const best = progress?.best;
                    const status = isCompleted(index) ? 'Complete' : isUnlocked(index) ? 'Open' : 'Locked';
                    return (
                        <tr key={index} data-selected={index === selected} onClick={() => setSelected(index)}
                            onDoubleClick={() => isUnlocked(index) && play(index)}>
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
