import {ENEMY_KIND, HAZARD} from './types';
import {WEAPONS} from './gun';
import {SNOW_LEVELS} from './mission-snow.data';
import {JUNGLE_LEVELS} from './mission-jungle.data';
import {generatedLevel, openPockets, seededRandom, walkSteps} from './level-generator';

/**
 * Missions: each has 15 levels with a fixed layout and its own look (theme): the land, the walls,
 * and what everyone wears (see themedSkin in sprites.js).
 * This file has the desert mission "Stop the Gangsters", the registry (MISSIONS)
 * and the map parser. The snow mission levels are in mission-snow.data.js, the jungle ones in
 * mission-jungle.data.js. Levels 1-10 bring a new gun each; levels 11-15 are the endgame
 * (seeded maps from level-generator.js).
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

// Levels 11-15: every gun is yours by now; the gang sends its best, with the boss at the end.
const DESERT_ENDGAME = [
    generatedLevel({
        name: 'Oasis Ambush', seed: 1101, scale: 2.75, parTime: 380,
        brief: 'The gang holds the only water for miles. Tigers drink there too.',
        units: {
            t: {kind: TIGER, count: 3, move: 'patrol'},
            k: {kind: ROCKETEER, count: 4, facing: 'W', scan: true},
            z: {kind: LASER, count: 4, facing: 'S'},
            p: {kind: PLASMA, count: 3, move: 'patrol', onSpot: 'chase'},
        },
    }),
    generatedLevel({
        name: 'Canyon Convoy', seed: 1102, scale: 2.75, parTime: 400,
        brief: 'A convoy rests in the canyon. Snipers on the rocks, bears in the shade.',
        units: {
            B: {kind: BEAR, count: 3, move: 'patrol'},
            s: {kind: SNIPER, count: 4, facing: 'W', scan: true},
            m: {kind: MACHINE_GUN, count: 4, move: 'patrol'},
            f: {kind: FLAMER, count: 3, facing: 'N', onSpot: 'chase'},
        },
    }),
    generatedLevel({
        name: 'Sandstorm Depot', seed: 1103, scale: 3, parTime: 420,
        brief: 'Weapons depot in the dunes. Elephants wander through it: do not hurt them.',
        units: {
            e: {kind: ELEPHANT, count: 3, move: 'patrol'},
            z: {kind: LASER, count: 5, facing: 'S', scan: true},
            k: {kind: ROCKETEER, count: 4, facing: 'W'},
            q: {kind: PLASMA, count: 3, move: 'patrol'},
        },
        health: 3,
    }),
    generatedLevel({
        name: 'Scorpion Pass', seed: 1104, scale: 3, parTime: 450,
        brief: 'The last pass before the fortress. Every gun of the gang waits on it.',
        units: {
            t: {kind: TIGER, count: 2, move: 'patrol'},
            B: {kind: BEAR, count: 2, move: 'patrol'},
            s: {kind: SNIPER, count: 4, facing: 'W', scan: true},
            z: {kind: LASER, count: 5, facing: 'S'},
            f: {kind: FLAMER, count: 3, onSpot: 'chase'},
        },
        health: 3,
    }),
    generatedLevel({
        name: 'Gang Fortress', seed: 1105, scale: 3, parTime: 500,
        brief: 'The gang bosses hide deep in the fortress. Finish it.',
        units: {
            t: {kind: TIGER, count: 2, move: 'patrol'},
            z: {kind: LASER, count: 6, facing: 'W', scan: true},
            k: {kind: ROCKETEER, count: 5, facing: 'S'},
            s: {kind: SNIPER, count: 3, facing: 'W', scan: true},
            X: {kind: BOSS, count: 2, far: true, facing: 'W'},
        },
        health: 4, damage: 2,
    }),
];

export const THEME = {
    DESERT: 'desert',
    SNOW: 'snow',
    JUNGLE: 'jungle',
};

export const MISSIONS = [
    {
        id: 'stop-the-gangsters',
        title: 'Stop the Gangsters',
        tagline: 'Tigers, bears, elephants and armed gangs. Sneak, shoot, survive.',
        theme: THEME.DESERT,
        userHealth: 60,
        animals: [TIGER, BEAR, ELEPHANT],
        levels: [...DESERT_LEVELS, ...DESERT_ENDGAME],
    },
    {
        id: 'frozen-north',
        title: 'Frozen North',
        tagline: 'Snow leopards, polar bears and mammoths. The gang hides in the cold.',
        theme: THEME.SNOW,
        userHealth: 60,
        animals: [ENEMY_KIND.SNOW_LEOPARD, ENEMY_KIND.POLAR_BEAR, ENEMY_KIND.MAMMOTH],
        levels: SNOW_LEVELS,
    },
    {
        id: 'jungle-raid',
        title: 'Jungle Raid',
        tagline: 'Jaguars, sloth bears and forest elephants. The gang smuggles under the canopy.',
        theme: THEME.JUNGLE,
        userHealth: 60,
        animals: [ENEMY_KIND.JAGUAR, ENEMY_KIND.SLOTH_BEAR, ENEMY_KIND.FOREST_ELEPHANT],
        levels: JUNGLE_LEVELS,
    },
];

export const DEFAULT_MISSION_ID = MISSIONS[0].id;

export const getMission = missionId => MISSIONS.find(mission => mission.id === missionId) || MISSIONS[0];

const FACING = {E: 0, S: Math.PI / 2, W: Math.PI, N: -Math.PI / 2};

// The screen shows 16 x 8 cells with the player in the middle: 7-8 cells to each side, 3-4 up and down.
// Walls cut the map into rooms that fit in that view, so an enemy that can see the player is on screen.
const BAND_HEIGHT = 5;   // rows from one horizontal wall to the next: 4 free rows between them
const ROOM_WIDTH = 10;   // columns from one vertical wall to the next: 9 free columns between them
const DOOR_WIDTH = 2;    // cells of the opening in each wall
const PAR_TIME_ROOMS = 1.25;   // more time for the 3rd star: the way through the rooms is longer

/**
 * Cut the map into rooms: horizontal walls every BAND_HEIGHT rows and, inside each band,
 * vertical walls every ROOM_WIDTH columns, so enemies out of the screen can not see or shoot the player.
 * - Vertical walls get a doorway at the top or bottom of the band (alternating, so the way zigzags).
 * - Each horizontal wall gets one doorway at the reachable spot farthest from where the player came into
 *   the band, so the way goes through the whole level.
 * - Units, bottles and the player are never walled in: one in a wall moves to a free cell next to it.
 * - In the end every free cell is made reachable (a closed pocket gets an opening).
 * Returns a new map (array of strings).
 */
function addRoomCuts(map) {
    const grid = map.map(row => [...row]);
    const rows = grid.length;
    const cols = grid[0].length;
    const inside = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols;
    const userRow = grid.findIndex(row => row.includes('U'));
    if (userRow < 0) return map;
    const userCol = grid[userRow].indexOf('U');

    const reachable = () => walkSteps(grid, userRow, userCol);

    const wallRows = [];
    for (let row = BAND_HEIGHT; row < rows - 3; row += BAND_HEIGHT) {
        if (row !== userRow) wallRows.push(row);
    }
    const wallCols = [];
    for (let col = ROOM_WIDTH; col < cols - 3; col += ROOM_WIDTH) {
        if (col !== userCol) wallCols.push(col);
    }
    const isWallRow = r => wallRows.includes(r);
    const isWallCol = c => wallCols.includes(c);

    /** Put a wall at (r, c); a unit / bottle / the player standing there moves next to it first. */
    const wallUp = (r, c, spots) => {
        const char = grid[r][c];
        if (char !== '.' && char !== '#') {
            const spot = spots.find(([sr, sc]) => inside(sr, sc) && grid[sr][sc] === '.'
                && !isWallRow(sr) && !isWallCol(sc));
            if (spot) grid[spot[0]][spot[1]] = char;
        }
        grid[r][c] = '#';
    };

    // 1. Vertical walls inside each band (between the horizontal wall rows)
    const bandTops = [0, ...wallRows.map(r => r + 1)];
    const bandBottoms = [...wallRows.map(r => r - 1), rows - 1];
    bandTops.forEach((top, band) => {
        const bottom = bandBottoms[band];
        wallCols.forEach((col, k) => {
            for (let r = top; r <= bottom; r++) {
                wallUp(r, col, [[r, col - 1], [r, col + 1], [r - 1, col - 1], [r + 1, col + 1], [r - 1, col + 1], [r + 1, col - 1]]);
            }
            // doorway: top or bottom of the band, every other wall the other way
            const atTop = (band + k) % 2 === 0;
            for (let i = 0; i < DOOR_WIDTH; i++) {
                const r = atTop ? top + i : bottom - i;
                if (r < top || r > bottom) continue;
                grid[r][col] = '.';
                // keep the doorway open on both sides
                [col - 1, col + 1].forEach(c => {
                    if (inside(r, c) && grid[r][c] === '#') grid[r][c] = '.';
                });
            }
        });
    });

    // 2. Horizontal walls, one doorway each
    let entryCol = userCol;
    wallRows.forEach(row => {
        for (let col = 0; col < cols; col++) {
            wallUp(row, col, [[row - 1, col], [row + 1, col], [row - 1, col + 1], [row - 1, col - 1],
                [row + 1, col + 1], [row + 1, col - 1]]);
        }
        // the doorway: reachable from above, as far as possible from where the band was entered
        const seen = reachable();
        let door = -1;
        for (let col = 0; col <= cols - DOOR_WIDTH; col++) {
            const cells = Array.from({length: DOOR_WIDTH}, (_, i) => col + i);
            if (cells.some(isWallCol)) continue;
            if (!cells.every(c => seen.has((row - 1) * cols + c))) continue;
            const center = col + (DOOR_WIDTH - 1) / 2;
            const best = door + (DOOR_WIDTH - 1) / 2;
            if (door < 0 || Math.abs(center - entryCol) > Math.abs(best - entryCol)) door = col;
        }
        if (door < 0) return;   // nothing reachable above: the pocket check below opens it
        for (let i = 0; i < DOOR_WIDTH; i++) {
            grid[row][door + i] = '.';
            if (inside(row + 1, door + i) && grid[row + 1][door + i] === '#' && !isWallCol(door + i)) {
                grid[row + 1][door + i] = '.';
            }
        }
        entryCol = door + (DOOR_WIDTH - 1) / 2;
    });

    // 3. A pocket closed off by the walls: open it to the part next to it.
    openPockets(grid, userRow, userCol);
    return grid.map(row => row.join(''));
}

/**
 * Spare spot for the exit door: the free ground cell farthest (by walking) from the player start.
 * The door normally rises where the last gangster fell; this is used only when none fell there.
 */
function findExitIndex(map, startIndex, hazards = new Map()) {
    const cols = map[0].length;
    const rows = map.length;
    const isFree = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && map[r][c] !== '#'
        && !hazards.has(r * cols + c);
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

/** Extra wild animals on a level: more the further into the mission (1 on level 1, 7 on level 15). */
const extraAnimalCount = levelIndex => 1 + Math.floor(levelIndex * 0.45);

/**
 * Wild animals of the mission's land added to a level, on top of the ones drawn on its map:
 * the calm elephant kind first, the hunters (big cat, bear) join from levels 3 and 6.
 * Seeded by mission and level, so a level always gets the same ones in the same places:
 * free cells at least 8 steps from the start, not next to anyone else.
 */
function addExtraAnimals(mission, levelIndex, map, enemies, userStartIndex) {
    const [cat, bear, big] = mission.animals || [];
    if (!cat) return;
    const kinds = levelIndex < 2 ? [big] : levelIndex < 5 ? [big, cat] : [big, cat, bear];
    const rnd = seededRandom([...mission.id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) + levelIndex * 101);
    const cols = map[0].length;
    const grid = map.map(row => [...row]);
    const steps = walkSteps(grid, Math.floor(userStartIndex / cols), userStartIndex % cols);
    const taken = enemies.map(({index}) => index);
    const isClear = index => taken.every(other => Math.max(Math.abs(other % cols - index % cols),
        Math.abs(Math.floor(other / cols) - Math.floor(index / cols))) >= 2);
    const options = [...steps.entries()]
        .filter(([index, d]) => d >= 8 && map[Math.floor(index / cols)][index % cols] === '.')
        .map(([index]) => index);
    for (let i = 0; i < extraAnimalCount(levelIndex); i++) {
        const free = options.filter(isClear);
        if (!free.length) return;
        const index = free[Math.floor(rnd() * free.length)];
        taken.push(index);
        enemies.push({kind: kinds[i % kinds.length], index, move: 'patrol', facing: rnd() * Math.PI * 2});
    }
}

const TREE_SHARE = 0.55;        // part of the wall clusters inside the rooms that are bare trees instead
const GRASS_CELLS_PER_PATCH = 26;   // one grass patch per that many map cells
const FOG_CELLS_PER_PATCH = 110;  // one fog patch per that many map cells
const FOG_START_GAP = 3;          // no fog this close (in cells) to the player start
const HAZARD_CELLS_PER_PATCH = 150; // one hazard patch per that many map cells on level 1 ...
const HAZARD_GROWTH = 2.5;          // ... and that many times more on the last level
const HAZARD_START_GAP = 3;         // no hazard this close (in cells) to the player start

const HAZARDS_OF_THEME = {
    desert: [HAZARD.QUICKSAND, HAZARD.SWAMP],
    snow: [HAZARD.THIN_ICE, HAZARD.SWAMP],
    jungle: [HAZARD.SWAMP, HAZARD.QUICKSAND],
};

/**
 * Trees, grass and fog of a level, seeded by mission and level so a level always looks the same.
 *  - trees: some wall clusters of the level map become bare trees (never the room walls, nor the cells right
 *    next to them): they still stop walking, but not sight or bullets,
 *  - grass: patches on the free ground, just a look,
 *  - fog: small patches of fog (smoke in the desert) on the free ground that hide what is in and behind them,
 *  - hazards: patches of deadly ground of the mission's land (quicksand, swamps, thin ice), more on
 *    later levels. Never on a unit or next to the start, and never so that a part of the map gets cut off.
 * The map itself stays as it is: trees block walking just like walls, grass and fog block nothing.
 * Returns {trees, grass, fogs}: sets of cell indexes, and hazards: Map index -> HAZARD type.
 */
function addTerrain(mission, levelIndex, levelMap, map, userStartIndex, enemies) {
    const rows = map.length;
    const cols = map[0].length;
    const rnd = seededRandom([...mission.id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 11) + levelIndex * 977);
    const at = index => map[Math.floor(index / cols)][index % cols];
    const neighbours = index => {
        const r = Math.floor(index / cols), c = index % cols;
        return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
            .filter(([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols)
            .map(([nr, nc]) => nr * cols + nc);
    };
    const isOwnWall = index => at(index) === '#' && levelMap[Math.floor(index / cols)]?.[index % cols] === '#';
    const isRoomWall = index => at(index) === '#' && !isOwnWall(index);

    // trees: whole clusters of the level's own walls
    const trees = new Set();
    const seen = new Set();
    for (let index = 0; index < rows * cols; index++) {
        if (seen.has(index) || !isOwnWall(index)) continue;
        const cluster = [index];
        seen.add(index);
        for (let i = 0; i < cluster.length; i++) {
            neighbours(cluster[i]).forEach(next => {
                if (!seen.has(next) && isOwnWall(next)) {
                    seen.add(next);
                    cluster.push(next);
                }
            });
        }
        if (rnd() >= TREE_SHARE) continue;
        cluster.filter(cell => !neighbours(cell).some(isRoomWall)).forEach(cell => trees.add(cell));
    }

    /** A patch of `size` free ground cells grown from a random one; `allowed` filters the cells. */
    const growPatch = (size, allowed) => {
        const options = [];
        for (let index = 0; index < rows * cols; index++) {
            if (at(index) === '.' && allowed(index)) options.push(index);
        }
        if (!options.length) return [];
        const patch = [options[Math.floor(rnd() * options.length)]];
        while (patch.length < size) {
            const edge = patch.flatMap(neighbours)
                .filter(next => at(next) === '.' && allowed(next) && !patch.includes(next));
            if (!edge.length) break;
            patch.push(edge[Math.floor(rnd() * edge.length)]);
        }
        return patch;
    };

    const startRow = Math.floor(userStartIndex / cols), startCol = userStartIndex % cols;
    const gapFromStart = index => Math.max(Math.abs(Math.floor(index / cols) - startRow),
        Math.abs(index % cols - startCol));

    // hazards: each patch is kept only if every free cell can still be reached from the start around it
    const hazards = new Map();
    const unitCells = new Set(enemies.map(({index}) => index));
    const allReachable = () => {
        const seen = new Set([userStartIndex]);
        const queue = [userStartIndex];
        for (let i = 0; i < queue.length; i++) {
            neighbours(queue[i]).forEach(next => {
                if (seen.has(next) || at(next) === '#' || hazards.has(next)) return;
                seen.add(next);
                queue.push(next);
            });
        }
        for (let index = 0; index < rows * cols; index++) {
            if (at(index) !== '#' && !hazards.has(index) && !seen.has(index)) return false;
        }
        return true;
    };
    const kinds = HAZARDS_OF_THEME[mission.theme] || HAZARDS_OF_THEME.desert;
    const growth = 1 + (HAZARD_GROWTH - 1) * levelIndex / Math.max(1, mission.levels.length - 1);
    const hazardPatches = Math.max(1, Math.round(rows * cols / HAZARD_CELLS_PER_PATCH * growth));
    for (let i = 0; i < hazardPatches; i++) {
        const type = kinds[rnd() < 0.7 ? 0 : 1];   // mostly the land's own kind
        const patch = growPatch(1 + Math.floor(rnd() * 3), index => gapFromStart(index) > HAZARD_START_GAP
            && !unitCells.has(index) && !hazards.has(index));
        patch.forEach(cell => hazards.set(cell, type));
        if (!allReachable()) patch.forEach(cell => hazards.delete(cell));
    }

    const grass = new Set();
    const grassPatches = Math.round(rows * cols / GRASS_CELLS_PER_PATCH);
    for (let i = 0; i < grassPatches; i++) {
        growPatch(1 + Math.floor(rnd() * 5), index => !hazards.has(index)).forEach(cell => grass.add(cell));
    }

    const fogs = new Set();
    const farFromStart = index => gapFromStart(index) > FOG_START_GAP && !hazards.has(index);
    const fogPatches = Math.max(1, Math.round(rows * cols / FOG_CELLS_PER_PATCH));
    for (let i = 0; i < fogPatches; i++) {
        growPatch(1 + Math.floor(rnd() * 3), index => farFromStart(index) && !fogs.has(index))
            .forEach(cell => fogs.add(cell));
    }
    return {trees, grass, fogs, hazards};
}

/**
 * Turn a level map into the shape game.start() understands.
 */
const WALKING_FROM_LEVEL = 2;   // level 3 on: no gangster stands on one spot
const PAIRS_FROM_LEVEL = 5;     // level 6 on: gangsters stand at least two to a spot
const PAIR_GAP = 50;            // px - the most between the two of a pair (0 - 50)
const ANIMAL_KINDS = new Set([TIGER, BEAR, ELEPHANT, ENEMY_KIND.SNOW_LEOPARD, ENEMY_KIND.POLAR_BEAR, ENEMY_KIND.MAMMOTH,
    ENEMY_KIND.JAGUAR, ENEMY_KIND.SLOTH_BEAR, ENEMY_KIND.FOREST_ELEPHANT]);

/**
 * Harder gangs further on: from level 3 every gangster walks (patrols, and runs at you once it sees you),
 * from level 6 every gangster's spot holds a second one of the same kind 0 - PAIR_GAP px away
 * (`offset`: where to put it from the cell middle, see createMissionEnemies). Animals stay as they are.
 */
function addGangRules(mission, levelIndex, enemies) {
    const gang = enemies.filter(({kind}) => !ANIMAL_KINDS.has(kind));
    if (levelIndex >= WALKING_FROM_LEVEL) {
        gang.forEach(unit => {
            unit.move = 'patrol';
            unit.onSpot = 'chase';
        });
    }
    if (levelIndex >= PAIRS_FROM_LEVEL) {
        const rnd = seededRandom([...mission.id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 13) + levelIndex * 389);
        gang.forEach(unit => {
            enemies.push({
                ...unit,
                offset: {distance: rnd() * PAIR_GAP, angle: rnd() * Math.PI * 2},
                facing: unit.facing + (rnd() - 0.5),
            });
        });
    }
}

export function getMissionLevel(missionId, levelIndex) {
    const mission = getMission(missionId);
    const level = mission.levels[levelIndex];
    const blockIds = [];
    const healthIds = [];
    const damageIds = [];
    const enemies = [];
    let userStartIndex = 0;

    // Walls between rooms of the map (a level may turn them off with cuts: false).
    const map = level.cuts === false ? level.map : addRoomCuts(level.map);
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

    addGangRules(mission, levelIndex, enemies);
    addExtraAnimals(mission, levelIndex, map, enemies, userStartIndex);
    const {trees, grass, fogs, hazards} = addTerrain(mission, levelIndex, level.map, map, userStartIndex, enemies);

    return {
        isMission: true,
        missionId: mission.id,
        missionTitle: mission.title,
        theme: mission.theme,
        animalKinds: mission.animals,   // big animals that may come onto the map from outside
        levelCount: mission.levels.length,
        levelIndex,
        name: level.name,
        brief: level.brief,
        // rooms make the way longer than the open maps the par times were set for
        parTime: Math.round(level.parTime * (level.cuts === false ? 1 : PAR_TIME_ROOMS)),
        userHealth: mission.userHealth,
        // guns of the earlier levels (level 1: the pistol)
        startGuns: WEAPONS.slice(0, Math.max(1, levelIndex)).map(weapon => weapon.type),
        cols,
        rows,
        userStartIndex,
        exitIndex: findExitIndex(map, userStartIndex, hazards),
        blockIds: blockIds.filter(index => !trees.has(index)),
        treeIds: [...trees],
        grassIds: [...grass],
        fogIds: [...fogs],
        hazards: [...hazards].map(([index, type]) => ({index, type})),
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
