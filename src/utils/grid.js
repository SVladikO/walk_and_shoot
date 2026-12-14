/**
 * The map is a grid of cols x rows cells (16 x 8 is one screen). Blocks occupy whole cells,
 * so path finding for enemies is a simple BFS over free cells.
 *
 * Cell kinds:
 *  - wall  (blockIds): blocks walking, sight and bullets; bullets and blasts break it,
 *  - tree  (treeIds):  a bare tree - blocks walking only: you see and shoot between the branches,
 *  - fog (fogIds): fog or smoke - blocks sight only: you walk into it and nobody sees you there,
 *    while from inside you still see out (sight checks skip the viewer's own fog patch, see fogPatchAt),
 *  - grass (grassIds): just ground, blocks nothing,
 *  - hazard (hazards: [{index, type}]): quicksand, a swamp or thin ice - anyone who steps in dies.
 *    Nothing stops a step into it. Planned ways (path finding, straight moves to a target) go around it,
 *    except when an enemy attacks the player: then it is too aggressive to watch its step and goes straight through.
 * Checks take a `kind` of blocking: 'walk' (walls + trees), 'view' (walls + fog), 'wall' (walls only),
 * 'safe' (walls + trees + hazards: where enemies and animals plan to go).
 */
export const BLOCKS = {WALK: 'walk', VIEW: 'view', WALL: 'wall', SAFE: 'safe'};

export function createGrid({blockIds, treeIds = [], fogIds = [], grassIds = [], hazards = [], cols = 16, rows = 8,
                               stepX, stepY, fromX, fromY}) {
    const GRID_COLS = cols;
    const GRID_ROWS = rows;
    const blocked = new Set(blockIds);
    const trees = new Set(treeIds);
    const fogs = new Set(fogIds);
    const grass = new Set(grassIds);
    const hazardTypes = new Map(hazards.map(({index, type}) => [index, type]));   // index -> type
    /** Does the cell stop this kind of thing? */
    const stops = (index, kind) => blocked.has(index)
        || ((kind === BLOCKS.WALK || kind === BLOCKS.SAFE) && trees.has(index))
        || (kind === BLOCKS.SAFE && hazardTypes.has(index))
        || (kind === BLOCKS.VIEW && fogs.has(index));
    // touching fog cells make one patch: index -> Set of the patch's cells
    const fogPatches = new Map();
    fogs.forEach(start => {
        if (fogPatches.has(start)) return;
        const patch = new Set([start]);
        const queue = [start];
        for (let i = 0; i < queue.length; i++) {
            const index = queue[i];
            const col = index % GRID_COLS;
            [col > 0 ? index - 1 : -1, col < GRID_COLS - 1 ? index + 1 : -1, index - GRID_COLS, index + GRID_COLS]
                .forEach(next => {
                    if (fogs.has(next) && !patch.has(next)) {
                        patch.add(next);
                        queue.push(next);
                    }
                });
        }
        patch.forEach(index => fogPatches.set(index, patch));
    });
    const rectsOf = cells => [...cells].map(index => [
        fromX + (index % GRID_COLS) * stepX,
        fromY + Math.floor(index / GRID_COLS) * stepY,
        stepX,
        stepY,
    ]);

    const clampCol = c => Math.max(0, Math.min(GRID_COLS - 1, c));
    const clampRow = r => Math.max(0, Math.min(GRID_ROWS - 1, r));

    const grid = {
        cols,
        rows,
        stepX,
        stepY,
        width: cols * stepX,
        height: rows * stepY,

        /** Wall rectangles [x, y, width, height] in world coordinates. */
        getBlockRects() {
            return rectsOf(blocked);
        },
        getTreeRects: () => rectsOf(trees),
        getFogRects: () => rectsOf(fogs),
        getGrassRects: () => rectsOf(grass),

        isWall: index => blocked.has(index),

        /** Hazard cells: [{rect, type}]. */
        getHazards: () => [...hazardTypes].map(([index, type]) => ({rect: grid.rectOf(index), type})),

        /** The hazard type under the point (x, y), or null. Outside the map: none. */
        hazardAt(x, y) {
            const col = Math.floor((x - fromX) / stepX);
            const row = Math.floor((y - fromY) / stepY);
            if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
            return hazardTypes.get(row * GRID_COLS + col) || null;
        },

        /** The cells of the fog patch at (x, y) (all touching fog cells), or null when not in fog. */
        fogPatchAt(x, y) {
            const col = Math.floor((x - fromX) / stepX);
            const row = Math.floor((y - fromY) / stepY);
            if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
            return fogPatches.get(row * GRID_COLS + col) || null;
        },

        /**
         * Is any blocking cell touching the rectangle? Fast replacement for scanning all walls.
         * kind: what is blocked - BLOCKS.WALK (default), BLOCKS.VIEW or BLOCKS.WALL.
         * skip: cells that do not count (the fog patch the viewer stands in).
         */
        hasBlockInRect(x0, y0, x1, y1, kind = BLOCKS.WALK, skip = null) {
            const c0 = Math.floor((x0 - fromX) / stepX), c1 = Math.floor((x1 - fromX) / stepX);
            const r0 = Math.floor((y0 - fromY) / stepY), r1 = Math.floor((y1 - fromY) / stepY);
            for (let r = Math.max(0, r0); r <= Math.min(GRID_ROWS - 1, r1); r++) {
                for (let c = Math.max(0, c0); c <= Math.min(GRID_COLS - 1, c1); c++) {
                    const index = r * GRID_COLS + c;
                    if (stops(index, kind) && !skip?.has(index)) return true;
                }
            }
            return false;
        },
        /** Wall rectangle [x, y, width, height] of a cell. */
        rectOf(index) {
            return [fromX + (index % GRID_COLS) * stepX, fromY + Math.floor(index / GRID_COLS) * stepY, stepX, stepY];
        },

        /** The wall cell hit at (x, y) with the given radius: the cell under the point, else the nearest one. */
        blockAt(x, y, radius = 0) {
            const under = grid.cellOf(x, y);
            if (blocked.has(under)) return under;
            let best = -1;
            let bestDistance = Infinity;
            const c0 = Math.floor((x - radius - fromX) / stepX), c1 = Math.floor((x + radius - fromX) / stepX);
            const r0 = Math.floor((y - radius - fromY) / stepY), r1 = Math.floor((y + radius - fromY) / stepY);
            for (let r = Math.max(0, r0); r <= Math.min(GRID_ROWS - 1, r1); r++) {
                for (let c = Math.max(0, c0); c <= Math.min(GRID_COLS - 1, c1); c++) {
                    const index = r * GRID_COLS + c;
                    if (!blocked.has(index)) continue;
                    const {x: cx, y: cy} = grid.center(index);
                    const distance = Math.hypot(cx - x, cy - y);
                    if (distance < bestDistance) {
                        bestDistance = distance;
                        best = index;
                    }
                }
            }
            return best;
        },

        /** A destroyed wall: the cell becomes free ground. */
        removeBlock(index) {
            blocked.delete(index);
        },

        /** Is the cell safe ground (no wall, no tree, no hazard)? Path finding and spawn spots use it. */
        isFree: index => grid.isWalkable(index) && !hazardTypes.has(index),

        /** Can one walk into the cell at all (no wall, no tree)? Hazards count as walkable: deadly, but no obstacle. */
        isWalkable: index => index >= 0 && index < GRID_COLS * GRID_ROWS && !blocked.has(index) && !trees.has(index),

        cellOf(x, y) {
            const col = clampCol(Math.floor((x - fromX) / stepX));
            const row = clampRow(Math.floor((y - fromY) / stepY));
            return row * GRID_COLS + col;
        },

        center(index) {
            const col = index % GRID_COLS;
            const row = Math.floor(index / GRID_COLS);
            return {x: fromX + col * stepX + stepX / 2, y: fromY + row * stepY + stepY / 2};
        },

        /** Free cells from minSteps to maxSteps walking steps away from `from` (BFS). */
        cellsWithin(from, minSteps, maxSteps) {
            const steps = new Map([[from, 0]]);
            const queue = [from];
            const result = [];
            for (let i = 0; i < queue.length; i++) {
                const cell = queue[i];
                const d = steps.get(cell);
                if (d >= minSteps) result.push(cell);
                if (d >= maxSteps) continue;
                grid.neighbors(cell).forEach(next => {
                    if (!steps.has(next)) {
                        steps.set(next, d + 1);
                        queue.push(next);
                    }
                });
            }
            return result;
        },

        /** Free neighbor cells; with throughHazards, hazard cells count too. */
        neighbors(index, throughHazards = false) {
            const col = index % GRID_COLS;
            const row = Math.floor(index / GRID_COLS);
            const result = [];
            if (col > 0) result.push(index - 1);
            if (col < GRID_COLS - 1) result.push(index + 1);
            if (row > 0) result.push(index - GRID_COLS);
            if (row < GRID_ROWS - 1) result.push(index + GRID_COLS);
            return result.filter(throughHazards ? grid.isWalkable : grid.isFree);
        },

        /**
         * Shortest path of cell indexes from `from` to `to` (start cell excluded).
         * Empty array when unreachable or already there.
         * throughHazards: the path may cross hazards (an enemy attacking the player does not watch its step).
         */
        path(from, to, throughHazards = false) {
            if (from === to || !(throughHazards ? grid.isWalkable(to) : grid.isFree(to))) {
                return [];
            }
            const cameFrom = new Map([[from, -1]]);
            const queue = [from];
            while (queue.length) {
                const current = queue.shift();
                if (current === to) break;
                grid.neighbors(current, throughHazards).forEach(next => {
                    if (!cameFrom.has(next)) {
                        cameFrom.set(next, current);
                        queue.push(next);
                    }
                });
            }
            if (!cameFrom.has(to)) {
                return [];
            }
            const path = [];
            for (let cell = to; cell !== from; cell = cameFrom.get(cell)) {
                path.unshift(cell);
            }
            return path;
        },
    };

    return grid;
}
