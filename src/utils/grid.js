/**
 * The map is a grid of cols x rows cells (16 x 8 is one screen). Blocks occupy whole cells,
 * so path finding for enemies is a simple BFS over free cells.
 */
export function createGrid({blockIds, cols = 16, rows = 8, stepX, stepY, fromX, fromY}) {
    const GRID_COLS = cols;
    const GRID_ROWS = rows;
    const blocked = new Set(blockIds);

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
            return [...blocked].map(index => [
                fromX + (index % GRID_COLS) * stepX,
                fromY + Math.floor(index / GRID_COLS) * stepY,
                stepX,
                stepY,
            ]);
        },

        /** Is any wall cell touching the rectangle? Fast replacement for scanning all walls. */
        hasBlockInRect(x0, y0, x1, y1) {
            const c0 = Math.floor((x0 - fromX) / stepX), c1 = Math.floor((x1 - fromX) / stepX);
            const r0 = Math.floor((y0 - fromY) / stepY), r1 = Math.floor((y1 - fromY) / stepY);
            for (let r = Math.max(0, r0); r <= Math.min(GRID_ROWS - 1, r1); r++) {
                for (let c = Math.max(0, c0); c <= Math.min(GRID_COLS - 1, c1); c++) {
                    if (blocked.has(r * GRID_COLS + c)) return true;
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
