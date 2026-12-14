import {ENEMY_KIND} from './types';
import {WEAPONS} from './gun';
import {SNOW_LEVELS} from './mission-snow.data';

/**
 * Missions: each has 10 levels with a fixed layout and its own look (theme).
 * This file has the desert mission "Stop the Gangsters", the registry (MISSIONS)
 * and the map parser. The snow mission levels are in mission-snow.data.js.
 *
 * The screen shows 16 x 8 cells. A level map is `scale` times bigger (1.5 - 3),
 * e.g. 24 x 12 or 48 x 24 cells, and the camera follows the player.
 * The hand-made 16 x 8 zone of each level sits in the bottom-right corner.
 * Map symbols:
 *   .  free ground
 *   #  wall block
 *   U  player start
 *   H  health bottle (taken when you walk up to it, drink it from the HUD)
 *   D  damage bottle (click it when close: x2 damage for 20s)
 *   any other letter: an enemy described in `units` of that level.
 *
 * Unit options (defaults come from the enemy kind, see enemy.js):
 *   kind     ENEMY_KIND
 *   facing   'N' | 'E' | 'S' | 'W' - where the enemy looks at the start
 *   move     'stand' | 'patrol'    - what it does while calm
 *   onSpot   'hold' | 'chase'      - stays and shoots, or runs at you once it sees you
 *   scan     true                  - looks left and right while standing
 *   aggro    'sight' | 'hurt'      - 'hurt': ignores you until you hit it
 *
 * Guns: there are 10 guns (WEAPONS in gun.js, weakest first) and level N brings gun N.
 * You start level N with guns 1..N-1. The gangsters there carry gun N-1 and the new gun N:
 * kill one with the new gun and walk up to his dropped gun to take it.
 */
const {
    PISTOL, REVOLVER, AK47, SHOTGUN, MACHINE_GUN, FLAMER, PLASMA, SNIPER, ROCKETEER, LASER, BOSS,
    TIGER, BEAR, ELEPHANT,
} = ENEMY_KIND;

const DESERT_LEVELS = [
    {
        name: 'Dusty Outskirts',
        brief: 'Lookouts guard the road to the camp. They look the other way: sneak up behind them.',
        parTime: 60,
        scale: 1.5,
        map: [
            '........................',
            '.U......................',
            '.......##.....#..#....H.',
            '.......##.....######....',
            '........................',
            '..##...........##.......',
            '..##...........##...a...',
            '..........##........###.',
            '..........##...b........',
            '...............###....c.',
            '...##.........H....##...',
            '...##.c.................',
        ],
        units: {
            a: {kind: PISTOL, facing: 'E'},
            b: {kind: PISTOL, facing: 'S'},
            c: {kind: PISTOL, move: 'patrol', facing: 'W'},
        },
    },
    {
        name: 'Tiger Ravine',
        brief: 'Tigers hunt in the ravine. One gangster carries a revolver: kill him and take it.',
        parTime: 80,
        scale: 1.5,
        map: [
            '..................####..',
            '.U.....H####............',
            '.................a......',
            '........................',
            '..............#.........',
            '..............#....t....',
            '.#######..##..#..####...',
            '.......#..#.......#..a..',
            '..........#..t..H.#.....',
            '..##..t......###......#.',
            '..##.............b....#.',
            '..........t...........#.',
        ],
        units: {
            t: {kind: TIGER, facing: 'E'},
            a: {kind: REVOLVER, facing: 'N', scan: true},
            b: {kind: PISTOL, move: 'patrol', facing: 'W'},
        },
    },
    {
        name: 'Bear Hills',
        brief: 'Bears roam the hills. The gang has AK-47s now: take one from a dead gangster.',
        parTime: 105,
        scale: 1.75,
        map: [
            '......##....................',
            '.U...........###...........#',
            '....#....H.........##.B....#',
            '....#.......H......#.....#.#',
            '..............####.#.....#..',
            '............................',
            '##..........................',
            '....#...##c.....##......b...',
            '....#...........##..##......',
            '..###....#........H.##..##..',
            '..#......###..B.........##.a',
            '..#..............##.........',
            '.............D...##...B..c..',
            '.......B....................',
        ],
        units: {
            B: {kind: BEAR, move: 'patrol'},
            a: {kind: AK47, facing: 'W', scan: true},
            b: {kind: REVOLVER, facing: 'S', onSpot: 'chase'},
            c: {kind: REVOLVER, move: 'patrol', facing: 'N'},
        },
    },
    {
        name: 'Elephant Crossing',
        brief: 'Elephants are calm until you hurt them. Take a shotgun from the gang to stop them.',
        parTime: 140,
        scale: 2,
        map: [
            '........#............##.####....',
            '.U......#.....#......##E........',
            '...........H..#...####..........',
            '............###.....##........s.',
            '##..........###.####.#.....#....',
            '#.........p................#....',
            '#...........##...........s.#....',
            '............##.............#....',
            '..........................#.....',
            '..........................#..a..',
            '..##.....p##........E.....#.H...',
            '..##......................####..',
            '...D.............##...E.........',
            '...........##....##.......s..E..',
            '.................D....###.......',
            '...E..H..................p....s.',
        ],
        units: {
            E: {kind: ELEPHANT, move: 'patrol'},
            a: {kind: AK47, facing: 'S'},
            s: {kind: SHOTGUN, facing: 'W', onSpot: 'chase'},
            p: {kind: AK47, move: 'patrol', facing: 'W'},
        },
    },
    {
        name: 'Old Town',
        brief: 'Narrow streets and corners. Heavy gunners with machine guns hold the squares.',
        parTime: 160,
        scale: 2,
        map: [
            '........####H..###..............',
            '.U.........#.....#..............',
            '...........###......####........',
            '............##......H...........',
            '............##.........s........',
            '................................',
            '.................s..............',
            '###......k......................',
            '..#................#......#.....',
            '.##................#.##.#.#.##..',
            '.###.....##......#...#..#...#a..',
            '...#####.#.......#.###..###.#...',
            '.........#.......#...s...H....#.',
            '......####.....k.###.#.##.##..#.',
            '......###.##.........#..#..k..#.',
            '..........##......k..#..#.....s.',
        ],
        units: {
            s: {kind: SHOTGUN, facing: 'N', onSpot: 'chase'},
            k: {kind: SHOTGUN, move: 'patrol', facing: 'E'},
            a: {kind: MACHINE_GUN, facing: 'W', scan: true},
        },
    },
    {
        name: 'Market Square',
        brief: 'The gang hides among the stalls. Flamers burn everything close: keep your distance, then take a flamethrower.',
        parTime: 180,
        scale: 2.25,
        map: [
            '....................................',
            '.U....##.....##..###.#.....###......',
            '.............##...##.#..H....#......',
            '................#.#.##..............',
            '................###.#.......##......',
            '..............#.....#.......#..###..',
            '........##....#.............#....#..',
            '..............#..........p..........',
            '..............#.....................',
            '........................####....####',
            '....k............a..................',
            '............###.........##....##....',
            '............###...#.....##.a..##..k.',
            '............#.....#.....H....t......',
            '.##.........#.a...#...##..####..##..',
            '............####..#...##.......p##..',
            '............###....H.....t..........',
            'p..........a................##..s...',
        ],
        units: {
            a: {kind: MACHINE_GUN, facing: 'S', scan: true},
            k: {kind: FLAMER, facing: 'W'},
            t: {kind: TIGER, move: 'patrol'},
            p: {kind: MACHINE_GUN, move: 'patrol', facing: 'W'},
            s: {kind: FLAMER, facing: 'N'},
        },
    },
    {
        name: 'Canyon Pass',
        brief: 'One way through the canyon. Plasma gunners cover the exit: their guns are yours if they fall.',
        parTime: 225,
        scale: 2.5,
        map: [
            '...................##.............t.....',
            '.U............#....##....#....H###......',
            '..............#..t.......#.......####...',
            '...........s..#..................##.....',
            '..............#.D................##.....',
            '#.......#................t..............',
            '###.....#.....t..##..................###',
            '........................................',
            '...##..............................#....',
            '.....#.....H....####...............###..',
            '##...#..........s.........#.............',
            '#....#...##.........#.....#..###........',
            '#..#.....#..........###.......##########',
            '...#.....#....................#.......k.',
            'H..#.#....................##..#..t...D..',
            '...#.###.............###..##.....####...',
            '...###.............#...#......#..#..a...',
            '...................#..a..t....#..#......',
            '....####...##.................#.H...##..',
            '...........##...........########...s##.q',
        ],
        units: {
            t: {kind: TIGER, facing: 'W'},
            k: {kind: PLASMA, facing: 'W', scan: true},
            a: {kind: FLAMER, facing: 'W'},
            s: {kind: FLAMER, facing: 'W'},
            q: {kind: PLASMA, facing: 'N'},
        },
    },
    {
        name: 'Gang Warehouse',
        brief: 'Long warehouse corridors and snipers watching them. Every shot you fire can be heard.',
        parTime: 250,
        scale: 2.5,
        map: [
            '...........#..p......#..................',
            '.U.........####..###.#...a..###.........',
            '...........#..#...............#.........',
            '...........#...#............a###...H....',
            '...........k...####............#........',
            '........p.....#...#...........##........',
            '.####.........#...............#......#..',
            '....#.........#...............#......###',
            '..###.....................##............',
            '..##..###.........##......##............',
            '.....##.#.........##....................',
            '...#.#..............###.................',
            '...#.#.......##...#.....................',
            '.....H.......#....###......#####.#####..',
            '.......##....#..p..........#...s.#...#..',
            '.......#.H.......###.......#.#####.#.#.k',
            '.......#...........#.........#..H..#....',
            '.........................#####.###.####.',
            '...............................#.s..H...',
            '...........##............p.....#....a...',
        ],
        units: {
            s: {kind: PLASMA, facing: 'W', onSpot: 'chase'},
            k: {kind: SNIPER, facing: 'W', scan: true},
            p: {kind: PLASMA, move: 'patrol', facing: 'E'},
            a: {kind: SNIPER, facing: 'N'},
        },
    },
    {
        name: 'Hunting Camp',
        brief: 'The gang hunts here with sniper rifles and rockets. Bears and elephants are angry too.',
        parTime: 300,
        scale: 2.75,
        map: [
            '......##....................................',
            '.U....#..............q..........k.#.........',
            '......#..#####....................#.........',
            '......##.#####..............#.....#.........',
            '###...#.....##..............#...E.#.........',
            '..#...#......#...k..####........#...........',
            '..H......##..###................###.........',
            '.........##.....#...B..........#.#..........',
            'H...............#..............#.#....q.....',
            '...####..B......#....#...D..##.#.#........H.',
            '###..................###....##...#..........',
            '###............#..........##............##..',
            '...............#......#...#.................',
            '.....#................#...#.................',
            '.....#...............###............##.D....',
            '.................#.....#.........B..##...E..',
            '..........##.....#......k.....##......H...k.',
            '..####q..B..........##........##..####......',
            '...............H###...###.........#..#..B...',
            '..................#...##.....E....#.q#......',
            '......................##........H.....##..k.',
            'E...............................k.....##....',
        ],
        units: {
            B: {kind: BEAR, move: 'patrol'},
            E: {kind: ELEPHANT, move: 'patrol'},
            k: {kind: SNIPER, facing: 'W', scan: true},
            q: {kind: ROCKETEER, facing: 'S'},
        },
    },
    {
        name: 'Boss Hideout',
        brief: 'The boss and his laser troopers hold the last room. Rockets cover the way in. Take a laser rifle and end this.',
        parTime: 360,
        scale: 3,
        map: [
            '...............###........D....####.............',
            '.U....##....g###...............######........#..',
            '........#.....##.................#..#........#..',
            '........#.....#..................#...........#..',
            '.......H#.....#...H..............#####......####',
            '.............................##.##k.............',
            '.................#........##....###.........#...',
            '.................#........####........#.....###.',
            '....................#.s...#...........#.........',
            '...................##..................####....k',
            '.......#....#......###..##.............##.s.....',
            '.......#....#....###...................##.......',
            '....##.#....#.##...#....t.........####g.........',
            '....##.#......#....#............................',
            '........#.....#....###............##.........g..',
            '..###...#.........H.............................',
            '....###.#.............................#.........',
            '........#..............H..............#..k...k.H',
            '.s..#................###..........##..#...D.....',
            '....#.................####........##.....######.',
            '..............................s.....H....#....#.',
            '..................###......k.....t...s...#.X..#.',
            '...........####.....#....................#.g..#.',
            '....................................s.........#.',
        ],
        units: {
            k: {kind: ROCKETEER, facing: 'W', scan: true},
            t: {kind: TIGER, facing: 'E'},
            s: {kind: LASER, move: 'patrol', onSpot: 'chase'},
            X: {kind: BOSS, facing: 'S'},
            g: {kind: LASER, facing: 'S'},
        },
    },
];

export const THEME = {
    DESERT: 'desert',
    SNOW: 'snow',
};

export const MISSIONS = [
    {
        id: 'stop-the-gangsters',
        title: 'Stop the Gangsters',
        tagline: 'Tigers, bears, elephants and armed gangs. Sneak, shoot, survive.',
        theme: THEME.DESERT,
        userHealth: 80,
        levels: DESERT_LEVELS,
    },
    {
        id: 'frozen-north',
        title: 'Frozen North',
        tagline: 'Snow leopards, polar bears and mammoths. The gang hides in the cold.',
        theme: THEME.SNOW,
        userHealth: 80,
        levels: SNOW_LEVELS,
    },
];

export const DEFAULT_MISSION_ID = MISSIONS[0].id;

export const getMission = missionId => MISSIONS.find(mission => mission.id === missionId) || MISSIONS[0];

const FACING = {E: 0, S: Math.PI / 2, W: Math.PI, N: -Math.PI / 2};

const BAND_HEIGHT = 6;   // rows between two horizontal walls
const DOOR_WIDTH = 2;    // cells of the opening in each wall

/**
 * Cut the map into horizontal bands with walls, so the player goes band by band and
 * enemies of the next bands can not see him or attack from below while he is still above.
 * Each wall has one doorway: at the reachable spot farthest from where the player came into
 * the band, so the way zigzags through the whole level. Units, bottles and the player are never
 * walled in: one in a wall row moves to a free cell next to it, and a pocket the wall would
 * close off gets an extra opening to the band next to it.
 * Returns a new map (array of strings).
 */
function addHorizontalCuts(map) {
    const grid = map.map(row => [...row]);
    const rows = grid.length;
    const cols = grid[0].length;
    const inside = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols;
    const isFree = (r, c) => inside(r, c) && grid[r][c] !== '#';
    const userRow = grid.findIndex(row => row.includes('U'));
    if (userRow < 0) return map;
    const userCol = grid[userRow].indexOf('U');

    const reachable = () => {
        const seen = new Set([userRow * cols + userCol]);
        const queue = [[userRow, userCol]];
        while (queue.length) {
            const [r, c] = queue.shift();
            [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([nr, nc]) => {
                if (isFree(nr, nc) && !seen.has(nr * cols + nc)) {
                    seen.add(nr * cols + nc);
                    queue.push([nr, nc]);
                }
            });
        }
        return seen;
    };

    const wallRows = [];
    for (let row = BAND_HEIGHT; row < rows - 3; row += BAND_HEIGHT) {
        if (row !== userRow) wallRows.push(row);
    }

    let entryCol = userCol;
    wallRows.forEach(row => {
        // 1. the wall, units and bottles in it move out of the way
        for (let col = 0; col < cols; col++) {
            const char = grid[row][col];
            if (char !== '.' && char !== '#') {
                const spot = [[row - 1, col], [row + 1, col], [row - 1, col + 1], [row - 1, col - 1],
                    [row + 1, col + 1], [row + 1, col - 1]]
                    .find(([r, c]) => inside(r, c) && grid[r][c] === '.');
                if (spot) grid[spot[0]][spot[1]] = char;
            }
            grid[row][col] = '#';
        }
        // 2. the doorway: reachable from above, as far as possible from where the band was entered
        const seen = reachable();
        let door = -1;
        for (let col = 0; col <= cols - DOOR_WIDTH; col++) {
            const open = Array.from({length: DOOR_WIDTH}, (_, i) => seen.has((row - 1) * cols + col + i));
            if (!open.every(Boolean)) continue;
            const center = col + (DOOR_WIDTH - 1) / 2;
            const best = door + (DOOR_WIDTH - 1) / 2;
            if (door < 0 || Math.abs(center - entryCol) > Math.abs(best - entryCol)) door = col;
        }
        if (door < 0) return;   // nothing reachable above: the pocket check below opens it
        for (let i = 0; i < DOOR_WIDTH; i++) {
            grid[row][door + i] = '.';
            if (inside(row + 1, door + i) && grid[row + 1][door + i] === '#') grid[row + 1][door + i] = '.';
        }
        entryCol = door + (DOOR_WIDTH - 1) / 2;
    });

    // 3. A pocket closed off by a wall (other walls of the map around it): one opening to the band next to it.
    for (let guard = 0; guard < 50; guard++) {
        const seen = reachable();
        let opened = false;
        for (const row of wallRows) {
            for (let col = 0; col < cols && !opened; col++) {
                if (grid[row][col] !== '#' || !isFree(row - 1, col) || !isFree(row + 1, col)) continue;
                if (seen.has((row - 1) * cols + col) !== seen.has((row + 1) * cols + col)) {
                    grid[row][col] = '.';
                    opened = true;
                }
            }
            if (opened) break;
        }
        if (!opened) break;
    }
    return grid.map(row => row.join(''));
}

/**
 * Spare spot for the exit door: the free ground cell farthest (by walking) from the player start.
 * The door normally rises where the last gangster fell; this is used only when none fell there.
 */
function findExitIndex(map, startIndex) {
    const cols = map[0].length;
    const rows = map.length;
    const isFree = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && map[r][c] !== '#';
    const seen = new Set([startIndex]);
    const queue = [startIndex];
    let best = -1;
    for (let i = 0; i < queue.length; i++) {
        const index = queue[i];
        const r = Math.floor(index / cols), c = index % cols;
        if (map[r][c] === '.') best = index;   // BFS order: the last plain cell is the farthest
        [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([nr, nc]) => {
            const next = nr * cols + nc;
            if (isFree(nr, nc) && !seen.has(next)) {
                seen.add(next);
                queue.push(next);
            }
        });
    }
    return best;
}

/**
 * Turn a level map into the shape game.start() understands.
 */
export function getMissionLevel(missionId, levelIndex) {
    const mission = getMission(missionId);
    const level = mission.levels[levelIndex];
    const blockIds = [];
    const healthIds = [];
    const damageIds = [];
    const enemies = [];
    let userStartIndex = 0;

    // Horizontal walls between bands of the map (a level may turn them off with cuts: false).
    const map = level.cuts === false ? level.map : addHorizontalCuts(level.map);
    const cols = map[0].length;
    const rows = map.length;

    map.forEach((row, rowIndex) => {
        [...row].forEach((char, colIndex) => {
            const index = rowIndex * cols + colIndex;
            if (char === '#') {
                blockIds.push(index);
            } else if (char === 'U') {
                userStartIndex = index;
            } else if (char === 'H') {
                healthIds.push(index);
            } else if (char === 'D') {
                damageIds.push(index);
            } else if (level.units[char]) {
                const {facing = 'E', ...options} = level.units[char];
                enemies.push({...options, index, facing: FACING[facing]});
            }
        });
    });

    return {
        isMission: true,
        missionId: mission.id,
        missionTitle: mission.title,
        theme: mission.theme,
        levelCount: mission.levels.length,
        levelIndex,
        name: level.name,
        brief: level.brief,
        parTime: level.parTime,
        userHealth: mission.userHealth,
        // guns of the earlier levels (level 1: the pistol)
        startGuns: WEAPONS.slice(0, Math.max(1, levelIndex)).map(weapon => weapon.type),
        cols,
        rows,
        userStartIndex,
        exitIndex: findExitIndex(map, userStartIndex),
        blockIds,
        healthIds,
        damageIds,
        enemies,
    };
}

/** "Intel" for the roadmap: how many enemies of each kind wait on the level. */
export function getLevelIntel(missionId, levelIndex) {
    const counts = {};
    getMissionLevel(missionId, levelIndex).enemies.forEach(({kind}) => {
        counts[kind] = (counts[kind] || 0) + 1;
    });
    return counts;
}

/**
 * Stars for a finished level:
 * 1 - level complete, +1 - finished with at least half health, +1 - finished in par time.
 */
export function getStars({time, healthLeft}, parTime) {
    return 1 + (healthLeft >= 0.5 ? 1 : 0) + (time <= parTime ? 1 : 0);
}
