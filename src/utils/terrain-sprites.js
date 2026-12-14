/**
 * Map cells that are not walls (see grid.js):
 *  - hazard: deadly ground (quicksand, thin ice, swamp) - stepping in is death,
 *  - grass: a patch of tall grass on the ground, blocks nothing,
 *  - tree:  a bare tree seen from above (trunk and branches, no leaves) - blocks walking, not sight,
 *  - fog: fog (smoke in the desert) lying on the ground - blocks sight, not walking.
 * Grass, trees and hazards are drawn on the static map layer, fog on the live layer over the units.
 * Every cell gets its own look from its position, so a map chunk drawn again looks the same.
 */

/** Small seeded random for one cell: () => 0..1, the same for the same cell. */
function cellRandom(x, y, salt = 0) {
    let s = (Math.round(x) * 73856093 ^ Math.round(y) * 19349663 ^ salt * 83492791) >>> 0;
    return () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ---------------------------------------------------------------- grass

const GRASS_LOOK = {
    desert: {base: 'rgba(120, 125, 50, 0.28)', blades: ['#7d8a3c', '#9aa64e', '#6b7432'], tip: null},
    jungle: {base: 'rgba(40, 90, 25, 0.35)', blades: ['#3f7a26', '#58962f', '#2f5e1c'], tip: null},
    snow: {base: 'rgba(110, 130, 110, 0.22)', blades: ['#6f8a6a', '#8aa283', '#5b7458'], tip: '#f4f9ff'},
};

/** Tall grass patches: a soft green spot and many blades leaning a little to one side. */
export function drawGrass(ctx, rects, theme = 'desert') {
    const look = GRASS_LOOK[theme] || GRASS_LOOK.desert;
    rects.forEach(([x, y, w, h]) => {
        const rnd = cellRandom(x, y, 1);
        ctx.save();
        // the patch: a few soft spots, a bit past the cell so neighbours join
        ctx.fillStyle = look.base;
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.ellipse(x + w * (0.2 + rnd() * 0.6), y + h * (0.2 + rnd() * 0.6),
                w * (0.3 + rnd() * 0.25), h * (0.3 + rnd() * 0.25), rnd() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
        }
        // blades in small clumps
        const lean = (rnd() - 0.5) * 0.6;
        const clumps = Math.round(w * h / 380) + 6;
        ctx.lineCap = 'round';
        for (let c = 0; c < clumps; c++) {
            const cx = x + w * (0.05 + rnd() * 0.9);
            const cy = y + h * (0.1 + rnd() * 0.85);
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI / 2 + lean + (i - 2) * 0.28 + (rnd() - 0.5) * 0.25;
                const l = 7 + rnd() * 9;
                const tx = cx + Math.cos(a) * l, ty = cy + Math.sin(a) * l;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.quadraticCurveTo(cx + Math.cos(a) * l * 0.3, cy + Math.sin(a) * l * 0.6, tx, ty);
                ctx.lineWidth = 1.8;
                ctx.strokeStyle = look.blades[Math.floor(rnd() * look.blades.length)];
                ctx.stroke();
                if (look.tip && rnd() < 0.4) {
                    ctx.fillStyle = look.tip;
                    ctx.fillRect(tx - 1, ty - 1, 2, 2);
                }
            }
        }
        ctx.restore();
    });
}

// ---------------------------------------------------------------- trees

const TREE_LOOK = {
    desert: {bark: '#6e5844', dark: '#3d2c1f', snow: false},
    jungle: {bark: '#4b3626', dark: '#24180f', snow: false},
    snow: {bark: '#4e4038', dark: '#2a211c', snow: true},
};

/** Bare trees seen from above: a shadow on the ground, the trunk and branches spreading out. */
export function drawTrees(ctx, rects, theme = 'desert') {
    const look = TREE_LOOK[theme] || TREE_LOOK.desert;
    rects.forEach(([x, y, w, h]) => {
        const rnd = cellRandom(x, y, 2);
        const cx = x + w / 2 + (rnd() - 0.5) * w * 0.12;
        const cy = y + h / 2 + (rnd() - 0.5) * h * 0.12;
        const size = Math.min(w, h);
        const reach = size * 0.2;   // with the forks the twigs end near the cell edge
        const trunk = Math.max(4, size * 0.12);
        const branches = 5 + Math.floor(rnd() * 3);
        const start = rnd() * Math.PI * 2;
        const angles = Array.from({length: branches},
            (_, i) => start + (i / branches) * Math.PI * 2 + (rnd() - 0.5) * 0.5);
        const lengths = angles.map(() => reach * (0.8 + rnd() * 0.4));

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // 1. shadow of the branches, cast down-right
        ctx.strokeStyle = 'rgba(30, 15, 5, 0.22)';
        const shadow = size * 0.12;
        angles.forEach((a, i) => drawBranch(ctx, cx + shadow, cy + shadow, a, lengths[i], trunk * 0.7, 2,
            cellRandom(x, y, 10 + i), 0, []));
        ctx.fillStyle = 'rgba(30, 15, 5, 0.25)';
        ctx.beginPath();
        ctx.arc(cx + shadow, cy + shadow, trunk, 0, Math.PI * 2);
        ctx.fill();

        // 2. roots on the ground
        ctx.strokeStyle = look.dark;
        for (let i = 0; i < 4; i++) {
            const a = rnd() * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * trunk * 1.8, cy + Math.sin(a) * trunk * 1.8);
            ctx.lineWidth = trunk * 0.45;
            ctx.stroke();
        }

        // 3. branches: dark outline first, bark on top
        const tips = [];
        [[look.dark, 2.4], [look.bark, 0]].forEach(([color, extra], pass) => {
            ctx.strokeStyle = color;
            // the same random per branch in every pass: the same shape
            angles.forEach((a, i) => drawBranch(ctx, cx, cy, a, lengths[i], trunk * 0.7 + extra, 2,
                cellRandom(x, y, 10 + i), extra, pass === 1 ? tips : []));
        });

        // 4. the trunk seen from above: a ring of bark around the cut-like top
        ctx.beginPath();
        ctx.arc(cx, cy, trunk, 0, Math.PI * 2);
        ctx.fillStyle = look.bark;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = look.dark;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx - trunk * 0.2, cy - trunk * 0.2, trunk * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 240, 220, 0.18)';
        ctx.fill();

        // 5. snow lying on the branches
        if (look.snow) {
            ctx.fillStyle = 'rgba(248, 252, 255, 0.9)';
            tips.forEach(([tx, ty], i) => {
                if (i % 2) return;
                ctx.beginPath();
                ctx.arc(tx, ty, 1.8 + rnd() * 1.4, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.beginPath();
            ctx.arc(cx - trunk * 0.25, cy - trunk * 0.25, trunk * 0.55, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    });
}

/**
 * A branch from (x, y) going at angle a: it forks into two thinner ones `depth` times.
 * extra: width added to every segment (the outline pass); tips: collects the ends of the twigs.
 */
function drawBranch(ctx, x, y, a, length, width, depth, rnd, extra, tips) {
    const bend = (rnd() - 0.5) * 0.5;
    const ex = x + Math.cos(a + bend) * length;
    const ey = y + Math.sin(a + bend) * length;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * length * 0.5, y + Math.sin(a) * length * 0.5, ex, ey);
    ctx.lineWidth = width;
    ctx.stroke();
    const inner = width - extra;
    if (depth <= 0 || inner < 1) {
        tips.push([ex, ey]);
        return;
    }
    const spread = 0.35 + rnd() * 0.3;
    const l1 = length * (0.6 + rnd() * 0.15);
    const l2 = length * (0.6 + rnd() * 0.15);
    drawBranch(ctx, ex, ey, a + bend - spread, l1, inner * 0.62 + extra, depth - 1, rnd, extra, tips);
    drawBranch(ctx, ex, ey, a + bend + spread, l2, inner * 0.62 + extra, depth - 1, rnd, extra, tips);
}

// ---------------------------------------------------------------- fog and smoke

/** Fog in the snow and the jungle, smoke in the desert: colours of the dense middle and the thin edge. */
const FOG_LOOK = {
    desert: {dense: '120, 110, 100', thin: '165, 150, 135', streak: '200, 190, 175'},   // smoke
    jungle: {dense: '190, 205, 190', thin: '215, 228, 214', streak: '240, 248, 238'},   // mist
    snow: {dense: '205, 218, 232', thin: '228, 236, 246', streak: '250, 252, 255'},     // fog
};
const FOG_LAYERS = 2;   // two layers drifting different ways: the fog seems to move

const fogSprites = new Map();   // `${x}_${y}_${w}_${h}_${theme}_${layer}` -> canvas

/** One layer of fog for a cell, drawn once: soft blobs a bit past the cell, so neighbours join. */
function getFogSprite(x, y, w, h, theme, layer) {
    const key = `${Math.round(x)}_${Math.round(y)}_${Math.round(w)}_${Math.round(h)}_${theme}_${layer}`;
    if (fogSprites.has(key)) return fogSprites.get(key);
    const look = FOG_LOOK[theme] || FOG_LOOK.desert;
    const pad = Math.max(w, h) * 0.4;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w + pad * 2);
    canvas.height = Math.ceil(h + pad * 2);
    const c = canvas.getContext('2d');
    const rnd = cellRandom(x, y, 5 + layer);
    const blob = (bx, by, r, color, alpha) => {
        const g = c.createRadialGradient(bx, by, 0, bx, by, r);
        g.addColorStop(0, `rgba(${color}, ${alpha})`);
        g.addColorStop(0.6, `rgba(${color}, ${alpha * 0.75})`);
        g.addColorStop(1, `rgba(${color}, 0)`);
        c.fillStyle = g;
        c.fillRect(bx - r, by - r, r * 2, r * 2);
    };
    const size = Math.min(w, h);
    if (layer === 0) {
        // the dense body: fills the whole cell, so nothing inside shows through
        c.fillStyle = `rgba(${look.dense}, 0.8)`;
        c.fillRect(pad + 2, pad + 2, w - 4, h - 4);
        for (let i = 0; i < 9; i++) {
            blob(pad + w * rnd(), pad + h * rnd(), size * (0.45 + rnd() * 0.25), look.dense, 0.75);
        }
    }
    // soft puffs and lighter streaks over it, spilling past the edges
    for (let i = 0; i < 8; i++) {
        blob(pad + w * (-0.1 + rnd() * 1.2), pad + h * (-0.1 + rnd() * 1.2), size * (0.3 + rnd() * 0.25),
            look.thin, layer === 0 ? 0.6 : 0.45);
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
        const sx = pad + w * rnd(), sy = pad + h * rnd();
        c.save();
        c.translate(sx, sy);
        c.rotate((rnd() - 0.5) * 0.6);
        c.scale(1, 0.3);
        const r = size * (0.25 + rnd() * 0.2);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(${look.streak}, 0.12)`);
        g.addColorStop(1, `rgba(${look.streak}, 0)`);
        c.fillStyle = g;
        c.fillRect(-r, -r, r * 2, r * 2);
        c.restore();
    }
    c.restore();
    fogSprites.set(key, canvas);
    if (fogSprites.size > 600) fogSprites.delete(fogSprites.keys().next().value);
    return canvas;
}

/**
 * Fog (smoke in the desert) over the cell [x, y, w, h]: the dense body and a thinner layer drifting on it.
 * alpha: 1 - hides what is inside; less over the patch the player stands in.
 */
export function drawFog(ctx, [x, y, w, h], now, theme = 'desert', alpha = 1) {
    const phase = (x * 0.013 + y * 0.029) % (Math.PI * 2);
    ctx.save();
    for (let layer = 0; layer < FOG_LAYERS; layer++) {
        const sprite = getFogSprite(x, y, w, h, theme, layer);
        const pad = (sprite.width - w) / 2;
        const speed = layer ? 2600 : 3400;
        const dx = Math.sin(now / speed + phase + layer * 2) * (layer ? 7 : 3);
        const dy = Math.cos(now / (speed * 1.3) + phase) * (layer ? 4 : 2);
        ctx.globalAlpha = alpha * (layer ? 0.8 : 0.95);
        ctx.drawImage(sprite, x - pad + dx, y - pad + dy);
    }
    ctx.restore();
}

// ---------------------------------------------------------------- hazards (deadly ground)

/** The outline of a hazard cell: flush with a neighbour of the same kind, rounded and inset elsewhere. */
function hazardShape(ctx, [x, y, w, h], joined) {
    const inset = Math.min(w, h) * 0.08;
    const left = joined.left ? x : x + inset;
    const right = joined.right ? x + w : x + w - inset;
    const top = joined.top ? y : y + inset;
    const bottom = joined.bottom ? y + h : y + h - inset;
    const r = Math.min(w, h) * 0.28;
    const rTL = joined.left || joined.top ? 0 : r;
    const rTR = joined.right || joined.top ? 0 : r;
    const rBR = joined.right || joined.bottom ? 0 : r;
    const rBL = joined.left || joined.bottom ? 0 : r;
    ctx.beginPath();
    ctx.moveTo(left + rTL, top);
    ctx.lineTo(right - rTR, top);
    ctx.arcTo(right, top, right, top + rTR, rTR);
    ctx.lineTo(right, bottom - rBR);
    ctx.arcTo(right, bottom, right - rBR, bottom, rBR);
    ctx.lineTo(left + rBL, bottom);
    ctx.arcTo(left, bottom, left, bottom - rBL, rBL);
    ctx.lineTo(left, top + rTL);
    ctx.arcTo(left, top, left + rTL, top, rTL);
    ctx.closePath();
}

const HAZARD_LOOK = {
    quicksand: {edge: '#6e4a22'},
    thinIce: {edge: '#2d5f86'},
    swamp: {edge: '#24160a'},
};

/** Quicksand and the swamp: the same swirl, the swamp in darker mud. */
const SWIRL_LOOK = {
    quicksand: {
        base: '#b98a50', dark: 'rgba(110, 72, 30, 0.55)', light: 'rgba(235, 200, 140, 0.45)',
        hole: 'rgba(80, 50, 20, 0.7)', shine: 'rgba(255, 240, 200, 0.25)',
    },
    swamp: {
        base: '#5e4426', dark: 'rgba(40, 24, 8, 0.6)', light: 'rgba(150, 115, 70, 0.4)',
        hole: 'rgba(25, 14, 4, 0.8)', shine: 'rgba(230, 210, 170, 0.18)',
    },
};

/** Inside of one hazard cell (ctx is clipped to its shape). */
function fillHazard(ctx, type, [x, y, w, h], rnd) {
    const cx = x + w / 2, cy = y + h / 2;
    const size = Math.max(w, h);
    if (type === 'quicksand' || type === 'swamp') {
        // the swamp is the same sucking swirl as quicksand, only darker mud
        const look = SWIRL_LOOK[type];
        ctx.fillStyle = look.base;
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        // the slow swirl pulling down to the middle
        for (let i = 5; i >= 1; i--) {
            ctx.beginPath();
            ctx.ellipse(cx + (rnd() - 0.5) * 4, cy + (rnd() - 0.5) * 4, w * 0.09 * i, h * 0.08 * i,
                rnd() * 0.6, 0, Math.PI * 2);
            ctx.strokeStyle = i % 2 ? look.dark : look.light;
            ctx.lineWidth = 2.5;
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.07, h * 0.06, 0, 0, Math.PI * 2);
        ctx.fillStyle = look.hole;
        ctx.fill();
        ctx.fillStyle = look.shine;   // wet shine
        ctx.beginPath();
        ctx.ellipse(cx - w * 0.2, cy - h * 0.22, w * 0.18, h * 0.06, -0.3, 0, Math.PI * 2);
        ctx.fill();
    } else if (type === 'thinIce') {
        // dark cold water under a thin, see-through sheet of ice
        ctx.fillStyle = '#123a5c';
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.fillStyle = 'rgba(190, 228, 248, 0.5)';
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        // a few dark holes where the water shows through
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.ellipse(x + w * (0.2 + rnd() * 0.6), y + h * (0.2 + rnd() * 0.6), w * (0.05 + rnd() * 0.07),
                h * (0.04 + rnd() * 0.05), rnd() * Math.PI, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(10, 40, 70, 0.75)';
            ctx.fill();
        }
        // cracks running out from one spot
        const sx = x + w * (0.3 + rnd() * 0.4), sy = y + h * (0.3 + rnd() * 0.4);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 6; i++) {
            let px = sx, py = sy;
            let a = (i / 6) * Math.PI * 2 + rnd() * 0.5;
            ctx.beginPath();
            ctx.moveTo(px, py);
            for (let k = 0; k < 4; k++) {
                a += (rnd() - 0.5) * 0.9;
                px += Math.cos(a) * size * 0.12;
                py += Math.sin(a) * size * 0.12;
                ctx.lineTo(px, py);
            }
            ctx.stroke();
        }
    }
}

/** Deadly ground on the map: hazards [{rect, type}] (see grid.getHazards). Neighbours of one kind join up. */
export function drawHazards(ctx, hazards) {
    if (!hazards.length) return;
    const key = (x, y, type) => `${Math.round(x)}_${Math.round(y)}_${type}`;
    const cells = new Set(hazards.map(({rect: [x, y], type}) => key(x, y, type)));
    hazards.forEach(({rect, type}) => {
        const [x, y, w, h] = rect;
        const joined = {
            left: cells.has(key(x - w, y, type)),
            right: cells.has(key(x + w, y, type)),
            top: cells.has(key(x, y - h, type)),
            bottom: cells.has(key(x, y + h, type)),
        };
        const look = HAZARD_LOOK[type] || HAZARD_LOOK.quicksand;
        ctx.save();
        hazardShape(ctx, rect, joined);
        ctx.save();
        ctx.clip();
        fillHazard(ctx, type, rect, cellRandom(x, y, 4));
        ctx.restore();
        ctx.lineWidth = 3;
        ctx.strokeStyle = look.edge;
        ctx.stroke();
        ctx.restore();
    });
}

/**
 * The player's last frame in a hazard: drawUser() draws the player normally; here the ground takes him -
 * sinking into quicksand or swamp, going under the broken ice.
 */
export function drawHazardDeath(ctx, {x, y}, type, drawUser) {
    ctx.save();
    if (type === 'thinIce') {
        ctx.globalAlpha = 0.4;   // under the water
        drawUser();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(15, 50, 85, 0.55)';
        ctx.beginPath();
        ctx.arc(x, y, 28, 0, Math.PI * 2);
        ctx.fill();
        // broken ice floes around the hole
        ctx.fillStyle = 'rgba(225, 242, 252, 0.95)';
        ctx.strokeStyle = '#2d5f86';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2;
            const r = 30;
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(a - 0.3) * r, y + Math.sin(a - 0.3) * r);
            ctx.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
            ctx.lineTo(x + Math.cos(a + 0.3) * r, y + Math.sin(a + 0.3) * r);
            ctx.lineTo(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
    } else {
        // quicksand or swamp: only the head and hands still show
        const surface = type === 'swamp' ? '94, 68, 38' : '185, 138, 80';
        drawUser();
        const g = ctx.createRadialGradient(x, y, 6, x, y, 32);
        g.addColorStop(0, `rgba(${surface}, 0.55)`);
        g.addColorStop(0.7, `rgba(${surface}, 0.9)`);
        g.addColorStop(1, `rgba(${surface}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = type === 'swamp' ? 'rgba(40, 24, 8, 0.7)' : 'rgba(110, 72, 30, 0.7)';
        ctx.lineWidth = 2;
        [20, 30].forEach(r => {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.stroke();
        });
    }
    ctx.restore();
}

export const SINK_TIME = 900;   // ms of the ripple where a unit went under

const SINK_COLOR = {
    quicksand: '110, 72, 30',
    thinIce: '235, 248, 255',
    swamp: '60, 38, 15',
};

/** Where an enemy, animal or critter went under: rings spreading out and fading. progress: 0..1. */
export function drawSinking(ctx, {x, y, type}, progress) {
    const color = SINK_COLOR[type] || SINK_COLOR.quicksand;
    ctx.save();
    ctx.lineWidth = 2;
    [0, 0.3].forEach(delay => {
        const t = (progress - delay) / (1 - delay);
        if (t <= 0) return;
        ctx.strokeStyle = `rgba(${color}, ${0.8 * (1 - t)})`;
        ctx.beginPath();
        ctx.arc(x, y, 6 + t * 26, 0, Math.PI * 2);
        ctx.stroke();
    });
    ctx.restore();
}
