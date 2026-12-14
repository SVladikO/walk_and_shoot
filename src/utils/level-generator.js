/**
 * Seeded level maps: the same seed always gives the same map, so a level never changes
 * between visits. Used for the later levels of every mission (see generatedLevel).
 *
 * A map: the player at the top-left, scattered wall clusters (squares, bars, L shapes),
 * enemies away from the start (the strongest ones far away), a few bottles.
 * The rooms and doorways are cut later by the mission map parser, like for hand-made maps.
 */

/** Small fast seeded random (mulberry32): () => 0..1 */
export function seededRandom(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const SHAPES = [
    [[0, 0], [1, 0], [0, 1], [1, 1]],        // square
    [[0, 0], [1, 0], [2, 0]],                // bar
    [[0, 0], [0, 1], [0, 2]],                // pillar
    [[0, 0], [1, 0], [2, 0], [2, 1]],        // L
    [[0, 0], [0, 1], [1, 1], [2, 1]],        // L the other way
    [[0, 0], [1, 0]],
    [[0, 0]],
];

const inside = (grid, r, c) => r >= 0 && r < grid.length && c >= 0 && c < grid[0].length;

/** Walking distance (in cells) from (row, col) to every free cell: Map index -> steps. */
export function walkSteps(grid, row, col) {
    const cols = grid[0].length;
    const steps = new Map([[row * cols + col, 0]]);
    const queue = [[row, col]];
    for (let i = 0; i < queue.length; i++) {
        const [r, c] = queue[i];
        [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([nr, nc]) => {
            if (!inside(grid, nr, nc) || grid[nr][nc] === '#' || steps.has(nr * cols + nc)) return;
            steps.set(nr * cols + nc, steps.get(r * cols + c) + 1);
            queue.push([nr, nc]);
        });
    }
    return steps;
}

/**
 * Every free cell must be reachable from the player: while some are not, open one wall cell
 * that sits between a reachable cell and an unreachable one. grid: array of char arrays, changed in place.
 */
export function openPockets(grid, userRow, userCol) {
    const cols = grid[0].length;
    for (let guard = 0; guard < 400; guard++) {
        const seen = walkSteps(grid, userRow, userCol);
        let opened = false;
        for (let r = 0; r < grid.length && !opened; r++) {
            for (let c = 0; c < cols && !opened; c++) {
                if (grid[r][c] !== '#') continue;
                const around = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
                    .filter(([nr, nc]) => inside(grid, nr, nc) && grid[nr][nc] !== '#');
                const reached = around.some(([nr, nc]) => seen.has(nr * cols + nc));
                const cut = around.some(([nr, nc]) => !seen.has(nr * cols + nc));
                if (reached && cut) {
                    grid[r][c] = '.';
                    opened = true;
                }
            }
        }
        if (!opened) return;
    }
}

/**
 * A level description with a generated map.
 * units: {a: {kind, count, far?, ...enemy options}} - `far`: placed in the farthest part of the map.
 * health / damage: how many health / damage bottles lie around.
 */
export function generatedLevel({name, brief, parTime, scale, seed, units, health = 2, damage = 1}) {
    const rnd = seededRandom(seed);
    const cols = Math.round(16 * scale);
    const rows = Math.round(8 * scale);
    const grid = Array.from({length: rows}, () => Array(cols).fill('.'));
    const userRow = 1, userCol = 1;

    // wall clusters, none right around the start
    const clusters = Math.round(cols * rows / 26);
    for (let i = 0; i < clusters; i++) {
        const shape = SHAPES[Math.floor(rnd() * SHAPES.length)];
        const r0 = Math.floor(rnd() * rows), c0 = Math.floor(rnd() * cols);
        shape.forEach(([dc, dr]) => {
            const r = r0 + dr, c = c0 + dc;
            if (!inside(grid, r, c) || (Math.abs(r - userRow) <= 2 && Math.abs(c - userCol) <= 2)) return;
            grid[r][c] = '#';
        });
    }
    grid[userRow][userCol] = 'U';
    openPockets(grid, userRow, userCol);

    // spots by walking distance from the start
    const steps = walkSteps(grid, userRow, userCol);
    const maxSteps = Math.max(...steps.values());
    const taken = [];
    const isClear = (r, c) => taken.every(([tr, tc]) => Math.max(Math.abs(tr - r), Math.abs(tc - c)) >= 2);
    const pick = (minSteps, char) => {
        const options = [...steps.entries()]
            .filter(([index, d]) => d >= minSteps && grid[Math.floor(index / cols)][index % cols] === '.')
            .map(([index]) => [Math.floor(index / cols), index % cols])
            .filter(([r, c]) => isClear(r, c));
        if (!options.length) return;
        const [r, c] = options[Math.floor(rnd() * options.length)];
        grid[r][c] = char;
        taken.push([r, c]);
    };

    const cleanUnits = {};
    Object.entries(units).forEach(([char, {count = 1, far = false, ...options}]) => {
        cleanUnits[char] = options;
        for (let i = 0; i < count; i++) pick(far ? Math.round(maxSteps * 0.75) : 7, char);
    });
    for (let i = 0; i < health; i++) pick(4, 'H');
    for (let i = 0; i < damage; i++) pick(6, 'D');

    return {name, brief, parTime, scale, map: grid.map(row => row.join('')), units: cleanUnits};
}
