/**
 * A world-size layer cut into chunks: small canvases, each at least 1/4 of the screen
 * (half its width x half its height). Only chunks near the camera exist; far ones are dropped
 * and drawn again when the camera comes back. One huge canvas for a big map is slow and
 * browsers refuse to draw it past their size limits.
 *
 * Decals (bodies, scorch marks, footprints) are stored per chunk, so a chunk drawn again gets them back.
 */
export class ChunkedLayer {
    /**
     * @param worldWidth, worldHeight - size of the whole layer in world pixels
     * @param chunkWidth, chunkHeight - size of one chunk
     * @param drawBackground - (ctx, bounds) => draws the base of a chunk; ctx is in world coordinates.
     *                         Without it the layer is transparent and only chunks with decals exist.
     * @param maxChunks - chunks kept in memory; the ones farthest from the view are dropped first
     */
    constructor({worldWidth, worldHeight, chunkWidth, chunkHeight, drawBackground = null, maxChunks = 48}) {
        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;
        this.chunkWidth = Math.max(1, Math.ceil(chunkWidth));
        this.chunkHeight = Math.max(1, Math.ceil(chunkHeight));
        this.cols = Math.max(1, Math.ceil(worldWidth / this.chunkWidth));
        this.rows = Math.max(1, Math.ceil(worldHeight / this.chunkHeight));
        this.drawBackground = drawBackground;
        this.maxChunks = maxChunks;
        this.chunks = new Map();   // key -> {x, y, width, height, canvas, ctx}
        this.decals = new Map();   // key -> [draw(ctx)]
    }

    /** Keys of the chunks touching the world rectangle. */
    keysIn(x0, y0, x1, y1) {
        const c0 = Math.max(0, Math.floor(x0 / this.chunkWidth));
        const c1 = Math.min(this.cols - 1, Math.floor(x1 / this.chunkWidth));
        const r0 = Math.max(0, Math.floor(y0 / this.chunkHeight));
        const r1 = Math.min(this.rows - 1, Math.floor(y1 / this.chunkHeight));
        const keys = [];
        for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
                keys.push(r * this.cols + c);
            }
        }
        return keys;
    }

    boundsOf(key) {
        const x = (key % this.cols) * this.chunkWidth;
        const y = Math.floor(key / this.cols) * this.chunkHeight;
        return {
            x,
            y,
            width: Math.min(this.chunkWidth, this.worldWidth - x),
            height: Math.min(this.chunkHeight, this.worldHeight - y),
        };
    }

    /** Draw the chunk from scratch: background, then every decal on it. */
    paint(key, chunk) {
        const ctx = chunk.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, chunk.width, chunk.height);
        ctx.setTransform(1, 0, 0, 1, -chunk.x, -chunk.y);   // whole pixels: chunks join without seams
        this.drawBackground?.(ctx, chunk);
        (this.decals.get(key) || []).forEach(draw => {
            ctx.save();
            draw(ctx);
            ctx.restore();
        });
    }

    create(key) {
        const bounds = this.boundsOf(key);
        const canvas = document.createElement('canvas');
        canvas.width = bounds.width;
        canvas.height = bounds.height;
        const chunk = {...bounds, canvas, ctx: canvas.getContext('2d')};
        this.paint(key, chunk);
        this.chunks.set(key, chunk);
        return chunk;
    }

    /**
     * Something lies on the layer for good. bounds: world rectangle it may cover {x0, y0, x1, y1}.
     * Drawn now on the chunks that exist, and again whenever one of them is drawn anew.
     */
    addDecal({x0, y0, x1, y1}, draw) {
        this.keysIn(x0, y0, x1, y1).forEach(key => {
            if (!this.decals.has(key)) this.decals.set(key, []);
            this.decals.get(key).push(draw);
            const chunk = this.chunks.get(key);
            if (chunk) {
                chunk.ctx.save();
                draw(chunk.ctx);
                chunk.ctx.restore();
            }
        });
    }

    /** The background changed in the rectangle (a wall fell apart): draw those chunks again. */
    invalidate(x0, y0, x1, y1) {
        this.keysIn(x0, y0, x1, y1).forEach(key => {
            const chunk = this.chunks.get(key);
            if (chunk) this.paint(key, chunk);
        });
    }

    /** Make the chunks of the world rectangle and drop the far ones when there are too many. */
    ensure(x0, y0, x1, y1) {
        const keys = this.keysIn(x0, y0, x1, y1);
        keys.forEach(key => {
            if (this.chunks.has(key)) return;
            if (!this.drawBackground && !this.decals.has(key)) return;   // nothing to show there
            this.create(key);
        });
        if (this.chunks.size <= this.maxChunks) return;
        const needed = new Set(keys);
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const distance = ({x, y, width, height}) => Math.hypot(x + width / 2 - cx, y + height / 2 - cy);
        [...this.chunks.entries()]
            .filter(([key]) => !needed.has(key))
            .sort((a, b) => distance(b[1]) - distance(a[1]))
            .slice(0, this.chunks.size - this.maxChunks)
            .forEach(([key]) => this.chunks.delete(key));
    }

    /** Draw the chunks of the world rectangle on ctx, which is already in world coordinates. */
    drawTo(ctx, x0, y0, x1, y1) {
        this.ensure(x0, y0, x1, y1);
        this.keysIn(x0, y0, x1, y1).forEach(key => {
            const chunk = this.chunks.get(key);
            if (chunk) ctx.drawImage(chunk.canvas, chunk.x, chunk.y);
        });
    }

    /**
     * Fill a screen canvas with the part of the layer the camera sees.
     * Every chunk edge is rounded to a screen pixel, so neighbours never leave a gap between them.
     */
    drawView(ctx, camX, camY, zoom, viewWidth, viewHeight) {
        const x1 = camX + viewWidth, y1 = camY + viewHeight;
        this.ensure(camX, camY, x1, y1);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        const toScreenX = x => Math.round((x - camX) * zoom);
        const toScreenY = y => Math.round((y - camY) * zoom);
        this.keysIn(camX, camY, x1, y1).forEach(key => {
            const chunk = this.chunks.get(key);
            if (!chunk) return;
            const left = toScreenX(chunk.x), top = toScreenY(chunk.y);
            ctx.drawImage(chunk.canvas, left, top,
                toScreenX(chunk.x + chunk.width) - left, toScreenY(chunk.y + chunk.height) - top);
        });
    }
}
