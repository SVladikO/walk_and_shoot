import {ENEMY_KIND} from './types';

/**
 * Mission "Stop the Gangsters": 10 hand-made levels with a fixed layout.
 *
 * Every level map is 8 rows x 16 columns (the same grid as the board):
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
        brief: 'Three lookouts guard the road. They look the other way: sneak up behind them.',
        parTime: 40,
        map: [
            '................',
            '.U.....##.......',
            '.......##...a...',
            '..##........###.',
            '..##...b........',
            '.......###....c.',
            '......H....##...',
            '................',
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
        parTime: 55,
        map: [
            'U.....#.........',
            '......#....t....',
            '..##..#..####...',
            '..#.......#..a..',
            '..#..t..H.#.....',
            '.....###......#.',
            '.........b....#.',
            '..t...........#.',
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
        parTime: 60,
        map: [
            '................',
            '.U..##......b...',
            '....##..##......',
            '......H.##..##..',
            '..B.........##.a',
            '.....##.........',
            '.D...##...B..c..',
            '................',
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
        parTime: 70,
        map: [
            '..........#.....',
            '.U........#..a..',
            '....E.....#.H...',
            '..........####..',
            '.##...E.........',
            '.##.......s..E..',
            '.D....###.......',
            '.........p....s.',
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
        parTime: 80,
        map: [
            'U..#......#.....',
            '...#.##.#.#.##..',
            '.#...#..#...#a..',
            '.#.###..###.#...',
            '.#...s...H....#.',
            '.###.#.##.##..#.',
            '.....#..#..k..#.',
            '..k..#..#.....s.',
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
        parTime: 80,
        map: [
            '................',
            '.U..##....##....',
            '....##.a..##..k.',
            '....H....t......',
            '..##..####..##..',
            '..##.......p##..',
            '.....t..........',
            '........##..s...',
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
        parTime: 90,
        map: [
            'U.....##########',
            '......#.......k.',
            '..##..#..t...D..',
            '..##.....####...',
            '......#..#..a...',
            '.t....#..#......',
            '......#.H...##..',
            '########...s##.q',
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
        parTime: 100,
        map: [
            '................',
            '.U.#####.#####..',
            '...#...s.#...#..',
            '...#.#####.#.#.k',
            '.....#..H..#....',
            '.#####.###.####.',
            '.......#.s..H...',
            '.p.....#....a...',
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
        parTime: 110,
        map: [
            'U.......##.D....',
            '.....B..##...E..',
            '..##......H...k.',
            '..##..####......',
            '......#..#..B...',
            '.E....#.q#......',
            '....H.....##..k.',
            '....k.....##....',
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
        parTime: 120,
        map: [
            'U.....#.........',
            '......#..k...k.H',
            '..##..#...D.....',
            '..##.....######.',
            '....H....#....#.',
            '.t...s...#.X..#.',
            '.........#.g..#.',
            '....s.........#.',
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

    level.map.forEach((row, rowIndex) => {
        [...row].forEach((char, colIndex) => {
            const index = rowIndex * 16 + colIndex;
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
