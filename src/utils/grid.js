/**
 * The board is a fixed 16 x 8 grid (see screen.js). Blocks occupy whole cells,
 * so path finding for enemies is a simple BFS over free cells.
 */
export const GRID_COLS = 16;
export const GRID_ROWS = 8;

export function createGrid({blockIds, stepX, stepY, fromX, fromY}) {
    const blocked = new Set(blockIds);

    const clampCol = c => Math.max(0, Math.min(GRID_COLS - 1, c));
    const clampRow = r => Math.max(0, Math.min(GRID_ROWS - 1, r));

    const grid = {
        stepX,
        stepY,
        isFree: index => index >= 0 && index < GRID_COLS * GRID_ROWS && !blocked.has(index),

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

        neighbors(index) {
            const col = index % GRID_COLS;
            const row = Math.floor(index / GRID_COLS);
            const result = [];
            if (col > 0) result.push(index - 1);
            if (col < GRID_COLS - 1) result.push(index + 1);
            if (row > 0) result.push(index - GRID_COLS);
            if (row < GRID_ROWS - 1) result.push(index + GRID_COLS);
            return result.filter(grid.isFree);
        },

        /**
         * Shortest path of cell indexes from `from` to `to` (start cell excluded).
         * Empty array when unreachable or already there.
         */
        path(from, to) {
            if (from === to || !grid.isFree(to)) {
                return [];
            }
            const cameFrom = new Map([[from, -1]]);
            const queue = [from];
            while (queue.length) {
                const current = queue.shift();
                if (current === to) break;
                grid.neighbors(current).forEach(next => {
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
