import {ENEMY_KIND} from './types';

/**
 * Mission "Stop the Gangsters": 10 hand-made levels with a fixed layout.
 *
 * The screen shows 16 x 8 cells. A level map is `scale` times bigger (1.5 - 3),
 * e.g. 24 x 12 or 48 x 24 cells, and the camera follows the player.
 * The hand-made 16 x 8 zone of each level sits in the bottom-right corner.
 * Map symbols:
 *   .  free ground
 *   #  wall block
 *   U  player start
 *   H  health bottle (click it when close: health back to full)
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
 */
const {PISTOL, AK47, SHOTGUN, PLASMA, BOSS, TIGER, BEAR, ELEPHANT} = ENEMY_KIND;

export const MISSION = {
    id: 'stop-the-gangsters',
    title: 'Stop the Gangsters',
    userHealth: 30,
};

export const MISSION_LEVELS = [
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
        brief: 'Tigers hunt in the ravine. They are fast but weak. Shoot before they reach you.',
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
            a: {kind: PISTOL, facing: 'N', scan: true},
            b: {kind: PISTOL, move: 'patrol', facing: 'W'},
        },
    },
    {
        name: 'Bear Hills',
        brief: 'Bears roam the hills and the gang sends a hunter after you. Watch your back.',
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
            b: {kind: PISTOL, facing: 'S', onSpot: 'chase'},
            c: {kind: PISTOL, move: 'patrol', facing: 'N'},
        },
    },
    {
        name: 'Elephant Crossing',
        brief: 'Elephants are calm until you hurt them. Do not waste bullets on them.',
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
            p: {kind: PISTOL, move: 'patrol', facing: 'W'},
        },
    },
    {
        name: 'Old Town',
        brief: 'Narrow streets and corners. Shotgun gangsters wait around them.',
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
            k: {kind: AK47, move: 'patrol', facing: 'E'},
            a: {kind: AK47, facing: 'W', scan: true},
        },
    },
    {
        name: 'Market Square',
        brief: 'The gang hides among the stalls. Tigers escaped from a cage.',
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
            a: {kind: AK47, facing: 'S', scan: true},
            k: {kind: AK47, facing: 'W'},
            t: {kind: TIGER, move: 'patrol'},
            p: {kind: PISTOL, move: 'patrol', facing: 'W'},
            s: {kind: SHOTGUN, facing: 'N', onSpot: 'chase'},
        },
    },
    {
        name: 'Canyon Pass',
        brief: 'One way through the canyon. A plasma gunner covers the exit.',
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
            k: {kind: AK47, facing: 'W', scan: true},
            a: {kind: AK47, facing: 'W'},
            s: {kind: SHOTGUN, facing: 'W', onSpot: 'chase'},
            q: {kind: PLASMA, facing: 'N'},
        },
    },
    {
        name: 'Gang Warehouse',
        brief: 'Corridors full of shotguns. Listen: every shot you fire can be heard.',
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
            s: {kind: SHOTGUN, facing: 'W', onSpot: 'chase'},
            k: {kind: AK47, facing: 'W', scan: true},
            p: {kind: PISTOL, move: 'patrol', facing: 'E'},
            a: {kind: AK47, facing: 'N'},
        },
    },
    {
        name: 'Hunting Camp',
        brief: 'The gang hunts here. Bears and elephants are angry, and so are the hunters.',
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
            k: {kind: AK47, facing: 'W', scan: true},
            q: {kind: PLASMA, facing: 'S'},
        },
    },
    {
        name: 'Boss Hideout',
        brief: 'The gang boss hides in the last room. Take out his guards first.',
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
            k: {kind: AK47, facing: 'W', scan: true},
            t: {kind: TIGER, facing: 'E'},
            s: {kind: SHOTGUN, move: 'patrol', onSpot: 'chase'},
            X: {kind: BOSS, facing: 'S'},
            g: {kind: PLASMA, facing: 'S'},
        },
    },
];

const FACING = {E: 0, S: Math.PI / 2, W: Math.PI, N: -Math.PI / 2};

/**
 * Turn a level map into the shape game.start() understands.
 */
export function getMissionLevel(levelIndex) {
    const level = MISSION_LEVELS[levelIndex];
    const blockIds = [];
    const healthIds = [];
    const damageIds = [];
    const enemies = [];
    let userStartIndex = 0;

    const cols = level.map[0].length;
    const rows = level.map.length;

    level.map.forEach((row, rowIndex) => {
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
        levelIndex,
        name: level.name,
        parTime: level.parTime,
        userHealth: MISSION.userHealth,
        cols,
        rows,
        userStartIndex,
        blockIds,
        healthIds,
        damageIds,
        enemies,
    };
}

/** "Intel" for the roadmap: how many enemies of each kind wait on the level. */
export function getLevelIntel(levelIndex) {
    const counts = {};
    getMissionLevel(levelIndex).enemies.forEach(({kind}) => {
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
