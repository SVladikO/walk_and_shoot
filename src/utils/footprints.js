/**
 * Steps on the ground. Every unit leaves prints while walking and they never disappear:
 * each new print is handed to onPrint (the game paints it on the static map layer once).
 */

export const FOOTPRINT = {
    BOOT: 'BOOT',
    PAW: 'PAW',
    BEAR: 'BEAR',
    ELEPHANT: 'ELEPHANT',
};

// Distance walked between two prints and how far left/right of the path they sit.
const STRIDE = {
    [FOOTPRINT.BOOT]: {length: 22, side: 6},
    [FOOTPRINT.PAW]: {length: 26, side: 7},
    [FOOTPRINT.BEAR]: {length: 28, side: 10},
    [FOOTPRINT.ELEPHANT]: {length: 40, side: 14},
};

export class Footprints {
    constructor() {
        this.color = '#5a2e12';   // brown on sand; game sets blue-grey on snow
        this.onPrint = null;      // print => {...}: the game paints it on the map
    }

    clear() {
    }

    /**
     * Call every frame after a unit moved. Drops a print each full stride.
     */
    track(unit, now) {
        const type = unit.footprint || FOOTPRINT.BOOT;
        if (unit.lastPrintX === undefined) {
            unit.lastPrintX = unit.x;
            unit.lastPrintY = unit.y;
            unit.printSide = 1;
            return;
        }
        const dx = unit.x - unit.lastPrintX;
        const dy = unit.y - unit.lastPrintY;
        const stride = STRIDE[type];
        if (Math.hypot(dx, dy) < stride.length) {
            return;
        }
        const angle = Math.atan2(dy, dx);
        unit.printSide *= -1;
        this.onPrint?.({
            x: unit.x - Math.sin(angle) * stride.side * unit.printSide,
            y: unit.y + Math.cos(angle) * stride.side * unit.printSide,
            angle,
            type,
            side: unit.printSide,
        }, unit);
        unit.lastPrintX = unit.x;
        unit.lastPrintY = unit.y;
    }
}

/** Draw one print. */
export function drawPrint(ctx, {x, y, angle, type, side}, color, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha * 0.45;
    ctx.fillStyle = color;

    const blob = (bx, by, rx, ry) => {
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    };

    switch (type) {
        case FOOTPRINT.PAW:
            blob(0, 0, 4, 4.5);
            [[5, -4], [6.5, -1.3], [6.5, 1.3], [5, 4]].forEach(([tx, ty]) => blob(tx, ty, 1.6, 1.6));
            break;
        case FOOTPRINT.BEAR:
            blob(-1, 0, 6, 5.5);
            [-5, -2.5, 0, 2.5, 5].forEach(ty => blob(7, ty * 1.1, 1.8, 1.8));
            break;
        case FOOTPRINT.ELEPHANT:
            blob(0, 0, 10, 10);
            ctx.globalAlpha = alpha * 0.3;
            [-6, 0, 6].forEach(ty => blob(9, ty, 2.5, 2));
            break;
        default:
            // Boot: sole + heel, mirrored for the left/right foot.
            blob(3, side * 0.8, 5, 3.2);
            blob(-5, 0, 2.8, 2.6);
    }
    ctx.restore();
}
