/**
 * Steps on the ground. Every unit leaves prints while walking and they never disappear:
 * each new print is handed to onPrint (the game paints it on the static map layer once).
 */

/** One print shape per walker: people, each big animal, raccoons, wolves and rats. */
export const FOOTPRINT = {
    BOOT: 'BOOT',
    TIGER: 'TIGER',
    SNOW_LEOPARD: 'SNOW_LEOPARD',
    BEAR: 'BEAR',
    POLAR_BEAR: 'POLAR_BEAR',
    ELEPHANT: 'ELEPHANT',
    MAMMOTH: 'MAMMOTH',
    WOLF: 'WOLF',
    RACCOON: 'RACCOON',
    RAT: 'RAT',
};

// Distance walked between two prints and how far left/right of the path they sit.
export const STRIDE = {
    [FOOTPRINT.BOOT]: {length: 22, side: 6},
    [FOOTPRINT.TIGER]: {length: 26, side: 7},
    [FOOTPRINT.SNOW_LEOPARD]: {length: 28, side: 8},
    [FOOTPRINT.BEAR]: {length: 28, side: 10},
    [FOOTPRINT.POLAR_BEAR]: {length: 30, side: 11},
    [FOOTPRINT.ELEPHANT]: {length: 40, side: 14},
    [FOOTPRINT.MAMMOTH]: {length: 44, side: 15},
    [FOOTPRINT.WOLF]: {length: 18, side: 4},
    [FOOTPRINT.RACCOON]: {length: 11, side: 3},
    [FOOTPRINT.RAT]: {length: 9, side: 2.5},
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
    track(unit) {
        const type = unit.footprint || FOOTPRINT.BOOT;
        if (unit.lastPrintX === undefined) {
            unit.lastPrintX = unit.x;
            unit.lastPrintY = unit.y;
            unit.printSide = 1;
            return;
        }
        const dx = unit.x - unit.lastPrintX;
        const dy = unit.y - unit.lastPrintY;
        const stride = STRIDE[type] || STRIDE[FOOTPRINT.BOOT];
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

/**
 * Draw one print. Local frame: +X is the way the walker goes, side = 1 / -1 for the right / left foot.
 * Every kind has its own shape: claws or not, number and spread of toes, size, fur, toenails.
 */
export function drawPrint(ctx, {x, y, angle, type, side}, color, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const base = alpha * 0.45;
    ctx.globalAlpha = base;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';

    const blob = (bx, by, rx, ry, rotation = 0) => {
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, rotation, 0, Math.PI * 2);
        ctx.fill();
    };
    const line = (x1, y1, x2, y2, width) => {
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    };
    // toes on an arc in front of the pad: count, distance, spread (rad), size
    const toes = (count, distance, spread, rx, ry = rx, claw = 0) => {
        for (let i = 0; i < count; i++) {
            const a = count === 1 ? 0 : -spread / 2 + spread * i / (count - 1);
            const tx = Math.cos(a) * distance, ty = Math.sin(a) * distance;
            blob(tx, ty, rx, ry, a);
            if (claw) line(tx + Math.cos(a) * (rx + 0.6), ty + Math.sin(a) * (rx + 0.6),
                tx + Math.cos(a) * (rx + claw), ty + Math.sin(a) * (rx + claw), 1.1);
        }
    };
    const fur = (rx, ry) => {   // soft blur of fur around a big furry paw
        ctx.globalAlpha = base * 0.3;
        blob(1, 0, rx, ry);
        ctx.globalAlpha = base;
    };

    switch (type) {
        case FOOTPRINT.TIGER:
            // big cat: three-lobed pad, 4 round toes, no claws (they are pulled in)
            blob(-1, 0, 4, 4.8);
            blob(1.5, -2.2, 2.2, 2.2);
            blob(1.5, 2.2, 2.2, 2.2);
            toes(4, 6.5, 1.6, 1.7);
            break;
        case FOOTPRINT.SNOW_LEOPARD:
            // wide round paw with a fur halo (snowshoe paws), toes spread wide, no claws
            fur(9.5, 9.5);
            blob(-1, 0, 4.8, 5.4);
            toes(4, 7.5, 2.0, 2.1);
            break;
        case FOOTPRINT.BEAR:
            // wide sole like a foot, 5 toes in a near-straight row, long claw marks
            blob(-2, 0, 6.5, 5.2);
            blob(-7, 0, 2.8, 3.6);   // heel
            toes(5, 8, 1.5, 1.7, 1.7, 3.2);
            break;
        case FOOTPRINT.POLAR_BEAR:
            // bigger and rounder than a bear, fur around it, toes on an arc, short claws
            fur(12, 10);
            blob(-2, 0, 7.5, 6.5);
            toes(5, 9.5, 2.0, 2.0, 2.0, 1.6);
            break;
        case FOOTPRINT.ELEPHANT:
            // big round pad with cracked skin lines and 4 small toenails in front
            blob(0, 0, 10, 10);
            ctx.globalAlpha = base * 0.5;
            line(-6, -3, 5, 2, 0.8);
            line(-4, 5, 6, -4, 0.8);
            ctx.globalAlpha = base * 1.2;
            toes(4, 10.5, 1.6, 2.2, 1.6);
            break;
        case FOOTPRINT.MAMMOTH:
            // even bigger, oval, 3 toenails, long hair dragging behind
            blob(0, 0, 12.5, 11);
            ctx.globalAlpha = base * 1.2;
            toes(3, 12.5, 1.1, 2.6, 1.8);
            ctx.globalAlpha = base * 0.45;
            [-7, -3, 1, 5, 8].forEach(ty => line(-12, ty, -20, ty + ty * 0.15, 1.1));
            break;
        case FOOTPRINT.WOLF:
            // big oval pad, 4 oval toes close together, a claw dot in front of each toe
            blob(-0.5, 0, 3, 3.4);
            toes(4, 5.2, 1.5, 1.5, 1.2, 2);
            break;
        case FOOTPRINT.RACCOON:
            // little hand: a pad and 5 long thin fingers spread out
            blob(-0.3, 0, 1.8, 2.1);
            ctx.globalAlpha = base * 1.1;
            for (let i = 0; i < 5; i++) {
                const a = -1 + 2 * i / 4;
                line(0.8, 0, 0.8 + Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0.9);
            }
            break;
        case FOOTPRINT.RAT:
            // tiny star of thin toes (4 in front, 5 behind) and a tail drag line every other step
            ctx.globalAlpha = base * 1.2;
            blob(0, 0, 1.1, 1.1);
            for (let i = 0, n = side > 0 ? 4 : 5; i < n; i++) {
                const a = -1.1 + 2.2 * i / (n - 1);
                line(0, 0, Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0.7);
            }
            if (side > 0) {
                ctx.globalAlpha = base * 0.5;
                line(-3, -side * 2.5, -9, -side * 2.5, 0.7);
            }
            break;
        default:
            // Boot: sole + heel, mirrored for the left/right foot.
            blob(3, side * 0.8, 5, 3.2);
            blob(-5, 0, 2.8, 2.6);
    }
    ctx.restore();
}
