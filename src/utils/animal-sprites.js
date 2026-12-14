/**
 * Procedural top-down animals. Drawn in a local frame facing +X, like units.
 */
import {ENEMY_KIND} from './types';

const OUTLINE = '#2a1a12';

function fillStroke(ctx, fill, lineWidth = 2) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    fillStroke(ctx, fill);
}

/** Four legs that swing while the animal walks. */
function legs(ctx, frontX, backX, sideY, rx, ry, fill, phase) {
    const swing = Math.sin(phase) * 4;
    [[frontX + swing, -sideY], [frontX - swing, sideY], [backX - swing, -sideY], [backX + swing, sideY]]
        .forEach(([x, y]) => ellipse(ctx, x, y, rx, ry, fill));
}

function eyes(ctx, x, spread, dead) {
    [-1, 1].forEach(side => {
        const y = side * spread;
        if (dead) {
            ctx.beginPath();
            ctx.moveTo(x - 2, y - 2);
            ctx.lineTo(x + 2, y + 2);
            ctx.moveTo(x + 2, y - 2);
            ctx.lineTo(x - 2, y + 2);
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = OUTLINE;
            ctx.stroke();
            return;
        }
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = OUTLINE;
        ctx.fill();
    });
}

const PALETTES = {
    [ENEMY_KIND.TIGER]: {
        default: {body: '#e8892f', marks: '#3a1d0c', muzzle: '#f6e9cf'},
        snow: {body: '#dcd8cf', marks: '#5b5650', muzzle: '#f7f5f0'},        // snow leopard
        jungle: {body: '#d8a33a', marks: '#2b1a0b', muzzle: '#f3e4c0'},      // jaguar
    },
    [ENEMY_KIND.BEAR]: {
        default: {fur: '#6b4528', snout: '#a77a52', shine: 'rgba(255, 220, 170, 0.18)'},
        snow: {fur: '#f1eee6', snout: '#d6cfbf', shine: 'rgba(255, 255, 255, 0.5)'},  // polar bear
        jungle: {fur: '#2c2623', snout: '#cbb79a', shine: 'rgba(255, 240, 220, 0.12)'},  // sloth bear
    },
    [ENEMY_KIND.ELEPHANT]: {
        default: {skin: '#8f8a86', ears: '#a29c97', tusk: '#f6e9cf'},
        snow: {skin: '#6b4a2f', ears: '#7d583a', tusk: '#f3ead8', hair: '#4a3120', bigTusks: true},  // mammoth
        jungle: {skin: '#6f6a5e', ears: '#7e786b', tusk: '#efe4c8'},          // forest elephant, mud-dark
    },
};

function drawTiger(ctx, phase, dead, c) {
    const orange = c.body;
    // tail
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-42, Math.sin(phase / 2) * 10, -52, 6);
    ctx.lineWidth = 7;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = orange;
    ctx.stroke();

    legs(ctx, 14, -16, 12, 5, 4, orange, phase);
    ellipse(ctx, 0, 0, 30, 13, orange);
    // stripes
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.marks;
    [-18, -9, 0, 9].forEach(x => {
        ctx.beginPath();
        ctx.moveTo(x - 2, -11);
        ctx.quadraticCurveTo(x + 3, 0, x - 2, 11);
        ctx.stroke();
    });
    // head
    ellipse(ctx, 28, -8, 4, 4, orange);
    ellipse(ctx, 28, 8, 4, 4, orange);
    ellipse(ctx, 30, 0, 11, 10, orange);
    ellipse(ctx, 39, 0, 4.5, 5, c.muzzle);
    eyes(ctx, 33, 4, dead);
}

function drawBear(ctx, phase, dead, c) {
    const fur = c.fur;
    legs(ctx, 16, -16, 16, 7, 6, fur, phase);
    ellipse(ctx, -2, 0, 30, 20, fur);
    // back highlight
    ctx.beginPath();
    ctx.ellipse(-6, -4, 16, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.shine;
    ctx.fill();
    ellipse(ctx, 26, -10, 5, 5, fur);
    ellipse(ctx, 26, 10, 5, 5, fur);
    ellipse(ctx, 30, 0, 13, 12, fur);
    ellipse(ctx, 41, 0, 6, 6, c.snout);
    ctx.beginPath();
    ctx.arc(45, 0, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = OUTLINE;
    ctx.fill();
    eyes(ctx, 34, 5, dead);
}

function drawElephant(ctx, phase, dead, c) {
    const skin = c.skin;
    legs(ctx, 20, -22, 22, 9, 8, skin, phase);
    // tail
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(-50, Math.sin(phase / 2) * 4);
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ellipse(ctx, -4, 0, 40, 27, skin);
    if (c.hair) {
        // shaggy fur of a mammoth
        ctx.strokeStyle = c.hair;
        ctx.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
            const x = -36 + i * 8;
            ctx.beginPath();
            ctx.moveTo(x, -20 + (i % 2) * 6);
            ctx.quadraticCurveTo(x - 4, 0, x, 20 - (i % 2) * 6);
            ctx.stroke();
        }
    }
    // ears flap a little
    const flap = Math.sin(phase / 3) * 0.15;
    ellipse(ctx, 26, -22, c.hair ? 10 : 14, c.hair ? 12 : 18, c.ears, -0.5 + flap);
    ellipse(ctx, 26, 22, c.hair ? 10 : 14, c.hair ? 12 : 18, c.ears, 0.5 - flap);
    ellipse(ctx, 38, 0, 16, 14, skin);
    // tusks: mammoth tusks are long and curl outwards
    [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.moveTo(46, side * 7);
        if (c.bigTusks) {
            ctx.bezierCurveTo(66, side * 14, 76, side * 26, 66, side * 32);
        } else {
            ctx.quadraticCurveTo(58, side * 9, 62, side * 4);
        }
        ctx.lineWidth = c.bigTusks ? 5 : 4;
        ctx.strokeStyle = c.tusk;
        ctx.stroke();
    });
    // trunk
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(50, 0);
    ctx.quadraticCurveTo(62, Math.sin(phase / 2) * 6, 72, 3);
    ctx.lineWidth = 10;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = skin;
    ctx.stroke();
    eyes(ctx, 44, 8, dead);
}

const DRAW = {
    [ENEMY_KIND.TIGER]: drawTiger,
    [ENEMY_KIND.BEAR]: drawBear,
    [ENEMY_KIND.ELEPHANT]: drawElephant,
};

const SIZE = {
    [ENEMY_KIND.TIGER]: 1.0,
    [ENEMY_KIND.BEAR]: 1.05,
    [ENEMY_KIND.ELEPHANT]: 1.0,
};

const bodyOf = unit => unit.sprite || unit.kind;
const colorsOf = unit => PALETTES[bodyOf(unit)][unit.palette] || PALETTES[bodyOf(unit)].default;

export function drawAnimal(ctx, unit) {
    const kind = bodyOf(unit);
    const draw = DRAW[kind];
    ctx.save();
    ctx.translate(unit.x, unit.y);

    // shadow
    ctx.beginPath();
    ctx.ellipse(5, 8, 34 * SIZE[kind] * (kind === ENEMY_KIND.ELEPHANT ? 1.4 : 1), 20, unit.angle, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90, 40, 10, 0.25)';
    ctx.fill();

    ctx.rotate(unit.angle);
    ctx.scale(SIZE[kind], SIZE[kind]);
    if (unit.sleeping) {
        const breath = 1 + Math.sin(performance.now() / 700) * 0.025;   // slow breathing
        ctx.scale(breath, breath * 1.02);
    }
    draw(ctx, unit.walkPhase, false, colorsOf(unit));

    // claw / bite slash when attacking
    if (unit.attackFlash > 0) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 250, 235, 0.95)';
        ctx.lineWidth = 3;
        [-8, 0, 8].forEach(dy => {
            ctx.beginPath();
            ctx.moveTo(48, dy - 8);
            ctx.lineTo(62, dy + 8);
            ctx.stroke();
        });
    }
    ctx.restore();
}

export function drawDeadAnimal(ctx, unit) {
    ctx.save();
    ctx.translate(unit.x, unit.y);
    ctx.beginPath();
    ctx.ellipse(4, 6, 30, 18, 0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 25, 15, 0.4)';
    ctx.fill();
    ctx.rotate(unit.angle);
    const kind = bodyOf(unit);
    ctx.scale(SIZE[kind], -SIZE[kind] * 0.8); // lying on the side
    ctx.globalAlpha = 0.85;
    DRAW[kind](ctx, 0, true, colorsOf(unit));
    ctx.restore();
}
